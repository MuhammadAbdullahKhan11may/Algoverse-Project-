# Circular Deque (Phase 5)

A deque whose two ends both go around a circular array, in both directions. Route: `/app/queue/circular-deque/<operation>`.

The deque of Phase 4 already stores its elements in a ring, so this phase extends it instead of copying it. What it adds is the difference between the logical and the physical order.

| File | Contents |
| --- | --- |
| `circularDeque.js` | `CircularDeque` (extends `Deque` of Phase 4), its adapter and texts |
| `circularDequeCatalog.js` | The five operations: examples, texts, complexity |
| `components/CircularDequeModule.jsx` | Settings for the shared workspace |
| `tests/` | `logic.test.mjs`, `programs.test.mjs` (suites in `../shared/testing`) |

There is no `operations/` folder: Insert Front, Insert Rear, Delete Front and Delete Rear are `../phase 4/operations`, called with this adapter. Traversal, searching and the sorts are in [`../shared`](../shared/README.md).

## Two orders (N = capacity)

- Logical: place k = 0, 1, … count - 1, counted from FRONT.
- Physical: place k is in slot `(front + k) % N`. The line under the diagram shows `k → slot` for every element.

## Invariant

- Empty: `count == 0` and `front = rear = -1`. Full: `count == N`; all N slots can be used.
- Not empty: `rear == (front + count - 1) % N`.
- The first insertion, at either end, sets `front = rear = 0`.
- During an insertion the end moves before the slot is written. That state is marked as in progress.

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

Sorting does not swap slots in place. Elements leave at FRONT and enter auxiliary circular deques at REAR, which is why it needs O(n) space.

## Tests

```
node tests/logic.test.mjs
node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
```
