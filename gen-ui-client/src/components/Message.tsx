import React from 'react';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import type { ChatMessage } from '../store';
import { useChatStore } from '../store';
import { useTheme } from '../context/ThemeContext';
import CopyButton from './CopyButton';
import ToolBadge from './ToolBadge';
import WidgetRenderer from './WidgetRenderer';
import WidgetSkeleton from './WidgetSkeleton';

// Tools that are internal plumbing and should not appear in the UI
const HIDDEN_TOOLS = new Set(['read_me']);

interface Props {
  message: ChatMessage;
}

export default function Message({ message }: Props) {
  const { role, text, tools, isStreaming, widgetHtml, widgetFinal, widgetStreaming } = message;
  const sendPrompt = useChatStore((s) => s.sendPrompt);
  const { theme } = useTheme();

  const visibleTools = tools.filter((t) => !HIDDEN_TOOLS.has(t.tool));
  const showTypingIndicator =
    isStreaming && !text && !widgetHtml && !widgetStreaming && visibleTools.length === 0;

  if (role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[80%] bg-indigo-600/80 text-white text-sm rounded-2xl rounded-tr-sm px-4 py-2.5 leading-relaxed">
          {text}
        </div>
        <CopyButton text={text} />
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <div className="shrink-0 w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold mt-0.5 text-white">
        G
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-2">
        {showTypingIndicator && (
          <div className="flex items-center gap-1 h-7 text-slate-400 dark:text-slate-500">
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" />
          </div>
        )}

        {visibleTools.length > 0 && (
          <div className="flex flex-col gap-0.5 px-3 py-2 bg-slate-100/60 dark:bg-slate-800/60 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
            {visibleTools.map((t, i) => (
              <ToolBadge key={i} tool={t.tool} status={t.status} />
            ))}
          </div>
        )}

        {widgetStreaming && !widgetHtml && <WidgetSkeleton />}

        {widgetHtml && (
          <WidgetRenderer
            html={widgetHtml}
            isFinal={widgetFinal ?? false}
            onSendPrompt={sendPrompt}
            colorScheme={theme}
          />
        )}

        {text && (
          <div className="prose text-sm leading-relaxed relative">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
            {isStreaming && <span className="streaming-cursor" />}
          </div>
        )}

        {!isStreaming && text && <CopyButton text={text} />}
      </div>
    </div>
  );
}
