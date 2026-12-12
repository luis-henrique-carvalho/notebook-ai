import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetCurrentSession = vi.fn();
const mockEmailsSend = vi.fn();

vi.mock("@/lib/session.server", () => ({
  getCurrentSession: () => mockGetCurrentSession(),
}));

vi.mock("@/lib/resend", () => ({
  resend: {
    emails: {
      send: (...args: unknown[]) => mockEmailsSend(...args),
    },
  },
}));

import { POST } from "./route";

describe("POST /api/emails/send", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEmailsSend.mockResolvedValue({
      data: { id: "email_123" },
      error: null,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 401 when caller is unauthenticated", async () => {
    mockGetCurrentSession.mockResolvedValue(null);

    const request = new Request("http://localhost:3000/api/emails/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        to: "ada@example.com",
        subject: "Hello",
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("returns 400 on malformed JSON or invalid Zod payload", async () => {
    mockGetCurrentSession.mockResolvedValue({
      user: { id: "usr_1", email: "ada@example.com" },
      session: { id: "ses_1" },
    });

    const badJsonResponse = await POST(
      new Request("http://localhost:3000/api/emails/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{not-json",
      }),
    );
    expect(badJsonResponse.status).toBe(400);

    const invalidPayloadResponse = await POST(
      new Request("http://localhost:3000/api/emails/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          to: "not-an-email",
          subject: "",
        }),
      }),
    );
    expect(invalidPayloadResponse.status).toBe(400);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("sends email using RESEND_FROM_EMAIL when authenticated", async () => {
    vi.stubEnv("RESEND_FROM_EMAIL", "Support <support@notebookai.test>");
    mockGetCurrentSession.mockResolvedValue({
      user: { id: "usr_1", email: "ada@example.com" },
      session: { id: "ses_1" },
    });

    const response = await POST(
      new Request("http://localhost:3000/api/emails/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          to: "ada@example.com",
          subject: "Welcome",
          html: "<p>Welcome!</p>",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockEmailsSend).toHaveBeenCalledWith({
      from: "Support <support@notebookai.test>",
      to: "ada@example.com",
      subject: "Welcome",
      html: "<p>Welcome!</p>",
    });
  });

  it("falls back to safe default sender when RESEND_FROM_EMAIL is unset", async () => {
    vi.stubEnv("RESEND_FROM_EMAIL", "");
    mockGetCurrentSession.mockResolvedValue({
      user: { id: "usr_1", email: "ada@example.com" },
      session: { id: "ses_1" },
    });

    const response = await POST(
      new Request("http://localhost:3000/api/emails/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          to: "ada@example.com",
          subject: "Welcome",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockEmailsSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "NotebookAi <onboarding@resend.dev>",
      }),
    );
  });
});
