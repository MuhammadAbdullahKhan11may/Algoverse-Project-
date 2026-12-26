/*
 * Sample trees, random input, and input that fits a technique. Samples are fixed, so a chosen
 * sample always gives the same tree.
 */
import { MAX_VALUE, MIN_VALUE, randomBetween } from '../../../linklist/shared/structures/validation.js';
import { BinarySearchTree, childCount, freePlaces } from '../structures/tree.js';

export const MAX_NODES = 15;

export const TREES = {
  balanced: [50, 30, 70, 20, 40, 60, 80],
  left: [60, 50, 40, 30, 20],
  right: [20, 30, 40, 50, 60],
  mixed: [45, 20, 70, 10, 30, 90, 25, 35, 80],
  small: [20, 10, 30],
};

const clamp = (key) => Math.max(MIN_VALUE, Math.min(MAX_VALUE, key));

/* A key strictly between the limits of a free place, or null if there is none. */
function keyFor({ low, high }) {
  const key = low === null ? clamp(high - 10) : high === null ? clamp(low + 10) : Math.floor((low + high) / 2);
  return (low === null || key > low) && (high === null || key < high) ? key : null;
}

const nodesOf = (keys) => BinarySearchTree.from(keys).preorder();
const CHILDREN = { leaf: 0, one: 1, two: 2 };

/*
 * The input when a technique is chosen: the tree stays, and a key or parent that does not fit the
 * technique is replaced by one that does. Returns null if nothing has to change, and undefined if
 * this tree has no fitting node, so the example of the technique is needed.
 */
export function fitInput(operation, variant, { values, params }) {
  if (operation === 'insertion') {
    if (variant === 'empty') return values.length ? { values: [], params } : null;
    if (!values.length) return undefined;
    if (variant === 'root') return null;
    const places = freePlaces(BinarySearchTree.from(values).root).filter((p) => p.side === variant && keyFor(p) !== null);
    const fits = places.some((p) => p.parent === params.parent && (p.low === null || params.key > p.low) && (p.high === null || params.key < p.high));
    if (fits) return null;
    if (!places.length) return undefined;
    const place = places.find((p) => p.parent === params.parent) ?? places[0];
    return { values, params: { ...params, parent: place.parent, key: keyFor(place) } };
  }
  if (operation === 'deletion') {
    if (!values.length) return undefined;
    if (variant === 'root') return null;
    const fitting = nodesOf(values).filter((n) => childCount(n) === CHILDREN[variant]);
    if (!fitting.length) return undefined;
    return fitting.some((n) => n.key === params.key) ? null : { values, params: { ...params, key: fitting[0].key } };
  }
  return null;
}

/* 6 to 10 different keys from 1 to 99 in random order, with parameters that fit the technique. */
export function randomInput(operation, variant) {
  const keys = new Set();
  const size = randomBetween(6, 10);
  while (keys.size < size) keys.add(randomBetween(1, 99));
  const values = [...keys];
  const any = () => values[randomBetween(0, size - 1)];
  const absent = () => { for (;;) { const key = randomBetween(1, 99); if (!keys.has(key)) return key; } };
  if (operation === 'searching') return { values, params: { target: Math.random() < 0.75 ? any() : absent() } };
  if (operation === 'insertion') {
    const input = { values, params: { key: absent(), parent: any() } };
    const fitted = fitInput(operation, variant, input);
    return fitted === undefined ? randomInput(operation, variant) : fitted ?? input;
  }
  if (operation === 'deletion') {
    const pool = nodesOf(values).filter((n) => variant === 'root' || childCount(n) === CHILDREN[variant]);
    return pool.length ? { values, params: { key: pool[randomBetween(0, pool.length - 1)].key } } : randomInput(operation, variant);
  }
  return { values, params: {} };
}
