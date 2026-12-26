# AVL Tree

Trees, Phase 2. Five operations with 18 techniques on a real, pointer-based AVL tree. Route: `/app/trees/avl/<traversal|searching|sorting|insertion|deletion>`.

An AVL tree is a binary search tree that keeps itself balanced: at every node, the heights of the two subtrees differ by at most 1. After an insertion or deletion it restores this with rotations. So the height is always O(log n), while an ordinary BST becomes a chain when the keys arrive in sorted order (250 sorted keys: 8 levels here, 250 in the BST).

## Structure

| Path | Contents |
| --- | --- |
| `structures/tree.js` | The tree: `root`, `count` and nodes `{ id, key, left, right, height, balance }` |
| `execution/` | Step recorder with height check and rotations (`AvlRun.js`), C++ and Python sources, program builder |
| `operations/` | Insertion, deletion, sorting, samples and random input |
| `visualization/` | Node with height and balance factor, rebalancing panel, legends |
| `avlCatalog.js` | Techniques, samples, complexity |
| `components/AvlModule.jsx` | Sets up the shared `StackWorkspace` |
| `tests/` | Logic test and program test |

What an AVL tree shares with every binary search tree comes from `../BST/`: traversal, searching, the two tree readings, layout, diagram and input rules. Playback, Learning Panel, input and themes are the shared ones of the dashboard.

## Rules

- **Height** is counted in levels, as in the BST module: 0 for an empty subtree, 1 for a leaf. `height = 1 + max(height(left), height(right))`.
- **Balance factor:** `BF = height(left) - height(right)`. -1, 0 and +1 are allowed. Above +1 the node is left-heavy, below -1 right-heavy.
- **Duplicate keys are rejected**, exactly as in the BST.
- **Input:** 0 to 15 different integers from -999 to 999, inserted in the given order.

Height and balance factor are stored in the node. While an operation is on its way back up, some stored values are out of date. The diagram shows these in italics with a dashed underline until the step that updates them.

## Rotation cases

The check goes from the changed place up to the root. It updates every ancestor and rotates where the balance factor is not allowed.

| Case | Node | Child | Repair |
| --- | --- | --- | --- |
| LL | BF +2 | left child, BF 0 or +1 | rotate right at the node |
| RR | BF -2 | right child, BF 0 or -1 | rotate left at the node |
| LR | BF +2 | left child, BF -1 | rotate left at the child, then right at the node |
| RL | BF -2 | right child, BF +1 | rotate right at the child, then left at the node |

A child with BF 0 occurs only in deletions. Each rotation is six steps: remember the rising child, move the middle subtree, put the node below the child, update the lower node, update the upper node, set the pointer from above. The rebalancing panel names the case and shows its rotations and the subtree before and after.

## Techniques

**Traversal.** Inorder, preorder and postorder are recursive and show the call stack. Level order is a breadth-first search with a real queue.

**Searching.** Search by key; minimum (always left) and maximum (always right).

**Sorting.** AVL Tree Sort inserts the values into a new tree, with all rotations, and reads it inorder. The other two read the existing tree inorder (ascending) or in reverse inorder (descending) and do not change it. The output is a separate list.

**Insertion.**

- *Insert Node:* the key is linked as a leaf, then the ancestors are checked. One rotation or double rotation is enough.
- *Automatic Rebalancing:* inserts the whole key list into an empty tree, one key after the other.
- *Insert Root:* in the BST the new key always becomes the root. In an AVL tree that is not always possible. The tree is split into all smaller and all larger keys, and the new node joins both parts. If their heights differ by at most 1, the key is the new root. Otherwise it is joined further down in the taller part, and the tree is rebalanced from there. The app says which of the two happened.

**Deletion.**

- *Leaf*, *one child*, *two children* (inorder successor or predecessor) and *root* work as in the BST. Then all ancestors are checked, starting at the place where a node was unlinked.
- *Automatic Rebalancing:* deletes any node, whatever its case. A deletion can need a rotation at more than one ancestor; the sample "Two ancestors" shows this.

The first three handle their own case only. For another case they name the right technique and change nothing.

## Programs

The C++ program (C++17) owns its nodes: deleted nodes are freed with `delete`, the rest in the destructor. The Python program has the same structure. Insertion, deletion and the two tree readings print the tree in preorder as `key/height/BF`, which fixes its shape and all stored values.

## Complexity

| Operation | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- |
| Search | O(1) | O(log n) | O(log n) | O(1) |
| Minimum, maximum | O(log n) | O(log n) | O(log n) | O(1) |
| Insertion, Insert Root | O(log n) | O(log n) | O(log n) | O(log n) |
| Deletion | O(1) | O(log n) | O(log n) | O(log n) |
| One rotation | O(1) | O(1) | O(1) | O(1) |
| Inorder, preorder, postorder | O(n) | O(n) | O(n) | O(log n) |
| Level order | O(n) | O(n) | O(n) | O(n) |
| AVL Tree Sort, insertion of a whole list | O(n log n) | O(n log n) | O(n log n) | O(n) |
| Ascending, descending output | O(n) | O(n) | O(n) | O(n) |

Deleting a node with two children takes O(log n) also in the best case. The height is less than 1.45 · log2(n + 2).

## Known limitations

- Integer keys only, at most 15 in the input.
- On phones, wide trees have to be scrolled.
- In the rebalancing panel, the pictures of large subtrees (on phones from four levels) have to be scrolled.

## Tests

- `node tests/logic.test.mjs [runs] [seed]` compares every state with a separately written tree model: order, heights, balance factors, rotation cases and pointers, for all samples, small trees in every order, random trees, and long chains of insertions and deletions.
- `node tests/programs.test.mjs <empty folder>` compiles the C++ programs, plain and with AddressSanitizer, runs the Python ones, and compares both with the app (Windows, MSVC, Python).

Results of 25 December 2026:

| Test | Result |
| --- | --- |
| Logic, `30 1` and `30 2` | 4,467 runs each, 22,928,604 checks in total, 0 failed |
| C++ (MSVC, `/W4`) | 208 programs, 0 warnings; AddressSanitizer: 208 runs, 0 reports |
| C++ memory | 208 programs, every tree node freed |
| C++, Python and app compared, with heights and balance factors | 208 of 208 give the same output |
| Browser: steps on screen against the states, all 18 techniques | 0 failed |
| Browser: nodes, edges and labels do not collide or leave the diagram, 1440 and 320 px | 0 failed |
| Browser: navigation, input, playback, moving edges, 320 to 1440 px, contrast in both themes | 0 failed |
| BST and other existing modules after the change to shared files | 0 failed |

The browser tests ran in Chrome, with phones simulated by window size. They need `puppeteer-core`, which is not a dependency of this project, so they are not stored in it. AddressSanitizer on Windows does not report memory leaks, so the allocations of every program were counted instead.
