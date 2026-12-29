import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, RefreshCw, Sparkles } from 'lucide-react';
import type { CompilerTheme } from '../data/themes';

type ArtStyle = 'grid' | 'blade' | 'matrix' | 'orb';
type ArtRatio = '16:9' | '1:1' | '9:16';

interface PalettePreset {
  id: string;
  label: string;
  bg1: string;
  bg2: string;
  primary: string;
  secondary: string;
}

interface FreeArtGeneratorProps {
  theme: CompilerTheme;
  onBackToPlayground: () => void;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getDimensions(ratio: ArtRatio): { w: number; h: number } {
  if (ratio === '1:1') return { w: 960, h: 960 };
  if (ratio === '9:16') return { w: 720, h: 1280 };
  return { w: 1280, h: 720 };
}

function drawArtwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    title: string;
    subtitle: string;
    style: ArtStyle;
    palette: PalettePreset;
    seed: number;
  }
) {
  const { title, subtitle, style, palette, seed } = opts;
  const rng = createRng(seed);
  const cx = w / 2;
  const cy = h / 2;
  const minDim = Math.min(w, h);

  const bg = ctx.createRadialGradient(cx, cy * 0.85, minDim * 0.05, cx, cy, Math.max(w, h) * 0.78);
  bg.addColorStop(0, palette.bg2);
  bg.addColorStop(1, palette.bg1);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4; i++) {
    const gx = rng() * w;
    const gy = rng() * h;
    const gr = minDim * (0.25 + rng() * 0.35);
    const cloud = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    cloud.addColorStop(0, i % 2 === 0 ? `${palette.primary}38` : `${palette.secondary}28`);
    cloud.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  if (style === 'grid') {
    const horizonY = h * 0.56;
    const sunR = minDim * 0.24;
    const sunGrad = ctx.createLinearGradient(0, horizonY - sunR, 0, horizonY + sunR * 0.2);
    sunGrad.addColorStop(0, palette.secondary);
    sunGrad.addColorStop(0.55, palette.primary);
    sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = 45;
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, horizonY - sunR * 0.22, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.bg1;
    for (let i = 0; i < 6; i++) {
      const sy = horizonY - sunR * 0.05 + i * (sunR * 0.14);
      ctx.fillRect(cx - sunR - 10, sy, sunR * 2 + 20, 4 + i * 2.2);
    }

    for (let i = 0; i < 95; i++) {
      const sx = rng() * w;
      const sy = rng() * horizonY;
      const sr = 0.7 + rng() * 2;
      ctx.fillStyle = rng() > 0.35 ? 'rgba(255,255,255,0.75)' : palette.secondary;
      ctx.globalAlpha = 0.35 + rng() * 0.65;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = 12;
    for (let i = -14; i <= 14; i++) {
      const bx = cx + i * (w * 0.12);
      ctx.globalAlpha = 0.3 + (1 - Math.abs(i) / 16) * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, horizonY);
      ctx.lineTo(bx, h + 20);
      ctx.stroke();
    }
    for (let j = 1; j <= 12; j++) {
      const t = (j / 12) ** 2.15;
      const ly = horizonY + t * (h - horizonY);
      ctx.globalAlpha = 0.25 + t * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w, horizonY);
    ctx.stroke();
  } else if (style === 'blade') {
    for (let i = 0; i < 6; i++) {
      const angle = (i % 2 === 0 ? -0.45 : 0.45) + (rng() - 0.5) * 0.18;
      ctx.save();
      ctx.translate(cx + (rng() - 0.5) * w * 0.25, cy + (rng() - 0.5) * h * 0.2);
      ctx.rotate(angle);
      const len = Math.max(w, h) * 1.2;
      const thick = 3 + rng() * 11;
      const color = i % 2 === 0 ? palette.primary : palette.secondary;
      const sGrad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
      sGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sGrad.addColorStop(0.42, `${color}aa`);
      sGrad.addColorStop(0.5, '#ffffff');
      sGrad.addColorStop(0.58, `${color}cc`);
      sGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sGrad;
      ctx.shadowColor = color;
      ctx.shadowBlur = 32;
      ctx.globalAlpha = i < 2 ? 0.92 : 0.45;
      ctx.fillRect(-len / 2, -thick / 2, len, thick);
      ctx.restore();
    }

    const xr = minDim * 0.27;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = minDim * 0.028;
    ctx.strokeStyle = palette.primary;
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = 40;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(-xr, -xr);
    ctx.lineTo(xr, xr);
    ctx.moveTo(xr, -xr);
    ctx.lineTo(-xr, xr);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 65; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const len = 6 + rng() * 24;
      const ang = (rng() - 0.5) * 1.2;
      ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? palette.primary : palette.secondary;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.4 + rng() * 0.55;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      ctx.stroke();
    }
  } else if (style === 'matrix') {
    const chars = '01X<>/{}[]#$*@+=ABCDEF';
    const fontSize = Math.max(15, Math.round(minDim * 0.028));
    ctx.font = `700 ${fontSize}px monospace`;
    const cols = Math.ceil(w / fontSize);
    for (let c = 0; c < cols; c++) {
      const x = c * fontSize;
      const headY = rng() * h;
      const trail = 8 + Math.floor(rng() * 20);
      for (let t = 0; t < trail; t++) {
        const y = headY - t * fontSize * 1.12;
        if (y < -fontSize || y > h + fontSize) continue;
        const ch = chars[Math.floor(rng() * chars.length)];
        const fade = 1 - t / trail;
        ctx.fillStyle = t === 0 ? '#ffffff' : t < 3 ? palette.secondary : palette.primary;
        ctx.globalAlpha = fade * 0.85;
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = t === 0 ? 18 : 6;
        ctx.fillText(ch, x, y);
      }
    }
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = palette.secondary;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, minDim * 0.31, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    for (let i = 0; i < 7; i++) {
      const r = minDim * (0.16 + i * 0.055);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.strokeStyle = i % 2 === 0 ? palette.primary : palette.secondary;
      ctx.lineWidth = i < 2 ? 4.5 : 2;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 26;
      ctx.globalAlpha = 0.35 + (7 - i) * 0.08;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.25, r * (0.55 + rng() * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, minDim * 0.2);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.25, palette.secondary);
    core.addColorStop(0.65, `${palette.primary}aa`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, minDim * 0.2, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 42; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = minDim * (0.2 + rng() * 0.28);
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : palette.secondary;
      ctx.globalAlpha = 0.45 + rng() * 0.5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 1.5 + rng() * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < h; y += 5) {
    ctx.fillRect(0, y, w, 1.5);
  }

  const vig = ctx.createRadialGradient(cx, cy, minDim * 0.22, cx, cy, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.7;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.45;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.restore();

  const cleanTitle = (title.trim() || 'NEON STUDIO').toUpperCase();
  const cleanSub = (subtitle.trim() || 'ONLINE CODE EDITOR & COMPILER').toUpperCase();
  const maxTextW = w * 0.82;
  let titleSize = Math.round(minDim * (cleanTitle.length > 18 ? 0.072 : 0.095));
  ctx.font = `900 ${titleSize}px "Arial Black", "Impact", system-ui, sans-serif`;
  while (ctx.measureText(cleanTitle).width > maxTextW && titleSize > 26) {
    titleSize -= 4;
    ctx.font = `900 ${titleSize}px "Arial Black", "Impact", system-ui, sans-serif`;
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = palette.primary;
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(cleanTitle, cx, cy - 10);
  ctx.shadowColor = palette.secondary;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 2;
  ctx.strokeText(cleanTitle, cx, cy - 10);

  const subSize = Math.max(15, Math.round(minDim * 0.026));
  ctx.font = `700 ${subSize}px monospace`;
  ctx.fillStyle = palette.secondary;
  ctx.shadowColor = palette.secondary;
  ctx.shadowBlur = 16;
  ctx.fillText(cleanSub, cx, cy + titleSize * 0.68);
  ctx.restore();
}

export function FreeArtGenerator({ theme, onBackToPlayground }: FreeArtGeneratorProps) {
  const [title, setTitle] = useState('X MAN STUDIO');
  const [subtitle, setSubtitle] = useState('ONLINE CODE EDITOR & COMPILER');
  const [style, setStyle] = useState<ArtStyle>('blade');
  const [ratio, setRatio] = useState<ArtRatio>('16:9');
  const [paletteId, setPaletteId] = useState('theme');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 99999) + 1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const palettes = useMemo<PalettePreset[]>(
    () => [
      {
        id: 'theme',
        label: 'Active Theme',
        bg1: '#050508',
        bg2: theme.surface,
        primary: theme.accent,
        secondary: theme.func,
      },
      {
        id: 'crimson',
        label: 'Crimson Katana',
        bg1: '#060305',
        bg2: '#23060a',
        primary: '#ff1f2d',
        secondary: '#ffd166',
      },
      {
        id: 'cyber',
        label: 'Cyber Cyan',
        bg1: '#03080e',
        bg2: '#072235',
        primary: '#00f0ff',
        secondary: '#ff2bd6',
      },
      {
        id: 'matrix',
        label: 'Matrix Green',
        bg1: '#020704',
        bg2: '#062012',
        primary: '#00ff88',
        secondary: '#9effc8',
      },
      {
        id: 'violet',
        label: 'Void Violet',
        bg1: '#06030d',
        bg2: '#1f0c3a',
        primary: '#b55cff',
        secondary: '#00f0ff',
      },
    ],
    [theme.accent, theme.func, theme.surface]
  );

  const activePalette = palettes.find((p) => p.id === paletteId) ?? palettes[0];
  const dims = getDimensions(ratio);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = dims.w;
    canvas.height = dims.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawArtwork(ctx, dims.w, dims.h, {
      title,
      subtitle,
      style,
      palette: activePalette,
      seed,
    });
  }, [activePalette, dims.h, dims.w, seed, style, subtitle, title]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const safeName = (title.trim() || 'neon-art')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 28);
    link.download = `${safeName}-${style}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section
      className="max-w-[1280px] mx-auto px-4 md:px-8 py-6 md:py-10 min-h-[calc(100vh-8rem)] space-y-6"
      aria-label="Neon Art Studio Page"
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.18em] text-[#ff3b4a] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            100% Free · Works Offline
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.1em] chrome-text">
            Neon Art Studio
          </h1>
          <p className="text-sm text-[#a6aab5] mt-1">
            Create custom neon banners, wallpapers, and profile avatars — export in crisp PNG.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToPlayground}
          className="btn-ref-bar px-4 py-2 text-xs self-start sm:self-center"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Editor
        </button>
      </div>

      {/* Main 2-Column Spacious Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Large Canvas Preview */}
        <div className="lg:col-span-7 border border-white/15 bg-[#07070b] p-3 sm:p-5 flex flex-col items-center justify-center min-h-[300px] sm:min-h-[420px]">
          <canvas
            ref={canvasRef}
            className="w-full h-auto max-h-[520px] object-contain block border border-white/10"
            aria-label="Generated neon artwork preview"
          />
          <div className="w-full flex items-center justify-between pt-3 text-[11px] font-mono-code text-[#8d919e]">
            <span>{dims.w} × {dims.h} px PNG</span>
            <span className="uppercase">{style} style</span>
          </div>
        </div>

        {/* Roomy Controls Panel */}
        <div className="lg:col-span-5 border border-white/15 bg-[#0b0b12] p-5 sm:p-6 space-y-5">
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-display font-bold uppercase tracking-wider text-[#d2d5df]">
                Banner Title
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter your title..."
                className="w-full border border-white/20 bg-[#060609] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-display font-bold uppercase tracking-wider text-[#d2d5df]">
                Subtitle
              </span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Subtitle or tagline..."
                className="w-full border border-white/20 bg-[#060609] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-display font-bold uppercase tracking-wider text-[#d2d5df]">
              Art Style
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
              {(
                [
                  { id: 'blade', label: 'X-Blade' },
                  { id: 'grid', label: 'Cyber Grid' },
                  { id: 'matrix', label: 'Matrix Rain' },
                  { id: 'orb', label: 'Plasma Orb' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`px-3 py-2.5 text-xs font-display font-bold uppercase border transition-colors ${
                    style === s.id
                      ? 'bg-[#e0111f] border-[#ff3341] text-white'
                      : 'bg-[#08080c] border-white/15 text-[#c2c5cf] hover:text-white hover:border-white/40'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-display font-bold uppercase tracking-wider text-[#d2d5df]">
              Color Palette
            </div>
            <div className="grid grid-cols-2 gap-2">
              {palettes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaletteId(p.id)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs border transition-colors ${
                    paletteId === p.id
                      ? 'border-white bg-[#151520] text-white'
                      : 'border-white/15 bg-[#08080c] text-[#b8bcc8] hover:text-white'
                  }`}
                >
                  <span
                    className="w-3 h-3 shrink-0 border border-white/30"
                    style={{
                      background: `linear-gradient(135deg, ${p.primary}, ${p.secondary})`,
                    }}
                  />
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-display font-bold uppercase tracking-wider text-[#d2d5df]">
              Canvas Ratio
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: '16:9', label: '16:9 Banner' },
                  { id: '1:1', label: '1:1 Avatar' },
                  { id: '9:16', label: '9:16 Story' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRatio(r.id)}
                  className={`py-2 px-2 text-xs font-display font-bold border ${
                    ratio === r.id
                      ? 'bg-[#e0111f] border-[#ff3341] text-white'
                      : 'bg-[#08080c] border-white/15 text-[#c2c5cf] hover:text-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 173)}
              className="btn-ref-bar py-3 text-xs"
            >
              <RefreshCw className="w-4 h-4" />
              Remix Art
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="btn-ref-crimson py-3 text-xs"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
