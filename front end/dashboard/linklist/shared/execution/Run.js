/*
 * Execution-state recorder shared by every linked-list operation.
 *
 * An operation runs its algorithm on a real LinkedList and calls `run.step(...)` after
 * each meaningful statement. Each call stores one immutable execution state. The same
 * state drives every panel, so they cannot disagree:
 *
 *   step, phase ('ready' | 'running' | 'complete'), title, explanation, summary, facts
 *   line, relatedLines   keys into the C++ / Python line maps (see shared/code/)
 *   nodes                snapshot of every live node: { id, data, next } (+ prev for a doubly list)
 *   rows                 how the canvas groups chains: [{ label, starts: [nodeId] }]
 *   pointers             [{ name, node }]: pointer variables shown on the canvas
 *   status, links        node states and highlighted next-links for this step
 *   banner, vars, watch  operation banner, algorithm variables, code-panel variables
 *   output               program output so far
 *   stats                counters + pointer updates + totalSteps
 *   doubly               doubly linked lists: prevLinks highlights prev arrows like links
 *   circular             circular lists: every list is a ring (the last node points to its
 *                        first node; a node on its own points to itself)
 *   length               lists that keep a tail (type.keepsTail: doubly, circular): the list
 *                        keeps tail and length, and `tail` is shown with head
 *   linking              doubly and circular only: a pointer procedure is half done at this
 *                        step (the invariants hold again after its last write)
 *
 * This is the contract the shared LearningPanel, CodeViewer and ExecutionSteps of the
 * Array module already read, plus the linked-list structure fields.
 */
import { LinkedList, pointerText } from '../structures/LinkedList.js';

export class Run {
  /*
   * values     initial list contents
   * base       fields copied into every state (operation, variant, order, codeCaption, ...)
   * view(run)  presentation of the current variables: { pointers: [names], rows, vars, watch }
   * type       list-type adapter: a type with shape.prev builds a doubly linked list, one
   *            with shape.circular a ring; type.keepsTail keeps tail and length
   */
  constructor(values, base, view, type) {
    this.doubly = Boolean(type?.shape?.prev);
    this.circular = Boolean(type?.shape?.circular);
    this.keepsTail = Boolean(type?.keepsTail);
    this.list = new LinkedList(values, { prev: this.doubly, circular: this.circular });
    this.v = { head: this.list.head }; // pointer variables, named as in the code
    if (this.keepsTail) this.v.tail = this.list.tail;
    this.counters = {};
    this.status = {};
    this.output = '';
    this.states = [];
    this.base = base;
    this.view = view;
  }

  count(name, by = 1) {
    this.counters[name] = (this.counters[name] ?? 0) + by;
  }

  /* Pointer-variable assignment that names a list (head = ..., sortedHead = ...). */
  assignListVariable(name, node) {
    this.v[name] = node;
    this.list.countVariableUpdate();
  }

  step(fields) {
    const view = this.view(this);
    let names = fields.pointers ?? view.pointers ?? [];
    // A list that keeps a tail shows it wherever the step shows its head.
    if (this.keepsTail && names.includes('head') && !names.includes('tail')) names = [...names, 'tail'];
    const state = {
      ...this.base,
      step: this.states.length,
      phase: this.states.length === 0 ? 'ready' : 'running',
      relatedLines: [],
      links: {},
      focus: [],
      ...view,
      ...fields,
      status: { ...this.status, ...(fields.status ?? {}) },
      nodes: this.list.snapshot(),
      pointers: names.filter((name) => name in this.v).map((name) => ({ name, node: this.v[name]?.id ?? null })),
      output: this.output,
      stats: { ...this.counters, pointerUpdates: this.list.updates },
    };
    if (!state.rows) state.rows = [{ label: null, starts: [this.v.head?.id ?? null] }];
    if (this.doubly) state.doubly = true;
    if (this.circular) state.circular = true;
    if (this.keepsTail) {
      state.length = this.list.length;
      if (state.vars) state.vars = [...state.vars, { label: 'length', value: this.list.length }];
    }
    this.states.push(state);
    return state;
  }

  /*
   * The list gained or lost a node (lists that keep a tail keep `length`). Called right after
   * the link / unlink writes, so the step of the last write already shows the new length.
   */
  resize(delta) {
    if (!this.keepsTail) return;
    this.list.length += delta;
    const last = this.states[this.states.length - 1];
    if (!last) return;
    last.length = this.list.length;
    if (last.vars) last.vars = last.vars.map((v) => (v.label === 'length' ? { ...v, value: this.list.length } : v));
  }

  finish() {
    const totalSteps = this.states.length - 1;
    this.states.forEach((s) => { s.stats.totalSteps = totalSteps; });
    return this.states;
  }

  /* Nodes reachable from the node a pointer variable names. */
  chain(name) {
    return this.list.chain(this.v[name] ?? null);
  }

  /* Helpers for the code panel's variable strip. */
  ptr(name) {
    return { label: name, value: name in this.v ? pointerText(this.v[name]) : '—' };
  }
}

/* A condition shown in the facts list and the code panel, with its truth value. */
export const condition = (text, result) => ({ text, result, tone: result ? 'is-true' : 'is-false' });
