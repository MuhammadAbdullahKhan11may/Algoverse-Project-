/* Random input with at least one collision. Every key fits, whatever the technique. */
import { randomBetween } from '../../linklist/shared/structures/validation.js';
import { hashOf } from '../structures/hashTables.js';
import { unplacedKey } from '../structures/techniques.js';
import { defaultValue } from './validation.js';

const pick = (list) => list[randomBetween(0, list.length - 1)];

export function randomInput(technique, operation) {
  const m = pick([7, 11, 13]);
  const home = randomBetween(0, m - 1);
  const used = new Set();
  const fresh = (index) => {
    for (;;) {
      const key = randomBetween(1, 99);
      if (!used.has(key) && (index === undefined || hashOf(key, m) === index)) { used.add(key); return key; }
    }
  };
  const keys = [fresh(home), fresh(home), ...Array.from({ length: randomBetween(3, m === 7 ? 4 : 6) }, () => fresh())];
  keys.sort(() => Math.random() - 0.5);
  // A larger capacity could take the collision away, so draw again if a key finds no slot.
  if (unplacedKey(technique, keys, m) !== null) return randomInput(technique, operation);
  // The key for the operation shares its index with others, and is usually in the table for a search or deletion.
  const present = Math.random() < 0.75;
  const key = operation === 'insertion' ? fresh(home) : present ? pick(keys.filter((k) => hashOf(k, m) === home)) : fresh();
  return {
    values: keys,
    params: {
      capacity: m,
      entryValues: keys.map(defaultValue),
      deleted: [],
      ...(operation === 'searching' && { target: key }),
      ...((operation === 'insertion' || operation === 'deletion') && { key }),
      ...(operation === 'insertion' && { newValue: defaultValue(key) }),
    },
  };
}
