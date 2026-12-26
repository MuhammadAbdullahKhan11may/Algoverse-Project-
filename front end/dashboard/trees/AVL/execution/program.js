/* The complete C++ and Python programs of the AVL tree. Every one contains insert() and the rebalancing, because main builds the tree with it. */
import { programBuilder } from '../../BST/execution/program.js';
import { HEAD, MEMBERS, TAIL } from './sources.js';

export { listLines, printList } from '../../BST/execution/program.js';

export const buildProgram = programBuilder({
  name: 'AVLTree', head: HEAD, tail: TAIL, sources: MEMBERS, always: ['insert', 'retrace', 'rebalance', 'rotateRight', 'rotateLeft', 'updates'],
});
