/* Minimal tokenizer for the short C++ / Python programs shown in the code viewer. */
const KEYWORDS = {
  cpp: new Set(['for', 'return', 'using', 'namespace', 'if', 'else', 'while', 'break', 'true', 'false']),
  python: new Set(['for', 'in', 'return', 'if', 'else', 'while', 'def', 'break', 'not', 'and', 'True', 'False']),
};
const TYPES = { cpp: new Set(['int', 'void', 'bool', 'vector']), python: new Set() };
const BUILTINS = {
  cpp: new Set(['cout', 'endl', 'std', 'main', 'swap']),
  python: new Set(['print', 'range', 'len']),
};

const TOKEN = /("(?:[^"\\]|\\.)*")|(\b\d+\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_\d"])/g;

export function tokenizeLine(line, language) {
  const commentMark = language === 'cpp' ? '//' : '#';
  if (language === 'cpp' && line.trimStart().startsWith('#')) {
    const [directive, ...rest] = line.split(' ');
    return [
      { type: 'pre', text: directive },
      { type: 'str', text: rest.length ? ` ${rest.join(' ')}` : '' },
    ];
  }

  // split off a trailing comment (ignoring markers inside strings)
  let code = line;
  let comment = '';
  let inString = false;
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === '"' && line[i - 1] !== '\\') inString = !inString;
    if (!inString && line.startsWith(commentMark, i)) {
      code = line.slice(0, i);
      comment = line.slice(i);
      break;
    }
  }

  const tokens = [];
  for (const match of code.matchAll(TOKEN)) {
    const [text, str, num, word] = match;
    let type = 'plain';
    if (str) type = 'str';
    else if (num) type = 'num';
    else if (word) {
      if (KEYWORDS[language].has(word)) type = 'kw';
      else if (TYPES[language].has(word)) type = 'type';
      else if (BUILTINS[language].has(word)) type = 'fn';
    }
    tokens.push({ type, text });
  }
  if (comment) tokens.push({ type: 'comment', text: comment });
  return tokens;
}

/* What fits on one line of the narrowest code panel, in characters. */
const FITS = 28;

/* Can the line break before character i of `line`? In code: before a member access, after an opening bracket, a comma
   or ::. In a string: before a {placeholder}. */
function canBreak(line, i, inString) {
  const before = line[i - 1];
  const next = line[i];
  if (inString) return next === '{' && before !== '{' && before !== '"';
  if (next === '.') return /[\w)\]]/.test(before) && /[A-Za-z_]/.test(line[i + 1] ?? '');
  if (next === '-' && line[i + 1] === '>') return true;
  if (before === '(' || before === '[') return next !== ')' && next !== ']';
  return before === ',' || (before === ':' && line[i - 2] === ':');
}

/* Lines wrap at the spaces between tokens. A piece without such a space that is too long for the panel would run past its
   edge, so its tokens are split into `parts`, between which the line may break, and are marked `long`. */
export function splitLongPieces(tokens) {
  const line = tokens.map((token) => token.text).join('');
  const start = line.length - line.trimStart().length + 2; // where a continued line begins (see .code__text)
  const inString = tokens.flatMap((token) => Array(token.text.length).fill(token.type === 'str'));
  const isGap = (i) => i >= line.length || (/\s/.test(line[i]) && !inString[i]);
  const long = [];
  for (let i = 0, from = 0; i <= line.length; i += 1) {
    if (isGap(i)) {
      if (start + i - from > FITS) long.push(...Array(i - from).fill(true), false);
      else long.push(...Array(i - from + 1).fill(false));
      from = i + 1;
    }
  }
  let at = 0;
  return tokens.map((token) => {
    const from = at;
    at += token.text.length;
    if (!long.slice(from, at).includes(true)) return { ...token, parts: [token.text] };
    const parts = [''];
    for (let i = from; i < at; i += 1) {
      if (i > 0 && long[i] && long[i - 1] && canBreak(line, i, inString[i] && inString[i - 1])) parts.push('');
      parts[parts.length - 1] += line[i];
    }
    return { ...token, parts, long: true };
  });
}
