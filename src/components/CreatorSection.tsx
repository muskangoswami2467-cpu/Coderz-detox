import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Share2,
  ArrowLeft,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Loader2,
} from 'lucide-react';
import { ReferenceArt, type ReferencePanel } from './ReferenceArt';
import { playHeroVoice, stopHeroVoice, type HeroVoiceLang } from '../utils/heroVoice';

interface CreatorSectionProps {
  onBackToPlayground: () => void;
  onReplayIntro: () => void;
  onShareLink: () => void;
  onToast: (msg: string) => void;
}

const BIO_TEXT =
  'Coder Gaurav Goswami — Student Developer, AI Playground Architect & Web Builder crafting fast neon coding studios and smart study workflows.';

const STACK = ['HTML / CSS / JS', 'Python', 'Java', 'AI Workflows'];

interface SceneStep {
  panel: ReferencePanel;
  eyebrow: string;
  headline: string;
  subline: string;
  motionClass: string;
}

const XHERO_SCENES: SceneStep[] = [
  {
    panel: 'flyer',
    eyebrow: 'Supersonic Entry',
    headline: 'Incoming',
    subline: 'Neon Code & AI Studio',
    motionClass: 'animate-xhero-fly',
  },
  {
    panel: 'claws',
    eyebrow: 'Tactical Creator',
    headline: 'Coder',
    subline: 'Speed · Precision · Craft',
    motionClass: 'animate-xhero-kenburns',
  },
  {
    panel: 'hero',
    eyebrow: 'Website Owner',
    headline: 'Coder Gaurav Goswami',
    subline: 'Developer · AI Architect · Web Builder',
    motionClass: 'animate-xhero-kenburns',
  },
];

export function CreatorSection({
  onBackToPlayground,
  onReplayIntro,
  onShareLink,
  onToast,
}: CreatorSectionProps) {
  const [copied, setCopied] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [voiceLang, setVoiceLang] = useState<HeroVoiceLang>('hi');
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const timerRef = useRef<number | null>(null);

  const embers = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${(i * 7.1 + 3) % 96}%`,
        bottom: `${-4 + (i % 3) * 6}%`,
        size: 2 + (i % 2) * 1.2,
        duration: `${2.8 + (i % 4) * 0.6}s`,
        delay: `${(i % 5) * 0.25}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 7)}px`,
      })),
    []
  );

  useEffect(() => {
    timerRef.current = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % XHERO_SCENES.length);
    }, 3200);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [cycleKey]);

  useEffect(() => {
    return () => stopHeroVoice();
  }, []);

  const handleToggleSpeech = async (overrideLang?: HeroVoiceLang) => {
    if (isSpeaking && !overrideLang) {
      stopHeroVoice();
      setIsSpeaking(false);
      return;
    }
    const targetLang = overrideLang ?? voiceLang;
    if (overrideLang) setVoiceLang(overrideLang);
    setVoiceLoading(true);
    const status = await playHeroVoice({
      lang: targetLang,
      context: 'owner',
      onStart: () => {
        setVoiceLoading(false);
        setIsSpeaking(true);
      },
      onEnd: () => setIsSpeaking(false),
      onError: (msg) => {
        setVoiceLoading(false);
        setIsSpeaking(false);
        onToast(msg);
      },
    });
    setVoiceLoading(false);
    if (status === 'blocked') {
      onToast('Tap Hear Intro again to allow audio playback');
    }
  };

  const handleReplayScene = () => {
    setSceneIdx(0);
    setCycleKey((k) => k + 1);
  };

  const handleCopyBio = async () => {
    try {
      await navigator.clipboard.writeText(BIO_TEXT);
      setCopied(true);
      onToast('Creator bio copied');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onToast('Copy unavailable in this browser');
    }
  };

  const scene = XHERO_SCENES[sceneIdx];

  return (
    <section className="max-w-[1140px] mx-auto px-4 md:px-8 py-8 md:py-14">
      <div className="border border-[#ff1f2d]/50 bg-[#09090e] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_0_48px_rgba(224,17,31,0.2)]">
        {/* Animated X-Hero Owner Intro Showcase */}
        <div className="relative lg:col-span-6 min-h-[340px] sm:min-h-[420px] bg-[#050508] border-b lg:border-b-0 lg:border-r border-white/12 overflow-hidden flex flex-col justify-between">
          <div key={`${sceneIdx}-${cycleKey}`} className={`absolute inset-0 ${scene.motionClass}`}>
            <ReferenceArt panel={scene.panel} className="opacity-92" />
          </div>

          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,6,10,0.52) 0%, rgba(6,6,10,0.12) 38%, rgba(6,6,10,0.78) 78%, rgba(5,5,8,0.96) 100%)',
            }}
          />

          <div
            key={`x-${sceneIdx}-${cycleKey}`}
            className="absolute inset-0 flex items-center justify-center pointer-events-none animate-xbeam-flash opacity-55"
          >
            <div className="relative w-72 h-72 flex items-center justify-center">
              <div
                className="absolute w-full h-[2px] rotate-45"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(255,34,48,0.9) 35%, #ffffff 50%, rgba(255,34,48,0.9) 65%, transparent 95%)',
                  boxShadow: '0 0 18px rgba(255,34,48,0.85)',
                }}
              />
              <div
                className="absolute w-full h-[2px] -rotate-45"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(255,34,48,0.9) 35%, #ffffff 50%, rgba(255,34,48,0.9) 65%, transparent 95%)',
                  boxShadow: '0 0 18px rgba(255,34,48,0.85)',
                }}
              />
            </div>
          </div>

          <div
            key={`str-${sceneIdx}-${cycleKey}`}
            className="absolute top-[42%] left-0 w-3/4 h-[2px] pointer-events-none animate-xhero-streak"
            style={{
              background: 'linear-gradient(90deg, transparent, #ff2230 45%, #ffffff 80%, transparent)',
              boxShadow: '0 0 16px rgba(255,34,48,0.9)',
            }}
          />

          <div
            className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none animate-scanline-sweep"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,34,48,0.85) 35%, #ffffff 50%, rgba(255,34,48,0.85) 65%, transparent 100%)',
            }}
          />

          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {embers.map((ember, idx) => (
              <span
                key={idx}
                className="absolute rounded-full animate-ember-rise"
                style={
                  {
                    left: ember.left,
                    bottom: ember.bottom,
                    width: `${ember.size}px`,
                    height: `${ember.size}px`,
                    backgroundColor: idx % 3 === 0 ? '#ffbfa0' : '#ff2636',
                    boxShadow: '0 0 8px rgba(255,31,45,0.9)',
                    animationDuration: ember.duration,
                    animationDelay: ember.delay,
                    '--dx': ember.dx,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <div className="relative z-10 flex items-center justify-between p-3.5 sm:p-4">
            <div className="flex items-center gap-2">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.26em] text-[#ff4455] drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                X-Hero Intro
              </span>
              {isSpeaking && (
                <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                  {[0, 0.16, 0.3].map((delay, i) => (
                    <span
                      key={i}
                      className="w-[2.5px] h-full bg-[#ff4455] animate-voice-bar"
                      style={{ animationDelay: `${delay}s` }}
                    />
                  ))}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex border border-white/25 bg-black/70 overflow-hidden">
                <button
                  type="button"
                  onClick={() => void handleToggleSpeech('hi')}
                  className={`px-2 py-1 text-[9px] font-display font-bold uppercase cursor-pointer ${
                    voiceLang === 'hi' ? 'bg-[#e0111f] text-white' : 'text-[#c7cad3] hover:text-white'
                  }`}
                >
                  HI
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleSpeech('en')}
                  className={`px-2 py-1 text-[9px] font-display font-bold uppercase cursor-pointer ${
                    voiceLang === 'en' ? 'bg-[#e0111f] text-white' : 'text-[#c7cad3] hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleSpeech()}
                className="p-1.5 border border-white/25 bg-black/65 hover:border-[#ff2230] hover:bg-black/90 text-white transition-colors cursor-pointer"
                title={isSpeaking ? 'Stop voice intro' : 'Hear heroic voice intro'}
                aria-label={isSpeaking ? 'Stop voice intro' : 'Hear heroic voice intro'}
              >
                {voiceLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4455]" />
                ) : isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#ff4455]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleReplayScene}
                className="p-1.5 border border-white/25 bg-black/65 hover:border-[#ff2230] hover:bg-black/90 text-white transition-colors cursor-pointer"
                title="Replay animation"
                aria-label="Replay animation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onReplayIntro}
                className="p-1.5 border border-white/25 bg-black/65 hover:border-[#ff2230] hover:bg-black/90 text-white transition-colors cursor-pointer"
                title="Fullscreen intro with voice"
                aria-label="Fullscreen intro with voice"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative z-10 p-5 sm:p-6 text-center pointer-events-none">
            <div key={`cap-${sceneIdx}-${cycleKey}`} className="animate-owner-slam space-y-1.5">
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.32em] text-[#ff4455]">
                {scene.eyebrow}
              </div>
              <div className="font-display text-2xl sm:text-3xl font-black uppercase tracking-[0.12em] chrome-text crimson-text-glow leading-tight">
                {scene.headline}
              </div>
              <div
                className="mx-auto h-[2px] w-40 animate-owner-slash"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, #ff2230 30%, #ffffff 50%, #ff2230 70%, transparent 100%)',
                }}
              />
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#dce0ea]/90">
                {scene.subline}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 pointer-events-auto">
              {XHERO_SCENES.map((s, idx) => (
                <button
                  key={s.panel}
                  type="button"
                  onClick={() => {
                    setSceneIdx(idx);
                    setCycleKey((k) => k + 1);
                  }}
                  className={`h-[3px] transition-all cursor-pointer ${
                    idx === sceneIdx ? 'w-9 bg-[#ff2230]' : 'w-4 bg-white/30 hover:bg-white/60'
                  }`}
                  aria-label={`Show ${s.eyebrow} scene`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Profile Info */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff3b4a] mb-2">
              About The Owner
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-black uppercase tracking-wider chrome-text crimson-text-glow mb-2 leading-tight">
              Coder Gaurav Goswami
            </h1>
            <p className="text-xs sm:text-sm text-[#c7cad3] font-semibold">
              Student Developer · AI Playground Architect · Web Builder
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#b8bbc7] leading-relaxed max-w-xl">
            Crafting high-speed browser coding studios, neon UI tools, and AI-powered study workflows for students. Focused on clean interactive web engineering across HTML/CSS/JS, Python, and Java.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-display font-bold uppercase tracking-wider pt-2 border-t border-white/12">
            {STACK.map((item) => (
              <span key={item} className="text-[#ff5a67]">
                {item}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button type="button" onClick={onReplayIntro} className="btn-ref-crimson px-4 py-2.5 text-xs">
              <Play className="w-3.5 h-3.5 fill-current" />
              Play Full Intro
            </button>
            <button type="button" onClick={() => void handleToggleSpeech()} className="btn-ref-bar px-4 py-2.5 text-xs">
              {voiceLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4455]" />
              ) : isSpeaking ? (
                <VolumeX className="w-3.5 h-3.5 text-[#ff4455]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
              {voiceLoading ? 'Loading...' : isSpeaking ? 'Stop Voice' : `Hear Intro (${voiceLang.toUpperCase()})`}
            </button>
            <button type="button" onClick={handleCopyBio} className="btn-ref-bar px-4 py-2.5 text-xs">
              {copied ? <Check className="w-3.5 h-3.5 text-[#4dffb8]" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Bio
            </button>
            <button type="button" onClick={onShareLink} className="btn-ref-bar px-4 py-2.5 text-xs">
              <Share2 className="w-3.5 h-3.5" />
              Share Link
            </button>
            <button type="button" onClick={onBackToPlayground} className="btn-ref-bar px-4 py-2.5 text-xs">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
