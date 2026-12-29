import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Bot,
  Copy,
  Check,
  Download,
  RotateCcw,
  Save,
  Share2,
  Settings,
  Palette,
  ChevronDown,
  ChevronUp,
  Monitor,
  Smartphone,
  Maximize2,
  Minimize2,
  Terminal,
  WrapText,
  Trash2,
  Loader2,
  Code2,
  BookOpen,
  User,
  Image as ImageIcon,
  Music,
} from 'lucide-react';
import {
  COMPILER_THEMES,
  DEFAULT_THEME_ID,
  type CompilerTheme,
} from './data/themes';
import {
  LANGUAGES,
  getLanguageConfig,
  type LanguageId,
} from './data/languages';
import {
  loadSnippets,
  saveSnippets,
  type SavedSnippet,
} from './data/snippets';
import {
  loadNotes,
  saveNotes,
  loadSubjects,
  saveSubjects,
  type StudyNote,
} from './data/notes';
import { buildPreviewHtml, type ConsoleEntry } from './utils/browserRunner';
import { runPythonWithPyodide } from './utils/pyodideRunner';
import { CodeEditor, type NeonGlowLevel } from './components/CodeEditor';
import { AiAssistantPanel } from './components/AiAssistantPanel';
import { FreeArtGenerator } from './components/FreeArtGenerator';
import { FreeMusicSynth } from './components/FreeMusicSynth';
import { ThemePickerPopup } from './components/ThemePickerPopup';
import { LanguagesSection } from './components/LanguagesSection';
import { SnippetsSection } from './components/SnippetsSection';
import { NotesCenter } from './components/NotesCenter';
import { CreatorSection } from './components/CreatorSection';
import { SettingsModal } from './components/SettingsModal';
import { WelcomeIntro } from './components/WelcomeIntro';
import { ReferenceArt, BannerVoidText } from './components/ReferenceArt';

type AppView = 'playground' | 'ai' | 'art' | 'music' | 'notes' | 'creator';
type RunnerMode = 'web' | 'python' | 'multi';
type WebTab = 'html' | 'css' | 'js';
type MobileTab = 'code' | 'output' | 'ai' | 'art' | 'music' | 'notes' | 'creator';

const STORAGE_THEME_KEY = 'cgg_studio_theme_v1';
const STORAGE_GLOW_KEY = 'cgg_studio_glow_v1';
const STORAGE_AUTOSAVE_KEY = 'xman_studio_draft_v3';
const STORAGE_INTRO_KEY = 'cgg_intro_seen_v3';

const WEB_TEMPLATES = {
  neonHero: {
    label: 'Neon Hero Card',
    html: `<div class="card">\n  <div class="kicker">Neon Web Mode</div>\n  <h1>X Man Code Studio</h1>\n  <p>Edit HTML, CSS, and JS tabs separately and preview changes live with console logs below.</p>\n  <button id="surgeBtn">Trigger Surge</button>\n  <div id="status">Surges: 0</div>\n</div>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }\nbody {\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  background: radial-gradient(circle at 50% 35%, #260509, #060608 70%);\n  color: #f5f5f7;\n  font-family: system-ui, sans-serif;\n  padding: 20px;\n}\n.card {\n  width: min(440px, 100%);\n  padding: 36px 28px;\n  background: rgba(12, 12, 16, 0.94);\n  border: 1px solid #ff1f2d;\n  box-shadow: 0 0 36px rgba(224, 17, 31, 0.42);\n  text-align: center;\n}\n.kicker {\n  font-size: 11px;\n  letter-spacing: 0.24em;\n  text-transform: uppercase;\n  color: #ff4455;\n  margin-bottom: 10px;\n}\nh1 {\n  font-size: 26px;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n  text-shadow: 0 0 18px rgba(255, 31, 45, 0.7);\n  margin-bottom: 12px;\n}\np { color: #b4b7c2; font-size: 14px; line-height: 1.6; margin-bottom: 24px; }\nbutton {\n  padding: 12px 26px;\n  background: #09090c;\n  color: #fff;\n  border: 1px solid #fff;\n  font-weight: 700;\n  letter-spacing: 0.14em;\n  text-transform: uppercase;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\nbutton:hover {\n  background: #e0111f;\n  border-color: #ff2b3a;\n  box-shadow: 0 0 24px rgba(255, 31, 45, 0.7);\n}\n#status { margin-top: 16px; font-family: monospace; font-size: 13px; color: #4dffb8; }`,
    js: `let count = 0;\nconst colors = ['#ff1f2d', '#00f0ff', '#4dffb8', '#ffd84d', '#c77dff'];\ndocument.getElementById('surgeBtn').addEventListener('click', () => {\n  count++;\n  const c = colors[count % colors.length];\n  const card = document.querySelector('.card');\n  card.style.borderColor = c;\n  card.style.boxShadow = '0 0 40px ' + c + '66';\n  const status = document.getElementById('status');\n  status.style.color = c;\n  status.textContent = 'Surges: ' + count;\n  console.log('Surge #' + count + ' -> ' + c);\n});`,
  },
  pulseRing: {
    label: 'Energy Reactor Ring',
    html: `<div class="ring"><div class="core"></div></div>\n<h2>System Ready</h2>`,
    css: `body {\n  margin: 0; min-height: 100vh; display: flex; flex-direction: column;\n  align-items: center; justify-content: center; gap: 26px;\n  background: #060608; color: #fff; font-family: system-ui, sans-serif;\n}\n.ring {\n  width: 150px; height: 150px; border-radius: 50%;\n  border: 3px solid transparent; border-top-color: #ff1f2d; border-right-color: #00f0ff;\n  box-shadow: 0 0 36px rgba(255, 31, 45, 0.55), inset 0 0 28px rgba(0, 240, 255, 0.35);\n  animation: spin 1.6s linear infinite; display: grid; place-items: center;\n}\n.core {\n  width: 72px; height: 72px; border-radius: 50%;\n  background: radial-gradient(circle, #ff3040, #7a0710);\n  box-shadow: 0 0 32px #ff1f2d; animation: pulse 1.2s ease-in-out infinite alternate;\n}\nh2 { letter-spacing: 0.24em; text-transform: uppercase; font-size: 16px; text-shadow: 0 0 14px #ff1f2d; }\n@keyframes spin { to { transform: rotate(360deg); } }\n@keyframes pulse { from { transform: scale(0.86); } to { transform: scale(1.12); } }`,
    js: `console.log('Energy reactor initialized');`,
  },
};

const PYTHON_TEMPLATES = {
  diamond: {
    label: 'Diamond & Primes',
    code: `# X Man Online Code Editor - Python (Pyodide Ready)\nstudio = "X Man Code Studio"\n\ndef find_primes(limit):\n    primes = []\n    for num in range(2, limit + 1):\n        if all(num % p != 0 for p in primes if p * p <= num):\n            primes.append(num)\n    return primes\n\nprint(f"=== {studio.upper()} ===")\nfor i in range(1, 5):\n    print(" " * (4 - i) + "◆ " * i)\nfor i in range(3, 0, -1):\n    print(" " * (4 - i) + "◆ " * i)\n\nprimes = find_primes(50)\nprint(f"\\nFound {len(primes)} primes up to 50:")\nprint(" -> ".join(map(str, primes)))`,
  },
  interactive: {
    label: 'Interactive input()',
    code: `# Works with custom input() dialog!\nname = input("Enter your name: ")\ngoal = input("Favorite coding language: ")\nprint(f"\\nWelcome, {name}!")\nprint(f"Let's build something awesome with {goal}.")`,
  },
  marks: {
    label: 'Marks Analyzer',
    code: `marks = {"Physics": 92, "Chemistry": 88, "Python": 98, "Java": 94}\ntotal = sum(marks.values())\navg = total / len(marks)\nfor subject, score in marks.items():\n    print(f"{subject:12s} : {score}/100")\nprint(f"\\nTotal: {total} | Average: {avg:.2f}%")`,
  },
};

function encodeSharePayload(payload: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeSharePayload(encoded: string): Record<string, unknown> | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '=');
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export default function App() {
  // Navigation & Intro
  const [view, setView] = useState<AppView>('playground');
  const [mobileTab, setMobileTab] = useState<MobileTab>('code');
  const [showIntro, setShowIntro] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  // Runner mode & code buffers
  const [runnerMode, setRunnerMode] = useState<RunnerMode>('web');
  const [webTab, setWebTab] = useState<WebTab>('html');
  const [webFiles, setWebFiles] = useState({
    html: WEB_TEMPLATES.neonHero.html,
    css: WEB_TEMPLATES.neonHero.css,
    js: WEB_TEMPLATES.neonHero.js,
  });
  const [multiLang, setMultiLang] = useState<LanguageId>('java');
  const [codeByLang, setCodeByLang] = useState<Record<LanguageId, string>>(() => {
    const map = {} as Record<LanguageId, string>;
    for (const l of LANGUAGES) map[l.id] = l.starterCode;
    map.python = PYTHON_TEMPLATES.diamond.code;
    return map;
  });

  // Preferences
  const [themeId, setThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) || DEFAULT_THEME_ID;
    } catch {
      return DEFAULT_THEME_ID;
    }
  });
  const [glowLevel, setGlowLevel] = useState<NeonGlowLevel>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_GLOW_KEY);
      if (saved === 'off' || saved === 'subtle' || saved === 'vivid' || saved === 'overdrive') return saved;
    } catch {
      // ignore
    }
    return 'vivid';
  });
  const [wordWrap, setWordWrap] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Output / Preview / Console / Fullscreen
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [stdin, setStdin] = useState('');
  const [previewDoc, setPreviewDoc] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [runStatus, setRunStatus] = useState('Ready');
  const [runDurationMs, setRunDurationMs] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [pyLoadingMsg, setPyLoadingMsg] = useState('');
  const [runFxKey, setRunFxKey] = useState(0);
  const runNonceRef = useRef(0);

  // Custom Python input() modal state
  const [pyPromptState, setPyPromptState] = useState<{
    label: string;
    resolve: (val: string) => void;
  } | null>(null);
  const [pyPromptValue, setPyPromptValue] = useState('');

  // Vault & Notes Center
  const [snippets, setSnippets] = useState<SavedSnippet[]>(() => loadSnippets());
  const [notes, setNotes] = useState<StudyNote[]>(() => loadNotes());
  const [subjects, setSubjects] = useState<string[]>(() => loadSubjects());

  const activeTheme: CompilerTheme = useMemo(
    () => COMPILER_THEMES.find((t) => t.id === themeId) ?? COMPILER_THEMES[0],
    [themeId]
  );

  // Current editor language & value
  const activeEditorLanguage: LanguageId =
    runnerMode === 'web'
      ? webTab === 'js'
        ? 'javascript'
        : webTab
      : runnerMode === 'python'
      ? 'python'
      : multiLang;

  const activeCode =
    runnerMode === 'web' ? webFiles[webTab] : codeByLang[activeEditorLanguage];

  const setActiveCode = (next: string) => {
    if (runnerMode === 'web') {
      setWebFiles((prev) => ({ ...prev, [webTab]: next }));
    } else {
      setCodeByLang((prev) => ({ ...prev, [activeEditorLanguage]: next }));
    }
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2500);
  }, []);

  // Load saved draft or URL share hash on mount
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#share=')) {
      const payload = decodeSharePayload(hash.slice(7));
      if (payload) {
        if (payload.mode === 'web' && payload.webFiles && typeof payload.webFiles === 'object') {
          const wf = payload.webFiles as Record<string, string>;
          setRunnerMode('web');
          setWebFiles({
            html: typeof wf.html === 'string' ? wf.html : WEB_TEMPLATES.neonHero.html,
            css: typeof wf.css === 'string' ? wf.css : WEB_TEMPLATES.neonHero.css,
            js: typeof wf.js === 'string' ? wf.js : WEB_TEMPLATES.neonHero.js,
          });
          showToast('Loaded shared Web project');
        } else if (typeof payload.language === 'string' && typeof payload.code === 'string') {
          const lang = payload.language as LanguageId;
          setRunnerMode(lang === 'python' ? 'python' : 'multi');
          if (lang !== 'python') setMultiLang(lang);
          setCodeByLang((prev) => ({ ...prev, [lang]: payload.code as string }));
          showToast('Loaded shared code link');
        }
        return;
      }
    }

    try {
      const raw = localStorage.getItem(STORAGE_AUTOSAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          webFiles?: typeof webFiles;
          python?: string;
        };
        if (parsed.webFiles) setWebFiles(parsed.webFiles);
        if (typeof parsed.python === 'string') {
          setCodeByLang((prev) => ({ ...prev, python: parsed.python! }));
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save drafts
  useEffect(() => {
    if (!autoSave) return;
    try {
      localStorage.setItem(
        STORAGE_AUTOSAVE_KEY,
        JSON.stringify({ webFiles, python: codeByLang.python })
      );
    } catch {
      // ignore
    }
  }, [autoSave, webFiles, codeByLang.python]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THEME_KEY, themeId);
    } catch {
      // ignore
    }
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GLOW_KEY, glowLevel);
    } catch {
      // ignore
    }
  }, [glowLevel]);

  // Listen for sandboxed iframe console & completion events
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'STUDIO_CONSOLE') {
        const level =
          data.level === 'warn' || data.level === 'error' || data.level === 'table' || data.level === 'info'
            ? data.level
            : 'log';
        setConsoleLogs((prev) => [...prev, { level, text: String(data.text ?? '') }]);
      } else if (data.type === 'STUDIO_DONE') {
        if (typeof data.durationMs === 'number') setRunDurationMs(data.durationMs);
        setExitCode(data.ok ? 0 : 1);
        setRunStatus(data.ok ? 'Executed in browser' : 'Runtime error');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const combineWebBundle = useCallback(
    (files = webFiles) => {
      const htmlRaw = files.html || '';
      const cssRaw = (files.css || '').trim();
      const jsRaw = (files.js || '').trim();
      const safeJsTag = jsRaw
        ? `<script>
(function() {
  const run = () => {
    try {
      ${jsRaw}
    } catch (err) {
      console.error(err && err.message ? err.name + ': ' + err.message : String(err));
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
</script>`
        : '';

      const isFullDoc = /<!doctype|<html[\s>]/i.test(htmlRaw);
      if (isFullDoc) {
        let out = htmlRaw;
        if (cssRaw) {
          const styleTag = `<style>${cssRaw}</style>`;
          out = /<\/head>/i.test(out)
            ? out.replace(/<\/head>/i, `${styleTag}\n</head>`)
            : `${styleTag}\n${out}`;
        }
        if (safeJsTag) {
          out = /<\/body>/i.test(out)
            ? out.replace(/<\/body>/i, `${safeJsTag}\n</body>`)
            : `${out}\n${safeJsTag}`;
        }
        return out;
      }

      return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>${cssRaw}</style>
</head>
<body>
${htmlRaw}
${safeJsTag}
</body>
</html>`;
    },
    [webFiles]
  );

  const requestPythonInput = useCallback((promptText: string) => {
    return new Promise<string>((resolve) => {
      setPyPromptValue('');
      setPyPromptState({ label: promptText || 'Enter input:', resolve });
    });
  }, []);

  const handleRunAiFallback = useCallback(
    async (lang: LanguageId, source: string) => {
      setIsRunning(true);
      setRunStatus(`Running ${lang.toUpperCase()} via AI runtime...`);
      try {
        const res = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: lang, code: source, stdin }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStderr(data.error || 'Execution failed.');
          setExitCode(1);
          setRunStatus('Error');
        } else {
          setStdout(data.stdout ?? '');
          setStderr(data.stderr ?? '');
          setExitCode(typeof data.exitCode === 'number' ? data.exitCode : 0);
          setRunStatus(data.statusLabel || 'Executed');
          if (typeof data.durationMs === 'number') setRunDurationMs(data.durationMs);
        }
      } catch {
        setStderr('Unable to reach compiler server.');
        setExitCode(1);
        setRunStatus('Connection error');
      } finally {
        setIsRunning(false);
      }
    },
    [stdin]
  );

  const handleRun = useCallback(
    async (overrideMode?: RunnerMode, overrideWebFiles?: typeof webFiles, overridePyCode?: string) => {
      const mode = overrideMode ?? runnerMode;
      setConsoleLogs([]);
      setStdout('');
      setStderr('');
      setExitCode(null);
      setRunDurationMs(null);
      setPyLoadingMsg('');
      setMobileTab('output');
      setRunFxKey((k) => k + 1);

      if (mode === 'web') {
        const doc = buildPreviewHtml(
          combineWebBundle(overrideWebFiles ?? webFiles),
          'html',
          activeTheme.accent
        );
        runNonceRef.current += 1;
        setPreviewDoc(doc);
        setRunStatus('Preview updated');
        setExitCode(0);
        return;
      }

      if (mode === 'python') {
        const pyCode = overridePyCode ?? codeByLang.python;
        setIsRunning(true);
        setRunStatus('Loading Pyodide...');
        try {
          const result = await runPythonWithPyodide(pyCode, requestPythonInput, (msg) =>
            setPyLoadingMsg(msg)
          );
          setPyLoadingMsg('');
          setStdout(result.stdout);
          setStderr(result.stderr);
          setRunDurationMs(result.durationMs);
          setExitCode(result.ok ? 0 : 1);
          setRunStatus(result.ok ? 'Pyodide finished' : 'Python error');
        } catch (err) {
          setPyLoadingMsg('');
          const msg = err instanceof Error ? err.message : 'Pyodide unavailable';
          setStderr(`${msg}\nSwitching to AI runtime fallback...`);
          await handleRunAiFallback('python', pyCode);
        } finally {
          setIsRunning(false);
        }
        return;
      }

      // Multi-language mode
      const cfg = getLanguageConfig(multiLang);
      const source = codeByLang[multiLang];
      if (cfg.runtime === 'sandbox') {
        const doc = buildPreviewHtml(source, multiLang, activeTheme.accent);
        runNonceRef.current += 1;
        setPreviewDoc(doc);
        setRunStatus('Running in browser...');
        return;
      }
      if (cfg.runtime === 'preview') {
        const doc = buildPreviewHtml(source, multiLang, activeTheme.accent);
        runNonceRef.current += 1;
        setPreviewDoc(doc);
        setRunStatus('Preview updated');
        setExitCode(0);
        return;
      }
      await handleRunAiFallback(multiLang, source);
    },
    [
      activeTheme.accent,
      codeByLang,
      combineWebBundle,
      handleRunAiFallback,
      multiLang,
      requestPythonInput,
      runnerMode,
      webFiles,
    ]
  );

  // Initial live preview render
  useEffect(() => {
    setPreviewDoc(buildPreviewHtml(combineWebBundle(webFiles), 'html', activeTheme.accent));
    setRunStatus('Preview ready');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFinishIntro = useCallback(() => {
    setShowIntro(false);
    try {
      sessionStorage.setItem(STORAGE_INTRO_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const handleShareLink = async () => {
    const payload =
      runnerMode === 'web'
        ? { mode: 'web', webFiles }
        : { mode: runnerMode, language: activeEditorLanguage, code: activeCode };
    const encoded = encodeSharePayload(payload);
    const url = `${window.location.origin}${window.location.pathname}#share=${encoded}`;
    window.history.replaceState(null, '', `#share=${encoded}`);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable project link copied');
    } catch {
      showToast('Share hash added to address bar');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      showToast('Code copied to clipboard');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Copy unavailable in this browser');
    }
  };

  const handleDownload = (targetCode = activeCode, targetLang = activeEditorLanguage, customName?: string) => {
    const cfg = getLanguageConfig(targetLang);
    const safeName = (customName || `x-man-${cfg.id}`)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-');
    const blob = new Blob([targetCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.${cfg.extension}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${safeName}.${cfg.extension}`);
  };

  const handleQuickSave = (customTitle?: string) => {
    const label = customTitle || `${runnerMode.toUpperCase()} Snippet ${snippets.length + 1}`;
    const entry: SavedSnippet = {
      id: `snip-${Date.now()}`,
      title: label,
      language: activeEditorLanguage,
      code: activeCode,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...snippets];
    setSnippets(next);
    saveSnippets(next);
    showToast(`Saved "${label}" to vault`);
  };

  const handleRouteCodeToEditor = (
    newCode: string,
    detectedLang?: string,
    runNow = false
  ) => {
    const l = (detectedLang || '').toLowerCase();
    setView('playground');
    setMobileTab('code');

    if (l === 'html' || l === 'htm') {
      const isFullDoc = /<!doctype|<html[\s>]/i.test(newCode);
      const next = isFullDoc
        ? { html: newCode, css: '', js: '' }
        : { ...webFiles, html: newCode };
      setRunnerMode('web');
      setWebTab('html');
      setWebFiles(next);
      showToast('Routed HTML code to Web Mode');
      if (runNow) void handleRun('web', next);
      return;
    }
    if (l === 'css') {
      const next = { ...webFiles, css: newCode };
      setRunnerMode('web');
      setWebTab('css');
      setWebFiles(next);
      showToast('Routed CSS code to Web Mode');
      if (runNow) void handleRun('web', next);
      return;
    }
    if (l === 'js' || l === 'javascript') {
      const next = { ...webFiles, js: newCode };
      setRunnerMode('web');
      setWebTab('js');
      setWebFiles(next);
      showToast('Routed JS code to Web Mode');
      if (runNow) void handleRun('web', next);
      return;
    }
    if (l === 'py' || l === 'python') {
      setRunnerMode('python');
      setCodeByLang((prev) => ({ ...prev, python: newCode }));
      showToast('Routed Python code to main.py');
      if (runNow) void handleRun('python', undefined, newCode);
      return;
    }

    const found = LANGUAGES.find((item) => item.id === l || item.extension === l);
    const dest = found ? found.id : activeEditorLanguage;
    setRunnerMode('multi');
    setMultiLang(dest);
    setCodeByLang((prev) => ({ ...prev, [dest]: newCode }));
    showToast(`Loaded into ${getLanguageConfig(dest).name}`);
    if (runNow) void handleRun('multi');
  };

  const handleSelectLanguageFromHub = (id: LanguageId) => {
    setView('playground');
    if (id === 'python') {
      setRunnerMode('python');
    } else if (id === 'html' || id === 'css' || id === 'javascript') {
      setRunnerMode('web');
      setWebTab(id === 'javascript' ? 'js' : id);
    } else {
      setRunnerMode('multi');
      setMultiLang(id);
    }
    setMobileTab('code');
    window.setTimeout(() => {
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const navigateView = (nextView: AppView) => {
    setView(nextView);
    if (nextView === 'playground') setMobileTab('code');
    else setMobileTab(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchMobileTab = (tab: MobileTab) => {
    setMobileTab(tab);
    if (tab === 'code' || tab === 'output') {
      setView('playground');
    } else {
      setView(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060608] text-[#f4f4f6] overflow-x-clip">
      {/* Skippable Supersonic Flying X-Hero Welcome Intro */}
      {showIntro && <WelcomeIntro onFinish={handleFinishIntro} />}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/15 bg-[#060608]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setView('playground');
              setMobileTab('code');
            }}
            className="font-display text-sm sm:text-base font-black tracking-[0.14em] uppercase chrome-text whitespace-nowrap shrink-0"
          >
            X Man Studio
          </button>

          <nav className="hidden md:flex items-center gap-5 text-xs font-display font-semibold tracking-[0.11em] uppercase">
            {(
              [
                { id: 'playground', label: 'Playground' },
                { id: 'ai', label: 'AI Chat' },
                { id: 'art', label: 'Art Studio' },
                { id: 'music', label: 'Beat Synth' },
                { id: 'notes', label: 'Notes' },
                { id: 'creator', label: 'About' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateView(item.id)}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === item.id ? 'text-[#ff2b3a]' : 'text-[#c7cad3] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleDownload()}
              title="Download active code file"
              aria-label="Download active code file"
              className="btn-ref-bar px-2.5 sm:px-3 py-2 text-xs whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              title="Settings"
              className="p-2 border border-white/20 bg-[#0c0c12] text-[#d5d7df] hover:text-white hover:border-[#ff1f2d] transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => {
                setView('playground');
                void handleRun();
              }}
              className="btn-ref-crimson px-3.5 sm:px-4 py-2 text-xs whitespace-nowrap shrink-0 disabled:opacity-55"
            >
              {isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span className="hidden sm:inline">Run Code</span>
              <span className="sm:hidden">Run</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Tabs (scrollable, crisp sizing) */}
      <div className="md:hidden sticky top-16 z-30 border-b border-white/15 bg-[#09090d] flex items-stretch overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'code', label: 'Code', icon: Code2 },
            { id: 'output', label: 'Output', icon: Terminal },
            { id: 'ai', label: 'AI Chat', icon: Bot },
            { id: 'art', label: 'Art', icon: ImageIcon },
            { id: 'music', label: 'Music', icon: Music },
            { id: 'notes', label: 'Notes', icon: BookOpen },
            { id: 'creator', label: 'About', icon: User },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active =
            id === 'code' || id === 'output'
              ? view === 'playground' && mobileTab === id
              : view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSwitchMobileTab(id)}
              className={`flex-1 min-w-[62px] flex flex-col items-center justify-center gap-0.5 py-2 px-2 text-[10px] font-display font-bold uppercase tracking-wide border-b-2 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-[#ff1f2d] text-white bg-[#1a090d]'
                  : 'border-transparent text-[#989ca8]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'notes' ? (
          <NotesCenter
            notes={notes}
            subjects={subjects}
            onAddNote={(n) => {
              const next = [n, ...notes];
              setNotes(next);
              saveNotes(next);
            }}
            onDeleteNote={(id) => {
              const next = notes.filter((n) => n.id !== id);
              setNotes(next);
              saveNotes(next);
              showToast('Note deleted');
            }}
            onAddSubject={(name) => {
              if (subjects.includes(name)) return;
              const next = [...subjects, name];
              setSubjects(next);
              saveSubjects(next);
            }}
            onImportNotes={(imported) => {
              const merged = [...imported, ...notes];
              setNotes(merged);
              saveNotes(merged);
              const newSubs = Array.from(new Set([...subjects, ...imported.map((i) => i.subject)]));
              setSubjects(newSubs);
              saveSubjects(newSubs);
            }}
            onSendCodeToEditor={(c, lang) => handleRouteCodeToEditor(c, lang, false)}
            onToast={showToast}
          />
        ) : view === 'ai' ? (
          <AiAssistantPanel
            code={activeCode}
            language={activeEditorLanguage}
            theme={activeTheme}
            onApplyCode={handleRouteCodeToEditor}
            onBackToPlayground={() => navigateView('playground')}
            onOpenArt={() => navigateView('art')}
            onOpenMusic={() => navigateView('music')}
          />
        ) : view === 'art' ? (
          <FreeArtGenerator
            theme={activeTheme}
            onBackToPlayground={() => navigateView('playground')}
          />
        ) : view === 'music' ? (
          <FreeMusicSynth
            theme={activeTheme}
            onBackToPlayground={() => navigateView('playground')}
          />
        ) : view === 'creator' ? (
          <CreatorSection
            onBackToPlayground={() => navigateView('playground')}
            onReplayIntro={() => setShowIntro(true)}
            onShareLink={() => void handleShareLink()}
            onToast={showToast}
          />
        ) : (
          <>
            {/* Crisp High-Resolution Hero Banner */}
            <section className="relative overflow-hidden border-b border-white/15 bg-[#060608]">
              <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[250px] lg:min-h-[300px]">
                <div className="relative z-10 lg:col-span-6 flex flex-col justify-center px-4 sm:px-8 lg:pl-12 py-8">
                  <div className="text-xs font-semibold tracking-[0.18em] uppercase text-[#ff3b4a] mb-2">
                    X Man · Online Code Editor &amp; Compiler
                  </div>
                  <h1
                    className="font-display text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-[0.06em] leading-[1.08] chrome-text mb-3"
                    style={{ textWrap: 'balance' }}
                  >
                    Neon Code Playground & Notes
                  </h1>
                  <p className="text-sm text-[#b8bbc7] max-w-lg leading-relaxed mb-5">
                    Live Web (HTML/CSS/JS), Pyodide Python, 14 compiler languages, 56 neon themes, built-in AI assistant, and Study Notes Center with quiz generator.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a href="#studio" className="btn-ref-bar px-4 py-2 text-xs">
                      Start Coding
                    </a>
                    <button
                      type="button"
                      onClick={() => setView('notes')}
                      className="btn-ref-crimson px-4 py-2 text-xs"
                    >
                      Open Notes Center
                    </button>
                  </div>
                </div>

                <div className="relative lg:col-span-6 min-h-[210px] lg:min-h-full bg-black overflow-hidden">
                  <ReferenceArt panel="hero" />
                  <BannerVoidText
                    side="left"
                    eyebrow="Studio Live"
                    phrases={['X Man Studio', '56+ Themes', '14 Languages', 'Build & Run']}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(90deg, #060608 0%, rgba(6,6,8,0.45) 28%, transparent 60%)',
                    }}
                  />
                  <div
                    className="absolute inset-0 pointer-events-none lg:hidden"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(6,6,8,0.2) 0%, #060608 100%)',
                    }}
                  />
                </div>
              </div>
            </section>

            <div className="tactical-divider" />

            {/* MAIN IDE WORKSPACE */}
            <section id="studio" className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 md:py-7">
              <div
                className={`border bg-[#0b0b10] overflow-hidden ${
                  previewFullscreen ? 'fixed inset-2 z-50 flex flex-col' : ''
                }`}
                style={{
                  borderColor: activeTheme.border,
                  boxShadow: `0 0 36px ${activeTheme.glow}1f`,
                }}
              >
                {/* Mode & Action Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-white/15 bg-[#0e0e14]">
                  {/* Runner Modes */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'web', label: 'Web Mode' },
                        { id: 'python', label: 'Python (Pyodide)' },
                        { id: 'multi', label: '14 Languages' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setRunnerMode(m.id);
                          setRunStatus(`Switched to ${m.label}`);
                        }}
                        className={`px-3 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider border whitespace-nowrap transition-colors ${
                          runnerMode === m.id
                            ? 'bg-[#e0111f] border-[#ff3341] text-white'
                            : 'bg-[#08080b] border-white/20 text-[#c2c5cf] hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}

                    {runnerMode === 'multi' && (
                      <select
                        value={multiLang}
                        onChange={(e) => setMultiLang(e.target.value as LanguageId)}
                        aria-label="Select compiler language"
                        className="border border-white/25 bg-[#08080b] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#ff1f2d]"
                      >
                        {LANGUAGES.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWordWrap((w) => !w)}
                      title="Toggle word wrap"
                      aria-label="Toggle word wrap"
                      className={`p-1.5 border ${
                        wordWrap ? 'border-[#ff1f2d] bg-[#e0111f]/20 text-white' : 'border-white/15 bg-[#08080b] text-[#b5b8c4]'
                      }`}
                    >
                      <WrapText className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCopy}
                      title="Copy code"
                      aria-label="Copy code"
                      className="p-1.5 border border-white/15 bg-[#08080b] text-[#c5c8d2] hover:text-white"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#4dffb8]" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickSave()}
                      title="Save snippet"
                      aria-label="Save snippet"
                      className="p-1.5 border border-white/15 bg-[#08080b] text-[#c5c8d2] hover:text-white"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShareLink()}
                      title="Share URL link"
                      aria-label="Share URL link"
                      className="p-1.5 border border-white/15 bg-[#08080b] text-[#c5c8d2] hover:text-white"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload()}
                      title="Download code"
                      aria-label="Download code"
                      className="inline-flex items-center gap-1 px-2 py-1.5 border border-white/25 bg-[#08080b] text-[10px] font-display font-bold uppercase tracking-wider text-[#e2e5ee] hover:border-[#ff2230] hover:text-white"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCode('')}
                      title="Clear editor"
                      aria-label="Clear editor"
                      className="p-1.5 border border-white/15 bg-[#08080b] text-[#ff5a67] hover:text-white"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateView('ai')}
                      className="btn-ref-bar px-3 py-1.5 text-[11px] whitespace-nowrap"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      AI Chat
                    </button>
                  </div>
                </div>

                {/* File Tabs & Starter Templates Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-white/10 bg-[#09090d]">
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {runnerMode === 'web' ? (
                      (
                        [
                          { id: 'html', label: 'index.html', color: '#ff2b3a' },
                          { id: 'css', label: 'style.css', color: '#00f0ff' },
                          { id: 'js', label: 'script.js', color: '#ffd84d' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setWebTab(tab.id)}
                          className={`px-3 py-1 text-xs font-mono-code border-b-2 whitespace-nowrap transition-colors ${
                            webTab === tab.id
                              ? 'text-white bg-white/5'
                              : 'text-[#8e929e] border-transparent hover:text-white'
                          }`}
                          style={{ borderBottomColor: webTab === tab.id ? tab.color : 'transparent' }}
                        >
                          {tab.label}
                        </button>
                      ))
                    ) : runnerMode === 'python' ? (
                      <span className="px-3 py-1 text-xs font-mono-code text-white border-b-2 border-[#4dffb8]">
                        main.py
                      </span>
                    ) : (
                      <span className="px-3 py-1 text-xs font-mono-code text-white border-b-2 border-[#ff8a3d]">
                        main.{getLanguageConfig(multiLang).extension}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-[#989ca8]">
                    {runnerMode === 'web' && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const key = e.target.value as keyof typeof WEB_TEMPLATES;
                          if (key && WEB_TEMPLATES[key]) {
                            setWebFiles({
                              html: WEB_TEMPLATES[key].html,
                              css: WEB_TEMPLATES[key].css,
                              js: WEB_TEMPLATES[key].js,
                            });
                            showToast(`Loaded ${WEB_TEMPLATES[key].label}`);
                            void handleRun('web', {
                              html: WEB_TEMPLATES[key].html,
                              css: WEB_TEMPLATES[key].css,
                              js: WEB_TEMPLATES[key].js,
                            });
                          }
                          e.target.value = '';
                        }}
                        aria-label="Load web starter template"
                        className="border border-white/15 bg-[#0c0c12] px-2 py-1 text-[11px] text-white"
                      >
                        <option value="">Templates...</option>
                        <option value="neonHero">Neon Hero Card</option>
                        <option value="pulseRing">Energy Reactor Ring</option>
                      </select>
                    )}

                    {runnerMode === 'python' && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const key = e.target.value as keyof typeof PYTHON_TEMPLATES;
                          if (key && PYTHON_TEMPLATES[key]) {
                            setCodeByLang((prev) => ({
                              ...prev,
                              python: PYTHON_TEMPLATES[key].code,
                            }));
                            showToast(`Loaded ${PYTHON_TEMPLATES[key].label}`);
                          }
                          e.target.value = '';
                        }}
                        aria-label="Load Python template"
                        className="border border-white/15 bg-[#0c0c12] px-2 py-1 text-[11px] text-white"
                      >
                        <option value="">Templates...</option>
                        <option value="diamond">Diamond & Primes</option>
                        <option value="interactive">Interactive input()</option>
                        <option value="marks">Marks Analyzer</option>
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => setThemePickerOpen(true)}
                      className="hidden sm:inline-flex items-center gap-1 hover:text-white"
                    >
                      <Palette className="w-3 h-3" />
                      {COMPILER_THEMES.length} Themes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (runnerMode === 'web') {
                          setWebFiles({
                            html: WEB_TEMPLATES.neonHero.html,
                            css: WEB_TEMPLATES.neonHero.css,
                            js: WEB_TEMPLATES.neonHero.js,
                          });
                        } else if (runnerMode === 'python') {
                          setCodeByLang((prev) => ({ ...prev, python: PYTHON_TEMPLATES.diamond.code }));
                        } else {
                          setCodeByLang((prev) => ({
                            ...prev,
                            [multiLang]: getLanguageConfig(multiLang).starterCode,
                          }));
                        }
                        showToast('Reset to starter template');
                      }}
                      title="Reset starter template"
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  </div>
                </div>

                {/* Split Workspace */}
                <div className={`flex flex-col lg:flex-row ${previewFullscreen ? 'flex-1 min-h-0' : 'min-h-[540px] lg:h-[600px]'}`}>
                  {/* Editor Pane */}
                  <div
                    className={`flex-1 flex flex-col min-w-0 ${
                      previewFullscreen ? 'hidden' : ''
                    } ${mobileTab === 'code' ? 'flex' : 'hidden md:flex'}`}
                  >
                    <CodeEditor
                      code={activeCode}
                      onChange={setActiveCode}
                      language={activeEditorLanguage}
                      theme={activeTheme}
                      fontSize={14}
                      wordWrap={wordWrap}
                      glowLevel={glowLevel}
                      onRunShortcut={() => void handleRun()}
                    />
                  </div>

                  {/* Output / Preview / Terminal Pane */}
                  <div
                    className={`relative flex-1 flex flex-col min-w-0 border-t lg:border-t-0 lg:border-l border-white/15 bg-[#07070a] overflow-hidden ${
                      mobileTab === 'output' || previewFullscreen ? 'flex' : 'hidden md:flex'
                    }`}
                  >
                    {/* X-Man Lightning Slash Run Effect */}
                    {runFxKey > 0 && (
                      <div
                        key={`runfx-${runFxKey}`}
                        className="absolute inset-0 z-20 pointer-events-none overflow-hidden animate-xman-run-border"
                      >
                        <div
                          className="absolute inset-0 animate-xman-run-flash"
                          style={{
                            background:
                              'radial-gradient(circle at 50% 45%, rgba(255,43,58,0.28) 0%, rgba(0,240,255,0.14) 38%, transparent 72%)',
                          }}
                        />
                        <div
                          className="absolute top-1/2 left-[-30%] w-[160%] h-[3px] -translate-y-1/2 animate-xman-run-slash-a"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, #ff1f2d 28%, #ffffff 50%, #ff1f2d 72%, transparent 100%)',
                            boxShadow: '0 0 18px #ff1f2d, 0 0 32px #ffffff',
                          }}
                        />
                        <div
                          className="absolute top-1/2 left-[-30%] w-[160%] h-[2px] -translate-y-1/2 animate-xman-run-slash-b"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, #00f0ff 28%, #ffffff 50%, #ff1f2d 72%, transparent 100%)',
                            boxShadow: '0 0 16px #00f0ff, 0 0 28px #ffffff',
                          }}
                        />
                      </div>
                    )}

                    {/* Output Bar */}
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-white/10 bg-[#0c0c12]">
                      <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-wider text-white">
                        <Terminal className="w-3.5 h-3.5 text-[#ff3b4a]" />
                        {runnerMode === 'web'
                          ? 'Live Preview'
                          : runnerMode === 'python'
                          ? 'Python Terminal (Pyodide)'
                          : `${getLanguageConfig(multiLang).name} Output`}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {runnerMode === 'web' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setViewportMode('desktop')}
                              aria-label="Desktop preview"
                              className={`p-1.5 border ${viewportMode === 'desktop' ? 'border-white/50 text-white' : 'border-transparent text-[#8e929e]'}`}
                            >
                              <Monitor className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewportMode('mobile')}
                              aria-label="Mobile preview"
                              className={`p-1.5 border ${viewportMode === 'mobile' ? 'border-white/50 text-white' : 'border-transparent text-[#8e929e]'}`}
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewFullscreen((f) => !f)}
                              aria-label="Toggle fullscreen preview"
                              className="p-1.5 border border-white/15 text-[#c2c5cf] hover:text-white"
                            >
                              {previewFullscreen ? (
                                <Minimize2 className="w-3.5 h-3.5" />
                              ) : (
                                <Maximize2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Preview Frame (Web Mode or Sandbox JS/TS) */}
                    {runnerMode === 'web' && (
                      <div className="flex-1 flex items-center justify-center bg-[#040406] min-h-[260px] overflow-auto">
                        <iframe
                          key={`web-${runNonceRef.current}`}
                          title="Web mode live preview"
                          sandbox="allow-scripts"
                          srcDoc={previewDoc}
                          className={`h-full bg-black border-0 ${
                            viewportMode === 'mobile' ? 'w-[375px] max-w-full border-x border-white/15' : 'w-full'
                          }`}
                        />
                      </div>
                    )}

                    {/* Hidden Sandbox Frame for JS/TS in multi-lang */}
                    {runnerMode === 'multi' && getLanguageConfig(multiLang).runtime === 'sandbox' && previewDoc && (
                      <iframe
                        key={`sb-${runNonceRef.current}`}
                        title="JavaScript execution sandbox"
                        sandbox="allow-scripts"
                        srcDoc={previewDoc}
                        className="hidden"
                      />
                    )}

                    {/* Collapsible Console / Terminal */}
                    <div
                      className={`flex flex-col border-t border-white/15 bg-[#07070a] ${
                        runnerMode === 'web'
                          ? consoleOpen
                            ? 'h-[155px] shrink-0'
                            : 'h-9 shrink-0'
                          : 'flex-1 min-h-[260px]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => runnerMode === 'web' && setConsoleOpen((o) => !o)}
                        className="flex items-center justify-between px-3 py-1.5 bg-[#0c0c12] border-b border-white/10 text-[11px] text-[#b8bbc7]"
                      >
                        <span>
                          Console · {runStatus}
                          {exitCode !== null ? ` · Exit ${exitCode}` : ''}
                          {runDurationMs !== null ? ` · ${runDurationMs}ms` : ''}
                        </span>
                        {runnerMode === 'web' &&
                          (consoleOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />)}
                      </button>

                      {(runnerMode !== 'web' || consoleOpen) && (
                        <div className="flex-1 overflow-y-auto p-3 font-mono-code text-xs leading-relaxed space-y-2">
                          {isRunning && (
                            <div className="flex items-center gap-2 text-[#f0f2f7]">
                              <Loader2 className="w-4 h-4 animate-spin text-[#ff2b3a]" />
                              {pyLoadingMsg || 'Running program...'}
                            </div>
                          )}

                          {!isRunning && consoleLogs.length === 0 && !stdout && !stderr && (
                            <div className="text-[#787c88]">
                              Press <span className="text-white font-semibold">Run Code</span> (Ctrl+Enter) to see output.
                            </div>
                          )}

                          {consoleLogs.map((entry, idx) => (
                            <pre
                              key={idx}
                              className={`whitespace-pre-wrap break-words m-0 ${
                                entry.level === 'error'
                                  ? 'text-[#ff5964]'
                                  : entry.level === 'warn'
                                  ? 'text-[#ffd166]'
                                  : entry.level === 'table'
                                  ? 'text-[#4dffb8]'
                                  : 'text-[#e8eaef]'
                              }`}
                            >
                              {entry.text}
                            </pre>
                          ))}

                          {stdout && (
                            <pre
                              className="whitespace-pre-wrap break-words m-0"
                              style={{
                                color: activeTheme.string,
                                textShadow:
                                  glowLevel !== 'off' ? `0 0 8px ${activeTheme.string}77` : 'none',
                              }}
                            >
                              {stdout}
                            </pre>
                          )}

                          {stderr && (
                            <pre className="whitespace-pre-wrap break-words m-0 text-[#ff5a67] border border-[#ff1f2d]/40 bg-[#1c090c] p-2.5">
                              {stderr}
                            </pre>
                          )}

                          {runnerMode === 'multi' && getLanguageConfig(multiLang).runtime === 'ai' && (
                            <div className="pt-2 border-t border-white/10">
                              <label className="block text-[10px] text-[#989ca8] mb-1">
                                Optional stdin input:
                              </label>
                              <textarea
                                value={stdin}
                                onChange={(e) => setStdin(e.target.value)}
                                placeholder="Enter program input..."
                                rows={2}
                                className="w-full border border-white/15 bg-[#0c0c12] p-2 text-xs text-white focus:outline-none focus:border-[#ff1f2d]"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            </section>

            {/* 14 Languages Hub */}
            <LanguagesSection
              activeLanguageId={activeEditorLanguage}
              onSelectLanguage={handleSelectLanguageFromHub}
            />

            {/* Local Snippet Vault */}
            <SnippetsSection
              snippets={snippets}
              onLoadSnippet={(s) => handleRouteCodeToEditor(s.code, s.language, false)}
              onDeleteSnippet={(id) => {
                const next = snippets.filter((s) => s.id !== id);
                setSnippets(next);
                saveSnippets(next);
                showToast('Snippet removed');
              }}
              onSaveCurrent={(title) => handleQuickSave(title)}
              onDownloadSnippet={(s) => handleDownload(s.code, s.language, s.title)}
            />
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/15 bg-[#050507] py-8">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-[#ff1f2d]/80 shrink-0">
              <ReferenceArt panel="avatar" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold uppercase tracking-[0.12em] text-white">
                X Man Code Studio
              </div>
              <div className="text-xs text-[#9094a1]">
                Online Code Editor &amp; Compiler · 56 Neon Themes
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-display uppercase tracking-wider text-[#b5b8c4]">
            <button type="button" onClick={() => navigateView('playground')} className="hover:text-[#ff2b3a]">
              Playground
            </button>
            <button type="button" onClick={() => navigateView('ai')} className="hover:text-[#ff2b3a]">
              AI Chat
            </button>
            <button type="button" onClick={() => navigateView('art')} className="hover:text-[#ff2b3a]">
              Art Studio
            </button>
            <button type="button" onClick={() => navigateView('music')} className="hover:text-[#ff2b3a]">
              Beat Synth
            </button>
            <button type="button" onClick={() => navigateView('notes')} className="hover:text-[#ff2b3a]">
              Notes
            </button>
            <button type="button" onClick={() => navigateView('creator')} className="hover:text-[#ff2b3a]">
              About
            </button>
            <button type="button" onClick={() => setShowIntro(true)} className="hover:text-[#ff2b3a]">
              Replay Intro
            </button>
          </div>
        </div>
      </footer>

      {/* Custom Non-Blocking Python input() Dialog */}
      {pyPromptState && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              pyPromptState.resolve(pyPromptValue);
              setPyPromptState(null);
            }}
            className="w-full max-w-sm border border-[#4dffb8]/60 bg-[#0b0b10] p-5 space-y-4"
          >
            <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#4dffb8]">
              Python input()
            </h3>
            <label className="block text-sm text-white">{pyPromptState.label}</label>
            <input
              type="text"
              autoFocus
              value={pyPromptValue}
              onChange={(e) => setPyPromptValue(e.target.value)}
              className="w-full border border-white/25 bg-[#07070a] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#4dffb8]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  pyPromptState.resolve('');
                  setPyPromptState(null);
                }}
                className="btn-ref-bar px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="btn-ref-crimson px-4 py-1.5 text-xs">
                Submit
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          glowLevel={glowLevel}
          onGlowChange={setGlowLevel}
          wordWrap={wordWrap}
          onWordWrapChange={setWordWrap}
          autoSave={autoSave}
          onAutoSaveChange={setAutoSave}
          onReplayIntro={() => setShowIntro(true)}
          onResetAllCode={() => {
            setWebFiles({
              html: WEB_TEMPLATES.neonHero.html,
              css: WEB_TEMPLATES.neonHero.css,
              js: WEB_TEMPLATES.neonHero.js,
            });
            setCodeByLang((prev) => ({ ...prev, python: PYTHON_TEMPLATES.diamond.code }));
            showToast('Starter templates restored');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Floating Side Theme Picker Popup */}
      <ThemePickerPopup
        activeTheme={activeTheme}
        open={themePickerOpen}
        onOpenChange={setThemePickerOpen}
        onSelectTheme={(t) => {
          setThemeId(t.id);
          showToast(`Theme: ${t.name}`);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 border border-[#ff2b3a] bg-[#0c0c12]/95 px-4 py-2.5 text-xs font-display uppercase tracking-wider text-white shadow-[0_0_24px_rgba(224,17,31,0.45)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
