import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";

import { Dashboard } from "../src/dashboard.js";
import { parseJsonl, summarize } from "../src/index.js";

const samplePath = fileURLToPath(
  new URL("../examples/session.jsonl", import.meta.url),
);
const events = parseJsonl(readFileSync(samplePath, "utf8"));

describe("Dashboard", () => {
  it("renders the header totals and tool names from the sample session", () => {
    const { lastFrame } = render(<Dashboard events={events} title="session.jsonl" />);
    const frame = lastFrame() ?? "";

    expect(frame).toContain("agentwatch");
    expect(frame).toContain("session.jsonl");

    const s = summarize(events);
    // header stats
    expect(frame).toContain(String(s.steps));
    expect(frame).toContain("getWeather");
    expect(frame).toContain("getForecast");
    expect(frame).toContain(String(s.inputTokens + s.outputTokens));
  });

  it("renders each event as a timeline row", () => {
    const { lastFrame } = render(<Dashboard events={events} title="x" />);
    const frame = lastFrame() ?? "";
    expect(frame).toContain("gpt-4o");
    expect(frame).toContain("bring an umbrella");
  });

  it("shows a live badge when following", () => {
    const { lastFrame } = render(<Dashboard events={events} follow title="x" />);
    expect(lastFrame() ?? "").toContain("live");
  });

  it("renders errors and an empty state gracefully", () => {
    const withError = parseJsonl('{"type":"error","ts":1,"message":"kaboom"}');
    const { lastFrame } = render(<Dashboard events={withError} title="x" />);
    expect(lastFrame() ?? "").toContain("kaboom");

    const empty = render(<Dashboard events={[]} title="x" />);
    expect(empty.lastFrame() ?? "").toContain("no events yet");
  });
});
