import React from 'react';

import ChatInput from './components/ChatInput';
import { SunIcon, MoonIcon } from './components/Icons';
import MessageList from './components/MessageList';
import { useTheme } from './context/ThemeContext';
import { useChatStore } from './store';

export default function App() {
  const reset = useChatStore((s) => s.reset);
  const { theme, toggleTheme } = useTheme();

  return (
    <div
      className={`flex flex-col h-screen bg-slate-50 dark:bg-[#111827] text-slate-900 dark:text-slate-100 transition-colors duration-200${
        theme === 'dark' ? ' dark' : ''
      }`}
    >
      <header className="flex items-center justify-between px-6 py-3 border-b border-slate-200/80 dark:border-slate-700/60 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold tracking-tight">Gen UI</span>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">pi-agent</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/50 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-colors"
          >
            {theme === 'dark' ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
          </button>
          <button
            onClick={reset}
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500 transition-colors"
          >
            New chat
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <MessageList />
      </div>

      <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-700/60">
        <ChatInput />
      </div>
    </div>
  );
}
