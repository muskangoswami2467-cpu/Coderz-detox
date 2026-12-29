import { useEffect, useMemo, useState } from 'react';
import { Check, Palette, Search, X } from 'lucide-react';
import {
  COMPILER_THEMES,
  THEME_CATEGORIES,
  type CompilerTheme,
  type ThemeCategory,
} from '../data/themes';

interface ThemePickerPopupProps {
  activeTheme: CompilerTheme;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTheme: (theme: CompilerTheme) => void;
}

export function ThemePickerPopup({
  activeTheme,
  open,
  onOpenChange,
  onSelectTheme,
}: ThemePickerPopupProps) {
  const [category, setCategory] = useState<'All' | ThemeCategory>('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPILER_THEMES.filter((t) => {
      const catOk = category === 'All' || t.category === category;
      const qOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, query]);

  const handlePick = (theme: CompilerTheme) => {
    onSelectTheme(theme);
    onOpenChange(false);
  };

  return (
    <>
      {/* Small Floating Side Trigger */}
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label={`Open neon themes (${COMPILER_THEMES.length})`}
        title={`Themes: ${activeTheme.name}`}
        className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1.5 px-2 py-2.5 bg-[#0b0b10]/95 border border-r-0 border-white/25 backdrop-blur-md text-white transition-transform duration-150 hover:-translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff1f2d]"
        style={{
          borderColor: activeTheme.accent,
          boxShadow: `-4px 0 18px ${activeTheme.glow}`,
        }}
      >
        <Palette className="w-4 h-4" style={{ color: activeTheme.accent }} />
        <span
          className="w-2 h-2 rounded-full border border-white/40"
          style={{
            backgroundColor: activeTheme.accent,
            boxShadow: `0 0 8px ${activeTheme.accent}`,
          }}
        />
        <span className="font-display text-[9px] font-bold uppercase tracking-[0.16em] text-[#e6e8f0] [writing-mode:vertical-rl] rotate-180 leading-none">
          Theme
        </span>
      </button>

      {/* Compact Auto-Closing Theme Picker Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Choose Neon Theme"
          onClick={() => onOpenChange(false)}
        >
          <div
            className="w-full max-w-xl max-h-[82vh] flex flex-col border bg-[#09090d] overflow-hidden shadow-[0_0_48px_rgba(0,0,0,0.85)]"
            style={{
              borderColor: activeTheme.accent,
              boxShadow: `0 0 36px ${activeTheme.glow}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/15 bg-[#0e0e15] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Palette className="w-4 h-4 shrink-0" style={{ color: activeTheme.accent }} />
                <div className="min-w-0">
                  <h2 className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-white truncate">
                    Neon Themes ({COMPILER_THEMES.length})
                  </h2>
                  <p className="text-[11px] text-[#9a9ea9] truncate">
                    Active: {activeTheme.name} — tap any theme to apply
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close theme picker"
                className="p-1.5 border border-white/15 bg-[#08080c] text-[#b4b8c4] hover:text-white hover:border-white/40 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Categories */}
            <div className="px-4 py-3 border-b border-white/10 bg-[#0b0b10] space-y-2.5 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8c909d] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search theme (Crimson, Matrix, Tokyo...)"
                  className="w-full border border-white/20 bg-[#060609] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {THEME_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider whitespace-nowrap shrink-0 border transition-colors ${
                        active
                          ? 'bg-[#e0111f] border-[#ff3341] text-white'
                          : 'bg-[#08080c] border-white/15 text-[#c2c5cf] hover:text-white hover:border-white/40'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Theme Grid */}
            <div className="p-3 sm:p-4 overflow-y-auto flex-1">
              {filtered.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-xs text-[#9ea2ae]">No themes matched &ldquo;{query}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCategory('All');
                    }}
                    className="btn-ref-bar px-3 py-1.5 text-[11px]"
                  >
                    Show All Themes
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filtered.map((theme) => {
                    const isSelected = theme.id === activeTheme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => handlePick(theme)}
                        className="group text-left border px-2.5 py-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff1f2d]"
                        style={{
                          backgroundColor: theme.surface,
                          borderColor: isSelected ? theme.accent : 'rgba(255,255,255,0.14)',
                          boxShadow: isSelected ? `0 0 14px ${theme.glow}` : 'none',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <div className="flex items-center gap-1">
                            {[theme.accent, theme.string, theme.func].map((hex, i) => (
                              <span
                                key={i}
                                className="w-2.5 h-2.5 block border border-white/25"
                                style={{
                                  backgroundColor: hex,
                                  boxShadow: `0 0 5px ${hex}`,
                                }}
                              />
                            ))}
                          </div>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
                          )}
                        </div>
                        <div className="font-display text-[11px] font-bold tracking-wide text-white truncate">
                          {theme.name}
                        </div>
                        <div className="text-[10px] text-[#8d919e] truncate">
                          {theme.category}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
