import { useState } from 'react';
import { Trash2, Download, FolderOpen, Plus, Search } from 'lucide-react';
import { getLanguageConfig } from '../data/languages';
import type { SavedSnippet } from '../data/snippets';
import { ReferenceArt, BannerVoidText } from './ReferenceArt';

interface SnippetsSectionProps {
  snippets: SavedSnippet[];
  onLoadSnippet: (snippet: SavedSnippet) => void;
  onDeleteSnippet: (id: string) => void;
  onSaveCurrent: (title: string) => void;
  onDownloadSnippet: (snippet: SavedSnippet) => void;
}

export function SnippetsSection({
  snippets,
  onLoadSnippet,
  onDeleteSnippet,
  onSaveCurrent,
  onDownloadSnippet,
}: SnippetsSectionProps) {
  const [title, setTitle] = useState('');
  const [query, setQuery] = useState('');

  const filtered = snippets.filter((s) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.language.toLowerCase().includes(q)
    );
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    onSaveCurrent(cleaned);
    setTitle('');
  };

  return (
    <section id="snippets" className="relative py-16 md:py-20 grunge-surface border-t border-white/10">
      <div className="max-w-[1380px] mx-auto px-4 md:px-8">
        {/* Banner Header echoing the Duo Deadpool panel */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch border border-white/15 bg-[#070709] overflow-hidden mb-10">
          <div className="lg:col-span-7 flex flex-col justify-center p-6 md:p-10">
            <div className="text-xs text-[#a1a5b2] tracking-wider mb-2">
              Local Vault · {snippets.length} Saved {snippets.length === 1 ? 'Snippet' : 'Snippets'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold uppercase tracking-wider chrome-text mb-3">
              Saved Code Vault
            </h2>
            <p className="text-sm md:text-base text-[#b5b8c4] max-w-xl mb-6">
              Save your current editor program directly in your browser so you can reopen, tweak, or download your scripts anytime.
            </p>

            <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Name your current code snippet..."
                className="flex-1 min-w-0 border border-white/20 bg-[#0d0d12] px-3 py-2 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
              />
              <button
                type="submit"
                disabled={!title.trim()}
                className="btn-ref-crimson px-4 py-2 text-xs whitespace-nowrap shrink-0 disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5" />
                Save Current Code
              </button>
            </form>
          </div>

          <div className="relative lg:col-span-5 min-h-[220px] bg-black overflow-hidden">
            <ReferenceArt panel="duo" className="w-full h-full object-cover" />
            <BannerVoidText
              side="left"
              eyebrow="Code Vault"
              phrases={['Save Snippets', 'Instant Load', 'Local Backup']}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070709] via-black/25 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-transparent to-transparent lg:hidden" />
          </div>
        </div>

        {/* Search */}
        {snippets.length > 0 && (
          <div className="relative max-w-md mb-5">
            <Search className="w-4 h-4 text-[#8c909d] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter saved snippets..."
              className="w-full border border-white/15 bg-[#0b0b10] pl-9 pr-3 py-2 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
            />
          </div>
        )}

        {/* Snippet List */}
        {filtered.length === 0 ? (
          <div className="border border-white/15 bg-[#0b0b0f] p-10 text-center">
            <p className="text-sm text-[#a6aab5]">
              {snippets.length === 0
                ? 'Your code vault is empty. Save your current editor code above to build your library.'
                : `No snippets matched "${query}".`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((snip) => {
              const lang = getLanguageConfig(snip.language);
              return (
                <article
                  key={snip.id}
                  className="border border-white/15 bg-[#0c0c11] flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-[#101016]">
                      <div className="min-w-0">
                        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white truncate">
                          {snip.title}
                        </h3>
                        <div className="text-[11px] text-[#9498a5] mt-0.5 tabular-nums">
                          {lang.name} · {snip.updatedAt}
                        </div>
                      </div>
                      <span
                        className="w-2.5 h-2.5 shrink-0"
                        style={{
                          backgroundColor: lang.neonColor,
                          boxShadow: `0 0 8px ${lang.neonColor}`,
                        }}
                      />
                    </div>
                    <pre className="p-3.5 text-[11px] font-mono-code text-[#c9ccd6] overflow-hidden max-h-[120px] whitespace-pre-wrap bg-[#07070a]">
                      {snip.code.slice(0, 260)}
                    </pre>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-t border-white/10 bg-[#0d0d13]">
                    <button
                      type="button"
                      onClick={() => onLoadSnippet(snip)}
                      className="btn-ref-bar px-3 py-1.5 text-[11px]"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Load
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDownloadSnippet(snip)}
                        aria-label={`Download ${snip.title}`}
                        className="p-2 border border-white/15 text-[#c2c5cf] hover:text-white hover:border-white/50 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSnippet(snip.id)}
                        aria-label={`Delete ${snip.title}`}
                        className="p-2 border border-white/15 text-[#ff5a67] hover:bg-[#e0111f] hover:text-white hover:border-[#ff1f2d] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
