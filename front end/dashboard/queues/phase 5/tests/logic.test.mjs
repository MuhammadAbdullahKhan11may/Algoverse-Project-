/*
 * Logic and invariant tests for the circular deque. Run: node tests/logic.test.mjs
 * The shared deque suite, and in every state the rules that connect the logical and the physical order.
 */
import { dequeLogic } from '../../shared/testing/dequeLogic.mjs';
import { CircularDeque } from '../circularDeque.js';
import { OPERATIONS } from '../circularDequeCatalog.js';

dequeLogic({
  OPERATIONS,
  Deque: CircularDeque,
  // The diagram names slot (front + k) % N for place k; `order` walks the ring slot by slot.
  perState: (queue, order, N) => queue.places === true && queue.size === order.length && queue.size <= N
    && order.every((slot, k) => slot === (queue.front + k) % N) && new Set(order).size === order.length
    && (queue.size === 0 ? queue.front === -1 && queue.rear === -1 : queue.rear === (queue.front + queue.size - 1) % N)
    && queue.slots.every((el, i) => !el || order.includes(i)),
  extra: ({ check }) => {
    for (const [op, spec] of Object.entries(OPERATIONS)) for (const [v, { example }] of Object.entries(spec.variants)) {
      const { values, ...params } = example;
      const states = spec.states(v, values, params, 'asc');
      check(states.some((s) => s.wrap || s.queues.some((queue) => queue.wrapped)), `${op}/${v}: the example goes around the ring`);
      for (const lang of ['cpp', 'python']) {
        const { text } = spec.code(lang, v, values, params, 'asc');
        check(text.includes(lang === 'cpp' ? 'struct CircularDeque {' : 'class CircularDeque:') && !/(struct|class|^|\s)Deque\b(?! (Overflow|Underflow))/m.test(text), `${op}/${v}: ${lang} class name`);
      }
    }
  },
});
