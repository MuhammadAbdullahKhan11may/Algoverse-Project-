/*
 * The deletions. The structural part is the one of the BST module: a leaf is unlinked, an only child
 * moves up, and a node with two children gets the key of its inorder neighbour. Then the ancestors
 * of the unlinked node are checked, all the way to the root: more than one of them may have to rotate.
 */
import { condition, plural } from '../../BST/execution/BstRun.js';
import { CASES, eraseKey, eraseRoot, facts, free, locate, pickChild, relink, replace } from '../../BST/operations/deletion.js';
import { resultMain } from '../../BST/operations/insertion.js';
import { childCount } from '../../BST/structures/tree.js';
import { AvlRun } from '../execution/AvlRun.js';
import { buildProgram } from '../execution/program.js';

/* erase(key) handles every case. */
function eraseAny(run, key, kind) {
  const found = locate(run, key, true);
  const { cur } = found;
  if (!cur) return 'not found';
  const n = childCount(cur);
  run.trail = [];
  run.step({
    line: n === 2 ? 'del.two' : 'del.case',
    relatedLines: n === 2 ? ['del.case'] : [],
    cond: condition(`${key} has at most one child`, n < 2),
    title: `${key} is ${CASES[n]}`,
    summary: `case: ${CASES[n].replace(/^a /, '')}`,
    explanation: ['Nothing hangs below it, so the pointer to it becomes null.', 'Its only child will take its place.', 'It keeps its place and gets the key of its inorder neighbour.'][n],
    facts: facts(cur),
  });
  if (n === 2) { replace(run, cur, kind); return 'deleted'; }
  if (n === 0) {
    run.v.child = null;
    run.step({ line: 'del.child', cond: condition(`${key}.left is null`, true), title: 'There is no child', summary: 'child = null', explanation: `${key} is a leaf, so nothing takes its place.`, facts: facts(cur) });
  }
  relink(run, found, n ? pickChild(run, cur) : null);
  free(run, cur, 'cur', 'del.freeCur');
  return 'deleted';
}

const LABELS = { leaf: 'Delete leaf node', one: 'Delete node with one child', two: 'Delete node with two children', root: 'Delete root', auto: 'Automatic rebalancing' };

export function deleteStates(variant, keys, { key }, kind) {
  const run = new AvlRun(keys, { operation: 'deletion', variant, codeCaption: LABELS[variant] });
  const target = variant === 'root' ? run.tree.root?.key : key;
  if (variant !== 'root') run.v = { key };
  run.step({
    line: 'build',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: `${{
      leaf: `Delete ${key}, a node without children.`,
      one: `Delete ${key}. Its only child takes its place.`,
      two: `Delete ${key}. It gets the key of its inorder ${kind}, and that node is removed instead.`,
      root: `Delete the root${target === undefined ? '' : `, ${target}`}.`,
      auto: `Delete ${key}, whatever case it is.`,
    }[variant]} Then the nodes on the way back up are checked, because their subtrees may be too low now.`,
    facts: [{ label: 'Key', value: target ?? 'none' }, { label: 'Nodes', value: run.tree.count }, { label: 'Levels', value: run.tree.height() }],
  });
  run.showPath();
  const result = variant === 'root' ? eraseRoot(run, kind) : variant === 'auto' ? eraseAny(run, key, kind) : eraseKey(run, variant, key, kind);
  const ok = result === 'deleted';
  const absent = result === 'not found' || result === 'empty tree';
  const why = ok ? null : run.states.at(-1).explanation;
  if (ok) { run.status = {}; run.retrace(); }
  const { rotations, comparisons } = run.counters;
  run.gap = null;
  run.trail = [];
  run.strip = null;
  run.strips = [];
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
      ? `${target} is no longer in the tree. ${!run.tree.root ? 'The tree is empty now.' : `${rotations ? `${plural(rotations, 'rotation')} at ${plural(run.fixes, 'node')} made it balanced again.` : 'No node became unbalanced, so no rotation was needed.'} Every balance factor is -1, 0 or +1.`}`
      : `${why} The tree is unchanged.`,
    facts: [
      { label: 'Result', value: result },
      ...(variant === 'root' ? [] : [{ label: 'Comparisons', value: comparisons }]),
      ...(ok ? [{ label: 'Rotations', value: rotations }] : []),
      { label: 'Nodes', value: run.tree.count },
      { label: 'Levels', value: run.tree.height() },
    ],
  });
  return run.finish();
}

const CALLS = { leaf: ['eraseLeaf', 'erase_leaf'], one: ['eraseOneChild', 'erase_one_child'], two: ['eraseTwoChildren', 'erase_two_children'], root: ['eraseRoot', 'erase_root'], auto: ['erase', 'erase'] };

export function deleteCode(lang, variant, keys, { key }, kind) {
  const [cpp, python] = CALLS[variant];
  const member = variant === 'leaf' || variant === 'one' ? cpp : `${cpp}${kind === 'successor' ? 'Successor' : 'Predecessor'}`;
  const arg = variant === 'root' ? '' : key;
  return buildProgram(lang, keys, { members: [member, 'print'], main: resultMain('deleted', `${cpp}(${arg})`, `${python}(${arg})`) });
}
