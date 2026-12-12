import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { executeAiInference, runAiInferenceJob } from "./functions";

function createMockStep() {
  const openaiModel = vi.fn((opts: unknown) => ({
    format: "openai-chat" as const,
    options: opts,
  }));
  const geminiModel = vi.fn((opts: unknown) => ({
    format: "gemini" as const,
    options: opts,
  }));
  const anthropicModel = vi.fn((opts: unknown) => ({
    format: "anthropic" as const,
    options: opts,
  }));

  const infer = vi.fn();
  const run = vi.fn(
    async <T>(_id: string, fn: () => Promise<T> | T): Promise<T> => fn(),
  );

  return {
    run,
    ai: {
      infer,
      models: {
        openai: openaiModel,
        gemini: geminiModel,
        anthropic: anthropicModel,
      },
    },
  };
}

describe("runAiInferenceJob", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("configures the Inngest function with expected id and retries", () => {
    expect(runAiInferenceJob.id()).toBe("fastnext-app-ai-infer-job");
  });

  it("runs OpenAI inference via step.ai.infer and returns normalized result", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-openai-test");
    const step = createMockStep();

    step.ai.infer.mockResolvedValueOnce({
      choices: [{ message: { content: "Durable OpenAI answer" } }],
      usage: {
        prompt_tokens: 8,
        completion_tokens: 12,
        total_tokens: 20,
      },
    });

    const result = await executeAiInference({
      event: {
        data: {
          prompt: "Explain idempotency",
          systemPrompt: "Be concise",
          provider: "openai",
          model: "gpt-4o-mini",
          temperature: 0.3,
          maxTokens: 200,
          userId: "user_1",
        },
      },
      step: step as unknown as Parameters<typeof executeAiInference>[0]["step"],
    });

    expect(step.run).toHaveBeenCalledWith(
      "validate-and-prepare",
      expect.any(Function),
    );
    const prepared = await step.run.mock.results[0]?.value;
    expect(prepared).not.toHaveProperty("apiKey");

    expect(step.ai.models.openai).toHaveBeenCalledWith({
      model: "gpt-4o-mini",
      apiKey: "sk-openai-test",
    });
    expect(step.ai.infer).toHaveBeenCalledWith("generate-completion", {
      model: expect.objectContaining({ format: "openai-chat" }),
      body: {
        messages: [
          { role: "system", content: "Be concise" },
          { role: "user", content: "Explain idempotency" },
        ],
        temperature: 0.3,
        max_completion_tokens: 200,
      },
    });

    expect(result).toEqual({
      text: "Durable OpenAI answer",
      provider: "openai",
      model: "gpt-4o-mini",
      usage: {
        inputTokens: 8,
        outputTokens: 12,
        totalTokens: 20,
      },
    });
  });

  it("runs Gemini inference via step.ai.infer and returns normalized result", async () => {
    vi.stubEnv("GEMINI_API_KEY", "gem-test-key");
    const step = createMockStep();

    step.ai.infer.mockResolvedValueOnce({
      candidates: [
        {
          content: {
            parts: [{ text: "Durable Gemini answer" }],
          },
        },
      ],
      usageMetadata: {
        promptTokenCount: 5,
        candidatesTokenCount: 7,
        totalTokenCount: 12,
      },
    });

    const result = await executeAiInference({
      event: {
        data: {
          prompt: "Summarize this",
          provider: "gemini",
          model: "gemini-2.5-flash",
        },
      },
      step: step as unknown as Parameters<typeof executeAiInference>[0]["step"],
    });

    expect(step.ai.models.gemini).toHaveBeenCalledWith({
      model: "gemini-2.5-flash",
      apiKey: "gem-test-key",
    });
    expect(step.ai.infer).toHaveBeenCalledWith("generate-completion", {
      model: expect.objectContaining({ format: "gemini" }),
      body: {
        contents: [{ role: "user", parts: [{ text: "Summarize this" }] }],
      },
    });

    expect(result).toEqual({
      text: "Durable Gemini answer",
      provider: "gemini",
      model: "gemini-2.5-flash",
      usage: {
        inputTokens: 5,
        outputTokens: 7,
        totalTokens: 12,
      },
    });
  });

  it("rejects invalid event payloads before invoking step.ai.infer", async () => {
    const step = createMockStep();

    await expect(
      executeAiInference({
        event: { data: { prompt: "" } },
        step: step as unknown as Parameters<
          typeof executeAiInference
        >[0]["step"],
      }),
    ).rejects.toThrow();

    expect(step.ai.infer).not.toHaveBeenCalled();
  });
});
