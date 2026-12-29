import type { LanguageId } from '../data/languages';

export interface ConsoleEntry {
  level: 'log' | 'warn' | 'error' | 'table' | 'info';
  text: string;
}

export function buildPreviewHtml(code: string, language: LanguageId, accentColor: string): string {
  const bridgeScript = `
<script>
(function() {
  const send = (level, args) => {
    try {
      const formatted = args.map((arg) => {
        if (typeof arg === 'string') return arg;
        if (arg instanceof Error) return arg.name + ': ' + arg.message;
        try { return JSON.stringify(arg, null, 2); } catch { return String(arg); }
      }).join(' ');
      parent.postMessage({ type: 'STUDIO_CONSOLE', level, text: formatted }, '*');
    } catch {}
  };
  const cleanErr = (msg) => String(msg || 'Runtime error').replace(/about:srcdoc:\\d+:\\d+/g, 'script');
  const origLog = console.log.bind(console);
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);
  const origTable = console.table ? console.table.bind(console) : null;
  console.log = (...a) => { origLog(...a); send('log', a); };
  console.warn = (...a) => { origWarn(...a); send('warn', a); };
  console.error = (...a) => { origError(...a); send('error', a.map((x) => (typeof x === 'string' ? cleanErr(x) : x))); };
  console.table = (data) => {
    if (origTable) origTable(data);
    try {
      if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
        const cols = Object.keys(data[0]);
        const header = cols.join(' | ');
        const sep = cols.map((c) => '-'.repeat(Math.max(c.length, 4))).join('-+-');
        const rows = data.map((r) => cols.map((c) => String(r[c] ?? '')).join(' | '));
        send('table', [[header, sep, ...rows].join('\\n')]);
      } else {
        send('log', [data]);
      }
    } catch { send('log', [data]); }
  };
  window.addEventListener('error', (e) => {
    const loc = e.lineno ? ' (line ' + e.lineno + ')' : '';
    send('error', [cleanErr(e.message) + loc]);
  });
  window.addEventListener('unhandledrejection', (e) => {
    send('error', ['Unhandled Promise Rejection: ' + (e.reason?.message || String(e.reason))]);
  });
})();
</script>`;

  if (language === 'css') {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
${bridgeScript}
<style>${code}</style>
</head>
<body>
  <div class="reactor"><div class="core"></div></div>
  <div class="headline">X Man Code Studio</div>
</body>
</html>`;
  }

  if (language === 'html') {
    if (/<head[^>]*>/i.test(code)) {
      return code.replace(/<head[^>]*>/i, (m) => `${m}\n${bridgeScript}`);
    }
    if (/<html[^>]*>/i.test(code)) {
      return code.replace(/<html[^>]*>/i, (m) => `${m}\n<head>${bridgeScript}</head>`);
    }
    return `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />${bridgeScript}</head><body>${code}</body></html>`;
  }

  const jsCode = language === 'typescript' ? stripBasicTypeScript(code) : code;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
${bridgeScript}
<style>
  body {
    margin: 0;
    padding: 16px;
    background: #060608;
    color: #e8e9ee;
    font-family: 'JetBrains Mono', monospace;
    font-size: 13px;
  }
  .hint {
    color: ${accentColor};
    opacity: 0.9;
  }
</style>
</head>
<body>
<script>
(function() {
  const start = performance.now();
  try {
    ${jsCode}
    const ms = (performance.now() - start).toFixed(2);
    parent.postMessage({ type: 'STUDIO_DONE', durationMs: Number(ms), ok: true }, '*');
  } catch (err) {
    console.error(err && err.message ? err.name + ': ' + err.message : String(err));
    const ms = (performance.now() - start).toFixed(2);
    parent.postMessage({ type: 'STUDIO_DONE', durationMs: Number(ms), ok: false }, '*');
  }
})();
</script>
</body>
</html>`;
}

/**
 * Lightweight client-side stripper for common TypeScript annotations so starter
 * and typical user TypeScript snippets execute seamlessly in the browser sandbox.
 */
function stripBasicTypeScript(source: string): string {
  return source
    .replace(/^\s*(export\s+)?interface\s+\w+\s*\{[\s\S]*?\}/gm, '')
    .replace(/^\s*(export\s+)?type\s+\w+\s*=\s*[^;]+;/gm, '')
    .replace(/:\s*(?:string|number|boolean|any|void|unknown|never|object|\w+(?:\[\])?(?:<[^>]+>)?)(?=\s*[=,);\n{])/g, '')
    .replace(/\s+as\s+\w+(?:\[\])?/g, '');
}
