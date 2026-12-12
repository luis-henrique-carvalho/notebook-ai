import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetCurrentSession = vi.fn();
const mockInngestSend = vi.fn();

vi.mock("@/lib/session.server", () => ({
  getCurrentSession: () => mockGetCurrentSession(),
}));

vi.mock("@/lib/inngest/client", () => ({
  inngest: {
    send: (...args: unknown[]) => mockInngestSend(...args),
  },
}));

import { POST } from "./route";

describe("POST /api/inngest/trigger", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInngestSend.mockResolvedValue({ ids: ["evt_123"] });
  });

  it("returns 401 when caller is unauthenticated", async () => {
    mockGetCurrentSession.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost:3000/api/inngest/trigger", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ taskId: "task_1" }),
      }),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("returns 400 on malformed JSON or invalid Zod payload", async () => {
    mockGetCurrentSession.mockResolvedValue({
      user: { id: "usr_1", email: "ada@example.com" },
      session: { id: "ses_1" },
    });

    const badJsonResponse = await POST(
      new Request("http://localhost:3000/api/inngest/trigger", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{broken",
      }),
    );
    expect(badJsonResponse.status).toBe(400);

    const invalidPayloadResponse = await POST(
      new Request("http://localhost:3000/api/inngest/trigger", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ taskId: "" }),
      }),
    );
    expect(invalidPayloadResponse.status).toBe(400);
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("enqueues an Inngest event when authenticated with valid payload", async () => {
    mockGetCurrentSession.mockResolvedValue({
      user: { id: "usr_1", email: "ada@example.com" },
      session: { id: "ses_1" },
    });

    const response = await POST(
      new Request("http://localhost:3000/api/inngest/trigger", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          taskId: "task_abc",
          message: "Process report",
        }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.taskId).toBe("task_abc");
    expect(mockInngestSend).toHaveBeenCalledWith({
      name: "app/task.process",
      data: expect.objectContaining({
        taskId: "task_abc",
        userId: "usr_1",
        message: "Process report",
      }),
    });
  });
});
