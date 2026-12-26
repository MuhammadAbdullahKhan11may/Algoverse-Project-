/*
 * Execution-state recorder for every queue type. An operation runs its algorithm on real
 * queue objects (made by the type's adapter) and calls `step(...)` after each meaningful
 * statement; every call stores one immutable state. The shared Learning Panel, playback
 * controls and the diagram all read the same states, so they cannot disagree.
 *
 *   step, phase, title, summary, explanation, facts, banner, vars, watch, output, stats
 *   line, relatedLines   keys into the C++ / Python line maps (see queueProgram.js)
 *   queues               [{ key, label, created, ...queue.snapshot() }], the main queue "q" first
 *   held                 elements taken out into a variable: [{ name, id, value }]
 *   status               element id -> diagram state
 *   pending              an enqueue is half done: the pointers moved, the slot is not written yet
 *   gap                  pending only: index of the open slot, if it is not the one at REAR
 *   activeEnd            'front' or 'rear': the end an operation works on, marked in the diagram
 *
 * It knows nothing about indexes or wrap-around: that is the adapter's part (see README.md).
 */
import { sayAll, wordsOf } from './wording.js';

const TEXTS = ['title', 'summary', 'explanation', 'facts', 'vars', 'watch', 'banner', 'output', 'codeCaption'];

export class QueueRun {
  /*
   * setup  { values, capacity, removed }: `removed` elements entered and left before the run starts.
   *        `priorities` gives every value its priority; `arrival` appends the elements unordered.
   * base   fields copied into every state; base.helpers lists the auxiliary queues to draw.
   * view   (run, fields) => { vars, watch } for the current variables.
   */
  constructor(adapter, { values, capacity, removed = 0, priorities, arrival }, base, view = () => ({})) {
    this.adapter = adapter;
    this.capacity = capacity;
    this.q = adapter.create(capacity);
    for (let i = 0; i < removed; i++) this.q.enqueue({ id: `old${i}`, value: 0 });
    values.forEach((value, i) => {
      if (adapter.ring && this.q.isFull()) this.q.dequeue(); // an earlier element makes room, so the queue can wrap
      this.q[arrival ? 'append' : 'enqueue']({ id: `e${i}`, value, ...(priorities && { priority: priorities[i] }) });
    });
    while (this.q.size() > values.length) this.q.dequeue();
    this.helpers = Object.fromEntries((base.helpers ?? []).map((name) => [name, null]));
    this.held = {};
    this.status = {};
    this.counters = { enqueues: 0, dequeues: 0, comparisons: 0 };
    this.output = '';
    this.states = [];
    this.base = base;
    this.before = this.shown();
    this.view = view;
  }

  createHelper(name) {
    this.helpers[name] = this.adapter.create(this.capacity);
    return this.helpers[name];
  }

  count(name, by = 1) { this.counters[name] = (this.counters[name] ?? 0) + by; }

  /* name = queue.dequeue() */
  dequeueTo(name, queue) {
    this.held[name] = queue.dequeue();
    this.count('dequeues');
    return this.held[name];
  }

  /* queue.enqueue(name) */
  enqueueFrom(name, queue) {
    const element = this.held[name];
    queue.enqueue(element);
    delete this.held[name];
    this.count('enqueues');
    return element;
  }

  /* to.enqueue(from.dequeue()) */
  move(from, to) {
    const element = from.dequeue();
    to.enqueue(element);
    this.count('dequeues');
    this.count('enqueues');
    return element;
  }

  values() { return this.q.elements().map((el) => el.value); }

  /* The elements as the programs print them. */
  shown() { return this.q.elements().map(wordsOf(this.adapter).show); }

  printed() {
    const shown = this.shown();
    return `Front to rear: ${shown.length ? shown.join(' ') : '(empty)'}`;
  }

  step(fields) {
    const picture = (key, label, queue) => {
      const shot = { key, label, created: Boolean(queue), ...(queue ?? this.adapter.create(this.capacity)).snapshot() };
      return this.adapter.ring ? { ...shot, ring: true, wrapped: this.wrappedEnd(key, shot) } : shot;
    };
    const state = {
      ...this.base,
      step: this.states.length,
      phase: this.states.length === 0 ? 'ready' : 'running',
      relatedLines: [],
      ...this.view(this, fields),
      ...fields,
      status: { ...this.status, ...(fields.status ?? {}) },
      capacity: this.capacity,
      queues: [picture('q', this.adapter.say?.('Queue q') ?? 'Queue q', this.q), ...Object.entries(this.helpers).map(([name, queue]) => picture(name, name, queue))],
      held: Object.entries(this.held).map(([name, el]) => ({ name, ...el })),
      output: this.output,
      stats: { ...this.counters },
    };
    const { say } = this.adapter; // a type with its own names for the operations
    if (say) TEXTS.filter((key) => state[key]).forEach((key) => { state[key] = sayAll(state[key], say); });
    this.states.push(state);
    return state;
  }

  /*
   * Ring only: which end took the way between the last index and index 0 since the previous state,
   * or null. A growing queue moves REAR forward or FRONT backward; a shrinking one the reverse.
   */
  wrappedEnd(key, { front, rear, size }) {
    const before = this.states.at(-1)?.queues.find((queue) => queue.key === key);
    if (!before || before.front < 0 || front < 0) return null;
    const grew = size > before.size;
    if (rear !== before.rear) return grew ? (rear < before.rear ? 'rear' : null) : rear > before.rear ? 'rear-back' : null;
    if (front !== before.front) return grew ? (front > before.front ? 'front-back' : null) : front < before.front ? 'front' : null;
    return null;
  }

  finish() {
    const totalSteps = this.states.length - 1;
    this.states.forEach((s) => { s.stats.totalSteps = totalSteps; });
    // Elements that are more than a value are listed in full in the result panel.
    if (this.adapter.words) Object.assign(this.states[totalSteps].result, { before: this.before, after: this.shown() });
    return this.states;
  }
}

/* Watch / variable helpers */
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const endsOf = (q) => [{ label: 'front', value: q.front }, { label: 'rear', value: q.rear }];
export const sizeText = (q) => (q ? q.size() : '—');
export const watchCondition = (cond) => ({
  label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone ?? '', wide: true,
});
