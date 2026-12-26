/*
 * Execution-state recorder for the heap. An operation works on a real BinaryHeap and calls
 * step(...) after each meaningful statement; every call stores one immutable state, which the
 * Learning Panel, the playback controls, the tree and the array all read.
 *
 *   step, phase, title, summary, explanation, facts, banner, vars, watch, output, stats
 *   line, relatedLines   keys into the C++ / Python line maps (see program.js)
 *   kind                 'max' or 'min'
 *   cells                the array: { id, key } or null for a free cell
 *   size, capacity       only cells 0 .. size - 1 belong to the heap
 *   sortedFrom           Heap Sort: first index of the sorted section, or null
 *   broken               indices that must be above their parent: the heap property fails there
 *   building             the array has not become a heap yet
 *   status               element id -> diagram state
 *   pointers             index variables, [{ name, index }]
 *   edges                children whose line to the parent is highlighted, by index
 *   removed              the value taken out of the heap, { label, key }, or null
 *   strips               rows below the diagram (call stack, output, ...)
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { BinaryHeap, CAPACITY, levelsOf } from '../structures/heap.js';

export { condition };
export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const listOf = (keys, gap = ' ') => (keys.length ? keys.join(gap) : '(empty)');
const INDEX_NAMES = ['i', 'p', 'child', 'best'];

export class HeapRun {
  /* unordered: start with the input as it is. Otherwise the input is made a heap before the first step. */
  constructor(kind, keys, base, unordered = false) {
    this.heap = new BinaryHeap(kind, keys);
    this.kind = this.heap.kind;
    this.input = keys;
    this.base = { kind, ...base };
    this.v = {}; // the current variables, named as in the code
    this.status = {};
    this.edges = [];
    this.removed = null;
    this.sortedFrom = null;
    this.building = unordered;
    this.strips = [];
    this.counters = { comparisons: 0, swaps: 0, visited: 0 };
    this.output = '';
    this.states = [];
    this.buildSwaps = 0;
    if (!unordered) {
      this.heap.build({ swap: () => { this.buildSwaps += 1; } });
      this.printHeap();
    }
    this.before = this.heap.keys();
  }

  /* What the ready state says about the heap it starts with. */
  prepared() {
    const { heap, kind, input, buildSwaps } = this;
    if (!input.length) return `The ${kind.name} is empty.`;
    return `Build Heap has made the input ${input.join(', ')} a ${kind.name}${buildSwaps ? ` with ${plural(buildSwaps, 'swap')}` : ' without any swap, because it already was one'}: ${heap.keys().join(', ')}.`;
  }

  count(name) { this.counters[name] += 1; }

  print(line) { this.output += `${this.output ? '\n' : ''}${line}`; }

  printHeap() { this.print(`${this.kind.label.replace('H', 'h')}: ${listOf(this.heap.keys())}`); }

  id(i) { return this.heap.data[i].id; }

  step({ cond, mark = {}, ...fields }) {
    const { heap } = this;
    const vars = Object.entries(this.v).map(([label, value]) => ({ label, value: String(value) }));
    this.states.push({
      ...this.base,
      step: this.states.length,
      phase: this.states.length === 0 ? 'ready' : 'running',
      relatedLines: [],
      vars,
      watch: [...vars, { label: 'size', value: String(heap.size) }, { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone ?? '', wide: true }],
      cells: heap.data.map((e) => e && { ...e }),
      size: heap.size,
      capacity: CAPACITY,
      levels: levelsOf(heap.size),
      sortedFrom: this.sortedFrom,
      broken: heap.broken(),
      building: this.building,
      pointers: Object.entries(this.v).filter(([name, i]) => INDEX_NAMES.includes(name) && i >= 0 && i < heap.size).map(([name, index]) => ({ name, index })),
      edges: [...this.edges],
      removed: this.removed && { ...this.removed },
      strips: this.strips.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) })),
      ...fields,
      // mark: index -> diagram state, for this step only
      status: { ...this.status, ...Object.fromEntries(Object.entries(mark).map(([i, s]) => [this.id(i), s])) },
      output: this.output,
      stats: { ...this.counters },
    });
  }

  finish(after = this.heap.keys()) {
    const last = this.states.length - 1;
    // Both drawings keep one size during the whole run.
    const cells = Math.max(...this.states.map((s) => s.cells.findLastIndex(Boolean) + 1));
    const room = { cells, levels: levelsOf(cells) };
    this.states.forEach((s) => { s.stats.totalSteps = last; s.room = room; });
    this.states[last].result = { before: this.before, after };
    return this.states;
  }
}
