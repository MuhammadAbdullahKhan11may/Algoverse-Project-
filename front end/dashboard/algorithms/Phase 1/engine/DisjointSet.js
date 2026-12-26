/* Disjoint Set Union with path compression and union by size. */
export class DisjointSet {
  #parent;
  #size;

  constructor(ids) {
    this.#parent = new Map(ids.map((id) => [id, id]));
    this.#size = new Map(ids.map((id) => [id, 1]));
  }

  find(id) {
    let root = id;
    while (this.#parent.get(root) !== root) root = this.#parent.get(root);
    for (let at = id; at !== root;) { const next = this.#parent.get(at); this.#parent.set(at, root); at = next; }
    return root;
  }

  /* Returns false when both are already in one set. */
  union(a, b) {
    let [big, small] = [this.find(a), this.find(b)];
    if (big === small) return false;
    if (this.#size.get(big) < this.#size.get(small)) [big, small] = [small, big];
    this.#parent.set(small, big);
    this.#size.set(big, this.#size.get(big) + this.#size.get(small));
    return true;
  }

  /* The ids from here to the root, without compressing the path. For display. */
  pathOf(id) {
    const path = [id];
    while (this.#parent.get(path.at(-1)) !== path.at(-1)) path.push(this.#parent.get(path.at(-1)));
    return path;
  }

  /* Number of members; only meaningful for a root. */
  sizeOf(root) { return this.#size.get(root); }

  /* [{ root, members }], in the order of the ids. */
  sets() {
    const sets = new Map();
    for (const id of this.#parent.keys()) {
      const root = this.find(id);
      if (!sets.has(root)) sets.set(root, []);
      sets.get(root).push(id);
    }
    return [...sets].map(([root, members]) => ({ root, members }));
  }
}
