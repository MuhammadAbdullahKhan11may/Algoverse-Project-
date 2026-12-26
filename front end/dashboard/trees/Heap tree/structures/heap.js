/*
 * The binary heap: a complete binary tree stored in an array of fixed capacity. There are no
 * pointers. The relatives of an element follow from its index, and only the first `size` cells
 * belong to the heap. Elements are { id, key }, so equal values can be told apart in the diagram.
 *
 * siftUp, siftDown and build report what they do through an optional `on` object. The operations
 * record their steps there, so the steps can never differ from the algorithm.
 */
export const CAPACITY = 15;

export const parentOf = (i) => Math.floor((i - 1) / 2);
export const leftOf = (i) => 2 * i + 1;
export const rightOf = (i) => 2 * i + 2;
export const levelOf = (i) => Math.floor(Math.log2(i + 1));
export const levelsOf = (size) => (size ? levelOf(size - 1) + 1 : 0);

/* The only rule that differs: `beats` says which of two values belongs above the other one. */
export const KINDS = {
  max: {
    id: 'max', label: 'Max Heap', name: 'max heap', type: 'MaxHeap', beats: (a, b) => a > b, op: '>', opposite: '<=',
    more: 'larger', most: 'largest', less: 'smaller', extreme: 'maximum', rule: 'every parent is at least as large as its children',
  },
  min: {
    id: 'min', label: 'Min Heap', name: 'min heap', type: 'MinHeap', beats: (a, b) => a < b, op: '<', opposite: '>=',
    more: 'smaller', most: 'smallest', less: 'larger', extreme: 'minimum', rule: 'no parent is larger than its children',
  },
};

export class BinaryHeap {
  constructor(kind, keys = []) {
    this.kind = KINDS[kind];
    this.data = new Array(CAPACITY).fill(null);
    this.size = 0;
    this.made = 0;
    keys.forEach((key) => this.append(key));
  }

  /* Writes a new element into the next free cell. It is not sifted yet. */
  append(key) {
    if (this.size === CAPACITY) throw new RangeError('The heap is full.');
    this.made += 1;
    this.data[this.size] = { id: `e${this.made}`, key };
    this.size += 1;
    return this.size - 1;
  }

  key(i) { return this.data[i].key; }

  keys() { return this.data.slice(0, this.size).map((e) => e.key); }

  /* Must the element at index a be above the one at index b? Never for equal values. */
  beats(a, b) { return this.kind.beats(this.key(a), this.key(b)); }

  swap(a, b) { [this.data[a], this.data[b]] = [this.data[b], this.data[a]]; }

  siftUp(start, on = {}) {
    let i = start;
    while (i > 0) {
      const p = parentOf(i);
      const rises = this.beats(i, p);
      on.compare?.(i, p, rises);
      if (!rises) return i;
      this.swap(i, p);
      on.swap?.(i, p);
      i = p;
    }
    on.root?.(i);
    return i;
  }

  siftDown(start, on = {}) {
    let i = start;
    while (leftOf(i) < this.size) {
      const l = leftOf(i);
      const r = rightOf(i) < this.size ? rightOf(i) : null;
      const child = r !== null && this.beats(r, l) ? r : l;
      on.pick?.(i, l, r, child);
      const sinks = this.beats(child, i);
      on.compare?.(i, child, sinks);
      if (!sinks) return i;
      this.swap(i, child);
      on.swap?.(i, child);
      i = child;
    }
    on.leaf?.(i);
    return i;
  }

  /* Bottom-up: from the last element with a child back to the root. */
  build(on = {}) {
    for (let i = Math.floor(this.size / 2) - 1; i >= 0; i -= 1) {
      on.next?.(i);
      this.siftDown(i, on);
    }
    return this;
  }

  /* Indices of the elements that are above their parent in rank, so the heap property is broken there. */
  broken() {
    const list = [];
    for (let i = 1; i < this.size; i += 1) if (this.beats(i, parentOf(i))) list.push(i);
    return list;
  }
}
