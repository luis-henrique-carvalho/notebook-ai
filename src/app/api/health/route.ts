import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { checkStorageHealth } from "@/lib/storage/s3-storage.server";

export const dynamic = "force-dynamic";

export type HealthCheckStatus = "ok" | "error";

export interface HealthResponseBody {
  status: HealthCheckStatus;
  checks: {
    database: HealthCheckStatus;
    storage?: HealthCheckStatus;
  };
}

/**
 * Lightweight readiness endpoint verifying live PostgreSQL connectivity
 * and optional S3-compatible object storage health when configured.
 * GET /api/health
 */
export async function GET() {
  let databaseOk = false;
  try {
    await db.execute(sql`SELECT 1`);
    databaseOk = true;
  } catch {
    databaseOk = false;
  }

  const storageHealth = await checkStorageHealth();
  const storageOk = !storageHealth.configured || storageHealth.ok;
  const allHealthy = databaseOk && storageOk;

  const checks: HealthResponseBody["checks"] = {
    database: databaseOk ? "ok" : "error",
  };
  if (storageHealth.configured) {
    checks.storage = storageHealth.ok ? "ok" : "error";
  }

  return NextResponse.json<HealthResponseBody>(
    {
      status: allHealthy ? "ok" : "error",
      checks,
    },
    { status: allHealthy ? 200 : 503 },
  );
}
