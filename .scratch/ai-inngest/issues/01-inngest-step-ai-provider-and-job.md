# 01: Native Inngest step.ai Provider Config & Durable Inference BackgroundJob

**What to build:** Build a zero-business-logic, generic AI inference infrastructure using Inngest's native `step.ai.infer()` and `step.ai.models.*` adapters (`openai`, `gemini`, `anthropic`), backed by Zod payload schemas, environment-based provider/model resolution, and a registered durable `runAiInferenceJob` `BackgroundJob` that normalizes completion output and retries transient provider failures automatically.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Environment configuration documents optional `AI_DEFAULT_PROVIDER`, `AI_DEFAULT_MODEL`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, and `ANTHROPIC_API_KEY` without blocking app startup when omitted
- [ ] Zod schemas validate prompt, optional system prompt, allowed provider union, model override, and bounded temperature/maxTokens parameters
- [ ] Server-only provider resolver selects the requested or default `step.ai.models.*` adapter and throws a clear configuration error if the required provider API key is missing
- [ ] `runAiInferenceJob` is registered on the Inngest serve endpoint, invokes `step.ai.infer()` with provider-appropriate body formatting, and returns normalized `{ text, provider, model, usage }`
- [ ] Vitest unit and mocked-step execution tests pass across OpenAI and Gemini configurations
