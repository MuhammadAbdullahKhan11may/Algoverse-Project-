/*
 * What sets the three techniques apart: the table they use, their probe sequence, and the
 * capacities they can work with. The capacity is fixed: a table never grows by itself.
 *
 *   linear      index(i) = (h(key) + i) % m        i = 0 … m - 1        reaches every slot
 *   quadratic   index(i) = (h(key) + i * i) % m    i = 0 … floor(m / 2)
 *
 * Quadratic probing (c1 = 0, c2 = 1) needs a prime m. Then these floor(m / 2) + 1 probes are all
 * different, and later ones only repeat them. So an insertion always succeeds while at most half
 * of the slots are used, and can fail above that although slots are still free.
 */
import { ChainedTable, OpenTable } from './hashTables.js';

export const MIN_CAPACITY = 2;
export const MAX_CAPACITY = 23;
export const MAX_ENTRIES = 12; // always fits: with m = 23 a probe sequence reaches 12 slots

export const isPrime = (n) => {
  for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false;
  return n > 1;
};

const open = (technique) => ({ ...technique, open: true, create: (capacity, hash) => new OpenTable(capacity, technique, hash) });

export const TECHNIQUES = {
  chaining: { id: 'chaining', label: 'Separate Chaining', open: false, create: (capacity, hash) => new ChainedTable(capacity, hash) },
  linear: open({
    id: 'linear', label: 'Linear Probing',
    offset: (i) => i,
    probes: (m) => m,
    formula: 'index(i) = (h(key) + i) % m',
    probeText: (home, i, m) => `(${home} + ${i}) % ${m}`,
    code: { probe: '(home + i) % CAPACITY', cppProbes: 'CAPACITY', pythonProbes: 'CAPACITY' },
  }),
  quadratic: open({
    id: 'quadratic', label: 'Quadratic Probing', prime: true,
    offset: (i) => i * i,
    probes: (m) => Math.floor(m / 2) + 1,
    formula: 'index(i) = (h(key) + i²) % m',
    probeText: (home, i, m) => `(${home} + ${i}²) % ${m}`,
    code: { probe: '(home + i * i) % CAPACITY', cppProbes: 'CAPACITY / 2 + 1', pythonProbes: 'CAPACITY // 2 + 1' },
  }),
};

/* The first key that finds no slot, or null if all keys can be stored. */
export function unplacedKey(technique, keys, capacity, hash) {
  const table = technique.create(capacity, hash);
  const key = keys.find((k) => !table.insert(k, 0));
  return key === undefined ? null : key;
}

export const allows = (technique, capacity) => capacity >= MIN_CAPACITY && capacity <= MAX_CAPACITY && (!technique.prime || isPrime(capacity));

/* The smallest suitable capacity from `from` up that stores all keys; there is always one for MAX_ENTRIES keys, whatever the hash function. */
export function fittingCapacity(technique, keys, from = MIN_CAPACITY, hash = undefined) {
  for (let m = from; m <= MAX_CAPACITY; m += 1) if (allows(technique, m) && unplacedKey(technique, keys, m, hash) === null) return m;
  return null;
}
