"use server";

import type { AiInferenceRequest } from "@/lib/ai/ai.schemas";
import { getCurrentSession } from "@/lib/session.server";
import { enqueueAiInference } from "./ai.server";

export type TriggerAiInferenceActionResult =
  | { ok: true; eventIds: string[] }
  | {
      ok: false;
      code: "UNAUTHORIZED" | "VALIDATION_ERROR" | "CONFIGURATION_ERROR";
      error: string;
    };

/**
 * Authenticated Server Action that validates an AI inference request
 * and enqueues a durable `app/ai.infer` Inngest background job.
 */
export async function triggerAiInferenceAction(
  input: AiInferenceRequest | Record<string, unknown>,
): Promise<TriggerAiInferenceActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      error: "Authentication is required to trigger AI inference.",
    };
  }

  return enqueueAiInference(input, session.user.id);
}
