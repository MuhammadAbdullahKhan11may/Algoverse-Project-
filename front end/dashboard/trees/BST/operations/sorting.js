/*
 * Sorted output from the order of the tree. BST Sort builds a tree from the input and reads it
 * inorder; the other two read the tree that is already there. No node is moved for the output.
 */
import { BstRun, compareBanner, condition, edge, plural, relation } from '../execution/BstRun.js';
import { buildProgram, printList } from '../execution/program.js';
import { readRecursively } from './traversal.js';

const LABELS = { bstSort: 'BST Sort', ascending: 'Ascending via inorder', descending: 'Descending via reverse inorder' };
const WHY = {
  ascending: 'Inorder writes all smaller keys (left) before a node and all larger keys (right) after it. This holds at every node, so the whole output ascends.',
  descending: 'Reverse inorder writes all larger keys (right) before a node and all smaller keys (left) after it. This holds at every node, so the whole output descends.',
};
export const sorted = () => ({ id: 'output', title: 'Sorted output', note: 'a separate list; the tree stays as it is', empty: 'none yet', items: [] });

/* Inserts the values one by one, as the insert() of the program does. */
function construct(run, values, input) {
  const { tree } = run;
  values.forEach((value, i) => {
    input.items[i].status = 'current';
    let parent = null;
    let side = 'root';
    let cur = tree.root;
    run.trail = [];
    run.status = {};
    run.held = { key: value };
    run.v = { key: value, cur };
    if (!cur) run.gap = { parent: null, side: 'root', name: 'cur' };
    run.step({
      line: 'sort.insert',
      relatedLines: ['put.init'],
      title: `Insert ${value}`,
      summary: `value ${i + 1} of ${values.length}`,
      explanation: cur ? `${value} is the next value of the input. Its place is found from the root.` : `${value} is the first value, and the tree is empty.`,
      facts: [{ label: 'Value', value }, { label: 'Nodes', value: tree.count }],
    });
    while (cur) {
      side = value < cur.key ? 'left' : 'right';
      run.count('comparisons');
      run.status[cur.id] = 'compared';
      const next = cur[side];
      run.step({
        line: `put.${side}`,
        relatedLines: ['put.loop', 'put.equal'],
        cond: condition(`${value} < ${cur.key}`, side === 'left'),
        banner: compareBanner(value, cur, 'value'),
        title: `Compare ${value} with ${cur.key}`,
        summary: `${value} ${relation(value, cur)} ${cur.key}`,
        explanation: `${value} is ${side === 'left' ? 'smaller' : 'larger'}, so it belongs to the ${side} of ${cur.key}. ${next ? `Go on at ${next.key}.` : 'That place is free.'}`,
        status: { [cur.id]: 'comparing' },
        facts: [{ label: 'Comparisons', value: run.counters.comparisons }],
      });
      if (next) run.trail.push(edge(cur, side));
      parent = cur;
      cur = next;
      run.v.cur = cur;
    }
    const node = tree.node(value);
    if (parent) parent[side] = node; else tree.root = node;
    tree.count += 1;
    run.held = null;
    run.gap = null;
    run.v = { key: value, node };
    run.settle();
    run.step({
      line: parent ? (side === 'left' ? 'put.linkLeft' : 'put.linkRight') : 'put.first',
      relatedLines: ['put.create', 'put.count'],
      changed: [parent ? edge(parent, side) : 'root'],
      title: parent ? `Link ${value} as the ${side} child of ${parent.key}` : `${value} becomes the root`,
      summary: parent ? `${parent.key}.${side} = ${value}` : `root = ${value}`,
      explanation: `A new node is created and linked. The tree now has ${plural(tree.count, 'node')} on ${plural(tree.height(), 'level')}.`,
      status: { [node.id]: 'inserted' },
      facts: [{ label: 'Nodes', value: tree.count }, { label: 'Levels', value: tree.height() }],
    });
    input.items[i].status = 'compared';
  });
  run.trail = [];
  run.status = {};
}

/* The AVL tree passes its own Run and builder for the two readings. */
export function sortStates(variant, keys, Run = BstRun) {
  const build = variant === 'bstSort';
  const run = new Run(build ? [] : keys, { operation: 'sorting', variant, codeCaption: LABELS[variant] });
  const out = sorted();
  const input = { id: 'input', title: 'Input values', empty: 'none', items: keys.map((k, i) => ({ id: `v${i}`, text: k, status: 'default' })) };
  run.strips = build ? [input, out] : [{ id: 'calls', title: 'Call stack', empty: 'no call is running', items: [] }, out];
  if (build) run.before = [...keys];
  run.step({
    line: 'build',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: build
      ? `${plural(keys.length, 'value')} to sort. First every value is inserted into a new tree, then the tree is read inorder.`
      : `The tree is already ordered: smaller keys left, larger keys right. ${variant === 'ascending' ? 'Reading Left → Node → Right gives ascending order.' : 'Reading Right → Node → Left gives descending order.'}`,
    facts: [{ label: build ? 'Values' : 'Nodes', value: keys.length }],
  });
  if (build) {
    construct(run, keys, input);
    run.v = {};
    run.step({
      line: 'sort.read',
      title: 'The tree is built',
      summary: 'read it inorder',
      explanation: keys.length
        ? `All values are in the tree, after ${plural(run.counters.comparisons, 'comparison')}. Reading it Left → Node → Right needs no more comparisons between keys.`
        : 'There were no values, so the tree is empty.',
      facts: [{ label: 'Comparisons', value: run.counters.comparisons }, { label: 'Levels', value: run.tree.height() }],
    });
  }
  readRecursively(run, variant === 'descending' ? 'reverse' : 'inorder', out);
  run.strips = run.strips.filter((s) => s.id !== 'calls');
  const list = out.items.map((i) => i.text);
  run.print(`${build ? 'Sorted' : variant === 'ascending' ? 'Ascending' : 'Descending'}: ${list.join(' ') || '(empty)'}`);
  if (!build) run.printTree();
  run.step({
    line: 'report',
    relatedLines: build ? [] : ['print'],
    phase: 'complete',
    title: build ? 'BST Sort completed' : 'Sorted output completed',
    summary: `${plural(list.length, 'key')} in order`,
    explanation: list.length ? `${WHY[variant === 'descending' ? 'descending' : 'ascending']} The nodes were only read, not moved.` : 'The output is empty, because the tree is empty.',
    facts: [{ label: 'Sorted output', value: list.join(', ') || '(empty)' }, ...(build ? [{ label: 'Comparisons', value: run.counters.comparisons }] : []), { label: 'Levels of the tree', value: run.tree.height() }],
  });
  return run.finish();
}

const BST_SORT = {
  cpp: [
    ['vector<int> bstSort(const vector<int>& values) {'],
    ['    BST tree;', 'sort.tree'],
    ['    for (int value : values) tree.insert(value);', 'sort.insert'],
    ['    return tree.inorder();', ['sort.read', 'sort.done']],
    ['}'],
  ],
  python: [
    ['def bst_sort(values):'],
    ['    tree = BST()', 'sort.tree'],
    ['    for value in values:', 'sort.insert'],
    ['        tree.insert(value)', 'sort.insert'],
    ['    return tree.inorder()', ['sort.read', 'sort.done']],
  ],
};

export function sortCode(lang, variant, keys, builder = buildProgram) {
  if (variant === 'bstSort') {
    const main = printList('Sorted', 'bstSort(values)', 'bst_sort(values)');
    return buildProgram(lang, keys, {
      members: ['inorder'],
      functions: BST_SORT,
      build: false,
      main: {
        cpp: [[`vector<int> values = {${keys.join(', ')}};`, 'build'], ...main.cpp],
        python: [[`values = [${keys.join(', ')}]`, 'build'], ...main.python],
      },
    });
  }
  const descending = variant === 'descending';
  const main = printList(descending ? 'Descending' : 'Ascending', `tree.${descending ? 'reverseInorder' : 'inorder'}()`, `tree.${descending ? 'reverse_inorder' : 'inorder'}()`);
  return builder(lang, keys, {
    members: [descending ? 'reverseInorder' : 'inorder', 'print'],
    main: { cpp: [...main.cpp, ['tree.print();  // the tree is unchanged', 'report']], python: [...main.python, ['tree.print()  # the tree is unchanged', 'report']] },
  });
}
