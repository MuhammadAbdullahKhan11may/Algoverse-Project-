/*
 * The two real tables behind the module. The operations run on these objects, and every
 * diagram is a snapshot of them.
 *
 *   ChainedTable   buckets[index] is the head of a linked list of nodes { id, key, value, next }
 *   OpenTable      slots[index] is { state, id, key, value }; one entry per slot
 *
 * Keys are unique. insert() with an existing key replaces its value.
 */
import { hashFunction } from './hashFunction.js';

export const EMPTY = 'empty';
export const OCCUPIED = 'occupied';
export const DELETED = 'deleted'; // a tombstone

/* `hash` is a function read by hashFunction.js; without it the built-in one is used. */
class Table {
  constructor(capacity, hash = hashFunction()) {
    this.hashFn = hash;
    this.capacity = capacity;
    this.count = 0;
    this.created = 0;
  }

  hash(key) { return this.hashFn.index(key, this.capacity); }

  entry(key, value) { return { id: `e${this.created++}`, key, value }; }
}

export class ChainedTable extends Table {
  constructor(capacity, hash) {
    super(capacity, hash);
    this.buckets = Array(capacity).fill(null);
  }

  insert(key, value) {
    const index = this.hash(key);
    let last = null;
    for (let cur = this.buckets[index]; cur; cur = cur.next) {
      if (cur.key === key) { cur.value = value; return true; }
      last = cur;
    }
    const node = { ...this.entry(key, value), next: null };
    if (last) last.next = node; else this.buckets[index] = node;
    this.count += 1;
    return true;
  }

  erase(key) {
    const index = this.hash(key);
    let prev = null;
    let cur = this.buckets[index];
    while (cur && cur.key !== key) { prev = cur; cur = cur.next; }
    if (!cur) return false;
    if (prev) prev.next = cur.next; else this.buckets[index] = cur.next;
    this.count -= 1;
    return true;
  }

  chain(index) {
    const nodes = [];
    for (let cur = this.buckets[index]; cur; cur = cur.next) nodes.push(cur);
    return nodes;
  }

  entries() { return this.buckets.flatMap((_, index) => this.chain(index)); }

  snapshot() {
    return { open: false, count: this.count, rows: this.buckets.map((_, index) => this.chain(index).map(({ id, key, value }) => ({ id, key, value }))) };
  }

  /* One line per bucket, as the programs print it. */
  lines() {
    return this.buckets.map((_, index) => `[${index}] ${this.chain(index).map((n) => `${n.key}:${n.value}`).join(' -> ') || '-'}`);
  }
}

export class OpenTable extends Table {
  /* offset(i): distance of probe i from the home index; probes: how many are tried. */
  constructor(capacity, { offset, probes }, hash) {
    super(capacity, hash);
    this.offset = offset;
    this.probes = probes(capacity);
    this.slots = Array.from({ length: capacity }, () => ({ state: EMPTY }));
  }

  probe(home, i) { return (home + this.offset(i)) % this.capacity; }

  insert(key, value) {
    const home = this.hash(key);
    let target = -1;
    for (let i = 0; i < this.probes; i += 1) {
      const index = this.probe(home, i);
      const slot = this.slots[index];
      if (slot.state === OCCUPIED) {
        if (slot.key === key) { slot.value = value; return true; }
      } else {
        if (target < 0) target = index;
        if (slot.state === EMPTY) break;
      }
    }
    if (target < 0) return false;
    this.store(target, key, value);
    return true;
  }

  store(index, key, value) {
    this.slots[index] = { state: OCCUPIED, ...this.entry(key, value) };
    this.count += 1;
    return this.slots[index];
  }

  find(key) {
    const home = this.hash(key);
    for (let i = 0; i < this.probes; i += 1) {
      const index = this.probe(home, i);
      const slot = this.slots[index];
      if (slot.state === EMPTY) return -1;
      if (slot.state === OCCUPIED && slot.key === key) return index;
    }
    return -1;
  }

  bury(index) {
    this.slots[index] = { state: DELETED };
    this.count -= 1;
  }

  erase(key) {
    const index = this.find(key);
    if (index < 0) return false;
    this.bury(index);
    return true;
  }

  entries() { return this.slots.filter((s) => s.state === OCCUPIED); }

  tombstones() { return this.slots.filter((s) => s.state === DELETED).length; }

  snapshot() { return { open: true, count: this.count, tombstones: this.tombstones(), rows: this.slots.map((s) => ({ ...s })) }; }

  lines() {
    return this.slots.map((s, index) => `[${index}] ${s.state === OCCUPIED ? `${s.key}:${s.value}` : s.state === DELETED ? 'deleted' : '-'}`);
  }
}
