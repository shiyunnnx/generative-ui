import { create } from 'zustand';

export interface ToolEvent {
  tool: string;
  result?: string;
  status: 'running' | 'done';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  tools: ToolEvent[];
  isStreaming: boolean;
  /** Accumulated widget HTML (partial during streaming, complete when widgetFinal) */
  widgetHtml?: string;
  /** True once tool_end confirms HTML is complete and scripts should run */
  widgetFinal?: boolean;
  /** Widget title from show_widget's title param */
  widgetTitle?: string;
  /** True while read_me/show_widget tools are in-flight but no HTML has arrived yet */
  widgetStreaming?: boolean;
}

interface ChatStore {
  messages: ChatMessage[];
  isStreaming: boolean;
  sendPrompt: (prompt: string) => Promise<void>;
  reset: () => Promise<void>;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isStreaming: false,

  sendPrompt: async (prompt: string) => {
    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    set((s) => ({
      isStreaming: true,
      messages: [
        ...s.messages,
        { id: userId, role: 'user', text: prompt, tools: [], isStreaming: false },
        { id: assistantId, role: 'assistant', text: '', tools: [], isStreaming: true },
      ],
    }));

    // ---------------------------------------------------------------------------
    // Debounced widget rendering — batch widget_delta events and flush to state
    // every 50ms so morphdom doesn't thrash on every streamed token.
    // The full accumulated HTML is flushed, not individual deltas, so morphdom
    // always diffs against the latest known state.
    // ---------------------------------------------------------------------------
    let widgetBuf = '';
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const flushWidget = () => {
      const html = widgetBuf;
      set((s) => ({
        messages: s.messages.map((m) =>
          m.id === assistantId ? { ...m, widgetHtml: html, widgetFinal: false, widgetStreaming: false } : m
        ),
      }));
    };

    const scheduleFlush = () => {
      if (flushTimer) return;
      flushTimer = setTimeout(() => {
        flushTimer = null;
        flushWidget();
      }, 50);
    };

    const cancelFlush = () => {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
    };

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.text();
        throw new Error(err);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        const lines = buf.split('\n');
        buf = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const ev = JSON.parse(line.slice(6));

            if (ev.type === 'delta') {
              set((s) => ({
                messages: s.messages.map((m) => (m.id === assistantId ? { ...m, text: m.text + ev.text } : m)),
              }));
            } else if (ev.type === 'widget_delta') {
              // Accumulate delta into buffer; schedule a batched flush to React state.
              widgetBuf += ev.delta;
              scheduleFlush();
            } else if (ev.type === 'tool_start') {
              set((s) => ({
                messages: s.messages.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        tools: [...m.tools, { tool: ev.tool, status: 'running' }],
                        // Show skeleton as soon as any tool fires (before HTML arrives)
                        widgetStreaming: true,
                      }
                    : m
                ),
              }));
            } else if (ev.type === 'tool_end') {
              // Cancel pending flush — tool_end always wins with the authoritative HTML.
              cancelFlush();
              set((s) => ({
                messages: s.messages.map((m) => {
                  if (m.id !== assistantId) return m;
                  const isFinalWidget = ev.widget_code != null;
                  return {
                    ...m,
                    tools: m.tools.map((t) =>
                      t.tool === ev.tool && t.status === 'running' ? { ...t, result: ev.result, status: 'done' } : t
                    ),
                    // Use authoritative widget_code from server, falling back to
                    // whatever the buffer accumulated during streaming.
                    widgetHtml: isFinalWidget ? ev.widget_code : widgetBuf || m.widgetHtml,
                    widgetFinal: isFinalWidget,
                    widgetTitle: ev.title ?? m.widgetTitle,
                    widgetStreaming: false,
                  };
                }),
              }));
              if (ev.widget_code != null) widgetBuf = '';
            } else if (ev.type === 'done') {
              cancelFlush();
              set((s) => ({
                isStreaming: false,
                messages: s.messages.map((m) =>
                  m.id === assistantId ? { ...m, isStreaming: false, widgetStreaming: false } : m
                ),
              }));
            } else if (ev.type === 'error') {
              cancelFlush();
              set((s) => ({
                isStreaming: false,
                messages: s.messages.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        text: m.text + `\n\n_Error: ${ev.message}_`,
                        isStreaming: false,
                        widgetStreaming: false,
                      }
                    : m
                ),
              }));
            }
          } catch {
            // malformed SSE line — skip
          }
        }
      }
    } catch (err) {
      set((s) => ({
        isStreaming: false,
        messages: s.messages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                text: `Connection error: ${String(err)}`,
                isStreaming: false,
                widgetStreaming: false,
              }
            : m
        ),
      }));
    }
  },

  reset: async () => {
    await fetch('/api/reset', { method: 'POST' });
    set({ messages: [], isStreaming: false });
  },
}));
