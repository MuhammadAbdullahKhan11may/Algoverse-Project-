/*
 * Compiles and runs the C++ programs of all techniques, runs the matching Python programs, and
 * compares both with the output of the app. Uses the runner of the queue module.
 * Run: node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
 */
import { OPERATIONS } from '../bstCatalog.js';
import { programSuite } from '../../../queues/shared/testing/runPrograms.mjs';

const { add, run } = programSuite(OPERATIONS, process.argv[2]);
const FIFTEEN = [0, -500, 500, -999, -250, 250, 999, -750, -125, 125, 750, -7, 7, -300, 300];

Object.entries(OPERATIONS).forEach(([op, spec]) => Object.entries(spec.variants).forEach(([variant, v]) => {
  const kinds = v.choice ? v.choice.options.map((o) => o.id) : [undefined];
  const cases = (v.samples ?? spec.samples).map(([, { values, ...params }]) => [values, params]);
  cases.push([FIFTEEN, { target: -125, key: { leaf: 7, one: -125, two: -500 }[variant] ?? 100, parent: 125 }]);
  cases.push([[...FIFTEEN].sort((a, b) => a - b), { target: 999, key: variant === 'leaf' ? 999 : variant === 'root' ? 998 : 0, parent: 999 }]);
  cases.forEach(([keys, params]) => kinds.forEach((kind) => add(op, variant, keys, params, kind)));
}));
await run();
