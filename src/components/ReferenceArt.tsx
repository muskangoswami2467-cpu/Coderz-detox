import { useState } from 'react';
import { Code2 } from 'lucide-react';

export type ReferencePanel = 'hero' | 'claws' | 'duo' | 'flyer' | 'avatar';

interface PanelConfig {
  src: string;
  alt: string;
  position: string;
}

const PANELS: Record<ReferencePanel, PanelConfig> = {
  hero: {
    src: '/src/assets/images/banner_hero_crimson_1798422056049.jpg',
    alt: 'Crimson armored tactical hero holding a steel blade against dark obsidian smoke',
    position: 'object-[78%_center]',
  },
  claws: {
    src: '/src/assets/images/banner_claws_steel_1798422057275.jpg',
    alt: 'Crimson masked hero with crossed chrome claws sparking in obsidian darkness',
    position: 'object-[22%_center]',
  },
  duo: {
    src: '/src/assets/images/banner_duo_tactical_1798422056265.jpg',
    alt: 'Monochrome silver and crimson armored tactical duo side by side',
    position: 'object-[74%_20%]',
  },
  flyer: {
    src: '/src/assets/images/banner_flyer_xhero_1798422056524.jpg',
    alt: 'Masked aerial hero flying at supersonic speed with crimson and silver trails',
    position: 'object-center',
  },
  avatar: {
    src: '/src/assets/images/banner_hero_crimson_1798422056049.jpg',
    alt: 'Coder Gaurav Goswami studio emblem',
    position: 'object-[79%_22%]',
  },
};

interface ReferenceArtProps {
  panel: ReferencePanel;
  className?: string;
}

export function ReferenceArt({ panel, className = '' }: ReferenceArtProps) {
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
      className={`w-full h-full object-cover select-none ${config.position} ${className}`}
    />
  );
}
