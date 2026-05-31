/**
 * Vercel AI SDK adapter.
 *
 * This module deliberately does NOT import the `ai` package. It only models
 * the *shape* of the object the SDK hands to `onStepFinish`, so agentwatch
 * stays a zero-runtime-dependency-on-`ai` library. The one-line integration:
 *
 * ```ts
 * import { generateText } from "ai";
 * import { createRecorder, recordStep } from "agentwatch";
 *
 * const rec = createRecorder({ out: "session.jsonl" });
 * await generateText({
 *   model,
 *   prompt,
 *   onStepFinish: (step) => recordStep(rec, step),
 * });
 * ```
 */

import type { Recorder } from "./recorder.js";

/** Minimal shape of an AI-SDK tool call on a step. */
export interface AiSdkToolCall {
  toolName: string;
  args?: unknown;
}

/** Minimal shape of an AI-SDK tool result on a step. */
export interface AiSdkToolResult {
  toolName: string;
  result?: unknown;
}

/** Minimal shape of AI-SDK usage on a step. */
export interface AiSdkUsage {
  promptTokens?: number;
  completionTokens?: number;
  /** Newer AI SDK versions name these differently; both are accepted. */
  inputTokens?: number;
  outputTokens?: number;
}

/**
 * Minimal structural type for the step passed to `onStepFinish`. Every field
 * is optional so partial / future-version steps degrade gracefully.
 */
export interface AiSdkStep {
  text?: string;
  toolCalls?: AiSdkToolCall[];
  toolResults?: AiSdkToolResult[];
  usage?: AiSdkUsage;
  /** Some versions surface the resolved model id here. */
  model?: string;
  /** Some versions surface timing here. */
  durationMs?: number;
}

function inputTokensOf(usage: AiSdkUsage): number {
  return usage.inputTokens ?? usage.promptTokens ?? 0;
}

function outputTokensOf(usage: AiSdkUsage): number {
  return usage.outputTokens ?? usage.completionTokens ?? 0;
}

/**
 * Map a single AI-SDK `onStepFinish` step into agentwatch events, recording
 * them in order: assistant text (if any) → tool calls → tool results → usage.
 * Returns nothing; everything is recorded through `recorder`.
 */
export function recordStep(recorder: Recorder, step: AiSdkStep): void {
  if (step.text && step.text.trim()) {
    recorder.message({ role: "assistant", text: step.text });
  }

  for (const call of step.toolCalls ?? []) {
    recorder.toolCall({ name: call.toolName, args: call.args });
  }

  for (const result of step.toolResults ?? []) {
    recorder.toolResult({ name: result.toolName, result: result.result });
  }

  if (step.usage) {
    recorder.usage({
      inputTokens: inputTokensOf(step.usage),
      outputTokens: outputTokensOf(step.usage),
      model: step.model,
    });
  }
}
