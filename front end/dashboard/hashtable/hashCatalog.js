/*
 * What the workspace needs to know about each operation, per technique: variants, inputs,
 * examples, samples, state and code generators, and complexity. Every sample works with every
 * technique, so the same data can be compared. A technique may point out what a sample shows.
 */
import { row } from '../linklist/shared/operations/catalog.js';
import { TECHNIQUES } from './structures/techniques.js';
import { defaultValue } from './operations/validation.js';
import { traversalCode, traversalStates } from './operations/traversal.js';
import { searchCode, searchStates } from './operations/searching.js';
import { sortCode, sortStates } from './operations/sorting.js';
import { insertCode, insertStates } from './operations/insertion.js';
import { deleteCode, deleteStates } from './operations/deletion.js';

const input = (values, capacity, rest = {}) => ({ values, capacity, entryValues: values.map(defaultValue), deleted: [], ...rest });

/* After Clear the parameters still belong to the old keys. */
export const setupOf = (keys, { entryValues, capacity, deleted }) => ({
  keys, capacity, values: keys.map((k, i) => entryValues[i] ?? defaultValue(k)), deleted: deleted.filter((k) => keys.includes(k)),
});

// With m = 7: 10, 17 and 24 share index 3; 5 and 12 share index 5.
const COLLIDING = [10, 17, 24, 5, 12];
const THREE = [10, 17, 5];
const FULL = [5, 6, 12, 8, 14];

const SAMPLES = {
  traversal: [
    ['Several collisions', input(COLLIDING, 7)],
    ['Negative keys', input([-3, 4, -10, 0, 9], 7)],
    ['With a deleted key', input(COLLIDING, 7, { deleted: [17] })],
    ['Empty table', input([], 7)],
  ],
  searching: [
    ['Found after collisions', input(COLLIDING, 7, { target: 24 })],
    ['Not in the table', input(COLLIDING, 7, { target: 31 })],
    ['Empty bucket or slot', input(COLLIDING, 7, { target: 1 })],
    ['Behind a deleted key', input(COLLIDING, 7, { target: 24, deleted: [17] })],
  ],
  sorting: [
    ['Mixed keys', input(COLLIDING, 7)],
    ['Already in order', input([0, 1, 2, 3, 11], 7)],
    ['Negative keys', input([-3, 4, -10, 0, 9], 7)],
    ['With a deleted key', input(COLLIDING, 7, { deleted: [17] })],
  ],
  insertion: [
    ['Two collisions', input(THREE, 7, { key: 24, newValue: 240 })],
    ['No collision', input(THREE, 7, { key: 8, newValue: 80 })],
    ['Existing key', input(COLLIDING, 7, { key: 17, newValue: 999 })],
    ['After a deleted key', input(THREE, 7, { key: 24, newValue: 240, deleted: [17] })],
    ['Index 3 is crowded', input(COLLIDING, 7, { key: 31, newValue: 310 })],
    ['Load factor 1', input(FULL, 5, { key: 10, newValue: 100 })],
  ],
  deletion: [
    ['First of a chain', input(COLLIDING, 7, { key: 10 })],
    ['In the middle', input(COLLIDING, 7, { key: 17 })],
    ['Last of a chain', input(COLLIDING, 7, { key: 24 })],
    ['Not in the table', input(COLLIDING, 7, { key: 31 })],
    ['Empty bucket or slot', input(COLLIDING, 7, { key: 1 })],
  ],
};

const example = (operation, index = 0) => SAMPLES[operation][index][1];
const COMMON = ['entryValues', 'capacity', 'deleted'];
const SPACE = 'Space counts only the extra memory of the operation, not the table itself.';
const AVERAGE = 'The average holds for a hash function that spreads the keys evenly and a load factor that stays small.';

const TEXTS = {
  chaining: {
    lookup: ['Hash, then follow the chain', 'Hash the key to get its bucket. Compare the keys of its linked list until the key is found or the list ends. No other bucket is touched.'],
    put: ['at the end of the chain', 'Hash the key to get its bucket and search the chain. A new key is linked at the end as a new node. An existing key gets the new value.'],
    remove: ['unlink the node', 'Find the node in the chain of its bucket, let the pointer in front of it skip it, and free it.'],
    why: {
      lookup: (what) => [
        `Best case O(1): ${what === 'search' ? 'the key is the head of its chain, or the bucket is empty' : 'the chain is empty or the key is at its head'}. On average a chain has n / m nodes, the load factor, so a constant number is compared: O(1). ${AVERAGE}`,
        'Worst case O(n): all keys have the same index and form one chain of n nodes. The hash table is then a linked list.',
      ],
    },
  },
  linear: {
    lookup: ['h, h + 1, h + 2, …', 'Hash the key to get its home slot, then check slot after slot with (h + i) % m. An empty slot ends the search. A tombstone does not.'],
    put: ['the next free slot', 'Hash the key, then try (h + i) % m for i = 0, 1, 2, … until a slot is empty. The first free slot found takes the entry. An existing key gets the new value.'],
    remove: ['leave a tombstone', 'Find the key with its probe sequence and mark its slot as deleted. The mark keeps later slots of the sequence reachable.'],
    why: {
      lookup: () => [
        `Best case O(1): the home slot decides at once. On average O(1): with a load factor of 0.5, a successful search needs about 1.5 probes. ${AVERAGE}`,
        'Worst case O(n): the occupied slots form one long run (primary clustering), and it has to be passed slot by slot. Tombstones in the run count too, so there are never more than m probes.',
      ],
    },
  },
  quadratic: {
    lookup: ['h, h + 1, h + 4, h + 9, …', 'Hash the key to get its home slot, then check (h + i²) % m, the sequence of the insertion. An empty slot ends the search. A tombstone does not.'],
    put: ['jump ahead by i²', 'Hash the key, then try (h + i²) % m for i = 0, 1, 2, … The jumps grow, so runs of occupied slots are left quickly. With a prime m, the first ⌊m / 2⌋ + 1 probes are all different.'],
    remove: ['leave a tombstone', 'Find the key with its probe sequence and mark its slot as deleted. The mark keeps later slots of the sequence reachable.'],
    why: {
      lookup: () => [
        `Best case O(1): the home slot decides at once. On average O(1), with fewer probes than linear probing at a high load factor, because no long runs form. ${AVERAGE}`,
        'Worst case O(n): keys with the same home slot follow the same sequence (secondary clustering). At most ⌊m / 2⌋ + 1 slots are probed, tombstones included, because later probes only repeat them.',
      ],
    },
  },
};

const COMPLETE = {
  chaining: 'The chain can always take another node, so an insertion never fails. But the load factor can exceed 1, and long chains make every operation slower.',
  linear: 'An insertion fails only if all m slots are occupied. This table has a fixed capacity; one that grows would hash all entries again, O(n) for that insertion.',
  quadratic: 'An insertion always succeeds while at most half of the slots are occupied. Above that it can fail although slots are free, because the sequence does not reach every slot.',
};

export function operationsFor(id) {
  const technique = TECHNIQUES[id];
  const { label, open } = technique;
  const texts = TEXTS[id];
  const size = open ? 'O(m)' : 'O(n + m)';
  const lookupRow = (best, worst) => row('O(1)', 'O(1)', 'O(n)', 'O(1)', { best, average: 'good hash, small load factor', worst });

  return {
    traversal: {
      title: 'Hash Table Traversal',
      intro: 'Visit every entry by going through the table in index order.',
      pick: 'The traversal',
      fields: COMMON,
      variants: {
        indexOrder: {
          label: 'By Index', tagline: open ? 'slot 0 … slot m - 1' : 'bucket by bucket, node by node',
          description: `${open ? 'Look at every slot from index 0 to m - 1 and print the occupied ones.' : 'Look at every bucket from index 0 to m - 1 and follow its chain from the head to the end.'} The order depends on the hash values. It is not sorted, and it has nothing to do with the order of insertion.`,
          example: example('traversal'),
        },
      },
      samples: SAMPLES.traversal,
      states: (v, keys, params) => traversalStates(technique, setupOf(keys, params)),
      code: (lang, v, keys, params) => traversalCode(technique, lang, setupOf(keys, params)),
      complexity: () => ({
        rows: row(size, size, size, 'O(1)', { space: 'not counting the output' }),
        why: [
          open
            ? 'All m slots are looked at, whatever they contain, because an empty slot says nothing about the ones behind it. The n entries are among these slots, so the time depends on m alone.'
            : 'All m buckets are looked at, and each of the n nodes is visited once: O(n + m). A large table with few entries is therefore slow to traverse.',
          open && technique.prime ? 'The traversal follows the physical order of the slots. The probe sequence plays no part, because it belongs to a single key.' : 'The hash function is not used: it answers where one key is, not which keys exist.',
          `Space is O(1): only ${open ? 'an index' : 'an index and a pointer'}. ${SPACE}`,
        ],
      }),
    },

    searching: {
      title: 'Hash Table Searching',
      intro: 'Find a key by calculating where it must be, instead of comparing all keys.',
      pick: 'The search',
      fields: ['target', ...COMMON],
      variants: { lookup: { label: 'Hash Search', tagline: texts.lookup[0], description: texts.lookup[1], example: example('searching') } },
      samples: SAMPLES.searching,
      states: (v, keys, params) => searchStates(technique, setupOf(keys, params), params.target),
      code: (lang, v, keys, params) => searchCode(technique, lang, setupOf(keys, params), params.target),
      complexity: () => ({
        rows: lookupRow(open ? 'decided at the home slot' : 'head of the chain, or empty', open ? 'one long probe sequence' : 'all keys in one chain'),
        why: [...texts.why.lookup('search'), `Space is O(1): a few variables. ${SPACE}`],
      }),
    },

    sorting: {
      title: 'Hash Table Sorting',
      intro: 'Copy the entries out of the table and sort the copy by key. The table itself does not change.',
      pick: 'The sorting algorithm',
      hasOrder: true,
      fields: COMMON,
      variants: {
        bubble: {
          label: 'Bubble Sort', tagline: 'on a copy of the entries',
          description: 'Sorting is not an operation of a hash table: the hash decides where an entry is. So the entries are first copied into a list. Bubble Sort then swaps neighbours in that list until it is in order, and stops after a pass with no swap.',
          example: example('sorting'),
        },
      },
      samples: SAMPLES.sorting,
      states: (v, keys, params, order) => sortStates(technique, setupOf(keys, params), order),
      code: (lang, v, keys, params, order) => sortCode(technique, lang, setupOf(keys, params), order),
      complexity: () => ({
        rows: row('O(n + m)', 'O(n² + m)', 'O(n² + m)', 'O(n)', { best: 'copy already in order', worst: 'copy in reverse order', space: 'the copied entries' }),
        why: [
          `Copying the entries means one traversal, ${size}. Bubble Sort then makes up to n(n - 1) / 2 comparisons, O(n²), or n - 1 if the copy is already in order.`,
          'This is not a constant-time operation: hashing speeds up finding a single key, and it destroys any order between keys. If sorted output is needed often, a balanced search tree fits better.',
          'Space is O(n) for the copy. Sorting inside the table is not an option, because an entry that leaves its place can no longer be found by its hash.',
        ],
      }),
    },

    insertion: {
      title: 'Hash Table Insertion',
      intro: 'Store a key with its value at the place its hash gives, and resolve the collision if that place is taken.',
      pick: 'The insertion',
      fields: ['key', 'newValue', ...COMMON],
      variants: { put: { label: 'Insert or Update', tagline: texts.put[0], description: texts.put[1], example: example('insertion') } },
      samples: SAMPLES.insertion,
      states: (v, keys, params) => insertStates(technique, setupOf(keys, params), params.key, params.newValue),
      code: (lang, v, keys, params) => insertCode(technique, lang, setupOf(keys, params), params.key, params.newValue),
      complexity: () => ({
        rows: lookupRow(open ? 'home slot is empty' : 'bucket is empty', open ? 'one long probe sequence' : 'all keys in one chain'),
        why: [
          `The insertion first searches for the key, because keys are unique. ${texts.why.lookup('insert')[0]}`,
          texts.why.lookup('insert')[1],
          `${COMPLETE[id]} Space is O(1): ${open ? 'a few variables' : 'the one new node'}. ${SPACE}`,
        ],
      }),
    },

    deletion: {
      title: 'Hash Table Deletion',
      intro: open ? 'Remove a key without breaking the probe sequences that pass its slot.' : 'Remove a key by unlinking its node from the chain.',
      pick: 'The deletion',
      fields: ['key', ...COMMON],
      variants: { remove: { label: 'Delete by Key', tagline: texts.remove[0], description: texts.remove[1], example: example('deletion', 1) } },
      samples: SAMPLES.deletion,
      states: (v, keys, params) => deleteStates(technique, setupOf(keys, params), params.key),
      code: (lang, v, keys, params) => deleteCode(technique, lang, setupOf(keys, params), params.key),
      complexity: () => ({
        rows: lookupRow(open ? 'decided at the home slot' : 'head of the chain, or empty', open ? 'one long probe sequence' : 'all keys in one chain'),
        why: [
          `Finding the key takes almost all of the time; the removal itself is O(1). ${texts.why.lookup('delete')[0]}`,
          texts.why.lookup('delete')[1],
          open
            ? `The tombstone costs O(1) now, but it stays in the way of later searches until an insertion reuses the slot. ${label} would need a new table to get rid of all of them. Space is O(1). ${SPACE}`
            : `Unlinking changes one pointer, and nothing has to be marked or moved. Space is O(1). ${SPACE}`,
        ],
      }),
    },
  };
}

/* For the tests. */
export { SAMPLES };
