/**
 * The Ink dashboard — the read side of agentwatch.
 *
 * <Dashboard> renders a header of aggregate stats followed by a timeline of
 * events. It is a pure presentational component over an `events` array, so it
 * is equally happy rendering a finished session or a growing one (the CLI just
 * re-renders with more events on each file change in `--follow` mode).
 */

import { Box, Text } from "ink";
import React from "react";

import type { AgentEvent } from "./events.js";
import {
  compactValue,
  formatCost,
  formatDuration,
  summarize,
} from "./session.js";

export interface DashboardProps {
  events: AgentEvent[];
  /** Title shown in the header (typically the session file name). */
  title?: string;
  /** Whether the CLI is tailing the file (shows a "live" badge). */
  follow?: boolean;
}

interface RowVisual {
  icon: string;
  color: string;
  label: string;
  detail?: string;
  dim?: string;
}

function visualFor(event: AgentEvent): RowVisual {
  switch (event.type) {
    case "message":
      return {
        icon: "▍",
        color: event.role === "assistant" ? "cyan" : "gray",
        label: event.role,
        detail: compactValue(event.text, 80),
      };
    case "model":
      return {
        icon: "◆",
        color: "magenta",
        label: event.model,
        detail: compactValue(event.prompt, 70),
        dim: event.durationMs != null ? formatDuration(event.durationMs) : undefined,
      };
    case "tool-call":
      return {
        icon: "→",
        color: "yellow",
        label: event.name,
        detail: compactValue(event.args, 70),
      };
    case "tool-result":
      return {
        icon: "←",
        color: "green",
        label: event.name,
        detail: compactValue(event.result, 70),
        dim: event.durationMs != null ? formatDuration(event.durationMs) : undefined,
      };
    case "usage":
      return {
        icon: "∑",
        color: "blue",
        label: "usage",
        detail: `${event.inputTokens} in / ${event.outputTokens} out`,
        dim: event.model,
      };
    case "error":
      return {
        icon: "✖",
        color: "red",
        label: "error",
        detail: compactValue(event.message, 80),
      };
  }
}

function Stat({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <Box marginRight={2}>
      <Text dimColor>{label} </Text>
      <Text bold>{value}</Text>
    </Box>
  );
}

function EventRow({ event }: { event: AgentEvent }): React.ReactElement {
  const v = visualFor(event);
  return (
    <Box>
      <Text color={v.color}>{v.icon} </Text>
      <Text color={v.color} bold>
        {v.label}
      </Text>
      {v.detail ? <Text> {v.detail}</Text> : null}
      {v.dim ? <Text dimColor> ({v.dim})</Text> : null}
    </Box>
  );
}

export function Dashboard({ events, title, follow }: DashboardProps): React.ReactElement {
  const s = summarize(events);
  return (
    <Box flexDirection="column">
      <Box>
        <Text bold color="cyan">
          agentwatch
        </Text>
        {title ? <Text dimColor> {title}</Text> : null}
        {follow ? (
          <Text color="green" bold>
            {" "}
            ● live
          </Text>
        ) : null}
      </Box>

      <Box marginBottom={1}>
        <Stat label="steps" value={String(s.steps)} />
        <Stat label="tools" value={s.tools.length ? s.tools.join(",") : "—"} />
        <Stat label="tokens" value={`${s.inputTokens + s.outputTokens}`} />
        <Stat label="cost" value={formatCost(s.costUsd)} />
        <Stat label="dur" value={formatDuration(s.durationMs)} />
        {s.errors ? <Stat label="errors" value={String(s.errors)} /> : null}
      </Box>

      <Box flexDirection="column">
        {events.length === 0 ? (
          <Text dimColor>(no events yet)</Text>
        ) : (
          events.map((event, i) => <EventRow key={i} event={event} />)
        )}
      </Box>
    </Box>
  );
}
