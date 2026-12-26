/*
 * The four insertions. Each first walks down to the only place where the key may go, so ancestor
 * limits are always respected. Insert Root links the node there and then rotates it up to the root.
 */
import { BstRun, compareBanner, condition, edge, plural, relation } from '../execution/BstRun.js';
import { buildProgram } from '../execution/program.js';

const REJECTED = { duplicate: 'Duplicate key', 'invalid place': 'Invalid place', 'not empty': 'The tree is not empty' };

/* Walks from the root to the null child where the key belongs. Returns { parent, side, path } or { duplicate }. */
export function walk(run, key, pathStrip) {
  let parent = null;
  let side = 'root';
  let cur = run.tree.root;
  const path = [];
  const own = pathStrip ? {} : { parent: null };
  run.v = { ...run.v, key, ...own, cur };
  if (!cur) run.gap = { parent: null, side: 'root', name: 'cur' };
  run.step({
    line: 'walk.init',
    title: cur ? `Start at the root, ${cur.key}` : 'The tree is empty',
    summary: `cur = ${cur?.key ?? 'null'}`,
    explanation: cur ? `The place of ${key} is found by comparing it with the nodes from the root down.` : 'The root pointer is null, so there is nothing to compare with.',
    status: cur ? { [cur.id]: 'current' } : {},
    facts: [{ label: 'cur', value: cur?.key ?? 'null' }],
  });
  while (cur) {
    const equal = key === cur.key;
    side = key < cur.key ? 'left' : 'right';
    run.count('comparisons');
    run.status[cur.id] = equal ? 'match' : 'compared';
    run.step({
      line: 'walk.equal',
      relatedLines: ['walk.loop'],
      cond: condition(`${key} == ${cur.key}`, equal),
      banner: compareBanner(key, cur),
      title: `Compare ${key} with ${cur.key}`,
      summary: `${key} ${relation(key, cur)} ${cur.key}`,
      explanation: equal ? `${key} is already in the tree. Every key is stored only once, so the insertion stops here.` : `${key} is ${side === 'left' ? 'smaller' : 'larger'} than ${cur.key}, so it belongs into the ${side} subtree.`,
      status: { [cur.id]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Comparisons', value: run.counters.comparisons }],
    });
    if (equal) return { duplicate: true };
    parent = cur;
    cur = cur[side];
    path.push(parent);
    if (pathStrip) pathStrip.items.push({ id: parent.id, text: parent.key, status: 'compared' });
    else run.v.parent = parent;
    run.follow(parent);
    run.v.cur = cur;
    if (cur) run.trail.push(edge(parent, side)); else run.gap = { parent: parent.id, side, name: 'cur' };
    run.step({
      line: `walk.${side}`,
      relatedLines: ['walk.move'],
      cond: condition(`${key} < ${parent.key}`, side === 'left'),
      title: cur ? `Go ${side} to ${cur.key}` : `The ${side} place of ${parent.key} is free`,
      summary: `cur = ${cur?.key ?? 'null'}`,
      explanation: cur ? `cur moves to the ${side} child of ${parent.key}.` : `cur is null. This is the only place in the tree where ${key} keeps the order with all of its ancestors.`,
      status: cur ? { [cur.id]: 'current' } : {},
      facts: [{ label: 'cur', value: cur?.key ?? 'null' }],
    });
  }
  return { parent, side, path };
}

export function create(run, key) {
  run.held = { key };
  run.step({
    line: 'ins.create',
    title: `Create a node for ${key}`,
    summary: `node = ${key}`,
    explanation: 'Its left and right pointers are null, and nothing points to it yet.',
    facts: [{ label: 'Key', value: key }],
  });
  return run.tree.node(key);
}

export function link(run, node, parent, side, line) {
  if (parent) parent[side] = node; else run.tree.root = node;
  run.held = null;
  run.gap = null;
  run.pending = true; // the count is not right yet
  delete run.v.cur;
  run.v.node = node;
  run.status[node.id] = 'inserted';
  run.settle();
  run.step({
    line,
    changed: [parent ? edge(parent, side) : 'root'],
    title: parent ? `Link ${node.key} as the ${side} child of ${parent.key}` : `${node.key} becomes the root`,
    summary: parent ? `${parent.key}.${side} = ${node.key}` : `root = ${node.key}`,
    explanation: parent ? `The ${side} pointer of ${parent.key} was null and now points to the new node, which is a leaf.` : 'The root pointer was null and now points to the new node.',
    facts: [{ label: 'Pointer', value: parent ? `${parent.key}.${side}` : 'root' }],
  });
  run.tree.count += 1;
  run.pending = false;
  run.step({
    line: 'ins.count',
    title: 'Count the new node',
    summary: `count = ${run.tree.count}`,
    explanation: `The tree now has ${plural(run.tree.count, 'node')} on ${plural(run.tree.height(), 'level')}.`,
    facts: [{ label: 'Nodes', value: run.tree.count }, { label: 'Levels', value: run.tree.height() }],
  });
}

function insertFirst(run, key) {
  const { root } = run.tree;
  run.v = { key };
  run.step({
    line: 'first.check',
    cond: condition('root is null', !root),
    title: root ? 'The tree already has a root' : 'The tree is empty',
    summary: `root = ${root?.key ?? 'null'}`,
    explanation: root ? `The root pointer points to ${root.key}. Overwriting it would lose the whole tree, so nothing is inserted.` : 'The root pointer is null, so the new node can become the root.',
    status: root ? { [root.id]: 'match' } : {},
    facts: [{ label: 'root', value: root?.key ?? 'null' }],
  });
  if (root) return 'not empty';
  link(run, create(run, key), null, 'root', 'ins.first');
  return 'inserted';
}

/* Why the key cannot go below the chosen parent on the chosen side. */
function whyInvalid(run, parentKey, side, key, place) {
  const { tree } = run;
  if (!tree.root) return `The tree is empty, so there is no node ${parentKey}.`;
  const nodes = tree.inorder().map((e) => e.node);
  const chosen = nodes.find((n) => n.key === parentKey);
  const only = `The only valid place is the ${place.side} side of ${place.parent.key}.`;
  if (!chosen) return `There is no node ${parentKey} in the tree. ${only}`;
  if ((side === 'left') !== (key < parentKey)) return `${key} is ${key < parentKey ? 'smaller' : 'larger'} than ${parentKey}, so it can never be its ${side} child. ${only}`;
  if (place.path.includes(chosen)) return `The ${side} place of ${parentKey} is taken by ${chosen[side].key}. ${only}`;
  let cur = tree.root; // the first ancestor that sends the key and the parent to different sides
  while ((key < cur.key) === (parentKey < cur.key)) cur = key < cur.key ? cur.left : cur.right;
  return `${key} fits ${parentKey}, but not its ancestor ${cur.key}: ${parentKey} is in the ${parentKey < cur.key ? 'left' : 'right'} subtree of ${cur.key}, and ${key} is ${key < cur.key ? 'smaller' : 'larger'} than ${cur.key}. A search for ${key} would never find it there. ${only}`;
}

function insertChild(run, side, parentKey, key) {
  run.v = { parentKey };
  const place = walk(run, key);
  if (place.duplicate) return 'duplicate';
  const { parent } = place;
  const wrong = !parent || parent.key !== parentKey || (side === 'left' ? key > parentKey : key < parentKey);
  run.step({
    line: 'ins.check',
    relatedLines: wrong ? ['ins.invalid'] : [],
    cond: condition(`place is ${parentKey}.${side}`, !wrong),
    title: wrong ? 'This is not the chosen place' : 'This is the chosen place',
    summary: parent ? `${parent.key}.${place.side} ${wrong ? '!=' : '=='} ${parentKey}.${side}` : 'no parent',
    explanation: wrong ? whyInvalid(run, parentKey, side, key, place) : `The walk ended at the ${side} place of ${parentKey}. So ${key} fits its parent and all other ancestors.`,
    facts: [{ label: 'Chosen place', value: `${side} of ${parentKey}` }, { label: 'Valid place', value: parent ? `${place.side} of ${parent.key}` : 'none' }],
  });
  if (wrong) return 'invalid place';
  link(run, create(run, key), parent, side, 'ins.link');
  return 'inserted';
}

/* Links the node as a leaf, then rotates it over its parent until it is the root. */
function insertRoot(run, key) {
  const { tree } = run;
  const strip = { id: 'path', title: 'Path', note: 'from the root down', empty: 'empty', items: [] };
  run.strips = [strip];
  const { duplicate, parent: last, side: lastSide, path } = walk(run, key, strip);
  if (duplicate) return 'duplicate';
  const node = create(run, key);
  link(run, node, last, lastSide, last ? (lastSide === 'left' ? 'ins.linkLeft' : 'ins.linkRight') : 'ins.first');
  run.trail = [];
  while (path.length) {
    const parent = path.pop();
    const above = path.at(-1) ?? null;
    const side = parent.left === node ? 'left' : 'right';
    const inner = side === 'left' ? 'right' : 'left';
    const name = side === 'left' ? 'right' : 'left'; // the direction of the rotation
    strip.items.pop();
    run.v = { key, node, parent };
    run.status = { [node.id]: 'inserted', [parent.id]: 'comparing' };
    run.step({
      line: side === 'left' ? 'rot.isLeft' : 'rot.isRight',
      relatedLines: ['rot.parent', 'rot.loop'],
      cond: condition(`${parent.key}.left is ${key}`, side === 'left'),
      title: `Rotate ${name} at ${parent.key}`,
      summary: `${key} goes above ${parent.key}`,
      explanation: `${key} is the ${side} child of ${parent.key}. A ${name} rotation swaps their levels and keeps the sorted order. It changes three pointers.`,
      facts: [{ label: 'Rotation', value: `${name} at ${parent.key}` }],
    });
    const moved = node[inner];
    parent[side] = moved;
    run.pending = true;
    run.step({
      line: `rot.${name}1`,
      changed: [edge(parent, side)],
      title: moved ? `${parent.key} takes over the subtree of ${moved.key}` : `The ${side} pointer of ${parent.key} becomes null`,
      summary: `${parent.key}.${side} = ${moved?.key ?? 'null'}`,
      explanation: moved ? `The keys of this subtree are between ${Math.min(key, parent.key)} and ${Math.max(key, parent.key)}, so they fit on the ${side} of ${parent.key}.` : `${key} has no ${inner} subtree to hand over.`,
      status: moved ? { [moved.id]: 'moving' } : {},
      facts: [{ label: 'Pointer', value: `${parent.key}.${side}` }],
    });
    node[inner] = parent;
    run.step({
      line: `rot.${name}2`,
      changed: [edge(node, inner)],
      title: `${parent.key} becomes the ${inner} child of ${key}`,
      summary: `${key}.${inner} = ${parent.key}`,
      explanation: `${parent.key} is ${parent.key > key ? 'larger' : 'smaller'} than ${key}, so it goes to the ${inner}.`,
      facts: [{ label: 'Pointer', value: `${key}.${inner}` }],
    });
    const upper = above && (above.left === parent ? 'left' : 'right');
    if (above) above[upper] = node; else tree.root = node;
    run.pending = false;
    run.count('rotations');
    run.settle();
    run.status = { [node.id]: 'inserted' };
    run.step({
      line: above ? (upper === 'left' ? 'rot.upLeft' : 'rot.upRight') : 'rot.root',
      changed: [above ? edge(above, upper) : 'root'],
      title: above ? `${above.key} now points to ${key}` : `${key} is the new root`,
      summary: above ? `${above.key}.${upper} = ${key}` : `root = ${key}`,
      explanation: `The rotation is complete: ${key} is one level higher, and no node was lost. ${above ? 'It is not the root yet.' : 'No node is above it any more.'}`,
      facts: [{ label: 'Levels', value: tree.height() }, { label: 'Nodes', value: tree.count }],
    });
  }
  return 'inserted';
}

const LABELS = { root: 'Insert root', left: 'Insert left child', right: 'Insert right child', empty: 'Insert into empty tree' };

export function insertStates(variant, keys, { key, parent }) {
  const run = new BstRun(keys, { operation: 'insertion', variant, codeCaption: LABELS[variant] });
  const child = variant === 'left' || variant === 'right';
  run.counters.rotations = 0;
  run.v = { key };
  run.step({
    line: 'build',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: {
      root: `Insert ${key} so that it becomes the root. It is inserted as a leaf first and then rotated up, so the order is kept and no subtree is lost.`,
      empty: `Insert ${key} as the first node.`,
    }[variant] ?? `Insert ${key} as the ${variant} child of ${parent}. This only works if a search for ${key} ends at that place.`,
    facts: [{ label: 'Key', value: key }, ...(child ? [{ label: 'Chosen place', value: `${variant} of ${parent}` }] : []), { label: 'Nodes', value: run.tree.count }],
  });
  const reason = () => run.states.at(-1).explanation;
  const result = child ? insertChild(run, variant, parent, key) : variant === 'root' ? insertRoot(run, key) : insertFirst(run, key);
  const ok = result === 'inserted';
  const why = ok ? null : reason();
  run.gap = null;
  delete run.v.cur;
  run.strips = [];
  run.print(`${ok ? 'Result' : 'Rejected'}: ${result}`);
  run.printTree();
  run.step({
    line: 'report',
    relatedLines: [...(ok ? ['ins.done'] : [{ duplicate: 'walk.equal', 'invalid place': 'ins.invalid', 'not empty': 'first.check' }[result]]), 'print'],
    phase: 'complete',
    ...(!ok && { outcome: 'rejected' }),
    title: ok ? `${key} inserted` : REJECTED[result],
    summary: result,
    explanation: ok
      ? `${{ root: `${key} is the root after ${plural(run.counters.rotations, 'rotation')}.`, empty: `${key} is the root and the only node.` }[variant] ?? `${key} is the ${variant} child of ${parent}.`} Every left subtree is still smaller and every right subtree larger than its node.`
      : `${why} The tree is unchanged.`,
    facts: [
      { label: 'Result', value: result },
      ...(variant === 'empty' ? [] : [{ label: 'Comparisons', value: run.counters.comparisons }]),
      ...(variant === 'root' && ok ? [{ label: 'Rotations', value: run.counters.rotations }] : []),
      { label: 'Nodes', value: run.tree.count },
      { label: 'Levels', value: run.tree.height() },
    ],
  });
  return run.finish();
}

const CALLS = {
  root: ['insertRoot', (k) => `insertRoot(${k})`, (k) => `insert_root(${k})`],
  left: ['insertLeft', (k, p) => `insertLeft(${p}, ${k})`, (k, p) => `insert_left(${p}, ${k})`],
  right: ['insertRight', (k, p) => `insertRight(${p}, ${k})`, (k, p) => `insert_right(${p}, ${k})`],
  empty: ['insertFirst', (k) => `insertFirst(${k})`, (k) => `insert_first(${k})`],
};

/* Prints the result of an operation and the tree after it. */
export const resultMain = (done, cpp, python) => ({
  cpp: [[`string result = tree.${cpp};`, 'main.call'], [`cout << (result == "${done}" ? "Result: " : "Rejected: ") << result << "\\n";`, 'report'], ['tree.print();', 'report']],
  python: [[`result = tree.${python}`, 'main.call'], [`print("Result:" if result == "${done}" else "Rejected:", result)`, 'report'], ['tree.print()', 'report']],
});

export function insertCode(lang, variant, keys, { key, parent }) {
  const [member, cpp, python] = CALLS[variant];
  return buildProgram(lang, keys, { members: [member, 'print'], main: resultMain('inserted', cpp(key, parent), python(key, parent)) });
}
