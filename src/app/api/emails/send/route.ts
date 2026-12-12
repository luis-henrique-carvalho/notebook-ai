import { NextResponse } from "next/server";
import { z } from "zod";
import { resend } from "@/lib/resend";
import { getCurrentSession } from "@/lib/session.server";

const DEFAULT_FROM_EMAIL = "NotebookAi <onboarding@resend.dev>";

const sendEmailSchema = z.object({
  to: z.union([
    z.string().trim().email(),
    z.array(z.string().trim().email()).min(1),
  ]),
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1).optional(),
});

/**
 * Authenticated utility endpoint to send transactional emails via Resend.
 */
export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  const parsed = sendEmailSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
    const data = await resend.emails.send({
      from,
      to: parsed.data.to,
      subject: parsed.data.subject,
      html: parsed.data.html || "<p>Hello from NotebookAi!</p>",
    });

    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
