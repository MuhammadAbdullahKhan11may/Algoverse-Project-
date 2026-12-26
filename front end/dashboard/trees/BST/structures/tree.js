/*
 * The real tree behind the module: nodes { id, key, left, right } linked from `root`. The
 * operations change these objects, and every diagram is a snapshot of them.
 *
 * Keys are unique: insert() rejects a key that is already in the tree.
 */
export class BinarySearchTree {
  constructor() {
    this.root = null;
    this.count = 0;
    this.created = 0;
  }

  node(key) { return { id: `n${this.created++}`, key, left: null, right: null }; }

  /* Builds the start of an operation. The operations themselves run step by step in ../operations/. */
  insert(key) {
    let parent = null;
    let cur = this.root;
    while (cur) {
      if (key === cur.key) return false;
      parent = cur;
      cur = key < cur.key ? cur.left : cur.right;
    }
    const node = this.node(key);
    if (!parent) this.root = node;
    else if (key < parent.key) parent.left = node;
    else parent.right = node;
    this.count += 1;
    return true;
  }

  static from(keys) {
    const tree = new this(); // also for the AVL tree
    keys.forEach((key) => tree.insert(key));
    return tree;
  }

  /* Nodes with their depth, in sorted order. */
  inorder(node = this.root, depth = 0, out = []) {
    if (!node) return out;
    this.inorder(node.left, depth + 1, out);
    out.push({ node, depth });
    this.inorder(node.right, depth + 1, out);
    return out;
  }

  preorder(node = this.root, out = []) {
    if (!node) return out;
    out.push(node);
    this.preorder(node.left, out);
    return this.preorder(node.right, out);
  }

  /* Number of levels: 0 for the empty tree, 1 for a single node. */
  height(node = this.root) { return node ? 1 + Math.max(this.height(node.left), this.height(node.right)) : 0; }
}

export const childCount = (node) => (node.left ? 1 : 0) + (node.right ? 1 : 0);

/* Every null child of the tree with the open interval of keys that may go there (null = no limit). */
export function freePlaces(root) {
  const places = [];
  const walk = (node, low, high) => {
    if (node.left) walk(node.left, low, node.key); else places.push({ parent: node.key, side: 'left', low, high: node.key });
    if (node.right) walk(node.right, node.key, high); else places.push({ parent: node.key, side: 'right', low: node.key, high });
  };
  if (root) walk(root, null, null);
  return places;
}
