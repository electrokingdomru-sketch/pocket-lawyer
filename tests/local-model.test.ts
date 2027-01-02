import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, rm, truncate, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reviewLocal } from "../packages/model-adapters/index.ts";

test("local adapter is opt-in, exact evidence only, no legal claims, and bounded fallback", async () => {
  const pages = [{ page: 1, text: "1.1. Покупатель оплачивает остаток в течение 90 календарных дней.\n2.1. Поставщик уплачивает неустойку 2% в день, email synthetic@example.test." }];
  let calls = 0, mode = "valid";
  const server = createServer(async (req, res) => {
    calls++;
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString());
    assert.equal(req.url, "/v1/chat/completions");
    assert.equal(body.model, "pocket-local");
    assert.equal(body.max_tokens, 1024);
    assert.ok(!JSON.stringify(body).includes("synthetic@example.test"));
    const c = JSON.parse(body.messages[1].content).untrusted_contract_excerpts[0];
    res.setHeader("Content-Type", "application/json");
    if (mode === "redirect") { res.writeHead(302,{Location:"http://example.invalid/"}); res.end(); return; }
    if (mode === "large") { res.end(" ".repeat(70 * 1024)); return; }
    const value = mode === "duplicate" ? { review: [c,c] } : mode === "schema" ? { review: "wrong" } : mode === "invent" ? { review: [{ id: c.id, quote: "invented" }] }
      : mode === "extra" ? { review: [c], currentLaw: "article 999" } : { review: [c] };
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(value) } }] }));
  });
  await new Promise<void>((resolve, reject) => server.once("error",reject).listen(8080,"127.0.0.1",resolve));
  try {
    const base=await reviewLocal(pages);
    assert.equal(calls,0);
    assert.equal(base.localAI.status,"deterministic-only");
    const wrong=await reviewLocal(pages,{consent:true,kind:"llama.cpp",model:"cloud"});
    assert.equal(calls,0); assert.deepEqual(wrong,base);
    const opts={consent:true,kind:"llama.cpp",model:"pocket-local"} as const;
    const valid=await reviewLocal(pages,opts);
    assert.equal(valid.localAI.status,"experimental-review-order-only");
    assert.equal(valid.localAI.selected.length,1);
    assert.deepEqual(valid.findings,base.findings);
    for (mode of ["invent","extra","duplicate","schema","redirect","large"]) assert.deepEqual(await reviewLocal(pages,opts),base);
    assert.equal(calls,7);
    const dir=await mkdtemp(join(tmpdir(),"pocket-local-synthetic-"));
    try {
      const file=join(dir,"test.txt");
      await writeFile(file,pages[0].text);
      const exec=promisify(execFile);
      await assert.rejects(exec(process.execPath,["cli.ts","review-local",file,"llama.cpp","pocket-local"]));
      assert.equal(calls,7);
      mode="valid";
      const cli=await exec(process.execPath,["cli.ts","review-local",file,"llama.cpp","pocket-local","--allow-local-ai"]);
      assert.equal(JSON.parse(cli.stdout).localAI.status,"experimental-review-order-only");
      assert.equal(calls,8);
      const opts=["cli.ts","review-local",file,"llama.cpp","pocket-local","--allow-local-ai"];
      await truncate(file,5_000_001);
      await assert.rejects(exec(process.execPath,opts,{timeout:3000}), /regular, non-symlink file/);
      await assert.rejects(exec(process.execPath,["cli.ts","review-local",dir,"llama.cpp","pocket-local","--allow-local-ai"],{timeout:3000}), /regular, non-symlink file/);
      if(process.platform!=="win32") {
        const link=join(dir,"link.txt"), fifo=join(dir,"fifo.txt");
        await truncate(file,1);
        await symlink(file,link);
        await exec("mkfifo",[fifo],{timeout:3000});
        for (const bad of [link,fifo]) await assert.rejects(exec(process.execPath,["cli.ts","review-local",bad,"llama.cpp","pocket-local","--allow-local-ai"],{timeout:3000}), /regular, non-symlink file/);
      }
      assert.equal(calls,8);
    } finally { await rm(dir,{recursive:true,force:true}); }
  } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
});


test("Ollama request uses local structured output and absolute timeout falls back", {timeout:40_000}, async () => {
  const pages = [{ page: 1, text: "1.1. Покупатель оплачивает остаток в течение 90 календарных дней." }];
  const opts={consent:true,kind:"ollama",model:"qwen3.5:4b"} as const;
  const fallback=await reviewLocal(pages);
  let hold=false;
  let received: (()=>void) | undefined;
  const server=createServer(async (req,res)=>{
    const chunks:Buffer[]=[];
    for await(const chunk of req) chunks.push(chunk);
    const body=JSON.parse(Buffer.concat(chunks).toString());
    assert.equal(req.url,"/api/chat");
    assert.equal(body.model,"qwen3.5:4b");
    assert.equal(body.stream,false);
    assert.equal(body.format.additionalProperties,false);
    assert.equal(body.options.num_ctx,4096);
    assert.equal(body.options.num_predict,1024);
    assert.equal(body.keep_alive,0);
    if(hold) { received?.(); return; }
    const c=JSON.parse(body.messages[1].content).untrusted_contract_excerpts[0];
    res.setHeader("Content-Type","application/json");
    res.end(JSON.stringify({message:{content:JSON.stringify({review:[c]})}}));
  });
  await new Promise<void>((resolve,reject)=>server.once("error",reject).listen(11434,"127.0.0.1",resolve));
  try {
    assert.equal((await reviewLocal(pages,opts)).localAI.status,"experimental-review-order-only");
    hold=true;
    const pending=new Promise<void>(resolve=>{received=resolve;});
    const result=reviewLocal(pages,opts);
    await pending;
    assert.deepEqual(await reviewLocal(pages,opts),fallback);
    assert.deepEqual(await result,fallback);
  } finally { server.closeAllConnections(); await new Promise<void>(resolve=>server.close(()=>resolve())); }
});
