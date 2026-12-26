/* Binary min-heap with one entry per key. Setting a key again changes its priority. Ties: the entry set first wins. */
export class MinHeap {
  #items = []; // { key, priority, order }
  #at = new Map(); // key -> index
  #order = 0;

  get size() { return this.#items.length; }
  has(key) { return this.#at.has(key); }

  set(key, priority) {
    const item = { key, priority, order: this.#order };
    this.#order += 1;
    const i = this.#at.get(key) ?? this.#items.length;
    this.#put(i, item);
    this.#down(this.#up(i));
  }

  pop() {
    const [top] = this.#items;
    const last = this.#items.pop();
    this.#at.delete(top.key);
    if (this.#items.length) { this.#put(0, last); this.#down(0); }
    return top;
  }

  /* In the order in which entries would leave, for display. */
  sorted() { return [...this.#items].sort((a, b) => (MinHeap.#before(a, b) ? -1 : 1)); }

  static #before(a, b) { return a.priority < b.priority || (a.priority === b.priority && a.order < b.order); }
  #put(i, item) { this.#items[i] = item; this.#at.set(item.key, i); }
  #swap(i, j) { const [a, b] = [this.#items[i], this.#items[j]]; this.#put(i, b); this.#put(j, a); }

  #up(start) {
    let i = start;
    while (i > 0 && MinHeap.#before(this.#items[i], this.#items[(i - 1) >> 1])) { this.#swap(i, (i - 1) >> 1); i = (i - 1) >> 1; }
    return i;
  }

  #down(start) {
    for (let i = start; ;) {
      let least = i;
      for (const child of [2 * i + 1, 2 * i + 2]) if (child < this.size && MinHeap.#before(this.#items[child], this.#items[least])) least = child;
      if (least === i) return;
      this.#swap(i, least);
      i = least;
    }
  }
}
