import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  COMPILER_THEMES,
  THEME_CATEGORIES,
  type CompilerTheme,
  type ThemeCategory,
} from '../data/themes';
import { ReferenceArt } from './ReferenceArt';

interface ThemeGalleryProps {
  activeThemeId: string;
  onSelectTheme: (theme: CompilerTheme) => void;
}

export function ThemeGallery({ activeThemeId, onSelectTheme }: ThemeGalleryProps) {
  const [category, setCategory] = useState<'All' | ThemeCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPILER_THEMES.filter((t) => {
      const catOk = category === 'All' || t.category === category;
      const qOk = !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, query]);

  return (
    <section id="themes" className="relative py-16 md:py-20 grunge-surface border-t border-white/10">
      <div className="max-w-[1380px] mx-auto px-4 md:px-8">
        {/* Banner Header echoing the Claws Deadpool panel */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch border border-white/15 bg-[#070709] overflow-hidden mb-10">
          <div className="relative lg:col-span-4 min-h-[220px] bg-black overflow-hidden">
            <ReferenceArt panel="claws" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/25 to-[#070709]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-transparent to-transparent lg:hidden" />
          </div>

          <div className="relative lg:col-span-8 flex flex-col justify-center p-6 md:p-10">
            <div className="text-xs text-[#a1a5b2] tracking-wider mb-2">
              {COMPILER_THEMES.length} Live Themes · Instant Syntax & Glow Switching
            </div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold uppercase tracking-wider chrome-text mb-3">
              Compiler Neon Themes
            </h2>
            <p className="text-sm md:text-base text-[#b5b8c4] max-w-2xl mb-6">
              Pick any of the {COMPILER_THEMES.length} custom neon color schemes below. Every keyword, string, function, gutter, and glow updates across the editor instantly.
            </p>

            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#8c909d] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 56 themes (e.g. Crimson, Matrix, Tokyo)..."
                  className="w-full border border-white/20 bg-[#0d0d12] pl-9 pr-3 py-2 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {THEME_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#e0111f] border-[#ff3341] text-white'
                    : 'bg-[#0d0d12] border-white/15 text-[#c2c5cf] hover:border-white/50 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Theme Grid */}
        {filtered.length === 0 ? (
          <div className="border border-white/15 bg-[#0b0b0f] p-10 text-center">
            <p className="text-sm text-[#a6aab5] mb-3">No themes matched "{query}".</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="btn-ref-bar px-4 py-2 text-xs"
            >
              Show All {COMPILER_THEMES.length} Themes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filtered.map((theme) => {
              const isSelected = theme.id === activeThemeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme)}
                  className="group text-left border transition-all duration-150 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff1f2d]"
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: isSelected ? theme.accent : 'rgba(255,255,255,0.14)',
                    boxShadow: isSelected ? `0 0 22px ${theme.glow}` : 'none',
                  }}
                >
                  {/* Mini neon code preview */}
                  <div
                    className="p-3 font-mono-code text-[11px] leading-relaxed border-b"
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: 'rgba(255,255,255,0.08)',
                    }}
                  >
                    <div>
                      <span style={{ color: theme.keyword, textShadow: `0 0 8px ${theme.keyword}` }}>
                        const
                      </span>{' '}
                      <span style={{ color: theme.type }}>theme</span>{' '}
                      <span style={{ color: theme.operator }}>=</span>{' '}
                      <span style={{ color: theme.string, textShadow: `0 0 8px ${theme.string}` }}>
                        "{theme.name}"
                      </span>
                    </div>
                    <div>
                      <span style={{ color: theme.func, textShadow: `0 0 8px ${theme.func}` }}>
                        runCode
                      </span>
                      <span style={{ color: theme.text }}>(</span>
                      <span style={{ color: theme.number }}>56</span>
                      <span style={{ color: theme.text }}>);</span>{' '}
                      <span style={{ color: theme.comment }}>// neon</span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold tracking-wide text-white truncate">
                        {theme.name}
                      </div>
                      <div className="text-[11px] text-[#9296a3] truncate">{theme.category}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[theme.accent, theme.string, theme.func].map((hex, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 block border border-white/25"
                          style={{ backgroundColor: hex, boxShadow: `0 0 6px ${hex}` }}
                        />
                      ))}
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 ml-1" style={{ color: theme.accent }} />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
