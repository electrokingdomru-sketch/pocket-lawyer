export interface Model {
  complete(prompt: string): Promise<string>;
}
export function localModel(kind: "ollama" | "llama.cpp", model: string): Model {
  const url =
    kind === "ollama"
      ? "http://127.0.0.1:11434/api/chat"
      : "http://127.0.0.1:8080/v1/chat/completions";
  return {
    async complete(prompt) {
      const r = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!r.ok) throw Error("Model unavailable");
      const data = await r.json();
      const result =
        data.message?.content ?? data.choices?.[0]?.message?.content;
      if (typeof result !== "string") throw Error("Invalid model result");
      return result;
    },
  };
}
