import { useMemo, useRef, useState, type KeyboardEvent, type UIEvent } from 'react';
import type { CompilerTheme } from '../data/themes';
import type { LanguageId } from '../data/languages';
import { tokenizeCode, type TokenKind } from '../utils/highlighter';

export type NeonGlowLevel = 'off' | 'subtle' | 'vivid' | 'overdrive';

interface CodeEditorProps {
  code: string;
  onChange: (next: string) => void;
  language: LanguageId;
  theme: CompilerTheme;
  fontSize: number;
  wordWrap: boolean;
  glowLevel: NeonGlowLevel;
  onRunShortcut: () => void;
}

const GLOW_STRENGTH: Record<NeonGlowLevel, string> = {
  off: 'none',
  subtle: '0 0 6px',
  vivid: '0 0 11px',
  overdrive: '0 0 17px',
};

function colorForToken(kind: TokenKind, theme: CompilerTheme): string {
  switch (kind) {
    case 'keyword':
      return theme.keyword;
    case 'string':
      return theme.string;
    case 'comment':
      return theme.comment;
    case 'number':
      return theme.number;
    case 'func':
      return theme.func;
    case 'type':
      return theme.type;
    case 'operator':
      return theme.operator;
    case 'tag':
      return theme.tag;
    default:
      return theme.text;
  }
}

export function CodeEditor({
  code,
  onChange,
  language,
  theme,
  fontSize,
  wordWrap,
  glowLevel,
  onRunShortcut,
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [activeLine, setActiveLine] = useState(1);

  const tokens = useMemo(() => tokenizeCode(code, language), [code, language]);
  const lineCount = useMemo(() => code.split('\n').length, [code]);

  const updateActiveLine = () => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const line = el.value.slice(0, pos).split('\n').length;
    setActiveLine(line);
  };

  const handleScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = target.scrollTop;
      preRef.current.scrollLeft = target.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = target.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent = '  ';
      const next = code.slice(0, start) + indent + code.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + indent.length;
        }
      });
    }
  };

  const glowRadius = GLOW_STRENGTH[glowLevel];
  const lineHeightPx = Math.round(fontSize * 1.62);

  return (
    <div
      className="relative flex flex-1 min-h-[380px] h-full overflow-hidden font-mono-code"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        boxShadow:
          glowLevel === 'off'
            ? 'none'
            : `inset 0 0 ${glowLevel === 'overdrive' ? 42 : glowLevel === 'vivid' ? 28 : 16}px ${theme.glow}22`,
      }}
    >
      {/* Line numbers gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="shrink-0 select-none overflow-hidden py-4 pl-3 pr-3 text-right tabular-nums border-r"
        style={{
          width: `${Math.max(3, String(lineCount).length + 1)}ch`,
          minWidth: '48px',
          backgroundColor: theme.surface,
          borderColor: 'rgba(255,255,255,0.08)',
          color: theme.gutter,
          fontSize: `${fontSize}px`,
          lineHeight: `${lineHeightPx}px`,
        }}
      >
        {Array.from({ length: lineCount }, (_, idx) => {
          const num = idx + 1;
          const isCurrent = num === activeLine;
          return (
            <div
              key={num}
              style={{
                color: isCurrent ? theme.accent : theme.gutter,
                textShadow: isCurrent && glowLevel !== 'off' ? `${glowRadius} ${theme.accent}` : 'none',
              }}
            >
              {num}
            </div>
          );
        })}
      </div>

      {/* Editor layered area */}
      <div className="relative flex-1 overflow-hidden">
        {/* Highlighted code backdrop */}
        <pre
          ref={preRef}
          aria-hidden="true"
          className={`pointer-events-none m-0 h-full w-full overflow-hidden p-4 ${
            wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
          }`}
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: `${lineHeightPx}px`,
            fontFamily: 'var(--font-mono)',
            tabSize: 2,
          }}
        >
          <code>
            {tokens.map((tok, i) => {
              const color = colorForToken(tok.kind, theme);
              const useGlow =
                glowLevel !== 'off' &&
                tok.kind !== 'plain' &&
                tok.kind !== 'comment';
              return (
                <span
                  key={i}
                  style={{
                    color,
                    fontStyle: tok.kind === 'comment' ? 'italic' : 'normal',
                    textShadow: useGlow ? `${glowRadius} ${color}` : 'none',
                  }}
                >
                  {tok.value}
                </span>
              );
            })}
            {'\n'}
          </code>
        </pre>

        {/* Transparent interactive textarea */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => {
            onChange(e.target.value);
            updateActiveLine();
          }}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onClick={updateActiveLine}
          onKeyUp={updateActiveLine}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="Code editor"
          className={`absolute inset-0 h-full w-full resize-none bg-transparent p-4 outline-none focus-visible:ring-1 focus-visible:ring-inset ${
            wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
          }`}
          style={{
            color: 'transparent',
            caretColor: theme.accent,
            fontSize: `${fontSize}px`,
            lineHeight: `${lineHeightPx}px`,
            fontFamily: 'var(--font-mono)',
            tabSize: 2,
            overflow: 'auto',
          }}
        />
      </div>
    </div>
  );
}
