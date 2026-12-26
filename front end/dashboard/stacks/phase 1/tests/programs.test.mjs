/*
 * Compiles and runs the C++ programs the workspace shows, runs the matching Python programs,
 * and compares both outputs with the output the app displays.
 * Run: node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
 * Each program is built twice: /W4 /permissive- /std:c++17, and the same with AddressSanitizer.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { OPERATIONS } from '../stackCatalog.js';

const dir = process.argv[2] && path.resolve(process.argv[2]);
if (!dir) throw new Error('Pass a work folder.');
const VCVARS = 'C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\VC\\Auxiliary\\Build\\vcvars64.bat';
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];

const cases = [];
const add = (op, variant, values, params, order) => {
  const spec = OPERATIONS[op];
  const [cpp, py] = ['cpp', 'python'].map((lang) => spec.code(lang, variant, values, params, order).text);
  cases.push({ op, tag: `${op} ${variant} ${order ?? ''} [${values}] ${JSON.stringify(params)}`, cpp, py, want: spec.states(variant, values, params, order).at(-1).output });
};
for (const a of [[], [7], [10, 20, 30], [-5, 0, -999, 999], A20]) add('traversal', 'topDown', a, { capacity: Math.max(a.length, 5) });
for (const [a, t] of [[[], 5], [[5], 5], [[5], 9], [[12, 7, 25, 7, 31], 31], [[12, 7, 25, 7, 31], 7], [[12, 7, 25, 7, 31], 12], [[12, 7, 25, 7, 31], 99], [[-5, 0, 3], 0], [A20, 42]]) {
  add('searching', 'linear', a, { target: t, capacity: Math.max(a.length, 1) });
}
for (const v of ['bubble', 'selection', 'insertion']) for (const order of ['asc', 'desc']) {
  for (const a of [[], [7], [2, 1], [3, 3, 1, 2, 3], [-5, 0, 7, -999, 999], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], A20]) add('sorting', v, a, { capacity: Math.max(a.length, 1) }, order);
}
for (const [a, value, capacity] of [[[], 5, 1], [[7], -3, 1], [[10, 20, 30], 40, 6], [[1, 2, 3], 4, 3], [[1, 2], 0, 3], [A20, 1, 20], [A20.slice(1), -999, 20]]) add('insertion', 'push', a, { value, capacity });
for (const [a, capacity] of [[[], 4], [[7], 1], [[4, 9], 2], [[10, 20, 30, 40], 6], [[-5, 0], 5], [A20, 20]]) add('deletion', 'pop', a, { capacity });

const name = (i) => `p${String(i).padStart(3, '0')}`;
const KINDS = { plain: '', asan: '/fsanitize=address' };
for (const k of Object.keys(KINDS)) mkdirSync(path.join(dir, k), { recursive: true });
cases.forEach((c, i) => Object.keys(KINDS).forEach((k) => writeFileSync(path.join(dir, k, `${name(i)}.cpp`), `${c.cpp}\n`)));

// Compile each kind once (parallel inside cl), then link and run in two groups per kind.
const cmd = (file, lines) => {
  writeFileSync(file, ['@echo off', `call "${VCVARS}" >nul 2>nul`, 'cd /d "%~dp0"', ...lines].join('\r\n'));
  return new Promise((done) => { spawn('cmd', ['/c', file], { stdio: 'ignore' }).on('close', done); });
};
const t0 = Date.now();
for (const [k, flag] of Object.entries(KINDS)) await cmd(path.join(dir, k, 'compile.cmd'), [`cl /nologo /c /MP4 /EHsc /W4 /permissive- /std:c++17 ${flag} p*.cpp > compile.log 2>&1`, 'cl 2> version.txt']);
await Promise.all(Object.keys(KINDS).flatMap((k) => ['0 2 4 6 8', '1 3 5 7 9'].map((digits, g) => cmd(path.join(dir, k, `run${g}.cmd`), [
  `for %%d in (${digits}) do for %%f in (p*%%d.obj) do (link /nologo %%f /OUT:%%~nf.exe >> link${g}.log 2>&1 & .\\%%~nf.exe > %%~nf.out 2> %%~nf.err & call echo %%^errorlevel%%> %%~nf.code)`,
]))));

const read = (k, f) => (existsSync(path.join(dir, k, f)) ? readFileSync(path.join(dir, k, f), 'utf8') : null);
const norm = (t) => (t ?? '<none>').replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();
const warnings = Object.keys(KINDS).map((k) => read(k, 'compile.log').split(/\r?\n/).filter((l) => /(warning|error) [A-Z]+\d+/.test(l) && !/C5072/.test(l))); // C5072 only suggests debug info for ASan reports
let passed = 0; let compiled = 0; let asanRuns = 0; let reports = 0;
cases.forEach((c, i) => {
  const n = name(i);
  const py = spawnSync('python', ['-I', '-c', c.py], { encoding: 'utf8', timeout: 10000 });
  const want = norm(c.want);
  if (existsSync(path.join(dir, 'plain', `${n}.exe`))) compiled += 1;
  if (read('asan', `${n}.out`) !== null) asanRuns += 1;
  if (/AddressSanitizer/.test(read('asan', `${n}.err`) ?? '')) reports += 1;
  const clean = Object.keys(KINDS).every((k) => norm(read(k, `${n}.out`)) === want && read(k, `${n}.err`) === '' && norm(read(k, `${n}.code`)) === '0');
  if (clean && py.status === 0 && norm(py.stdout) === want) passed += 1;
  else console.log(`FAIL ${c.tag}\n  app    ${want}\n  C++    ${norm(read('plain', `${n}.out`))} (exit ${norm(read('plain', `${n}.code`))})\n  ASan   ${norm(read('asan', `${n}.out`))} ${norm(read('asan', `${n}.err`)).slice(0, 200)}\n  Python ${norm(py.stdout)} ${py.stderr}`);
});
warnings.flat().slice(0, 10).forEach((w) => console.log(w));
console.log(`${norm(read('plain', 'version.txt')).split('\n')[0]}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`${cases.length} programs (${Object.keys(OPERATIONS).map((op) => `${op} ${cases.filter((c) => c.op === op).length}`).join(', ')}); compiled ${compiled}; warnings ${warnings[0].length} (/W4), ${warnings[1].length} (ASan build)`);
console.log(`ASan runs ${asanRuns}, reports ${reports}; C++ = Python = app: ${passed} passed, ${cases.length - passed} failed`);
process.exit(passed === cases.length && !warnings.flat().length ? 0 : 1);
