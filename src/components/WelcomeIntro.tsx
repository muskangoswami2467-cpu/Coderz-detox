import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Loader2, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ReferenceArt } from './ReferenceArt';
import { playHeroVoice, stopHeroVoice, type HeroVoiceLang } from '../utils/heroVoice';

interface WelcomeIntroProps {
  onFinish: () => void;
}

const WELCOME_CAPTIONS: Record<HeroVoiceLang, string> = {
  en: "Welcome to Coder Gaurav Goswami's Neon Code Studio!",
  hi: 'कोडर गौरव गोस्वामी के नियॉन कोड स्टूडियो में आपका स्वागत है!',
};

export function WelcomeIntro({ onFinish }: WelcomeIntroProps) {
  const [stage, setStage] = useState<'fly' | 'clash' | 'reveal'>('fly');
  const [runKey, setRunKey] = useState(0);
  const [voiceLang, setVoiceLang] = useState<HeroVoiceLang>('hi');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [needsTapForAudio, setNeedsTapForAudio] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const autoCloseRef = useRef<number | null>(null);
  const voiceLangRef = useRef<HeroVoiceLang>('hi');

  useEffect(() => {
    voiceLangRef.current = voiceLang;
  }, [voiceLang]);

  const embers = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i * 4.1 + (i % 5) * 1.9) % 98}%`,
        bottom: `${-4 + (i % 4) * 5}%`,
        size: 2 + (i % 3) * 1.4,
        duration: `${2.6 + (i % 6) * 0.55}s`,
        delay: `${(i % 7) * 0.22}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (14 + (i % 5) * 10)}px`,
      })),
    []
  );

  const triggerVoice = useCallback(
    async (langKey: HeroVoiceLang, force = false) => {
      if (voiceMuted && !force) return;
      setVoiceError('');
      setVoiceLoading(true);
      const status = await playHeroVoice({
        lang: langKey,
        context: 'welcome',
        onStart: () => {
          setVoiceLoading(false);
          setIsSpeaking(true);
          setNeedsTapForAudio(false);
        },
        onEnd: () => {
          setIsSpeaking(false);
        },
        onError: (msg) => {
          setVoiceLoading(false);
          setIsSpeaking(false);
          setVoiceError(msg);
        },
      });
      setVoiceLoading(false);
      if (status === 'blocked') {
        setNeedsTapForAudio(true);
      }
    },
    [voiceMuted]
  );

  // Stage timeline + heroic Gemini TTS voice on mount / replay
  useEffect(() => {
    setStage('fly');
    const t1 = window.setTimeout(() => setStage('clash'), 1900);
    const t2 = window.setTimeout(() => setStage('reveal'), 3400);

    if (!voiceMuted) {
      void triggerVoice(voiceLangRef.current);
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);

  // Gentle auto-close timer (only advances if not waiting on audio loading)
  useEffect(() => {
    if (autoCloseRef.current) window.clearTimeout(autoCloseRef.current);
    autoCloseRef.current = window.setTimeout(() => {
      stopHeroVoice();
      onFinish();
    }, 11500);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopHeroVoice();
        onFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      if (autoCloseRef.current) window.clearTimeout(autoCloseRef.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [onFinish, runKey]);

  useEffect(() => {
    return () => stopHeroVoice();
  }, []);

  const handleToggleSound = () => {
    if (voiceMuted) {
      setVoiceMuted(false);
      void triggerVoice(voiceLang, true);
    } else if (isSpeaking) {
      setVoiceMuted(true);
      stopHeroVoice();
      setIsSpeaking(false);
    } else {
      void triggerVoice(voiceLang, true);
    }
  };

  const handleSwitchLang = (next: HeroVoiceLang) => {
    setVoiceLang(next);
    setVoiceMuted(false);
    void triggerVoice(next, true);
  };

  const handleReplay = () => {
    stopHeroVoice();
    setIsSpeaking(false);
    setRunKey((k) => k + 1);
  };

  const handleEnter = () => {
    stopHeroVoice();
    onFinish();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#050508]"
      role="dialog"
      aria-modal="true"
      aria-label="X-Hero Welcome Intro — Coder Gaurav Goswami"
      onClick={() => {
        if (needsTapForAudio && !voiceMuted && !isSpeaking) {
          void triggerVoice(voiceLang, true);
        }
      }}
    >
      {/* Animated Hero Art Background */}
      <div className="absolute inset-0 overflow-hidden">
        {stage === 'fly' && (
          <div key={`fly-${runKey}`} className="absolute inset-0 animate-xhero-fly">
            <ReferenceArt panel="flyer" className="opacity-90" />
          </div>
        )}
        {stage === 'clash' && (
          <div key={`clash-${runKey}`} className="absolute inset-0 animate-xhero-kenburns">
            <ReferenceArt panel="claws" className="opacity-85" />
          </div>
        )}
        {stage === 'reveal' && (
          <div key={`reveal-${runKey}`} className="absolute inset-0 animate-xhero-kenburns">
            <ReferenceArt panel="hero" className="opacity-80" />
          </div>
        )}
      </div>

      {/* High-contrast obsidian + crimson gradient wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 50% 48%, rgba(224,17,31,0.22) 0%, rgba(8,8,12,0.68) 60%, rgba(4,4,7,0.95) 100%)',
        }}
      />

      {/* Supersonic horizontal speed streaks on entry */}
      <div
        key={`s1-${runKey}`}
        className="absolute top-[36%] left-0 w-3/4 h-[3px] pointer-events-none animate-xhero-streak"
        style={{
          background: 'linear-gradient(90deg, transparent, #ff2230 45%, #ffffff 78%, transparent)',
          boxShadow: '0 0 24px rgba(255,34,48,0.95)',
        }}
      />
      <div
        key={`s2-${runKey}`}
        className="absolute top-[60%] left-0 w-2/3 h-[2px] pointer-events-none animate-xhero-streak"
        style={{
          animationDelay: '0.18s',
          background: 'linear-gradient(90deg, transparent, #d5d7dc 50%, #ff2230 85%, transparent)',
          boxShadow: '0 0 16px rgba(255,255,255,0.65)',
        }}
      />

      {/* Sweeping scanline */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none animate-scanline-sweep"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,34,48,0.85) 35%, #ffffff 50%, rgba(255,34,48,0.85) 65%, transparent 100%)',
        }}
      />

      {/* Geometric X Cross-Beams */}
      <div
        key={`x-${stage}-${runKey}`}
        className="absolute inset-0 flex items-center justify-center pointer-events-none animate-xbeam-flash"
      >
        <div className="relative w-[min(460px,84vw)] h-[min(460px,84vw)] flex items-center justify-center">
          <div
            className="absolute w-full h-[2px] rotate-45"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(255,38,54,0.9) 35%, #ffffff 50%, rgba(255,38,54,0.9) 65%, transparent 95%)',
              boxShadow: '0 0 20px rgba(255,31,45,0.9)',
            }}
          />
          <div
            className="absolute w-full h-[2px] -rotate-45"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(255,38,54,0.9) 35%, #ffffff 50%, rgba(255,38,54,0.9) 65%, transparent 95%)',
              boxShadow: '0 0 20px rgba(255,31,45,0.9)',
            }}
          />
        </div>
      </div>

      {/* Drifting crimson embers */}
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
                boxShadow: '0 0 10px rgba(255,31,45,0.9)',
                animationDuration: ember.duration,
                animationDelay: ember.delay,
                '--dx': ember.dx,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Dark metallic opening shutters */}
      <div
        key={`st-${runKey}`}
        className="absolute top-0 left-0 right-0 h-1/2 bg-[#060609] border-b border-[#ff1f2d]/70 z-10 pointer-events-none animate-shutter-top"
      />
      <div
        key={`sb-${runKey}`}
        className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#060609] border-t border-[#ff1f2d]/70 z-10 pointer-events-none animate-shutter-bottom"
      />

      {/* Top Controls: Voice Language + Sound Toggle */}
      <div
        className="fixed top-5 right-5 z-30 flex items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex border border-white/25 bg-black/75 overflow-hidden">
          <button
            type="button"
            onClick={() => handleSwitchLang('hi')}
            className={`px-2.5 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
              voiceLang === 'hi' ? 'bg-[#e0111f] text-white' : 'text-[#c7cad3] hover:text-white'
            }`}
          >
            HI
          </button>
          <button
            type="button"
            onClick={() => handleSwitchLang('en')}
            className={`px-2.5 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
              voiceLang === 'en' ? 'bg-[#e0111f] text-white' : 'text-[#c7cad3] hover:text-white'
            }`}
          >
            EN
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleSound}
          className="btn-ref-bar px-3 py-1.5 text-[11px]"
          title={isSpeaking ? 'Mute welcome voice' : 'Play heroic welcome voice'}
        >
          {voiceLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4455]" />
          ) : voiceMuted ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'text-[#ff4455]' : ''}`} />
          )}
          {voiceLoading ? 'Loading' : voiceMuted ? 'Muted' : isSpeaking ? 'Speaking' : 'Voice'}
        </button>
      </div>

      {/* Main Center Title & Voice Caption */}
      <div className="relative z-20 text-center px-6 max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-center gap-2 mb-3">
          <span className="text-[11px] font-display font-bold uppercase tracking-[0.34em] text-[#ff3b4a]">
            {stage === 'fly' ? 'Incoming Transmission' : stage === 'clash' ? 'System Online' : 'Welcome To'}
          </span>
          {isSpeaking && (
            <span className="inline-flex items-end gap-[3px] h-3.5" aria-hidden="true">
              {[0, 0.18, 0.34, 0.12].map((delay, i) => (
                <span
                  key={i}
                  className="w-[3px] h-full bg-[#ff3b4a] animate-voice-bar"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </span>
          )}
        </div>

        {stage === 'fly' && (
          <h2
            key="title-fly"
            className="font-display text-4xl sm:text-6xl font-black uppercase chrome-text crimson-text-glow animate-owner-slam mb-4"
          >
            Welcome
          </h2>
        )}

        {stage === 'clash' && (
          <h2
            key="title-clash"
            className="font-display text-3xl sm:text-5xl md:text-6xl font-black uppercase chrome-text crimson-text-glow animate-owner-slam mb-4"
          >
            Neon Code Studio
          </h2>
        )}

        {stage === 'reveal' && (
          <h2
            key="title-reveal"
            className="font-display text-3xl sm:text-5xl md:text-6xl font-black uppercase chrome-text crimson-text-glow animate-owner-slam mb-3 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Coder Gaurav Goswami
          </h2>
        )}

        <div
          className="mx-auto mb-4 h-[2px] w-48 animate-owner-slash"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #ff2230 30%, #ffffff 50%, #ff2230 70%, transparent 100%)',
          }}
        />

        <p className="text-xs sm:text-sm tracking-[0.06em] text-[#dce0ea] max-w-xl mx-auto mb-2 min-h-[2.2em]">
          {WELCOME_CAPTIONS[voiceLang]}
        </p>

        {voiceError && (
          <p className="text-[11px] text-[#ff6b77] mb-4">{voiceError}</p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
          {needsTapForAudio && !voiceMuted && (
            <button
              type="button"
              onClick={() => void triggerVoice(voiceLang, true)}
              className="btn-ref-bar px-5 py-2.5 text-xs border-[#ff3b4a]"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#ff4455]" />
              Play Hero Voice
            </button>
          )}
          <button type="button" onClick={handleEnter} className="btn-ref-crimson px-6 py-2.5 text-xs">
            <Play className="w-3.5 h-3.5 fill-current" />
            Enter Studio
          </button>
          <button type="button" onClick={handleReplay} className="btn-ref-bar px-4 py-2.5 text-xs">
            <RotateCcw className="w-3.5 h-3.5" />
            Replay
          </button>
        </div>
      </div>

      {/* Bottom-right Skip Intro */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleEnter();
        }}
        className="btn-ref-bar fixed bottom-5 right-5 z-30 px-4 py-2 text-xs"
      >
        Skip Intro
        <FastForward className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
