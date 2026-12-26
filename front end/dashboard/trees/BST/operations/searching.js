/* Search by key, and the smallest and largest key. Every step goes one level down, so the time depends on the height. */
import { BstRun, compareBanner, condition, edge, plural, relation } from '../execution/BstRun.js';
import { buildProgram } from '../execution/program.js';

const other = { left: 'right', right: 'left' };

function searchByKey(run, target) {
  let cur = run.tree.root;
  run.v = { key: target, cur };
  if (!cur) run.gap = { parent: null, side: 'root', name: 'cur' };
  run.step({
    line: 'find.init',
    title: cur ? `Start at the root, ${cur.key}` : 'The tree is empty',
    summary: `cur = ${cur?.key ?? 'null'}`,
    explanation: cur ? 'Every search starts at the root.' : 'The root pointer is null, so there is no node to compare with.',
    status: cur ? { [cur.id]: 'current' } : {},
    facts: [{ label: 'cur', value: cur?.key ?? 'null' }],
  });
  while (cur) {
    const equal = target === cur.key;
    const side = target < cur.key ? 'left' : 'right';
    run.count('comparisons');
    run.count('visited');
    run.status[cur.id] = equal ? 'match' : 'compared';
    run.step({
      line: 'find.equal',
      relatedLines: ['find.loop'],
      cond: condition(`${target} == ${cur.key}`, equal),
      banner: compareBanner(target, cur, 'target'),
      title: `Compare ${target} with ${cur.key}`,
      summary: `${target} ${relation(target, cur)} ${cur.key}`,
      explanation: equal ? `The keys are equal, so this is the node.` : `${target} is ${side === 'left' ? 'smaller' : 'larger'} than ${cur.key}. It can only be in the ${side} subtree; the whole ${other[side]} subtree is ruled out.`,
      status: { [cur.id]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Comparisons', value: run.counters.comparisons }],
    });
    if (equal) return cur;
    const next = cur[side];
    if (next) run.trail.push(edge(cur, side)); else run.gap = { parent: cur.id, side, name: 'cur' };
    run.v.cur = next;
    run.step({
      line: `find.${side}`,
      cond: condition(`${target} < ${cur.key}`, side === 'left'),
      title: next ? `Go ${side} to ${next.key}` : `There is no ${side} child`,
      summary: `cur = ${next?.key ?? 'null'}`,
      explanation: next ? `cur moves to the ${side} child of ${cur.key}.` : `${cur.key} has no ${side} child, so cur becomes null.`,
      status: next ? { [next.id]: 'current' } : {},
      facts: [{ label: 'cur', value: next?.key ?? 'null' }],
    });
    cur = next;
  }
  run.step({
    line: 'find.absent',
    relatedLines: ['find.loop'],
    cond: condition('cur is null', true),
    title: `${target} is not in the tree`,
    summary: 'return null',
    explanation: run.tree.root ? `If ${target} were stored, it would have to be at this place. The place is empty, so no other node needs to be checked.` : 'An empty tree contains no key.',
    facts: [{ label: 'cur', value: 'null' }],
  });
  return null;
}

function searchExtreme(run, side) {
  let cur = run.tree.root;
  const what = side === 'left' ? 'smaller' : 'larger';
  if (!cur) {
    run.gap = { parent: null, side: 'root', name: null };
    run.step({
      line: 'ext.empty',
      cond: condition('root is null', true),
      title: 'The tree is empty',
      summary: 'return null',
      explanation: `There is no node, so there is no ${side === 'left' ? 'minimum' : 'maximum'}.`,
      facts: [{ label: 'root', value: 'null' }],
    });
    return null;
  }
  run.v = { cur };
  run.count('visited');
  run.step({
    line: 'ext.init',
    relatedLines: ['ext.empty'],
    cond: condition('root is null', false),
    title: `Start at the root, ${cur.key}`,
    summary: `cur = ${cur.key}`,
    explanation: `All ${what} keys are on the ${side}, so only ${side} children matter.`,
    status: { [cur.id]: 'current' },
    facts: [{ label: 'Nodes visited', value: 1 }],
  });
  while (cur[side]) {
    const next = cur[side];
    run.status[cur.id] = 'compared';
    run.trail.push(edge(cur, side));
    run.v.cur = next;
    run.count('visited');
    run.step({
      line: 'ext.move',
      relatedLines: ['ext.loop'],
      cond: condition(`${cur.key}.${side} is null`, false),
      title: `Go ${side} to ${next.key}`,
      summary: `cur = ${next.key}`,
      explanation: `${next.key} is ${what} than ${cur.key}, so ${cur.key} is not the ${side === 'left' ? 'minimum' : 'maximum'}.`,
      status: { [next.id]: 'current' },
      facts: [{ label: 'Nodes visited', value: run.counters.visited }],
    });
    cur = next;
  }
  run.status[cur.id] = 'match';
  run.gap = { parent: cur.id, side, name: null };
  run.step({
    line: 'ext.done',
    relatedLines: ['ext.loop'],
    cond: condition(`${cur.key}.${side} is null`, true),
    title: `${cur.key} has no ${side} child`,
    summary: `return ${cur.key}`,
    explanation: `No key can be ${what} than ${cur.key}. Everything else in the tree is ${side === 'left' ? 'larger' : 'smaller'}.`,
    facts: [{ label: side === 'left' ? 'Minimum' : 'Maximum', value: cur.key }],
  });
  return cur;
}

const LABELS = { search: 'BST search', minimum: 'Search minimum', maximum: 'Search maximum' };

/* Run, label and build are different for the AVL tree. */
export function searchStates(variant, keys, target, Run = BstRun, label = LABELS[variant]) {
  const run = new Run(keys, { operation: 'searching', variant, codeCaption: label });
  const byKey = variant === 'search';
  const word = { minimum: 'Minimum', maximum: 'Maximum' }[variant];
  if (byKey) run.v = { key: target };
  run.step({
    line: 'build',
    title: label,
    summary: 'Ready',
    explanation: byKey
      ? `Look for ${target} in a tree with ${plural(run.tree.count, 'node')} and ${plural(run.tree.height(), 'level')}. One comparison per level is enough.`
      : `Find the ${variant} of a tree with ${plural(run.tree.count, 'node')}. No keys have to be compared: the order of the tree shows the way.`,
    facts: [...(byKey ? [{ label: 'Target', value: target }] : []), { label: 'Nodes', value: run.tree.count }, { label: 'Levels', value: run.tree.height() }],
  });
  const node = byKey ? searchByKey(run, target) : searchExtreme(run, variant === 'minimum' ? 'left' : 'right');
  const { comparisons, visited } = run.counters;
  run.v.cur = node;
  run.print(byKey ? `${target}: ${node ? 'found' : 'not found'}` : `${word}: ${node?.key ?? '(empty tree)'}`);
  run.step({
    line: 'report',
    relatedLines: ['main.call'],
    phase: 'complete',
    outcome: node ? 'found' : 'not-found',
    title: node ? (byKey ? `Found ${target}` : `${word} found: ${node.key}`) : byKey ? `${target} not found` : `No ${variant}`,
    summary: node ? `node ${node.key}` : 'null',
    explanation: byKey
      ? `The search for ${target} ended after ${plural(comparisons, 'comparison')}, in a tree with ${plural(run.tree.count, 'node')}. The tree did not change.`
      : node ? `The ${variant} is ${node.key}. ${plural(visited, 'node was', 'nodes were')} visited out of ${run.tree.count}.` : 'The tree is empty.',
    facts: [
      { label: 'Result', value: node ? (byKey ? 'found' : node.key) : byKey ? 'not found' : 'empty tree' },
      ...(byKey ? [{ label: 'Comparisons', value: comparisons }] : []),
      { label: 'Nodes visited', value: visited },
    ],
  });
  return run.finish();
}

export function searchCode(lang, variant, keys, target, build = buildProgram) {
  if (variant === 'search') {
    return build(lang, keys, {
      members: ['find'],
      main: {
        cpp: [[`const Node* node = tree.find(${target});`, 'main.call'], [`cout << ${target} << ": " << (node != nullptr ? "found" : "not found") << "\\n";`, 'report']],
        python: [[`node = tree.find(${target})`, 'main.call'], [`print("${target}:", "found" if node is not None else "not found")`, 'report']],
      },
    });
  }
  const [cpp, python, word] = variant === 'minimum' ? ['findMin', 'find_min', 'Minimum'] : ['findMax', 'find_max', 'Maximum'];
  return build(lang, keys, {
    members: [cpp],
    main: {
      cpp: [
        [`const Node* node = tree.${cpp}();`, 'main.call'],
        [`if (node != nullptr) cout << "${word}: " << node->key << "\\n";`, 'report'],
        [`else cout << "${word}: (empty tree)\\n";`, 'report'],
      ],
      python: [[`node = tree.${python}()`, 'main.call'], [`print("${word}:", node.key if node is not None else "(empty tree)")`, 'report']],
    },
  });
}
