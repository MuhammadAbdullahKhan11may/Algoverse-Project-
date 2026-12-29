/*
 * The hash function of the tables. The user may replace the key in it by an integer expression:
 *
 *   h(key) = (expression) mod m        e.g. key * 3 + 1
 *
 * The final mod m always stays, so every index is valid. The text is read by the small parser
 * below into a tree of plain objects, and the tree is walked to calculate an index or to write
 * the C++ and Python code. The text itself is never executed.
 *
 *   sum      = product { ("+" | "-") product }
 *   product  = factor { ("*" | "%") factor }        after % only m or a positive number
 *   factor   = [ "-" ] ( number | "key" | "m" | "(" sum ")" )
 *
 * % is never negative here, in the C++ program (its mod function) and in Python.
 */
export const BUILT_IN_TEXT = 'key';
export const MAX_LENGTH = 60; // characters without spaces
export const MAX_NUMBER = 9999;
const KEY_LIMIT = 999; // keys go from -999 to 999
const CAPACITIES = Array.from({ length: 22 }, (_, i) => i + 2); // 2 … 23, as in techniques.js
const INT_MAX = 2147483647;
const FORMAT = `Use key, m, whole numbers up to ${MAX_NUMBER}, + - * % and parentheses, for example key * 3 + 1.`;

class HashError extends Error {}
const stop = (message) => { throw new HashError(message); };
const at = (token) => `at character ${token.pos + 1}`;
const mod = (a, b) => ((a % b) + b) % b;

function tokenize(text) {
  const tokens = [];
  const pattern = /\s+|\d+(?:\.\d*)?|\.\d+|[A-Za-z_]\w*|\*\*|[^\s]/gy;
  for (const match of text.matchAll(pattern)) {
    const [value] = match;
    const token = { value, pos: match.index };
    if (!value.trim()) continue;
    if (/[.]/.test(value)) stop(`"${value}" ${at(token)} is not allowed: only whole numbers can be used. ${FORMAT}`);
    if (/^\d/.test(value)) {
      if (Number(value) > MAX_NUMBER) stop(`The number ${value.length > 12 ? `${value.slice(0, 12)}…` : value} ${at(token)} is too large. The largest allowed is ${MAX_NUMBER}.`);
      tokens.push({ ...token, type: 'number', value: String(Number(value)) });
    } else if (value === 'key' || value === 'm') tokens.push({ ...token, type: 'name' });
    else if (/^[A-Za-z_]/.test(value)) {
      const shown = value.length > 20 ? `${value.slice(0, 20)}…` : value;
      stop(['key', 'm'].includes(value.toLowerCase()) ? `Write "${value.toLowerCase()}" in small letters, not "${value}".` : `"${shown}" ${at(token)} is not known. ${FORMAT}`);
    } else if ('+-*%()'.includes(value)) tokens.push({ ...token, type: value });
    else stop(`"${value}" ${at(token)} is not allowed. ${FORMAT}`);
  }
  return tokens;
}

function parse(tokens) {
  let next = 0;
  const peek = () => tokens[next]?.type;
  const missing = () => {
    const token = tokens[next];
    if (!token) stop(`The expression ends too early, after "${tokens[next - 1].value}". A key, m, a number or ( is missing.`);
    stop(`A key, m, a number or ( is expected ${at(token)}, not "${token.value}".`);
  };
  const primary = () => {
    const token = tokens[next];
    if (token?.type === 'number') { next += 1; return { type: 'number', value: Number(token.value) }; }
    if (token?.type === 'name') { next += 1; return { type: token.value }; }
    if (token?.type !== '(') missing();
    next += 1;
    const inside = sum();
    if (!tokens[next]) stop(`The ( ${at(token)} is never closed.`);
    if (peek() !== ')') unexpected();
    next += 1;
    return inside;
  };
  const factor = () => {
    if (peek() !== '-') return primary();
    next += 1;
    return { type: 'neg', arg: primary() };
  };
  const product = () => {
    let left = factor();
    while (peek() === '*' || peek() === '%') {
      const operator = tokens[next];
      next += 1;
      const token = tokens[next];
      if (operator.type === '%' && token && !(token.type === 'number' && Number(token.value) > 0) && token.value !== 'm') {
        stop(`After % ${at(operator)} only m or a number from 1 to ${MAX_NUMBER} is allowed, so the divisor can never be 0 or negative.`);
      }
      left = { type: operator.type, left, right: factor() };
    }
    return left;
  };
  function sum() {
    let left = product();
    while (peek() === '+' || peek() === '-') {
      const { type } = tokens[next];
      next += 1;
      left = { type, left, right: product() };
    }
    return left;
  }
  function unexpected() {
    const token = tokens[next];
    if (token.type === ')') stop(`The ) ${at(token)} has no opening (.`);
    stop(`An operator is missing before "${token.value}" ${at(token)}. Write a product with *, for example 2 * key.`);
  }
  const tree = sum();
  if (tokens[next]) unexpected();
  return tree;
}

/* The text with uniform spaces. A minus sign stays next to what it negates. */
const tidy = (tokens) => tokens.map(({ type, value }, i) => {
  const before = tokens[i - 1]?.type;
  const sign = type === '-' && (before === undefined || '+-*%('.includes(before));
  const afterSign = before === '-' && (i === 1 || '+-*%('.includes(tokens[i - 2].type));
  return `${i === 0 || before === '(' || type === ')' || (afterSign && !sign) ? '' : ' '}${value}`;
}).join('');

/* Calculates the tree. visit(value) sees every intermediate result. */
function calculate(node, key, m, visit) {
  let value;
  if (node.type === 'number') return node.value;
  if (node.type === 'key') return key;
  if (node.type === 'm') return m;
  if (node.type === 'neg') value = -calculate(node.arg, key, m, visit);
  else {
    const a = calculate(node.left, key, m, visit);
    const b = calculate(node.right, key, m, visit);
    value = node.type === '+' ? a + b : node.type === '-' ? a - b : node.type === '*' ? a * b : mod(a, b);
  }
  value += 0; // no -0
  visit?.(value, node);
  return value;
}

const LEVEL = { '+': 1, '-': 1, '*': 2, '%': 2 };
/* The expression as source code. In C++, % becomes the function mod. */
function source(node, lang) {
  if (node.type === 'number') return String(node.value);
  if (node.type === 'key') return 'key';
  if (node.type === 'm') return 'CAPACITY';
  const wrap = (child, level) => {
    const text = source(child, lang);
    const own = child.type === 'neg' ? 0 : lang === 'cpp' && child.type === '%' ? 9 : LEVEL[child.type] ?? 9;
    return own < level ? `(${text})` : text;
  };
  if (node.type === 'neg') return `-${wrap(node.arg, 3)}`;
  if (node.type === '%' && lang === 'cpp') return `mod(${source(node.left, lang)}, ${source(node.right, lang)})`;
  return `${wrap(node.left, LEVEL[node.type])} ${node.type} ${wrap(node.right, LEVEL[node.type] + 1)}`;
}

const BUILT_IN = {
  text: BUILT_IN_TEXT,
  builtIn: true,
  index: mod,
  formula: (m) => `((key % ${m}) + ${m}) % ${m}`,
  calc: (key, m) => `h(${key}) = ((${key} % ${m}) + ${m}) % ${m} = ${mod(key, m)}`,
  value: (key) => key,
};

function build(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') stop(`Enter the hash function, or ${BUILT_IN_TEXT} for the built-in one.`);
  const length = text.replace(/\s/g, '').length;
  if (length > MAX_LENGTH) stop(`The hash function has ${length} characters without spaces. The maximum is ${MAX_LENGTH}.`);
  const tokens = tokenize(text);
  const tree = parse(tokens);
  if (tree.type === 'key') return BUILT_IN;
  if (!tokens.some((t) => t.value === 'key')) stop('The hash function must contain key. Without it, every key would get the same index.');
  const sizes = tokens.some((t) => t.value === 'm') ? CAPACITIES : [2];
  for (const m of sizes) {
    for (let key = -KEY_LIMIT; key <= KEY_LIMIT; key += 1) {
      calculate(tree, key, m, (value) => {
        if (!(Math.abs(value) <= INT_MAX)) stop(`For key ${key} a result is larger than a 32-bit integer can hold, so the C++ program would overflow. Use smaller numbers.`);
      });
    }
  }
  const clean = tidy(tokens);
  const written = (key, m) => tokens.map((t) => (t.value === 'm' ? { ...t, value: String(m) }
    : t.value === 'key' && key !== null ? { ...t, value: key < 0 ? `(${key})` : String(key) } : t));
  const value = (key, m) => calculate(tree, key, m);
  return {
    text: clean,
    builtIn: false,
    index: (key, m) => mod(value(key, m), m),
    value,
    formula: (m) => `(${tidy(written(null, m))}) mod ${m}`,
    calc: (key, m) => `h(${key}) = (${tidy(written(key, m))}) mod ${m} = ${value(key, m)} mod ${m} = ${mod(value(key, m), m)}`,
    cpp: source(tree, 'cpp'),
    python: source(tree, 'python'),
  };
}

const known = new Map();
/* Returns { fn } or { error }. fn: text, builtIn, index(key, m), value(key, m), formula(m), calc(key, m), cpp, python. */
export function readHashFunction(raw = BUILT_IN_TEXT) {
  const id = String(raw);
  if (!known.has(id)) {
    let result;
    try { result = { fn: build(raw) }; } catch (e) {
      if (!(e instanceof HashError)) throw e;
      result = { error: e.message };
    }
    if (known.size > 60) known.clear();
    known.set(id, result);
  }
  return known.get(id);
}

/* The function of a text that has already been checked. */
export const hashFunction = (text) => {
  const { fn, error } = readHashFunction(text);
  if (error) throw new Error(error);
  return fn;
};
