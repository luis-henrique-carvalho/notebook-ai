import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/session.server", () => ({
  getCurrentSession: vi.fn(),
}));

vi.mock("@/lib/inngest/client", () => ({
  inngest: {
    send: vi.fn(),
  },
}));

import { inngest } from "@/lib/inngest/client";
import { getCurrentSession } from "@/lib/session.server";
import { triggerAiInferenceAction } from "./ai.actions";

const mockGetCurrentSession = vi.mocked(getCurrentSession);
const mockInngestSend = vi.mocked(inngest.send);

function createAuthenticatedSession(userId = "user_123") {
  return {
    user: {
      id: userId,
      name: "Ada Lovelace",
      email: "ada@example.com",
      emailVerified: true,
      image: null,
    },
    session: {
      id: "sess_123",
      expiresAt: new Date(Date.now() + 60_000),
    },
  };
}

describe("triggerAiInferenceAction", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("rejects unauthenticated callers without enqueuing an Inngest event", async () => {
    mockGetCurrentSession.mockResolvedValueOnce(null);

    const result = await triggerAiInferenceAction({
      prompt: "Hello world",
    });

    expect(result).toEqual({
      ok: false,
      code: "UNAUTHORIZED",
      error: "Authentication is required to trigger AI inference.",
    });
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("rejects invalid payloads via Zod before checking keys or sending events", async () => {
    mockGetCurrentSession.mockResolvedValueOnce(createAuthenticatedSession());

    const result = await triggerAiInferenceAction({
      prompt: "   ",
      temperature: 5,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("VALIDATION_ERROR");
      expect(result.error).toBeTruthy();
    }
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("returns CONFIGURATION_ERROR when the selected provider API key is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    mockGetCurrentSession.mockResolvedValueOnce(createAuthenticatedSession());

    const result = await triggerAiInferenceAction({
      prompt: "Summarize this text.",
      provider: "gemini",
    });

    expect(result).toEqual({
      ok: false,
      code: "CONFIGURATION_ERROR",
      error: 'Missing GEMINI_API_KEY for AI provider "gemini".',
    });
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("enqueues app/ai.infer with sanitized payload and server userId when valid", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test-key");
    mockGetCurrentSession.mockResolvedValueOnce(
      createAuthenticatedSession("user_abc"),
    );
    mockInngestSend.mockResolvedValueOnce({
      ids: ["evt_001"],
    });

    const result = await triggerAiInferenceAction({
      prompt: "  Draft a short summary.  ",
      systemPrompt: "  Keep it factual. ",
      provider: "openai",
      model: "gpt-4o-mini",
      temperature: 0.4,
      maxTokens: 300,
      metadata: { source: "unit-test" },
    });

    expect(mockInngestSend).toHaveBeenCalledWith({
      name: "app/ai.infer",
      data: {
        prompt: "Draft a short summary.",
        systemPrompt: "Keep it factual.",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.4,
        maxTokens: 300,
        metadata: { source: "unit-test" },
        userId: "user_abc",
      },
    });

    expect(result).toEqual({
      ok: true,
      eventIds: ["evt_001"],
    });
  });
});
