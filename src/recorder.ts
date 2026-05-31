/**
 * The recorder: the write side of agentwatch.
 *
 * `createRecorder()` returns a small object whose methods push fully-formed
 * events into an in-memory array and, optionally, append them as JSONL to a
 * file. Recording itself is pure and synchronous; the only side effect is an
 * isolated, append-only file write guarded behind `out`.
 */

import { appendFileSync } from "node:fs";

import {
  type AgentEvent,
  type ErrorEvent,
  type MessageEvent,
  type ModelEvent,
  type ToolCallEvent,
  type ToolResultEvent,
  type UsageEvent,
  encodeEvent,
} from "./events.js";

export interface RecorderOptions {
  /** If set, every recorded event is appended as one JSONL line to this path. */
  out?: string;
  /** Clock, injectable for tests. Defaults to `Date.now`. */
  now?: () => number;
}

/** Fields of each event that the caller supplies (everything but `type`/`ts`). */
type Without<E extends AgentEvent> = Omit<E, "type" | "ts">;

export interface Recorder {
  /** Record a chat message. */
  message(input: Without<MessageEvent>): MessageEvent;
  /** Record a model invocation. */
  model(input: Without<ModelEvent>): ModelEvent;
  /** Record a tool call (the agent's decision to invoke a tool). */
  toolCall(input: Without<ToolCallEvent>): ToolCallEvent;
  /** Record a tool result. */
  toolResult(input: Without<ToolResultEvent>): ToolResultEvent;
  /** Record token usage. */
  usage(input: Without<UsageEvent>): UsageEvent;
  /** Record an error. */
  error(input: Without<ErrorEvent>): ErrorEvent;
  /** Every event recorded so far, in order. */
  readonly events: AgentEvent[];
  /** Flush/finish. Currently a no-op (writes are synchronous) but part of the contract. */
  close(): void;
}

/**
 * Create a {@link Recorder}. Pass `out` to also stream events to a JSONL file
 * (created/appended). The returned `events` array reflects the same stream.
 */
export function createRecorder(options: RecorderOptions = {}): Recorder {
  const { out, now = Date.now } = options;
  const events: AgentEvent[] = [];

  function push<E extends AgentEvent>(event: E): E {
    events.push(event);
    if (out) appendFileSync(out, encodeEvent(event) + "\n");
    return event;
  }

  return {
    events,
    message: (input) => push({ type: "message", ts: now(), ...input }),
    model: (input) => push({ type: "model", ts: now(), ...input }),
    toolCall: (input) => push({ type: "tool-call", ts: now(), ...input }),
    toolResult: (input) => push({ type: "tool-result", ts: now(), ...input }),
    usage: (input) => push({ type: "usage", ts: now(), ...input }),
    error: (input) => push({ type: "error", ts: now(), ...input }),
    close: () => {},
  };
}
