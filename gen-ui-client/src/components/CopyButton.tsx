import React, { useState, useCallback } from 'react';

import { CopyIcon, CheckIcon } from './Icons';

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (copied) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }, [text, copied]);

  return (
    <button
      onClick={handleCopy}
      disabled={copied}
      title={copied ? 'Copied!' : 'Copy to clipboard'}
      className={`
        flex items-center gap-1.5 px-2 py-1 rounded-md text-xs transition-colors w-fit
        ${
          copied
            ? 'text-emerald-500 dark:text-emerald-400 cursor-default'
            : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 cursor-pointer'
        }
      `}
    >
      {copied ? (
        <>
          <CheckIcon className="w-3.5 h-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <CopyIcon className="w-3.5 h-3.5" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}
