import { GoogleGenAI } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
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

const ALLOWED_ACTIONS = new Set([
  'chat', 'fix', 'explain', 'optimize', 'comment', 'convert', 'generate', 'make_responsive',
]);

const MAX_CODE_CHARS = 30000;
const MAX_PROMPT_CHARS = 2500;

function extractFirstCodeBlock(markdown: string): string | null {
  const match = markdown.match(/```[a-zA-Z0-9_+-]*\n([\s\S]*?)```/);
  return match ? match[1].trimEnd() : null;
}

function mapError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403')) {
    return { status: 403, message: 'GEMINI_API_KEY is missing or invalid in Vercel Environment Variables.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'AI rate limit reached. Please wait a moment and try again.' };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return { status: 404, message: 'Configured AI model could not be reached.' };
  }
  return { status: 500, message: 'AI request failed. Please try again in a moment.' };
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
      error: 'AI assistant is not configured yet. Add GEMINI_API_KEY in Vercel Settings > Environment Variables.',
    });
    return;
  }

  const rawBody = typeof req.body === 'string' ? (() => {
    try { return JSON.parse(req.body); } catch { return {}; }
  })() : req.body;
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;

  const action = typeof body.action === 'string' && ALLOWED_ACTIONS.has(body.action) ? body.action : 'chat';
  const language = typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language) ? body.language : 'python';
  const targetLanguage =
    typeof body.targetLanguage === 'string' && ALLOWED_LANGUAGES.has(body.targetLanguage)
      ? body.targetLanguage
      : 'javascript';
  const code = typeof body.code === 'string' ? body.code.slice(0, MAX_CODE_CHARS) : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, MAX_PROMPT_CHARS) : '';
  const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];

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
      taskInstruction = `Explain clearly and concisely how this ${language} code works step-by-step, including time/space complexity if relevant.`;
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
  ].filter(Boolean).join('\n\n');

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
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are X-Mentor, the AI coding partner inside X Man Online Code Editor & Compiler. Reply naturally in the same language the user uses (English, Hindi, or Hinglish). Keep explanations clear and concise. Whenever you provide updated, converted, fixed, or generated code, ALWAYS put the FULL runnable code inside ONE properly tagged fenced markdown code block (e.g. ```python ... ```, ```html ... ```, ```css ... ```, ```javascript ... ```, or ```java ... ```).',
      input: inputPayload,
      store: false,
    });

    const text = (interaction.output_text ?? '').trim();
    const extractedCode = extractFirstCodeBlock(text);

    res.status(200).json({
      text: text || 'No response generated. Please try refining your prompt.',
      code: extractedCode,
      targetLanguage: action === 'convert' ? targetLanguage : language,
    });
  } catch (err) {
    const mapped = mapError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
}
