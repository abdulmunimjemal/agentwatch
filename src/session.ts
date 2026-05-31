/**
 * Session summarization: turn a flat event stream into the aggregate numbers
 * the dashboard header and `--json` output need.
 */

import { costOf } from "./cost.js";
import type { AgentEvent } from "./events.js";

export interface SessionSummary {
  /** Total number of events. */
  events: number;
  /** Number of `model` events (≈ reasoning steps). */
  steps: number;
  /** Distinct tool names that were called. */
  tools: string[];
  /** Number of `tool-call` events. */
  toolCalls: number;
  /** Number of `error` events. */
  errors: number;
  /** Summed input tokens across usage events. */
  inputTokens: number;
  /** Summed output tokens across usage events. */
  outputTokens: number;
  /** Estimated total USD cost (see {@link costOf}). */
  costUsd: number;
  /** Wall-clock span from first to last event, in milliseconds. */
  durationMs: number;
}

/** Compute an aggregate {@link SessionSummary} for a list of events. */
export function summarize(events: AgentEvent[]): SessionSummary {
  const tools = new Set<string>();
  let steps = 0;
  let toolCalls = 0;
  let errors = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let costUsd = 0;
  let minTs = Infinity;
  let maxTs = -Infinity;

  for (const e of events) {
    if (e.ts < minTs) minTs = e.ts;
    if (e.ts > maxTs) maxTs = e.ts;
    switch (e.type) {
      case "model":
        steps += 1;
        break;
      case "tool-call":
        toolCalls += 1;
        tools.add(e.name);
        break;
      case "error":
        errors += 1;
        break;
      case "usage":
        inputTokens += e.inputTokens;
        outputTokens += e.outputTokens;
        costUsd += costOf(e);
        break;
      default:
        break;
    }
  }

  return {
    events: events.length,
    steps,
    tools: [...tools],
    toolCalls,
    errors,
    inputTokens,
    outputTokens,
    costUsd,
    durationMs: events.length ? maxTs - minTs : 0,
  };
}

/** Format a millisecond duration compactly, e.g. `820ms`, `3.4s`, `1m12s`. */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  const rem = Math.round(s % 60);
  return `${m}m${rem}s`;
}

/** Format a USD cost, e.g. `$0.0042` or `$1.20`. */
export function formatCost(usd: number): string {
  if (usd === 0) return "$0";
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
}

/** Compactly stringify arbitrary JSON for one-line display, truncated to `max`. */
export function compactValue(value: unknown, max = 60): string {
  let text: string;
  if (typeof value === "string") {
    text = value;
  } else if (value === undefined) {
    text = "";
  } else {
    try {
      text = JSON.stringify(value);
    } catch {
      text = String(value);
    }
  }
  text = text.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "…";
}
