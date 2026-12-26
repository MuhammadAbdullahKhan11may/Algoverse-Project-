/* C++ / Python / app comparison for the linear queue. Run: node tests/programs.test.mjs <empty work folder> */
import { programSuite } from '../../shared/testing/runPrograms.mjs';
import { OPERATIONS } from '../linearQueueCatalog.js';

const { add, run } = programSuite(OPERATIONS, process.argv[2]);
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
const fit = (a, removed = 0) => ({ capacity: Math.max(a.length + removed, 1), removed });

for (const [a, r] of [[[], 0], [[], 2], [[7], 0], [[10, 20, 30], 2], [[-5, 0, -999, 999], 1], [A20, 0]]) add('traversal', 'frontToRear', a, fit(a, r));
for (const [a, target, r] of [[[], 5, 0], [[5], 5, 0], [[5], 9, 1], [[12, 7, 25, 7, 31], 12, 0], [[12, 7, 25, 7, 31], 7, 2], [[12, 7, 25, 7, 31], 31, 3], [[12, 7, 25, 7, 31], 99, 0], [[-5, 0, 3], 0, 0], [A20, 37, 0]]) add('searching', 'linear', a, { target, ...fit(a, r) });
for (const v of ['bubble', 'selection', 'insertion']) for (const order of ['asc', 'desc']) {
  for (const [a, r] of [[[], 0], [[7], 0], [[2, 1], 1], [[3, 3, 1, 2, 3], 0], [[-5, 0, 7, -999, 999], 2], [[1, 2, 3, 4, 5], 0], [[5, 4, 3, 2, 1], 0], [A20, 0]]) add('sorting', v, a, fit(a, r), order);
}
for (const [a, value, capacity, removed] of [[[], 5, 1, 0], [[], 5, 3, 3], [[7], -3, 1, 0], [[7], -3, 2, 1], [[10, 20, 30], 40, 6, 1], [[1, 2], 9, 5, 3], [[1, 2, 3], 4, 3, 0], [A20, 1, 20, 0], [A20.slice(1), -999, 20, 0]]) add('insertion', 'enqueue', a, { value, capacity, removed });
for (const [a, capacity, removed] of [[[], 4, 0], [[], 4, 4], [[7], 1, 0], [[7], 3, 2], [[4, 9], 2, 0], [[10, 20, 30, 40], 6, 2], [[-5, 0], 5, 0], [A20, 20, 0]]) add('deletion', 'dequeue', a, { capacity, removed });
await run();
