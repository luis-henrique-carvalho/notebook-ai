import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/test-utils/postgres-db";

const mockExecute = vi.fn();
const mockCheckStorageHealth = vi.fn();

vi.mock("@/db", () => ({
  db: {
    execute: (...args: unknown[]) => mockExecute(...args),
  },
}));

vi.mock("@/lib/storage/s3-storage.server", () => ({
  checkStorageHealth: (...args: unknown[]) => mockCheckStorageHealth(...args),
}));

import { GET } from "./route";

describe("GET /api/health", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckStorageHealth.mockResolvedValue({ configured: false, ok: false });
  });

  it("returns 200 when PostgreSQL is reachable", async () => {
    const dbCtx = createTestDb();
    try {
      mockExecute.mockImplementation((query) =>
        dbCtx.db.execute(query as Parameters<typeof dbCtx.db.execute>[0]),
      );

      const response = await GET();
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        status: "ok",
        checks: { database: "ok" },
      });
    } finally {
      await dbCtx.cleanup();
    }
  });

  it("returns 503 when the database check fails", async () => {
    mockExecute.mockRejectedValue(new Error("connection refused"));

    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      status: "error",
      checks: { database: "error" },
    });
  });

  it("includes storage status when S3 is configured and returns 503 if storage is down", async () => {
    mockExecute.mockResolvedValue([]);
    mockCheckStorageHealth.mockResolvedValue({ configured: true, ok: false });

    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      status: "error",
      checks: { database: "ok", storage: "error" },
    });
  });
});
