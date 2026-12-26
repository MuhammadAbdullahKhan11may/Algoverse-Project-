# Stack Based on Array (Stack Phase 1)

Location: `dashboard/stacks/phase 1/`

Route: `/app/stack/array/<traversal | searching | sorting | insertion | deletion>`

| Path | What it holds |
|---|---|
| `index.js` | Module entry, loaded on the first visit |
| `stackArray.js` | The stack: a fixed-size array, `top`, `peek`, `push`, `pop` |
| `stackTypes.js` | The two stack types, the operations and the route helper |
| `stackCatalog.js` | Variants, examples, inputs, generators and complexity of each operation |
| `operations/` | One file per operation, the state recorder (`StackRun.js`), the C++ / Python program builder (`stackProgram.js`) and input rules |
| `visualization/` | `layout.js` (state to coordinates), the diagram and the visualization card |
| `components/` | Workspace, routes and the type picker |
| `tests/` | Logic tests, and a test that compiles and runs the generated programs |

Reused from the rest of the dashboard: layout, navbar, sidebar, `ArrayInput`, `usePlayback`, `PlaybackControls`, `LearningPanel` (with `CodeViewer` and `ExecutionSteps`), `ComplexityPanel`, `SortOrderToggle`, the banner, explanation and variables of Array sorting, workspace memory, validation, and the Linked List type picker (`ListTypeOverlay`, which now also accepts `types`, `texts` and `Diagram`).

## How it works

An operation runs on real `ArrayStack` objects and records a state after each meaningful statement. The diagram, steps, code highlighting, variables and output all read that state.

Rules that hold in every state:

- `top` is the index of the last element; an empty stack has `top = -1`.
- Elements are only added or removed at the top.
- The two stacks and the variables together hold exactly the original elements.

One state is an exception, marked `pending`: during PUSH, `top` has moved but the slot is not written yet. The diagram draws that slot as reserved.

## Operations

| Operation | How | Best | Average | Worst | Extra space |
|---|---|---|---|---|---|
| Traversal | the stack's own method reads from `top` down to 0 | O(n) | O(n) | O(n) | O(1) |
| Linear search | pops onto an auxiliary stack, then restores | O(1) | O(n) | O(n) | O(n) |
| Bubble sort | swaps popped neighbours; upper to aux, lower back | O(n) | O(n²) | O(n²) | O(n) |
| Selection sort | pops all unsorted, keeps the extreme, returns the rest | O(n²) | O(n²) | O(n²) | O(n) |
| Insertion sort | inserts into an aux stack that stays sorted | O(n) | O(n²) | O(n²) | O(n) |
| PUSH, POP | one check, one array access, one change of `top` | O(1) | O(1) | O(1) | O(1) |

Ascending means smallest at the bottom (index 0) and largest on top. With duplicates, search finds the one closest to the top.

## Limits

Capacity 1 to 20, integers from -999 to 999. A PUSH onto a full stack and a POP from an empty one are allowed on purpose: they show overflow and underflow.

## Tests

    node tests/logic.test.mjs
    node tests/programs.test.mjs <empty work folder>     (Windows, MSVC and Python)

## Used by Phase 2

The linked-list-based stack (`dashboard/stacks/phase 2/`, route `/app/stack/linked-list/...`) reuses the workspace, the visualization card, the state recorder and the program builder. They take the linked stack as an option (`type`, `view`, `createStack()`, `struct`); without it they are the array-based stack.
