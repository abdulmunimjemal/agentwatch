import { describe, expect, it } from "vitest";

import {
  type AgentEvent,
  encodeEvent,
  isAgentEvent,
  parseJsonl,
} from "../src/index.js";

const sample: AgentEvent[] = [
  { type: "message", ts: 1, role: "user", text: "hi" },
  { type: "model", ts: 2, model: "gpt-4o", prompt: "answer", durationMs: 100 },
  { type: "tool-call", ts: 3, name: "search", args: { q: "tokyo" } },
  { type: "tool-result", ts: 4, name: "search", result: { hits: 3 }, durationMs: 50 },
  { type: "usage", ts: 5, inputTokens: 10, outputTokens: 20, model: "gpt-4o" },
  { type: "error", ts: 6, message: "boom" },
];

describe("event model JSONL round-trip", () => {
  it("encodes and re-parses each event losslessly", () => {
    const jsonl = sample.map(encodeEvent).join("\n");
    const parsed = parseJsonl(jsonl);
    expect(parsed).toEqual(sample);
  });

  it("skips blank lines and unparseable / non-event lines", () => {
    const jsonl = [
      "",
      "   ",
      "not json",
      JSON.stringify({ hello: "world" }),
      JSON.stringify({ type: "bogus", ts: 1 }),
      encodeEvent(sample[0]),
    ].join("\n");
    expect(parseJsonl(jsonl)).toEqual([sample[0]]);
  });

  it("tolerates a truncated trailing line (partial append)", () => {
    const good = sample.slice(0, 2).map(encodeEvent).join("\n");
    const jsonl = good + '\n{"type":"tool-call","ts":7,"na';
    expect(parseJsonl(jsonl)).toEqual(sample.slice(0, 2));
  });
});

describe("isAgentEvent", () => {
  it("accepts a valid event", () => {
    expect(isAgentEvent(sample[0])).toBe(true);
  });
  it("rejects non-objects and missing fields", () => {
    expect(isAgentEvent(null)).toBe(false);
    expect(isAgentEvent("x")).toBe(false);
    expect(isAgentEvent({ type: "message" })).toBe(false);
    expect(isAgentEvent({ ts: 1 })).toBe(false);
    expect(isAgentEvent({ type: "nope", ts: 1 })).toBe(false);
  });
});
