import React from 'react';

interface Props {
  tool: string;
  status: 'running' | 'done';
}

export default function ToolBadge({ tool, status }: Props) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-1">
      {status === 'running' ? (
        <span className="w-3 h-3 rounded-full border-2 border-indigo-500 dark:border-indigo-400 border-t-transparent animate-spin shrink-0" />
      ) : (
        <svg
          className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      )}
      <span className="font-mono">{tool}</span>
    </div>
  );
}
