# pi-gen-ui-agent

A generative UI agent that streams interactive HTML/SVG widgets directly into the chat. Ask for a chart, calculator, diagram, timer, or dashboard — the agent generates it and renders it inline.

```
┌──────────────────────────┐
│  gen-ui-client  :5173    │  React + Vite frontend
│  (browser)               │  — chat UI + widget iframe renderer
└────────────┬─────────────┘
             │ /api/*
┌────────────▼─────────────┐
│  agent-server  :3000     │  Node.js SSE server
│                          │  — pi-agent-core LLM agent
│                          │  — read_me + show_widget tools
└──────────────────────────┘
```

## Quick start

```bash
# 1. Start the agent server
cd agent-server
cp .env.development .env    # add OPENAI_API_KEY and OPENAI_BASE_URL
pnpm install
node index.ts

# 2. Start the client (separate terminal)
cd gen-ui-client
pnpm install
pnpm dev
```

Open `http://localhost:5173`.

## How it works

1. User sends a prompt
2. Agent calls `read_me` to load the relevant design-system guidelines (chart, diagram, interactive, mockup, or art module)
3. Agent calls `show_widget` with an HTML/SVG fragment
4. The server streams `widget_delta` SSE events token by token
5. The client buffers deltas (50 ms debounce) and morphdoms them into a sandboxed iframe
6. Once streaming ends, `<script>` tags execute and the widget becomes interactive

Widgets use CSS variables from the design system so they automatically adapt to theming. `window.sendToAgent(data)` inside a widget sends interaction data back as a new user message.

## Packages

| Package | Description |
|---|---|
| [`agent-server`](./agent-server/README.md) | HTTP/SSE server, LLM agent, tool definitions, design guidelines |
| [`gen-ui-client`](./gen-ui-client/README.md) | React frontend, Zustand store, iframe widget renderer |

## Requirements

- Node.js ≥ 22.19.0 (agent-server), ≥ 20 (gen-ui-client)
- pnpm
- `OPENAI_API_KEY` and `OPENAI_BASE_URL` pointed at an OpenAI-compatible endpoint

## References
https://github.com/Michaelliv/pi-generative-ui