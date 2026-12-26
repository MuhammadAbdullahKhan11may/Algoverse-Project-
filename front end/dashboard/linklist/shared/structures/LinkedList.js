/*
 * The linked-list model every operation runs on.
 *
 * A list is real nodes joined by references: each node has `data` and `next`, and a
 * doubly linked list also uses `prev` and keeps `tail` and `length`. A circular list is a
 * ring: the last node's next is head, and a node on its own points to itself (a ring of
 * one), so no next field is ever null. The list keeps every live node
 * in a registry so a visualization snapshot can show nodes that are temporarily
 * unreachable from head (a node being inserted, unlinked or moved between two
 * lists while sorting).
 *
 * Every write to a link goes through setNext / setPrev (or a counted variable
 * assignment) so the number of pointer updates is counted the same way in every operation. Node ids are stable for
 * the whole run, so the visualization can follow a node as it is relinked.
 */
export class ListNode {
  constructor(id, data) {
    this.id = id;
    this.data = data;
    this.next = null;
    this.prev = null;
  }
}

export class LinkedList {
  /*
   * Builds head -> ... -> null from the values (building is not counted as an update).
   * With { prev: true } (doubly linked) every node also points back to its predecessor,
   * and the list records its tail and length. With { circular: true } the last node points
   * back to head instead of null; with both, head also points back to the last node.
   */
  constructor(values = [], { prev = false, circular = false } = {}) {
    this.registry = new Map();
    this.created = 0;
    this.doubly = prev;
    this.circular = circular;
    this.head = null;
    let tail = null;
    values.forEach((value) => {
      const node = this.create(value);
      if (tail === null) this.head = node;
      else {
        tail.next = node;
        if (prev) node.prev = tail;
      }
      tail = node;
    });
    if (circular && tail) {
      tail.next = this.head;
      if (prev) this.head.prev = tail;
    }
    this.tail = tail;
    this.length = values.length;
    this.updates = 0;
  }

  create(data) {
    const node = new ListNode(`n${this.created}`, data);
    if (this.circular) { // on its own, a circular node is a ring of one
      node.next = node;
      if (this.doubly) node.prev = node;
    }
    this.created += 1;
    this.registry.set(node.id, node);
    return node;
  }

  /* `node.next = target` */
  setNext(node, target) {
    node.next = target;
    this.updates += 1;
  }

  /* `node.prev = target` (doubly linked lists) */
  setPrev(node, target) {
    node.prev = target;
    this.updates += 1;
  }

  /* A pointer variable that names a list (head, sortedHead, ...) is assigned. */
  countVariableUpdate() {
    this.updates += 1;
  }

  /* delete node (C++) / drop the last reference (Python). */
  free(node) {
    this.registry.delete(node.id);
  }

  /* Nodes reachable from `start` by following next, stopping at null or at a repeat. */
  chain(start = this.head) {
    const out = [];
    const seen = new Set();
    for (let node = start; node && !seen.has(node.id); node = node.next) {
      seen.add(node.id);
      out.push(node);
    }
    return out;
  }

  values(start = this.head) {
    return this.chain(start).map((node) => node.data);
  }

  /* Plain copy of every live node and its links, in creation order. */
  snapshot() {
    return [...this.registry.values()].map((node) => (this.doubly
      ? { id: node.id, data: node.data, next: node.next?.id ?? null, prev: node.prev?.id ?? null }
      : { id: node.id, data: node.data, next: node.next?.id ?? null }));
  }

  /* Nodes reachable from `start` by following prev (a backward walk from the tail). */
  backChain(start = this.tail) {
    const out = [];
    const seen = new Set();
    for (let node = start; node && !seen.has(node.id); node = node.prev) {
      seen.add(node.id);
      out.push(node);
    }
    return out;
  }
}

/* Short descriptions used by explanations and the variable panels. */
export const describe = (node) => (node ? `${node.data}` : 'null');
export const pointerText = (node) => (node ? `→ ${node.data}` : 'null');
