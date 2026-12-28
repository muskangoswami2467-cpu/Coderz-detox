import { X, Play, RotateCcw } from 'lucide-react';
import type { NeonGlowLevel } from './CodeEditor';

interface SettingsModalProps {
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  glowLevel: NeonGlowLevel;
  onGlowChange: (level: NeonGlowLevel) => void;
  wordWrap: boolean;
  onWordWrapChange: (wrap: boolean) => void;
  autoSave: boolean;
  onAutoSaveChange: (enabled: boolean) => void;
  onReplayIntro: () => void;
  onResetAllCode: () => void;
  onClose: () => void;
}

export function SettingsModal({
  fontSize,
  onFontSizeChange,
  glowLevel,
  onGlowChange,
  wordWrap,
  onWordWrapChange,
  autoSave,
  onAutoSaveChange,
  onReplayIntro,
  onResetAllCode,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Playground Settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md border border-[#ff1f2d]/60 bg-[#0b0b10] shadow-[0_0_45px_rgba(224,17,31,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/15 bg-[#0e0e14]">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-white">
            Studio Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 text-[#9a9ea9] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <label className="text-xs font-semibold text-[#d2d5df]">Editor Font Size</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onFontSizeChange(Math.max(11, fontSize - 1))}
                className="btn-ref-bar px-2.5 py-1 text-xs"
              >
                A-
              </button>
              <span className="font-mono-code text-xs w-10 text-center tabular-nums text-white">
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={() => onFontSizeChange(Math.min(22, fontSize + 1))}
                className="btn-ref-bar px-2.5 py-1 text-xs"
              >
                A+
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <label className="text-xs font-semibold text-[#d2d5df]">Neon Glow Intensity</label>
            <select
              value={glowLevel}
              onChange={(e) => onGlowChange(e.target.value as NeonGlowLevel)}
              className="border border-white/20 bg-[#07070a] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#ff1f2d]"
            >
              <option value="off">Off</option>
              <option value="subtle">Subtle</option>
              <option value="vivid">Vivid</option>
              <option value="overdrive">Max</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <label className="text-xs font-semibold text-[#d2d5df]">Word Wrap</label>
            <button
              type="button"
              onClick={() => onWordWrapChange(!wordWrap)}
              className={`px-3 py-1.5 text-xs font-display font-bold uppercase border ${
                wordWrap
                  ? 'bg-[#e0111f] border-[#ff3341] text-white'
                  : 'bg-[#07070a] border-white/20 text-[#b5b8c4]'
              }`}
            >
              {wordWrap ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <label className="text-xs font-semibold text-[#d2d5df]">Auto-Save to Local Storage</label>
            <button
              type="button"
              onClick={() => onAutoSaveChange(!autoSave)}
              className={`px-3 py-1.5 text-xs font-display font-bold uppercase border ${
                autoSave
                  ? 'bg-[#e0111f] border-[#ff3341] text-white'
                  : 'bg-[#07070a] border-white/20 text-[#b5b8c4]'
              }`}
            >
              {autoSave ? 'On' : 'Off'}
            </button>
          </div>

          <div className="border-t border-white/12 pt-4 space-y-2">
            <p className="text-[11px] text-[#9ea2ae] leading-relaxed">
              AI Coding Assistant, Python AI fallback, and AI Notes Uploader run securely through the app server using the environment key managed in Settings &gt; Secrets.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayIntro();
              }}
              className="btn-ref-bar px-3.5 py-2 text-xs"
            >
              <Play className="w-3.5 h-3.5" />
              Replay Intro
            </button>
            <button
              type="button"
              onClick={() => {
                onResetAllCode();
                onClose();
              }}
              className="btn-ref-bar px-3.5 py-2 text-xs hover:!bg-[#e0111f]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Templates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
