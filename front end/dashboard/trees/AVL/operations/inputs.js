/* Sample trees, random input, and input that fits a technique, as in the BST module. */
import { randomBetween } from '../../../linklist/shared/structures/validation.js';
import { MAX_NODES } from '../../BST/operations/inputs.js';
import { childCount } from '../../BST/structures/tree.js';
import { AvlTree } from '../structures/tree.js';
import { deleteStates } from './deletion.js';

export { MAX_NODES };

export const TREES = {
  balanced: [50, 30, 70, 20, 40, 60, 80],
  ascending: [10, 20, 30, 40, 50, 60, 70],
  descending: [70, 60, 50, 40, 30, 20, 10],
  mixed: [45, 20, 70, 10, 30, 90, 25, 35, 80],
  small: [20, 10, 30],
  // As few nodes as five levels can have: a short branch makes several ancestors unbalanced.
  sparse: [50, 30, 80, 20, 40, 70, 90, 10, 60, 75, 95, 65],
};

const CHILDREN = { leaf: 0, one: 1, two: 2 };
const rotates = (values, key) => deleteStates('auto', values, { key }, 'successor').at(-1).stats.rotations > 0;

/* The keys a deletion technique can be shown with. */
function keysFor(variant, values) {
  const nodes = AvlTree.from(values).preorder();
  return nodes.filter((n) => variant === 'root' || (variant === 'auto' ? rotates(values, n.key) : childCount(n) === CHILDREN[variant])).map((n) => n.key);
}

/* See fitInput in the BST module: null = keep the input, undefined = this tree has no fitting node. */
export function fitInput(operation, variant, { values, params }) {
  if (operation !== 'deletion') return null;
  const keys = keysFor(variant, values);
  if (!keys.length) return undefined;
  return variant === 'root' || keys.includes(params.key) ? null : { values, params: { ...params, key: keys[0] } };
}

/* 6 to 10 different keys from 1 to 99 in random order, with parameters that fit the technique. */
export function randomInput(operation, variant) {
  const keys = new Set();
  const size = randomBetween(6, 10);
  while (keys.size < size) keys.add(randomBetween(1, 99));
  const values = [...keys];
  const any = (list) => list[randomBetween(0, list.length - 1)];
  const absent = () => { for (;;) { const key = randomBetween(1, 99); if (!keys.has(key)) return key; } };
  if (operation === 'searching') return { values, params: { target: Math.random() < 0.75 ? any(values) : absent() } };
  if (operation === 'insertion') return { values, params: { key: absent() } };
  if (operation === 'deletion') {
    const fitting = keysFor(variant, values);
    return fitting.length ? { values, params: { key: any(fitting) } } : randomInput(operation, variant);
  }
  return { values, params: {} };
}
