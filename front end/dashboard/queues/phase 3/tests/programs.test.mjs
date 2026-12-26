/* C++ / Python / app comparison for the priority queue. Run: node tests/programs.test.mjs <empty work folder> */
import { programSuite } from '../../shared/testing/runPrograms.mjs';
import { PRIORITY, PriorityQueue } from '../priorityQueue.js';
import { OPERATIONS } from '../priorityQueueCatalog.js';

const { add, addRaw, run } = programSuite(OPERATIONS, process.argv[2]);
const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];
const P20 = [3, 10, 1, 7, 3, 2, 9, 1, 5, 5, 8, 3, 1, 6, 10, 2, 4, 7, 1, 3];
const DUP = [[7, 25, 7, 12, 7], [5, 2, 3, 1, 3]];

for (const [v, p, capacity] of [[[], [], 1], [[7], [10], 1], [[10, 20, 30, 40], [3, 1, 2, 1], 6], [[-5, 0, -999, 999], [2, 2, 2, 2], 4], [A20, P20, 20]]) add('traversal', 'frontToRear', v, { priorities: p, capacity });
for (const [v, p, target, capacity] of [[[], [], 5, 3], [[5], [4], 5, 1], [[5], [4], 9, 4], [...DUP, 7, 5], [...DUP, 25, 6], [...DUP, 99, 5], [[4, 4, 4], [2, 1, 1], 4, 3], [A20, P20, 17, 20]]) add('searching', 'linear', v, { priorities: p, target, capacity });
for (const variant of ['bubble', 'selection', 'insertion']) for (const order of ['asc', 'desc']) {
  for (const [v, p, capacity] of [[[], [], 2], [[7], [3], 1], [[2, 1], [1, 2], 2], [...DUP, 5], [[10, 20, 30, 40, 50], [4, 4, 4, 4, 4], 6], [[1, 2, 3, 4, 5], [1, 2, 3, 5, 9], 5], [[5, 4, 3, 2, 1], [9, 5, 5, 2, 1], 7], [A20, P20, 20]]) add('sorting', variant, v, { priorities: p, capacity }, order);
}
for (const [v, p, value, priority, capacity] of [[[], [], 5, 1, 1], [[7], [2], -3, 1, 2], [[7], [2], -3, 2, 2], [[7], [2], -3, 3, 2], [[7], [2], -3, 1, 1], [[10, 20, 30, 40], [3, 1, 2, 4], 50, 2, 6], [A20, P20, 1, 1, 20], [A20.slice(1), P20.slice(1), -999, 1, 20], [A20.slice(1), P20.slice(1), 999, 10, 20]]) add('insertion', 'enqueue', v, { priorities: p, value, priority, capacity });
for (const [v, p, capacity] of [[[], [], 4], [[7], [10], 1], [[4, 9], [2, 2], 2], [[10, 20, 30, 40], [2, 1, 2, 1], 6], [[8, 8, 8], [3, 1, 1], 3], [A20, P20, 20]]) add('deletion', 'dequeue', v, { priorities: p, capacity });

// Long mixed runs that fill and empty the shown classes many times. The expected text comes from the JavaScript class.
const lines = ({ head, members, tail }) => [...head, ...[members.basics, members.enqueue, members.dequeue, members.print].flat().map(([t]) => [t && `    ${t}`]), ...tail].map(([t]) => t).join('\n');
for (const capacity of [1, 2, 5, 20]) {
  const q = new PriorityQueue(capacity); const out = []; let x = 7;
  const show = (el) => PRIORITY.words.show(el);
  for (let k = 0; k < 600; k++) {
    x = (x * 37 + 11) % 1009;
    try { if (x % 10 < (k % 120 < 60 ? 7 : 3)) q.enqueue({ value: k, priority: 1 + (x % 4) }); else out.push(show(q.dequeue())); } catch (e) { out.push(e.message); }
    if (k % 7 === 0) out.push(`${q.front} ${q.rear}`, `Front to rear: ${q.elements().map(show).join(' ') || '(empty)'}`);
  }
  addRaw(`mixed operations, capacity ${capacity}`, `${lines(PRIORITY.source('cpp', capacity))}
int main() {
    PriorityQueue q;
    int x = 7;
    for (int k = 0; k < 600; k++) {
        x = (x * 37 + 11) % 1009;
        try {
            if (x % 10 < (k % 120 < 60 ? 7 : 3)) q.enqueue(k, 1 + x % 4);
            else cout << q.dequeue() << endl;
        } catch (const exception& e) { cout << e.what() << endl; }
        if (k % 7 == 0) { cout << q.front << " " << q.rear << endl; q.print(); }
    }
    return 0;
}`, `${lines(PRIORITY.source('python', capacity))}

q = PriorityQueue()
x = 7
for k in range(600):
    x = (x * 37 + 11) % 1009
    try:
        if x % 10 < (7 if k % 120 < 60 else 3):
            q.enqueue(k, 1 + x % 4)
        else:
            print(q.dequeue())
    except Exception as e:
        print(e)
    if k % 7 == 0:
        print(q.front, q.rear)
        q.print()`, out.join('\n'));
}
await run();
