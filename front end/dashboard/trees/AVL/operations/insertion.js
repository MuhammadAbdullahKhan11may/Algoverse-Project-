/*
 * The insertions. Insert Node and Automatic Rebalancing both perform insert(): walk down, link a
 * leaf, and check the path back up to the root. Insert Root splits the tree at the key and joins
 * the two parts with the new node, so it is balanced again and the key is as high as possible.
 */
import { compareBanner, condition, edge, plural, relation } from '../../BST/execution/BstRun.js';
import { create, link, resultMain, walk } from '../../BST/operations/insertion.js';
import { AvlRun } from '../execution/AvlRun.js';
import { buildProgram, listLines } from '../execution/program.js';
import { heightOf, signed } from '../structures/tree.js';

const linkLine = (parent, side) => (parent ? (side === 'left' ? 'ins.linkLeft' : 'ins.linkRight') : 'ins.first');

/* insert(key), step by step. Returns false for a duplicate. */
function insertNode(run, key) {
  const { duplicate, parent, side } = walk(run, key, run.showPath());
  if (duplicate) return false;
  link(run, create(run, key), parent, side, linkLine(parent, side));
  run.retrace();
  return true;
}

/* insert(key) for each value, with one step per comparison. AVL Sort builds its tree with it too. */
export function insertAll(run, values, input) {
  const { tree } = run;
  run.showPath();
  values.forEach((value, i) => {
    input.items[i].status = 'current';
    let cur = tree.root;
    let parent = null;
    let side = 'root';
    run.trail = [];
    run.status = {};
    run.held = { key: value };
    run.v = { key: value, cur };
    if (!cur) run.gap = { parent: null, side: 'root', name: 'cur' };
    run.step({
      line: 'seq.insert',
      relatedLines: ['walk.init'],
      title: `Insert ${value}`,
      summary: `value ${i + 1} of ${values.length}`,
      explanation: cur ? `${value} is the next value of the input. Its place is found from the root.` : `${value} is the first value, and the tree is empty.`,
      facts: [{ label: 'Value', value }, { label: 'Nodes', value: tree.count }],
    });
    while (cur) {
      side = value < cur.key ? 'left' : 'right';
      const next = cur[side];
      run.count('comparisons');
      run.status[cur.id] = 'compared';
      run.follow(cur);
      run.step({
        line: `walk.${side}`,
        relatedLines: ['walk.loop', 'walk.equal', 'walk.move'],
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
    run.status[node.id] = 'inserted';
    run.settle();
    run.step({
      line: linkLine(parent, side),
      relatedLines: ['ins.create', 'ins.count'],
      changed: [parent ? edge(parent, side) : 'root'],
      title: parent ? `Link ${value} as the ${side} child of ${parent.key}` : `${value} becomes the root`,
      summary: parent ? `${parent.key}.${side} = ${value}` : `root = ${value}`,
      explanation: `A new leaf has height 1 and BF 0. ${parent ? 'The nodes above it still have their old values and are checked now, from the bottom to the top.' : 'No node is above it, so nothing has to be checked.'}`,
      facts: [{ label: 'Nodes', value: tree.count }],
    });
    run.retrace();
    input.items[i].status = 'compared';
  });
  run.trail = [];
  run.status = {};
  run.v = {};
  run.strip = null;
  run.strips = run.strips.filter((s) => s.id !== 'path');
}

/* ---------- Insert Root ---------- */

/* Marks the two parts: smaller keys and larger keys. */
function paint(run, parts) {
  run.status = {};
  Object.entries(parts).forEach(([name, top]) => { if (top) run.tree.preorder(top).forEach((n) => { run.status[n.id] = name === 'low' ? 'moving' : 'visited'; }); });
}

const levels = (node) => plural(heightOf(node), 'level');

/* join(low, mid, high): one balanced tree. `level` is where its top is drawn, `rest` the parts that wait. */
function join(run, low, mid, high, { level, rest, line }) {
  const spine = [];
  let [a, b] = [low, high];
  const place = (top) => { run.parts = [[top, level], ...rest]; run.settle(); };
  const enter = run.v;
  run.v = { low: a, mid, high: b };
  const [tall, side, part] = heightOf(low) > heightOf(high) ? ['low', 'right', 'smaller'] : ['high', 'left', 'larger'];
  while (Math.abs(heightOf(a) - heightOf(b)) > 1) {
    const from = tall === 'low' ? a : b;
    const [ha, hb] = [heightOf(a), heightOf(b)];
    const next = from[side];
    spine.push(from);
    if (tall === 'low') a = next; else b = next;
    run.trail.push(edge(from, side));
    run.v = { low: a, mid, high: b };
    run.step({
      line: `join.${tall}Move`,
      relatedLines: [`join.${tall}`, line],
      cond: condition(`heights ${ha} and ${hb} differ by more than 1`, true),
      title: `${from.key} is too tall: go ${side}`,
      summary: `${tall} = ${next?.key ?? 'null'}`,
      explanation: `The part with the ${part} keys has ${plural(Math.max(ha, hb), 'level')} here, the other one ${Math.min(ha, hb)}. ${mid.key} cannot join them with such a difference. Going ${side} keeps the order, because ${mid.key} is ${tall === 'low' ? 'larger' : 'smaller'} than everything in this part.`,
      status: { [from.id]: 'comparing' },
      facts: [{ label: 'low', value: levels(a) }, { label: 'high', value: levels(b) }],
    });
  }
  mid.left = a;
  mid.right = b;
  run.trail = [];
  run.pending = spine.length > 0;
  if (!spine.length) place(mid);
  run.status[mid.id] = 'inserted';
  run.step({
    line: 'join.link',
    relatedLines: [line],
    changed: [edge(mid, 'left'), edge(mid, 'right')],
    title: `${mid.key} joins ${a?.key ?? 'null'} and ${b?.key ?? 'null'}`,
    summary: `left ${a?.key ?? 'null'}, right ${b?.key ?? 'null'}`,
    explanation: `The parts have ${levels(a)} and ${levels(b)}, so ${mid.key} can hold both of them in balance. Everything on its left is smaller, everything on its right larger.`,
    facts: [{ label: 'low', value: levels(a) }, { label: 'high', value: levels(b) }],
  });
  run.refresh(mid, { line: 'join.update' });
  let top = mid;
  let turned = false;
  run.repaired = false;
  while (spine.length) {
    const node = spine.pop();
    if (node[side] !== top) {
      const old = node[side];
      node[side] = top;
      run.parts = [[spine[0] ?? node, level], ...rest];
      if (turned) run.turned(top, true); else { run.pending = false; run.settle(); }
      run.v = { node, mid, top };
      run.step({
        line: `join.${side}`,
        relatedLines: ['join.up', 'join.take'],
        changed: [edge(node, side)],
        title: `${node.key} now points to ${top.key}`,
        summary: `${node.key}.${side} = ${top.key}`,
        explanation: turned ? run.done(top) : `${top.key} takes the place ${old ? `of ${old.key} ` : ''}on the ${side} of ${node.key}. This can make ${node.key} unbalanced, so the way back up is checked.`,
        facts: [{ label: 'Pointer', value: `${node.key}.${side}` }],
      });
    }
    run.v = { node, mid };
    top = run.rebalance(node, ['join.fix']);
    turned = top !== node;
  }
  if (turned) {
    run.parts = [[top, level], ...rest];
    run.turned(top, true);
    run.v = { mid, top };
    run.step({
      line: 'join.fix',
      relatedLines: ['join.done'],
      title: `${top.key} is the top of this part`,
      summary: `top = ${top.key}`,
      explanation: run.done(top),
      status: { [top.id]: 'match' },
      facts: [{ label: 'Rotations', value: run.counters.rotations }],
    });
  }
  run.v = enter;
  return top;
}

function insertRoot(run, key) {
  const { tree } = run;
  const strip = run.showPath();
  strip.note = 'nodes to cut off, from the bottom up; the next one is on the right';
  if (walk(run, key, strip).duplicate) return 'duplicate';
  const { path } = run;
  const parts = { low: null, high: null };
  run.gap = null;
  run.trail = [];
  run.parts = [];
  while (path.length) {
    const node = path.pop();
    const above = path.at(-1) ?? null;
    const side = above && (key < above.key ? 'left' : 'right');
    if (above) above[side] = null; else tree.root = null;
    const level = path.length;
    const small = node.key < key;
    run.parts = [[node, level], [parts.low, level + 1], [parts.high, level + 1]];
    run.settle();
    paint(run, parts);
    run.v = { key, node, ...parts };
    run.step({
      line: above ? `cut.${side}` : 'cut.root',
      relatedLines: ['cut.loop', 'cut.take', small ? 'cut.low' : 'cut.high'],
      changed: above ? [] : ['root'],
      cond: condition(`${node.key} < ${key}`, small),
      title: above ? `Cut ${node.key} off from ${above.key}` : `Take the old root, ${node.key}`,
      summary: `${above ? `${above.key}.${side}` : 'root'} = null`,
      explanation: `${node.key} is ${small ? 'smaller' : 'larger'} than ${key}. So ${node.key}${node[small ? 'left' : 'right'] ? ` and its ${small ? 'left' : 'right'} subtree belong` : ' belongs'} to the part with the ${small ? 'smaller' : 'larger'} keys.`,
      status: { [node.id]: 'comparing' },
      facts: [{ label: 'Smaller part', value: levels(parts.low) }, { label: 'Larger part', value: levels(parts.high) }],
    });
    if (small) parts.low = join(run, node.left, node, parts.low, { level, rest: [[parts.high, level + 1]], line: 'cut.low' });
    else parts.high = join(run, parts.high, node, node.right, { level, rest: [[parts.low, level + 1]], line: 'cut.high' });
  }
  run.strip = null;
  run.strips = [];
  paint(run, parts);
  run.parts = [[parts.low, 1], [parts.high, 1]];
  run.settle();
  run.v = { key, ...parts };
  const node = create(run, key);
  run.held = null;
  run.parts = [[node, 0], [parts.low, 1], [parts.high, 1]];
  run.settle();
  const top = join(run, parts.low, node, parts.high, { level: 0, rest: [], line: 'ins.join' });
  tree.root = top;
  run.parts = null;
  run.pending = true; // the count is not right yet
  run.settle();
  run.v = { key, node };
  run.step({
    line: 'ins.join',
    changed: ['root'],
    title: `${top.key} is the new root`,
    summary: `root = ${top.key}`,
    explanation: 'The root pointer points to the joined tree. All parts are connected again.',
    status: { [top.id]: 'match' },
    facts: [{ label: 'Levels', value: tree.height() }],
  });
  tree.count += 1;
  run.pending = false;
  run.step({
    line: 'ins.count',
    title: 'Count the new node',
    summary: `count = ${tree.count}`,
    explanation: `The tree now has ${plural(tree.count, 'node')} on ${plural(tree.height(), 'level')}.`,
    facts: [{ label: 'Nodes', value: tree.count }, { label: 'Levels', value: tree.height() }],
  });
  run.heights = [heightOf(parts.low), heightOf(parts.high)];
  return 'inserted';
}

/* ---------- States and programs ---------- */

const LABELS = { root: 'Insert root', node: 'Insert node', auto: 'Automatic rebalancing' };
export const inputStrip = (keys) => ({ id: 'input', title: 'Input values', empty: 'none', items: keys.map((k, i) => ({ id: `v${i}`, text: k, status: 'default' })) });
const BALANCED = 'Every node has a balance factor of -1, 0 or +1, and the keys are still in order.';

/* Inserts all values into an empty tree. */
function sequenceStates(keys) {
  const run = new AvlRun([], { operation: 'insertion', variant: 'auto', codeCaption: LABELS.auto });
  const input = inputStrip(keys);
  run.strips = [input];
  run.before = [...keys];
  run.step({
    line: 'build',
    title: LABELS.auto,
    summary: 'Ready',
    explanation: `${plural(keys.length, 'key')} will be inserted into an empty tree, one after the other. After every insertion the tree checks itself and rotates where it has to.`,
    facts: [{ label: 'Keys', value: keys.length }],
  });
  insertAll(run, keys, input);
  run.strips = [];
  run.printTree();
  const { rotations } = run.counters;
  const height = run.tree.height();
  run.step({
    line: 'report',
    relatedLines: ['print'],
    phase: 'complete',
    title: keys.length ? `${plural(keys.length, 'key')} inserted` : 'No keys to insert',
    summary: plural(rotations, 'rotation'),
    explanation: keys.length ? `${plural(rotations, 'rotation')} in ${plural(run.fixes, 'place')} kept the tree at ${plural(height, 'level')}. An ordinary BST has ${plural(bstHeight(keys), 'level')} after the same insertions. ${BALANCED}` : 'The tree is still empty.',
    facts: [{ label: 'Rotations', value: rotations }, { label: 'Levels', value: height }, { label: 'Levels of a BST', value: bstHeight(keys) }, { label: 'Nodes', value: run.tree.count }],
  });
  return run.finish();
}

/* The height an ordinary binary search tree reaches with the same insertions. */
export function bstHeight(keys) {
  const depth = new Map();
  keys.forEach((key) => {
    // The parent of a new key is its later inserted neighbour in the sorted order.
    const below = Math.max(...[...depth.keys()].filter((k) => k < key));
    const above = Math.min(...[...depth.keys()].filter((k) => k > key));
    depth.set(key, 1 + Math.max(depth.get(below) ?? 0, depth.get(above) ?? 0));
  });
  return Math.max(0, ...depth.values());
}

export function insertStates(variant, keys, { key }) {
  if (variant === 'auto') return sequenceStates(keys);
  const run = new AvlRun(keys, { operation: 'insertion', variant, codeCaption: LABELS[variant] });
  const root = variant === 'root';
  run.v = { key };
  run.step({
    line: 'build',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: root
      ? `Insert ${key} as the root. The tree is split into the smaller and the larger keys, and ${key} joins both parts. It is the root if the parts differ by at most one level.`
      : `Insert ${key} as a leaf. Then every node on the way back up gets its new height and balance factor, and the tree rotates where a balance factor is not allowed.`,
    facts: [{ label: 'Key', value: key }, { label: 'Nodes', value: run.tree.count }, { label: 'Levels', value: run.tree.height() }],
  });
  const ok = root ? insertRoot(run, key) === 'inserted' : insertNode(run, key);
  const { rotations, comparisons } = run.counters;
  const top = run.tree.root;
  run.gap = null;
  run.trail = [];
  run.v = { key };
  run.strip = null;
  run.strips = [];
  run.print(ok ? 'Result: inserted' : 'Rejected: duplicate');
  run.printTree();
  const isRoot = ok && top.key === key;
  run.step({
    line: 'report',
    relatedLines: [ok ? 'ins.done' : 'walk.equal', 'print'],
    phase: 'complete',
    ...(!ok && { outcome: 'rejected' }),
    title: !ok ? 'Duplicate key' : root && !isRoot ? `${key} inserted below the root ${top.key}` : `${key} inserted`,
    summary: ok ? 'inserted' : 'duplicate',
    explanation: !ok
      ? `${key} is already in the tree. Every key is stored only once. The tree is unchanged.`
      : `${root
        ? isRoot ? `${key} is the root.` : `The smaller keys have ${plural(run.heights[0], 'level')} and the larger ones ${run.heights[1]}. With ${key} as the root the balance factor would be ${signed(run.heights[0] - run.heights[1])}, which is not allowed. So ${key} is as high as the balance allows, and ${top.key} is the root.`
        : rotations ? `${plural(rotations, 'rotation')} (${run.fix.name} case at ${run.fix.key}) made the tree balanced again.` : 'No node became unbalanced, so no rotation was needed.'} ${BALANCED}`,
    facts: [
      { label: 'Result', value: ok ? 'inserted' : 'duplicate' },
      { label: 'Comparisons', value: comparisons },
      ...(ok ? [{ label: 'Rotations', value: rotations }, { label: 'Root', value: top.key }] : []),
      { label: 'Nodes', value: run.tree.count },
      { label: 'Levels', value: run.tree.height() },
    ],
  });
  return run.finish();
}

export function insertCode(lang, variant, keys, { key }) {
  if (variant === 'auto') {
    return buildProgram(lang, keys, {
      members: ['print'],
      build: false,
      main: {
        cpp: [...listLines('vector<int> keys = {', '};', keys, 'build'), ['AVLTree tree;', 'build'], ['for (int key : keys) tree.insert(key);', 'seq.insert'], ['tree.print();', 'report']],
        python: [...listLines('keys = [', ']', keys, 'build'), ['tree = AVLTree()', 'build'], ['for key in keys:', 'seq.insert'], ['    tree.insert(key)', 'seq.insert'], ['tree.print()', 'report']],
      },
    });
  }
  if (variant === 'root') return buildProgram(lang, keys, { members: ['insertRoot', 'join', 'print'], main: resultMain('inserted', `insertRoot(${key})`, `insert_root(${key})`) });
  return buildProgram(lang, keys, {
    members: ['print'],
    main: {
      cpp: [[`bool inserted = tree.insert(${key});`, 'main.call'], ['cout << (inserted ? "Result: inserted" : "Rejected: duplicate") << "\\n";', 'report'], ['tree.print();', 'report']],
      python: [[`inserted = tree.insert(${key})`, 'main.call'], ['print("Result: inserted" if inserted else "Rejected: duplicate")', 'report'], ['tree.print()', 'report']],
    },
  });
}

