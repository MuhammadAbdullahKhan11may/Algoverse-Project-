# Priority Queue (Phase 3)

A stable priority queue in a sorted array. Route: `/app/queue/priority/<operation>`.

| File | Contents |
| --- | --- |
| `priorityQueue.js` | The `PriorityQueue` class and its adapter (C++ and Python source, wording) |
| `priorityQueueCatalog.js` | The five operations: examples, inputs, complexity |
| `operations/` | ENQUEUE, DEQUEUE, the three sorts, input rules |
| `components/PriorityQueueModule.jsx` | Settings for the shared workspace |
| `tests/` | `logic.test.mjs`, `programs.test.mjs` |

Traversal, searching, the diagram, the picker and the routes are in [`../shared`](../shared/README.md).

## Priority convention

**A smaller number is a higher priority.** 1 is served first, 10 last. Equal priorities are served in insertion order, so the queue is stable. The app, C++ and Python all follow this rule, and print an element as `value(p<priority>,#<insertion order>)`.

## Invariant (N = capacity)

- Each element has a value, a priority (1 to 10) and an insertion order, counted from 1.
- Empty: `front = rear = -1`. Otherwise `front = 0`, `rear = size - 1 <= N - 1`, and the elements are at `0..rear`.
- From 0 to `rear` the priority number never decreases, and among equal priorities the insertion order increases.
- While a step has one element out of the array, one slot is open; the diagram marks it.

## Operations

- **ENQUEUE** opens a slot at REAR and shifts every element with a strictly larger priority number back. Stopping at an equal one is what makes the queue stable.
- **DEQUEUE** takes index 0 and shifts the others one slot forward.
- **Traversal and search** are the shared walk from index 0. Search compares values; with duplicates it finds the one that would be served first.
- **Sorting** compares priorities, never values. The elements are stored in arrival order (`append`), because a queue filled with ENQUEUE is already sorted. Descending order (10 to 1) is for reading only: DEQUEUE needs ascending order. Selection sort shifts instead of swapping, because swapping is not stable.

| Operation | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- |
| Traversal | O(n) | O(n) | O(n) | O(1) |
| Linear search | O(1) | O(n) | O(n) | O(1) |
| Bubble sort | O(n) | O(n²) | O(n²) | O(1) |
| Selection sort | O(n²) | O(n²) | O(n²) | O(1) |
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) |
| ENQUEUE | O(1) | O(n) | O(n) | O(1) |
| DEQUEUE | O(n) | O(n) | O(n) | O(1) |

The sorts work inside the array, so they need no auxiliary queue. The shared sorts of the linear and circular queue need O(n).

## Tests

```
node tests/logic.test.mjs
node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)
```
