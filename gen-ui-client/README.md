# gen-ui-client

React + Vite frontend for the Pi Generative UI agent. Renders streamed widgets from the agent server inline in the chat conversation.

## Requirements

- Node.js ≥ 20
- `agent-server` running on `http://localhost:3000`

## Setup

```bash
cd gen-ui-client
pnpm install
pnpm dev
# Opens on http://localhost:5173
```

`/api/*` requests are proxied to `http://localhost:3000` via Vite's dev server proxy.

## Build

```bash
pnpm build    # outputs to dist/
pnpm preview  # serves the production build locally
```

## Architecture

### State — `src/store.ts`

Zustand store. One `ChatMessage` per turn, each carrying its own widget state:

| Field | Type | Purpose |
|---|---|---|
| `widgetHtml` | `string?` | Accumulated widget HTML (partial during stream, final after `tool_end`) |
| `widgetFinal` | `boolean?` | True once `tool_end` confirms HTML is complete; triggers script execution |
| `widgetTitle` | `string?` | Title from the `show_widget` tool call |
| `widgetStreaming` | `boolean?` | True while tools are running but no HTML has arrived yet (shows skeleton) |

`widget_delta` events are buffered in a closure-local string and flushed to React state every 50 ms to prevent morphdom from thrashing on every streamed token. `tool_end` cancels any pending flush and applies the authoritative `widget_code` immediately.

### Widget rendering — `src/components/WidgetRenderer.tsx`

Each widget renders in its own same-origin `<iframe>` bootstrapped with:
- Full design system CSS (CSS variables, SVG classes, colour ramps)
- Anthropic Sans font faces
- `sendPrompt(text)` / `sendToAgent(data)` / `openLink(url)` globals
- A `ResizeObserver` (deferred to `DOMContentLoaded`) that postMessages body height to the parent

The parent listens for `resize` messages and sets `iframe.style.height` accordingly (minimum 200 px). Source-checking (`event.source === iframeRef.current?.contentWindow`) ensures each instance only responds to its own iframe's messages.

`<script>` tags inside the widget are only executed once `isFinal` becomes true — never mid-stream.

### Component tree

```
App
└── MessageList
    └── Message (per turn)
        ├── ToolBadge (tool_start / tool_end events, read_me hidden)
        ├── WidgetSkeleton  (widgetStreaming && !widgetHtml)
        ├── WidgetRenderer  (widgetHtml present)
        └── ReactMarkdown   (assistant text)
```

### Key components

| Component | Description |
|---|---|
| `WidgetRenderer` | iframe-based renderer with morphdom diffing, auto-height, and postMessage bridge |
| `Message` | Renders a single chat turn; switches between skeleton, widget, and text |
| `ChatInput` | Auto-resizing textarea; Enter to send, Shift+Enter for newline |
| `MessageList` | Scrollable message feed, auto-scrolls to bottom on new messages |

## Project structure

```
gen-ui-client/
├── src/
│   ├── App.tsx                        # Root layout
│   ├── store.ts                       # Zustand store + SSE stream handling
│   ├── index.css                      # Tailwind + global animations
│   └── components/
│       ├── ChatInput.tsx
│       ├── Message.tsx
│       ├── MessageList.tsx
│       └── WidgetRenderer.tsx         # iframe shell, morphdom, resize bridge
├── vite.config.ts                     # Vite + proxy to agent-server
└── package.json
```
