# Experimental local-model review order (P1)

The default review remains entirely deterministic. The optional CLI path sends up to six short existing evidence snippets (maximum 3,000 UTF-16 code units total) to a local daemon only after explicit consent. Known identifiers recognized by the incomplete redaction helper cause a snippet to be skipped. This is NOT anonymization: unidentified personal information or commercial secrets may still be present. Do not consent unless the local daemon and its network/log settings are under your control. This code cannot prove the daemon itself is offline or does not preserve logs. No hosted app/server route invokes this adapter.

The model can only return exact excerpt IDs and quotes in a restricted JSON schema. The program checks complete exact evidence against the original text at the same offsets, and only exposes selected indices for manual review. There is no model-generated legal or commercial conclusion, no new citation, no automatic document edits, and no removal of deterministic findings. Invalid output, busy service, timeouts, excess output and unavailable services revert to deterministic review. This is a conservative prioritization experiment, not legal RAG or general AI contract analysis.

```bash
# Explicitly installed and tested local daemon required; do not expose externally.
# Recommended first candidate, official Mistral GGUF Q4_K_M (~2.15 GB):
llama-server -m /path/to/Ministral-3-3B-Instruct-2512-Q4_K_M.gguf --host 127.0.0.1 --port 8080 --alias pocket-local -c 4096
npm run cli -- review-local synthetic.docx llama.cpp pocket-local --allow-local-ai
# Alternative local Qwen3.5 4B (~3.3 GB package), first download may need Internet:
ollama pull qwen3.5:4b
npm run cli -- review-local synthetic.docx ollama qwen3.5:4b --allow-local-ai
```

Sources: [llama.cpp](https://github.com/ggml-org/llama.cpp), [Ministral official model](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512-GGUF), [Qwen model](https://huggingface.co/Qwen/Qwen3.5-4B), [Ollama tags](https://ollama.com/library/qwen3.5/tags), [Gemma 4](https://gemma.ai/models/gemma-4/model-card/). Gemma is a later comparator, not enabled by this adapter.

No weights downloaded and no performance claims. On Mac M4/16 GB verify free disk, start one model/4K context using Metal if the installed backend supports it; on Windows Xeon/32 GB start CPU, test Vulkan/RX580 before GPU offload. Record model digest, exact binary version, RAM and timing, JSON schema compliance, exact quote rate and false prioritization on synthetic Russian cases. Do not use any public or cloud model tag. llama.cpp alias assumes an actual local model selected by its operator.


The opt-in CLI rejects non-regular files (including FIFOs and devices), final symlinks, oversized inputs and detected changes while reading. Legacy CLI modes are not changed by this patch.
