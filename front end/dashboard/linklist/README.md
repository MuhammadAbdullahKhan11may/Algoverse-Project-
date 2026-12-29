# Linked List module

Interactive linked-list workspace at `/app/linked-list/:type/:operation`.

| Phase | Type | Status |
|---|---|---|
| 1 | Singly Linked List (`singly`) | Implemented |
| 2 | Doubly Linked List (`doubly`) | Implemented |
| 3 | Circular Singly Linked List (`circular-singly`) | Implemented |
| 4 | Circular Doubly Linked List (`circular-doubly`) | Implemented |

Operations: Traversal (Singly and Circular Singly: forward; Doubly and Circular Doubly: forward and backward), Searching (sequential), Sorting (Bubble, Selection, Insertion and Merge), Insertion (beginning, end and middle) and Deletion (beginning, end and middle).

## The core rule: shared operations, type adapters

Each operation is written **once** in `shared/operations/`. Anything that differs between list types comes from a small **adapter** object in `phase N/`. Operation files are never copied per type. A ring changes how a loop is written, not only which pointers it writes, so the walks and sorts of a ring have their own generators in `shared/operations/circular/`. They are chosen by `type.shape.circular`, not by type name (see Phase 3).

```
linklist/
├── index.js                      module entry (lazy-loaded by the dashboard); registers adapters
├── phase 1/
│   ├── singly.js                 Singly adapter: walk, link procedures, C++/Python node + helpers
│   └── index.js
├── phase 2/
│   ├── doubly.js                 Doubly adapter: keepsTail, prev-aware link procedures, Node with prev
│   ├── doublyCatalog.js          Doubly wording and complexities shown by the workspace
│   ├── index.js
│   └── screenshots/
├── phase 3/
│   ├── circularSingly.js         Circular Singly adapter: ring link procedures, Node whose next starts at itself
│   ├── circularCatalog.js        Circular wording and complexities shown by the workspace
│   ├── index.js
│   └── screenshots/
├── phase 4/
│   ├── circularDoubly.js         Circular Doubly adapter: Phase 3's ring procedures with the prev writes added
│   ├── circularDoublyCatalog.js  Circular Doubly wording and complexities shown by the workspace
│   ├── index.js
│   └── screenshots/
└── shared/
    ├── config/listTypes.js       the 4 types (label, phase, ready, shape) + the 5 operations, paths
    ├── structures/
    │   ├── LinkedList.js         real node objects {id, data, next, prev}, head, tail, length, write counting
    │   └── validation.js         list / value / position validation (reuses the Array rules)
    ├── execution/
    │   ├── Run.js                execution-state recorder (the state contract is documented in the file)
    │   └── links.js              runs an adapter's pointer writes step by step and emits them as code
    ├── code/program.js           C++ / Python program assembly (prelude, functions, helpers, main)
    ├── operations/
    │   ├── traversal.js  searching.js  insertion.js  deletion.js
    │   ├── sorting/{bubble,selection,insertion,merge,common,index}.js
    │   ├── circular/             ring versions of the walks and sorts: traversal, searching, sorting/*
    │   └── catalog.js            per-operation UI spec + operationSpec(type, op) for adapter overrides
    ├── visualization/
    │   ├── layout.js             pure layout: rows, node positions, next and prev arrows, pointer labels, null marker
    │   ├── attachedLinks.js      keeps arrow ends on their nodes while nodes move (also used by the linked-list stack)
    │   ├── ListCanvas.jsx        draws one execution state (nodes, links, pointers)
    │   └── ListVisualization.jsx banner, explanation, canvas, variables, statistics, result, legend
    ├── components/
    │   ├── ListWorkspace.jsx     one workspace for every type and operation
    │   ├── ListTypeOverlay.jsx   type picker opened from the navbar's Linked List button
    │   └── LinkedListRoutes.jsx  builds the routes from the registered adapters
    └── styles/linked-list.css, overlay.css
```

### What an operation does (shared)

An operation such as `insertionStates(type, values, params)`:

1. Builds a real `LinkedList` and a `Run`.
2. Runs the algorithm on the real nodes. Every pointer write changes actual `next` (and, for a doubly list, `prev`) fields. Sorts relink nodes and never copy data into an array.
3. Calls `run.step({...})` after each meaningful statement. Each call records one immutable state with the line key, explanation, pointers, node states and changed links.
4. Uses the adapter for every type-specific part:
   - `type.walk.next / cond / advance` decides how a pointer moves and when a walk stops.
   - `type.links.*` supplies the pointer writes for each link procedure. `runLinks` executes them one at a time as steps. `emitLinks` prints the same writes as C++ or Python, so the visualisation and the code cannot disagree.
   - `type.code.cpp / python` supplies the node definition and the build, print and free helpers.

The matching `...Code(type, lang, ...)` function builds the full program shown in the C++ and Python tabs. It also builds a line map from the same keys the states use.

### What the UI reuses from the Array module

The UI reuses the Array module's pieces unchanged: `usePlayback`, `PlaybackControls`, `LearningPanel` (with `CodeViewer` and `ExecutionSteps`), `ComplexityPanel`, workspace memory and `ArrayInput`. ArrayInput takes an optional `terms` prop so it can say "node / position / list". From Phase 3 it reuses `OperationBanner`, `StepExplanation`, `SortVariables` and `SortOrderToggle`.

A few Array shell files received small, backward-compatible additions, with defaults that keep the Array UI unchanged:

- **ArraySidebar:** optional `title`, `operations`, `label` and `note` props.
- **ArrayNavbar:** Linked List is ready and opens the picker.
- **ArrayDashboard:** the picker, the lazy `linked-list/*` route, and list titles and sidebar. Phase 2 changed only the sidebar note text ("Linked List · Phases 1–2").

## Phase 2: Doubly Linked List

### What the adapter supplies

`phase 2/doubly.js` has the same shape as `phase 1/singly.js`. No operation file was copied. The differences are adapter fields:

| Field | Doubly behaviour |
|---|---|
| `keepsTail: true` | Functions take and update **head and tail**. C++: `void f(Node*& head, Node*& tail, ...)`. Python: `def f(head, tail, ...)` returning `head, tail`. Middle insertion and deletion never change either end, so they take only `head` and return nothing. |
| `traversals: ['forward', 'backward']` | The shared traversal operation offers both. Backward starts at `tail` and follows `prev` (`traverseBackward(Node* tail)` / `traverse_backward(tail)`). |
| `links` | The same procedure names as Singly, now also writing `prev`: `linkFront`, `linkAfter` (4 writes), `linkTail`, `unlinkFront`, `unlinkAfter`, `terminate`, `swapAdjacent` (bubble: 6 writes, including `head` / `tail` at an end). Doubly-only procedures: `linkBack` / `unlinkBack` (O(1) end insertion and deletion through `tail`) and `clearPrev` (a node that becomes the first node of a sublist gets `prev = null`; with `detach`, the node just taken off in front of it also gets `next = null` in the same guarded step). A write to `tail` is part of the procedure whenever the last node changes. |
| `code` | `struct Node { int data; Node* prev; Node* next; }`; `buildList(values, head, tail)`; `printList(head, tail)` prints both directions; `freeList`. |
| `print` / `printed` | Program output is `head to tail: …` and `tail to head: …`. Both lines are checked, so a broken `prev` link would show in C++, Python and the app. Lists are written `null ← 10 ⇄ 20 → null`. |
| `catalog` | `doublyCatalog.js`: Doubly descriptions and complexities. `operationSpec(type, op)` merges them over the shared catalog. Variant ids, inputs, validation and generators always stay shared. |

Shared code that gained doubly support (behind the adapter, with Singly output unchanged):

- `LinkedList`: `prev`, `tail`, `length`, `setPrev`, `backChain`.
- `Run`: `tail` shown next to `head`, `length` in the variables, `resize()`, and the `linking` marker.
- `links.js`: field chains such as `prev.next.prev`, one-sided branches, and the old value passed to explanations.
- `program.js`: `listFunction`, `listReturn`, `listCall` and `printCall` produce head-only or head-and-tail signatures.
- `catalog.js`: `operationSpec`.
- Sorting: `adoptSorted` / `emitAdopt` (head and tail of the sorted list), merge `findTail`, and the `clearPrev` writes at cuts. Merge and insertion sort detach the node they take (`pick.next = null`, `cur.next = null`), so Doubly insertion sort has no separate `cur.next = null` when appending. Selection sort runs its unlink and its detach (`minNode.next = null`, `minNode.prev = null`) as one procedure, and the Doubly code comments say the node is fully detached.
- Canvas: prev arrows (lower arrow), a prev cell in each node, `tail` label, "prev link" legend, and a backward reading in the screen-reader text.

### Invariants

Every settled execution state keeps these invariants:

- `head.prev == null` and `tail.next == null`.
- `A.next == B` exactly when `B.prev == A`.
- `tail` is the last node reachable from `head`, and `length` equals the number of reachable nodes.
- An empty list has `head == tail == null`. A one-node list has `head == tail`.
- There are no cycles along `next` or along `prev`.

During a multi-write procedure (for example the four writes of `linkAfter`), the in-between states are marked `linking: true`. In those states the tests check only that every reference is to a live node and that there are no cycles.

While sorting, every list the canvas draws (sublists, merged, sorted, unsorted) is a valid doubly linked list at every settled state, with first `prev` and last `next` null. Every `next` / `prev` of every node is matched by the opposite link.

Merge sort and insertion sort take a node off its list in one guarded step: `if (a != nullptr) { a->prev = nullptr; pick->next = nullptr; }` (insertion sort: `nextNode->prev`, `cur->next`). The taken node is then fully detached, with both links null, until it is appended, so the list it joins always ends in null. Before this was fixed, the taken node kept its `next` into the list it came from. The merged list's last node then pointed into `a` or `b` on ordinary settled steps, and the sorted list's last node pointed into the unsorted list for one step. The algorithm never followed that pointer, it formed no cycle and the final list was correct, but the diagram drew it as a one-way arrow. The tests now fail on it.

Selection sort takes the chosen node off the same way: unlinking it (two writes) and clearing its own `next` and `prev` (two writes) are one procedure. The first settled step after the node leaves the unsorted list is therefore `minNode.prev = null`, where it is fully detached. The steps before that are marked `linking` (half done). The step that ends the unlink says that the node still points into the unsorted list (for example "next → 14, prev → 29") although no unsorted node points to it, and that the next two steps clear those links. Before this was fixed, the end of the unlink and `minNode.next = null` counted as settled steps on which the detached node pointed into the unsorted list. The pointer writes and the generated statements did not change: the programs already cleared both links, and only the code comments are new.

One case remains, and it concerns a node that is already unreachable: it is on no drawn list, and no node points to it.
- The node removed by deletion keeps its old links for the one step before it is freed.

No list is affected, and the tests allow this case and nothing else.

### Complexity decisions

| Operation | Best | Average | Worst | Space | Note |
|---|---|---|---|---|---|
| Traversal (forward or backward) | O(n) | O(n) | O(n) | O(1) | |
| Sequential search | O(1) | O(n) | O(n) | O(1) | |
| Insert / delete at beginning | O(1) | O(1) | O(1) | O(1) | |
| Insert / delete at end | O(1) | O(1) | O(1) | O(1) | through `tail` and `tail.prev`; no walk |
| Insert / delete at middle position p | O(1) | O(n) | O(n) | O(1) | walks p − 1 nodes from head |
| Bubble / Selection / Insertion sort | as Singly | | | O(1) | relinks nodes; more writes per move (prev too) |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(log n) | plus one O(n) walk at the end to find the new tail |

The reference table in the Phase 2 brief listed the middle operations as O(n) in every case. The app shows a **best case of O(1)**, because position 1 is reached after 0 moves from head. This is the same rule Phase 1 uses, and the step counter shows it (`Pointer moves 0`). The tests check that a middle operation at position p makes exactly p − 1 moves.

Choosing the nearer end (walking from tail for positions past the middle) would halve the worst-case walk. It would also change the established Phase 1 position semantics and code, so it was not done.

`length` is kept by the visualised list model (shown as a variable and as the "Length" statistic). The generated C++ and Python programs do not store a length field. They keep only head and tail, as the brief's `Node` definition describes.

## Phase 3: Circular Singly Linked List

Route: `/app/linked-list/circular-singly/<operation>`.

### The structure

Nodes have `data` and `next`. The list keeps `head`, `tail` and `length`, and `tail.next` is always `head`. A new node starts with `next` pointing to itself (`Node(int value) : data(value), next(this) {}`), so on its own it is already a ring of one. No `next` is ever null, and no loop over a ring tests for null. The only null tests are for an empty list (`head == null`).

### What the adapter supplies

| Field | Circular Singly behaviour |
|---|---|
| `keepsTail: true` | Functions take and update `head` and `tail`, with the same signatures as Doubly. |
| `links` | The shared procedure names, now splicing a ring: `linkFront`, `linkBack`, `linkTail`, `linkAfter`, `unlinkFront`, `unlinkAfter`, `swapAdjacent`. Circular-only: `unlinkLast` (the node before the tail closes the ring), `isolate` (`node.next = node`), `splitRing`, `takeFront` and `spliceRest` (merge sort). A write to `head` or `tail` is part of the procedure whenever the first or last node changes. |
| `code` | The node definition and the build, print and free helpers for a ring. `freeList` starts at `head.next`, frees nodes until it is back at `head`, then frees `head`. |
| `catalog` | `circularCatalog.js`: wording and complexities, merged over the shared catalog. |

### What is shared and what is not

- **Insertion and deletion** are the same shared files as Phases 1 and 2. Deletion at the end has one extra branch (`stepsBack`), which walks to the node before the tail.
- **Traversal, searching and the four sorts** have ring versions in `shared/operations/circular/`. Their loops end on `cur == head` or at `tail` and never on null. The Singly loops could only have been reused by breaking the ring first, which would teach the wrong thing.
- `LinkedList`, `Run`, `links.js` and `program.js` gained ring support: a circular `chain`, `branchOnSame` (the ring form of a null test) and the back-to-head output. Singly and Doubly output is unchanged, as the snapshots below show.

### Invariants

At every settled execution state:

- An empty list has `head == tail == null` and `length == 0`.
- A one-node list has `head == tail` and `head.next == head`.
- Otherwise, following `next` from `head` visits exactly `length` different nodes, the last one is `tail`, and `tail.next == head`. No `next` is null.
- Every other list the canvas draws (sorted ring, unsorted ring, merge sort's sub-rings) is a complete ring too, and a node on no list points to itself.

A procedure that needs several writes marks all but its last write as `linking: true` (half done, at most 4 in a row). Those steps are still shown one at a time, because each write is one line of code, but their text says the ring is not closed yet. The tests check that they hold only live nodes and no null.

One case is allowed, as in Phases 1 and 2: the node removed by deletion keeps its old `next` for the step between being unlinked and being freed. No list reaches it.

### Sorting

All four sorts relink the original nodes; no array is used.

- **Bubble:** the node before `head` is `tail`, so a pair at the front is swapped like any other. A swap is three `next` writes, plus `head` or `tail` when the pair is at that end.
- **Selection:** takes the smallest (or largest) node off the unsorted ring, makes it a ring of one, then splices it after the sorted ring's tail.
- **Insertion:** takes the head off the unsorted ring and splices it into the sorted ring. It compares with the sorted tail first, so sorted input takes one comparison per node.
- **Merge:** a ring is passed as its **last** node, which gives both ends in O(1) (`last` and `last.next`). `splitRing` cuts one ring into two with two writes, so each half is a ring again. Merging takes front nodes off two rings and splices them onto a third. When it finishes, `head = tail.next`; no walk is needed to find the tail.

### C++ and Python

Every program is complete: node, operation, build, print, free and main. Output is two lines, `head to tail: 10 20 30` and `tail -> head: 30 -> 10`. The first is printed by walking the real ring and the second by following `tail->next`, so a broken closing link would show in the output. They keep `head` and `tail` but do not store `length`.

### Visualisation

The closing link has its own colour and marker and runs under the row from the tail back to the head. Small labels at its ends (`back to 10`, `from 50`) identify it when a long list is scrolled. A one-node ring is drawn as a loop to itself. Links are laid out from the actual `next` pointers of each state, so a half-done step shows exactly where each pointer goes. Screen readers get "Circular list: 10 → 20 → back to 10."

### Complexity decisions

| Operation | Best | Average | Worst | Space | Note |
|---|---|---|---|---|---|
| Circular traversal | O(n) | O(n) | O(n) | O(1) | n moves; the last one returns to head |
| Sequential circular search | O(1) | O(n) | O(n) | O(1) | at most one round |
| Insert at beginning / end | O(1) | O(1) | O(1) | O(1) | because `tail` is kept; O(n) with only `head` |
| Insert at middle position p | O(1) | O(n) | O(n) | O(1) | p − 1 moves |
| Delete at beginning | O(1) | O(1) | O(1) | O(1) | because `tail` is kept |
| Delete at end | O(n) | O(n) | O(n) | O(1) | `tail` does not help: a node has no link to the one before it |
| Delete at middle position p | O(1) | O(n) | O(n) | O(1) | p − 1 moves |
| Bubble sort | O(n) | O(n²) | O(n²) | O(1) | best: already sorted |
| Selection sort | O(n²) | O(n²) | O(n²) | O(1) | |
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | best: sorted or reverse-sorted input (checked at both ends) |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(log n) | recursion stack |

## Phase 4: Circular Doubly Linked List

Route: `/app/linked-list/circular-doubly/<operation>`.

### The structure

Nodes have `data`, `prev` and `next`. The list keeps `head`, `tail` and `length`; `tail.next` is always `head` and `head.prev` is always `tail`. A new node starts with both links pointing to itself, so on its own it is a ring of one. No link is ever null.

### How it is built from Phases 1 to 3

- **Link procedures:** `circularDoubly.js` takes each Circular Singly procedure and inserts the matching `prev` writes after the `next` write they belong to (`extend(writes, { role: [extra writes] })`). The `next` writes, their order, comments and explanations are defined once, in Phase 3.
- **New procedure:** `unlinkBack` (`tail = tail.prev; tail.next = head; head.prev = tail`). Because the adapter has it, the shared deletion file deletes at the end without a walk, as it does for Doubly.
- **Walks, search and sorts:** the generators in `shared/operations/circular/`. The traversal gained a backward direction, and the sorts gained code keys and wording for the extra `prev` writes.
- **Insertion and deletion:** the files shared by all four types.

### Invariants

At every settled execution state:

- An empty list has `head == tail == null` and `length == 0`; a one-node list has `head == tail` and both links of the node pointing to itself.
- `A.next == B` exactly when `B.prev == A`, for every node of every ring drawn.
- Following `next` from `head`, or `prev` from `tail`, visits exactly `length` different nodes and comes back to the start; one order is the reverse of the other.
- `tail.next == head` and `head.prev == tail`.
- The same holds for the sorted ring, the unsorted ring and merge sort's sub-rings. A node on no ring points to itself both ways.

Steps inside a procedure are marked `linking: true` (half done), as in Phase 3. The longest run is 7 steps: swapping the two nodes of a two-node ring writes six links and moves `head` and `tail`. As in every phase, the node removed by deletion keeps its old links for the one step before it is freed.

### Sorting

The algorithms are Phase 3's, with the same comparisons. A swap in Bubble sort writes six links. `nxt.prev` is written before `rest.prev`, which makes a two-node ring come out right without a special case. Merge sort splits with four writes and joins the remaining ring with four, and every sub-ring is closed in both directions.

### C++ and Python

Programs print the ring from `head` along `next`, from `tail` along `prev`, and the two closing links (`tail.next: 10, head.prev: 30`), so a wrong link in either direction shows in the output. They keep `head` and `tail` but do not store `length`.

### Visualisation

There are two closing links, each in its own lane under the row: `tail.next` (amber, inner lane, "next: back to 10") and `head.prev` (violet, outer lane, "prev: back to 50"). They never cross. On long rings both ends of each link are labelled. Both are drawn from the real pointers of each state.

### Complexity decisions

| Operation | Best | Average | Worst | Space | Note |
|---|---|---|---|---|---|
| Forward / backward traversal | O(n) | O(n) | O(n) | O(1) | n moves; the last one returns to the start |
| Sequential circular search | O(1) | O(n) | O(n) | O(1) | at most one round, along `next` |
| Insert at beginning / end | O(1) | O(1) | O(1) | O(1) | 5 pointer updates (2 for an empty list) |
| Insert at middle position p | O(1) | O(n) | O(n) | O(1) | p − 1 moves, 4 pointer updates |
| Delete at beginning / end | O(1) | O(1) | O(1) | O(1) | 3 pointer updates (2 for one node); at the end this is the gain over Circular Singly's O(n) |
| Delete at middle position p | O(1) | O(n) | O(n) | O(1) | p − 1 moves, 2 pointer updates |
| Bubble sort | O(n) | O(n²) | O(n²) | O(1) | best: already sorted |
| Selection sort | O(n²) | O(n²) | O(n²) | O(1) | |
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | best: sorted or reverse-sorted input |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(log n) | recursion stack |

## Tests and verification

The tests live outside the project, in the session scratchpad.

### Phase 1 (Singly)

- **Logic tests:** every operation and variant on thousands of random and edge-case lists. They check the results, that nodes are relinked rather than copied, stability, pointer-update counts, comparison bounds, and that every code line key exists.
- **C++ / Python:** the generated programs are compiled with MSVC (`/W4`, and again with `/fsanitize=address`) and run with Python. Their output is compared with the app's final output.
- **UI tests:** puppeteer against the production build. They cover the overlay, every operation, validation, playback, code synchronisation, complexity, workspace memory and 7 viewport widths.

### Phase 2 (Doubly) — results

| Test | Result |
|---|---|
| Doubly logic and invariant test, made stricter by the stale-link fix (every `next` / `prev` of every node must match): 71,423 runs, 3,046,034 states (2,254,866 settled; head, tail and length checked on 933,525) | 123,066,138 checks, 0 failed. The same test fails 51,634 checks on the pre-fix code. |
| The same test after the selection detach fix, with selection sort's exception removed (only deletion's removed node may keep its links): 71,423 runs, 3,046,034 states (2,221,742 settled) | 122,742,802 checks, 0 failed (fewer checks because selection's half-done steps are no longer settled) |
| Selection sort strict test (selection detach fix): ascending and descending, 26 edge-case lists (empty, one node, two nodes both ways, all equal, sorted, reversed, duplicates, negatives, extreme at the head, middle and end, 20 nodes) and 3,000 random lists; 6,052 runs, 33,016 node moves | 7,724,238 checks, 0 failed. At every settled state every link is matched and an off-list node has `next` and `prev` null. Nodes, pointers and rows are identical to the pre-fix code at every state. The same test fails 98,895 checks on the pre-fix code. |
| Generated C++ (MSVC 19.51, `/W4 /permissive- /std:c++17`) | 149 programs, 0 warnings, 0 errors. After the stale-link fix, the 44 changed merge and insertion sort programs were recompiled: 0 warnings. The other 105 are byte-identical in C++, Python and app output. After the selection detach fix, the 22 selection programs (comments only) were recompiled: 0 warnings. The other 127 are byte-identical. |
| AddressSanitizer build (`/fsanitize=address`) | 149 runs, 0 reports; after the stale-link fix, 44 runs, 0 reports; after the selection detach fix, 22 runs, 0 reports |
| C++ output = Python output = app output | 149 / 149; after the stale-link fix, 44 / 44; after the selection detach fix, 22 / 22 (no program's output changed) |
| Doubly UI suite (puppeteer, production build): overlay, routes, every operation and variant, validation, playback, code highlighting at every step, complexity, workspace memory, 7 widths, console | 473 passed, 0 failed, 0 console errors (rerun after the stale-link fix: 473 passed, 0 failed; after the selection detach fix: 473 passed, 0 failed, including C++ and Python highlighting at all 35 steps of a selection sort) |
| Phase 1 (Singly) UI suite rerun: section 1 updated because Doubly is now enabled | 378 passed, 0 failed (after the stale-link fix and again after the selection detach fix: 378 passed, 0 failed) |
| Phase 1 logic test rerun (shared code changed; repeated after the stale-link fix and after the selection detach fix) | 12,456,473 checks, 0 failed; per-run hashes identical to the pre-Phase-2 code on all 8,986 runs |
| Phase 1 state / code snapshot (repeated after the stale-link fix and after the selection detach fix) | 1,307 / 1,307 identical |
| Array regression suites (production build): Traversal 52, Searching 88, quick-check 29, Sorting 72, Sorting stress 9, Insertion 86, Deletion 97, playback slider 81, header 55 | 569 passed, 0 failed, 0 console errors. The stale-link fix changed no Array source, and the Array bundle chunk differs only in the Linked List chunk's file name. Smoke rerun after the fix: Traversal 52 and quick-check 29 passed, 0 failed. The selection detach fix also changed no Array source; with the two chunk names substituted, the rebuilt Array chunk is byte-identical, and the same smoke rerun passed (52 and 29, 0 failed). |

### Known limitations (Phase 2)

- The generated programs do not store `length` (see Complexity decisions).
- Middle operations walk from head only. The best case is O(1) at position 1.
- During a bubble swap, the six pointer writes are drawn as they happen. The curved arrows of the node being moved can cross for a step.
- The node removed by deletion keeps its old `next` / `prev` for the one step between being unlinked and being freed. It is unreachable from every list, and the diagram draws it in the detached row with those arrows. No list invariant is affected. Merge, insertion and selection sort no longer do this (see Invariants).
- On phones (below 640 px) a 5-node doubly list scrolls inside the diagram, as Singly does. At 1440 px the default 5-node lists fit.

### Phase 3 (Circular Singly) — results

Run against the final source and production build.

| Check | Result |
|---|---|
| Circular logic and invariant test: 17,371 runs, 716,781 states (546,963 settled, 169,818 half done). Lists: 640 random, 41 edge cases (including every permutation of 1 to 4 nodes), and 60 and 120 nodes | 48,513,905 checks, of which 45,930,361 are invariant checks; 0 failed. At most 4 half-done states in a row |
| Control for the invariant checker: 6 deliberately broken states | all 6 detected |
| Generated C++ (MSVC 19.51, `/W4 /permissive- /std:c++17`): traversal 5, searching 11, sorting 88, insertion 17, deletion 23 | 144 programs, 0 warnings, 0 errors |
| AddressSanitizer build (`/fsanitize=address`) | 144 runs, 0 reports |
| C++ output = Python output = app output | 144 / 144 |
| Leak check (live allocations counted after `freeList`; AddressSanitizer on Windows does not detect leaks) | 144 leak-free, 0 leaking. A control without `freeList` is detected |
| Circular Singly UI suite: picker, routes, every operation and variant, validation, playback, scrubbing, code highlighting, complexity, workspace memory, 7 widths, console | 793 passed, 0 failed (run in 14 parts; each part repeats the console check) |
| Phase 1 (Singly) UI suite | 377 passed, 0 failed |
| Phase 2 (Doubly) UI suite | 472 passed, 0 failed |
| Phase 1 logic test | 12,456,473 checks, 0 failed |
| Phase 2 logic test | 122,742,802 checks, 0 failed |
| State / code snapshots against the code before Phase 3 | Singly 1,307 / 1,307 and Doubly 1,357 / 1,357 identical |
| Array suites: Traversal 52, Searching 88, quick-check 29, Sorting 72, Sorting stress 9, Insertion 86, Deletion 97, playback slider 81, header 55 | 569 passed, 0 failed |

Notes:

- The Singly and Doubly UI suites each have one check fewer than in Phase 2 (378 and 473). The check that Circular Singly is disabled no longer applies. The expectations for the enabled types, the sidebar note and the Circular Singly route were updated.
- The first full Circular UI run found one defect: merge sort on an empty list did not show `head` and `tail` at null. It was fixed in `circular/sorting/merge.js` and the suite was rerun.
- In the first regression pass the computer went to sleep. Insertion, Deletion and Sorting stress were cut off, and three timing checks failed (two in Searching, one in the Singly suite). All five suites were rerun, and the figures above are from those reruns. The Singly rerun was itself cut off by a second sleep (319 passed, 0 failed up to then), so it was run again in 13 parts that together cover the same 377 checks.
- The generated C++ and Python of Singly and Doubly were not compiled again, because the snapshots, which include that code, are identical.

### Known limitations (Phase 3)

- The generated programs do not store `length`; the visualised model does.
- Deleting the last node is O(n), a property of the structure.
- While a multi-write procedure runs, single steps show a ring that is not closed yet. They are marked and explained as half done.
- On phones, and for longer lists, the diagram scrolls inside its own box. The closing link is then only partly in view, so its labels name the node at the other end.
- The removed node keeps its old `next` for one step before it is freed, as in Phases 1 and 2.

### Phase 4 (Circular Doubly) — results

Run against the final source and production build.

| Check | Result |
|---|---|
| Circular Doubly logic and invariant test: 18,059 runs, 914,018 states (554,042 settled, 359,976 half done). Lists: 640 random, 41 edge cases (including every permutation of 1 to 4 nodes), and 60 and 120 nodes | 94,347,773 checks, of which 91,132,747 are invariant checks; 0 failed. At most 7 half-done states in a row |
| Control for the invariant checker: 11 deliberately broken states (5 of them broken only in `prev`) | all 11 detected |
| Generated C++ (MSVC 19.51, `/W4 /permissive- /std:c++17`): traversal 10, searching 11, sorting 88, insertion 17, deletion 23 | 149 programs, 0 warnings, 0 errors |
| AddressSanitizer build (`/fsanitize=address`) | 149 runs, 0 reports |
| C++ output = Python output = app output | 149 / 149 |
| Leak check (live allocations counted after `freeList`) | 149 leak-free, 0 leaking. A control without `freeList` is detected |
| Circular Doubly UI suite: picker, routes, every operation and variant, validation, playback, scrubbing, code highlighting at every step, complexity, workspace memory, 7 widths, console | 1020 distinct checks passed, 0 failed |
| Singly / Doubly / Circular Singly UI suites | 376 / 471 / 779 distinct checks passed, 0 failed |
| Singly / Doubly logic tests | 12,456,473 / 122,742,802 checks, 0 failed |
| Circular Singly logic test (2 of its 4 shards, one with fewer random lists) | 30,649,236 checks, 0 failed |
| State / code snapshots against the code before Phase 4 | Singly 1,307 / 1,307, Doubly 1,357 / 1,357, Circular Singly 1,307 / 1,307 identical |
| Diagram layouts of the three earlier types, old against new `layout.js` | 42,116 / 42,116 identical |
| Array suites: Traversal 52, quick-check 29, header 55 | 136 passed, 0 failed |

Notes:

- The UI suites ran in 13 or 14 separate parts. Each part repeats the console check; the figures count it once.
- In the three earlier UI suites only the expectations about enabled types, the sidebar note and the Circular Doubly route changed. Each has one check fewer than in Phase 3, because no type is left to be "coming soon".
- Not run again: the Array suites for Searching, Sorting, Sorting stress, Insertion, Deletion and the slider (433 checks, all passed in Phase 3). The only Array file changed is `ArrayDashboard.jsx`, and only the text of its Linked List sidebar note. The generated programs of Phases 1 to 3 were not compiled again, because the snapshots, which include that code, are identical.

### Known limitations (Phase 4)

- The generated programs do not store `length`; the visualised model does.
- Middle positions are always reached by walking forward from `head`. Walking backward from `tail` for the second half would halve the moves, not change O(n).
- The search only follows `next`.
- While a multi-write procedure runs, single steps show links that do not match yet. They are marked and explained as half done.
- On phones, and for longer lists, the diagram scrolls inside its own box. The closing links are then only partly in view, so their labels name the node at the other end.
