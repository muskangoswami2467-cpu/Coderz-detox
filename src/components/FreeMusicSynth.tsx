import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Loader2, Music, Play, Shuffle, Square } from 'lucide-react';
import type { CompilerTheme } from '../data/themes';

const STEPS = 8;

type TrackId = 'kick' | 'snare' | 'hihat' | 'bass' | 'lead';

interface Preset {
  id: string;
  label: string;
  bpm: number;
  baseFreq: number;
  pattern: Record<TrackId, boolean[]>;
  bassNotes: number[];
  leadNotes: number[];
}

const TRACKS: { id: TrackId; label: string; color: string }[] = [
  { id: 'kick', label: 'Kick Drum', color: '#ff1f2d' },
  { id: 'snare', label: 'Snare Hit', color: '#ff8a3d' },
  { id: 'hihat', label: 'Hi-Hat', color: '#00f0ff' },
  { id: 'bass', label: 'Neon Bass', color: '#c084fc' },
  { id: 'lead', label: 'Synth Lead', color: '#4dffb8' },
];

const PRESETS: Preset[] = [
  {
    id: 'cyber',
    label: 'Cyberpunk',
    bpm: 118,
    baseFreq: 110,
    pattern: {
      kick: [true, false, true, false, true, false, false, true],
      snare: [false, false, true, false, false, false, true, false],
      hihat: [true, true, true, true, true, true, true, true],
      bass: [true, false, true, true, false, true, false, true],
      lead: [true, false, false, true, true, false, true, false],
    },
    bassNotes: [0, 0, -2, 0, 3, 3, -2, 5],
    leadNotes: [12, 15, 19, 17, 15, 12, 10, 14],
  },
  {
    id: 'phonk',
    label: 'Action Phonk',
    bpm: 132,
    baseFreq: 98,
    pattern: {
      kick: [true, false, false, true, true, false, true, false],
      snare: [false, false, true, false, false, false, true, true],
      hihat: [true, true, false, true, true, true, false, true],
      bass: [true, false, false, true, false, true, true, false],
      lead: [true, true, false, true, false, true, true, false],
    },
    bassNotes: [0, 0, 3, 0, -2, -2, -4, 0],
    leadNotes: [12, 12, 15, 14, 10, 12, 15, 17],
  },
  {
    id: 'lofi',
    label: 'Chill Lo-Fi',
    bpm: 84,
    baseFreq: 130.81,
    pattern: {
      kick: [true, false, false, false, true, false, true, false],
      snare: [false, false, true, false, false, false, true, false],
      hihat: [true, false, true, true, true, false, true, true],
      bass: [true, false, false, true, true, false, false, false],
      lead: [true, false, true, false, false, true, false, true],
    },
    bassNotes: [0, 3, 5, 7, 5, 3, 2, 0],
    leadNotes: [12, 14, 15, 19, 17, 15, 14, 12],
  },
  {
    id: 'retro',
    label: 'Synthwave',
    bpm: 108,
    baseFreq: 123.47,
    pattern: {
      kick: [true, false, true, false, true, false, true, false],
      snare: [false, false, true, false, false, false, true, false],
      hihat: [false, true, false, true, false, true, false, true],
      bass: [true, true, true, true, true, true, true, true],
      lead: [true, false, true, true, false, true, true, false],
    },
    bassNotes: [0, 0, 0, 0, -4, -4, -2, -2],
    leadNotes: [12, 16, 19, 23, 19, 16, 14, 17],
  },
];

function semiToFreq(base: number, semi: number): number {
  return base * Math.pow(2, semi / 12);
}

function scheduleTrackSound(
  ctx: BaseAudioContext,
  track: TrackId,
  time: number,
  step: number,
  baseFreq: number,
  bassNotes: number[],
  leadNotes: number[],
  dest: AudioNode
) {
  if (track === 'kick') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.14);
    gain.gain.setValueAtTime(0.85, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.24);
  } else if (track === 'snare') {
    const bufLen = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
    noise.stop(time + 0.15);
  } else if (track === 'hihat') {
    const bufLen = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7200, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(dest);
    noise.start(time);
    noise.stop(time + 0.06);
  } else if (track === 'bass') {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const f = semiToFreq(baseFreq * 0.5, bassNotes[step % bassNotes.length]);
    osc.frequency.setValueAtTime(f, time);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, time);
    lp.frequency.exponentialRampToValueAtTime(150, time + 0.22);
    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.26);
  } else if (track === 'lead') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const f = semiToFreq(baseFreq, leadNotes[step % leadNotes.length]);
    osc.frequency.setValueAtTime(f, time);
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.25);
  }
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const length = buffer.length * numCh * 2;
  const view = new DataView(new ArrayBuffer(44 + length));
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([view], { type: 'audio/wav' });
}

interface FreeMusicSynthProps {
  theme: CompilerTheme;
  onBackToPlayground: () => void;
}

export function FreeMusicSynth({ theme, onBackToPlayground }: FreeMusicSynthProps) {
  const [presetId, setPresetId] = useState<string>(PRESETS[0].id);
  const [bpm, setBpm] = useState<number>(PRESETS[0].bpm);
  const [baseFreq, setBaseFreq] = useState<number>(PRESETS[0].baseFreq);
  const [pattern, setPattern] = useState<Record<TrackId, boolean[]>>(() =>
    Object.fromEntries(
      TRACKS.map((t) => [t.id, [...PRESETS[0].pattern[t.id]]])
    ) as Record<TrackId, boolean[]>
  );
  const [bassNotes, setBassNotes] = useState<number[]>([...PRESETS[0].bassNotes]);
  const [leadNotes, setLeadNotes] = useState<number[]>([...PRESETS[0].leadNotes]);
  const [playing, setPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [exporting, setExporting] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const stateRef = useRef({ bpm, baseFreq, pattern, bassNotes, leadNotes });

  useEffect(() => {
    stateRef.current = { bpm, baseFreq, pattern, bassNotes, leadNotes };
  }, [bpm, baseFreq, pattern, bassNotes, leadNotes]);

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
    setActiveStep(-1);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const startLoop = useCallback((tempo: number) => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AC();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (timerRef.current !== null) window.clearInterval(timerRef.current);

    const stepMs = (60 / tempo / 2) * 1000;
    const playStep = () => {
      const step = stepRef.current % STEPS;
      stepRef.current = (step + 1) % STEPS;
      setActiveStep(step);
      const { baseFreq: bf, pattern: pat, bassNotes: bn, leadNotes: ln } = stateRef.current;
      const now = ctx.currentTime + 0.01;
      const master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(ctx.destination);
      for (const tr of TRACKS) {
        if (pat[tr.id][step]) {
          scheduleTrackSound(ctx, tr.id, now, step, bf, bn, ln, master);
        }
      }
    };

    playStep();
    timerRef.current = window.setInterval(playStep, stepMs);
    setPlaying(true);
  }, []);

  useEffect(() => {
    if (playing) {
      startLoop(bpm);
    }
  }, [bpm, playing, startLoop]);

  const applyPreset = (preset: Preset) => {
    setPresetId(preset.id);
    setBpm(preset.bpm);
    setBaseFreq(preset.baseFreq);
    setPattern(
      Object.fromEntries(TRACKS.map((t) => [t.id, [...preset.pattern[t.id]]])) as Record<
        TrackId,
        boolean[]
      >
    );
    setBassNotes([...preset.bassNotes]);
    setLeadNotes([...preset.leadNotes]);
  };

  const toggleCell = (track: TrackId, step: number) => {
    setPattern((prev) => ({
      ...prev,
      [track]: prev[track].map((v, i) => (i === step ? !v : v)),
    }));
  };

  const randomizeBeat = () => {
    const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19];
    setPattern({
      kick: Array.from({ length: STEPS }, (_, i) => i === 0 || (i % 2 === 0 && Math.random() > 0.35)),
      snare: Array.from({ length: STEPS }, (_, i) => i === 2 || i === 6 || (i === 7 && Math.random() > 0.65)),
      hihat: Array.from({ length: STEPS }, () => Math.random() > 0.3),
      bass: Array.from({ length: STEPS }, (_, i) => i === 0 || Math.random() > 0.42),
      lead: Array.from({ length: STEPS }, () => Math.random() > 0.48),
    });
    setBassNotes(Array.from({ length: STEPS }, () => scale[Math.floor(Math.random() * 4)] - 2));
    setLeadNotes(Array.from({ length: STEPS }, () => scale[3 + Math.floor(Math.random() * 6)]));
    setPresetId('custom');
  };

  const handleExportWav = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const sampleRate = 44100;
      const stepSec = 60 / bpm / 2;
      const loops = 4;
      const totalSec = stepSec * STEPS * loops + 0.35;
      const offline = new OfflineAudioContext(1, Math.ceil(sampleRate * totalSec), sampleRate);
      const master = offline.createGain();
      master.gain.value = 0.72;
      master.connect(offline.destination);

      for (let loop = 0; loop < loops; loop++) {
        for (let step = 0; step < STEPS; step++) {
          const t = (loop * STEPS + step) * stepSec + 0.01;
          for (const tr of TRACKS) {
            if (pattern[tr.id][step]) {
              scheduleTrackSound(offline, tr.id, t, step, baseFreq, bassNotes, leadNotes, master);
            }
          }
        }
      }
      const rendered = await offline.startRendering();
      const wavBlob = encodeWav(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `neon-beat-${presetId}-${bpm}bpm.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setExporting(false);
    }
  };

  return (
    <section
      className="max-w-[1120px] mx-auto px-4 md:px-8 py-6 md:py-10 min-h-[calc(100vh-8rem)] space-y-6"
      aria-label="Neon Beat Synth Page"
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.18em] mb-1" style={{ color: theme.accent }}>
            <Music className="w-3.5 h-3.5" />
            100% Free · Works Offline
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.1em] chrome-text">
            Neon Beat &amp; Music Synth
          </h1>
          <p className="text-sm text-[#a6aab5] mt-1">
            Tap glowing pads to build custom instrumental loops, play live, or save a 4-bar WAV track.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            stopPlayback();
            onBackToPlayground();
          }}
          className="btn-ref-bar px-4 py-2 text-xs self-start sm:self-center"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Editor
        </button>
      </div>

      {/* Mood Presets Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p)}
            className={`px-4 py-3 text-xs sm:text-sm font-display font-bold uppercase tracking-wider border transition-colors ${
              presetId === p.id
                ? 'bg-[#e0111f] border-[#ff3341] text-white'
                : 'bg-[#0b0b12] border-white/15 text-[#c6cad6] hover:text-white hover:border-white/40'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Spacious Step Sequencer Panel */}
      <div className="border border-white/15 bg-[#090910] p-4 sm:p-6 space-y-4 overflow-x-auto">
        <div className="min-w-[520px] space-y-3">
          {/* Step Numbers */}
          <div className="grid grid-cols-[105px_repeat(8,1fr)] gap-2 text-center">
            <span />
            {Array.from({ length: STEPS }, (_, i) => (
              <span
                key={i}
                className={`font-mono-code text-xs ${
                  playing && activeStep === i ? 'text-white font-bold' : 'text-[#7c808e]'
                }`}
              >
                0{i + 1}
              </span>
            ))}
          </div>

          {TRACKS.map((track) => (
            <div key={track.id} className="grid grid-cols-[105px_repeat(8,1fr)] items-center gap-2">
              <div className="flex items-center gap-2 pr-1">
                <span
                  className="w-2.5 h-2.5 shrink-0"
                  style={{ backgroundColor: track.color, boxShadow: `0 0 8px ${track.color}` }}
                />
                <span className="text-xs font-display font-bold uppercase tracking-wider text-[#d5d8e2] truncate">
                  {track.label}
                </span>
              </div>
              {pattern[track.id].map((on, stepIdx) => {
                const isCurrent = playing && activeStep === stepIdx;
                return (
                  <button
                    key={stepIdx}
                    type="button"
                    onClick={() => toggleCell(track.id, stepIdx)}
                    aria-label={`${track.label} step ${stepIdx + 1} ${on ? 'on' : 'off'}`}
                    className="h-11 sm:h-14 border transition-all duration-100"
                    style={{
                      backgroundColor: on ? track.color : '#141420',
                      borderColor: isCurrent
                        ? '#ffffff'
                        : on
                        ? track.color
                        : 'rgba(255,255,255,0.14)',
                      opacity: on ? 1 : isCurrent ? 0.92 : 0.78,
                      boxShadow:
                        on && isCurrent
                          ? `0 0 22px ${track.color}`
                          : on
                          ? `0 0 10px ${track.color}77`
                          : 'none',
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center border border-white/15 bg-[#0b0b12] p-4 sm:p-5">
        <div className="md:col-span-5 flex items-center gap-4">
          <span className="text-xs font-display font-bold uppercase tracking-wider text-[#c5c8d2] shrink-0">
            Tempo BPM
          </span>
          <input
            type="range"
            min={70}
            max={160}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="flex-1 accent-[#ff1f2d]"
            aria-label="Tempo BPM"
          />
          <span className="font-mono-code text-base font-bold text-white w-12 text-right tabular-nums">
            {bpm}
          </span>
        </div>

        <div className="md:col-span-7 grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              if (playing) {
                stopPlayback();
              } else {
                stepRef.current = 0;
                startLoop(bpm);
              }
            }}
            className={`py-3 text-xs sm:text-sm flex items-center justify-center gap-2 border font-display font-bold uppercase ${
              playing
                ? 'bg-[#0c0c12] border-[#ff2b3a] text-[#ff4d5a]'
                : 'btn-ref-crimson'
            }`}
          >
            {playing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? 'Stop' : 'Play Beat'}
          </button>

          <button
            type="button"
            onClick={randomizeBeat}
            className="btn-ref-bar py-3 text-xs sm:text-sm"
          >
            <Shuffle className="w-4 h-4" />
            Remix
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportWav()}
            className="btn-ref-bar py-3 text-xs sm:text-sm disabled:opacity-55"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Save WAV
          </button>
        </div>
      </div>
    </section>
  );
}
