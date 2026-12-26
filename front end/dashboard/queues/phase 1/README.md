# Linear Queue (Phase 1)

An array-based queue, First In, First Out. Route: `/app/queue/linear/<operation>`.

| File | Contents |
| --- | --- |
| `linearQueue.js` | The `LinearQueue` class and its adapter (C++ and Python source, index walk) |
| `linearQueueCatalog.js` | The five operations: examples, inputs, complexity |
| `operations/enqueue.js`, `operations/dequeue.js` | Insertion and deletion |
| `components/LinearQueueModule.jsx` | Settings for the shared workspace |
| `tests/` | `logic.test.mjs`, `programs.test.mjs` |

Traversal, searching, sorting, the diagram, the picker and the routes are in [`../shared`](../shared/README.md). The diagram and its styles are fully shared, so this phase has no `visualization/` or `styles/` files.

## Rules

- Empty: `front = rear = -1`. The first ENQUEUE sets both to 0.
- ENQUEUE moves `rear` forward and writes there. DEQUEUE reads `front` and moves it forward.
- Removing the last element resets both to -1.
- **Not circular:** with `rear` in the last slot, ENQUEUE overflows even if slots before FRONT are free. Those slots are hatched in the diagram. To see this, set "Elements that already left" to 1 or more and fill the rest of the array.
- Capacity 1 to 20, values -999 to 999. Default examples use a capacity of 6 or 8.

## Operations

| Operation | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- |
| Traversal | O(n) | O(n) | O(n) | O(1) |
| Linear search | O(1) | O(n) | O(n) | O(1) |
| Bubble sort | O(n) | O(n²) | O(n²) | O(n) |
| Selection sort | O(n²) | O(n²) | O(n²) | O(n) |
| Insertion sort | O(n) | O(n²) | O(n²) | O(n) |
| ENQUEUE, DEQUEUE | O(1) | O(1) | O(1) | O(1) |

- **Search** is a member of the queue and reads the array by index. It does not claim to use only enqueue and dequeue.
- **Sorting** uses only queue operations. Bubble and selection sort use one auxiliary queue, insertion sort uses two, so the extra space is O(n), not O(1) as on an array.
- **Selection sort** picks the largest element first for ascending order, because the finished part grows at the rear.

## Tests

```
node tests/logic.test.mjs
node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
```
