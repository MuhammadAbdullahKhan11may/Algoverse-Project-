# Deque (Phase 4)

A double-ended queue in a circular array: elements enter and leave at both ends. Route: `/app/queue/deque/<operation>`.

| File | Contents |
| --- | --- |
| `deque.js` | The `Deque` class and its adapter (C++ and Python source) |
| `dequeCatalog.js` | The five operations: examples, inputs, complexity |
| `operations/insert.js`, `operations/delete.js` | Insert Front / Insert Rear, Delete Front / Delete Rear |
| `wording.js` | Puts the shared texts and code into deque words (`insertRear`, `deleteFront`) |
| `components/DequeModule.jsx` | Settings for the shared workspace |
| `tests/` | `logic.test.mjs`, `programs.test.mjs` |

Traversal, searching, the three sorts, the diagram, the picker and the routes are in [`../shared`](../shared/README.md).

## Invariant (N = capacity, count = number of elements)

- Empty: `count == 0`, and `front = rear = -1`. Full: `count == N`, so all N slots can be used.
- Not empty: `rear == (front + count - 1) % N`. The elements are at `front`, `front + 1`, … `rear`, every index taken `% N`.
- The first insertion, at either end, sets `front = rear = 0`. Deleting the last element sets both back to -1.
- During an insertion the end moves (and `count` grows) before the slot is written. That state is marked as in progress.

## Operations

| Operation | Pointer | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- | --- |
| Insert Front | `front = (front - 1 + N) % N` | O(1) | O(1) | O(1) | O(1) |
| Insert Rear | `rear = (rear + 1) % N` | O(1) | O(1) | O(1) | O(1) |
| Delete Front | `front = (front + 1) % N` | O(1) | O(1) | O(1) | O(1) |
| Delete Rear | `rear = (rear - 1 + N) % N` | O(1) | O(1) | O(1) | O(1) |
| Traversal | `i = (i + 1) % N`, `count` times | O(n) | O(n) | O(n) | O(1) |
| Linear search | the same walk | O(1) | O(n) | O(n) | O(1) |
| Bubble sort | | O(n) | O(n²) | O(n²) | O(n) |
| Selection sort | | O(n²) | O(n²) | O(n²) | O(n) |
| Insertion sort | | O(n) | O(n²) | O(n²) | O(n) |

The sorts are the shared ones: they insert at REAR, delete at FRONT and use auxiliary deques. Sorting changes the order, and so which element each end gives next.

## Not part of this phase

Phase 5, the Circular Deque, is a type of its own. This phase uses a circular array only as storage; its subject is the two open ends.

## Tests

```
node tests/logic.test.mjs
node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
```
