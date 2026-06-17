// ---------------------------------------------------------------------------
// SHELL_CSS — design system injected into every widget iframe.
// Defines all CSS variables the guidelines reference so LLM output renders
// correctly. Light/dark values mirror Anthropic's actual design tokens.
// ---------------------------------------------------------------------------
export const SHELL_CSS = `
/* ── Anthropic Sans ── */
@font-face {
  font-family: "Anthropic Sans";
  src: url(https://assets.claude.ai/Fonts/AnthropicSans-Text-Regular-Static.otf) format("opentype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Anthropic Sans";
  src: url(https://assets.claude.ai/Fonts/AnthropicSans-Text-Medium-Static.otf) format("opentype");
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}

/* ── Reset ── */
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; width: 100%; overflow: hidden; }
body {
  font-family: "Anthropic Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--color-text-primary);
  background: transparent;
}

/* ── Fade-in for morphdom new nodes ── */
@keyframes widgetFadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: none; }
}

/* ── Design tokens — exact values from claude.ai's stylesheet ── */
/* Uses light-dark() so a single :root block handles both modes.  */
/* color-scheme on :root is required for light-dark() to resolve. */
:root {
  color-scheme: light dark;

  /* Fonts */
  --font-sans:  "Anthropic Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono:  ui-monospace, monospace;

  /* Font weights */
  --font-weight-normal:   400;
  --font-weight-medium:   500;
  --font-weight-semibold: 600;
  --font-weight-bold:     700;

  /* Font sizes */
  --font-text-xs-size:     12px;
  --font-text-sm-size:     14px;
  --font-text-md-size:     16px;
  --font-text-lg-size:     20px;
  --font-heading-xs-size:  12px;
  --font-heading-sm-size:  14px;
  --font-heading-md-size:  16px;
  --font-heading-lg-size:  20px;
  --font-heading-xl-size:  24px;
  --font-heading-2xl-size: 28px;
  --font-heading-3xl-size: 36px;

  /* Line heights */
  --font-text-xs-line-height:     1.4;
  --font-text-sm-line-height:     1.4;
  --font-text-md-line-height:     1.4;
  --font-text-lg-line-height:     1.25;
  --font-heading-xs-line-height:  1.4;
  --font-heading-sm-line-height:  1.4;
  --font-heading-md-line-height:  1.4;
  --font-heading-lg-line-height:  1.25;
  --font-heading-xl-line-height:  1.25;
  --font-heading-2xl-line-height: 1.1;
  --font-heading-3xl-line-height: 1;

  /* Border radius */
  --border-radius-xs:   4px;
  --border-radius-sm:   6px;
  --border-radius-md:   8px;
  --border-radius-lg:   10px;
  --border-radius-xl:   12px;
  --border-radius-full: 9999px;

  /* Border width */
  --border-width-regular: 0.5px;

  /* Shadows */
  --shadow-hairline: 0 1px 2px 0 rgba(0,0,0,0.05);
  --shadow-sm:       0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1);
  --shadow-md:       0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);
  --shadow-lg:       0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1);

  /* Backgrounds */
  --color-background-primary:   light-dark(rgba(255,255,255,1),   rgba(48,48,46,1));
  --color-background-secondary: light-dark(rgba(245,244,237,1),   rgba(38,38,36,1));
  --color-background-tertiary:  light-dark(rgba(250,249,245,1),   rgba(20,20,19,1));
  --color-background-inverse:   light-dark(rgba(20,20,19,1),      rgba(250,249,245,1));
  --color-background-ghost:     light-dark(rgba(255,255,255,0),   rgba(48,48,46,0));
  --color-background-info:      light-dark(rgba(214,228,246,1),   rgba(37,62,95,1));
  --color-background-danger:    light-dark(rgba(247,236,236,1),   rgba(96,42,40,1));
  --color-background-success:   light-dark(rgba(233,241,220,1),   rgba(27,70,20,1));
  --color-background-warning:   light-dark(rgba(246,238,223,1),   rgba(72,58,15,1));
  --color-background-disabled:  light-dark(rgba(255,255,255,0.5), rgba(48,48,46,0.5));

  /* Text */
  --color-text-primary:   light-dark(rgba(20,20,19,1),      rgba(250,249,245,1));
  --color-text-secondary: light-dark(rgba(61,61,58,1),      rgba(194,192,182,1));
  --color-text-tertiary:  light-dark(rgba(115,114,108,1),   rgba(156,154,146,1));
  --color-text-inverse:   light-dark(rgba(255,255,255,1),   rgba(20,20,19,1));
  --color-text-info:      light-dark(rgba(50,102,173,1),    rgba(128,170,221,1));
  --color-text-danger:    light-dark(rgba(127,44,40,1),     rgba(238,136,132,1));
  --color-text-success:   light-dark(rgba(38,91,25,1),      rgba(122,185,72,1));
  --color-text-warning:   light-dark(rgba(90,72,21,1),      rgba(209,160,65,1));
  --color-text-disabled:  light-dark(rgba(20,20,19,0.5),    rgba(250,249,245,0.5));
  --color-text-ghost:     light-dark(rgba(115,114,108,0.5), rgba(156,154,146,0.5));

  /* Borders */
  --color-border-primary:   light-dark(rgba(31,30,29,0.4),  rgba(222,220,209,0.4));
  --color-border-secondary: light-dark(rgba(31,30,29,0.3),  rgba(222,220,209,0.3));
  --color-border-tertiary:  light-dark(rgba(31,30,29,0.15), rgba(222,220,209,0.15));
  --color-border-inverse:   light-dark(rgba(255,255,255,0.3),rgba(20,20,19,0.15));
  --color-border-ghost:     light-dark(rgba(31,30,29,0),    rgba(222,220,209,0));
  --color-border-info:      light-dark(rgba(70,130,213,1),  rgba(70,130,213,1));
  --color-border-danger:    light-dark(rgba(167,61,57,1),   rgba(205,92,88,1));
  --color-border-success:   light-dark(rgba(67,116,38,1),   rgba(89,145,48,1));
  --color-border-warning:   light-dark(rgba(128,92,31,1),   rgba(168,120,41,1));
  --color-border-disabled:  light-dark(rgba(31,30,29,0.1),  rgba(222,220,209,0.1));

  /* Focus rings */
  --color-ring-primary:   light-dark(rgba(20,20,19,0.7),    rgba(250,249,245,0.7));
  --color-ring-secondary: light-dark(rgba(61,61,58,0.7),    rgba(194,192,182,0.7));
  --color-ring-inverse:   light-dark(rgba(255,255,255,0.7), rgba(20,20,19,0.7));
  --color-ring-info:      light-dark(rgba(50,102,173,0.5),  rgba(128,170,221,0.5));
  --color-ring-danger:    light-dark(rgba(167,61,57,0.5),   rgba(205,92,88,0.5));
  --color-ring-success:   light-dark(rgba(67,116,38,0.5),   rgba(89,145,48,0.5));
  --color-ring-warning:   light-dark(rgba(128,92,31,0.5),   rgba(168,120,41,0.5));

  /* Shorthand aliases used in guidelines */
  --p:   var(--color-text-primary);
  --s:   var(--color-text-secondary);
  --t:   var(--color-text-tertiary);
  --bg2: var(--color-background-secondary);
  --b:   var(--color-border-secondary);
}

/* ── SVG text classes ── */
.t  { font: 14px var(--font-sans); fill: var(--color-text-primary); }
.ts { font: 12px var(--font-sans); fill: var(--color-text-secondary); }
.th { font: 500 14px var(--font-sans); fill: var(--color-text-primary); }

/* ── SVG structural classes ── */
.box  { fill: var(--color-background-secondary); stroke: var(--color-border-tertiary); }
.node { cursor: pointer; }
.node:hover > rect,
.node:hover > circle,
.node:hover > ellipse { opacity: 0.82; }

/* ── SVG line classes ── */
.arr    { stroke: var(--color-text-secondary); stroke-width: 1.5; fill: none; }
.leader { stroke: var(--color-text-tertiary);  stroke-width: 0.5; stroke-dasharray: 4 3; fill: none; }

/* ── SVG color ramp classes ── */
.c-blue   { fill: light-dark(#E6F1FB, #0C447C); stroke: light-dark(#185FA5, #85B7EB); }
.c-teal   { fill: light-dark(#E1F5EE, #085041); stroke: light-dark(#0F6E56, #5DCAA5); }
.c-amber  { fill: light-dark(#FAEEDA, #633806); stroke: light-dark(#854F0B, #EF9F27); }
.c-green  { fill: light-dark(#EAF3DE, #27500A); stroke: light-dark(#3B6D11, #97C459); }
.c-red    { fill: light-dark(#FCEBEB, #791F1F); stroke: light-dark(#A32D2D, #F09595); }
.c-purple { fill: light-dark(#EEEDFE, #3C3489); stroke: light-dark(#534AB7, #AFA9EC); }
.c-pink   { fill: light-dark(#FBEAF0, #72243E); stroke: light-dark(#993556, #ED93B1); }
.c-gray   { fill: light-dark(#F1EFE8, #444441); stroke: light-dark(#5F5E5A, #B4B2A9); }
`;

// ---------------------------------------------------------------------------
// SHELL_SCRIPT — globals injected into every widget iframe.
// _currentScheme is set by WidgetRenderer (same-origin) before scripts run.
// _applyChartDefaults is exposed so the parent can call it after a toggle.
// ---------------------------------------------------------------------------
export const SHELL_SCRIPT = `
window._currentScheme = 'dark';

window._applyChartDefaults = function() {
  if (!window.Chart) return;
  var dark = window._currentScheme !== 'light';
  var textPrimary = dark ? 'rgba(250,249,245,1)'    : 'rgba(20,20,19,1)';
  var textSecond  = dark ? 'rgba(194,192,182,1)'    : 'rgba(61,61,58,1)';
  var border      = dark ? 'rgba(222,220,209,0.15)' : 'rgba(31,30,29,0.15)';
  var bgPrimary   = dark ? 'rgba(48,48,46,1)'       : 'rgba(255,255,255,1)';

  var palette = dark
    ? ['#85B7EB', '#5DCAA5', '#EF9F27', '#97C459', '#F09595', '#AFA9EC', '#ED93B1']
    : ['#185FA5', '#0F6E56', '#854F0B', '#3B6D11', '#A32D2D', '#534AB7', '#993556'];

  Chart.defaults.color       = textSecond;
  Chart.defaults.borderColor = border;

  var p = Chart.defaults.plugins || {};
  if (p.legend && p.legend.labels) p.legend.labels.color = textPrimary;
  if (p.tooltip) {
    p.tooltip.backgroundColor = bgPrimary;
    p.tooltip.titleColor      = textPrimary;
    p.tooltip.bodyColor       = textSecond;
    p.tooltip.borderColor     = border;
    p.tooltip.borderWidth     = 1;
  }
  var sc = Chart.defaults.scale || {};
  sc.grid  = sc.grid  || {};
  sc.ticks = sc.ticks || {};
  sc.grid.color  = border;
  sc.ticks.color = textSecond;

  var instances = Chart.instances || {};
  Object.keys(instances).forEach(function(id) {
    var chart = instances[id];
    if (!chart) return;
    var opts      = chart.options;
    var chartType = (chart.config && chart.config.type) || '';

    if (opts.scales) {
      Object.keys(opts.scales).forEach(function(axisId) {
        var axis = opts.scales[axisId];
        if (axis.grid)  axis.grid.color  = border;
        if (axis.ticks) axis.ticks.color = textSecond;
      });
    }
    if (opts.plugins && opts.plugins.legend && opts.plugins.legend.labels) {
      opts.plugins.legend.labels.color = textPrimary;
    }
    if (opts.plugins && opts.plugins.tooltip) {
      var tt = opts.plugins.tooltip;
      tt.backgroundColor = bgPrimary;
      tt.titleColor      = textPrimary;
      tt.bodyColor       = textSecond;
      tt.borderColor     = border;
    }

    if (chart.data && chart.data.datasets && chartType !== 'pie' && chartType !== 'doughnut') {
      chart.data.datasets.forEach(function(dataset, idx) {
        var color  = palette[idx % palette.length];
        var dsType = dataset.type || chartType;
        var isBar  = dsType === 'bar' || dsType === 'horizontalBar';

        dataset.borderColor = color;
        if (isBar) {
          if (!Array.isArray(dataset.backgroundColor)) dataset.backgroundColor = color + 'bb';
        } else {
          dataset.pointBackgroundColor = color;
          dataset.pointBorderColor     = color;
          if (dataset.fill && !Array.isArray(dataset.backgroundColor)) {
            dataset.backgroundColor = color + '22';
          }
        }
      });
    }

    chart.update();
  });
};

(function() {
  var _Chart;
  Object.defineProperty(window, 'Chart', {
    configurable: true,
    enumerable:   true,
    get: function() { return _Chart; },
    set: function(v) { _Chart = v; window._applyChartDefaults(); }
  });
})();

document.addEventListener('submit', function(e) { e.preventDefault(); });

window.sendPrompt = function(text) {
  window.parent.postMessage({ type: 'sendPrompt', text: String(text) }, '*');
};
window.sendToAgent = function(data) {
  var text = '[Widget interaction] ' + (typeof data === 'string' ? data : JSON.stringify(data));
  window.parent.postMessage({ type: 'sendPrompt', text: text }, '*');
};
window.openLink = function(url) {
  window.parent.postMessage({ type: 'openLink', url: String(url) }, '*');
};

var _sendHeight = function() {
  window.parent.postMessage({ type: 'resize', height: document.body.scrollHeight }, '*');
};
document.addEventListener('DOMContentLoaded', function() {
  var _ro = new ResizeObserver(_sendHeight);
  _ro.observe(document.body);
  document.fonts.ready.then(_sendHeight);
});
`;
