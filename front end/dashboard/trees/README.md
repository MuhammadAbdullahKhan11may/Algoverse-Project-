# Trees

| Type | Phase | State | Folder |
| --- | --- | --- | --- |
| Binary Search Tree (BST) | 1 | Implemented | `BST/`, see its README |
| AVL Tree | 2 | Implemented | `AVL/`, see its README |
| Heap Tree | 3 | Implemented | `Heap tree/`, see its README |

`shared/` holds what belongs to all types: the list of types and operations with their routes (`treeTypes.js`) and the picker. A type opens because it has `ready: true` in `treeTypes.js` and a route in `ArrayDashboard.jsx`. An unknown address leads to the BST.

The AVL tree is a binary search tree, so it reuses the traversal, searching, layout and diagram of `BST/`. A change there affects both. The heap is an array, so it has its own structure and diagram. From `BST/` it only uses the strip component, `listLines` and the styles.
