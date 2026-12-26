/*
 * The four traversals of the complete tree in the array. Level order is one pass over the array.
 * The others are recursive on indices and show the call stack. None of them sorts.
 */
import { HeapRun, condition, listOf, plural } from '../execution/HeapRun.js';
import { buildProgram, printOut } from '../execution/program.js';
import { leftOf, levelOf, rightOf } from '../structures/heap.js';

const KINDS = {
  levelOrder: { label: 'Level order', cpp: 'levelOrder', python: 'level_order', short: 'index 0, 1, 2, …' },
  preorder: { label: 'Preorder', cpp: 'preorder', python: 'preorder', order: ['visit', 'left', 'right'], short: 'Root → Left → Right' },
  inorder: { label: 'Inorder', cpp: 'inorder', python: 'inorder', order: ['left', 'visit', 'right'], short: 'Left → Root → Right' },
  postorder: { label: 'Postorder', cpp: 'postorder', python: 'postorder', order: ['left', 'right', 'visit'], short: 'Left → Right → Root' },
};
const PARTS = { left: 'left subtree', right: 'right subtree', visit: 'the element itself' };

function visit(run, out, i, line, explanation) {
  const { heap } = run;
  run.count('visited');
  out.items.push({ id: run.id(i), text: heap.key(i), status: 'inserted' });
  run.status[run.id(i)] = 'visited';
  run.step({
    line,
    title: `Visit ${heap.key(i)} at index ${i}`,
    summary: `output ${heap.key(i)}`,
    explanation,
    mark: { [i]: 'current' },
    facts: [{ label: 'Index', value: i }, { label: 'Visited', value: `${run.counters.visited} of ${heap.size}` }],
  });
  out.items.at(-1).status = 'visited';
}

function readLevels(run, out) {
  const { heap } = run;
  for (let i = 0; i < heap.size; i += 1) {
    run.v = { i };
    visit(run, out, i, 'lvl.visit', `${heap.key(i)} is on level ${levelOf(i)} of the tree. The levels are stored one after the other, so the next index is always the next element from left to right.`);
  }
  run.v = { i: heap.size };
  run.step({
    line: 'lvl.loop',
    cond: condition(`${heap.size} < ${heap.size}`, false),
    title: heap.size ? 'All indices are read' : 'The heap is empty',
    summary: 'loop ends',
    explanation: heap.size ? `The heap ends at index ${heap.size - 1}. Cells after it do not belong to the heap.` : 'The size is 0, so the loop does not run.',
    facts: [{ label: 'Size', value: heap.size }],
  });
}

function readRecursively(run, out, variant) {
  const { heap } = run;
  const { order } = KINDS[variant];
  const calls = { id: 'calls', title: 'Call stack', note: 'the running call is on the right', empty: 'no call is running', items: [] };
  run.strips = [calls, out];
  const why = {
    preorder: (i) => `Preorder visits an element before both of its subtrees, so ${heap.key(i)} is written at once.`,
    inorder: (i) => `${leftOf(i) < heap.size ? 'Its left subtree is finished' : 'It has no left child'}, so ${heap.key(i)} is written now, before its right subtree.`,
    postorder: (i) => `${leftOf(i) < heap.size ? 'Everything below it is finished' : 'It has no children'}, so ${heap.key(i)} is written now, after its subtrees.`,
  }[variant];

  const call = (i, side, parent) => {
    const from = parent === null ? 'main.call' : `trav.${side}`;
    run.v = { i };
    if (i >= heap.size) {
      run.step({
        line: 'trav.null',
        relatedLines: [from],
        cond: condition(`${i} >= ${heap.size}`, true),
        title: parent === null ? 'The heap is empty: return' : `No ${side} child: return`,
        summary: `index ${i} is outside the heap`,
        explanation: parent === null ? 'Index 0 is already outside a heap of size 0.' : `The ${side} child of ${heap.key(parent)} would be at index ${i}, but the heap has size ${heap.size}. The call ends at once.`,
        facts: [{ label: 'Index', value: i }, { label: 'Size', value: heap.size }],
      });
      return;
    }
    calls.items.forEach((c) => { c.status = 'moving'; });
    calls.items.push({ id: run.id(i), text: heap.key(i), status: 'current' });
    run.status[run.id(i)] = 'moving';
    run.edges = parent === null ? [] : [i];
    run.step({
      line: 'trav.null',
      relatedLines: [from],
      cond: condition(`${i} >= ${heap.size}`, false),
      title: parent === null ? `Start at the root, ${heap.key(i)}` : `Go ${side} to ${heap.key(i)}`,
      summary: `call for index ${i}`,
      explanation: `${parent === null ? 'The root is at index 0.' : `The ${side} child of index ${parent} is at 2 · ${parent} + ${side === 'left' ? 1 : 2} = ${i}.`} A new call handles this subtree: ${order.map((p) => PARTS[p]).join(', then ')}.`,
      mark: { [i]: 'comparing' },
      facts: [{ label: 'Index', value: i }, { label: 'Calls on the stack', value: calls.items.length }],
    });
    run.edges = [];
    order.forEach((part) => {
      if (part === 'visit') { run.v = { i }; visit(run, out, i, 'trav.visit', why(i)); } else call(part === 'left' ? leftOf(i) : rightOf(i), part, i);
    });
    calls.items.pop();
    if (parent === null) return;
    calls.items.at(-1).status = 'current';
    run.v = { i: parent };
    run.step({
      line: from,
      title: `Return to ${heap.key(parent)}`,
      summary: `call for index ${i} ends`,
      explanation: `The ${side} subtree of ${heap.key(parent)} is finished. Its call continues where it stopped.`,
      facts: [{ label: 'Index', value: parent }, { label: 'Calls on the stack', value: calls.items.length }],
    });
  };
  call(0, 'root', null);
}

const sorted = (keys) => keys.every((k, i) => !i || keys[i - 1] <= k) || keys.every((k, i) => !i || keys[i - 1] >= k);

export function traversalStates(variant, values, kind) {
  const { label, short } = KINDS[variant];
  const run = new HeapRun(kind, values, { operation: 'traversal', variant, codeCaption: `${label} traversal` });
  const out = { id: 'output', title: 'Visited values', empty: 'none yet', items: [] };
  run.strips = variant === 'levelOrder' ? [out] : [{ id: 'calls', title: 'Call stack', empty: 'no call is running', items: [] }, out];
  run.step({
    line: 'start',
    title: `${label} traversal`,
    summary: 'Ready',
    explanation: `${run.prepared()} The traversal reads it in the order ${short}${short.endsWith('…') ? '' : '.'}`,
    facts: [{ label: 'Order', value: short }, { label: 'Elements', value: run.heap.size }],
  });
  if (variant === 'levelOrder') readLevels(run, out); else readRecursively(run, out, variant);
  run.v = {};
  const list = out.items.map((i) => i.text);
  run.print(`${label}: ${listOf(list)}`);
  const order = sorted(list) ? 'Here the output happens to be ordered, but a heap does not guarantee that.' : 'The output is not sorted.';
  run.step({
    line: 'report',
    phase: 'complete',
    title: `${label} traversal completed`,
    summary: `${plural(list.length, 'element')} visited`,
    explanation: !list.length ? 'The heap is empty, so the output is empty too.' : `${{
      levelOrder: 'Level order is exactly the order of the array.',
      preorder: `Every element comes before its descendants, so the root, the ${run.kind.extreme}, is first.`,
      inorder: `Inorder sorts a binary search tree, but not a heap: a heap has no rule for left and right. ${order}`,
      postorder: `Every element comes after its descendants, so the root, the ${run.kind.extreme}, is last.`,
    }[variant]} The heap did not change.`,
    facts: [{ label: 'Sequence', value: list.join(', ') || '(empty)' }, { label: 'Elements visited', value: list.length }],
  });
  return run.finish();
}

export function traversalCode(lang, variant, values, kind) {
  const { label, cpp, python } = KINDS[variant];
  const out = printOut(label);
  return buildProgram(lang, kind, values, {
    members: [cpp],
    main: {
      cpp: [['vector<int> out;', 'main.call'], [`heap.${cpp}(out);`, 'main.call'], ...out.cpp],
      python: [['out = []', 'main.call'], [`heap.${python}(out)`, 'main.call'], ...out.python],
    },
  });
}
