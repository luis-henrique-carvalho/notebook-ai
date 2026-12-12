import { NextResponse } from "next/server";
import { streamStorageObjectResponse } from "@/lib/storage/s3-http.server";
import {
  buildUserObjectKey,
  isStorageConfigured,
} from "@/lib/storage/s3-storage.server";

const AVATAR_CACHE_CONTROL = "public, max-age=31536000, immutable";

/**
 * Streams a user's stored avatar object from S3, strictly restricted to `users/<id>/avatar/<file>`.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> },
): Promise<Response> {
  const { key } = await context.params;
  if (!Array.isArray(key) || key.length !== 2) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isStorageConfigured()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [userId, fileName] = key;
  let storageKey: string;
  try {
    storageKey = buildUserObjectKey(userId, "avatar", fileName);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const response = await streamStorageObjectResponse({
    storageKey,
    cacheControl: AVATAR_CACHE_CONTROL,
  });

  if (!response) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return response;
}
