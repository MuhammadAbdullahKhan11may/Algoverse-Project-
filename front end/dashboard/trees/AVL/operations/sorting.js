/* AVL Sort builds a balanced tree and reads it inorder. The two readings of an existing tree are the ones of the BST module. */
import { plural } from '../../BST/execution/BstRun.js';
import * as BstSorting from '../../BST/operations/sorting.js';
import { readRecursively } from '../../BST/operations/traversal.js';
import { AvlRun } from '../execution/AvlRun.js';
import { buildProgram, listLines, printList } from '../execution/program.js';
import { bstHeight, inputStrip, insertAll } from './insertion.js';

export function sortStates(variant, keys) {
  if (variant !== 'avlSort') return BstSorting.sortStates(variant, keys, AvlRun);
  const run = new AvlRun([], { operation: 'sorting', variant, codeCaption: 'AVL Sort' });
  const out = BstSorting.sorted();
  const input = inputStrip(keys);
  run.strips = [input, out];
  run.before = [...keys];
  run.step({
    line: 'build',
    title: 'AVL Sort',
    summary: 'Ready',
    explanation: `${plural(keys.length, 'value')} to sort. First every value is inserted into a new AVL tree, which stays balanced. Then the tree is read inorder.`,
    facts: [{ label: 'Values', value: keys.length }],
  });
  insertAll(run, keys, input);
  const { comparisons, rotations } = run.counters;
  run.step({
    line: 'sort.read',
    title: 'The tree is built',
    summary: 'read it inorder',
    explanation: keys.length
      ? `All values are in the tree, after ${plural(comparisons, 'comparison')} and ${plural(rotations, 'rotation')}. It has ${plural(run.tree.height(), 'level')}; an ordinary BST would have ${bstHeight(keys)}. Reading it Left → Node → Right needs no more comparisons.`
      : 'There were no values, so the tree is empty.',
    facts: [{ label: 'Comparisons', value: comparisons }, { label: 'Rotations', value: rotations }, { label: 'Levels', value: run.tree.height() }],
  });
  readRecursively(run, 'inorder', out);
  run.strips = run.strips.filter((s) => s.id !== 'calls');
  const list = out.items.map((i) => i.text);
  run.print(`Sorted: ${list.join(' ') || '(empty)'}`);
  run.step({
    line: 'report',
    phase: 'complete',
    title: 'AVL Sort completed',
    summary: `${plural(list.length, 'key')} in order`,
    explanation: list.length ? 'Inorder writes all smaller keys (left) before a node and all larger keys (right) after it. Rotations never change this order, so the output ascends.' : 'The output is empty, because there were no values.',
    facts: [{ label: 'Sorted output', value: list.join(', ') || '(empty)' }, { label: 'Comparisons', value: comparisons }, { label: 'Rotations', value: rotations }, { label: 'Levels of the tree', value: run.tree.height() }],
  });
  return run.finish();
}

const AVL_SORT = {
  cpp: [
    ['vector<int> avlSort(const vector<int>& values) {'],
    ['    AVLTree tree;', 'sort.tree'],
    ['    for (int value : values) tree.insert(value);', 'seq.insert'],
    ['    return tree.inorder();', 'sort.read'],
    ['}'],
  ],
  python: [
    ['def avl_sort(values):'],
    ['    tree = AVLTree()', 'sort.tree'],
    ['    for value in values:', 'seq.insert'],
    ['        tree.insert(value)', 'seq.insert'],
    ['    return tree.inorder()', 'sort.read'],
  ],
};

export function sortCode(lang, variant, keys) {
  if (variant !== 'avlSort') return BstSorting.sortCode(lang, variant, keys, buildProgram);
  const main = printList('Sorted', 'avlSort(values)', 'avl_sort(values)');
  return buildProgram(lang, keys, {
    members: ['inorder'],
    functions: AVL_SORT,
    build: false,
    main: { cpp: [...listLines('vector<int> values = {', '};', keys, 'build'), ...main.cpp], python: [...listLines('values = [', ']', keys, 'build'), ...main.python] },
  });
}
