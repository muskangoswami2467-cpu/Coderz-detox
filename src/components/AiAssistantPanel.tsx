import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Wrench,
  Sparkles,
  BookOpen,
  Smartphone,
  Zap,
  ArrowRightLeft,
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Trash2,
  Image as ImageIcon,
  Music,
} from 'lucide-react';
import { LANGUAGES, type LanguageId } from '../data/languages';
import type { CompilerTheme } from '../data/themes';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  code?: string | null;
  codeLang?: string | null;
  targetLanguage?: LanguageId;
}

interface AiAssistantPanelProps {
  code: string;
  language: LanguageId;
  theme: CompilerTheme;
  onApplyCode: (newCode: string, detectedLang?: string, runNow?: boolean) => void;
  onBackToPlayground: () => void;
  onOpenArt: () => void;
  onOpenMusic: () => void;
}

function renderMessageBody(text: string) {
  const parts = text.split(/(```[a-zA-Z0-9_+-]*\n[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    const fence = part.match(/^```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```$/);
    if (fence) {
      return (
        <pre
          key={idx}
          className="my-3 overflow-x-auto border border-white/15 bg-[#050508] p-4 text-xs sm:text-sm font-mono-code text-[#e8eaef]"
        >
          <code>{fence[2].trimEnd()}</code>
        </pre>
      );
    }
    if (!part.trim()) return null;
    return (
      <p key={idx} className="whitespace-pre-wrap text-sm leading-relaxed text-[#e1e4ee]">
        {part.trim()}
      </p>
    );
  });
}

function detectFenceLang(markdown: string): string | null {
  const match = markdown.match(/```([a-zA-Z0-9_+-]+)\n/);
  return match ? match[1].toLowerCase() : null;
}

const WELCOME_MSG: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'X-Mentor online! English ya Hindi/Hinglish mein kuch bhi poocho — code generate, debug, explain, optimize ya convert karne ke liye ready hoon.',
};

const STARTER_PROMPTS = [
  'Python me neon star pattern banao',
  'CSS glowing button code do',
  'Explain this code simply',
  'Fix errors in my editor',
];

export function AiAssistantPanel({
  code,
  language,
  theme,
  onApplyCode,
  onBackToPlayground,
  onOpenArt,
  onOpenMusic,
}: AiAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [prompt, setPrompt] = useState('');
  const [targetLang, setTargetLang] = useState<LanguageId>(language === 'python' ? 'java' : 'python');
  const [loading, setLoading] = useState(false);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const callAi = useCallback(
    async (
      action: 'chat' | 'fix' | 'explain' | 'optimize' | 'convert' | 'generate' | 'make_responsive',
      customPrompt?: string
    ) => {
      if (loading) return;

      const effectivePrompt = (customPrompt ?? prompt).trim();
      const displayLabel =
        action === 'chat'
          ? effectivePrompt
          : action === 'generate'
          ? effectivePrompt || `Generate colorful neon ${language.toUpperCase()} code`
          : action === 'make_responsive'
          ? `Make current ${language.toUpperCase()} code responsive`
          : action === 'convert'
          ? `Convert ${language.toUpperCase()} code to ${targetLang.toUpperCase()}`
          : `${action.charAt(0).toUpperCase() + action.slice(1)} current ${language.toUpperCase()} code`;

      const historySnapshot = messages
        .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      if (displayLabel) {
        setMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: 'user', text: displayLabel },
        ]);
      }

      setLoading(true);
      setPrompt('');

      try {
        const response = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action,
            language,
            targetLanguage: targetLang,
            code,
            prompt: effectivePrompt,
            history: historySnapshot,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          setMessages((prev) => [
            ...prev,
            {
              id: `e-${Date.now()}`,
              role: 'error',
              text: data.error || 'AI request could not be completed.',
            },
          ]);
        } else {
          const text = data.text || 'Done.';
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text,
              code: data.code ?? null,
              codeLang: detectFenceLang(text) || data.targetLanguage || language,
              targetLanguage: data.targetLanguage,
            },
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: 'AI backend requires a hosted server (works directly inside AI Studio or Render).',
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [code, language, loading, messages, prompt, targetLang]
  );

  const handleApply = (msg: ChatMessage, runNow: boolean) => {
    if (!msg.code) return;
    onApplyCode(msg.code, msg.codeLang || msg.targetLanguage || language, runNow);
    setAppliedId(msg.id);
    window.setTimeout(() => setAppliedId((cur) => (cur === msg.id ? null : cur)), 1600);
  };

  const handleCopyCode = async (msg: ChatMessage) => {
    const content = msg.code || msg.text;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === msg.id ? null : cur)), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <section
      className="max-w-[1100px] mx-auto px-4 md:px-8 py-6 md:py-10 min-h-[calc(100vh-8rem)] flex flex-col gap-5"
      aria-label="X-Mentor AI Chat Page"
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5">
        <div className="flex items-center gap-3.5">
          <div
            className="w-11 h-11 border border-[#ff2b3a] bg-[#18070a] flex items-center justify-center shrink-0"
            style={{ boxShadow: `0 0 22px ${theme.glow}66` }}
          >
            <span className="font-display text-lg font-black text-white leading-none">X</span>
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-[0.12em] chrome-text">
              X-Mentor AI Chat
            </h1>
            <p className="text-xs sm:text-sm text-[#9ea2ae]">
              Full-width coding assistant for {language.toUpperCase()} — generate, debug, explain &amp; convert
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenArt}
            className="btn-ref-bar px-3 py-2 text-xs"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Art Studio
          </button>
          <button
            type="button"
            onClick={onOpenMusic}
            className="btn-ref-bar px-3 py-2 text-xs"
          >
            <Music className="w-3.5 h-3.5" />
            Beat Synth
          </button>
          <button
            type="button"
            onClick={() => setMessages([WELCOME_MSG])}
            title="Clear chat"
            className="btn-ref-bar px-3 py-2 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
          <button
            type="button"
            onClick={onBackToPlayground}
            className="btn-ref-crimson px-3.5 py-2 text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Editor
          </button>
        </div>
      </div>

      {/* Main Chat Card */}
      <div className="flex-1 flex flex-col border border-white/15 bg-[#09090f] overflow-hidden shadow-[0_0_38px_rgba(0,0,0,0.65)]">
        {/* Quick Actions Bar */}
        <div className="p-3.5 sm:p-4 border-b border-white/12 bg-[#0d0d14] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => callAi('generate', prompt.trim() || `Create a stylish neon demo in ${language}`)}
              className="flex items-center gap-1.5 border border-white/15 bg-[#12121a] px-3 py-1.5 text-xs font-semibold text-[#e6e8ee] hover:border-[#ff1f2d] hover:text-white disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#ff3b47]" />
              Generate
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => callAi('fix')}
              className="flex items-center gap-1.5 border border-white/15 bg-[#12121a] px-3 py-1.5 text-xs font-semibold text-[#e6e8ee] hover:border-[#ff8a3d] hover:text-white disabled:opacity-50"
            >
              <Wrench className="w-3.5 h-3.5 text-[#ff8a3d]" />
              Fix Error
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => callAi('explain')}
              className="flex items-center gap-1.5 border border-white/15 bg-[#12121a] px-3 py-1.5 text-xs font-semibold text-[#e6e8ee] hover:border-[#00f0ff] hover:text-white disabled:opacity-50"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#00f0ff]" />
              Explain
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => callAi('make_responsive')}
              className="flex items-center gap-1.5 border border-white/15 bg-[#12121a] px-3 py-1.5 text-xs font-semibold text-[#e6e8ee] hover:border-[#c084fc] hover:text-white disabled:opacity-50"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#c084fc]" />
              Responsive
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => callAi('optimize')}
              className="flex items-center gap-1.5 border border-white/15 bg-[#12121a] px-3 py-1.5 text-xs font-semibold text-[#e6e8ee] hover:border-[#4dffb8] hover:text-white disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 text-[#4dffb8]" />
              Optimize
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value as LanguageId)}
              aria-label="Target language for conversion"
              className="border border-white/20 bg-[#08080c] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#ff1f2d]"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id} className="bg-[#0b0b0f] text-white">
                  To {l.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={() => callAi('convert')}
              className="flex items-center gap-1.5 border border-[#ff1f2d]/60 bg-[#1a0a0d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e0111f] disabled:opacity-50 whitespace-nowrap"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Convert
            </button>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 min-h-[380px] max-h-[62vh]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-4 border max-w-4xl ${
                msg.role === 'user'
                  ? 'border-[#ff1f2d]/50 bg-[#180a0d] ml-auto'
                  : msg.role === 'error'
                  ? 'border-red-500/60 bg-red-950/40'
                  : 'border-white/15 bg-[#101018]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#9ea2ae]">
                  {msg.role === 'user' ? 'You' : msg.role === 'error' ? 'Error' : 'X-Mentor'}
                </span>
              </div>

              <div className="space-y-1.5">{renderMessageBody(msg.text)}</div>

              {msg.role === 'assistant' && (msg.code || msg.id !== 'welcome') && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {msg.code && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApply(msg, true)}
                        className="btn-ref-crimson px-3 py-1.5 text-xs"
                      >
                        {appliedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Applied
                          </>
                        ) : (
                          'Apply & Run'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApply(msg, false)}
                        className="btn-ref-bar px-3 py-1.5 text-xs"
                      >
                        Apply to Editor
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(msg)}
                    className="inline-flex items-center gap-1.5 border border-white/15 bg-[#09090d] px-3 py-1.5 text-xs text-[#c5c8d2] hover:text-white"
                  >
                    {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#4dffb8]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === msg.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          ))}

          {messages.length === 1 && !loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 max-w-3xl">
              {STARTER_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void callAi('chat', chip)}
                  className="border border-white/15 bg-[#0e0e16] px-4 py-3 text-sm text-[#d2d5df] hover:border-[#ff2b3a] hover:text-white transition-colors text-left"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2.5 p-4 border border-white/12 bg-[#101016] text-sm text-[#c5c8d2] max-w-md">
              <Loader2 className="w-4 h-4 animate-spin text-[#ff2b3a]" />
              X-Mentor is thinking...
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        {/* Bottom Prompt Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!prompt.trim()) return;
            void callAi('chat', prompt.trim());
          }}
          className="p-3.5 sm:p-4 border-t border-white/15 bg-[#0c0c13] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask X-Mentor anything in English or Hinglish..."
            className="flex-1 min-w-0 border border-white/20 bg-[#060609] px-4 py-3 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
          />

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            aria-label="Send message"
            className="btn-ref-crimson px-5 py-3 text-xs sm:text-sm disabled:opacity-45 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
}
