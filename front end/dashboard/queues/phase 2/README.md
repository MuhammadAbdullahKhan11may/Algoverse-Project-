# Circular Queue (Phase 2)

An array-based queue, First In, First Out, whose last slot is followed by index 0. Route: `/app/queue/circular/<operation>`.

| File | Contents |
| --- | --- |
| `circularQueue.js` | The `CircularQueue` class and its adapter (C++ and Python source, index walk) |
| `circularQueueCatalog.js` | The five operations: examples, inputs, complexity |
| `operations/enqueue.js`, `operations/dequeue.js` | Insertion and deletion |
| `components/CircularQueueModule.jsx` | Settings for the shared workspace |
| `tests/` | `logic.test.mjs`, `programs.test.mjs` |

Traversal, searching, sorting, the diagram with its ring, the picker and the routes are in [`../shared`](../shared/README.md).

## Invariant (N = capacity)

- Empty: `front = rear = -1`. There is no separate counter.
- Otherwise `front` and `rear` are valid indexes, `rear` names the last element, and the elements are at `front, front + 1, … rear`, each taken `% N`.
- `size = (rear - front + N) % N + 1`.
- Full: `(rear + 1) % N == front`, so all N slots can be used. For an empty queue the test reads `0 == -1`, so empty and full are never confused, also when N is 1.

## Operations

- **ENQUEUE:** `rear = (rear + 1) % N`. Slots that elements have left are used again; it overflows only when all N slots are in use.
- **DEQUEUE:** `front = (front + 1) % N`. The slot becomes free. Removing the last element resets both ends to -1.
- **Traversal and search** count the elements they visited. In a full ring the index after REAR is FRONT, so no test on the index alone can end the loop.
- **Sorting** is the shared implementation: only queue operations, with auxiliary queues.

| Operation | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- |
| Traversal | O(n) | O(n) | O(n) | O(1) |
| Linear search | O(1) | O(n) | O(n) | O(1) |
| Bubble sort | O(n) | O(n²) | O(n²) | O(n) |
| Selection sort | O(n²) | O(n²) | O(n²) | O(n) |
| Insertion sort | O(n) | O(n²) | O(n²) | O(n) |
| ENQUEUE, DEQUEUE | O(1) | O(1) | O(1) | O(1) |

A ring could also rotate its elements in place (dequeue, then enqueue the same element) and so sort with less extra space. The shared version is used because it works the same way for every queue type.

## Input

"Elements that already left" sets the index where FRONT begins, from 0 to capacity - 1. Elements that do not fit behind it wrap to index 0. The generated programs build the same start by enqueuing and dequeuing.

## Tests

```
node tests/logic.test.mjs
node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
```
