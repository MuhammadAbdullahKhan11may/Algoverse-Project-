/*
 * Compiles and runs the C++ programs of all techniques, runs the matching Python programs, and
 * compares both with the output of the app: order, tree shape, heights and balance factors.
 * Uses the runner of the queue module.
 * Run: node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
 */
import { OPERATIONS } from '../avlCatalog.js';
import { programSuite } from '../../../queues/shared/testing/runPrograms.mjs';

const { add, run } = programSuite(OPERATIONS, process.argv[2]);
const FIFTEEN = [0, -500, 500, -999, -250, 250, 999, -750, -125, 125, 750, -7, 7, -300, 300];

Object.entries(OPERATIONS).forEach(([op, spec]) => Object.entries(spec.variants).forEach(([variant, v]) => {
  const kinds = v.choice ? v.choice.options.map((o) => o.id) : [undefined];
  const cases = (v.samples ?? spec.samples).map(([, { values, ...params }]) => [values, params]);
  cases.push([FIFTEEN, { target: -125, key: { leaf: 7, one: 750, two: -500, auto: -999 }[variant] ?? 100 }]);
  cases.push([[...FIFTEEN].sort((a, b) => a - b), { target: 999, key: { leaf: 999, one: 750, two: -7, auto: 125, node: 1, root: 2 }[variant] ?? 0 }]);
  cases.push([[...FIFTEEN].sort((a, b) => b - a), { target: 1, key: { leaf: -999, one: 750, two: 300, auto: -300, node: 998, root: -400 }[variant] ?? 0 }]);
  cases.forEach(([keys, params]) => kinds.forEach((kind) => add(op, variant, keys, params, kind)));
}));
await run();
