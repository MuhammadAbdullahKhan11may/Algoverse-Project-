/*
 * Compiles and runs the C++ programs the workspace shows, runs the matching Python programs,
 * and compares both outputs with the output the app displays.
 * Run: node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
 * Each program is built three times: /W4 /permissive- /std:c++17; the same with
 * AddressSanitizer; and with leakcheck.h, which reports heap blocks that were never freed.
 */
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OPERATIONS } from '../stackCatalog.js';

const dir = process.argv[2] && path.resolve(process.argv[2]);
if (!dir) throw new Error('Pass a work folder.');
const VCVARS = 'C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\VC\\Auxiliary\\Build\\vcvars64.bat';
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];

const cases = [];
const add = (op, variant, values, params = {}, order = undefined) => {
  const spec = OPERATIONS[op];
  const [cpp, py] = ['cpp', 'python'].map((lang) => spec.code(lang, variant, values, params, order).text);
  cases.push({ op, tag: `${op} ${variant} ${order ?? ''} [${values}] ${JSON.stringify(params)}`, cpp, py, want: spec.states(variant, values, params, order).at(-1).output });
};
for (const a of [[], [7], [10, 20, 30], [-5, 0, -999, 999], A20]) add('traversal', 'topDown', a);
for (const [a, target] of [[[], 5], [[5], 5], [[5], 9], [[12, 7, 25, 7, 31], 31], [[12, 7, 25, 7, 31], 7], [[12, 7, 25, 7, 31], 12], [[12, 7, 25, 7, 31], 99], [[-5, 0, 3], 0], [A20, 42]]) add('searching', 'linear', a, { target });
for (const v of ['bubble', 'insertion', 'merge']) for (const order of ['asc', 'desc']) {
  for (const a of [[], [7], [2, 1], [3, 3, 1, 2, 3], [-5, 0, 7, -999, 999], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], A20]) add('sorting', v, a, {}, order);
}
for (const [a, value] of [[[], 5], [[7], -3], [[10, 20, 30], 40], [[1, 2], 0], [A20, -999]]) add('insertion', 'push', a, { value });
for (const a of [[], [7], [4, 9], [10, 20, 30, 40], A20]) add('deletion', 'pop', a);

// Not shown in the app: the same class under 100,000 mixed operations, checked against a vector, then sorted.
const shown = cases.length;
const cls = OPERATIONS.sorting.code('cpp', 'merge', [], {}, 'asc').text.split('int main() {')[0];
const pyCls = OPERATIONS.sorting.code('python', 'merge', [], {}, 'asc').text.split('values = []\ns = ')[0];
cases.push({
  op: 'stress', tag: 'stress: 100,000 operations', want: 'ok',
  cpp: `${cls}int main() {
    LinkedStack s;
    vector<int> model;
    unsigned int seed = 7;
    for (int i = 0; i < 100000; i++) {
        seed = seed * 1103515245u + 12345u;
        unsigned int r = (seed >> 16) % 1000u;
        if (model.empty() || r < 505u) {
            s.push(static_cast<int>(r));
            model.push_back(static_cast<int>(r));
        } else {
            if (s.pop() != model.back()) return 1;
            model.pop_back();
        }
        if (i % 20000 == 0) {
            s.clear();
            model.clear();
        }
    }
    s.sort();
    size_t n = 0;
    for (Node* node = s.top; node != nullptr; node = node->next) {
        n++;
        if (node->next != nullptr && node->data < node->next->data) return 2;
    }
    if (n != model.size()) return 3;
    cout << "ok" << endl;
    return 0;
}`,
  py: `${pyCls}
import random
random.seed(7)
s, model = LinkedStack(), []
for i in range(100000):
    if not model or random.random() < 0.505:
        s.push(i % 1000)
        model.append(i % 1000)
    else:
        assert s.pop() == model.pop()
    if i % 20000 == 0:
        s, model = LinkedStack(), []
s.sort()
node, out = s.top, []
while node is not None:
    out.append(node.data)
    node = node.next
assert out == sorted(model, reverse=True)
print("ok")`,
});
// Control: the same program with the delete removed must be reported as leaking.
const control = cases.findIndex((c) => c.op === 'searching' && c.cpp.includes('int target = 99'));
const broken = cases[control].cpp.replace(/^ *delete old;.*$/m, '');
if (broken === cases[control].cpp) throw new Error('The control program was not changed.');

const name = (i) => `p${String(i).padStart(3, '0')}`;
const KINDS = { plain: '', asan: '/fsanitize=address', leak: '/FI leakcheck.h' };
for (const k of Object.keys(KINDS)) mkdirSync(path.join(dir, k), { recursive: true });
cases.forEach((c, i) => Object.keys(KINDS).forEach((k) => writeFileSync(path.join(dir, k, `${name(i)}.cpp`), `${c.cpp}\n`)));
writeFileSync(path.join(dir, 'leak', `${name(cases.length)}.cpp`), broken);
copyFileSync(fileURLToPath(new URL('./leakcheck.h', import.meta.url)), path.join(dir, 'leak', 'leakcheck.h'));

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
const warnings = Object.fromEntries(Object.keys(KINDS).map((k) => [k, read(k, 'compile.log').split(/\r?\n/).filter((l) => /(warning|error) [A-Z]+\d+/.test(l) && !/C5072/.test(l))])); // C5072 only suggests debug info for ASan reports
let passed = 0; let compiled = 0; let asanRuns = 0; let reports = 0; let leakFree = 0;
cases.forEach((c, i) => {
  const n = name(i);
  const py = spawnSync('python', ['-I', '-c', c.py], { encoding: 'utf8', timeout: 30000 });
  const want = norm(c.want);
  if (existsSync(path.join(dir, 'plain', `${n}.exe`))) compiled += 1;
  if (read('asan', `${n}.out`) !== null) asanRuns += 1;
  if (/AddressSanitizer/.test(read('asan', `${n}.err`) ?? '')) reports += 1;
  if (read('leak', `${n}.err`) === 'live=0') leakFree += 1;
  const clean = Object.keys(KINDS).every((k) => norm(read(k, `${n}.out`)) === want && read(k, `${n}.err`) === (k === 'leak' ? 'live=0' : '') && norm(read(k, `${n}.code`)) === '0');
  if (clean && py.status === 0 && norm(py.stdout) === want) passed += 1;
  else console.log(`FAIL ${c.tag}\n  app    ${want}\n  C++    ${norm(read('plain', `${n}.out`))} (exit ${norm(read('plain', `${n}.code`))})\n  ASan   ${norm(read('asan', `${n}.out`))} ${norm(read('asan', `${n}.err`)).slice(0, 200)}\n  leak   ${read('leak', `${n}.err`)}\n  Python ${norm(py.stdout)} ${py.stderr}`);
});
const controlLeak = Number(/live=(\d+)/.exec(read('leak', `${name(cases.length)}.err`) ?? '')?.[1] ?? 0);
const all = Object.values(warnings).flat();
all.slice(0, 10).forEach((w) => console.log(w));
console.log(`${norm(read('plain', 'version.txt')).split('\n')[0]}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`${cases.length} programs (${Object.keys(OPERATIONS).map((op) => `${op} ${cases.filter((c) => c.op === op).length}`).join(', ')}, stress ${cases.length - shown}); compiled ${compiled}; warnings ${Object.entries(warnings).map(([k, w]) => `${w.length} (${k})`).join(', ')}`);
console.log(`ASan runs ${asanRuns}, reports ${reports}; leak-free ${leakFree}, control without delete leaks ${controlLeak} nodes`);
console.log(`C++ = Python = app: ${passed} passed, ${cases.length - passed} failed`);
process.exit(passed === cases.length && !all.length && controlLeak > 0 ? 0 : 1);
