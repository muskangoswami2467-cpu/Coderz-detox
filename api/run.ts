import { GoogleGenAI } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const ALLOWED_LANGUAGES = new Set([
  'html', 'css', 'javascript', 'typescript', 'python', 'java',
  'cpp', 'c', 'go', 'rust', 'php', 'ruby', 'sql', 'bash',
]);

const MAX_CODE_CHARS = 30000;
const MAX_STDIN_CHARS = 5000;

function mapError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403')) {
    return { status: 403, message: 'GEMINI_API_KEY is missing or invalid in Vercel Environment Variables.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'AI rate limit reached. Please wait a moment and try again.' };
  }
  return { status: 500, message: 'AI runtime failed. Please try again in a moment.' };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'AI runtime is not configured yet. Add GEMINI_API_KEY in Vercel Settings > Environment Variables.',
    });
    return;
  }

  const rawBody = typeof req.body === 'string' ? (() => {
    try { return JSON.parse(req.body); } catch { return {}; }
  })() : req.body;
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;

  const language = typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language) ? body.language : '';
  const code = typeof body.code === 'string' ? body.code.slice(0, MAX_CODE_CHARS) : '';
  const stdin = typeof body.stdin === 'string' ? body.stdin.slice(0, MAX_STDIN_CHARS) : '';

  if (!language || !code.trim()) {
    res.status(400).json({ error: 'Language and non-empty source code are required.' });
    return;
  }

  const startedAt = Date.now();

  try {
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a strict, deterministic compiler and runtime engine simulator. Carefully trace the provided source code line-by-line for syntax errors, type errors, compile errors, and runtime behavior using the given stdin. Produce the EXACT realistic stdout, stderr (including realistic compiler/interpreter error line numbers if invalid), and integer exitCode (0 for success, non-zero for error). Never wrap output in markdown fences inside JSON string fields. Preserve exact newlines and spaces in stdout and ANSI-free clean text.',
      input: [
        `Language: ${language}`,
        `Stdin Input:\n${stdin || '(empty)'}`,
        `Source Code:\n\`\`\`${language}\n${code}\n\`\`\``,
      ].join('\n\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            stdout: { type: 'string', description: 'Exact standard output printed by the program.' },
            stderr: { type: 'string', description: 'Exact compiler warnings, syntax errors, or runtime stderr.' },
            exitCode: { type: 'integer', description: '0 on success, non-zero on error.' },
            statusLabel: { type: 'string', description: 'Short label like Compiled & Executed or Syntax Error.' },
          },
          required: ['stdout', 'stderr', 'exitCode', 'statusLabel'],
        },
      },
    });

    const parsed = JSON.parse((interaction.output_text ?? '{}').trim()) as {
      stdout?: string;
      stderr?: string;
      exitCode?: number;
      statusLabel?: string;
    };

    res.status(200).json({
      stdout: typeof parsed.stdout === 'string' ? parsed.stdout : '',
      stderr: typeof parsed.stderr === 'string' ? parsed.stderr : '',
      exitCode: typeof parsed.exitCode === 'number' ? parsed.exitCode : 0,
      statusLabel: typeof parsed.statusLabel === 'string' ? parsed.statusLabel : 'Executed',
      durationMs: Date.now() - startedAt,
      runtimeMode: 'ai',
    });
  } catch (err) {
    const mapped = mapError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
}
