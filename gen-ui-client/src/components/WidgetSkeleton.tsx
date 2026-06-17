import React from 'react';

export default function WidgetSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">widget</span>
        <span className="flex items-center gap-1.5 text-xs text-indigo-500 dark:text-indigo-400">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-pulse" />
          loading…
        </span>
      </div>
      <div className="p-4 flex flex-col gap-3 bg-slate-50/40 dark:bg-slate-900/40">
        <div className="h-4 w-2/5 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
        <div className="h-44 w-full rounded bg-slate-200/70 dark:bg-slate-700/70 animate-pulse" style={{ animationDelay: '80ms' }} />
        <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" style={{ animationDelay: '140ms' }} />
        <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" style={{ animationDelay: '200ms' }} />
      </div>
    </div>
  );
}
