import { NonRetriableError, type GetStepTools } from "inngest";
import {
  AI_INFER_EVENT,
  aiInferenceEventDataSchema,
  type AiInferenceResult,
} from "@/lib/ai/ai.schemas";
import {
  AiConfigurationError,
  DEFAULT_ANTHROPIC_MAX_TOKENS,
  buildAnthropicBody,
  buildGeminiBody,
  buildOpenAiBody,
  normalizeAnthropicOutput,
  normalizeGeminiOutput,
  normalizeOpenAiOutput,
  resolveAiModelName,
  resolveAiProvider,
  resolveAiProviderApiKey,
} from "@/lib/ai/ai-models.server";
import { inngest } from "./client";

type InngestStepTools = GetStepTools<typeof inngest>;

export async function executeAiInference({
  event,
  step,
}: {
  event: { data: unknown };
  step: InngestStepTools;
}): Promise<AiInferenceResult> {
  const prepared = await step.run("validate-and-prepare", async () => {
    const parsed = aiInferenceEventDataSchema.safeParse(event.data);
    if (!parsed.success) {
      throw new NonRetriableError(
        `Invalid AI inference payload: ${parsed.error.issues[0]?.message ?? "validation failed"}`,
      );
    }

    try {
      const provider = resolveAiProvider(parsed.data.provider);
      const model = resolveAiModelName(provider, parsed.data.model);
      // Verify key presence without persisting secret in step output.
      resolveAiProviderApiKey(provider);

      return {
        request: parsed.data,
        provider,
        model,
      };
    } catch (error) {
      if (error instanceof AiConfigurationError) {
        throw new NonRetriableError(error.message);
      }
      throw error;
    }
  });

  const apiKey = resolveAiProviderApiKey(prepared.provider);

  if (prepared.provider === "openai") {
    const output = await step.ai.infer("generate-completion", {
      model: step.ai.models.openai({ model: prepared.model, apiKey }),
      body: buildOpenAiBody(prepared.request),
    });
    return normalizeOpenAiOutput(prepared.model, output);
  }

  if (prepared.provider === "gemini") {
    const output = await step.ai.infer("generate-completion", {
      model: step.ai.models.gemini({ model: prepared.model, apiKey }),
      body: buildGeminiBody(prepared.request),
    });
    return normalizeGeminiOutput(prepared.model, output);
  }

  const maxTokens = prepared.request.maxTokens ?? DEFAULT_ANTHROPIC_MAX_TOKENS;
  const output = await step.ai.infer("generate-completion", {
    model: step.ai.models.anthropic({
      model: prepared.model,
      apiKey,
      defaultParameters: { max_tokens: maxTokens },
    }),
    body: buildAnthropicBody(prepared.request),
  });
  return normalizeAnthropicOutput(prepared.model, output);
}

/**
 * Durable AI inference BackgroundJob using Inngest native `step.ai.infer`.
 */
export const runAiInferenceJob = inngest.createFunction(
  {
    id: "ai-infer-job",
    name: "Run AI Inference Background Job",
    retries: 3,
  },
  { event: AI_INFER_EVENT },
  executeAiInference,
);

/**
 * Example 1: Event-driven Background Job
 * Triggered by sending an event with name: 'app/task.process'
 * Demonstrates multi-step durable execution with retries and sleep.
 */
export const processTaskBackgroundJob = inngest.createFunction(
  {
    id: "process-task-job",
    name: "Process Task Background Job",
    retries: 3,
  },
  { event: "app/task.process" },
  async ({ event, step }) => {
    // Step 1: Initialize background task
    const initialResult = await step.run("init-task", async () => {
      console.log(
        "Starting background processing for task payload:",
        event.data,
      );
      return {
        taskId: event.data?.taskId || "task_default",
        status: "initialized",
      };
    });

    // Step 2: Pause or simulate asynchronous workflow delays
    await step.sleep("wait-for-processing", "2s");

    // Step 3: Complete background processing
    const completedResult = await step.run("complete-task", async () => {
      console.log("Completed processing task:", initialResult.taskId);
      return {
        taskId: initialResult.taskId,
        status: "completed",
        completedAt: new Date().toISOString(),
      };
    });

    return {
      success: true,
      data: completedResult,
    };
  },
);

/**
 * Example 2: Scheduled Cron Job
 * Triggered automatically on a recurring schedule (e.g. daily at midnight: '0 0 * * *')
 */
export const dailySyncScheduledJob = inngest.createFunction(
  {
    id: "daily-sync-job",
    name: "Daily Sync Scheduled Cron Job",
  },
  { cron: "0 0 * * *" }, // Runs every day at 00:00 UTC
  async ({ step }) => {
    const syncResult = await step.run("run-scheduled-sync", async () => {
      console.log("Running scheduled daily maintenance & sync...");
      return {
        syncedRecords: 0,
        syncedAt: new Date().toISOString(),
      };
    });

    return {
      success: true,
      summary: syncResult,
    };
  },
);
