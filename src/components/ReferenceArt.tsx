import { useEffect, useState } from 'react';
import { Code2 } from 'lucide-react';
import heroBanner from '../assets/images/banner_hero_crimson_1798422056049.jpg';
import clawsBanner from '../assets/images/banner_claws_steel_1798422057275.jpg';
import duoBanner from '../assets/images/banner_duo_tactical_1798422056265.jpg';
import flyerBanner from '../assets/images/banner_flyer_xhero_1798422056524.jpg';

export type ReferencePanel = 'hero' | 'claws' | 'duo' | 'flyer' | 'avatar';

interface PanelConfig {
  src: string;
  alt: string;
  position: string;
  motion: string;
}

const PANELS: Record<ReferencePanel, PanelConfig> = {
  hero: {
    src: heroBanner,
    alt: 'Crimson armored tactical hero holding a steel blade against dark obsidian smoke',
    position: 'object-[78%_center]',
    motion: 'animate-char-breathe',
  },
  claws: {
    src: clawsBanner,
    alt: 'Crimson masked hero with crossed chrome claws sparking in obsidian darkness',
    position: 'object-[22%_center]',
    motion: 'animate-char-claws',
  },
  duo: {
    src: duoBanner,
    alt: 'Monochrome silver and crimson armored tactical duo side by side',
    position: 'object-[74%_20%]',
    motion: 'animate-char-breathe',
  },
  flyer: {
    src: flyerBanner,
    alt: 'Masked aerial hero flying at supersonic speed with crimson and silver trails',
    position: 'object-center',
    motion: 'animate-char-glide',
  },
  avatar: {
    src: heroBanner,
    alt: 'X Man Studio emblem',
    position: 'object-[79%_22%]',
    motion: '',
  },
};

interface ReferenceArtProps {
  panel: ReferencePanel;
  className?: string;
  animated?: boolean;
}

export function ReferenceArt({ panel, className = '', animated = true }: ReferenceArtProps) {
  const [failed, setFailed] = useState(false);
  const config = PANELS[panel];

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#2a0408] via-[#0c0c10] to-[#060608] flex items-center justify-center ${className}`}
        aria-label={config.alt}
      >
        <Code2 className="w-10 h-10 text-[#e0111f]/70" />
      </div>
    );
  }

  return (
    <img
      src={config.src}
      alt={config.alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      draggable={false}
      className={`w-full h-full object-cover select-none ${config.position} ${
        animated ? config.motion : ''
      } ${className}`}
    />
  );
}

interface BannerVoidTextProps {
  side: 'left' | 'right';
  eyebrow: string;
  phrases: string[];
  accent?: string;
}

/**
 * Renders sleek animated cycling typography strictly inside the empty dark space
 * beside a banner character — never overlapping the character's face or body.
 */
export function BannerVoidText({
  side,
  eyebrow,
  phrases,
  accent = '#ff2b3a',
}: BannerVoidTextProps) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % phrases.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [phrases.length]);

  const posClass =
    side === 'left'
      ? 'left-4 sm:left-6 items-start text-left max-w-[44%]'
      : 'right-4 sm:right-6 items-end text-right max-w-[48%]';

  return (
    <div
      className={`absolute top-1/2 -translate-y-1/2 ${posClass} z-10 flex flex-col gap-1.5 pointer-events-none select-none`}
    >
      <div className="font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.26em] text-[#ff4455]/90">
        {eyebrow}
      </div>

      <div
        key={idx}
        className="animate-void-text font-display text-sm sm:text-xl font-black uppercase chrome-text leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
      >
        {phrases[idx]}
      </div>

      <div
        className="h-[2px] w-16 sm:w-24"
        style={{
          background:
            side === 'left'
              ? `linear-gradient(90deg, ${accent}, rgba(255,255,255,0.65), transparent)`
              : `linear-gradient(270deg, ${accent}, rgba(255,255,255,0.65), transparent)`,
        }}
      />

      <div className="flex items-center gap-1.5 mt-0.5">
        {phrases.map((p, i) => (
          <span
            key={p}
            className="h-[2px] transition-all duration-300"
            style={{
              width: i === idx ? '18px' : '6px',
              backgroundColor: i === idx ? accent : 'rgba(255,255,255,0.28)',
            }}
          />
        ))}
      </div>
    </div>
  );
}
