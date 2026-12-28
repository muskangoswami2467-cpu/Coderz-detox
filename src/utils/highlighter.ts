import type { LanguageId } from '../data/languages';

export type TokenKind =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'func'
  | 'type'
  | 'operator'
  | 'tag';

export interface HighlightToken {
  kind: TokenKind;
  value: string;
}

const KEYWORD_SETS: Record<string, Set<string>> = {
  common: new Set([
    'if', 'else', 'elif', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue',
    'return', 'try', 'catch', 'finally', 'throw', 'throws', 'except', 'raise', 'new', 'delete',
    'class', 'struct', 'interface', 'enum', 'extends', 'implements', 'import', 'export', 'from',
    'package', 'namespace', 'using', 'public', 'private', 'protected', 'static', 'final', 'const',
    'let', 'var', 'function', 'def', 'fn', 'func', 'async', 'await', 'yield', 'lambda', 'in', 'of',
    'as', 'is', 'not', 'and', 'or', 'true', 'false', 'null', 'nil', 'None', 'True', 'False', 'void',
    'this', 'super', 'self', 'match', 'mut', 'pub', 'use', 'mod', 'where', 'echo', 'puts', 'end',
    'do', 'then', 'fi', 'done', 'foreach', 'range', 'type', 'typedef', 'sizeof', 'include',
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'CREATE', 'TABLE', 'UPDATE', 'SET',
    'DELETE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'ON', 'GROUP', 'BY', 'ORDER', 'ASC', 'DESC',
    'LIMIT', 'PRIMARY', 'KEY', 'AS', 'AND', 'OR', 'NOT', 'NULL', 'COUNT', 'SUM', 'AVG', 'MAX', 'MIN',
    'select', 'from', 'where', 'insert', 'into', 'values', 'create', 'table', 'update', 'set',
    'join', 'order', 'by', 'asc', 'desc', 'limit', 'primary', 'key',
    'media', 'keyframes', 'supports', 'important',
  ]),
};

const TYPE_WORDS = new Set([
  'int', 'long', 'short', 'float', 'double', 'char', 'bool', 'boolean', 'byte', 'string', 'String',
  'number', 'object', 'Array', 'Arrays', 'List', 'Vec', 'Map', 'Set', 'HashMap', 'Object', 'System',
  'Math', 'Console', 'console', 'document', 'window', 'INT', 'VARCHAR', 'TEXT', 'DATE', 'BOOLEAN',
  'i32', 'i64', 'u32', 'u64', 'f32', 'f64', 'usize', 'str', 'std', 'vector', 'cout', 'cin', 'endl',
  'fmt', 'main', 'Main', 'CodeProject', 'Theme', 'Promise', 'Error',
]);

function isIdentStart(ch: string): boolean {
  return /[A-Za-z_$]/.test(ch);
}

function isIdentPart(ch: string): boolean {
  return /[A-Za-z0-9_$-]/.test(ch);
}

export function tokenizeCode(code: string, language: LanguageId): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  const len = code.length;
  let i = 0;

  const isHashCommentLang =
    language === 'python' || language === 'ruby' || language === 'bash' || language === 'php';
  const isSql = language === 'sql';
  const isHtml = language === 'html';
  const isCss = language === 'css';

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1] ?? '';

    // HTML comments <!-- -->
    if ((isHtml || isCss) && ch === '<' && code.slice(i, i + 4) === '<!--') {
      const end = code.indexOf('-->', i + 4);
      const sliceEnd = end === -1 ? len : end + 3;
      tokens.push({ kind: 'comment', value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // Line comment //
    if (ch === '/' && next === '/' && !isCss && !isSql) {
      const end = code.indexOf('\n', i + 2);
      const sliceEnd = end === -1 ? len : end;
      tokens.push({ kind: 'comment', value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // Block comment /* */
    if (ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      const sliceEnd = end === -1 ? len : end + 2;
      tokens.push({ kind: 'comment', value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // SQL line comment --
    if (isSql && ch === '-' && next === '-') {
      const end = code.indexOf('\n', i + 2);
      const sliceEnd = end === -1 ? len : end;
      tokens.push({ kind: 'comment', value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // Hash comment
    if (isHashCommentLang && ch === '#') {
      const end = code.indexOf('\n', i + 1);
      const sliceEnd = end === -1 ? len : end;
      tokens.push({ kind: 'comment', value: code.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // C/C++ preprocessor #include
    if ((language === 'c' || language === 'cpp') && ch === '#') {
      let j = i + 1;
      while (j < len && /[A-Za-z_]/.test(code[j])) j++;
      tokens.push({ kind: 'keyword', value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Strings: ', ", `
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (code[j] === '\\') {
          j += 2;
          continue;
        }
        if (code[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ kind: 'string', value: code.slice(i, j) });
      i = j;
      continue;
    }

    // HTML tag opening / closing <div, </div, <!DOCTYPE
    if (isHtml && ch === '<' && (/[A-Za-z!/]/.test(next))) {
      let j = i + 1;
      if (code[j] === '/' || code[j] === '!') j += 1;
      while (j < len && /[A-Za-z0-9-]/.test(code[j])) j += 1;
      tokens.push({ kind: 'tag', value: code.slice(i, j) });
      i = j;
      continue;
    }

    // CSS hex colors (#ff1f2d) or ID selectors
    if ((isCss || isHtml) && ch === '#' && /[0-9A-Fa-f]{3,8}/.test(code.slice(i + 1, i + 9))) {
      let j = i + 1;
      while (j < len && /[0-9A-Fa-f]/.test(code[j])) j += 1;
      tokens.push({ kind: 'number', value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[0-9._xXa-fA-F]/.test(code[j])) j += 1;
      if (isCss || isHtml) {
        while (j < len && /[a-z%]/.test(code[j])) j += 1;
      }
      tokens.push({ kind: 'number', value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Identifiers & keywords
    if (isIdentStart(ch)) {
      let j = i + 1;
      while (j < len && (isCss ? isIdentPart(code[j]) : /[A-Za-z0-9_$]/.test(code[j]))) {
        j += 1;
      }
      const word = code.slice(i, j);
      let after = j;
      while (after < len && code[after] === ' ') after += 1;

      if (KEYWORD_SETS.common.has(word)) {
        tokens.push({ kind: 'keyword', value: word });
      } else if (TYPE_WORDS.has(word)) {
        tokens.push({ kind: 'type', value: word });
      } else if (code[after] === '(') {
        tokens.push({ kind: 'func', value: word });
      } else if ((isCss || isHtml) && code[after] === ':' && !/^\s/.test(word)) {
        tokens.push({ kind: 'tag', value: word });
      } else {
        tokens.push({ kind: 'plain', value: word });
      }
      i = j;
      continue;
    }

    // Operators / punctuation
    if (/[=+\-*/%<>!&|?:~^]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[=+\-*/%<>!&|?:~^]/.test(code[j]) && j - i < 3) j += 1;
      tokens.push({ kind: 'operator', value: code.slice(i, j) });
      i = j;
      continue;
    }

    // Plain chars (batch consecutive plain whitespace/punctuation for speed)
    let j = i + 1;
    while (
      j < len &&
      !/[A-Za-z0-9_$"'`/<>#\-=+\-*/%<>!&|?:~^]/.test(code[j])
    ) {
      j += 1;
    }
    tokens.push({ kind: 'plain', value: code.slice(i, j) });
    i = j;
  }

  return tokens;
}
