/*
 * The four traversals. Inorder, preorder and postorder are recursive and show the call stack;
 * level order is a breadth-first search with a real queue. Sorting reads the tree with the same code.
 */
import { BstRun, condition, edge, plural } from '../execution/BstRun.js';
import { buildProgram, printList } from '../execution/program.js';

const KINDS = {
  inorder: { label: 'Inorder', member: 'inorder', order: ['left', 'visit', 'right'], short: 'Left → Node → Right' },
  preorder: { label: 'Preorder', member: 'preorder', order: ['visit', 'left', 'right'], short: 'Node → Left → Right' },
  postorder: { label: 'Postorder', member: 'postorder', order: ['left', 'right', 'visit'], short: 'Left → Right → Node' },
  reverse: { label: 'Descending', member: 'reverseInorder', order: ['right', 'visit', 'left'], short: 'Right → Node → Left' },
};
const WHY_NOW = {
  inorder: (n) => `${n.left ? 'Its left subtree, with all smaller keys, is finished' : 'It has no smaller keys below it'}, so ${n.key} comes next. The larger keys on its right follow.`,
  preorder: (n) => `Preorder visits a node before both of its subtrees, so ${n.key} is written at once.`,
  postorder: (n) => `${n.left || n.right ? 'Everything below it is finished' : 'It has no children'}, so ${n.key} is visited now, after its subtrees.`,
  reverse: (n) => `${n.right ? 'Its right subtree, with all larger keys, is finished' : 'It has no larger keys below it'}, so ${n.key} comes next. The smaller keys on its left follow.`,
};

/* Reads the tree recursively, step by step. `out` is the strip that collects the keys. */
export function readRecursively(run, kind, out) {
  const { order } = KINDS[kind];
  const calls = { id: 'calls', title: 'Call stack', note: 'the running call is on the right', empty: 'no call is running', items: [] };
  run.strips = [calls, ...run.strips.filter((s) => s.id !== 'calls')];
  run.v = { node: null };

  const call = (node, side, parent) => {
    const from = parent ? `trav.${side}` : 'trav.start';
    if (!node) {
      run.v.node = null;
      run.gap = { parent: parent?.id ?? null, side, name: 'node' };
      run.step({
        line: 'trav.null',
        relatedLines: [from],
        cond: condition('node is null', true),
        title: parent ? `No ${side} child: return` : 'The tree is empty: return',
        summary: parent ? `${parent.key}.${side} is null` : 'root is null',
        explanation: parent ? `${parent.key} has no ${side} child. The call ends at once, and the call for ${parent.key} goes on.` : 'The root pointer is null, so there is nothing to visit.',
        facts: [{ label: 'node', value: 'null' }],
      });
      run.gap = null;
      return;
    }
    run.v.node = node;
    if (parent) run.trail.push(edge(parent, side));
    calls.items.forEach((c) => { c.status = 'moving'; });
    calls.items.push({ id: node.id, text: node.key, status: 'current' });
    run.status[node.id] = 'moving';
    run.step({
      line: 'trav.null',
      relatedLines: [from],
      cond: condition('node is null', false),
      title: parent ? `Go ${side} to ${node.key}` : `Start at the root, ${node.key}`,
      summary: `call for ${node.key}`,
      explanation: `${parent ? `${node.key} is the ${side} child of ${parent.key}.` : `${node.key} is the root.`} A new call handles the subtree of ${node.key}: ${order.map((p) => ({ left: 'left subtree', right: 'right subtree', visit: 'the node itself' }[p])).join(', then ')}.`,
      status: { [node.id]: 'comparing' },
      facts: [{ label: 'Node', value: node.key }, { label: 'Calls on the stack', value: calls.items.length }],
    });
    order.forEach((part) => {
      if (part !== 'visit') { call(node[part], part, node); return; }
      run.v.node = node;
      run.count('visited');
      out.items.push({ id: node.id, text: node.key, status: 'inserted' });
      run.status[node.id] = 'visited';
      run.step({
        line: 'trav.visit',
        title: `Visit ${node.key}`,
        summary: `output ${node.key}`,
        explanation: WHY_NOW[kind](node),
        status: { [node.id]: 'current' },
        facts: [{ label: 'Visited', value: `${run.counters.visited} of ${run.tree.count}` }],
      });
      out.items.at(-1).status = 'visited';
    });
    calls.items.pop();
    if (calls.items.length) calls.items.at(-1).status = 'current';
    run.v.node = parent;
    if (parent) {
      run.step({
        line: from,
        title: `Return to ${parent.key}`,
        summary: `call for ${node.key} ends`,
        explanation: `The ${side} subtree of ${parent.key} is finished. Its call continues where it stopped.`,
        facts: [{ label: 'Calls on the stack', value: calls.items.length }],
      });
    }
  };
  call(run.tree.root, 'root', null);
  run.v = {};
}

const output = () => ({ id: 'output', title: 'Visited keys', empty: 'none yet', items: [] });

function recursiveStates(keys, kind, Run) {
  const { label, short } = KINDS[kind];
  const run = new Run(keys, { operation: 'traversal', variant: kind, codeCaption: `${label} traversal` });
  const out = output();
  run.strips = [{ id: 'calls', title: 'Call stack', empty: 'no call is running', items: [] }, out];
  run.step({
    line: 'build',
    title: `${label} traversal`,
    summary: 'Ready',
    explanation: `The tree has ${plural(run.tree.count, 'node')}. Every call handles one subtree in the order ${short}.`,
    facts: [{ label: 'Order', value: short }, { label: 'Nodes', value: run.tree.count }],
  });
  readRecursively(run, kind, out);
  return finish(run, out, label, {
    inorder: 'The keys come out in ascending order: at every node, all smaller keys (left) are written before it and all larger keys (right) after it.',
    preorder: 'Every node comes before its descendants, so the root is first. Inserting the keys in this order builds the same tree again.',
    postorder: 'Every node comes after its descendants, so the root is last. A tree is freed in this order, because children go before their parent.',
  }[kind]);
}

function finish(run, out, label, why) {
  const list = out.items.map((i) => i.text);
  run.gap = null;
  run.print(`${label}: ${list.join(' ') || '(empty)'}`);
  run.step({
    line: 'report',
    phase: 'complete',
    title: `${label} traversal completed`,
    summary: `${plural(list.length, 'node')} visited`,
    explanation: list.length ? `${why} The tree did not change.` : 'The tree is empty, so the output is empty too.',
    facts: [{ label: 'Sequence', value: list.join(', ') || '(empty)' }, { label: 'Nodes visited', value: list.length }],
  });
  return run.finish();
}

function levelStates(keys, Run) {
  const run = new Run(keys, { operation: 'traversal', variant: 'levelOrder', codeCaption: 'Level order traversal' });
  const { root } = run.tree;
  const out = output();
  const queue = { id: 'queue', title: 'Queue', note: 'front on the left', empty: 'empty', items: [] };
  const depth = new Map(run.shape.map((s) => [s.node, s.depth]));
  run.strips = [queue, out];
  run.step({
    line: 'build',
    title: 'Level order traversal',
    summary: 'Ready',
    explanation: `The tree has ${plural(run.tree.count, 'node')}. A queue holds the nodes that were found but not visited yet. First in, first out gives the levels from top to bottom.`,
    facts: [{ label: 'Order', value: 'level by level' }, { label: 'Nodes', value: run.tree.count }],
  });
  const waiting = [];
  const enqueue = (node) => {
    waiting.push(node);
    queue.items.push({ id: node.id, text: node.key, status: 'moving' });
    run.status[node.id] = 'moving';
  };
  if (root) enqueue(root);
  run.v = { node: null };
  run.step({
    line: 'lvl.root',
    relatedLines: ['lvl.init'],
    cond: condition('root is null', !root),
    title: root ? `Enqueue the root, ${root.key}` : 'The tree is empty',
    summary: root ? `queue: ${root.key}` : 'queue stays empty',
    explanation: root ? 'The traversal starts with only the root in the queue.' : 'There is no root to enqueue.',
    facts: [{ label: 'Queue length', value: waiting.length }],
  });
  while (waiting.length) {
    const node = waiting.shift();
    queue.items.shift();
    run.v = { node };
    run.step({
      line: 'lvl.take',
      relatedLines: ['lvl.loop'],
      cond: condition('queue is empty', false),
      title: `Dequeue ${node.key}`,
      summary: `front was ${node.key}`,
      explanation: `${node.key} has waited longest, so it leaves the queue first.`,
      status: { [node.id]: 'comparing' },
      facts: [{ label: 'Queue length', value: waiting.length }],
    });
    run.count('visited');
    out.items.push({ id: node.id, text: node.key, status: 'inserted' });
    run.status[node.id] = 'visited';
    run.step({
      line: 'lvl.visit',
      title: `Visit ${node.key}`,
      summary: `output ${node.key}`,
      explanation: `${node.key} is on level ${depth.get(node)}. All nodes of the levels above it have been visited.`,
      status: { [node.id]: 'current' },
      facts: [{ label: 'Level', value: depth.get(node) }, { label: 'Visited', value: `${run.counters.visited} of ${run.tree.count}` }],
    });
    out.items.at(-1).status = 'visited';
    ['left', 'right'].forEach((side) => {
      const child = node[side];
      if (child) { enqueue(child); run.trail.push(edge(node, side)); } else run.gap = { parent: node.id, side, name: null };
      run.step({
        line: `lvl.${side}`,
        cond: condition(`${node.key}.${side} is null`, !child),
        title: child ? `Enqueue the ${side} child, ${child.key}` : `No ${side} child`,
        summary: child ? `queue: ${waiting.map((n) => n.key).join(', ')}` : `${node.key}.${side} is null`,
        explanation: child ? `${child.key} goes to the rear. It is visited after everything that is already waiting.` : `${node.key} has no ${side} child, so nothing is enqueued.`,
        facts: [{ label: 'Queue length', value: waiting.length }],
      });
      run.gap = null;
    });
  }
  run.v = {};
  run.step({
    line: 'lvl.loop',
    cond: condition('queue is empty', true),
    title: 'The queue is empty',
    summary: 'loop ends',
    explanation: 'No node is waiting any more, so every node has been visited.',
    facts: [{ label: 'Queue length', value: 0 }],
  });
  return finish(run, out, 'Level order', 'The nodes come out level by level, from left to right in each level.');
}

/* Run and build are different for the AVL tree. */
export const traversalStates = (variant, keys, Run = BstRun) => (variant === 'levelOrder' ? levelStates(keys, Run) : recursiveStates(keys, variant, Run));

export function traversalCode(lang, variant, keys, build = buildProgram) {
  if (variant === 'levelOrder') return build(lang, keys, { members: ['levelOrder'], main: printList('Level order', 'tree.levelOrder()', 'tree.level_order()') });
  const { label, member } = KINDS[variant];
  return build(lang, keys, { members: [member], main: printList(label, `tree.${member}()`, `tree.${member}()`) });
}
