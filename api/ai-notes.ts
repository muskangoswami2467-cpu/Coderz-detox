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

const MAX_TEXT_CHARS = 30000;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function mapError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403')) {
    return { status: 403, message: 'GEMINI_API_KEY is missing or invalid in Vercel Environment Variables.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'AI rate limit reached. Please wait a moment and try again.' };
  }
  return { status: 500, message: 'AI Notes generation failed. Please try again in a moment.' };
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
      error: 'AI Notes Generator is not configured yet. Add GEMINI_API_KEY in Vercel Settings > Environment Variables.',
    });
    return;
  }

  const rawBody = typeof req.body === 'string' ? (() => {
    try { return JSON.parse(req.body); } catch { return {}; }
  })() : req.body;
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;

  const rawText = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT_CHARS) : '';
  const selectedSubject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 60) : '';
  const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 120) : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
  const imageMime = typeof body.imageMime === 'string' ? body.imageMime : '';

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
  ].filter(Boolean).join('\n\n');

  const inputPayload = imageBase64
    ? [
        { type: 'image' as const, mime_type: imageMime, data: imageBase64 },
        { type: 'text' as const, text: promptText },
      ]
    : promptText;

  try {
    const ai = new GoogleGenAI({ apiKey });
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
            formulas: { type: 'array', items: { type: 'string' } },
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
    res.status(200).json(parsed);
  } catch (err) {
    const mapped = mapError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
}
