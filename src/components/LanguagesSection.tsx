import { ArrowUpRight } from 'lucide-react';
import { LANGUAGES, type LanguageId } from '../data/languages';
import { ReferenceArt } from './ReferenceArt';

interface LanguagesSectionProps {
  activeLanguageId: LanguageId;
  onSelectLanguage: (id: LanguageId) => void;
}

export function LanguagesSection({
  activeLanguageId,
  onSelectLanguage,
}: LanguagesSectionProps) {
  return (
    <section id="languages" className="relative py-16 md:py-20 bg-[#08080b] border-t border-white/10">
      <div className="max-w-[1380px] mx-auto px-4 md:px-8">
        {/* Banner Header echoing the Action Deadpool panel */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch border border-white/15 bg-[#060608] overflow-hidden mb-10">
          <div className="lg:col-span-8 flex flex-col justify-center p-6 md:p-10 order-2 lg:order-1">
            <div className="text-xs text-[#a1a5b2] tracking-wider mb-2">
              {LANGUAGES.length} Supported Languages · Browser Preview & AI Runtime
            </div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold uppercase tracking-wider chrome-text mb-3">
              Multi-Language Code Runner
            </h2>
            <p className="text-sm md:text-base text-[#b5b8c4] max-w-2xl">
              HTML, CSS, JavaScript, and TypeScript run directly inside a live sandboxed browser frame. Java, Python, C++, C, Go, Rust, PHP, Ruby, SQL, and Bash execute through our AI compiler runtime with realistic stdout, errors, and stdin support.
            </p>
          </div>

          <div className="relative lg:col-span-4 min-h-[220px] bg-black overflow-hidden order-1 lg:order-2">
            <ReferenceArt panel="flyer" />
            <div className="absolute inset-0 bg-gradient-to-l from-transparent via-black/30 to-[#060608]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-transparent lg:hidden" />
          </div>
        </div>

        {/* Languages Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {LANGUAGES.map((lang) => {
            const active = lang.id === activeLanguageId;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onSelectLanguage(lang.id)}
                className={`group text-left p-4 border transition-all duration-150 flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-[#14090c] border-[#ff1f2d]'
                    : 'bg-[#0d0d12] border-white/12 hover:border-white/45 hover:bg-[#121218]'
                }`}
                style={{
                  boxShadow: active ? '0 0 22px rgba(224, 17, 31, 0.28)' : 'none',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="w-2.5 h-2.5 inline-block shrink-0"
                        style={{
                          backgroundColor: lang.neonColor,
                          boxShadow: `0 0 8px ${lang.neonColor}`,
                        }}
                      />
                      <span className="font-display text-sm font-bold text-white uppercase tracking-wide">
                        {lang.name}
                      </span>
                    </div>
                    <p className="text-xs text-[#9ea2ae] leading-relaxed">{lang.tagline}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#7c808e] group-hover:text-white transition-colors shrink-0" />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#8d919e] pt-2 border-t border-white/8 tabular-nums">
                  <span className="font-mono-code">.{lang.extension}</span>
                  <span>{lang.runtimeLabel}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
