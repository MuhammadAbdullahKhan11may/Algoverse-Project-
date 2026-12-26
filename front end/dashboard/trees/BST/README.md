# Binary Search Tree

Trees, Phase 1. Five operations with 18 techniques on a real, pointer-based binary search tree. Route: `/app/trees/bst/<traversal|searching|sorting|insertion|deletion>`.

At every node, all keys in the left subtree are smaller and all keys in the right subtree are larger. This BST does not balance itself.

## Structure

| Path | Contents |
| --- | --- |
| `structures/tree.js` | The tree: `root`, `count` and nodes `{ id, key, left, right }` |
| `execution/` | Step recorder (`BstRun.js`), C++ and Python sources, program builder |
| `operations/` | The algorithms, samples and random input, input rules |
| `visualization/` | Layout, diagram, legends |
| `bstCatalog.js` | Techniques, samples, complexity |
| `components/BstModule.jsx` | Sets up the shared `StackWorkspace` |
| `tests/` | Logic test and program test |

An operation runs its algorithm on the tree and records a state after every meaningful statement. A state names the program line by a key, so C++, Python, diagram and explanation always belong to the same step. Playback, Learning Panel, input and themes are the shared ones.

## Rules

- **Node:** a key and the pointers `left` and `right`.
- **Duplicate keys are rejected.** An insertion compares the key, reports "duplicate" and changes nothing. The key list may not contain a key twice either, also for BST Sort.
- **Input:** 0 to 15 different integers from -999 to 999. They are inserted in the given order, which decides the shape.
- **Height** is counted in levels: 0 for the empty tree, 1 for one node.
- A search or walk makes one comparison per node: smaller, equal or larger.

## Techniques

**Traversal.** Inorder, preorder and postorder are recursive and show the call stack. Level order is a breadth-first search with a real queue.

**Searching.** Search by key; minimum (always left) and maximum (always right).

**Sorting.** BST Sort inserts the values into a new tree and reads it inorder. The other two read the existing tree inorder (ascending) or in reverse inorder (descending). The output is a separate list; no node is moved. Inorder ascends because at every node all smaller keys are written before it and all larger keys after it.

**Insertion.**

- *Insert Root:* the key is linked as a leaf and then rotated over its parents until it is the root. Each rotation changes three pointers, which are three steps. The result is the same as splitting the tree at the key: smaller keys left, larger keys right.
- *Insert Left Child, Insert Right Child:* a parent is chosen, but the key is searched from the root. Only if that search ends at the chosen place is the node linked. This checks the parent and all ancestors. Otherwise the insertion is rejected, and the reason and the valid place are shown.
- *Insert into Empty Tree:* rejected if the tree has a root.

**Deletion.**

- *Leaf:* the pointer to it becomes null.
- *One child:* the pointer to it changes to the child.
- *Two children:* the node keeps its place and gets the key of its inorder successor (smallest key on the right) or predecessor (largest on the left), as chosen. That neighbour has at most one child and is unlinked instead.
- *Root:* all of these cases at the root pointer.

Each technique handles its own case. For a node of another case it names the right technique and changes nothing. When a technique is chosen, a key that does not fit it is replaced by one of the same tree that does.

While pointers are rewritten, the diagram says "Update in progress" and the nodes stay where they are; only the edges change. Then the tree is laid out again.

## Programs

The C++ program (C++17) owns its nodes: deleted nodes are freed with `delete`, the rest in the destructor. The Python program has the same structure; an unlinked node is released because nothing refers to it. Insertion, deletion and the two tree readings also print the tree inorder and preorder, which together fix its shape.

## Complexity

n nodes, height h, largest width w.

| Operation | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- |
| Search, minimum, maximum | O(1) | O(log n) | O(n) | O(1) |
| Insert a child, all deletions | O(1) | O(log n) | O(n) | O(1) |
| Insert Root | O(1) | O(log n) | O(n) | O(h) |
| Insert into Empty Tree | O(1) | O(1) | O(1) | O(1) |
| Inorder, preorder, postorder | O(n) | O(n) | O(n) | O(h) |
| Level order | O(n) | O(n) | O(n) | O(w) |
| BST Sort | O(n log n) | O(n log n) | O(n²) | O(n) |
| Ascending, descending output | O(n) | O(n) | O(n) | O(n) |

The averages hold for keys in random order. The time depends on h, and keys that arrive in sorted order form a chain with h = n.

## Diagram

The column of a node is the rank of its key, the row is its depth. So nodes never overlap, no edge crosses a node, and the keys ascend from left to right. Large trees scroll inside the diagram, which follows the current node.

## Known limitations

- Integer keys only, at most 15 in the input.
- A parent may be far from the middle of its children, because columns follow the sorted order.
- On phones, wide trees have to be scrolled.

## Tests

- `node tests/logic.test.mjs [runs] [seed]` compares every state with a separately written tree model, for all samples, all trees of up to 5 keys, random trees, and chains of insertions and deletions.
- `node tests/programs.test.mjs <empty folder>` compiles the C++ programs, plain and with AddressSanitizer, runs the Python ones, and compares both with the app (Windows, MSVC, Python).

Results of 25 December 2026:

| Test | Result |
| --- | --- |
| Logic, `60 1` and `60 2` | 17,583 runs each, 11,153,000 checks in total, 0 failed |
| C++ (MSVC, `/W4`) | 162 programs, 0 warnings; AddressSanitizer: 162 runs, 0 reports |
| C++ memory | 162 programs, every tree node freed |
| C++, Python and app compared | 162 of 162 give the same output |
| Browser: steps on screen against the states, all 18 techniques | 0 failed |
| Browser: nodes, edges and labels do not collide or leave the diagram, 1440 and 320 px | 0 failed |
| Browser: picker, input, playback, moving edges, 320 to 1440 px, contrast in both themes | 0 failed |
| Existing modules after the change to shared files | 77 test jobs, 0 failed |

The browser tests ran in Chrome, with phones simulated by window size. They need `puppeteer-core`, which is not a dependency of this project, so they are not stored in it. AddressSanitizer on Windows does not report memory leaks, so the allocations of every program were counted instead.
