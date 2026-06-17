# agent-server

Node.js SSE server that wraps the pi-agent-core LLM agent and exposes it over HTTP for the browser client.

## Requirements

- Node.js ≥ 22.19.0
- `OPENAI_API_KEY` in `.env`
- `OPENAI_BASE_URL` in `.env`

## Setup

```bash
cd agent-server
cp .env.development .env   # fill in OPENAI_API_KEY and OPENAI_BASE_URL
pnpm install
```

## Running

```bash
node index.ts
# Server starts on http://localhost:3000
```

## API

### `GET /`
Health check. Returns `{ status: "ok", turns: <message count> }`.

### `POST /api/chat`
Accepts `{ "prompt": "..." }` and responds with a Server-Sent Events stream.

| Event type | Payload | Description |
|---|---|---|
| `delta` | `{ text }` | Streamed assistant text token |
| `tool_start` | `{ tool }` | A tool call has begun |
| `tool_end` | `{ tool, result, widget_code?, title? }` | Tool call finished; `widget_code` is present when `show_widget` completes |
| `widget_delta` | `{ delta, contentIndex }` | Incremental widget HTML characters (debounced by client) |
| `done` | — | Stream complete |
| `error` | `{ message }` | Agent-level error |

### `POST /api/reset`
Clears the agent's conversation history. Returns `{ ok: true }`.

## Tools

| Tool | Description |
|---|---|
| `read_me` | Loads design guidelines for the requested modules (`diagram`, `chart`, `interactive`, `mockup`, `art`). Called silently before `show_widget`. |
| `show_widget` | Renders an HTML/SVG widget in the browser. Parameters: `i_have_seen_read_me`, `title`, `widget_code`. |

## System prompt

`SYSTEM_PROMPT` (in `index.ts`) sets the agent's behaviour rules. At request time it is prepended to the CORE section from `guidelines.ts`, which the agent can reference. Full per-module guidelines are loaded on demand via the `read_me` tool.

## Project structure

```
agent-server/
├── index.ts        # HTTP server, SSE stream, tool definitions, Agent setup
├── guidelines.ts   # Design system guidelines (CSS vars, SVG rules, module docs)
├── .env            # OPENAI_API_KEY, OPENAI_BASE_URL (gitignored)
├── .env.development
└── package.json
```
