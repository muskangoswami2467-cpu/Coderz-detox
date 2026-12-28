import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_LANGUAGES = new Set([
  'html',
  'css',
  'javascript',
  'typescript',
  'python',
  'java',
  'cpp',
  'c',
  'go',
  'rust',
  'php',
  'ruby',
  'sql',
  'bash',
]);

const ALLOWED_ACTIONS = new Set([
  'chat',
  'fix',
  'explain',
  'optimize',
  'comment',
  'convert',
  'generate',
  'make_responsive',
]);

const MAX_CODE_CHARS = 30000;
const MAX_PROMPT_CHARS = 2500;
const MAX_STDIN_CHARS = 5000;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 40;

function checkRateLimit(req: Request): boolean {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const current = rateBuckets.get(ip);
  if (!current || now > current.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  current.count += 1;
  return true;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Dedicated v1beta client for Gemini 3.8 TTS (SDK 3.0+ defaults to v1 where TTS is unavailable)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VOICE_SCRIPTS: Record<'welcome' | 'owner', Record<'en' | 'hi', { lang: string; text: string; style: string }>> = {
  welcome: {
    en: {
      lang: 'en-IN',
      text: "Welcome to Coder Gaurav Goswami's Neon Code Studio. Systems online. Ready to code, compile, and build with AI.",
      style: 'Deep, heroic, commanding cinematic mentor voice, crisp dramatic pacing, inspiring and powerful',
    },
    hi: {
      lang: 'hi-IN',
      text: 'कोडर गौरव गोस्वामी के नियॉन कोड स्टूडियो में आपका स्वागत है। सभी सिस्टम ऑनलाइन हैं। चलिए कोड लिखते हैं और एआई के साथ शानदार चीज़ें बनाते हैं।',
      style: 'Deep, resonant, fluent heroic Hindi male voice with crisp natural pronunciation, confident cinematic mentor tone',
    },
  },
  owner: {
    en: {
      lang: 'en-IN',
      text: 'Meet Coder Gaurav Goswami — Student Developer, AI Playground Architect, and Web Builder crafting fast neon coding studios and smart study workflows.',
      style: 'Deep, confident, heroic cinematic narrator introducing a talented young creator',
    },
    hi: {
      lang: 'hi-IN',
      text: 'मिलिए कोडर गौरव गोस्वामी से — स्टूडेंट डेवलपर, एआई प्लेग्राउंड आर्किटेक्ट, और वेब बिल्डर, जो तेज़ नियॉन कोडिंग टूल्स और स्मार्ट स्टडी वर्कफ़्लो बनाते हैं।',
      style: 'Deep, fluent, heroic Hindi male voice with natural warm pronunciation introducing the website creator',
    },
  },
};

const voiceAudioCache = new Map<string, string>();

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key is missing or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'Configured AI model could not be reached.',
    };
  }
  return {
    status: 500,
    message: 'AI request failed. Please try again in a moment.',
  };
}

function extractFirstCodeBlock(markdown: string): string | null {
  const match = markdown.match(/```[a-zA-Z0-9_+-]*\n([\s\S]*?)```/);
  return match ? match[1].trimEnd() : null;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

app.post('/api/ai', async (req: Request, res: Response) => {
  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many requests. Please slow down briefly.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI assistant is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const action = typeof body?.action === 'string' && ALLOWED_ACTIONS.has(body.action) ? body.action : 'chat';
  const language = typeof body?.language === 'string' && ALLOWED_LANGUAGES.has(body.language) ? body.language : 'python';
  const targetLanguage =
    typeof body?.targetLanguage === 'string' && ALLOWED_LANGUAGES.has(body.targetLanguage)
      ? body.targetLanguage
      : 'javascript';
  const code = typeof body?.code === 'string' ? body.code.slice(0, MAX_CODE_CHARS) : '';
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, MAX_PROMPT_CHARS) : '';
  const rawHistory = Array.isArray(body?.history) ? body.history.slice(-10) : [];

  if (!code && !prompt) {
    res.status(400).json({ error: 'Please provide code or a prompt for the AI assistant.' });
    return;
  }

  let taskInstruction = '';
  switch (action) {
    case 'fix':
      taskInstruction = `Find and fix all syntax errors, runtime bugs, and edge cases in this ${language} code. Briefly explain each fix and provide the complete corrected code inside a single fenced markdown code block.`;
      break;
    case 'explain':
      taskInstruction = `Explain clearly and concisely how this ${language} code works step-by-step, including time/space complexity if relevant. Keep it friendly and practical for learners.`;
      break;
    case 'optimize':
      taskInstruction = `Optimize this ${language} code for clarity, performance, and best practices. Return the optimized full code inside a single fenced markdown code block with a brief bullet summary of improvements.`;
      break;
    case 'comment':
      taskInstruction = `Add crisp, helpful inline comments and docstrings to this ${language} code without changing its behavior. Return the full annotated code inside a single fenced markdown code block.`;
      break;
    case 'convert':
      taskInstruction = `Convert this ${language} code accurately into idiomatic ${targetLanguage}. Return the complete runnable ${targetLanguage} program inside a single fenced markdown code block, plus a short note on any key differences.`;
      break;
    case 'generate':
      taskInstruction = `Write clean, complete, runnable ${language} code with colorful neon visual output or rich terminal styling where appropriate for the request: "${prompt}". Return the complete code inside a single fenced markdown code block and a brief explanation.`;
      break;
    case 'make_responsive':
      taskInstruction = `Refactor this ${language} code to be fully responsive across mobile, tablet, and desktop screens with zero horizontal overflow, clean spacing, and accessible sizing. Return the complete updated code inside a single fenced markdown code block.`;
      break;
    default:
      taskInstruction = prompt || `Help with this ${language} code.`;
      break;
  }

  const currentUserMessage = [
    `Active Editor Language: ${language}`,
    action === 'convert' ? `Target Language: ${targetLanguage}` : '',
    code ? `Current Editor Code:\n\`\`\`${language}\n${code}\n\`\`\`` : '',
    `User Request: ${taskInstruction}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const priorSteps = rawHistory
    .filter(
      (item): item is { role: string; text: string } =>
        Boolean(item) &&
        typeof (item as Record<string, unknown>).role === 'string' &&
        typeof (item as Record<string, unknown>).text === 'string' &&
        (item as { text: string }).text.trim().length > 0
    )
    .map((item) => {
      const clipped = item.text.trim().slice(0, 2000);
      return item.role === 'assistant'
        ? { type: 'model_output' as const, content: [{ type: 'text' as const, text: clipped }] }
        : { type: 'user_input' as const, content: [{ type: 'text' as const, text: clipped }] };
    });

  const inputPayload =
    priorSteps.length > 0
      ? [
          ...priorSteps,
          { type: 'user_input' as const, content: [{ type: 'text' as const, text: currentUserMessage }] },
        ]
      : currentUserMessage;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are X-Mentor, the elite AI coding partner inside Coder Gaurav Goswami\'s Neon Code Playground. Your personality is sharp, confident, encouraging, and heroic—like a brilliant tactical X-squad tech mentor who makes hard coding, debugging, Class 11 Physics, and Chemistry feel effortless. Reply naturally in the same language the user uses (English, Hindi, or Hinglish). Keep spoken-friendly explanations crisp and punchy (2-5 lines before or after code so text-to-speech sounds great). Whenever you provide updated, converted, fixed, or generated code, ALWAYS put the FULL runnable code inside ONE properly tagged fenced markdown code block (e.g. ```python ... ```, ```html ... ```, ```css ... ```, ```javascript ... ```, or ```java ... ```) so the user can apply and run it with one click.',
      input: inputPayload,
      store: false,
    });

    const text = (interaction.output_text ?? '').trim();
    const extractedCode = extractFirstCodeBlock(text);

    res.json({
      text: text || 'No response generated. Please try refining your prompt.',
      code: extractedCode,
      targetLanguage: action === 'convert' ? targetLanguage : language,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/run', async (req: Request, res: Response) => {
  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many runs. Please wait a moment.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI runtime is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const language = typeof body?.language === 'string' && ALLOWED_LANGUAGES.has(body.language) ? body.language : '';
  const code = typeof body?.code === 'string' ? body.code.slice(0, MAX_CODE_CHARS) : '';
  const stdin = typeof body?.stdin === 'string' ? body.stdin.slice(0, MAX_STDIN_CHARS) : '';

  if (!language || !code.trim()) {
    res.status(400).json({ error: 'Language and non-empty source code are required.' });
    return;
  }

  const startedAt = Date.now();

  try {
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
            stdout: {
              type: 'string',
              description: 'Exact standard output printed by the program.',
            },
            stderr: {
              type: 'string',
              description: 'Exact compiler warnings, syntax errors, or runtime stderr. Empty string if none.',
            },
            exitCode: {
              type: 'integer',
              description: '0 on successful execution, non-zero (usually 1) on error.',
            },
            statusLabel: {
              type: 'string',
              description: 'Short label like "Compiled & Executed" or "Syntax Error" or "Runtime Error".',
            },
          },
          required: ['stdout', 'stderr', 'exitCode', 'statusLabel'],
        },
      },
    });

    const rawJson = (interaction.output_text ?? '').trim();
    const parsed = JSON.parse(rawJson || '{}') as {
      stdout?: string;
      stderr?: string;
      exitCode?: number;
      statusLabel?: string;
    };

    res.json({
      stdout: typeof parsed.stdout === 'string' ? parsed.stdout : '',
      stderr: typeof parsed.stderr === 'string' ? parsed.stderr : '',
      exitCode: typeof parsed.exitCode === 'number' ? parsed.exitCode : 0,
      statusLabel: typeof parsed.statusLabel === 'string' ? parsed.statusLabel : 'Executed',
      durationMs: Date.now() - startedAt,
      runtimeMode: 'ai',
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

app.post('/api/ai-notes', async (req: Request, res: Response) => {
  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many requests. Please slow down briefly.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI Notes Generator is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const rawText = typeof body?.text === 'string' ? body.text.trim().slice(0, MAX_CODE_CHARS) : '';
  const selectedSubject = typeof body?.subject === 'string' ? body.subject.trim().slice(0, 60) : '';
  const fileName = typeof body?.fileName === 'string' ? body.fileName.trim().slice(0, 120) : '';
  const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
  const imageMime = typeof body?.imageMime === 'string' ? body.imageMime : '';

  if (!rawText && !imageBase64) {
    res.status(400).json({ error: 'Please upload a file, image, or paste text to generate study notes.' });
    return;
  }

  if (imageBase64 && (!ALLOWED_IMAGE_MIMES.has(imageMime) || imageBase64.length > 5_200_000)) {
    res.status(400).json({ error: 'Please upload a JPG, PNG, or WebP image under 4MB.' });
    return;
  }

  const promptText = [
    'Analyze the provided study material or code file and create crisp, exam-ready structured notes.',
    selectedSubject && selectedSubject !== 'Auto-Detect'
      ? `Target Subject: ${selectedSubject}`
      : 'Auto-detect the best subject/course (e.g., Python, Java, HTML, CSS, Class 11 Physics, Class 11 Chemistry, or another clear name).',
    fileName ? `Source File: ${fileName}` : '',
    rawText ? `Study Material:\n${rawText}` : 'Read the attached image carefully and extract all key concepts, equations, or code.',
    'Generate: a concise title, subject name, clean summary, key formulas/syntax list, detailed structured notes text, an optional short runnable code example (empty string if non-coding subject like Physics/Chemistry), codeLanguage (html/css/javascript/python/java or empty), and EXACTLY 5 multiple-choice quiz questions with 4 options each and the 0-based answerIndex.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const inputPayload = imageBase64
    ? [
        { type: 'image' as const, mime_type: imageMime, data: imageBase64 },
        { type: 'text' as const, text: promptText },
      ]
    : promptText;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are an expert study notes creator for students learning coding, Class 11 Physics, and Class 11 Chemistry. Return accurate, clear, well-organized JSON notes and 5 quiz questions.',
      input: inputPayload,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            subject: { type: 'string' },
            summary: { type: 'string' },
            formulas: {
              type: 'array',
              items: { type: 'string' },
            },
            content: { type: 'string' },
            codeExample: { type: 'string' },
            codeLanguage: { type: 'string' },
            quiz: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answerIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'answerIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'subject', 'summary', 'formulas', 'content', 'codeExample', 'codeLanguage', 'quiz'],
        },
      },
    });

    const parsed = JSON.parse((interaction.output_text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/welcome-voice', async (req: Request, res: Response) => {
  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many audio requests. Please wait a moment.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({ error: 'Voice service requires GEMINI_API_KEY in Settings > Secrets.' });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const lang: 'en' | 'hi' = body?.lang === 'hi' ? 'hi' : 'en';
  const context: 'welcome' | 'owner' = body?.context === 'owner' ? 'owner' : 'welcome';
  const cacheKey = `${context}:${lang}`;

  const cached = voiceAudioCache.get(cacheKey);
  if (cached) {
    res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
    return;
  }

  const script = VOICE_SCRIPTS[context][lang];

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: script.text,
          annotations: [
            {
              type: 'speech_metadata',
              style: script.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: script.lang,
            voice: 'Fenrir',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Voice generation returned empty audio.' });
      return;
    }

    voiceAudioCache.set(cacheKey, audio.data);
    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      cached: false,
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const publicAssets = path.resolve(__dirname, 'public');
    if (fs.existsSync(publicAssets)) {
      app.use(express.static(publicAssets));
    }
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Coder Gaurav Goswami Studio listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
