export interface PyodideResult {
  stdout: string;
  stderr: string;
  durationMs: number;
  ok: boolean;
}

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (line: string) => void }) => void;
  setStderr: (opts: { batched: (line: string) => void }) => void;
  globals: {
    set: (name: string, value: unknown) => void;
  };
}

declare global {
  interface Window {
    loadPyodide?: (opts?: { indexURL?: string }) => Promise<PyodideInstance>;
  }
}

const PYODIDE_SCRIPT_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

let pyodidePromise: Promise<PyodideInstance> | null = null;
let loadedInstance: PyodideInstance | null = null;

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
    if (existing && window.loadPyodide) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Pyodide runtime from CDN.'));
    document.head.appendChild(script);
  });
}

export async function ensurePyodide(onStatus?: (msg: string) => void): Promise<PyodideInstance> {
  if (loadedInstance) return loadedInstance;
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      onStatus?.('Downloading Pyodide Python runtime (v0.26.4)...');
      await loadScriptOnce(PYODIDE_SCRIPT_URL);
      if (!window.loadPyodide) {
        throw new Error('Pyodide loader was unavailable after script load.');
      }
      onStatus?.('Initializing WebAssembly Python engine...');
      const instance = await window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
      loadedInstance = instance;
      return instance;
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export async function runPythonWithPyodide(
  code: string,
  onInputRequest: (promptText: string) => Promise<string>,
  onStatus?: (msg: string) => void
): Promise<PyodideResult> {
  const pyodide = await ensurePyodide(onStatus);
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];

  pyodide.setStdout({ batched: (line) => stdoutLines.push(line) });
  pyodide.setStderr({ batched: (line) => stderrLines.push(line) });

  // Override Python input() with a safe async JS bridge using our custom dialog
  pyodide.globals.set('__studio_prompt_js', async (promptText: unknown) => {
    const label = typeof promptText === 'string' ? promptText : '';
    return await onInputRequest(label);
  });

  const wrappedCode = code.includes('input(')
    ? `
import builtins, js
async def __studio_run_user():
    async def __async_input(prompt=""):
        return await __studio_prompt_js(str(prompt))
    # Support synchronous-feeling await replacement for top-level input()
    ${code
      .split('\n')
      .map((line) => '    ' + line.replace(/\binput\s*\(/g, '(await __async_input('))
      .join('\n')
      .replace(/\(await __async_input\(([^)\n]*)\)/g, '(await __async_input($1))')}
await __studio_run_user()
`
    : code;

  const startedAt = performance.now();
  try {
    await pyodide.runPythonAsync(wrappedCode);
    return {
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      durationMs: Math.round(performance.now() - startedAt),
      ok: stderrLines.length === 0,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    stderrLines.push(message);
    return {
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      durationMs: Math.round(performance.now() - startedAt),
      ok: false,
    };
  }
}
