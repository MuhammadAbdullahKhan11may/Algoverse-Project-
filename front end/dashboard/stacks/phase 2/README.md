# Stack Based on Linked List (Stack Phase 2)

Location: `dashboard/stacks/phase 2/`

Route: `/app/stack/linked-list/<traversal | searching | sorting | insertion | deletion>`

| Path | What it holds |
|---|---|
| `index.js` | Module entry, loaded on the first visit |
| `stackLinkedList.js` | The stack: nodes with `data` and `next`, one `top` pointer, and a small simulated heap |
| `stackCatalog.js` | Variants, examples, inputs, generators and complexity of each operation |
| `operations/` | One file per operation (`sorting.js`: bubble and insertion, `merging.js`: merge), the state recorder (`LinkedRun.js`), the C++ / Python class (`linkedProgram.js`) and input rules |
| `visualization/` | `layout.js` (state to coordinates), the diagram, and what the shared card shows for this stack. Arrows are kept on moving nodes by the Linked List module's `attachedLinks.js` |
| `components/` | Routes, and the settings this stack passes to the shared workspace |
| `tests/` | Logic tests, and a test that compiles and runs the generated programs |

## What comes from Phase 1

`StackWorkspace` (layout, inputs, playback, Learning Panel, complexity), `StackVisualization` (the card around the diagram), `StackRun` (state recorder), `buildStackProgram`, the input rules, `stack.css`, the picker and `stackTypes.js`. Four of them take this stack as an option and use the array-based stack without one:

- `StackWorkspace`: `type` (see `ARRAY_STACK`)
- `StackVisualization`: `view` (see `ARRAY_VIEW`)
- `StackRun`: `createStack()`
- `buildStackProgram`: `struct`

## Rules that hold in every state

- `top` is null for an empty stack, otherwise it points to the last node pushed. Each `next` points to the node below, and the bottom one is null.
- Every live node is in exactly one place, and no pointer leads to a freed node.
- Outside merge sort, a node's `next` is written once and never changed.
- A state is `pending` ("Update in progress" in the diagram) while a node is outside the stacks: a new node in PUSH, the removed node in POP before it is freed, and all nodes during merge sort. The stacks themselves are valid in those states too.

The diagram reads the links from `next`, not from the positions. Links written in the current step are highlighted.

## Operations

| Operation | How | Best | Average | Worst | Extra space |
|---|---|---|---|---|---|
| Traversal | follows `next` from `top` | O(n) | O(n) | O(n) | O(1) |
| Linear search | pops onto an auxiliary stack, then restores | O(1) | O(n) | O(n) | O(n) |
| Bubble sort | carries one value down, the others go to aux | O(n) | O(n²) | O(n²) | O(n) |
| Insertion sort | inserts into an aux stack that stays sorted | O(n) | O(n²) | O(n²) | O(n) |
| Merge sort | splits the list and relinks its nodes | O(n log n) | O(n log n) | O(n log n) | O(log n) |
| PUSH, POP | one node, one change of `top` | O(1) | O(1) | O(1) | O(1) |

Merge sort needs O(log n), not O(n): it creates no nodes and copies no values, so only the recursion uses memory. It follows links below the top, so it is a member of the stack. The other sorts use push, pop and peek only; bubble sort also calls `size()`, which walks the links.

Ascending means smallest at the bottom and largest on top. With duplicates, search finds the one closest to the top.

## Limits

Integers from -999 to 999. The stack has no capacity; the diagram starts with at most 20 nodes.

## Tests

    node tests/logic.test.mjs
    node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python; takes several minutes)
