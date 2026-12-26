# Shared queue code

Everything the five queue types have in common. A type supplies an **adapter** (its data structure) and its own **insertion and deletion**; the rest comes from here.

| Folder | Contents |
| --- | --- |
| `queueTypes.js` | The five types and five operations for the picker, sidebar and routes. `ready: true` enables a type. |
| `execution/` | `QueueRun` records execution states; `queueProgram.js` builds the C++ and Python programs. |
| `operations/` | Traversal, linear search, bubble/selection/insertion sort, input validation, and `sharedOperations(adapter, options)`, which returns the first three as catalog entries with their complexity. |
| `visualization/` | `layout.js` (state to coordinates), `QueueCanvas.jsx` (slots, FRONT and REAR, moving elements), `queueView.jsx` (legends, tiles, result titles). |
| `components/` | `QueuePicker`, `QueueRoutes`, and `QueueWorkspace` with `queueType(options)`. |
| `testing/` | `checkRun.mjs` (checks for every state of every type), `runPrograms.mjs` (C++/Python/app comparison), and `dequeLogic.mjs` and `dequePrograms.mjs` (the suites that Phases 4 and 5 both run). |
| `BACKLOG.md` | Known defects and their status. |

The workspace, Learning Panel, playback, input and complexity panel are the dashboard's own, reached through the stack module's `StackWorkspace`.

## The adapter

See `LINEAR` in `phase 1/linearQueue.js`.

```js
{
  name: 'LinearQueue',              // class name in the programs
  create(capacity) → queue,
  source(lang, capacity) → { head, members: { basics, size, peek, peekRear, enqueue, dequeue, print }, tail },
  walk: {                           // how an index travels from FRONT to REAR
    inside(q, i, visited), next(q, i), condition(q, i, visited),   // condition: the loop test with its values, as text
    cpp: { loop, next }, python: { loop, next },
  },
}
```

The queue object has `front`, `rear`, `arr`, `enqueue(el)`, `dequeue()`, `peek()`, `peekRear()`, `isEmpty()`, `isFull()`, `size()`, `elements()` (FRONT to REAR) and `snapshot()`:

```js
{ front, rear, size, slots: [{ id, value } | null], unusable: [indexes of free slots that cannot be used] }
```

### Rings (circular types)

See `CIRCULAR` in `phase 2/circularQueue.js`. These fields are optional; without them everything works as for a linear queue.

- `ring: true` on the adapter: the set-up may start wrapped, and the diagram draws the way from the last slot to slot 0. It lights up when FRONT, REAR or `i` takes it (`wrapped` in the snapshot, `wrap: 'i'` in a step).
- `walk.counter: true`: the loop counts elements in a variable `visited`. A full ring needs this, because the index after REAR is FRONT.
- `walk.wraps(q, from)`: a sentence for the step from the last index to 0, otherwise `null`.
- `freed: index` in a step marks the slot a DEQUEUE has just made available.
- `validateQueueInput(…, { reuse: true })`: earlier elements only decide where FRONT begins.
- `queueView({ ringText })`: the legend entry for the ring.

### Elements with a priority

See `PRIORITY` in `phase 3/priorityQueue.js`. Also optional:

- `setup.priorities` gives every value a priority; `setup.arrival` appends the elements without ordering them.
- `setupLines(lang, setup, valueLines)` on the adapter: the program lines that build the queue.
- `words` on the adapter: texts for the reading order, how an element is printed, and `valueField` (`.value`).
- `priorities: true` and `best: id` in the snapshot: taller slots with priority and insertion order, and the mark for the highest priority.
- `pending: true, gap: index` in a step: an open slot that is not at REAR.
- `queueView({ frontText, rearText, extraLegend, ownTiles })`, and `hints` in `queueTypes.js` for the sidebar.

### Two open ends

See `DEQUE` in `phase 4/deque.js`. Also optional:

- `say(text)` and `sayCode(lang, line)` on the adapter: put the shared texts and program lines into the words of the type. `sayCode` may return a line break to split a line that would be too long. `queueView({ say })` does the same for legends and tiles.
- `bothEnds: true` in the snapshot: the ring can be taken in both directions (`wrapped` is then `front`, `rear`, `front-back` or `rear-back`), and a line from FRONT to REAR is drawn under the slots.
- `places: true` in the snapshot: every element of that line also shows its place and its slot (`phase 5/circularDeque.js`).
- `activeEnd: 'front' | 'rear'` in a step marks the end an operation works on.
- `badges(params, variant)` and `icons` in `queueType`, for operations with several variants.

A member that a type always has (here `size`) goes into `basics`, and its own entry stays an empty list.

`source` returns lines as `[text, key]`. Execution states point at keys, so every key a state uses must exist in both languages; the test kit checks this.

## Adding a queue type

1. In `phase N/`: the class and adapter, `insertion` and `deletion` (states and code), and a catalog that spreads `sharedOperations(adapter, …)`.
2. A module component: `queueType({ key, eyebrow, name, operations, view: queueView({ … }), badges, inputNote })` passed to `QueueRoutes`.
3. `ready: true` in `queueTypes.js`, and a lazy route in `ArrayDashboard.jsx`.
4. Tests with `createKit` and `programSuite`.

## What is not assumed

- **Sorting** uses only queue operations, never an index, so it works for any queue that keeps arrival order. It sends elements through auxiliary queues instead of rotating them, because rotating would overflow a linear queue.
- **Traversal and search** advance with `walk`, so a circular queue only changes the loop test and the step, and adds a counter.
- **First In, First Out** is only the default wording. A type with another rule passes `words` (see `execution/wording.js`).
