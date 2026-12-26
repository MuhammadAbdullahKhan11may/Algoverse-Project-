/*
 * Execution-state recorder for the stack operations. An operation runs its algorithm on
 * real ArrayStack objects and calls `step(...)` after each meaningful statement; every
 * call stores one immutable state. The shared LearningPanel, CodeViewer, ExecutionSteps
 * and PlaybackControls read the same states as the diagram, so they cannot disagree.
 *
 *   step, phase, title, summary, explanation, facts, banner, vars, watch, output, stats
 *   line, relatedLines   keys into the C++ / Python line maps (see stackProgram.js)
 *   main, aux            { top, items: [{ id, value }] }, bottom first; aux is null when unused
 *   held                 elements popped into a variable: [{ name, id, value }]
 *   status               element id -> diagram state
 *   pending              push is half done: top already moved, the slot is not written yet
 */
import { ArrayStack } from '../stackArray.js';

export class StackRun {
  /* base: fields copied into every state. view(run): { vars, watch } for the current variables. */
  constructor(values, capacity, base, view = () => ({})) {
    this.capacity = capacity;
    this.main = this.createStack();
    values.forEach((value, i) => this.main.push({ id: `e${i}`, value }));
    this.aux = null;
    this.held = {};
    this.status = {};
    this.counters = { pushes: 0, pops: 0, comparisons: 0 };
    this.output = '';
    this.states = [];
    this.base = base;
    this.view = view;
  }

  /* The kind of stack the operation runs on. Phase 2 overrides this with its linked stack. */
  createStack() { return new ArrayStack(this.capacity); }

  createAux() { this.aux = this.createStack(); }

  count(name, by = 1) { this.counters[name] = (this.counters[name] ?? 0) + by; }

  /* name = stack.pop() */
  popTo(name, stack) {
    this.held[name] = stack.pop();
    this.count('pops');
    return this.held[name];
  }

  /* stack.push(name) */
  pushFrom(name, stack) {
    const element = this.held[name];
    stack.push(element);
    delete this.held[name];
    this.count('pushes');
    return element;
  }

  /* to.push(from.pop()) */
  move(from, to) {
    const element = from.pop();
    to.push(element);
    this.count('pops');
    this.count('pushes');
    return element;
  }

  topToBottom() { return this.main.snapshot().items.map((el) => el.value).reverse(); }

  printed() {
    const values = this.topToBottom();
    return `Top to bottom: ${values.length ? values.join(' ') : '(empty)'}`;
  }

  step(fields) {
    const state = {
      ...this.base,
      step: this.states.length,
      phase: this.states.length === 0 ? 'ready' : 'running',
      relatedLines: [],
      ...this.view(this, fields),
      ...fields,
      status: { ...this.status, ...(fields.status ?? {}) },
      capacity: this.capacity,
      main: this.main.snapshot(),
      aux: this.aux ? this.aux.snapshot() : null,
      held: Object.entries(this.held).map(([name, el]) => ({ name, ...el })),
      output: this.output,
      stats: { ...this.counters },
    };
    this.states.push(state);
    return state;
  }

  finish() {
    const totalSteps = this.states.length - 1;
    this.states.forEach((s) => { s.stats.totalSteps = totalSteps; });
    return this.states;
  }
}

/* Watch / variable helpers */
export const topOf = (stack) => (stack ? stack.top : '—');
export const peekText = (stack) => (!stack ? '—' : stack.isEmpty() ? 'empty' : stack.peek().value);
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const watchCondition = (cond) => ({
  label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone ?? '', wide: true,
});
