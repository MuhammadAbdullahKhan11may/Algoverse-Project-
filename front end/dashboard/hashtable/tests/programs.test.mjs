/*
 * Compiles and runs the C++ programs of all three techniques, runs the matching Python programs,
 * and compares both with the output of the app. Uses the runner of the queue module.
 * Run: node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
 */
import { SAMPLES, operationsFor } from '../hashCatalog.js';
import { TECHNIQUES, fittingCapacity } from '../structures/techniques.js';
import { programSuite } from '../../queues/shared/testing/runPrograms.mjs';

const operations = Object.fromEntries(Object.keys(TECHNIQUES).flatMap((id) => Object.entries(operationsFor(id)).map(([op, spec]) => [`${id} ${op}`, spec])));
const { add, run } = programSuite(operations, process.argv[2]);
const TWELVE = [-999, 999, -7, 0, 7, 23, 46, 69, 92, -23, 500, 11]; // many multiples of 23

for (const id of Object.keys(TECHNIQUES)) {
  for (const [op, samples] of Object.entries(SAMPLES)) {
    const variant = Object.keys(operations[`${id} ${op}`].variants)[0];
    const orders = op === 'sorting' ? ['asc', 'desc'] : [undefined];
    const cases = samples.map(([, { values, ...params }]) => [values, params]);
    const params = (keys, capacity, rest) => ({ capacity: fittingCapacity(TECHNIQUES[id], keys, capacity), entryValues: keys.map((k) => k * 10), deleted: [], ...rest });
    cases.push(
      [TWELVE, params(TWELVE, 23, { deleted: [0, 23, 999], target: 92, key: 92, newValue: -1 })],
      [[4], params([4], 2, { target: 5, key: 5, newValue: 50 })],
      [[], params([], 2, { target: 0, key: 0, newValue: 0 })],
      [[1, 2, 3], params([1, 2, 3], 3, { deleted: [1, 2, 3], target: 2, key: 2, newValue: 20 })],
    );
    cases.forEach(([keys, p]) => orders.forEach((order) => add(`${id} ${op}`, variant, keys, p, order)));
  }
}
await run();
