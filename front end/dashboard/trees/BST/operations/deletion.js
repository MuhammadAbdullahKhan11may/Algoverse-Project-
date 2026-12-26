/*
 * The deletion cases. A node with two children keeps its place and gets the key of its inorder
 * successor or predecessor; that neighbour has at most one child and is unlinked instead.
 */
import { BstRun, compareBanner, condition, edge, plural, relation } from '../execution/BstRun.js';
import { buildProgram } from '../execution/program.js';
import { REPLACEMENT } from '../execution/sources.js';
import { childCount } from '../structures/tree.js';
import { resultMain } from './insertion.js';

export const CASES = ['a leaf', 'a node with one child', 'a node with two children'];
const TECHNIQUE = ['Delete Leaf Node', 'Delete Node with One Child', 'Delete Node with Two Children'];
export const facts = (node) => [{ label: 'Node', value: node.key }, { label: 'Left child', value: node.left?.key ?? 'null' }, { label: 'Right child', value: node.right?.key ?? 'null' }];

/* Walks from the root to the key. Returns { cur, parent, side }; cur is null if the key is absent. */
export function locate(run, key, withParent) {
  let parent = null;
  let side = 'root';
  let cur = run.tree.root;
  run.v = { key, ...(withParent && { parent: null }), cur };
  if (!cur) run.gap = { parent: null, side: 'root', name: 'cur' };
  run.step({
    line: 'loc.init',
    title: cur ? `Start at the root, ${cur.key}` : 'The tree is empty',
    summary: `cur = ${cur?.key ?? 'null'}`,
    explanation: cur ? `${key} must be found first.${withParent ? ' parent follows one node behind, because its pointer has to change later.' : ''}` : 'The root pointer is null, so there is nothing to delete.',
    status: cur ? { [cur.id]: 'current' } : {},
    facts: [{ label: 'cur', value: cur?.key ?? 'null' }],
  });
  while (cur) {
    const equal = key === cur.key;
    run.count('comparisons');
    run.status[cur.id] = equal ? 'match' : 'compared';
    side = equal ? side : key < cur.key ? 'left' : 'right';
    run.step({
      line: 'loc.loop',
      cond: condition(`${key} != ${cur.key}`, !equal),
      banner: compareBanner(key, cur),
      title: `Compare ${key} with ${cur.key}`,
      summary: `${key} ${relation(key, cur)} ${cur.key}`,
      explanation: equal ? `${key} is found, so the loop ends.` : `${key} is ${side === 'left' ? 'smaller' : 'larger'} than ${cur.key}, so it can only be in the ${side} subtree.`,
      status: { [cur.id]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Comparisons', value: run.counters.comparisons }],
    });
    if (equal) return { cur, parent, side };
    parent = cur;
    cur = cur[side];
    if (withParent) run.v.parent = parent;
    run.follow(parent);
    run.v.cur = cur;
    if (cur) run.trail.push(edge(parent, side)); else run.gap = { parent: parent.id, side, name: 'cur' };
    run.step({
      line: `loc.${side}`,
      relatedLines: withParent ? ['loc.move'] : [],
      cond: condition(`${key} < ${parent.key}`, side === 'left'),
      title: cur ? `Go ${side} to ${cur.key}` : `There is no ${side} child`,
      summary: `cur = ${cur?.key ?? 'null'}`,
      explanation: cur ? `cur moves to the ${side} child of ${parent.key}.` : `${parent.key} has no ${side} child, so cur becomes null.`,
      status: cur ? { [cur.id]: 'current' } : {},
      facts: [{ label: 'cur', value: cur?.key ?? 'null' }],
    });
  }
  run.step({
    line: 'loc.absent',
    cond: condition('cur is null', true),
    title: run.tree.root ? `${key} is not in the tree` : 'Nothing to delete',
    summary: 'not found',
    explanation: run.tree.root ? `The place where ${key} would have to be is empty, so there is nothing to delete.` : 'The tree is empty, so there is nothing to delete.',
    facts: [{ label: 'cur', value: 'null' }],
  });
  return { cur: null };
}

export function free(run, node, name, line) {
  run.v[name] = 'freed';
  run.settle();
  delete run.status[node.id];
  run.step({
    line,
    title: name === 'cur' ? `Free the node ${node.key}` : `Free the old node of ${node.key}`,
    summary: `delete ${name}`,
    explanation: 'No pointer of the tree leads to this node any more, so its memory can be released. The other nodes move to their new places in the drawing.',
    facts: [{ label: 'Levels', value: run.tree.height() }],
  });
  run.tree.count -= 1;
  run.pending = false;
  run.step({
    line: 'del.count',
    title: 'Count one node less',
    summary: `count = ${run.tree.count}`,
    explanation: `The tree now has ${plural(run.tree.count, 'node')}, and all of them can be reached from the root.`,
    facts: [{ label: 'Nodes', value: run.tree.count }],
  });
}

/* The pointer to cur gets a new target: null, or the only child. */
export function relink(run, { cur, parent, side }, child) {
  if (parent) parent[side] = child; else run.tree.root = child;
  run.pending = true;
  run.trail = [];
  run.status[cur.id] = 'deleting';
  run.step({
    line: parent ? `del.${side}` : 'del.root',
    changed: [parent ? edge(parent, side) : 'root'],
    title: child ? `${parent ? parent.key : 'root'} now points to ${child.key}` : parent ? `The ${side} pointer of ${parent.key} becomes null` : 'The root pointer becomes null',
    summary: `${parent ? `${parent.key}.${side}` : 'root'} = ${child?.key ?? 'null'}`,
    explanation: child
      ? `${child.key} takes the place of ${cur.key} and keeps its own subtrees. ${parent ? `All of its keys are on the ${side} of ${parent.key} already, so the order stays correct.` : 'It is the new root.'}`
      : `${cur.key} is no longer part of the tree.${parent ? '' : ' It was the only node, so the tree is empty now.'}`,
    status: child ? { [child.id]: 'moving' } : {},
    facts: [{ label: 'Pointer', value: parent ? `${parent.key}.${side}` : 'root' }],
  });
}

export function pickChild(run, cur) {
  const child = cur.left ?? cur.right;
  run.v.child = child;
  run.step({
    line: 'del.child',
    cond: condition(`${cur.key}.left is null`, !cur.left),
    title: `The only child is ${child.key}`,
    summary: `child = ${child.key}`,
    explanation: `${child.key} and everything below it must stay in the tree. It will take the place of ${cur.key}.`,
    status: { [child.id]: 'moving' },
    facts: facts(cur),
  });
  return child;
}

/* Two children: copy the key of the successor or predecessor into cur, then unlink that node. */
export function replace(run, cur, kind) {
  const { name, side, toward } = REPLACEMENT[kind];
  const old = cur.key;
  const word = kind === 'successor' ? 'smallest' : 'largest';
  let above = cur;
  let next = cur[side];
  run.follow(cur);
  run.trail = [edge(cur, side)];
  delete run.v.parent;
  run.v = { ...run.v, above, [name]: next };
  run.step({
    line: 'rep.init',
    title: `Look for the ${kind} of ${old}`,
    summary: `${name} = ${next.key}`,
    explanation: `The inorder ${kind} is the ${word} key in the ${side} subtree. Only it can replace ${old} without breaking the order. The search starts at ${next.key}.`,
    status: { [next.id]: 'moving' },
    facts: [{ label: 'Technique', value: `inorder ${kind}` }],
  });
  while (next[toward]) {
    run.trail.push(edge(next, toward));
    above = next;
    run.follow(above);
    next = next[toward];
    run.v.above = above;
    run.v[name] = next;
    run.step({
      line: 'rep.move',
      relatedLines: ['rep.loop'],
      cond: condition(`${above.key}.${toward} is null`, false),
      title: `Go ${toward} to ${next.key}`,
      summary: `${name} = ${next.key}`,
      explanation: `${next.key} is ${kind === 'successor' ? 'smaller' : 'larger'} than ${above.key} and still in the ${side} subtree of ${old}.`,
      status: { [next.id]: 'moving' },
      facts: [{ label: name, value: next.key }, { label: 'above', value: above.key }],
    });
  }
  run.status[next.id] = 'moving';
  run.gap = { parent: next.id, side: toward, name: null };
  run.step({
    line: 'rep.loop',
    cond: condition(`${next.key}.${toward} is null`, true),
    title: `${next.key} is the ${kind}`,
    summary: `${next.key}.${toward} is null`,
    explanation: `${next.key} has no ${toward} child, so no key in this subtree is ${kind === 'successor' ? 'smaller' : 'larger'}. It has at most one child, which makes it easy to unlink.`,
    facts: facts(next),
  });
  run.gap = null;
  cur.key = next.key;
  run.pending = true;
  run.status[cur.id] = 'inserted';
  run.status[next.id] = 'deleting';
  run.step({
    line: 'rep.copy',
    title: `Copy ${next.key} over ${old}`,
    summary: `cur.key = ${next.key}`,
    explanation: `${old} is gone. The node keeps its place and both subtrees, but now holds ${next.key}. For a moment ${next.key} is in the tree twice; the old node is unlinked next.`,
    facts: [{ label: 'Old key', value: old }, { label: 'New key', value: next.key }],
  });
  const near = above === cur;
  const from = near ? side : toward;
  const rest = next[side];
  above[from] = rest;
  run.trail = [];
  run.step({
    line: near ? 'rep.near' : 'rep.far',
    cond: condition('above is cur', near),
    changed: [edge(above, from)],
    title: rest ? `${above.key} takes over ${rest.key}` : `The ${from} pointer of ${above.key} becomes null`,
    summary: `${above.key}.${from} = ${rest?.key ?? 'null'}`,
    explanation: rest ? `The old node had a ${side} subtree. ${above.key} takes it over, so no node is lost.` : `The old node of ${next.key} was a leaf, so nothing has to be taken over.`,
    status: rest ? { [rest.id]: 'moving' } : {},
    facts: [{ label: 'Pointer', value: `${above.key}.${from}` }],
  });
  free(run, next, name, 'del.free');
  return next.key;
}

const WRONG = { leaf: 'not a leaf', one: 'not one child', two: 'not two children' };
const WANTED = { leaf: 0, one: 1, two: 2 };

export function eraseKey(run, variant, key, kind) {
  const found = locate(run, key, variant !== 'two');
  const { cur } = found;
  if (!cur) return 'not found';
  const n = childCount(cur);
  const fits = n === WANTED[variant];
  run.trail = [];
  run.step({
    line: 'del.case',
    cond: condition({ leaf: `${key} has no child`, one: `${key} has one child`, two: `${key} has two children` }[variant], fits),
    title: `${key} is ${CASES[n]}`,
    summary: fits ? `case: ${CASES[n].replace(/^a /, '')}` : WRONG[variant],
    explanation: fits
      ? ['Nothing hangs below it, so the pointer to it can simply become null.', 'Its only child can take its place.', 'It cannot simply be unlinked, because two subtrees would need the one place. So its key is replaced instead.'][n]
      : `This technique handles only ${CASES[WANTED[variant]]}. For ${key}, use ${TECHNIQUE[n]}.`,
    facts: facts(cur),
  });
  if (!fits) return WRONG[variant];
  if (variant === 'two') { replace(run, cur, kind); return 'deleted'; }
  relink(run, found, variant === 'one' ? pickChild(run, cur) : null);
  free(run, cur, 'cur', 'del.free');
  return 'deleted';
}

export function eraseRoot(run, kind) {
  const cur = run.tree.root;
  run.v = {};
  if (!cur) {
    run.gap = { parent: null, side: 'root', name: null };
    run.step({
      line: 'root.empty',
      cond: condition('root is null', true),
      title: 'Nothing to delete',
      summary: 'empty tree',
      explanation: 'The root pointer is null, so there is nothing to delete.',
      facts: [{ label: 'root', value: 'null' }],
    });
    return 'empty tree';
  }
  const n = childCount(cur);
  run.v = { cur };
  run.status[cur.id] = 'match';
  run.step({
    line: 'root.take',
    relatedLines: ['root.empty'],
    cond: condition('root is null', false),
    title: `The root is ${cur.key}`,
    summary: `cur = ${cur.key}`,
    explanation: 'The root needs no search. It has no parent, so the root pointer itself may have to change.',
    facts: facts(cur),
  });
  run.step({
    line: n === 2 ? 'root.two' : 'root.case',
    relatedLines: n === 2 ? ['root.case'] : [],
    cond: condition(`${cur.key} has at most one child`, n < 2),
    title: `The root is ${CASES[n]}`,
    summary: `case: ${CASES[n].replace(/^a /, '')}`,
    explanation: ['It is the only node, so the tree becomes empty.', `Its only child, ${(cur.left ?? cur.right)?.key}, becomes the new root.`, 'The node stays the root, and its key is replaced.'][n],
    facts: facts(cur),
  });
  if (n === 2) { replace(run, cur, kind); return 'deleted'; }
  relink(run, { cur, parent: null, side: 'root' }, cur.left ?? cur.right);
  free(run, cur, 'cur', 'root.free');
  return 'deleted';
}

const LABELS = { leaf: 'Delete leaf node', one: 'Delete node with one child', two: 'Delete node with two children', root: 'Delete root' };

export function deleteStates(variant, keys, { key }, kind) {
  const run = new BstRun(keys, { operation: 'deletion', variant, codeCaption: LABELS[variant] });
  const target = variant === 'root' ? run.tree.root?.key : key;
  if (variant !== 'root') run.v = { key };
  run.step({
    line: 'build',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: {
      leaf: `Delete ${key}. A leaf has no children, so only the pointer to it changes.`,
      one: `Delete ${key}. Its only child takes its place.`,
      two: `Delete ${key}. It gets the key of its inorder ${kind}, and that node is removed instead.`,
      root: `Delete the root${target === undefined ? '' : `, ${target}`}. What happens depends on how many children it has.`,
    }[variant],
    facts: [{ label: 'Key', value: target ?? 'none' }, { label: 'Nodes', value: run.tree.count }],
  });
  const result = variant === 'root' ? eraseRoot(run, kind) : eraseKey(run, variant, key, kind);
  const ok = result === 'deleted';
  const absent = result === 'not found' || result === 'empty tree';
  const why = ok ? null : run.states.at(-1).explanation;
  run.gap = null;
  run.v = variant === 'root' ? {} : { key };
  run.print(`${ok ? 'Result' : 'Rejected'}: ${result}`);
  run.printTree();
  run.step({
    line: 'report',
    relatedLines: [...(ok ? ['del.done'] : absent ? [variant === 'root' ? 'root.empty' : 'loc.absent'] : ['del.case']), 'print'],
    phase: 'complete',
    ...(!ok && { outcome: absent && run.tree.root ? 'not-found' : absent ? 'underflow' : 'rejected' }),
    title: ok ? `${target} deleted` : !absent ? `${key} has another case` : run.tree.root ? `${key} not found` : 'The tree is empty',
    summary: result,
    explanation: ok
      ? `${target} is no longer in the tree. ${run.tree.root ? 'Every left subtree is still smaller and every right subtree larger than its node.' : 'The tree is empty now.'}`
      : `${why} The tree is unchanged.`,
    facts: [
      { label: 'Result', value: result },
      ...(variant === 'root' ? [] : [{ label: 'Comparisons', value: run.counters.comparisons }]),
      { label: 'Nodes', value: run.tree.count },
      { label: 'Levels', value: run.tree.height() },
    ],
  });
  return run.finish();
}

const CALLS = { leaf: ['eraseLeaf', 'erase_leaf'], one: ['eraseOneChild', 'erase_one_child'], two: ['eraseTwoChildren', 'erase_two_children'], root: ['eraseRoot', 'erase_root'] };

export function deleteCode(lang, variant, keys, { key }, kind) {
  const [cpp, python] = CALLS[variant];
  const member = variant === 'two' || variant === 'root' ? `${cpp}${kind === 'successor' ? 'Successor' : 'Predecessor'}` : cpp;
  const arg = variant === 'root' ? '' : key;
  return buildProgram(lang, keys, { members: [member, 'print'], main: resultMain('deleted', `${cpp}(${arg})`, `${python}(${arg})`) });
}
