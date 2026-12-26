/*
 * The linked-list-based stack itself: nodes on a small simulated heap, and one pointer, top.
 * The execution states run on this class, and linkedProgram.js prints the same class as
 * C++ and Python. There is no array, no tail pointer and no capacity.
 *
 *   empty: top = null     push: new node before the head     pop: remove and free the head
 *
 * A node's next is undefined until it is written, like an uninitialised C++ pointer. Reading
 * a freed node throws, so an algorithm with a dangling pointer fails instead of looking fine.
 */
class Node {
  constructor(serial) {
    this.serial = serial;
    this.data = undefined;
    this.next = undefined;
  }
}

const FREED = {
  get() { throw new Error('Use after free'); },
  set() { throw new Error('Use after free'); },
};

export class NodeHeap {
  constructor() {
    this.live = new Set();
    this.allocated = 0;
    this.freed = 0;
  }

  allocate() {
    this.allocated += 1;
    const node = new Node(this.allocated);
    this.live.add(node);
    return node;
  }

  free(node) {
    if (!this.live.delete(node)) throw new Error('Double free');
    this.freed += 1;
    Object.defineProperties(node, { data: FREED, next: FREED });
  }
}

export class LinkedStack {
  constructor(heap = new NodeHeap()) {
    this.heap = heap;
    this.top = null;
  }

  isEmpty() { return this.top === null; }

  peek() {
    if (this.isEmpty()) throw new Error('Stack Underflow');
    return this.top.data;
  }

  push(data) {
    const node = this.heap.allocate();
    node.data = data;
    node.next = this.top;
    this.top = node;
  }

  pop() {
    if (this.isEmpty()) throw new Error('Stack Underflow');
    const old = this.top;
    const { data } = old;
    this.top = old.next;
    this.heap.free(old);
    return data;
  }

  /* Follows every link, so O(n): the stack stores no counter. */
  size() {
    let n = 0;
    for (let node = this.top; node !== null; node = node.next) n += 1;
    return n;
  }

  clear() { while (!this.isEmpty()) this.pop(); }

  /* What the stack holds now, bottom first (the same order as the array-based stack). */
  snapshot() { return { top: serialOf(this.top), items: chain(this.top).map(copyNode).reverse() }; }
}

/* The nodes reached from `node` by following next, in that order. Throws on a cycle. */
export function chain(node) {
  const nodes = [];
  const seen = new Set();
  for (let at = node; at; at = at.next) {
    if (seen.has(at)) throw new Error('Cycle in the linked list');
    seen.add(at);
    nodes.push(at);
  }
  return nodes;
}

/* Serial number of a node; null stays null, and a pointer that was never written is '?'. */
export const serialOf = (node) => (node === undefined ? '?' : node === null ? null : node.serial);

/* An immutable copy of one node for an execution state. */
export const copyNode = (node) => ({
  id: node.data?.id ?? 'new', value: node.data?.value ?? '?', node: node.serial, next: serialOf(node.next),
});
