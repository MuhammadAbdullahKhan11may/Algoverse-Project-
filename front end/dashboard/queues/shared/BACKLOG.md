# Failed Test Cases — Phase 2

All documented defects, deferred enhancements and accepted limitations. Last update: 26 December 2026, after Algorithms Phase 2. The entries come from existing reports and READMEs; no new audit was made.

| Category | Entries |
| --- | --- |
| A. Confirmed Defect / Test Case | 3 |
| B. Deferred Enhancement | 8 |
| C. Known Limitation / Accepted Behavior | 23 |
| D. Already Fixed / Obsolete | 12 |
| **Total** | **46** |

**Status:** *Pending*, *Passed*, *Failed*, *Fixed*, *Deferred*, *Accepted* or *Obsolete*. No entry is pending or failed.

## Overview

| ID | Module | Problem | Category | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| FT-01 | Stack Phases 1–2; Queue Phases 1–5 | Green card after overflow or underflow | D | Medium | Fixed |
| FT-02 | Shared theme | Low contrast of the Generate button | D | Medium | Fixed |
| FT-03 | Queue Phases 1–3 (Linear, Circular, Priority) | Blank row in the Python code | D | Low | Fixed |
| FT-04 | Stack Based on Linked List | Detached sorting arrows | D | High | Fixed |
| FT-05 | Linked List, all four types | Detached sorting arrows | D | High | Fixed |
| FT-06 | Linked List Phases 1–2 | Stale links while sorting | D | High | Fixed |
| FT-07 | Linked List Phase 3 (Circular Singly) | Merge sort on an empty list | D | Medium | Fixed |
| FT-08 | Linked List Phases 3–4 | Closing arrows partly hidden | D | Low | Obsolete |
| FT-09 | Linked List Phases 2 and 4 | Colour of changed `prev` arrows | D | Low | Obsolete |
| FT-10 | Linked List Phases 1–4 | Complexity of middle insertion and deletion | D | Medium | Obsolete |
| FT-11 | Linked List: Singly and Doubly | Diagram overflows at `cur == null` | A | Low | Fixed |
| FT-12 | Queue Phase 5 (Circular Deque) | Circular Deque drawn as a row | B | Low | Deferred |
| FT-13 | Linked List Phases 1–4 | Long lists scroll inside the diagram | C | Low | Accepted |
| FT-14 | Linked List Phases 2 and 4 | Arrows cross during a bubble swap | C | Low | Accepted |
| FT-15 | Linked List Phases 1–4 | Deleted node keeps its links for one step | C | Low | Accepted |
| FT-16 | Linked List Phases 1–4 | Generated C++ has no length variable | C | Low | Accepted |
| FT-17 | Linked List Phases 1–4 | `→` in texts, `->` in code | C | Low | Accepted |
| FT-18 | Linked List picker, Stack picker | "Press Esc" hint touches the cards | A | Low | Fixed |
| FT-19 | Queue Phase 4 (Deque); Trees: AVL and Heap | Replay check failed on a busy computer | A | Low | Passed |
| FT-20 | Graph; its Learning Panel | Weight 0 was rejected | D | High | Fixed |
| FT-21 | Trees: Heap | Labels outside the drawing | D | Medium | Fixed |
| FT-22 | Hash Tables | Resizing and clean-up of tombstones | B | Low | Deferred |
| FT-23 | Hash Tables | Other keys and hash functions | B | Low | Deferred |
| FT-24 | Graph; Algorithms Phase 1 | Undo and saved graphs | B | Medium | Deferred |
| FT-25 | Algorithms Phase 1 | Skip between passes or phases | B | Low | Deferred |
| FT-26 | Algorithms Phase 1 | Compare two algorithms side by side | B | Low | Deferred |
| FT-27 | Algorithms Phase 2 | Condensed graph of the strong components | B | Low | Deferred |
| FT-28 | Algorithms Phase 2 | Drawing of the Union-Find trees | B | Low | Deferred |
| FT-29 | Queue: Linear, Circular, Deque, Circular Deque | Sorting needs O(n) extra space | C | Low | Accepted |
| FT-30 | Queue: Linear | Search reads by index | C | Low | Accepted |
| FT-31 | Queue: Priority Queue | DEQUEUE takes O(n) | C | Low | Accepted |
| FT-32 | Queue: Priority Queue | Sorting starts from arrival order | C | Low | Accepted |
| FT-33 | Queue: Linear | Elements that already left are 0 in the programs | C | Low | Accepted |
| FT-34 | Queue; Hash Tables; BST; AVL; Heap; Graph; Algorithms 1–2 | Fixed input limits | C | Low | Accepted |
| FT-35 | Hash Tables: Quadratic Probing | Insertion can fail with free slots left | C | Low | Accepted |
| FT-36 | Hash Tables; BST; AVL; Heap | Wide diagrams scroll in their box | C | Low | Accepted |
| FT-37 | Trees: BST | Parents are not centred above their children | C | Low | Accepted |
| FT-38 | Trees: Heap | No increase or decrease key | C | Low | Accepted |
| FT-39 | Graph; Algorithms Phase 1 | Lines and labels can touch in crowded graphs | C | Low | Accepted |
| FT-40 | Graph | A manual layout can be tight on a phone | C | Low | Accepted |
| FT-41 | Algorithms Phases 1–2 | Dense graphs give long runs | C | Low | Accepted |
| FT-42 | Algorithms Phase 1: Floyd-Warshall | Only improvements are single steps | C | Low | Accepted |
| FT-43 | Algorithms Phases 1–2 | One result is shown | C | Low | Accepted |
| FT-44 | Algorithms Phase 2: components | Colours repeat after four components | C | Low | Accepted |
| FT-45 | Queue; Hash Tables; Trees; Graph; Algorithms 1–2 | Limits of the tests | C | Low | Accepted |
| FT-46 | Algorithms Phase 1: distances | Unweighted edges count as 1 | C | Low | Accepted |

## A. Confirmed Defect / Test Case

### FT-11 — Diagram overflows at `cur == null`

- **ID:** FT-11
- **Module:** Linked List: Singly and Doubly
- **Category:** A. Confirmed Defect / Test Case
- **Description:** In the last three traversal steps the diagram box scrolled sideways.
- **Source:** Backlog Phase 1 (see History); `linklist/README.md`
- **Expected Behavior:** The default list fits its box at 1440 px.
- **Actual / Known Behavior:** 54 px too wide (Singly), 40 px (Doubly).
- **Reproduction Conditions:** Traversal, default five nodes, 1440 × 900 px, dark theme.
- **Verification Procedure:** Measure `scrollWidth - clientWidth` of `.ll-stage` at every step.
- **Status:** Fixed
- **Priority:** Low
- **Test result, 26 December 2026:** failed before the fix (54 px and 40 px in the last three steps), passed after it (0 px in every step of all four types).
- **Cause:** the 46 px `null` marker reserved a whole node column.
- **Fix:** `linklist/shared/visualization/layout.js` reserves only the marker's own width. In the Singly layout for wide screens the marker also stands 20 px closer to the last node. The spacing between nodes is unchanged, so the earlier reason for deferring no longer applies.
- **Regression check:** old and new layout compared for 19,120 layouts of all four types and all operations. Only the marker, the labels above it and the unused width changed. 117,594 checks, 0 failed.

### FT-18 — "Press Esc" hint touches the cards

- **ID:** FT-18
- **Module:** Linked List picker, Stack picker
- **Category:** A. Confirmed Defect / Test Case
- **Description:** There was no space between the last card and the hint.
- **Source:** Backlog Phase 2 (see History); report of Hash Tables
- **Expected Behavior:** 14 px, as in the other pickers.
- **Actual / Known Behavior:** 0 px.
- **Reproduction Conditions:** Open the picker at 1440, 1024 or 390 px.
- **Verification Procedure:** Measure the gap between the lowest `.ll-type` and `.ll-overlay__hint`.
- **Status:** Fixed
- **Priority:** Low
- **Test result, 26 December 2026:** failed before the fix (0 px at all three widths in both pickers), passed after it (14 px).
- **Cause:** the shared picker grid had no bottom margin, and the general rule `.dash p { margin: 0 }` overrides the hint's own margin.
- **Fix:** `linklist/shared/styles/overlay.css` gives the grid a bottom margin of 14 px.
- **Regression check:** the Queue, Hash Table and Trees pickers use the same file. Their gap is 14 px before and after. All five pickers: 15 of 15 checks.

### FT-19 — Replay check failed on a busy computer

- **ID:** FT-19
- **Module:** Queue Phase 4 (Deque); Trees: AVL and Heap
- **Category:** A. Confirmed Defect / Test Case
- **Description:** During the full browser suites, Replay at 2x was once not at the expected step after 0.9 s.
- **Source:** Test logs of Queue Phase 4 and AVL; `trees/Heap tree/README.md`
- **Expected Behavior:** Replay starts at step 0 and shows every step in order.
- **Actual / Known Behavior:** Failed under load, passed when run alone.
- **Reproduction Conditions:** Insertion, 2x speed, press Replay at the end.
- **Verification Procedure:** Record every step change for 1.6 s after Replay, eight times per module, with nothing else running.
- **Status:** Passed
- **Priority:** Low
- **Test result, 26 December 2026:** 24 of 24 passed (8 each for Deque, AVL and Heap). Step 0 after about 35 ms, step 1 after about 0.7 s, step 2 after about 1.3 s, none skipped.
- **Conclusion:** the old check depended on the speed of the computer. No defect in the app and no code change.

## B. Deferred Enhancement

### FT-12 — Circular Deque drawn as a row

- **ID:** FT-12
- **Module:** Queue Phase 5 (Circular Deque)
- **Category:** B. Deferred Enhancement
- **Description:** The ring is a row of slots with a wraparound arrow, not a circle.
- **Source:** Backlog Phase 1 (see History); report of Queue Phase 5
- **Expected Behavior:** No approved design asks for a circle.
- **Actual / Known Behavior:** Slots, wraparound, pointers and order are correct.
- **Reproduction Conditions:** Any Circular Deque operation.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

### FT-22 — Resizing and clean-up of tombstones

- **ID:** FT-22
- **Module:** Hash Tables
- **Category:** B. Deferred Enhancement
- **Description:** The capacity is fixed. Tombstones disappear only when an insertion reuses them.
- **Source:** `hashtable/README.md`; report of Hash Tables
- **Expected Behavior:** Not required.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Many entries or deletions.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

### FT-23 — Other keys and hash functions

- **ID:** FT-23
- **Module:** Hash Tables
- **Category:** B. Deferred Enhancement
- **Description:** Integer keys only, and one hash function.
- **Source:** `hashtable/README.md`; report of Hash Tables
- **Expected Behavior:** Not required.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Any input.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

### FT-24 — Undo and saved graphs

- **ID:** FT-24
- **Module:** Graph; Algorithms Phase 1
- **Category:** B. Deferred Enhancement
- **Description:** There is no undo, and a reload brings back the sample graph.
- **Source:** `graph/README.md`; `algorithms/Phase 1/README.md`; both reports
- **Expected Behavior:** Excluded from the approved tasks so far.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Edit a graph, reload the page.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Medium

### FT-25 — Skip between passes or phases

- **ID:** FT-25
- **Module:** Algorithms Phase 1
- **Category:** B. Deferred Enhancement
- **Description:** Long runs can be moved through by slider and step list only.
- **Source:** `algorithms/Phase 1/README.md`; report
- **Expected Behavior:** Not required.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Bellman-Ford or Floyd-Warshall on a large graph.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

### FT-26 — Compare two algorithms side by side

- **ID:** FT-26
- **Module:** Algorithms Phase 1
- **Category:** B. Deferred Enhancement
- **Description:** Only one algorithm is shown at a time.
- **Source:** `algorithms/Phase 1/README.md`; report
- **Expected Behavior:** Not required.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Any algorithm.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

### FT-27 — Condensed graph of the strong components

- **ID:** FT-27
- **Module:** Algorithms Phase 2
- **Category:** B. Deferred Enhancement
- **Description:** A view with one vertex per strongly connected component.
- **Source:** `algorithms/Phase 2/README.md`; report
- **Expected Behavior:** Not required.
- **Actual / Known Behavior:** Components are shown by colour and number.
- **Reproduction Conditions:** Kosaraju or Tarjan.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

### FT-28 — Drawing of the Union-Find trees

- **ID:** FT-28
- **Module:** Algorithms Phase 2
- **Category:** B. Deferred Enhancement
- **Description:** Parents are shown in a table, not as trees.
- **Source:** `algorithms/Phase 2/README.md`; report
- **Expected Behavior:** Parents and merges are shown; the form is open.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Cycle Detection using Union-Find.
- **Verification Procedure:** None; not implemented in this phase.
- **Status:** Deferred
- **Priority:** Low

## C. Known Limitation / Accepted Behavior

### FT-13 — Long lists scroll inside the diagram

- **ID:** FT-13
- **Module:** Linked List Phases 1–4
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** The diagram scrolls in its own box and follows the active node.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** As described; intended.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Long lists or narrow screens.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-14 — Arrows cross during a bubble swap

- **ID:** FT-14
- **Module:** Linked List Phases 2 and 4
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** The six pointer writes of a swap are drawn as they happen.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** True intermediate states are shown.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Bubble Sort, a swap.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-15 — Deleted node keeps its links for one step

- **ID:** FT-15
- **Module:** Linked List Phases 1–4
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** The node is unreachable but not freed yet, so its fields hold the old values.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** The step shows the real memory state.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Any deletion.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-16 — Generated C++ has no length variable

- **ID:** FT-16
- **Module:** Linked List Phases 1–4
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** A documented design choice.
- **Source:** Backlog Phase 1 (see History); `linklist/README.md`
- **Expected Behavior:** No requirement asks for it.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** C++ tab.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-17 — `→` in texts, `->` in code

- **ID:** FT-17
- **Module:** Linked List Phases 1–4
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Notation in explanations differs from program output.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** Code shows what the program prints.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Learning Panel and code tabs.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-29 — Sorting needs O(n) extra space

- **ID:** FT-29
- **Module:** Queue: Linear, Circular, Deque, Circular Deque
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Sorting sends the elements through auxiliary queues.
- **Source:** READMEs of Queue 1, 2, 4, 5; reports of Queue 1, 2, 4
- **Expected Behavior:** Sorting uses only queue operations.
- **Actual / Known Behavior:** As described. A ring could be sorted in place, but the shared version works for every type.
- **Reproduction Conditions:** Any sort.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-30 — Search reads by index

- **ID:** FT-30
- **Module:** Queue: Linear
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Search does not use only ENQUEUE and DEQUEUE.
- **Source:** `queues/phase 1/README.md`; report
- **Expected Behavior:** Search is a member of the class and may read the array.
- **Actual / Known Behavior:** As described, and said openly.
- **Reproduction Conditions:** Searching.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-31 — DEQUEUE takes O(n)

- **ID:** FT-31
- **Module:** Queue: Priority Queue
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** The queue is a sorted array, not a heap.
- **Source:** `queues/phase 3/README.md`; report
- **Expected Behavior:** The displayed complexity matches the structure.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Dequeue.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-32 — Sorting starts from arrival order

- **ID:** FT-32
- **Module:** Queue: Priority Queue
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** A queue filled with ENQUEUE is already sorted. The order 10 to 1 is for reading only.
- **Source:** `queues/phase 3/README.md`; report
- **Expected Behavior:** The sorts have something to do, and the limit is stated.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Sorting.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-33 — Elements that already left are 0 in the programs

- **ID:** FT-33
- **Module:** Queue: Linear
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** The programs enqueue zeros and remove them to build the start.
- **Source:** Report of Queue Phase 1
- **Expected Behavior:** The programs reach the same start as the app.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** "Elements that already left" above 0, code tabs.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-34 — Fixed input limits

- **ID:** FT-34
- **Module:** Queue; Hash Tables; BST; AVL; Heap; Graph; Algorithms 1–2
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Integers from -999 to 999. Queue capacity 20, priorities 1 to 10, hash capacity 2 to 23 with 12 keys, trees 15 values, graphs 15 vertices without self-loops or parallel edges.
- **Source:** READMEs and reports of these modules
- **Expected Behavior:** Input stays readable and is validated.
- **Actual / Known Behavior:** As described, with messages.
- **Reproduction Conditions:** Input above a limit.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-35 — Insertion can fail with free slots left

- **ID:** FT-35
- **Module:** Hash Tables: Quadratic Probing
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** The probes reach only about half of the slots.
- **Source:** `hashtable/README.md`; report
- **Expected Behavior:** A property of the algorithm; the table stays unchanged and the app says why.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** More than half of the slots occupied.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-36 — Wide diagrams scroll in their box

- **ID:** FT-36
- **Module:** Hash Tables; BST; AVL; Heap
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Chains, large tables, wide trees and the subtree pictures of the AVL rebalancing panel scroll, mostly on phones.
- **Source:** READMEs and reports of these modules
- **Expected Behavior:** The page itself does not scroll sideways.
- **Actual / Known Behavior:** As described; hash tables, BST and AVL follow the active place.
- **Reproduction Conditions:** Large input, narrow screen.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-37 — Parents are not centred above their children

- **ID:** FT-37
- **Module:** Trees: BST
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Columns follow the sorted order of the keys.
- **Source:** `trees/BST/README.md`
- **Expected Behavior:** Nodes and edges never collide, and keys ascend from left to right.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Uneven trees.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-38 — No increase or decrease key

- **ID:** FT-38
- **Module:** Trees: Heap
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** A value cannot be changed in place.
- **Source:** `trees/Heap tree/README.md`; report
- **Expected Behavior:** Not one of the approved operations.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** –
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-39 — Lines and labels can touch in crowded graphs

- **ID:** FT-39
- **Module:** Graph; Algorithms Phase 1
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** A few edges can touch a third vertex, and weight labels can touch.
- **Source:** `graph/README.md`; `algorithms/Phase 1/README.md`; Graph report
- **Expected Behavior:** Edges bend around vertices where there is room.
- **Actual / Known Behavior:** As described. Moving vertices or "Arrange in a circle" helps.
- **Reproduction Conditions:** Many vertices and edges.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-40 — A manual layout can be tight on a phone

- **ID:** FT-40
- **Module:** Graph
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Positions scale with the screen.
- **Source:** `graph/README.md`; report
- **Expected Behavior:** The same layout on every screen.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Arrange on a wide screen, open at phone width.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-41 — Dense graphs give long runs

- **ID:** FT-41
- **Module:** Algorithms Phases 1–2
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Up to about 3,000 steps for Bellman-Ford and 482 in the Phase 2 tests. A Bellman-Ford step then takes about 0.2 s to draw.
- **Source:** READMEs and reports of both phases
- **Expected Behavior:** Every meaningful operation is one step.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** 15 vertices with all edges.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-42 — Only improvements are single steps

- **ID:** FT-42
- **Module:** Algorithms Phase 1: Floyd-Warshall
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Pairs without improvement are compared but not shown.
- **Source:** `algorithms/Phase 1/README.md`; report
- **Expected Behavior:** No redundant steps.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Floyd-Warshall.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-43 — One result is shown

- **ID:** FT-43
- **Module:** Algorithms Phases 1–2
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** One cycle, one shortest path, one spanning tree or one topological order, even if there are more.
- **Source:** READMEs and reports of both phases
- **Expected Behavior:** A correct result, not all of them.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** Graphs with several equal results.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-44 — Colours repeat after four components

- **ID:** FT-44
- **Module:** Algorithms Phase 2: components
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Four colours are used in turn.
- **Source:** `algorithms/Phase 2/README.md`; report
- **Expected Behavior:** Components can be told apart.
- **Actual / Known Behavior:** The numbers (C1, S1, …) are always unique.
- **Reproduction Conditions:** More than four components.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-45 — Limits of the tests

- **ID:** FT-45
- **Module:** Queue; Hash Tables; Trees; Graph; Algorithms 1–2
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Browser tests ran in Chrome only, with phones simulated by window size. The scripts need `puppeteer-core` and are not in the project. AddressSanitizer on Windows does not report memory leaks.
- **Source:** READMEs and reports of these modules; History
- **Expected Behavior:** No added dependency.
- **Actual / Known Behavior:** As described.
- **Reproduction Conditions:** –
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

### FT-46 — Unweighted edges count as 1

- **ID:** FT-46
- **Module:** Algorithms Phase 1: distances
- **Category:** C. Known Limitation / Accepted Behavior
- **Description:** Dijkstra, Bellman-Ford, Floyd-Warshall and A* accept unweighted graphs.
- **Source:** `algorithms/Phase 1/README.md`; report
- **Expected Behavior:** The rule is stated.
- **Actual / Known Behavior:** The workspace says so.
- **Reproduction Conditions:** Unweighted graph.
- **Verification Procedure:** Read the diagram or text named here; no test needed.
- **Status:** Accepted
- **Priority:** Low

## D. Already Fixed / Obsolete

### FT-01 — Green card after overflow or underflow

- **ID:** FT-01
- **Module:** Stack Phases 1–2; Queue Phases 1–5
- **Category:** D. Already Fixed / Obsolete
- **Description:** The last step card was green although the operation had failed.
- **Source:** Backlog Phase 1 (see History); reports of Stack 1–2 and Queue 1–4
- **Expected Behavior:** A failed operation looks like a warning.
- **Actual / Known Behavior:** Was green; amber since Queue Phase 5.
- **Reproduction Conditions:** Pop or Dequeue on an empty structure.
- **Verification Procedure:** `qaudit.js`, 14 of 14 (25 December 2026). Not rerun.
- **Status:** Fixed
- **Priority:** Medium

### FT-02 — Low contrast of the Generate button

- **ID:** FT-02
- **Module:** Shared theme
- **Category:** D. Already Fixed / Obsolete
- **Description:** The button text was below 4.5:1 in the dark theme.
- **Source:** Backlog Phase 1 (see History); reports of Stack 1–2 and Queue 1–4
- **Expected Behavior:** At least 4.5:1.
- **Actual / Known Behavior:** Was 4.14:1; now 4.86:1, hover 4.57:1.
- **Reproduction Conditions:** Dark theme, any Generate button.
- **Verification Procedure:** `qaudit.js`, 14 of 14 (25 December 2026). Not rerun.
- **Status:** Fixed
- **Priority:** Medium

### FT-03 — Blank row in the Python code

- **ID:** FT-03
- **Module:** Queue Phases 1–3 (Linear, Circular, Priority)
- **Category:** D. Already Fixed / Obsolete
- **Description:** A long print line left a blank row above it.
- **Source:** Backlog Phase 1 (see History); report of Queue Phase 4
- **Expected Behavior:** No blank row.
- **Actual / Known Behavior:** Fixed by splitting the statement.
- **Reproduction Conditions:** 1440 px, Python tab.
- **Verification Procedure:** `qaudit.js`, 3 of 3 (25 December 2026). Not rerun.
- **Status:** Fixed
- **Priority:** Low

### FT-04 — Detached sorting arrows

- **ID:** FT-04
- **Module:** Stack Based on Linked List
- **Category:** D. Already Fixed / Obsolete
- **Description:** Arrows left their nodes while nodes moved.
- **Source:** Backlog Phase 1 (see History); reports of Queue 2–5
- **Expected Behavior:** Arrows stay attached in every frame.
- **Actual / Known Behavior:** Fixed with `attachedLinks.js`.
- **Reproduction Conditions:** Bubble or Merge Sort, jump along the timeline.
- **Verification Procedure:** `playarr.js` (25 December 2026). Not rerun.
- **Status:** Fixed
- **Priority:** High

### FT-05 — Detached sorting arrows

- **ID:** FT-05
- **Module:** Linked List, all four types
- **Category:** D. Already Fixed / Obsolete
- **Description:** Same cause as FT-04.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** Arrows stay attached in every frame.
- **Actual / Known Behavior:** Fixed in `ListCanvas.jsx`.
- **Reproduction Conditions:** Bubble or Merge Sort, jump along the timeline.
- **Verification Procedure:** `larrows.js`, `playarr.js` (25 December 2026). Not rerun.
- **Status:** Fixed
- **Priority:** High

### FT-06 — Stale links while sorting

- **ID:** FT-06
- **Module:** Linked List Phases 1–2
- **Category:** D. Already Fixed / Obsolete
- **Description:** Merge, insertion and selection sort kept outdated links.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** Links match the list at every step.
- **Actual / Known Behavior:** Fixed in Linked List Phase 2.
- **Reproduction Conditions:** Any of the three sorts.
- **Verification Procedure:** Doubly logic and invariant test. Not rerun.
- **Status:** Fixed
- **Priority:** High

### FT-07 — Merge sort on an empty list

- **ID:** FT-07
- **Module:** Linked List Phase 3 (Circular Singly)
- **Category:** D. Already Fixed / Obsolete
- **Description:** `head` and `tail` were not shown at null.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** Both are shown at null.
- **Actual / Known Behavior:** Fixed in `circular/sorting/merge.js`.
- **Reproduction Conditions:** Merge sort, empty list.
- **Verification Procedure:** Circular UI suite. Not rerun.
- **Status:** Fixed
- **Priority:** Medium

### FT-08 — Closing arrows partly hidden

- **ID:** FT-08
- **Module:** Linked List Phases 3–4
- **Category:** D. Already Fixed / Obsolete
- **Description:** Reported for narrow screens.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** The closing link can be followed.
- **Actual / Known Behavior:** Not reproducible: links are complete and labelled at both ends.
- **Reproduction Conditions:** 320, 360 and 390 px.
- **Verification Procedure:** `narrow.js`, 12 of 12 (25 December 2026). Not rerun.
- **Status:** Obsolete
- **Priority:** Low

### FT-09 — Colour of changed `prev` arrows

- **ID:** FT-09
- **Module:** Linked List Phases 2 and 4
- **Category:** D. Already Fixed / Obsolete
- **Description:** Changed `prev` arrows did not take the changed colour.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** Changed arrows have the changed colour.
- **Actual / Known Behavior:** Not reproducible: corrected in Linked List Phase 4.
- **Reproduction Conditions:** A step that changes `prev`.
- **Verification Procedure:** UI check of Phase 4. Not rerun.
- **Status:** Obsolete
- **Priority:** Low

### FT-10 — Complexity of middle insertion and deletion

- **ID:** FT-10
- **Module:** Linked List Phases 1–4
- **Category:** D. Already Fixed / Obsolete
- **Description:** The displayed complexity was questioned.
- **Source:** Backlog Phase 1 (see History)
- **Expected Behavior:** O(1) best, O(n) average and worst.
- **Actual / Known Behavior:** Not reproducible: the text is right, 192 of 192 cases.
- **Reproduction Conditions:** Insertion and deletion at a position.
- **Verification Procedure:** Engine count (25 December 2026). Not rerun.
- **Status:** Obsolete
- **Priority:** Medium

### FT-20 — Weight 0 was rejected

- **ID:** FT-20
- **Module:** Graph; its Learning Panel
- **Category:** D. Already Fixed / Obsolete
- **Description:** 0 meant "no edge" in the matrix, so an edge could not have the weight 0.
- **Source:** Final report of the Graph module; report of the zero-weight fix
- **Expected Behavior:** 0 is a valid weight, and a missing edge looks different.
- **Actual / Known Behavior:** Fixed: `null` is a missing edge. The Learning Panel sentence about 0 and – was corrected as well.
- **Reproduction Conditions:** Weighted graph, edge with weight 0.
- **Verification Procedure:** `graph/tests/logic.test.mjs` and the zero-weight browser test. Not rerun for this backlog.
- **Status:** Fixed
- **Priority:** High

### FT-21 — Labels outside the drawing

- **ID:** FT-21
- **Module:** Trees: Heap
- **Category:** D. Already Fixed / Obsolete
- **Description:** In Find Minimum and Find Maximum, labels stuck out of the diagram.
- **Source:** Final report of the Heap phase
- **Expected Behavior:** All labels are inside.
- **Actual / Known Behavior:** Fixed and retested in the same phase.
- **Reproduction Conditions:** Searching, Find Minimum or Find Maximum.
- **Verification Procedure:** Geometry check of the Heap suite. Not rerun.
- **Status:** Fixed
- **Priority:** Medium

## History

The backlog as it was before 26 December 2026, unchanged except for deeper heading levels. The status of FT-11 and FT-18 in it is out of date; see above.

### Failed Test Cases — Phase 1

Defects and open questions found outside the phase in which they were caused. Last audit: 25 December 2026, after Queue Phase 5.

**Status:** *Open* – confirmed, not fixed · *Verified* – checked, works as designed, not a defect · *Fixed* · *Not Reproducible* · *Deferred* – confirmed or proposed, left for later with a reason.

| ID | Module and phase | Problem | Category | Severity | Status |
| --- | --- | --- | --- | --- | --- |
| FT-01 | Stack 1–2, Queue 1–5 | Overflow and underflow step card was green | Visualization | Medium | Fixed (Queue Phase 5) |
| FT-02 | Shared theme | Dark Generate button contrast below 4.5:1 | Accessibility | Medium | Fixed (Queue Phase 5) |
| FT-03 | Queue 1–3 | Blank row in the Python code at 1440 px | Cosmetic | Low | Fixed (Queue Phase 5) |
| FT-04 | Stack 2 | Sorting arrows detached from their nodes | Visualization | High | Fixed (this audit) |
| FT-05 | Linked List 1–4 | Sorting arrows detached from their nodes | Visualization | High | Fixed (this audit) |
| FT-06 | Linked List 1–2 | Stale links during merge, insertion and selection sort | Functional | High | Fixed (Linked List Phase 2) |
| FT-07 | Linked List 3 | Merge sort on an empty list did not show `head` and `tail` at null | Functional | Medium | Fixed (Linked List Phase 3) |
| FT-08 | Linked List 3–4 | Closing arrows partly hidden on narrow screens | Responsive | Low | Not Reproducible |
| FT-09 | Linked List 2, 4 | `prev` arrow colour inconsistent | Visualization | Low | Not Reproducible |
| FT-10 | Linked List 1–4 | Complexity of middle insertion and deletion inaccurate | Documentation | Medium | Not Reproducible |
| FT-11 | Linked List 1–2 | Diagram overflows its box at `cur == null`, 1440 px | Cosmetic | Low | Deferred |
| FT-12 | Queue 5 | Circular Deque is drawn as a row of slots, not a circle | Enhancement | – | Deferred |
| FT-13 | Linked List 1–4 | Long lists scroll inside the diagram | Responsive | – | Verified |
| FT-14 | Linked List 2, 4 | Arrows cross for a step during a bubble swap | Visualization | – | Verified |
| FT-15 | Linked List 1–4 | A deleted node keeps its old links for one step | Visualization | – | Verified |
| FT-16 | Linked List 1–4 | Generated C++ has no length variable | Documentation | – | Verified |
| FT-17 | Linked List 1–4 | `→` in explanations, `->` in code and output | Cosmetic | – | Verified |

#### Fixed in this audit

##### FT-04 — Stack Based on Linked List: detached arrows

- **Reproduction:** input `29,10,14,37,13`. Bubble Sort descending, jump to step 6 (217 px off). Merge Sort ascending, jump to step 44 (123 px off). On the old code arrows were off their nodes during 21 of 26 (Bubble) and 13 of 26 (Merge) jumps, and never once the step had settled.
- **Cause:** node moves and arrow moves were separate animations. An arrow that is new in a step was drawn at its final position at once, while its nodes were still travelling for about 0.4 s. The pointer data was always correct. On a busy computer the gap lasted longer, which is why the original test failed only sometimes.
- **Fix:** only the nodes animate. Every arrow end is computed from the current position of its node in each frame (`linklist/shared/visualization/attachedLinks.js`, used by `LinkedStackCanvas.jsx`).
- **Visible change:** a pointer that is rewritten while its nodes stand still now switches to its new target at once, with the usual highlight, instead of sweeping across.
- **Test:** `playarr.js` reads arrow ends and node boxes at every painted frame during single jumps, 40 fast jumps, next and previous, play, pause, resume and new input (limit 2.5 px).
- **Evidence:** old build fails, up to 215 px (Merge) and 286 px (Bubble). New build passes for Bubble, Merge and Insertion Sort, Push and Pop, 0.0 px in every reading.

##### FT-05 — Linked List, all four types: detached arrows

- **Reproduction:** Bubble or Merge Sort, any type, jump along the timeline. Arrows were off during 18–22 of 24 jumps, by 107–301 px.
- **Cause and fix:** as FT-04, in `ListCanvas.jsx`. A removed arrow now also fades out before its node does.
- **Test:** `larrows.js` before and after; `playarr.js` after.
- **Evidence:** 8 of 8 type and algorithm combinations failed before. After the fix, all 16 Linked List scenarios of `playarr.js` pass.

#### Fixed earlier, rechecked where stated

- **FT-01** — Reproduction: Pop or Dequeue on an empty structure. Files: `stacks/phase 1` `StackVisualization.jsx`, `stack.css`. Now amber, like the result card. Test: `qaudit.js`, 5 queues and 2 stacks in both themes, 14 of 14 passed in this audit.
- **FT-02** — Reproduction: dark theme, any Generate button; was 4.14:1. Files: `Theme/theme.css` (`--button-fill`), `dashboard.css`. Test: `qaudit.js`, 14 of 14 passed in this audit: dark 4.86:1, hover 4.57:1; light 5.37:1, hover 4.87:1.
- **FT-03** — Reproduction: Python line `print("Front to rear: (empty)")` at 1440 px. The statement is split over two lines. Test: `qaudit.js`, 3 of 3 passed in this audit.
- **FT-06** — Test: Doubly logic and invariant test; it fails 51,634 checks on the old code and none on the fixed code. Evidence reused, source unchanged (see `linklist/README.md`).
- **FT-07** — Fixed in `circular/sorting/merge.js`. Test: Circular UI suite. Evidence reused, source unchanged.

#### Not reproducible

- **FT-08** — Checked both circular types at 320, 360 and 390 px with 5 and 9 nodes: closing links are complete, a label for each is in view at both ends of the diagram, and the page does not scroll sideways. Test: `narrow.js`, 12 of 12.
- **FT-09** — Changed `prev` arrows take the changed colour in the current code. It was corrected in Linked List Phase 4; evidence reused from that phase's UI check.
- **FT-10** — The engine makes exactly `position − 1` moves in 192 of 192 cases (4 types, insertion and deletion, 3–8 nodes). The displayed O(1) best and O(n) average and worst are right.

#### Deferred

- **FT-11** — Reproduction: Traversal, default 5-node list, 1440 px, last three steps. The box scrolls sideways by 54 px (Singly) and 40 px (Doubly); the page does not scroll, and the circular types are not affected. Test: `nullcol.js`. Reason: narrowing the `null` column still leaves 18 px in Singly, so a full fix changes the node spacing shared by all four types.
- **FT-12** — The slots, wraparound in both directions, pointer labels and logical order are correct. No approved design asks for a circle, so this would be a new feature.

#### Verified, not defects

- **FT-13** — Intended: the diagram scrolls in its own box and follows the active node.
- **FT-14** — The six pointer writes of a swap are drawn as they happen. This is a true intermediate state.
- **FT-15** — The node is unreachable from the list but not freed yet, so its fields still hold the old values.
- **FT-16** — Documented design choice, listed in `linklist/README.md`.
- **FT-17** — `→` is notation in text and diagrams; `->` is what the programs contain and print.

#### Testing limitations

- Browser tests ran in Chrome only; phones are simulated by window size.
- `playarr.js`, `larrows.js`, `narrow.js`, `qaudit.js` and `nullcol.js` need `puppeteer-core`, which is not a dependency of this project, so they are not stored in it.
- AddressSanitizer on Windows does not report memory leaks.

### Failed Test Cases — Phase 2

Found while the Hash Tables module was built. Last update: 25 December 2026.

| ID | Module and phase | Problem | Category | Severity | Status |
| --- | --- | --- | --- | --- | --- |
| FT-18 | Linked List picker, Stack picker | The "Press Esc" hint touches the cards above it | Cosmetic | Low | Open |

##### FT-18 — Picker hint without a gap

- **Reproduction:** open the Linked List or Stack picker. The gap between the last card and the hint is 0 px at 1440, 1024 and 390 px. In the Queue and Hash Table pickers it is 14 px.
- **Suggested fix:** the bottom margin that `hashtable/styles/picker.css` gives its cards.
- **Not fixed:** it is outside the Hash Tables task.
