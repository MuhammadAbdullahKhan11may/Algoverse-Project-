/*
 * Execution-state recorder for the tree. An operation runs its algorithm on a real tree and calls
 * step(...) after each meaningful statement; every call stores one immutable state. The Learning
 * Panel, the playback controls and the diagram all read these states.
 *
 *   step, phase, title, summary, explanation, facts, banner, vars, watch, output, stats
 *   line, relatedLines   keys into the C++ / Python line maps (see program.js)
 *   nodes                [{ id, key, left, right, x, depth }]: the pointers as they are now, and the place
 *                        in the drawing. x is the rank of the key in sorted order.
 *   root, count, height  of the tree
 *   pending              a pointer change is not finished, so the tree is not valid at this moment
 *   status               node id -> diagram state
 *   pointers             variables that point to a node, [{ name, id }]
 *   gap                  the null child a variable has reached, { parent, side, name }, or null
 *   trail                edges followed so far, as `parent-side`
 *   changed              pointers this step has written, as `parent-side` or 'root'
 *   held                 a node that is not linked yet, { key }, or null
 *   strips               rows below the diagram (queue, call stack, output, ...)
 *
 * While pointers are rewritten the nodes stay where they are and only the edges change. The
 * drawing is laid out again by settle(), when the tree is a tree again.
 *
 * The AVL run (../../AVL/execution/AvlRun.js) extends this one through plant, describe and follow.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { BinarySearchTree } from '../structures/tree.js';

export { condition };
export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const edge = (node, side) => `${node.id}-${side}`;
const isNode = (v) => v !== null && typeof v === 'object';
const text = (v) => (isNode(v) ? v.key : v === null ? 'null' : String(v));

export class BstRun {
  constructor(keys, base) {
    this.tree = this.plant(keys);
    this.before = this.tree.preorder().map((n) => n.key);
    this.base = base;
    this.v = {}; // the current variables, named as in the code; a node here is also a pointer in the diagram
    this.status = {};
    this.trail = [];
    this.gap = null;
    this.held = null;
    this.strips = [];
    this.pending = false;
    this.counters = { comparisons: 0, visited: 0 };
    this.output = '';
    this.states = [];
    this.settle();
  }

  plant(keys) { return BinarySearchTree.from(keys); }

  /* More fields of a node for the diagram. */
  describe() { return {}; }

  /* A walk down the tree has passed this node. */
  follow() {}

  settle() { this.shape = this.tree.inorder().map(({ node, depth }, x) => ({ node, x, depth })); }

  count(name) { this.counters[name] = (this.counters[name] ?? 0) + 1; }

  print(line) { this.output += `${this.output ? '\n' : ''}${line}`; }

  printTree() {
    const list = (keys) => (keys.length ? keys.join(' ') : '(empty)');
    this.print(`Inorder: ${list(this.tree.inorder().map((e) => e.node.key))}`);
    this.print(`Preorder: ${list(this.tree.preorder().map((n) => n.key))}`);
    this.print(`Nodes: ${this.tree.count}`);
  }

  step({ cond, status, ...fields }) {
    const { tree } = this;
    const vars = Object.entries(this.v).map(([label, value]) => ({ label, value: text(value) }));
    const drawn = new Set(this.shape.map((s) => s.node));
    this.states.push({
      ...this.base,
      step: this.states.length,
      phase: this.states.length === 0 ? 'ready' : 'running',
      relatedLines: [],
      changed: [],
      vars,
      watch: [...vars, { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone ?? '', wide: true }],
      nodes: this.shape.map(({ node, x, depth }) => ({ id: node.id, key: node.key, left: node.left?.id ?? null, right: node.right?.id ?? null, x, depth, ...this.describe(node) })),
      root: tree.root?.id ?? null,
      count: tree.count,
      height: tree.height(),
      pending: this.pending,
      pointers: Object.entries(this.v).filter(([, value]) => isNode(value) && drawn.has(value)).map(([name, node]) => ({ name, id: node.id })),
      gap: this.gap && { ...this.gap },
      trail: [...this.trail],
      held: this.held && { ...this.held },
      strips: this.strips.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) })),
      ...fields,
      status: { ...this.status, ...status },
      output: this.output,
      stats: { ...this.counters },
    });
  }

  finish() {
    const last = this.states.length - 1;
    // The drawing keeps one size during the whole run.
    const room = { nodes: Math.max(...this.states.map((s) => s.nodes.length)), levels: Math.max(...this.states.map((s) => s.nodes.reduce((d, n) => Math.max(d, n.depth + 1), 0))) };
    this.states.forEach((s) => { s.stats.totalSteps = last; s.room = room; });
    this.states[last].result = { before: this.before, after: this.tree.preorder().map((n) => n.key) };
    return this.states;
  }
}

/* One three-way comparison of a key with a node: smaller, equal or greater. */
export function compareBanner(key, node, name = 'key') {
  const equal = key === node.key;
  return {
    kind: 'compare', op: equal ? '==' : key < node.key ? '<' : '>', tone: equal ? 'match' : 'info',
    left: { label: name, value: key }, right: { label: 'node', value: node.key }, verdict: equal ? 'equal' : key < node.key ? 'go left' : 'go right',
  };
}
export const relation = (key, node) => (key === node.key ? '==' : key < node.key ? '<' : '>');
