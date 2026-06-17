import React, { useCallback, useEffect, useRef } from 'react';

import morphdom from 'morphdom';

import { SHELL_CSS, SHELL_SCRIPT } from '../constants/widgetShell';

// ---------------------------------------------------------------------------
// applyHTML — morphdom-diff an HTML fragment into a root element.
// New nodes fade in; unchanged nodes are left untouched (no re-renders).
// ---------------------------------------------------------------------------
function applyHTML(root: HTMLElement, html: string): void {
  const next = document.createElement(root.tagName.toLowerCase());
  next.id = root.id;
  for (const attr of Array.from(root.attributes)) {
    if (attr.name !== 'id') next.setAttribute(attr.name, attr.value);
  }
  next.innerHTML = html;
  morphdom(root, next, {
    onBeforeElUpdated(from, to) {
      if (from.isEqualNode(to)) return false;
      return true;
    },
    onNodeAdded(node) {
      if (node.nodeType === 1) {
        const el = node as HTMLElement;
        if (el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT') {
          el.style.animation = 'widgetFadeIn 0.3s ease both';
        }
      }
      return node;
    },
  });
}

// ---------------------------------------------------------------------------
// runScripts — re-execute every <script> in the root, in document order.
// External scripts are awaited before moving on so CDN deps finish loading
// before inline code that uses them.
// ---------------------------------------------------------------------------
async function runScripts(root: HTMLElement): Promise<void> {
  const scripts = Array.from(root.querySelectorAll('script'));
  for (const old of scripts) {
    const s = document.createElement('script');
    for (const attr of Array.from(old.attributes)) {
      s.setAttribute(attr.name, attr.value);
    }
    if ((old as HTMLScriptElement).src) {
      const loaded = new Promise<void>((resolve, reject) => {
        s.addEventListener('load', () => resolve(), { once: true });
        s.addEventListener(
          'error',
          () => reject(new Error(`Failed to load ${(old as HTMLScriptElement).src}`)),
          { once: true }
        );
      });
      old.parentNode?.replaceChild(s, old);
      await loaded;
    } else {
      s.textContent = old.textContent ?? '';
      old.parentNode?.replaceChild(s, old);
    }
  }
}

// ---------------------------------------------------------------------------
// extractBodyContent — parse the (possibly partial) HTML document the LLM
// is generating and return body innerHTML + head <style> tags for injection.
// ---------------------------------------------------------------------------
function extractBodyContent(html: string): { body: string; styles: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const styles = Array.from(doc.head.querySelectorAll('style'))
    .map((s) => s.outerHTML)
    .join('\n');
  return { body: doc.body.innerHTML, styles };
}

// Hidden SVG pre-seeding the arrow marker that .arr class relies on.
const ARROW_DEFS = `<svg width="0" height="0" style="position:absolute">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5"
      markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke"
        stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
</svg>`;

type IframeWin = Window & {
  _currentScheme?: string;
  _applyChartDefaults?: () => void;
};

interface Props {
  html: string;
  isFinal: boolean;
  onSendPrompt?: (text: string) => void;
  colorScheme?: 'light' | 'dark';
}

export default function WidgetRenderer({ html, isFinal, onSendPrompt, colorScheme = 'dark' }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const pendingRef = useRef<{ html: string; isFinal: boolean } | null>(null);
  const scriptsRanRef = useRef(false);
  const lastStylesRef = useRef('');

  const onSendPromptRef = useRef(onSendPrompt);
  useEffect(() => { onSendPromptRef.current = onSendPrompt; }, [onSendPrompt]);

  // Ref so the onLoad closure always reads the current colorScheme without
  // needing to be listed as a dependency of the bootstrap effect.
  const colorSchemeRef = useRef(colorScheme);
  useEffect(() => { colorSchemeRef.current = colorScheme; }, [colorScheme]);

  // Handle postMessage from the iframe (sendPrompt / openLink / resize)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data.type === 'sendPrompt' && typeof event.data.text === 'string') {
        onSendPromptRef.current?.(event.data.text);
      }
      if (event.data.type === 'openLink' && typeof event.data.url === 'string') {
        window.open(event.data.url, '_blank', 'noopener,noreferrer');
      }
      if (event.data.type === 'resize' && typeof event.data.height === 'number') {
        const iframe = iframeRef.current;
        if (iframe) iframe.style.height = Math.max(200, event.data.height) + 'px';
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Apply HTML to the live iframe document
  const apply = useCallback((htmlContent: string, final: boolean) => {
    const iframe = iframeRef.current;
    if (!iframe || !readyRef.current) return;
    const doc = iframe.contentDocument;
    if (!doc?.body) return;

    const { body, styles } = extractBodyContent(htmlContent);

    if (styles && styles !== lastStylesRef.current) {
      lastStylesRef.current = styles;
      doc.head.querySelectorAll('style[data-widget]').forEach((el) => el.remove());
      const wrapper = doc.createElement('div');
      wrapper.innerHTML = styles;
      for (const el of Array.from(wrapper.children)) {
        (el as HTMLElement).setAttribute('data-widget', '1');
        doc.head.appendChild(el);
      }
    }

    applyHTML(doc.body, body);

    // Sync height immediately — don't wait for the ResizeObserver roundtrip.
    requestAnimationFrame(() => {
      const f = iframeRef.current;
      if (f?.contentDocument?.body) {
        f.style.height = Math.max(200, f.contentDocument.body.scrollHeight) + 'px';
      }
    });

    if (final && !scriptsRanRef.current) {
      scriptsRanRef.current = true;
      // After all scripts finish (CDN awaited + inline chart creation), patch
      // any hardcoded colors with the correct theme palette.
      runScripts(doc.body).then(() => {
        (iframeRef.current?.contentWindow as IframeWin)?._applyChartDefaults?.();
      });
    }
  }, []);

  // Bootstrap the iframe once on mount
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    iframe.srcdoc = `<!DOCTYPE html><html><head>
      <meta charset="utf-8"/>
      <meta name="viewport" content="width=device-width,initial-scale=1"/>
      <style>${SHELL_CSS}</style>
      <script>${SHELL_SCRIPT}</script>
    </head><body>${ARROW_DEFS}</body></html>`;

    const onLoad = () => {
      readyRef.current = true;
      const doc = iframe.contentDocument;
      const win = iframe.contentWindow as IframeWin;
      if (doc) doc.documentElement.style.colorScheme = colorSchemeRef.current;
      if (win) win._currentScheme = colorSchemeRef.current;
      if (pendingRef.current) {
        apply(pendingRef.current.html, pendingRef.current.isFinal);
        pendingRef.current = null;
      }
    };

    iframe.addEventListener('load', onLoad, { once: true });
    return () => iframe.removeEventListener('load', onLoad);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply on every html / isFinal change
  useEffect(() => {
    if (!html) return;
    if (!readyRef.current) {
      pendingRef.current = { html, isFinal };
    } else {
      apply(html, isFinal);
    }
  }, [html, isFinal, apply]);

  // Sync color scheme on toggle (initial set is handled inside onLoad)
  useEffect(() => {
    if (!readyRef.current) return;
    const doc = iframeRef.current?.contentDocument;
    const win = iframeRef.current?.contentWindow as IframeWin;
    if (doc) doc.documentElement.style.colorScheme = colorScheme;
    if (win) {
      win._currentScheme = colorScheme;
      win._applyChartDefaults?.();
    }
  }, [colorScheme]);

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
      <iframe
        ref={iframeRef}
        title="widget"
        sandbox="allow-scripts allow-same-origin allow-forms"
        allow="clipboard-write *"
        className="w-full border-0 bg-white"
        style={{ minHeight: '200px' }}
      />
    </div>
  );
}
