import "server-only";

import { AI_INFER_EVENT, aiInferenceRequestSchema } from "@/lib/ai/ai.schemas";
import {
  AiConfigurationError,
  resolveAiTarget,
} from "@/lib/ai/ai-models.server";
import { inngest } from "@/lib/inngest/client";

export type EnqueueAiInferenceResult =
  | { ok: true; eventIds: string[] }
  | {
      ok: false;
      code: "VALIDATION_ERROR" | "CONFIGURATION_ERROR";
      error: string;
    };

/**
 * Validates an AI inference request, verifies provider configuration,
 * and enqueues the durable `app/ai.infer` background job for the caller.
 */
export async function enqueueAiInference(
  input: unknown,
  userId: string,
): Promise<EnqueueAiInferenceResult> {
  const parsed = aiInferenceRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      error: parsed.error.issues[0]?.message ?? "Invalid AI inference request.",
    };
  }

  try {
    resolveAiTarget({
      provider: parsed.data.provider,
      model: parsed.data.model,
    });
  } catch (error) {
    if (error instanceof AiConfigurationError) {
      return {
        ok: false,
        code: "CONFIGURATION_ERROR",
        error: error.message,
      };
    }
    throw error;
  }

  const response = await inngest.send({
    name: AI_INFER_EVENT,
    data: {
      ...parsed.data,
      userId,
    },
  });

  return {
    ok: true,
    eventIds: response.ids,
  };
}
