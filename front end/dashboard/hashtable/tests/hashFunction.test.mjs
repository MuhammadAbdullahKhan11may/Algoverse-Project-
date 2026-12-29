/*
 * The custom hash function: what is accepted and rejected, and its results against a separately
 * written evaluator. Run: node tests/hashFunction.test.mjs [random expressions] [seed]
 */
import { MAX_LENGTH, hashFunction, readHashFunction } from '../structures/hashFunction.js';

const RUNS = Number(process.argv[2] ?? 1500);
let seed = Number(process.argv[3] ?? 7);
const rnd = (a, b) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return a + ((seed >>> 8) % (b - a + 1)); };
let checks = 0; let failed = 0;
const ok = (cond, what) => { checks += 1; if (!cond) { failed += 1; if (failed <= 25) console.log(`FAIL ${what}`); } };

// 1. Rejected, with a message that names the problem
const REJECT = [
  ['', /Enter the hash function/], ['   ', /Enter the hash function/], ['5', /must contain key/], ['m + 1', /must contain key/],
  ['key / 2', /"\/" at character 5/], ['key ^ 2', /"\^"/], ['key ** 2', /"\*\*"/], ['key & 3', /"&"/], ['key | 3', /"\|"/], ['key << 2', /"<"/], ['~key', /"~"/],
  ['key * 1.5', /whole numbers/], ['key * .5', /whole numbers/], ['key * 5.', /whole numbers/], ['key + 1e3', /operator is missing|not known/],
  ['2key', /operator is missing/], ['2 key', /operator is missing/], ['key key', /operator is missing/], ['(key)(key)', /operator is missing/], ['key 2', /operator is missing/],
  ['(key + 1', /never closed/], ['key + 1)', /no opening/], ['()', /expected/], ['key +', /ends too early/], ['* key', /expected/], ['key + * 2', /expected/], ['+key', /expected/], ['--key', /expected/],
  ['key % 0', /After %/], ['key % -3', /After %/], ['key % key', /After %/], ['key % (m)', /After %/], ['key %', /ends too early/],
  ['Key + 1', /small letters/], ['key * M', /small letters/], ['x + key', /"x" at character 1 is not known/], ['key + n', /not known/],
  ['key * 10000', /too large/], ['key + 99999999999999999999', /too large/], ['key * 9999 * 9999', /32-bit/], ['key * key * key * key', /32-bit/],
  ['key'.padEnd(MAX_LENGTH + 2, '+1'), /characters without spaces/],
  ['alert(1) + key', /not known/], ['key.constructor', /not (known|allowed)|whole/], ['key["x"]', /not allowed/], ['key; key', /not allowed/], ['key = 3', /not allowed/], ['key, 2', /not allowed/],
  ['key + `1`', /not allowed/], ['key + "1"', /not allowed/], ['constructor + key', /not known/], ['__proto__ + key', /not known/], ['key ? 1 : 2', /not allowed/], ['kéy', /not known|not allowed/], ['key × 3', /not allowed/], ['٣ + key', /not allowed/],
];
for (const [text, pattern] of REJECT) {
  const { fn, error } = readHashFunction(text);
  ok(!fn && pattern.test(error ?? ''), `${JSON.stringify(text)} should give ${pattern}, got ${error ?? 'accepted'}`);
}

// 2. Accepted, with the exact index
const ACCEPT = [
  ['key', -3, 7, 4], [' ( key ) ', 10, 7, 3], ['key*3+1', 10, 7, 3], ['key * 3 + 1', -10, 7, 6], ['-key', 3, 7, 4], ['key * 0', -5, 7, 0], ['key - -2', 1, 7, 3],
  ['key % m', -3, 7, 4], ['key % 5 * 2', -3, 7, 4], ['key * key', 999, 23, (999 * 999) % 23], ['(key + m) * 2', 1, 5, 2], ['7 - (key - 2)', 3, 23, 6], ['007 + key', 0, 23, 7],
  ['-(key + 1) % 10', 4, 23, 5], ['key * 2 % 9 % 4', 4, 23, 0], ['m * m - key', 0, 23, 0],
];
for (const [text, key, m, want] of ACCEPT) {
  const { fn, error } = readHashFunction(text);
  ok(fn && Object.is(fn.index(key, m), want), `${text} for ${key}, ${m}: ${error ?? fn.index(key, m)}, expected ${want}`);
}
ok(hashFunction('key').builtIn && hashFunction('((key))').builtIn && !hashFunction('key + 0').builtIn, 'only the key alone is the built-in function');
ok(hashFunction('key*3+-1').text === 'key * 3 + -1' && hashFunction('-( key+m )%5').text === '-(key + m) % 5', 'uniform spaces');
ok(hashFunction('key*3+1').calc(-4, 7) === 'h(-4) = ((-4) * 3 + 1) mod 7 = -11 mod 7 = 3', hashFunction('key*3+1').calc(-4, 7));
ok(hashFunction('key').calc(-3, 7) === 'h(-3) = ((-3 % 7) + 7) % 7 = 4', 'text of the built-in function');
ok(hashFunction('(key + 1) * (m - 2) % 10').cpp === 'mod((key + 1) * (CAPACITY - 2), 10)' && hashFunction('(key + 1) * (m - 2) % 10').python === '(key + 1) * (CAPACITY - 2) % 10', 'generated code');

// 3. Random expressions. The tree is built here, so its value is known without the parser.
const floorMod = (a, b) => a - b * Math.floor(a / b);
function make(depth) {
  const pick = depth ? rnd(0, 7) : rnd(0, 2);
  if (pick <= 0) return ['key', (k) => k];
  if (pick === 1) return ['m', (k, m) => m];
  if (pick === 2) { const n = rnd(0, 40); return [`${n}`, () => n]; }
  const [a, fa] = make(depth - 1);
  if (pick === 3) return [`-(${a})`, (k, m) => -fa(k, m)];
  if (pick === 4) { const n = rnd(1, 30); return rnd(0, 1) ? [`(${a}) % ${n}`, (k, m) => floorMod(fa(k, m), n)] : [`(${a})%m`, (k, m) => floorMod(fa(k, m), m)]; }
  const [b, fb] = make(depth - 1);
  if (pick === 5) return [`(${a}) + (${b})`, (k, m) => fa(k, m) + fb(k, m)];
  if (pick === 6) return [`(${a})-(${b})`, (k, m) => fa(k, m) - fb(k, m)];
  return [`(${a}) * (${b})`, (k, m) => fa(k, m) * fb(k, m)];
}
let accepted = 0;
for (let i = 0; i < RUNS; i += 1) {
  const [text, value] = make(3);
  const { fn, error } = readHashFunction(text);
  if (!fn) { ok(/must contain key|characters|32-bit/.test(error), `${text}: ${error}`); continue; }
  accepted += 1;
  ok(readHashFunction(fn.text).fn?.text === fn.text, `${text}: the tidy text ${fn.text} is stable`);
  for (let j = 0; j < 12; j += 1) {
    const key = rnd(-999, 999); const m = rnd(2, 23);
    const index = fn.index(key, m);
    ok(index === floorMod(value(key, m), m) && index >= 0 && index < m && Number.isInteger(index), `${text} for ${key}, ${m}: ${index}`);
  }
}
ok(accepted > RUNS / 4, `only ${accepted} accepted`);
console.log(`${accepted} random expressions, ${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
