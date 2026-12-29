import { useEffect, useMemo, useRef, useState } from 'react';
import { ReferenceArt, type ReferencePanel } from './ReferenceArt';

interface WelcomeIntroProps {
  onFinish: () => void;
}

const TOTAL_MS = 5000;
const FADE_START_MS = 4550;

const EYEBROW_TEXT = 'WELCOME TO';
const TITLE_TEXT = 'X MAN';
const SUB_TEXT = 'ONLINE CODE EDITOR & COMPILER';

function getAudioContext(ref: React.MutableRefObject<AudioContext | null>): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ref.current) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      ref.current = new Ctx();
    } catch {
      return null;
    }
  }
  if (ref.current.state === 'suspended') {
    ref.current.resume().catch(() => {});
  }
  return ref.current;
}

function playTicSound(ctx: AudioContext | null, strong = false) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = strong ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(strong ? 1680 : 1240 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(strong ? 420 : 280, now + 0.028);

    gain.gain.setValueAtTime(strong ? 0.07 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // ignore audio errors
  }
}

function playBladeSlashSound(ctx: AudioContext | null) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime;
    // Metallic filtered noise whoosh ("shing!")
    const length = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.22);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // High steel ring
    const ring = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2480, now);
    ring.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    ringGain.gain.setValueAtTime(0.055, now);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    ring.connect(ringGain);
    ringGain.connect(ctx.destination);
    ring.start(now);
    ring.stop(now + 0.25);
  } catch {
    // ignore audio errors
  }
}

export function WelcomeIntro({ onFinish }: WelcomeIntroProps) {
  const [scene, setScene] = useState<Exclude<ReferencePanel, 'avatar'>>('flyer');
  const [slashBurst, setSlashBurst] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [eyebrowCount, setEyebrowCount] = useState(0);
  const [titleCount, setTitleCount] = useState(0);
  const [subCount, setSubCount] = useState(0);

  const audioRef = useRef<AudioContext | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const embers = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        left: `${(i * 4.9 + (i % 4) * 2.1) % 98}%`,
        bottom: `${-4 + (i % 4) * 4}%`,
        size: 2 + (i % 3) * 1.2,
        duration: `${2.4 + (i % 5) * 0.45}s`,
        delay: `${(i % 6) * 0.18}s`,
        dx: `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 9)}px`,
      })),
    []
  );

  const sparks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 70 + (i % 3) * 48;
        return {
          sx: `${Math.round(Math.cos(angle) * dist)}px`,
          sy: `${Math.round(Math.sin(angle) * dist)}px`,
          delay: `${(i % 4) * 0.03}s`,
          size: 3 + (i % 2) * 2,
        };
      }),
    []
  );

  // Unlock Web Audio on any tap during intro
  const unlockAudio = () => {
    getAudioContext(audioRef);
  };

  useEffect(() => {
    const ctx = getAudioContext(audioRef);
    const timers: number[] = [];

    // Smooth 5-second progress bar
    const startTs = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const elapsed = now - startTs;
      setProgress(Math.min(100, (elapsed / TOTAL_MS) * 100));
      if (elapsed < TOTAL_MS) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    // Beat 1 (0.24s): First X-blade strike on Flyer hero
    timers.push(
      window.setTimeout(() => {
        setSlashBurst(1);
        playBladeSlashSound(ctx);
      }, 240)
    );

    // Type eyebrow ("WELCOME TO") with crisp tic-tic clicks from 0.42s
    for (let i = 1; i <= EYEBROW_TEXT.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setEyebrowCount(i);
          if (EYEBROW_TEXT[i - 1] !== ' ') playTicSound(audioRef.current, false);
        }, 420 + i * 52)
      );
    }

    // Type main title ("X MAN") with heavy metallic tic-tic impact from 1.15s
    for (let i = 1; i <= TITLE_TEXT.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setTitleCount(i);
          if (TITLE_TEXT[i - 1] !== ' ') playTicSound(audioRef.current, true);
        }, 1120 + i * 110)
      );
    }

    // Beat 2 (1.68s): Switch to Claws hero + double X-blade slash burst!
    timers.push(
      window.setTimeout(() => {
        setScene('claws');
        setSlashBurst(2);
        playBladeSlashSound(audioRef.current);
      }, 1680)
    );

    // Type subtitle ("ONLINE CODE EDITOR & COMPILER") from 2.05s with fast tic-tic
    for (let i = 1; i <= SUB_TEXT.length; i++) {
      timers.push(
        window.setTimeout(() => {
          setSubCount(i);
          if (SUB_TEXT[i - 1] !== ' ') playTicSound(audioRef.current, false);
        }, 2050 + i * 42)
      );
    }

    // Beat 3 (3.25s): Final tactical crimson hero reveal + impact slash
    timers.push(
      window.setTimeout(() => {
        setScene('hero');
        setSlashBurst(3);
        playBladeSlashSound(audioRef.current);
      }, 3250)
    );

    // Smooth fade-out at 4.55s → auto-open dashboard at 5.00s
    timers.push(window.setTimeout(() => setExiting(true), FADE_START_MS));
    timers.push(
      window.setTimeout(() => {
        onFinishRef.current();
      }, TOTAL_MS)
    );

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      try {
        audioRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  const typedEyebrow = EYEBROW_TEXT.slice(0, eyebrowCount);
  const typedTitle = TITLE_TEXT.slice(0, titleCount);
  const typedSub = SUB_TEXT.slice(0, subCount);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#050508] select-none ${
        exiting ? 'animate-intro-fade-exit' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic Intro — X Man Online Code Editor and Compiler"
      onPointerDown={unlockAudio}
    >
      {/* Full-screen blurred atmospheric backdrop mirroring active hero (fills mobile/desktop cleanly) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div key={`bg-${scene}`} className="w-full h-full scale-125 blur-2xl opacity-38">
          <ReferenceArt panel={scene} className="w-full h-full object-cover object-center" />
        </div>
      </div>

      {/* Main stage with impact recoil shake */}
      <div
        key={`recoil-${slashBurst}`}
        className={`relative z-10 w-full h-full flex flex-col items-center justify-center px-3 sm:px-8 ${
          slashBurst > 0 ? 'animate-intro-recoil' : ''
        }`}
      >
        {/* Crisp uncropped 16:9 hero artwork card so the FULL character & blade stay visible on mobile AND desktop */}
        <div className="relative w-full max-w-[920px] aspect-[16/9] border border-[#ff2230]/45 bg-[#060609] overflow-hidden shadow-[0_0_60px_rgba(224,17,31,0.32)] mb-5 sm:mb-6">
          <div key={`art-${scene}`} className="absolute inset-0 animate-xhero-kenburns">
            <ReferenceArt
              panel={scene}
              className="w-full h-full !object-contain bg-[#060609]"
            />
          </div>

          {/* Subtle vignette for frame edge fusion */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 80% 78% at 50% 50%, transparent 52%, rgba(5,5,8,0.72) 100%)',
            }}
          />

          {/* Dramatic Double X-Blade Slash Action inside the frame */}
          {slashBurst > 0 && (
            <div key={`slash-${slashBurst}`} className="absolute inset-0 pointer-events-none overflow-hidden">
              {/* Impact flash */}
              <div
                className="absolute inset-0 bg-white animate-blade-flash"
                style={{ mixBlendMode: 'overlay' }}
              />
              {/* Blade arc 1 */}
              <div
                className="absolute top-1/2 left-[-25%] w-[150%] h-[5px] sm:h-[7px] -translate-y-1/2 animate-blade-a"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, #ff1f2d 22%, #ffffff 50%, #ff1f2d 78%, transparent 100%)',
                  boxShadow: '0 0 28px #ff1f2d, 0 0 56px #ffffff',
                }}
              />
              {/* Blade arc 2 */}
              <div
                className="absolute top-1/2 left-[-25%] w-[150%] h-[4px] sm:h-[6px] -translate-y-1/2 animate-blade-b"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, #d5d7dc 20%, #ffffff 50%, #ff2230 80%, transparent 100%)',
                  boxShadow: '0 0 26px #ffffff, 0 0 48px #ff1f2d',
                }}
              />
              {/* Radial sparks bursting from center X impact */}
              <div className="absolute inset-0 flex items-center justify-center">
                {sparks.map((s, idx) => (
                  <span
                    key={idx}
                    className="absolute rounded-full animate-spark-burst"
                    style={
                      {
                        width: `${s.size}px`,
                        height: `${s.size}px`,
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#ff2e3d',
                        boxShadow: '0 0 12px #ff1f2d',
                        animationDelay: s.delay,
                        '--sx': s.sx,
                        '--sy': s.sy,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {/* Sweeping scanline across hero */}
          <div
            className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none animate-scanline-sweep"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,34,48,0.9) 35%, #ffffff 50%, rgba(255,34,48,0.9) 65%, transparent 100%)',
            }}
          />
        </div>

        {/* Crisp Typewriter Tic-Tic Reveal Below the Full Hero Frame */}
        <div className="text-center px-3 max-w-2xl">
          <div className="font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.38em] text-[#ff3b4a] min-h-[1.4em] mb-2">
            {typedEyebrow}
            {eyebrowCount > 0 && eyebrowCount < EYEBROW_TEXT.length && (
              <span className="inline-block w-[2px] h-[0.9em] bg-[#ff3b4a] ml-1 align-middle animate-intro-cursor" />
            )}
          </div>

          <h1
            className="font-display text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-[0.2em] chrome-text crimson-text-glow min-h-[1.2em] leading-none"
            style={{ textWrap: 'balance' }}
          >
            {typedTitle}
            {titleCount > 0 && titleCount < TITLE_TEXT.length && (
              <span className="inline-block w-[4px] h-[0.82em] bg-white ml-2 align-middle animate-intro-cursor shadow-[0_0_16px_#ff2230]" />
            )}
          </h1>

          <div
            className="mx-auto my-3 h-[2px] w-44 sm:w-64 animate-owner-slash"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #ff2230 30%, #ffffff 50%, #ff2230 70%, transparent 100%)',
            }}
          />

          <p className="font-display text-xs sm:text-base font-bold uppercase tracking-[0.2em] text-[#eef0f6] min-h-[1.6em] drop-shadow-[0_0_12px_rgba(255,34,48,0.65)]">
            {typedSub}
            {subCount >= SUB_TEXT.length && (
              <span className="inline-block w-[6px] h-[0.95em] bg-[#ff2b3a] ml-1.5 align-middle animate-intro-cursor" />
            )}
          </p>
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

      {/* Opening metallic shutters */}
      <div className="absolute top-0 left-0 right-0 h-1/2 bg-[#060609] border-b border-[#ff1f2d]/70 z-20 pointer-events-none animate-shutter-top" />
      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-[#060609] border-t border-[#ff1f2d]/70 z-20 pointer-events-none animate-shutter-bottom" />

      {/* Sleek 5-second progress bar (no skip button) */}
      <div className="fixed bottom-0 left-0 right-0 h-[3px] bg-white/12 z-30 pointer-events-none">
        <div
          className="h-full"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #8e0812 0%, #ff2230 65%, #ffffff 100%)',
            boxShadow: '0 0 14px rgba(255,34,48,0.9)',
          }}
        />
      </div>
    </div>
  );
}
