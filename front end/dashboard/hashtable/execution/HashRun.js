/*
 * Execution-state recorder for the hash tables. An operation runs its algorithm on a real table
 * and calls `step(...)` after each meaningful statement; every call stores one immutable state.
 * The Learning Panel, the playback controls and the diagram all read these states.
 *
 *   step, phase, title, summary, explanation, facts, banner, vars, watch, output, stats
 *   line, relatedLines   keys into the C++ / Python line maps (see program.js)
 *   table                snapshot of the table: { open, count, rows }
 *   formula              the hash function with the capacity filled in, as text
 *   calc                 the hash and probe calculations, as text
 *   path                 open addressing: the probes so far, [{ i, index, result }]
 *   at                   index of the bucket or slot the step works on, or null
 *   marks                index -> state of the bucket or slot (home, collision, tombstone, free, match, stored, visited)
 *   status               entry id -> diagram state
 *   changed              chaining: whose pointer this step wrote, an entry id or 'bucket'
 *   held                 an entry outside the table: { label, entry, status }, or null
 */
import { condition } from '../../linklist/shared/execution/Run.js';
import { hashFunction } from '../structures/hashFunction.js';

export { condition };
export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const show = (e) => `${e.key}:${e.value}`;
export const loadFactor = (count, capacity) => (count / capacity).toFixed(2);

export class HashRun {
  /* setup { keys, values, capacity, deleted, hash }: the entries are inserted in order, then `deleted` keys are erased. */
  constructor(technique, { keys, values, capacity, deleted, hash = hashFunction() }, base) {
    this.technique = technique;
    this.capacity = capacity;
    this.hash = hash;
    this.table = technique.create(capacity, hash);
    keys.forEach((key, i) => this.table.insert(key, values[i]));
    deleted.forEach((key) => this.table.erase(key));
    this.before = this.table.entries().map(show);
    this.base = base;
    this.v = {}; // the current variables, named as in the code
    this.calc = [];
    this.path = [];
    this.marks = {};
    this.status = {};
    this.held = null;
    this.at = null;
    this.counters = { probes: 0, comparisons: 0, collisions: 0 };
    this.output = '';
    this.states = [];
  }

  count(name, by = 1) { this.counters[name] = (this.counters[name] ?? 0) + by; }

  load() { return `${this.table.count} / ${this.capacity} = ${loadFactor(this.table.count, this.capacity)}`; }

  step({ cond, ...fields }) {
    const vars = Object.entries(this.v).map(([label, value]) => ({ label, value: typeof value === 'boolean' ? String(value) : value ?? '—' }));
    const state = {
      ...this.base,
      step: this.states.length,
      phase: this.states.length === 0 ? 'ready' : 'running',
      relatedLines: [],
      vars,
      watch: [...vars, { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone ?? '', wide: true }],
      technique: this.technique.id,
      capacity: this.capacity,
      table: this.table.snapshot(),
      formula: `h(key) = ${this.hash.formula(this.capacity)}`,
      calc: [...this.calc],
      path: this.path.map((p) => ({ ...p })),
      at: this.at,
      marks: { ...this.marks },
      held: this.held && { ...this.held },
      ...fields,
      status: { ...this.status, ...(fields.status ?? {}) },
      output: this.output,
      stats: { ...this.counters },
    };
    this.states.push(state);
    return state;
  }

  /* index = hash(key), the first step of every lookup */
  hashStep(key, line, name) {
    const m = this.capacity;
    const home = this.table.hash(key);
    const { builtIn, value } = this.hash;
    this.v[name] = home;
    this.calc = [this.hash.calc(key, m)];
    this.marks[home] = 'home';
    this.at = home;
    this.step({
      line,
      relatedLines: ['hash'],
      title: `Hash the key ${key}`,
      summary: `h(${key}) = ${home}`,
      explanation: `The key decides where to look: ${this.calc[0]}.${builtIn && key < 0 ? ' The key is negative, so its remainder can be too. Adding the capacity makes the index valid.' : !builtIn && value(key, m) < 0 ? ' The result is negative, and mod turns it into a valid index.' : ''} ${this.technique.open ? `Slot ${home} is the home slot.` : `Only bucket ${home} can hold this key.`}`,
      facts: [{ label: 'Key', value: key }, { label: 'Capacity m', value: m }, { label: this.technique.open ? 'Home slot' : 'Bucket', value: home }],
    });
    return home;
  }

  /* index = probe(home, i): open addressing only */
  probeStep(home, i, line, loop) {
    const { technique, capacity: m } = this;
    const index = this.table.probe(home, i);
    this.v.i = i;
    this.v.index = index;
    this.calc = [this.calc[0], `probe ${i}: ${technique.probeText(home, i, m)} = ${index}`];
    this.path.push({ i, index, result: 'now' });
    this.at = index;
    this.count('probes');
    const wrapped = i > 0 && home + technique.offset(i) >= m;
    this.step({
      line,
      relatedLines: [loop, 'probe'],
      cond: condition(`${i} < ${this.table.probes}`, true),
      title: i ? `Probe ${i}: go to slot ${index}` : `Probe 0: look at slot ${index}`,
      summary: `${technique.probeText(home, i, m)} = ${index}`,
      explanation: i
        ? `The next slot is ${technique.probeText(home, i, m)} = ${index}.${wrapped ? ' The sum is past the last index, so % continues from the start of the table.' : ''}`
        : `The first probe is always the home slot, ${home}.`,
      facts: [{ label: 'Probe number i', value: i }, { label: 'Slot', value: index }],
    });
    return index;
  }

  /* Records what the current probe found. */
  probed(index, result) {
    this.path[this.path.length - 1].result = result;
    this.marks[index] = result;
  }

  printTable() { this.output += `${this.output ? '\n' : ''}${this.table.lines().join('\n')}`; }

  finish(after) {
    const totalSteps = this.states.length - 1;
    this.states.forEach((s) => { s.stats.totalSteps = totalSteps; });
    this.states[totalSteps].result = { before: this.before, after: after ?? this.table.entries().map(show) };
    return this.states;
  }
}
