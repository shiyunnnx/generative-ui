import "dotenv/config";
import { createServer } from "http";
import { Agent } from "@earendil-works/pi-agent-core";
import { StringEnum } from "@earendil-works/pi-ai";
import { Type } from "typebox";
import { getGuidelines, AVAILABLE_MODULES, type Module } from "./guidelines.ts";

if (!process.env.OPENAI_API_KEY) {
  console.error("Error: OPENAI_API_KEY environment variable is required.");
  process.exit(1);
}

if (!process.env.OPENAI_BASE_URL) {
  console.error("Error: OPENAI_BASE_URL environment variable is required.");
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL;

// ---------------------------------------------------------------------------
// Extract partial widget_code value from an accumulating JSON argument string.
// The LLM emits something like: {"i_have_seen_read_me":true,"widget_code":"...","title":"..."}
// We want to pull out the widget_code field's value as it streams in.
// ---------------------------------------------------------------------------
function extractPartialWidgetCode(jsonStr: string): string | null {
  const complete = jsonStr.match(/"widget_code"\s*:\s*"((?:[^"\\]|\\.)*)"/s);
  if (complete) {
    try { return JSON.parse(`"${complete[1]}"`); } catch { return null; }
  }
  const partial = jsonStr.match(/"widget_code"\s*:\s*"((?:[^"\\]|\\.)*)/s);
  if (partial) {
    const raw = partial[1].replace(/\\[^"\\\/bfnrtu]?$/, "");
    try { return JSON.parse(`"${raw}"`); } catch { return null; }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Tool: read_me
// LLM calls this first to load the design guidelines for the module(s) it
// needs. Returns the relevant content as a tool result so it enters the
// conversation context — the LLM reads it before generating the widget.
// ---------------------------------------------------------------------------
const readMeTool = {
  name: "read_me",
  label: "Read Guidelines",
  description:
    "Returns design guidelines for show_widget (CSS patterns, colors, typography, layout rules, examples). " +
    "Call once before your first show_widget call. Do NOT mention this call to the user — it is an internal setup step.",
  parameters: Type.Object({
    modules: Type.Array(StringEnum(AVAILABLE_MODULES), {
      description: "Which module(s) to load. Pick all that fit.",
    }),
  }),
  execute: async (_id: unknown, { modules }: { modules: readonly Module[] }) => {
    return {
      content: [{ type: "text" as const, text: getGuidelines(modules) }],
      details: { modules },
    };
  },
};

// ---------------------------------------------------------------------------
// Tool: show_widget
// LLM calls this after read_me to render the widget inline in the browser.
// i_have_seen_read_me is a schema-enforced gate — the LLM cannot fill in
// this field without having explicitly called read_me first.
// The browser frontend receives the widget_code via SSE and renders it.
// ---------------------------------------------------------------------------
const showWidgetTool = {
  name: "show_widget",
  label: "Show Widget",
  description:
    "Render a visual widget inline in the chat. " +
    "The HTML is rendered in the browser with full CSS/JS support including Canvas, animations, and CDN libraries. " +
    "In-widget interactivity (sliders that update charts, hover states, animations, click handlers driving local state) all works. " +
    "IMPORTANT: Call read_me once before your first show_widget call.",
  parameters: Type.Object({
    i_have_seen_read_me: Type.Boolean({
      description: "Confirm you have already called read_me in this conversation.",
    }),
    title: Type.String({
      description: "Short snake_case identifier for this widget.",
    }),
    widget_code: Type.String({
      description:
        "HTML or SVG code to render. For SVG: raw SVG starting with <svg>. " +
        "For HTML: raw content fragment, no DOCTYPE/<html>/<head>/<body>.",
    }),
  }),
  execute: async (_id: unknown, params: { i_have_seen_read_me: boolean; title: string; widget_code: string }) => {
    if (!params.i_have_seen_read_me) {
      throw new Error("You must call read_me before show_widget. Set i_have_seen_read_me: true after doing so.");
    }
    const title = params.title.replace(/_/g, " ");
    const isSVG = params.widget_code.trimStart().startsWith("<svg");
    return {
      content: [{ type: "text" as const, text: `Widget "${title}" rendered.` }],
      details: { title: params.title, widget_code: params.widget_code, isSVG },
    };
  },
};

const SYSTEM_PROMPT = `You are a helpful assistant that can render interactive visual widgets alongside your responses.
When the user asks for something visual — chart, diagram, calculator, game, timer, dashboard, form, visualization — do this:
1. Call read_me with the relevant modules (silently, never mention this to the user)
2. Call show_widget with the HTML/SVG content

Widget rules (mandatory):
- HTML fragments only — no DOCTYPE, no <html>/<head>/<body> wrapper tags
- Streaming order: <style> block first → HTML content → <script> tags last
- Use ONLY CSS variables for all colors. Never hardcode hex values or rgb():
    --color-bg             page background
    --color-surface        card/panel background
    --color-surface-elevated  elevated panel background
    --color-text           primary text
    --color-text-muted     secondary/hint text
    --color-accent         purple highlight (#7c3aed)
    --color-accent-light   lighter purple (#a78bfa)
    --color-border         subtle borders
    --color-success        green
    --color-warning        amber
    --color-danger         red
- Typography: headings use font-weight 500 (h1=22px, h2=18px, h3=16px), body 400/16px
- Flat design only — no gradients, box-shadows, blur, or glow effects
- No HTML comments (waste tokens during streaming)
- CDN scripts only from: cdnjs.cloudflare.com, cdn.jsdelivr.net, unpkg.com, esm.sh
- window.sendToAgent(data) sends user interaction data back to chat

Write your explanation/analysis as normal text OUTSIDE the tool call.
The widget should contain only the visual — no paragraphs of explanation inside it.
When you receive [Widget interaction] data, use it to update your response or render a new widget.`;

// ---------------------------------------------------------------------------
// Agent — system prompt is SYSTEM_PROMPT + CORE guidelines, set each request.
// ---------------------------------------------------------------------------
const agent = new Agent({
  initialState: {
    systemPrompt: "",
    model: {
      id: "gpt-4o",
      name: "GPT-4o",
      api: "openai-responses",
      provider: "openai",
      baseUrl: OPENAI_BASE_URL,
      reasoning: false,
      input: ["text", "image"],
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      contextWindow: 128000,
      maxTokens: 16384,
    },
    tools: [readMeTool, showWidgetTool],
  },
});

// ---------------------------------------------------------------------------
// HTTP server
// ---------------------------------------------------------------------------
let isProcessing = false;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const server = createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  const pathname = new URL(req.url ?? "", "http://localhost").pathname;

  if (req.method === "GET" && pathname === "/") {
    res.writeHead(200, { "Content-Type": "application/json", ...CORS_HEADERS });
    res.end(JSON.stringify({ status: "ok", turns: agent.state.messages.length }));
    return;
  }

  if (req.method === "POST" && pathname === "/api/reset") {
    agent.reset();
    res.writeHead(200, { "Content-Type": "application/json", ...CORS_HEADERS });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "POST" && pathname === "/api/chat") {
    if (isProcessing) {
      res.writeHead(429, { "Content-Type": "application/json", ...CORS_HEADERS });
      res.end(JSON.stringify({ error: "Agent is busy, try again shortly." }));
      return;
    }

    let body = "";
    for await (const chunk of req) body += chunk;

    let prompt: string;
    try {
      ({ prompt } = JSON.parse(body));
      if (typeof prompt !== "string" || !prompt.trim()) throw new Error();
    } catch {
      res.writeHead(400, { "Content-Type": "application/json", ...CORS_HEADERS });
      res.end(JSON.stringify({ error: 'Body must be JSON: { "prompt": "..." }' }));
      return;
    }

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      ...CORS_HEADERS,
    });

    const send = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`);
    isProcessing = true;

    // Combine behaviour rules + CORE guidelines each request so both stay current.
    // Full module guidelines arrive via read_me tool results — not injected here.
    agent.state.systemPrompt = `${SYSTEM_PROMPT}\n\n---\n\n${getGuidelines([])}`;

    // Track per-contentIndex JSON accumulation for toolcall streaming
    const toolCallBuffers = new Map<number, string>();
    const widgetCodeSentBuffers = new Map<number, string>();

    const unsubscribe = agent.subscribe((event) => {
      if (event.type === "message_update") {
        const ae = event.assistantMessageEvent;

        if (ae.type === "text_delta") {
          send({ type: "delta", text: ae.delta });
        }

        if (ae.type === "toolcall_start") {
          toolCallBuffers.set(ae.contentIndex, "");
          widgetCodeSentBuffers.set(ae.contentIndex, "");
        }

        if (ae.type === "toolcall_delta") {
          const accumulated = (toolCallBuffers.get(ae.contentIndex) ?? "") + ae.delta;
          toolCallBuffers.set(ae.contentIndex, accumulated);

          const fullCode = extractPartialWidgetCode(accumulated);
          if (fullCode) {
            const alreadySent = widgetCodeSentBuffers.get(ae.contentIndex) ?? "";
            if (fullCode.length > alreadySent.length) {
              const delta = fullCode.slice(alreadySent.length);
              widgetCodeSentBuffers.set(ae.contentIndex, fullCode);
              send({ type: "widget_delta", delta, contentIndex: ae.contentIndex });
            }
          }
        }

        if (ae.type === "toolcall_end") {
          toolCallBuffers.delete(ae.contentIndex);
          widgetCodeSentBuffers.delete(ae.contentIndex);
        }
      }

      if (event.type === "tool_execution_start") {
        send({ type: "tool_start", tool: event.toolName });
      }

      if (event.type === "tool_execution_end") {
        send({
          type: "tool_end",
          tool: event.toolName,
          result: event.result?.content?.[0]?.text ?? "",
          widget_code: event.result?.details?.widget_code ?? null,
          title: event.result?.details?.title ?? null,
        });
      }

      if (event.type === "agent_end") {
        send({ type: "done" });
      }
    });

    try {
      await agent.prompt(prompt.trim());
    } catch (err: unknown) {
      send({ type: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      unsubscribe();
      isProcessing = false;
      res.end();
    }
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json", ...CORS_HEADERS });
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`🎨 Pi Generative UI Agent API  →  http://localhost:${PORT}`);
  console.log(`   POST /api/chat   { "prompt": "..." }  →  SSE`);
  console.log(`   POST /api/reset  →  clear conversation`);
});
