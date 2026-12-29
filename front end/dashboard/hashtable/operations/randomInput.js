/* Random input with at least one collision. Every key fits, whatever the technique and the hash function. */
import { randomBetween } from '../../linklist/shared/structures/validation.js';
import { hashFunction } from '../structures/hashFunction.js';
import { unplacedKey } from '../structures/techniques.js';
import { defaultValue } from './validation.js';

const pick = (list) => list[randomBetween(0, list.length - 1)];
const KEYS = Array.from({ length: 99 }, (_, i) => i + 1);
const TRIES = 40;
const shuffled = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomBetween(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/*
 * One draw. The shared index is chosen among those that enough keys really have, so nothing is
 * searched for that may not exist: 99 keys and at most 13 indexes give one with 8 keys or more.
 */
function draw(hash, m, size) {
  const groups = Array.from({ length: m }, () => []);
  shuffled(KEYS).forEach((key) => groups[hash.index(key, m)].push(key));
  const [first, second, ...spare] = pick(groups.filter((group) => group.length >= 8));
  const others = shuffled(KEYS.filter((key) => key !== first && key !== second));
  const keys = shuffled([first, second, ...others.slice(0, size - 2)]);
  return { m, keys, sharing: [first, second], another: spare.find((key) => !keys.includes(key)), absent: others[size - 2] };
}

export function randomInput(technique, operation, hash = hashFunction()) {
  let drawn;
  for (let i = 0; i < TRIES && !drawn; i += 1) {
    const m = pick([7, 11, 13]);
    const next = draw(hash, m, randomBetween(5, m === 7 ? 6 : 8));
    if (unplacedKey(technique, next.keys, m, hash) === null) drawn = next;
  }
  // With m = 13 every probe sequence reaches at least 7 slots, so 5 keys always fit.
  drawn ??= draw(hash, 13, 5);
  const { m, keys, sharing, another, absent } = drawn;
  // The key for the operation shares its index with others, and is usually in the table for a search or deletion.
  const key = operation === 'insertion' ? another ?? absent : Math.random() < 0.75 ? pick(sharing) : absent;
  return {
    values: keys,
    params: {
      capacity: m,
      hash: hash.text,
      entryValues: keys.map(defaultValue),
      deleted: [],
      ...(operation === 'searching' && { target: key }),
      ...((operation === 'insertion' || operation === 'deletion') && { key }),
      ...(operation === 'insertion' && { newValue: defaultValue(key) }),
    },
  };
}
