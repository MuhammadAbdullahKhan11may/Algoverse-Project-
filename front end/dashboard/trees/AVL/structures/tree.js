/*
 * The AVL tree: the binary search tree of Phase 1 whose nodes also store
 *   height    levels of the subtree: 1 for a leaf, 0 for an empty subtree (as in the BST module)
 *   balance   balance factor, height(left) - height(right); -1, 0 or +1 when nothing is unbalanced
 */
import { BinarySearchTree } from '../../BST/structures/tree.js';

export const heightOf = (node) => (node ? node.height : 0);
export const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

/* Sets the stored values of a node from its children. */
export function update(node) {
  const [left, right] = [heightOf(node.left), heightOf(node.right)];
  node.height = 1 + Math.max(left, right);
  node.balance = left - right;
}

/* The imbalance of a node: { name, tall, double }, or null. `tall` is the side that is too tall. */
export function imbalance(node) {
  if (Math.abs(node.balance) < 2) return null;
  const tall = node.balance > 0 ? 'left' : 'right';
  const lean = node[tall].balance;
  const double = tall === 'left' ? lean < 0 : lean > 0;
  return { name: { left: ['LL', 'LR'], right: ['RR', 'RL'] }[tall][double ? 1 : 0], tall, double };
}

function rotate(node, direction) {
  const [side, inner] = direction === 'right' ? ['left', 'right'] : ['right', 'left'];
  const up = node[side];
  node[side] = up[inner];
  up[inner] = node;
  update(node);
  update(up);
  return up;
}

export class AvlTree extends BinarySearchTree {
  node(key) { return { ...super.node(key), height: 1, balance: 0 }; }

  /* Builds the start of an operation, without steps. The operations run in ../execution/AvlRun.js. */
  insert(key) {
    const path = [];
    let cur = this.root;
    while (cur) {
      if (key === cur.key) return false;
      path.push(cur);
      cur = key < cur.key ? cur.left : cur.right;
    }
    const link = (parent, old, node) => {
      if (!parent) this.root = node;
      else if (old ? parent.left === old : node.key < parent.key) parent.left = node;
      else parent.right = node;
    };
    link(path.at(-1), null, this.node(key));
    this.count += 1;
    while (path.length) {
      const node = path.pop();
      update(node);
      const found = imbalance(node);
      if (found) {
        const { tall, double } = found;
        if (double) node[tall] = rotate(node[tall], tall);
        link(path.at(-1), node, rotate(node, tall === 'left' ? 'right' : 'left'));
      }
    }
    return true;
  }
}
