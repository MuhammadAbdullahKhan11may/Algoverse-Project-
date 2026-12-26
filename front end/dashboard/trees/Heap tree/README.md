# Heap Tree

Trees, Phase 3. A binary heap as a max heap and a min heap, with traversal, searching, sorting, insertion and deletion. Route: `/app/trees/heap/<operation>`.

## The structure

A binary heap is a **complete binary tree**: every level is full except the lowest one, which is filled from the left. It is stored in an **array**, without any pointers.

| Relative of index `i` | Index |
| --- | --- |
| Parent | `(i - 1) / 2`, integer division |
| Left child | `2 * i + 1` |
| Right child | `2 * i + 2` |

The array has a fixed capacity of 15 cells. Only the cells `0 .. size - 1` belong to the heap.

| Type | Heap property | Root |
| --- | --- | --- |
| Max heap | parent ≥ children | maximum |
| Min heap | parent ≤ children | minimum |

The property only orders parents and children. There is no rule for left and right, so a heap is not a binary search tree: inorder does not sort it, and a search cannot skip a subtree.

**Equal values** are allowed, unlike in the BST and AVL modules. They are never swapped with each other. If both children are equal the left one is chosen, and search and deletion use the first matching index.

## Heapify and Build Heap

These are procedures inside the operations, not operations of their own.

- **Heapify Up** (`siftUp`) compares an element with its parent and swaps both while the element must be above. Used by insertion, and by deletion if needed.
- **Heapify Down** (`siftDown`) chooses the larger child (max) or the smaller child (min), compares it with the parent, and swaps both if needed. Used by Build Heap, extraction, deletion and Heap Sort.
- **Build Heap** runs Heapify Down at every index from `floor(n / 2) - 1` back to 0. It takes O(n), because half of the elements are leaves and only the root can go down all levels.

## Techniques

| Operation | Technique | Time | Space |
| --- | --- | --- | --- |
| Traversal | Level Order (one loop over the array, no queue) | O(n) | O(1) |
| | Preorder, Inorder, Postorder (recursive on indices) | O(n) | O(log n) |
| Searching | Search Value (linear search) | O(n) | O(1) |
| | Find Maximum | O(1) max heap, O(n) min heap | O(1) |
| | Find Minimum | O(1) min heap, O(n) max heap | O(1) |
| Sorting | Heap Sort Ascending (max heap), Descending (min heap) | O(n log n) | O(1) |
| Insertion | Insert Node, Max Heap Insertion, Min Heap Insertion | O(log n) | O(1) |
| | Build Heap | O(n) | O(1) |
| Deletion | Extract Root | O(log n) | O(1) |
| | Delete Specific Node (search O(n), repair O(log n)) | O(n) | O(1) |
| | Delete Last Node | O(1) | O(1) |

These are worst cases. The app also shows best and average cases. Output lists are not counted as space.

- **Build Heap** is a technique of Insertion, because it is the other way to fill a heap.
- **Delete Specific Node** puts the last element into the gap. That element can come from another branch, so it is compared with its new parent first: if it beats the parent it goes up, otherwise down.
- **Heap Sort** sorts inside the array: the heap shrinks at the front while the sorted section grows at the end. The input list is copied first and stays as it is.

## Input and heap type

- Up to 15 integers from -999 to 999, in any order. An empty heap is allowed.
- Build Heap arranges the input before the first step, and the first step says how. The techniques Build Heap and Heap Sort start with the unordered array and show every step of it.
- Switching the heap type keeps the values, builds the heap again and starts at step 0. Heap Sort and Max/Min Heap Insertion belong to one type, so they have no switch.
- Inserting into a full heap, deleting from an empty one and deleting a missing value are shown as results. The heap stays as it is.

## Files

| Path | Content |
| --- | --- |
| `heapCatalog.js` | techniques, samples and complexity of the operations |
| `structures/heap.js` | the heap: index formulas, both types, Heapify Up and Down, Build Heap |
| `operations/heapify.js` | the same procedures as recorded steps |
| `operations/*.js` | the five operations, and the input rules in `inputs.js` |
| `execution/HeapRun.js` | records one state per step |
| `execution/sources.js`, `program.js` | the C++ and Python programs |
| `visualization/` | tree and array, drawn from the same state |
| `styles/heap.css` | own styles; the classes start with `hp-`, because `heap-` belongs to the Heap Sort of the Array module |

The workspace, playback, Learning Panel, inputs and themes are the shared ones. In the diagram the circles, cells and lines have fixed places, and only the values move. So a line can never come off its circles.

The C++ program is a class `MaxHeap` or `MinHeap` with `int data[15]`; the Python program is the same class with a list of 15 cells. Both contain only the members the technique needs.

## Tests

- `node tests/logic.test.mjs [runs] [seed]` checks every state of random and fixed runs against a separately written model: a plain array with a recursive heapify.
- `node tests/programs.test.mjs <empty folder>` compiles and runs the C++ programs (MSVC, also with AddressSanitizer) and the Python programs, and compares both with the app.

Results of 25 December 2026:

| Test | Result |
|---|---|
| Logic, seeds 1 and 2 | 19,444 runs, 5,397,062 checks, 0 failed |
| Planted bugs | 9 of 9 found by the logic test |
| C++ programs | 298 compiled without warnings; 298 runs with AddressSanitizer, 0 reports |
| C++, Python and app | same output in 298 of 298 cases |
| Browser: steps, geometry, motion, navigation, input, playback, contrast, 7 widths | 73 jobs, 9,368 checks; one timing check (Replay) failed on the busy computer and passed when run alone |

AddressSanitizer on Windows does not report leaks. The heap uses no `new` or `delete`.

## Limitations

- Integers only, and 15 cells, so that the tree stays readable.
- On phones a full tree and array are wider than the screen and scroll inside their boxes.
- There is no "change the value of an element" (increase or decrease key).
