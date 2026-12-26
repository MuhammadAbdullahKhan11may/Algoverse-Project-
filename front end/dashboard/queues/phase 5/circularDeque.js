/*
 * The circular deque: open at both ends, and each end can go around the array in both directions.
 * The deque of Phase 4 already keeps its elements this way, so the class is extended, not copied.
 * What this phase adds is the difference between two orders:
 *   logical   place k = 0, 1, ... count - 1, counted from FRONT
 *   physical  the slot of place k: (front + k) % capacity
 *
 * Invariant (N = capacity):
 *   empty      count == 0 and front = rear = -1
 *   not empty  0 <= front, rear < N, and rear == (front + count - 1) % N
 *   full       count == N, so all N slots can be used
 */
import { DEQUE, Deque } from '../phase 4/deque.js';

export class CircularDeque extends Deque {
  /* `places` lets the diagram write "place → slot" under every element. */
  snapshot() { return { ...super.snapshot(), places: true }; }
}

const NAME = 'CircularDeque';
/* The class of Phase 4 under its own name. */
const renamed = ({ head, ...parts }) => ({ ...parts, head: head.map(([text, ...keys]) => [text.replace(/^(struct|class) Deque\b/, `$1 ${NAME}`), ...keys]) });

/* Shared sentences that need the two orders. */
const SENTENCES = [
  ['Start at FRONT and move one element at a time towards REAR.', 'Follow the logical order from FRONT to REAR.'],
  ['Slots outside FRONT..REAR are never visited, so the capacity does not matter.', 'The loop counts elements, not slots, so empty slots are never visited and a full ring still ends after n steps.'],
  ['The slots are read by index, so the deque does not change.', 'The first match in logical order is found, even if a later one has a smaller index.'],
  ['Sort the deque through its ends, with auxiliary deques as working space. Sorting changes the order, and so which element each end gives next.',
    'Sort the logical order. Elements leave at FRONT and enter auxiliary deques at REAR, so no slot is swapped in place and wrapping cannot mix up a comparison.'],
];

export const say = (text) => SENTENCES.reduce((t, [from, to]) => t.replace(from, to), DEQUE.say(text));

/* The circular deque for the shared operations (the interface is described in shared/README.md). */
export const CIRCULAR_DEQUE = {
  ...DEQUE,
  name: NAME,
  create: (capacity) => new CircularDeque(capacity),
  source: (lang, capacity) => renamed(DEQUE.source(lang, capacity)),
  say,
  words: {
    ...DEQUE.words,
    readOrder: 'They are read in logical order: the element at place k is in slot (front + k) % capacity. None is removed.',
    first: () => 'The element at FRONT has place 0 and is read first.',
    next: 'the slot of the next place',
  },
};
