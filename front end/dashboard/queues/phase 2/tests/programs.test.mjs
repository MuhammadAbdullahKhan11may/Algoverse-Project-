/* C++ / Python / app comparison for the circular queue. Run: node tests/programs.test.mjs <empty work folder> */
import { programSuite } from '../../shared/testing/runPrograms.mjs';
import { CIRCULAR, CircularQueue } from '../circularQueue.js';
import { OPERATIONS } from '../circularQueueCatalog.js';

const { add, addRaw, run } = programSuite(OPERATIONS, process.argv[2]);
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];

for (const [a, capacity, removed] of [[[], 1, 0], [[], 4, 3], [[7], 1, 0], [[10, 20, 30], 3, 2], [[-5, 0, -999, 999], 6, 4], [A20, 20, 11]]) add('traversal', 'frontToRear', a, { capacity, removed });
for (const [a, target, capacity, removed] of [[[], 5, 3, 2], [[5], 5, 1, 0], [[5], 9, 4, 3], [[12, 7, 25, 7, 31], 12, 5, 4], [[12, 7, 25, 7, 31], 7, 5, 4], [[12, 7, 25, 7, 31], 31, 7, 5], [[12, 7, 25, 7, 31], 99, 5, 2], [A20, 37, 20, 19]]) add('searching', 'linear', a, { target, capacity, removed });
for (const v of ['bubble', 'selection', 'insertion']) for (const order of ['asc', 'desc']) {
  for (const [a, capacity, removed] of [[[], 2, 1], [[7], 1, 0], [[2, 1], 2, 1], [[3, 3, 1, 2, 3], 5, 3], [[-5, 0, 7, -999, 999], 8, 6], [[1, 2, 3, 4, 5], 5, 4], [[5, 4, 3, 2, 1], 7, 5], [A20, 20, 13]]) add('sorting', v, a, { capacity, removed }, order);
}
for (const [a, value, capacity, removed] of [[[], 5, 1, 0], [[], 5, 3, 2], [[7], -3, 1, 0], [[7], -3, 2, 1], [[10, 20, 30, 40], 50, 6, 2], [[1, 2, 3], 4, 3, 2], [A20, 1, 20, 7], [A20.slice(1), -999, 20, 1]]) add('insertion', 'enqueue', a, { value, capacity, removed });
for (const [a, capacity, removed] of [[[], 4, 0], [[], 4, 3], [[7], 1, 0], [[7], 3, 2], [[4, 9], 2, 1], [[10, 20, 30, 40], 6, 5], [A20, 20, 19]]) add('deletion', 'dequeue', a, { capacity, removed });

// Long mixed runs that fill, empty and wrap the shown classes many times. The expected text comes from the JavaScript class.
const lines = ({ head, members, tail }) => [...head, ...[members.basics, members.enqueue, members.dequeue, members.print].flat().map(([t]) => [`    ${t}`]), ...tail].map(([t]) => t).join('\n');
for (const capacity of [1, 2, 5, 20]) {
  const q = new CircularQueue(capacity); const out = []; let x = 7;
  const show = () => out.push(`${q.front} ${q.rear} ${q.size()}`, `Front to rear: ${q.elements().map((e) => e.value).join(' ') || '(empty)'}`);
  for (let k = 0; k < 600; k++) {
    x = (x * 37 + 11) % 1009;
    try { if (x % 10 < (k % 120 < 60 ? 7 : 3)) q.enqueue({ value: k }); else out.push(q.dequeue().value); } catch (e) { out.push(e.message); }
    if (k % 7 === 0) show();
  }
  addRaw(`mixed operations, capacity ${capacity}`, `${lines(CIRCULAR.source('cpp', capacity))}
int main() {
    CircularQueue q;
    int x = 7;
    for (int k = 0; k < 600; k++) {
        x = (x * 37 + 11) % 1009;
        try {
            if (x % 10 < (k % 120 < 60 ? 7 : 3)) q.enqueue(k);
            else cout << q.dequeue() << endl;
        } catch (const exception& e) { cout << e.what() << endl; }
        if (k % 7 == 0) { cout << q.front << " " << q.rear << " " << q.size() << endl; q.print(); }
    }
    return 0;
}`, `${lines(CIRCULAR.source('python', capacity))}

q = CircularQueue()
x = 7
for k in range(600):
    x = (x * 37 + 11) % 1009
    try:
        if x % 10 < (7 if k % 120 < 60 else 3):
            q.enqueue(k)
        else:
            print(q.dequeue())
    except Exception as e:
        print(e)
    if k % 7 == 0:
        print(q.front, q.rear, q.size())
        q.print()`, out.join('\n'));
}
await run();
