# Hash Tables

One module with three collision-resolution techniques: Separate Chaining, Linear Probing and Quadratic Probing. Each one supports traversal, searching, sorting, insertion and deletion. Routes: `/app/hash-table/<chaining|linear|quadratic>/<operation>`.

The technique can be changed in the navbar picker or in the first card of the workspace. The keys, values, capacity and other inputs of an operation stay the same, the table is built again, and playback starts at step 0.

## Structure

| Path | Content |
| --- | --- |
| `hashTypes.js` | Techniques and operations for the picker, the sidebar and the routes |
| `hashCatalog.js` | Texts, samples, inputs and complexity of every operation, per technique |
| `structures/hashTables.js` | The two real tables: `ChainedTable` (linked nodes) and `OpenTable` (slots) |
| `structures/techniques.js` | Probe sequences, and which capacities a technique can use |
| `execution/` | `HashRun.js` records the states; `sources.js` and `program.js` build the C++ and Python programs |
| `operations/` | The five operations, input validation and random input |
| `visualization/`, `styles/` | The diagram, legends and tiles |
| `components/` | Module, picker and technique selector |
| `tests/` | Logic test and program test |

Everything else is shared: the workspace of `stacks/phase 1` (input, playback, Learning Panel, code viewer, complexity panel), the picker of the Linked List module, and the Theme tokens.

## Hash function

`h(key) = ((key % m) + m) % m`, where m is the capacity.

`key % m` has the sign of the key in C++. The added `+ m) % m` makes the index valid for negative keys: with m = 7, h(-3) = 4. The Python programs use the same formula, although Python's `%` is never negative.

## Keys and values

- An entry is an integer key with an integer value. Only the key is hashed. A key without a value gets key × 10.
- Keys are unique. Inserting an existing key replaces its value and adds no entry. The input list itself must not contain a key twice.

## Capacity and load factor

- The capacity is fixed, from 2 to 23. A table never resizes, so nothing is rehashed. Up to 12 keys can be entered.
- Load factor = n / m, entries by capacity. Tombstones are not entries.
- An insertion that finds no slot changes nothing and reports it. An input whose keys cannot all be stored is rejected with a capacity that works, so no entry is ever lost silently.
- If the current capacity does not suit a technique that is switched to, it is raised to the next one that does, and a message says so.

## Collision resolution

| Technique | Where a key can be | Probes at most |
| --- | --- | --- |
| Separate Chaining | in the linked list of bucket h(key); new nodes go to the end | – |
| Linear Probing | `(h(key) + i) % m` | m, every slot |
| Quadratic Probing | `(h(key) + i²) % m`, that is c1 = 0 and c2 = 1 | ⌊m / 2⌋ + 1 |

Quadratic Probing needs a prime capacity. The first ⌊m / 2⌋ + 1 probes are then all different, and later ones only repeat them. An insertion therefore always succeeds while at most half of the slots are occupied. Above that it can fail although slots are free.

## Operations

The collision counter counts the other keys that an operation meets on its way, in a chain or on a probe sequence.

- **Traversal** goes through the table by index. In a chain it goes from the head to the end. The probe sequence plays no part.
- **Searching** follows the chain, or the probe sequence of the insertion. An empty slot ends it; a tombstone does not.
- **Insertion** first looks for the key. In open addressing the first free slot is used. A tombstone counts as free, but the probes go on behind it to an empty slot, because the key may be stored there.
- **Deletion** unlinks and frees the node (first, middle, last or only). In open addressing the slot becomes a tombstone: an empty slot would end the search for keys stored behind it.
- **Sorting** is not a hash-table operation. The entries are copied into a list, and Bubble Sort sorts that list by key, ascending or descending. The table does not change.

## Complexity

n entries, capacity m. The averages need a hash function that spreads the keys and a small load factor.

| Operation | Best | Average | Worst | Extra space |
| --- | --- | --- | --- | --- |
| Search, insertion, deletion | O(1) | O(1) | O(n) | O(1) |
| Traversal, chaining | O(n + m) | O(n + m) | O(n + m) | O(1) |
| Traversal, open addressing | O(m) | O(m) | O(m) | O(1) |
| Sorting a copy with Bubble Sort | O(n + m) | O(n² + m) | O(n² + m) | O(n) |

In open addressing, tombstones on the probe sequence add to the worst case. It never needs more than the probes in the table above.

## Input

Keys and entered values from -999 to 999. Optional: keys that are deleted before the operation starts, which leaves tombstones in open addressing. Every operation has samples that show a certain case; they work with all three techniques, so the results can be compared.

## Known limitations

- No resizing, and no clean-up of tombstones other than reuse by an insertion.
- Quadratic Probing can fail with free slots left, as described above.
- Integer keys only, and one hash function.
- Chains and large tables scroll inside the diagram. It follows the active row and node.

## Tests

- `node tests/logic.test.mjs [runs] [seed]` compares every state with a separately written model.
- `node tests/programs.test.mjs <empty folder>` compiles the C++ programs, plain and with AddressSanitizer, runs the Python ones, and compares both with the app (Windows, MSVC, Python).

Results of 25 December 2026:

| Test | Result |
| --- | --- |
| Logic, `600 1` and `600 2` | 18,162 runs, 2,996,909 checks, 0 failed |
| C++ (MSVC, `/W4`) | 153 programs, 0 warnings; AddressSanitizer: 153 runs, 0 reports |
| C++, Python and app compared | 153 of 153 give the same output |
| Browser: every step on screen, all techniques and operations | 0 failed |
| Browser: controls, input, playback, technique change, 320 to 1440 px, contrast in both themes | 0 failed |
| Existing modules after the change to shared files | 63 test jobs, 0 failed |

The browser tests ran in Chrome, with phones simulated by window size. They need `puppeteer-core`, which is not a dependency of this project, so they are not stored in it. AddressSanitizer on Windows does not report memory leaks.
