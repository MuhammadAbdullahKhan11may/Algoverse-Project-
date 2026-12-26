/*
 * The step recorder of the BST module for the AVL tree. It adds to every state
 *   nodes[].height, .balance   the stored values; `stale` if a node below has changed and they are not updated yet
 *   condition                  'ok' | 'stale' | 'unbalanced' | 'pending' (pointers half written) | 'split'
 *   fix                        the latest rebalancing: { number, name, key, balance, turns, before, after }
 *   split                      the tree is cut into parts at this moment (Insert Root)
 * and it holds the rebalancing itself: retrace() and rebalance() perform the statements of the
 * members of the same name in sources.js, one step each.
 */
import { BstRun, condition, edge, plural } from '../../BST/execution/BstRun.js';
import { AvlTree, heightOf, imbalance, signed, update } from '../structures/tree.js';

const real = (node) => (node ? 1 + Math.max(real(node.left), real(node.right)) : 0);
const other = { left: 'right', right: 'left' };
const RULE = {
  LL: 'The extra level is in the left subtree of its left child: Left-Left. One right rotation is enough.',
  RR: 'The extra level is in the right subtree of its right child: Right-Right. One left rotation is enough.',
  LR: 'The extra level is in the right subtree of its left child: Left-Right. One right rotation would only move the problem to the other side, so the child is rotated left first.',
  RL: 'The extra level is in the left subtree of its right child: Right-Left. One left rotation would only move the problem to the other side, so the child is rotated right first.',
};

export class AvlRun extends BstRun {
  constructor(keys, base) {
    super(keys, base);
    this.counters.rotations = 0;
    this.path = []; // the ancestors that have to be checked on the way back up
    this.strip = null; // the row that shows them
    this.fix = null;
    this.fixes = 0;
    this.parts = null; // [node, level] of the separate parts of a split tree
  }

  plant(keys) { return AvlTree.from(keys); }

  describe(node) {
    const [left, right] = [real(node.left), real(node.right)];
    return { height: node.height, balance: node.balance, stale: node.height !== 1 + Math.max(left, right) || node.balance !== left - right };
  }

  follow(node) { this.path.push(node); }

  showPath() {
    this.strip = { id: 'path', title: 'Path', note: 'nodes still to be checked on the way back up; the next one is on the right', empty: 'empty', items: [] };
    this.strips = [...this.strips.filter((s) => s.id !== 'path'), this.strip];
    return this.strip;
  }

  settle() {
    if (!this.parts) { super.settle(); return; }
    this.shape = [[this.tree.root, 0], ...this.parts].flatMap(([node, level]) => this.tree.inorder(node ?? undefined, level).filter(() => node))
      .sort((a, b) => a.node.key - b.node.key).map(({ node, depth }, x) => ({ node, x, depth }));
  }

  state() {
    if (this.pending) return 'pending';
    const nodes = this.shape.map(({ node }) => node);
    if (nodes.some((n) => Math.abs(n.balance) > 1)) return 'unbalanced'; // as soon as it is found out
    if (this.parts) return 'split';
    return nodes.some((n) => this.describe(n).stale) ? 'stale' : 'ok';
  }

  step(fields) {
    if (this.strip) this.strip.items = this.path.map((n) => ({ id: n.id, text: n.key, status: 'compared' }));
    super.step({ ...fields, condition: this.state(), split: Boolean(this.parts), fix: this.fix && { ...this.fix, turns: this.fix.turns.map((t) => ({ ...t })) } });
  }

  printTree() {
    const say = (list) => list.join(' ') || '(empty)';
    this.print(`Inorder: ${say(this.tree.inorder().map((e) => e.node.key))}`);
    this.print(`Preorder (key/height/BF): ${say(this.tree.preorder().map((n) => `${n.key}/${n.height}/${n.balance}`))}`);
    this.print(`Nodes: ${this.tree.count}`);
  }

  /* A copy of a subtree for the before-and-after pictures. */
  snapshot(top) {
    const list = this.tree.inorder(top);
    const at = new Map(list.map(({ node }, i) => [node, i]));
    return list.map(({ node, depth }) => ({ key: node.key, depth, balance: node.balance, left: at.get(node.left) ?? null, right: at.get(node.right) ?? null }));
  }

  /* Writes height and balance of a node, one step. */
  refresh(node, { line, relatedLines = [], after = '', turning = false }) {
    const [left, right] = [heightOf(node.left), heightOf(node.right)];
    const old = [node.height, node.balance];
    update(node);
    const outside = Math.abs(node.balance) > 1;
    const bad = outside && !turning;
    const changed = old[0] !== node.height || old[1] !== node.balance;
    this.step({
      line,
      relatedLines: ['upd.height', 'upd.balance', ...relatedLines],
      ...(relatedLines.includes('ret.take') && { cond: condition(`BF of ${node.key} is -1, 0 or +1`, !bad) }),
      title: bad ? `${node.key} is unbalanced: BF ${signed(node.balance)}` : `Update ${node.key}: height ${node.height}, BF ${signed(node.balance)}`,
      summary: `BF(${node.key}) = ${left} - ${right} = ${signed(node.balance)}`,
      explanation: `Height = 1 + max(${left}, ${right}) = ${node.height}. BF = left height ${left} - right height ${right} = ${signed(node.balance)}. ${
        bad ? `Only -1, 0 and +1 are allowed, so ${node.key} is unbalanced. It is the ${this.repaired ? 'next' : 'first'} such node on the way up.` : `${outside ? 'This is only for a moment: the second rotation follows at once.' : changed ? 'This is allowed.' : 'Nothing has changed here.'}${after}`}`,
      status: { [node.id]: bad ? 'unbalanced' : 'comparing' },
      facts: [{ label: 'Height', value: changed ? `${old[0]} → ${node.height}` : node.height }, { label: 'Balance factor', value: changed ? `${signed(old[1])} → ${signed(node.balance)}` : signed(node.balance) }],
    });
    return old;
  }

  /* One rotation up to `return up`. The caller writes the last pointer and ends it with turned(). */
  turn(node, direction, line) {
    const [side, inner] = direction === 'right' ? ['left', 'right'] : ['right', 'left'];
    const key = direction === 'right' ? 'rotR' : 'rotL';
    const up = node[side];
    const middle = up[inner];
    const before = this.v;
    this.fix.turns.find((t) => t.state === 'next').state = 'now';
    this.v = { node, up };
    const status = { [node.id]: Math.abs(node.balance) > 1 ? 'unbalanced' : 'comparing', [up.id]: 'inserted', ...(middle && { [middle.id]: 'moving' }) };
    this.step({
      line: `${key}.take`,
      relatedLines: [line],
      title: `Rotate ${direction} at ${node.key}`,
      summary: `up = ${up.key}`,
      explanation: `${up.key}, the ${side} child of ${node.key}, will go up and ${node.key} will go down to its ${inner}. ${middle ? `The subtree of ${middle.key} lies between them and changes its parent.` : `${up.key} has no ${inner} subtree that would have to move.`}`,
      status,
      facts: [{ label: 'Goes up', value: up.key }, { label: 'Goes down', value: node.key }, { label: 'Changes parent', value: middle?.key ?? 'nothing' }],
    });
    node[side] = middle;
    this.pending = true;
    this.step({
      line: `${key}.move`,
      changed: [edge(node, side)],
      title: middle ? `${node.key} takes over the subtree of ${middle.key}` : `The ${side} pointer of ${node.key} becomes null`,
      summary: `${node.key}.${side} = ${middle?.key ?? 'null'}`,
      explanation: middle ? `Its keys are between ${Math.min(up.key, node.key)} and ${Math.max(up.key, node.key)}, so they fit on the ${side} of ${node.key}.` : `${up.key} has no ${inner} child to hand over.`,
      status,
      facts: [{ label: 'Pointer', value: `${node.key}.${side}` }],
    });
    up[inner] = node;
    this.step({
      line: `${key}.down`,
      changed: [edge(up, inner)],
      title: `${node.key} becomes the ${inner} child of ${up.key}`,
      summary: `${up.key}.${inner} = ${node.key}`,
      explanation: `${node.key} is ${node.key > up.key ? 'larger' : 'smaller'} than ${up.key}, so the order is kept.`,
      status,
      facts: [{ label: 'Pointer', value: `${up.key}.${inner}` }],
    });
    this.refresh(node, { line: `${key}.low`, turning: true, after: ' The lower node is updated first, because the upper one needs its height.' });
    this.status[node.id] = 'visited';
    this.refresh(up, { line: `${key}.high`, turning: true, relatedLines: [`${key}.done`], after: ` ${up.key} is the new top of this subtree.` });
    this.v = before;
    return up;
  }

  /* The pointer above the rotated subtree has been written. */
  turned(top, ok) {
    this.pending = false;
    this.count('rotations');
    this.fix.turns.find((t) => t.state === 'now').state = 'done';
    if (ok) this.fix.after = this.snapshot(top);
    this.settle();
  }

  /* Updates a node and rotates if it is unbalanced. Returns the top of the subtree. If that is another node, the caller links it. */
  rebalance(node, relatedLines) {
    const [oldHeight] = this.refresh(node, { line: 'bal.update', relatedLines });
    const found = imbalance(node);
    this.status[node.id] = found ? 'unbalanced' : 'visited';
    if (!found) return node;
    const { name, tall, double } = found;
    const child = node[tall];
    this.fixes += 1;
    this.fix = {
      number: this.fixes, name, key: node.key, balance: node.balance, before: this.snapshot(node), after: null,
      turns: [...(double ? [{ text: `Rotate ${tall} at ${child.key}`, state: 'next' }] : []), { text: `Rotate ${other[tall]} at ${node.key}`, state: 'next' }],
    };
    this.step({
      line: `bal.${name === 'LL' || name === 'RR' ? tall : name.toLowerCase()}`,
      relatedLines: [`bal.${tall}`, ...(double ? [] : [`bal.${tall === 'left' ? 'lr' : 'rl'}`])],
      cond: condition(`${child.key}.BF ${tall === 'left' ? '<' : '>'} 0`, double),
      title: `${name} case at ${node.key}`,
      summary: `BF(${node.key}) = ${signed(node.balance)}, BF(${child.key}) = ${signed(child.balance)}`,
      explanation: child.balance === 0
        ? `The ${tall} side of ${node.key} is two levels taller. Its ${tall} child ${child.key} has BF 0, so both of its subtrees are equally tall. One ${other[tall]} rotation is enough: the ${name} case.`
        : `The ${tall} side of ${node.key} is two levels taller, and its ${tall} child ${child.key} has BF ${signed(child.balance)}. ${RULE[name]}`,
      status: { [node.id]: 'unbalanced', [child.id]: 'comparing' },
      facts: [{ label: 'Unbalanced node', value: `${node.key}, BF ${signed(node.balance)}` }, { label: 'Case', value: name }, { label: 'Rotations', value: this.fix.turns.map((t) => t.text.toLowerCase()).join(', then ') }],
    });
    if (double) {
      const top = this.turn(child, tall, `bal.${name.toLowerCase()}Turn`);
      node[tall] = top;
      this.turned(top, false);
      this.step({
        line: `bal.${name.toLowerCase()}Turn`,
        changed: [edge(node, tall)],
        title: `${node.key} now points to ${top.key}`,
        summary: `${node.key}.${tall} = ${top.key}`,
        explanation: `The first rotation is complete. ${node.key} is still unbalanced, but now it is an ${tall === 'left' ? 'LL' : 'RR'} case: the extra level is on the outside.${Math.abs(top.balance) > 1 ? ` ${top.key} has BF ${signed(top.balance)} only until the second rotation.` : ''}`,
        status: { [node.id]: 'unbalanced', [top.id]: 'inserted' },
        facts: [{ label: 'Pointer', value: `${node.key}.${tall}` }, { label: 'Next', value: `rotate ${other[tall]} at ${node.key}` }],
      });
    }
    const top = this.turn(node, other[tall], `bal.${tall === 'left' ? 'll' : 'rr'}`);
    this.status[node.id] = 'visited';
    this.status[top.id] = 'visited';
    this.shorter = top.height < oldHeight;
    this.repaired = true;
    return top;
  }

  /* The words after a finished rebalancing. */
  done(top, isRoot = false) {
    return `${top.key} is the top of the subtree now, with BF ${signed(top.balance)}. The order is kept and no node is lost. ${
      this.shorter && isRoot ? 'The whole tree is one level lower than before.' : this.shorter ? 'The subtree is one level lower than before, so nodes above it may be unbalanced now.' : 'The subtree is as tall as it was before the change.'}`;
  }

  /* Checks every node of the path, from the change up to the root. */
  retrace() {
    this.repaired = false;
    this.trail = [];
    this.gap = null;
    this.held = null;
    const { v } = this;
    while (this.path.length) {
      const node = this.path.pop();
      const above = this.path.at(-1) ?? null;
      const side = above && (above.left === node ? 'left' : 'right');
      this.v = { node };
      const top = this.rebalance(node, ['ret.take', 'ret.loop', 'ret.fix']);
      if (top !== node) {
        if (above) above[side] = top; else this.tree.root = top;
        this.turned(top, true);
        this.v = { node, top };
        this.step({
          line: above ? `ret.${side}` : 'ret.root',
          changed: [above ? edge(above, side) : 'root'],
          title: above ? `${above.key} now points to ${top.key}` : `${top.key} is the new root`,
          summary: `${above ? `${above.key}.${side}` : 'root'} = ${top.key}`,
          explanation: this.done(top, !above),
          status: { [top.id]: 'match' },
          facts: [{ label: 'Rotations', value: this.counters.rotations }, { label: 'Height of the subtree', value: plural(top.height, 'level') }],
        });
      }
    }
    this.v = v;
  }
}
