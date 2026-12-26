/*
 * The execution-state recorder of Phase 1 (StackRun), running on linked stacks. On top of
 * what StackRun records, every state holds the real nodes and links of that moment:
 *
 *   main, aux    { top, items } bottom first; an item is { id, value, node, next }
 *                node: serial number; next: serial, null, or '?' (never written)
 *   loose        a node that is in no stack: being pushed, or removed and not freed yet
 *   runs         merge sort: [{ at, items }], sub-lists top first; `at` is the row in the diagram
 *   merged       merge sort: { at, items }, the list being built by merge
 *   pointers     [{ name, node }], the node pointers of the running function
 *   changed      serials of nodes whose next was written since the previous state
 *   topChanged   { main, aux }: whether that top pointer was written since the previous state
 *   pending      true while some node is outside the stacks, so the operation is half done
 *   memory       { allocated, freed, live } nodes, not counting the ones that built the stack
 */
import { StackRun } from '../../phase 1/operations/StackRun.js';
import { LinkedStack, NodeHeap, copyNode, serialOf } from '../stackLinkedList.js';

export { plural, watchCondition } from '../../phase 1/operations/StackRun.js';

export class LinkedRun extends StackRun {
  constructor(values, base, view) {
    super(values, null, { rows: Math.max(values.length, 1), ...base }, view);
    this.built = values.length;
    this.loose = null;
    this.runs = null;
    this.merged = null;
    this.pointers = {};
    this.links = null; // node -> next, and stack -> top, as of the previous state
  }

  createStack() {
    this.heap ??= new NodeHeap();
    return new LinkedStack(this.heap);
  }

  step(fields) {
    const state = super.step(fields);
    const list = (part) => (part ? { at: part.at, items: part.nodes.map(copyNode) } : null);
    state.loose = this.loose ? copyNode(this.loose) : null;
    state.runs = this.runs ? this.runs.map(list) : null;
    state.merged = list(this.merged);
    state.pointers = Object.entries(this.pointers).filter(([, node]) => node).map(([name, node]) => ({ name, node: serialOf(node) }));
    state.pending = Boolean(this.loose || this.runs);
    state.memory = { allocated: this.heap.allocated - this.built, freed: this.heap.freed, live: this.heap.live.size };

    const links = new Map([...this.heap.live].map((node) => [node.serial, serialOf(node.next)]));
    const tops = { main: state.main.top, aux: state.aux?.top ?? null };
    const before = this.links;
    state.changed = before ? [...links].filter(([serial, next]) => next !== '?' && before.links.get(serial) !== next).map(([serial]) => serial) : [];
    state.topChanged = { main: Boolean(before) && before.tops.main !== tops.main, aux: Boolean(before) && before.tops.aux !== tops.aux };
    this.links = { links, tops };
    return state;
  }
}

/* A node pointer in words: the value of its node, or null. */
export const nodeText = (node) => (node === undefined ? '—' : node === null ? 'null' : `→ ${node.data ? node.data.value : '?'}`);
export const topText = (stack) => (stack ? nodeText(stack.top) : '—');
