/**
 * agentwatch — record your AI agent's run as structured events and watch it
 * think, live, in a beautiful terminal dashboard.
 *
 * This is the library (record) entry point. The CLI (visualize) lives in
 * `cli.tsx` and ships as the `agentwatch` binary.
 */

export type {
  AgentEvent,
  AgentEventType,
  MessageEvent,
  ModelEvent,
  ToolCallEvent,
  ToolResultEvent,
  UsageEvent,
  ErrorEvent,
} from "./events.js";
export { encodeEvent, parseJsonl, isAgentEvent } from "./events.js";

export { createRecorder } from "./recorder.js";
export type { Recorder, RecorderOptions } from "./recorder.js";

export { recordStep } from "./ai-sdk.js";
export type {
  AiSdkStep,
  AiSdkToolCall,
  AiSdkToolResult,
  AiSdkUsage,
} from "./ai-sdk.js";

export { costOf, priceOf, PRICES } from "./cost.js";
export type { ModelPrice } from "./cost.js";

export { summarize, formatDuration, formatCost, compactValue } from "./session.js";
export type { SessionSummary } from "./session.js";
