/*
 * Compiles and runs the C++ programs a queue workspace shows, runs the matching Python
 * programs, and compares both with the output the app displays. Windows, MSVC and Python.
 * Every program is built twice: /W4 /permissive- /std:c++17, and the same with AddressSanitizer.
 *
 *   const { add, run } = programSuite(OPERATIONS, workFolder);  add(op, variant, values, params, order);  await run();
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const VCVARS = 'C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\VC\\Auxiliary\\Build\\vcvars64.bat';
const KINDS = { plain: '', asan: '/fsanitize=address' };
// Runs every pNNN.py in the current folder, each in its own namespace, inside one Python process:
// starting Python once per program would take most of the time on a busy computer.
const PY_RUNNER = `import contextlib, glob, io, json, traceback
results = {}
for file in sorted(glob.glob("p*.py")):
    out = io.StringIO()
    error = ""
    with contextlib.redirect_stdout(out):
        try:
            exec(compile(open(file, encoding="utf-8").read(), file, "exec"), {"__name__": "__main__"})
        except BaseException:
            error = traceback.format_exc()
    results[file[:4]] = [out.getvalue(), error]
print(json.dumps(results))
`;
const norm = (t) => (t ?? '<none>').replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();
const name = (i) => `p${String(i).padStart(3, '0')}`;

export function programSuite(operations, folder) {
  if (!folder) throw new Error('Pass an empty work folder.');
  const dir = path.resolve(folder);
  const cases = [];
  const add = (op, variant, values, params, order) => {
    const spec = operations[op];
    const [cpp, py] = ['cpp', 'python'].map((lang) => spec.code(lang, variant, values, params, order).text);
    cases.push({ op, tag: `${op} ${variant} ${order ?? ''} [${values}] ${JSON.stringify(params)}`, cpp, py, want: norm(spec.states(variant, values, params, order).at(-1).output) });
  };
  /* A program that is not shown in the app, with the output it must print. */
  const addRaw = (tag, cpp, py, want) => cases.push({ op: 'extra', tag, cpp, py, want: norm(want) });

  const cmd = (file, lines) => {
    writeFileSync(file, ['@echo off', `call "${VCVARS}" >nul 2>nul`, 'cd /d "%~dp0"', ...lines].join('\r\n'));
    return new Promise((done) => { spawn('cmd', ['/c', file], { stdio: 'ignore' }).on('close', done); });
  };
  const read = (k, f) => (existsSync(path.join(dir, k, f)) ? readFileSync(path.join(dir, k, f), 'utf8') : null);

  async function run() {
    const t0 = Date.now();
    for (const k of Object.keys(KINDS)) mkdirSync(path.join(dir, k), { recursive: true });
    cases.forEach((c, i) => Object.keys(KINDS).forEach((k) => writeFileSync(path.join(dir, k, `${name(i)}.cpp`), `${c.cpp}\n`)));
    mkdirSync(path.join(dir, 'python'), { recursive: true });
    cases.forEach((c, i) => writeFileSync(path.join(dir, 'python', `${name(i)}.py`), `${c.py}\n`));
    const python = spawnSync('python', ['-I', '-c', PY_RUNNER], { cwd: path.join(dir, 'python'), encoding: 'utf8', timeout: 120000 });
    if (python.status !== 0) throw new Error(`Python did not finish: ${python.error ?? python.stderr}`);
    const pyResults = JSON.parse(python.stdout);
    // Compile each kind once (parallel inside cl), then link and run in two groups per kind.
    for (const [k, flag] of Object.entries(KINDS)) await cmd(path.join(dir, k, 'compile.cmd'), [`cl /nologo /c /MP4 /EHsc /W4 /permissive- /std:c++17 ${flag} p*.cpp > compile.log 2>&1`, 'cl 2> version.txt']);
    await Promise.all(Object.keys(KINDS).flatMap((k) => ['0 2 4 6 8', '1 3 5 7 9'].map((digits, g) => cmd(path.join(dir, k, `run${g}.cmd`), [
      `for %%d in (${digits}) do for %%f in (p*%%d.obj) do (link /nologo %%f /OUT:%%~nf.exe >> link${g}.log 2>&1 & .\\%%~nf.exe > %%~nf.out 2> %%~nf.err & call echo %%^errorlevel%%> %%~nf.code)`,
    ]))));

    // C5072 only suggests debug information for AddressSanitizer reports.
    const warnings = Object.keys(KINDS).map((k) => read(k, 'compile.log').split(/\r?\n/).filter((l) => /(warning|error) [A-Z]+\d+/.test(l) && !/C5072/.test(l)));
    let passed = 0; let compiled = 0; let asanRuns = 0; let reports = 0;
    cases.forEach((c, i) => {
      const n = name(i);
      const [pyOut, pyError] = pyResults[n];
      if (existsSync(path.join(dir, 'plain', `${n}.exe`))) compiled += 1;
      if (read('asan', `${n}.out`) !== null) asanRuns += 1;
      if (/AddressSanitizer/.test(read('asan', `${n}.err`) ?? '')) reports += 1;
      const clean = Object.keys(KINDS).every((k) => norm(read(k, `${n}.out`)) === c.want && read(k, `${n}.err`) === '' && norm(read(k, `${n}.code`)) === '0');
      if (clean && !pyError && norm(pyOut) === c.want) passed += 1;
      else console.log(`FAIL ${c.tag}\n  app    ${c.want}\n  C++    ${norm(read('plain', `${n}.out`))} (exit ${norm(read('plain', `${n}.code`))})\n  ASan   ${norm(read('asan', `${n}.out`))} ${norm(read('asan', `${n}.err`)).slice(0, 200)}\n  Python ${norm(pyOut)} ${pyError}`);
    });
    warnings.flat().slice(0, 10).forEach((w) => console.log(w));
    const groups = [...new Set(cases.map((c) => c.op))].map((op) => `${op} ${cases.filter((c) => c.op === op).length}`);
    console.log(`${norm(read('plain', 'version.txt')).split('\n')[0]}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    console.log(`${cases.length} programs (${groups.join(', ')}); compiled ${compiled}; warnings ${warnings[0].length} (/W4), ${warnings[1].length} (ASan build)`);
    console.log(`ASan runs ${asanRuns}, reports ${reports}; C++ = Python = app: ${passed} passed, ${cases.length - passed} failed`);
    process.exit(passed === cases.length && !warnings.flat().length ? 0 : 1);
  }
  return { add, addRaw, run };
}
