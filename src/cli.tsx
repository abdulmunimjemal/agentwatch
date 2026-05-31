#!/usr/bin/env node
/**
 * agentwatch CLI — visualize a recorded agent session.
 *
 * Usage:
 *   agentwatch <session.jsonl>            render the session as a dashboard
 *   agentwatch <session.jsonl> --follow   tail the file and render live
 *   agentwatch <session.jsonl> --json     print the parsed/summarized JSON
 *
 * Exit codes: 0 ok, 2 on error (missing file / parse error).
 */

import { existsSync, readFileSync, statSync, watch } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";

import { render, Box, Text } from "ink";
import React, { useEffect, useState } from "react";

import { Dashboard } from "./dashboard.js";
import { type AgentEvent, parseJsonl } from "./events.js";
import { summarize } from "./session.js";

const VERSION = "0.1.0";

const HELP = `agentwatch — watch your AI agent think, live, in a beautiful terminal dashboard

Usage:
  agentwatch <session.jsonl>            Render a recorded session
  agentwatch <session.jsonl> --follow   Tail the file and render new events live
  agentwatch <session.jsonl> --json     Print the parsed/summarized session as JSON

Options:
  -f, --follow    Live-tail the session file as events are appended.
      --json      Output machine-readable JSON instead of the dashboard.
  -h, --help      Show this help.
  -v, --version   Show version.

Record sessions with the library:
  import { createRecorder, recordStep } from "agentwatch";
`;

function fail(message: string): never {
  process.stderr.write(`agentwatch: ${message}\n`);
  process.exit(2);
}

function readEvents(file: string): AgentEvent[] {
  return parseJsonl(readFileSync(file, "utf8"));
}

/**
 * The live (`--follow`) view. Mounts an Ink app that re-reads the file on
 * every change and re-renders the dashboard with the full event list.
 */
function FollowApp({ file }: { file: string }): React.ReactElement {
  const [events, setEvents] = useState<AgentEvent[]>(() => readEvents(file));

  useEffect(() => {
    let timer: NodeJS.Timeout | undefined;
    const reload = (): void => {
      // Debounce: editors/loggers can fire several events per append.
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          setEvents(readEvents(file));
        } catch {
          /* file briefly unreadable mid-write; keep last good state */
        }
      }, 30);
    };
    const watcher = watch(file, reload);
    return () => {
      if (timer) clearTimeout(timer);
      watcher.close();
    };
  }, [file]);

  return (
    <Box flexDirection="column">
      <Dashboard events={events} title={basename(file)} follow />
      <Box marginTop={1}>
        <Text dimColor>watching {basename(file)} — press Ctrl+C to stop</Text>
      </Box>
    </Box>
  );
}

function main(): void {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        follow: { type: "boolean", short: "f", default: false },
        json: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
        version: { type: "boolean", short: "v", default: false },
      },
    });
  } catch (err) {
    fail((err as Error).message);
  }

  const { values, positionals } = parsed;

  if (values.help) {
    process.stdout.write(HELP);
    process.exit(0);
  }
  if (values.version) {
    process.stdout.write(`${VERSION}\n`);
    process.exit(0);
  }

  const file = positionals[0];
  if (!file) {
    process.stderr.write(HELP);
    process.exit(2);
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    fail(`session file not found: ${file}`);
  }

  if (values.json) {
    const events = readEvents(file);
    process.stdout.write(
      JSON.stringify({ summary: summarize(events), events }, null, 2) + "\n",
    );
    process.exit(0);
  }

  if (values.follow) {
    render(<FollowApp file={file} />);
    return;
  }

  const events = readEvents(file);
  const { unmount } = render(<Dashboard events={events} title={basename(file)} />);
  unmount();
}

main();
