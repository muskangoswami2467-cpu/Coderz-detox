import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Wrench,
  Sparkles,
  BookOpen,
  Smartphone,
  Zap,
  ArrowRightLeft,
  X,
  Check,
  Copy,
  Loader2,
  User,
  Trash2,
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
  onOpenCreator: () => void;
  onClose: () => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function stripCodeForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' Code is ready in the chat for you to apply. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[#*_>~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function renderMessageBody(text: string) {
  const parts = text.split(/(```[a-zA-Z0-9_+-]*\n[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    const fence = part.match(/^```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```$/);
    if (fence) {
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto border border-white/15 bg-[#060608] p-2.5 text-xs font-mono-code text-[#e8eaef]"
        >
          <code>{fence[2].trimEnd()}</code>
        </pre>
      );
    }
    if (!part.trim()) return null;
    return (
      <p key={idx} className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#dce0ea]">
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
  text: 'X-Mentor online! Tap the mic to talk in English or Hindi/Hinglish, or ask me to generate, debug, explain, and optimize code across any language.',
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
  onOpenCreator,
  onClose,
}: AiAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MSG]);
  const [prompt, setPrompt] = useState('');
  const [targetLang, setTargetLang] = useState<LanguageId>(language === 'python' ? 'java' : 'python');
  const [loading, setLoading] = useState(false);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Voice chat state
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');
  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, interimText]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setSpeakingId(null);
  }, [ttsSupported]);

  const speakText = useCallback(
    (rawText: string, messageId: string) => {
      if (!ttsSupported) return;
      const clean = stripCodeForSpeech(rawText);
      if (!clean) return;
      stopSpeaking();
      try {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = voiceLang;
        utter.rate = 1.02;
        utter.pitch = 0.96;
        utter.onend = () => setSpeakingId((cur) => (cur === messageId ? null : cur));
        utter.onerror = () => setSpeakingId((cur) => (cur === messageId ? null : cur));
        setSpeakingId(messageId);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeakingId(null);
      }
    },
    [stopSpeaking, ttsSupported, voiceLang]
  );

  // Clean up mic & speech synthesis on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if (ttsSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [ttsSupported]);

  const callAi = useCallback(
    async (
      action: 'chat' | 'fix' | 'explain' | 'optimize' | 'convert' | 'generate' | 'make_responsive',
      customPrompt?: string
    ) => {
      if (loading) return;
      stopSpeaking();
      setVoiceError('');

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
          const msgId = `a-${Date.now()}`;
          setMessages((prev) => [
            ...prev,
            {
              id: msgId,
              role: 'assistant',
              text,
              code: data.code ?? null,
              codeLang: detectFenceLang(text) || data.targetLanguage || language,
              targetLanguage: data.targetLanguage,
            },
          ]);
          if (autoSpeak) {
            speakText(text, msgId);
          }
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: 'Could not reach the server. Please verify the app is running and retry.',
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [autoSpeak, code, language, loading, messages, prompt, speakText, stopSpeaking, targetLang]
  );

  const toggleVoiceInput = () => {
    setVoiceError('');
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    stopSpeaking();
    finalTranscriptRef.current = '';
    setInterimText('');

    const rec = new Ctor();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = '';
      let finalChunk = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += transcript + ' ';
        } else {
          interim += transcript;
        }
      }
      if (finalChunk.trim()) {
        finalTranscriptRef.current = finalChunk.trim();
      }
      setInterimText((finalChunk + interim).trim());
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceError('Microphone permission denied. Allow mic access in browser settings.');
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setVoiceError('Voice capture interrupted. Please try speaking again.');
      }
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
      const captured = finalTranscriptRef.current.trim();
      finalTranscriptRef.current = '';
      setInterimText('');
      if (captured) {
        void callAi('chat', captured);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceError('Could not start microphone.');
      setIsListening(false);
    }
  };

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
    <aside
      className="flex flex-col border-t lg:border-t-0 lg:border-l border-white/15 bg-[#09090d] w-full lg:w-[390px] shrink-0 h-full max-h-[680px] lg:max-h-none"
      aria-label="X-Mentor Voice AI Assistant"
    >
      {/* X-Mentor Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/15 bg-[#0e0e15]">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Original geometric X-Mentor emblem */}
          <div
            className="relative w-8 h-8 border border-[#ff2b3a] bg-[#18070a] flex items-center justify-center shrink-0"
            style={{ boxShadow: `0 0 14px ${theme.glow}55` }}
          >
            <span className="font-display text-sm font-black text-white leading-none">X</span>
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-xs font-extrabold tracking-widest uppercase text-white truncate">
              X-Mentor AI
            </h3>
            <div className="text-[10px] text-[#9ea2ae] truncate">
              Voice &amp; Code Helper
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = !autoSpeak;
              setAutoSpeak(next);
              if (!next) stopSpeaking();
            }}
            title={autoSpeak ? 'Auto-speak replies: ON' : 'Auto-speak replies: OFF'}
            aria-label="Toggle auto-speak"
            className={`p-1.5 border transition-colors ${
              autoSpeak
                ? 'border-[#ff2b3a] bg-[#e0111f]/20 text-white'
                : 'border-white/15 text-[#8f93a0] hover:text-white'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setMessages([WELCOME_MSG]);
            }}
            title="Clear chat"
            aria-label="Clear chat history"
            className="p-1.5 border border-white/15 text-[#9ea2ae] hover:text-white transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenCreator}
            title="About Coder Gaurav Goswami"
            aria-label="About Creator"
            className="p-1.5 border border-white/15 text-[#9ea2ae] hover:text-[#ff3b4a] transition-colors"
          >
            <User className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Close AI assistant"
            className="p-1.5 text-[#9b9ea8] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Action Chips */}
      <div className="p-2.5 border-b border-white/10 bg-[#08080c] space-y-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => callAi('generate', prompt.trim() || `Create a stylish neon demo in ${language}`)}
            className="flex items-center gap-1 border border-white/15 bg-[#121218] px-2.5 py-1 text-[11px] font-semibold text-[#e6e8ee] hover:border-[#ff1f2d] hover:text-white disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3 text-[#ff3b47]" />
            Generate
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => callAi('fix')}
            className="flex items-center gap-1 border border-white/15 bg-[#121218] px-2.5 py-1 text-[11px] font-semibold text-[#e6e8ee] hover:border-[#ff8a3d] hover:text-white disabled:opacity-50 whitespace-nowrap"
          >
            <Wrench className="w-3 h-3 text-[#ff8a3d]" />
            Fix Error
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => callAi('explain')}
            className="flex items-center gap-1 border border-white/15 bg-[#121218] px-2.5 py-1 text-[11px] font-semibold text-[#e6e8ee] hover:border-[#00f0ff] hover:text-white disabled:opacity-50 whitespace-nowrap"
          >
            <BookOpen className="w-3 h-3 text-[#00f0ff]" />
            Explain
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => callAi('make_responsive')}
            className="flex items-center gap-1 border border-white/15 bg-[#121218] px-2.5 py-1 text-[11px] font-semibold text-[#e6e8ee] hover:border-[#c084fc] hover:text-white disabled:opacity-50 whitespace-nowrap"
          >
            <Smartphone className="w-3 h-3 text-[#c084fc]" />
            Responsive
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => callAi('optimize')}
            className="flex items-center gap-1 border border-white/15 bg-[#121218] px-2.5 py-1 text-[11px] font-semibold text-[#e6e8ee] hover:border-[#4dffb8] hover:text-white disabled:opacity-50 whitespace-nowrap"
          >
            <Zap className="w-3 h-3 text-[#4dffb8]" />
            Optimize
          </button>
        </div>

        {/* Convert Row + Voice Language Toggle */}
        <div className="flex items-center gap-1.5">
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value as LanguageId)}
            aria-label="Target language for conversion"
            className="flex-1 min-w-0 border border-white/15 bg-[#121218] px-2 py-1 text-[11px] text-white focus:outline-none focus:border-[#ff1f2d]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id} className="bg-[#0b0b0f] text-white">
                Convert to {l.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={loading}
            onClick={() => callAi('convert')}
            className="flex items-center gap-1 border border-[#ff1f2d]/60 bg-[#1a0a0d] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#e0111f] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <ArrowRightLeft className="w-3 h-3" />
            Convert
          </button>
          <button
            type="button"
            onClick={() => setVoiceLang((v) => (v === 'en-IN' ? 'hi-IN' : 'en-IN'))}
            title="Switch voice language between English (India) and Hindi"
            className="border border-white/20 bg-[#121218] px-2 py-1 text-[11px] font-display font-bold text-[#ff5a67] hover:text-white whitespace-nowrap shrink-0"
          >
            {voiceLang === 'en-IN' ? 'EN' : 'HI'}
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 border ${
              msg.role === 'user'
                ? 'border-[#ff1f2d]/45 bg-[#180a0d] ml-6'
                : msg.role === 'error'
                ? 'border-red-500/60 bg-red-950/40'
                : 'border-white/12 bg-[#101017] mr-2'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#9ea2ae]">
                {msg.role === 'user' ? 'You' : msg.role === 'error' ? 'Error' : 'X-Mentor'}
              </span>
              {msg.role === 'assistant' && ttsSupported && (
                <button
                  type="button"
                  onClick={() =>
                    speakingId === msg.id ? stopSpeaking() : speakText(msg.text, msg.id)
                  }
                  className="inline-flex items-center gap-1 text-[10px] text-[#b8bbc7] hover:text-[#ff3b4a]"
                >
                  {speakingId === msg.id ? (
                    <>
                      <VolumeX className="w-3 h-3 text-[#ff3b4a]" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      Listen
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="space-y-1">{renderMessageBody(msg.text)}</div>

            {msg.role === 'assistant' && (msg.code || msg.id !== 'welcome') && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {msg.code && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleApply(msg, true)}
                      className="btn-ref-crimson px-2.5 py-1 text-[10px]"
                    >
                      {appliedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3" />
                          Applied
                        </>
                      ) : (
                        'Apply & Run'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApply(msg, false)}
                      className="btn-ref-bar px-2.5 py-1 text-[10px]"
                    >
                      Apply
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopyCode(msg)}
                  className="inline-flex items-center gap-1 border border-white/15 bg-[#09090d] px-2 py-1 text-[10px] text-[#c5c8d2] hover:text-white"
                >
                  {copiedId === msg.id ? <Check className="w-3 h-3 text-[#4dffb8]" /> : <Copy className="w-3 h-3" />}
                  {copiedId === msg.id ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Quick starter prompts on initial open */}
        {messages.length === 1 && !loading && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {STARTER_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void callAi('chat', chip)}
                className="border border-white/15 bg-[#0d0d13] px-2.5 py-1.5 text-[11px] text-[#c9ccd6] hover:border-[#ff2b3a] hover:text-white transition-colors text-left"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Live Voice Transcript */}
        {isListening && (
          <div className="border border-[#ff2b3a] bg-[#1d080c] p-3 text-xs text-white">
            <div className="text-[10px] font-display uppercase tracking-widest text-[#ff5a67] mb-1">
              Listening ({voiceLang === 'en-IN' ? 'English' : 'Hindi'})...
            </div>
            <div>{interimText || 'Speak your question now...'}</div>
          </div>
        )}

        {loading && (
          <div className="flex items-center gap-2 p-3 border border-white/12 bg-[#101016] text-xs text-[#c5c8d2]">
            <Loader2 className="w-4 h-4 animate-spin text-[#ff2b3a]" />
            X-Mentor is thinking...
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Voice Error Notice */}
      {voiceError && (
        <div className="px-3 py-1.5 border-t border-red-500/40 bg-red-950/50 text-[11px] text-[#ff9aa2]">
          {voiceError}
        </div>
      )}

      {/* Voice + Text Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!prompt.trim()) return;
          void callAi('chat', prompt.trim());
        }}
        className="p-2.5 border-t border-white/15 bg-[#0c0c12] flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          disabled={loading}
          aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
          title={
            speechSupported
              ? isListening
                ? 'Stop listening'
                : `Voice chat (${voiceLang === 'en-IN' ? 'English' : 'Hindi'})`
              : 'Voice input unavailable in this browser'
          }
          className={`p-2 border transition-colors shrink-0 disabled:opacity-45 ${
            isListening
              ? 'bg-[#e0111f] border-[#ff5a67] text-white shadow-[0_0_16px_rgba(255,31,45,0.75)]'
              : 'bg-[#121218] border-white/25 text-[#e6e8ee] hover:border-[#ff1f2d]'
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Type or tap mic to speak..."
          className="flex-1 min-w-0 border border-white/15 bg-[#07070a] px-3 py-2 text-xs text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
        />

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          aria-label="Send message"
          className="btn-ref-crimson px-3 py-2 text-xs disabled:opacity-45 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </aside>
  );
}
