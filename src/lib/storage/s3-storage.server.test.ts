import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetSignedUrl = vi.fn(
  async (_client: unknown, command: { input: { Key?: string } }) =>
    `https://signed.example.com/${command.input.Key ?? ""}`,
);

vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: (...args: unknown[]) =>
    mockGetSignedUrl(args[0], args[1] as { input: { Key?: string } }),
}));

import {
  buildUserObjectKey,
  checkStorageHealth,
  createPresignedDownloadUrl,
  createPresignedUploadUrl,
  deleteStorageObject,
  isStorageConfigured,
  readStorageObject,
  uploadStorageObject,
} from "./s3-storage.server";

const originalEnv = { ...process.env };

function setConfiguredS3Env() {
  process.env.S3_ENDPOINT = "http://localhost:9010";
  process.env.S3_REGION = "us-east-1";
  process.env.S3_BUCKET = "notebookai";
  process.env.S3_ACCESS_KEY_ID = "s3admin";
  process.env.S3_SECRET_ACCESS_KEY = "s3admin123";
  process.env.S3_FORCE_PATH_STYLE = "true";
}

describe("s3-storage.server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setConfiguredS3Env();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("buildUserObjectKey", () => {
    it("builds sanitized user-scoped keys", () => {
      expect(buildUserObjectKey("usr_123", "avatar", "photo 1.png")).toBe(
        "users/usr_123/avatar/photo-1.png",
      );
      expect(
        buildUserObjectKey("usr_123", "/exports/2026/", "report.pdf"),
      ).toBe("users/usr_123/exports/2026/report.pdf");
    });

    it("blocks path traversal in userId, folder, and fileName", () => {
      expect(() => buildUserObjectKey("../admin", "avatar", "a.png")).toThrow();
      expect(() =>
        buildUserObjectKey("usr_123", "../secrets", "a.png"),
      ).toThrow();
      expect(() =>
        buildUserObjectKey("usr_123", "avatar", "../secret.png"),
      ).toThrow();
      expect(() =>
        buildUserObjectKey("usr_123", "avatar", "sub/file.png"),
      ).toThrow();
    });
  });

  describe("isStorageConfigured & checkStorageHealth", () => {
    it("skips gracefully when S3 env vars are missing", async () => {
      delete process.env.S3_BUCKET;
      delete process.env.S3_ACCESS_KEY_ID;
      delete process.env.S3_SECRET_ACCESS_KEY;

      expect(isStorageConfigured()).toBe(false);
      await expect(checkStorageHealth()).resolves.toEqual({
        configured: false,
        ok: false,
      });
    });

    it("checks bucket health when configured", async () => {
      const mockSend = vi.fn().mockResolvedValueOnce({});
      const fakeClient = { send: mockSend } as unknown as S3Client;

      await expect(checkStorageHealth(fakeClient)).resolves.toEqual({
        configured: true,
        ok: true,
      });
      expect(mockSend).toHaveBeenCalledWith(expect.any(HeadBucketCommand));
    });

    it("returns ok: false when HeadBucketCommand fails", async () => {
      const mockSend = vi.fn().mockRejectedValueOnce(new Error("unreachable"));
      const fakeClient = { send: mockSend } as unknown as S3Client;

      await expect(checkStorageHealth(fakeClient)).resolves.toEqual({
        configured: true,
        ok: false,
      });
    });
  });

  describe("object operations with mocked S3Client", () => {
    it("uploads, reads, deletes, and creates presigned URLs", async () => {
      const payload = new Uint8Array([1, 2, 3, 4]);
      const mockSend = vi.fn(async (command: unknown) => {
        if (command instanceof GetObjectCommand) {
          return {
            ContentType: "image/png",
            Body: {
              transformToByteArray: async () => payload,
            },
          };
        }
        return {};
      });
      const fakeClient = { send: mockSend } as unknown as S3Client;

      const key = "users/usr_1/avatar/test.png";
      await expect(
        uploadStorageObject(
          { key, body: payload, contentType: "image/png" },
          fakeClient,
        ),
      ).resolves.toBe(key);
      expect(mockSend).toHaveBeenCalledWith(expect.any(PutObjectCommand));

      await expect(readStorageObject(key, fakeClient)).resolves.toEqual(
        payload,
      );
      expect(mockSend).toHaveBeenCalledWith(expect.any(GetObjectCommand));

      await expect(
        deleteStorageObject(key, fakeClient),
      ).resolves.toBeUndefined();
      expect(mockSend).toHaveBeenCalledWith(expect.any(DeleteObjectCommand));

      await expect(
        createPresignedUploadUrl(
          { key, contentType: "image/png", expiresInSeconds: 120 },
          fakeClient,
        ),
      ).resolves.toBe(`https://signed.example.com/${key}`);

      await expect(
        createPresignedDownloadUrl({ key, expiresInSeconds: 120 }, fakeClient),
      ).resolves.toBe(`https://signed.example.com/${key}`);
    });
  });
});
