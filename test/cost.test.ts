import { describe, expect, it } from "vitest";

import { costOf, priceOf } from "../src/index.js";

describe("priceOf", () => {
  it("resolves an exact, case-insensitive model name", () => {
    expect(priceOf("gpt-4o")).toEqual({ input: 2.5, output: 10 });
    expect(priceOf("GPT-4o")).toEqual({ input: 2.5, output: 10 });
  });

  it("resolves versioned / namespaced names by longest match", () => {
    expect(priceOf("gpt-4o-mini-2024-07-18")).toEqual({ input: 0.15, output: 0.6 });
    expect(priceOf("anthropic/claude-3.5-sonnet")).toEqual({ input: 3, output: 15 });
  });

  it("returns undefined for unknown or missing models", () => {
    expect(priceOf("llama-3")).toBeUndefined();
    expect(priceOf(undefined)).toBeUndefined();
  });
});

describe("costOf", () => {
  it("computes input+output cost from the price table", () => {
    // gpt-4o: 1M in @ $2.5 + 0.5M out @ $10 = 2.5 + 5 = 7.5
    const cost = costOf({ inputTokens: 1_000_000, outputTokens: 500_000, model: "gpt-4o" });
    expect(cost).toBeCloseTo(7.5, 6);
  });

  it("returns 0 for an unpriced model", () => {
    expect(costOf({ inputTokens: 1000, outputTokens: 1000, model: "mystery" })).toBe(0);
  });

  it("is additive across the token dimensions", () => {
    const a = costOf({ inputTokens: 1000, outputTokens: 0, model: "gpt-4o-mini" });
    const b = costOf({ inputTokens: 0, outputTokens: 1000, model: "gpt-4o-mini" });
    const both = costOf({ inputTokens: 1000, outputTokens: 1000, model: "gpt-4o-mini" });
    expect(both).toBeCloseTo(a + b, 9);
  });
});
