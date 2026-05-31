/**
 * The agentwatch event model.
 *
 * An agent run is recorded as a flat, ordered stream of JSON-serializable
 * events. Each event carries a `ts` (epoch milliseconds) and a `type`
 * discriminator. Everything here is plain data — no classes, no behaviour —
 * so a stream round-trips losslessly through JSONL.
 */

/** A chat message produced or consumed by the agent. */
export interface MessageEvent {
  type: "message";
  ts: number;
  role: "system" | "user" | "assistant" | "tool";
  text: string;
}

/** A model invocation (one LLM call / step). */
export interface ModelEvent {
  type: "model";
  ts: number;
  model: string;
  /** Short, human-readable summary of the prompt that was sent. */
  prompt: string;
  /** Wall-clock duration of the call, in milliseconds. */
  durationMs?: number;
}

/** The agent decided to call a tool. */
export interface ToolCallEvent {
  type: "tool-call";
  ts: number;
  name: string;
  /** Arguments passed to the tool (arbitrary JSON). */
  args: unknown;
}

/** A tool finished and returned a result. */
export interface ToolResultEvent {
  type: "tool-result";
  ts: number;
  name: string;
  /** Value the tool returned (arbitrary JSON). */
  result: unknown;
  /** Wall-clock duration of the tool, in milliseconds. */
  durationMs?: number;
}

/** Token usage reported for a model call. */
export interface UsageEvent {
  type: "usage";
  ts: number;
  inputTokens: number;
  outputTokens: number;
  model?: string;
}

/** Something went wrong. */
export interface ErrorEvent {
  type: "error";
  ts: number;
  message: string;
}

/** The discriminated union of every recordable event. */
export type AgentEvent =
  | MessageEvent
  | ModelEvent
  | ToolCallEvent
  | ToolResultEvent
  | UsageEvent
  | ErrorEvent;

/** Every event type's discriminator string. */
export type AgentEventType = AgentEvent["type"];

const EVENT_TYPES = new Set<AgentEventType>([
  "message",
  "model",
  "tool-call",
  "tool-result",
  "usage",
  "error",
]);

/** Type guard: is `value` a structurally-valid {@link AgentEvent}? */
export function isAgentEvent(value: unknown): value is AgentEvent {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.type === "string" &&
    EVENT_TYPES.has(e.type as AgentEventType) &&
    typeof e.ts === "number"
  );
}

/** Serialize a single event to one JSONL line (no trailing newline). */
export function encodeEvent(event: AgentEvent): string {
  return JSON.stringify(event);
}

/**
 * Parse a JSONL string into events. Blank lines are skipped. Lines that do
 * not parse, or do not look like an {@link AgentEvent}, are ignored so a
 * partially-written tail line (during `--follow`) never crashes the reader.
 */
export function parseJsonl(text: string): AgentEvent[] {
  const events: AgentEvent[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (isAgentEvent(parsed)) events.push(parsed);
  }
  return events;
}
