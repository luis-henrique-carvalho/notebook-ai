import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export type HealthCheckStatus = "ok" | "error";

export interface HealthResponseBody {
  status: HealthCheckStatus;
  checks: {
    database: HealthCheckStatus;
  };
}

/**
 * Lightweight readiness endpoint verifying live PostgreSQL connectivity.
 * GET /api/health
 */
export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);

    return NextResponse.json<HealthResponseBody>(
      {
        status: "ok",
        checks: {
          database: "ok",
        },
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json<HealthResponseBody>(
      {
        status: "error",
        checks: {
          database: "error",
        },
      },
      { status: 503 },
    );
  }
}
