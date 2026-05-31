/**
 * Approximate cost estimation.
 *
 * Prices are USD per 1,000,000 tokens and are intentionally a small, built-in
 * snapshot — they drift over time and are meant for a quick "ballpark" in the
 * dashboard, not billing. Update the table as vendor pricing changes.
 *
 * Sources: public OpenAI / Anthropic pricing pages (rounded). Last reviewed
 * 2026-05. Treat every number here as an estimate.
 */

import type { UsageEvent } from "./events.js";

/** Per-model input/output price in USD per 1M tokens. */
export interface ModelPrice {
  /** USD per 1M input (prompt) tokens. */
  input: number;
  /** USD per 1M output (completion) tokens. */
  output: number;
}

/** Built-in, approximate price table (USD per 1M tokens). */
export const PRICES: Record<string, ModelPrice> = {
  "gpt-4o": { input: 2.5, output: 10 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gpt-4.1": { input: 2, output: 8 },
  "gpt-4.1-mini": { input: 0.4, output: 1.6 },
  "o3-mini": { input: 1.1, output: 4.4 },
  "claude-3.5-sonnet": { input: 3, output: 15 },
  "claude-3.5-haiku": { input: 0.8, output: 4 },
  "claude-3-opus": { input: 15, output: 75 },
};

/**
 * Look up the price for a model name. Matching is case-insensitive and
 * tolerant of common prefixes/suffixes (e.g. `gpt-4o-2024-08-06` or
 * `anthropic/claude-3.5-sonnet`) by checking for the longest known key that
 * the model name contains.
 */
export function priceOf(model: string | undefined): ModelPrice | undefined {
  if (!model) return undefined;
  const needle = model.toLowerCase();
  if (PRICES[needle]) return PRICES[needle];
  let best: ModelPrice | undefined;
  let bestLen = 0;
  for (const key of Object.keys(PRICES)) {
    if (needle.includes(key) && key.length > bestLen) {
      best = PRICES[key];
      bestLen = key.length;
    }
  }
  return best;
}

/**
 * Estimate the USD cost of a single usage event. Returns `0` when the model
 * is unknown (so totals never become `NaN`); callers that care can use
 * {@link priceOf} to detect an unpriced model.
 */
export function costOf(usage: Pick<UsageEvent, "inputTokens" | "outputTokens" | "model">): number {
  const price = priceOf(usage.model);
  if (!price) return 0;
  const input = (usage.inputTokens / 1_000_000) * price.input;
  const output = (usage.outputTokens / 1_000_000) * price.output;
  return input + output;
}
