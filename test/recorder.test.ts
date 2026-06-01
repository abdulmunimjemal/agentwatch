import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createRecorder, parseJsonl, recordStep } from "../src/index.js";
import type { AiSdkStep } from "../src/ai-sdk.js";

describe("createRecorder", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "agentwatch-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("records events in order with a fixed clock", () => {
    let t = 1000;
    const rec = createRecorder({ now: () => t++ });
    rec.message({ role: "user", text: "hi" });
    rec.model({ model: "gpt-4o", prompt: "answer" });
    rec.toolCall({ name: "search", args: { q: "x" } });
    rec.close();
    expect(rec.events).toEqual([
      { type: "message", ts: 1000, role: "user", text: "hi" },
      { type: "model", ts: 1001, model: "gpt-4o", prompt: "answer" },
      { type: "tool-call", ts: 1002, name: "search", args: { q: "x" } },
    ]);
  });

  it("appends one JSONL line per event when `out` is set", () => {
    const out = join(dir, "session.jsonl");
    let t = 0;
    const rec = createRecorder({ out, now: () => t++ });
    rec.usage({ inputTokens: 10, outputTokens: 5, model: "gpt-4o" });
    rec.error({ message: "oops" });
    rec.close();
    const onDisk = parseJsonl(readFileSync(out, "utf8"));
    expect(onDisk).toEqual(rec.events);
    expect(onDisk).toHaveLength(2);
  });
});

describe("recordStep (AI SDK adapter)", () => {
  it("maps text, tool calls, tool results and usage in order", () => {
    let t = 0;
    const rec = createRecorder({ now: () => t++ });
    const step: AiSdkStep = {
      text: "Let me check the weather.",
      toolCalls: [{ toolName: "getWeather", args: { city: "Tokyo" } }],
      toolResults: [{ toolName: "getWeather", result: { tempC: 18 } }],
      usage: { promptTokens: 100, completionTokens: 40 },
      model: "gpt-4o",
    };
    recordStep(rec, step);
    expect(rec.events).toEqual([
      { type: "message", ts: 0, role: "assistant", text: "Let me check the weather." },
      { type: "tool-call", ts: 1, name: "getWeather", args: { city: "Tokyo" } },
      { type: "tool-result", ts: 2, name: "getWeather", result: { tempC: 18 } },
      { type: "usage", ts: 3, inputTokens: 100, outputTokens: 40, model: "gpt-4o" },
    ]);
  });

  it("accepts the newer inputTokens/outputTokens usage shape", () => {
    const rec = createRecorder({ now: () => 0 });
    recordStep(rec, { usage: { inputTokens: 7, outputTokens: 3 } });
    expect(rec.events).toEqual([
      { type: "usage", ts: 0, inputTokens: 7, outputTokens: 3, model: undefined },
    ]);
  });

  it("emits nothing for an empty step and skips blank text", () => {
    const rec = createRecorder({ now: () => 0 });
    recordStep(rec, {});
    recordStep(rec, { text: "   " });
    expect(rec.events).toEqual([]);
  });
});
