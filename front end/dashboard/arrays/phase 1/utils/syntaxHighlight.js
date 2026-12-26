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
