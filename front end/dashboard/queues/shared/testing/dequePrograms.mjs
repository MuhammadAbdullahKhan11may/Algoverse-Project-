/* C++ / Python / app comparison for a deque in a ring; Phase 4 and Phase 5 call it from tests/programs.test.mjs. */
import { programSuite } from './runPrograms.mjs';

export async function dequePrograms({ OPERATIONS, adapter, folder }) {
  const { add, addRaw, run } = programSuite(OPERATIONS, folder);
  const A20 = [42, 17, 93, 5, 68, 31, 76, 24, 59, 11, 87, 46, 3, 64, 28, 95, 52, 19, 81, 37];

  for (const [a, capacity, removed] of [[[], 4, 3], [[7], 1, 0], [[10, 20, 30], 3, 2], [[-5, 0, -999, 999], 6, 4], [A20, 20, 11]]) add('traversal', 'frontToRear', a, { capacity, removed });
  for (const [a, target, capacity, removed] of [[[], 5, 3, 2], [[5], 5, 1, 0], [[5], 9, 4, 3], [[12, 7, 25, 7, 31], 7, 5, 4], [[12, 7, 25, 7, 31], 31, 7, 5], [[12, 7, 25, 7, 31], 99, 5, 2], [A20, 37, 20, 19]]) add('searching', 'linear', a, { target, capacity, removed });
  for (const v of ['bubble', 'selection', 'insertion']) for (const order of ['asc', 'desc']) {
    for (const [a, capacity, removed] of [[[], 2, 1], [[7], 1, 0], [[3, 3, 1, 2, 3], 5, 3], [[-5, 0, 7, -999, 999], 8, 6], [[1, 2, 3, 4, 5], 5, 4], [A20, 20, 13]]) add('sorting', v, a, { capacity, removed }, order);
  }
  for (const v of ['insertFront', 'insertRear']) for (const [a, value, capacity, removed] of [[[], 5, 1, 0], [[], 5, 3, 2], [[7], -3, 1, 0], [[7], -3, 2, 1], [[10, 20, 30, 40], 50, 6, 0], [[10, 20, 30, 40], 50, 6, 2], [[1, 2, 3], 4, 3, 2], [A20.slice(1), -999, 20, 1]]) add('insertion', v, a, { value, capacity, removed });
  for (const v of ['deleteFront', 'deleteRear']) for (const [a, capacity, removed] of [[[], 4, 3], [[7], 1, 0], [[7], 3, 2], [[4, 9], 2, 1], [[10, 20, 30, 40], 6, 5], [[10, 20, 30, 40], 6, 3], [A20, 20, 19]]) add('deletion', v, a, { capacity, removed });

  // Long mixed runs at both ends that fill, empty and wrap the shown classes. The expected text comes from the JavaScript class.
  const lines = ({ head, members: m, tail }) => [...head, ...[m.basics, m.insertFront, m.enqueue, m.dequeue, m.deleteRear, m.print].flat().map(([t]) => [`    ${t}`]), ...tail].map(([t]) => t).join('\n');
  const OPS = ['insertFront', 'insertRear', 'deleteFront', 'deleteRear'];
  for (const capacity of [1, 2, 5, 20]) {
    const q = adapter.create(capacity); const out = []; let x = 7;
    for (let k = 0; k < 800; k++) {
      x = (x * 37 + 11) % 1009;
      const op = OPS[(x % 10 < (k % 120 < 60 ? 7 : 3) ? 0 : 2) + (Math.floor(x / 10) % 2)];
      try { const gone = q[op]({ value: k }); if (gone) out.push(gone.value); } catch (e) { out.push(e.message); }
      out.push(`${q.front} ${q.rear} ${q.size()}`, `Front to rear: ${q.elements().map((e) => e.value).join(' ') || '(empty)'}`);
    }
    addRaw(`mixed operations, capacity ${capacity}`, `${lines(adapter.source('cpp', capacity))}
int main() {
    ${adapter.name} q;
    int x = 7;
    for (int k = 0; k < 800; k++) {
        x = (x * 37 + 11) % 1009;
        int op = (x % 10 < (k % 120 < 60 ? 7 : 3) ? 0 : 2) + x / 10 % 2;
        try {
            if (op == 0) q.insertFront(k);
            if (op == 1) q.insertRear(k);
            if (op == 2) cout << q.deleteFront() << endl;
            if (op == 3) cout << q.deleteRear() << endl;
        } catch (const exception& e) { cout << e.what() << endl; }
        cout << q.front << " " << q.rear << " " << q.size() << endl;
        q.print();
    }
    return 0;
}`, `${lines(adapter.source('python', capacity))}

q = ${adapter.name}()
x = 7
for k in range(800):
    x = (x * 37 + 11) % 1009
    op = (0 if x % 10 < (7 if k % 120 < 60 else 3) else 2) + x // 10 % 2
    try:
        if op == 0:
            q.insert_front(k)
        if op == 1:
            q.insert_rear(k)
        if op == 2:
            print(q.delete_front())
        if op == 3:
            print(q.delete_rear())
    except Exception as e:
        print(e)
    print(q.front, q.rear, q.size())
    q.print()`, out.join('\n'));
  }
  await run();
}
