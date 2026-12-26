/*
 * Compiles and runs the C++ programs of all techniques for both heap types, runs the matching
 * Python programs, and compares both with the output of the app, which contains the heap array
 * after Build Heap and after the operation. Uses the runner of the queue module.
 * Run: node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
 */
import { OPERATIONS } from '../heapCatalog.js';
import { programSuite } from '../../../queues/shared/testing/runPrograms.mjs';

const { add, run } = programSuite(OPERATIONS, process.argv[2]);
const FULL = [0, -500, 500, -999, -250, 250, 999, -750, 0, 125, 750, -7, 7, -300, 500];

Object.entries(OPERATIONS).forEach(([op, spec]) => Object.entries(spec.variants).forEach(([variant, v]) => {
  const cases = (v.samples ?? spec.samples).map(([, { values, ...params }]) => [values, params]);
  cases.push([FULL, { target: 500, value: 500 }], [FULL.slice(0, 14), { target: -7, value: -7 }], [[5, 9], { target: 9, value: 9 }]);
  cases.forEach(([values, params]) => (v.choice ? ['max', 'min'] : [undefined]).forEach((kind) => add(op, variant, values, params, kind)));
}));
await run();
