/*
 * Shared execution-state recorder for the six sorting engines.
 *
 * Every engine runs the real algorithm on a copy of the input and calls
 * `push()` after each operation the C++ / Python code performs. A state has
 * the core shape Phase 1 and 2 use (step, phase, title, explanation, line,
 * relatedLines, facts, watch, summary, output, stats), so the shared
 * PlaybackControls, ExecutionSteps and CodeViewer work unchanged, plus:
 *
 *   algorithm, order    'bubble' | ... | 'heap', 'asc' | 'desc'
 *   original            the input array (never mutated)
 *   array, ids          values at every index after this operation, and a
 *                       stable id per element (null marks an empty slot)
 *   cells               visual status per index: default | comparing |
 *                       selected | swapping | sorted | active | inactive,
 *                       plus partial | shifting | gap (insertion) and
 *                       written | writing (merge)
 *   bands               optional region per index (sorted part, partitions, heap ...)
 *   pointers            [{ id, label, index, tone? }]
 *   banner              the operation in symbols: compare / swap / text
 *   comparison          the value comparison this step performed { code, text, result }
 *   vars                algorithm variables [{ label, value }]
 *   view                algorithm-specific data (merge tree, heap, pending partitions ...)
 *   stats               event counters, all counted from executed operations
 *   result              { original, sorted } on the final state
 *
 * Counting conventions (identical in every engine):
 *   comparisons  value comparisons between array elements (or with the key / pivot);
 *                loop-index checks such as j < n or j >= 0 are not counted
 *   swaps        swap() calls the code executes
 *   shifts       insertion sort's arr[j + 1] = arr[j] moves
 *   writes       merge sort's arr[k] = ... copies back into the array
 */

export const ORDERS = {
  asc: { id: 'asc', label: 'Ascending', words: 'smallest to largest' },
  desc: { id: 'desc', label: 'Descending', words: 'largest to smallest' },
};

export const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
export const fmt = (values) => `[${values.map((v) => (v == null ? '_' : v)).join(', ')}]`;
export const rangeText = (lo, hi) => (lo > hi ? 'nothing' : lo === hi ? `index ${lo}` : `indexes ${lo}–${hi}`);
export const span = (lo, hi) => (lo === hi ? `${lo}` : `${lo}–${hi}`);

/* How a compares with b, in words. */
export function relation(a, b) {
  if (a === b) return 'equal to';
  return a < b ? 'smaller than' : 'greater than';
}

/* The symbol that is actually true for a and b. */
export const symbol = (a, b) => (a === b ? '=' : a < b ? '<' : '>');

const COUNTERS = [
  'comparisons', 'swaps', 'shifts', 'writes',
  'passes', 'minUpdates', 'keys', 'splits', 'merges',
  'pivots', 'partitions', 'heapifies', 'extractions',
];

function buildFacts(state, f) {
  const facts = [];
  if (f.operation) facts.push({ label: 'Operation', value: f.operation });
  if (f.indexes != null) facts.push({ label: 'Indexes', value: f.indexes });
  if (f.comparison) {
    facts.push({
      label: 'Comparison',
      value: `${f.comparison.text} → ${f.comparison.result}`,
      tone: f.comparison.result ? 'is-true' : 'is-false',
    });
  }
  if (f.condition) {
    facts.push({
      label: 'Condition',
      value: `${f.condition.text} → ${f.condition.result}`,
      tone: f.condition.result ? 'is-true' : 'is-false',
    });
  }
  if (f.action) facts.push({ label: f.action.label, value: f.action.value });
  state.vars.forEach((v) => facts.push({ label: v.label, value: String(v.value) }));
  facts.push({ label: 'Current array', value: fmt(state.array) });
  if (f.next) facts.push({ label: 'Next', value: f.next });
  return facts;
}

function buildWatch(state, f) {
  const watch = state.vars.map((v) => ({ label: v.label, value: v.value }));
  const check = f.comparison ?? f.condition;
  if (check) {
    watch.push({
      label: check.code,
      value: `${check.text} → ${check.result}`,
      tone: check.result ? 'is-true' : 'is-false',
      wide: true,
    });
  } else if (f.action) {
    watch.push({ label: f.action.label.toLowerCase(), value: f.action.value, wide: true });
  }
  return watch.length ? watch : [{ label: 'n', value: state.n }];
}

export function createRecorder({ algorithm, label, values, order }) {
  const n = values.length;
  const original = [...values];
  const items = values.map((v, id) => ({ id, v })); // mutated in place by the engine
  const counts = Object.fromEntries(COUNTERS.map((k) => [k, 0]));
  const states = [];
  const orderWord = ORDERS[order].label.toLowerCase();

  const swap = (a, b) => {
    const t = items[a];
    items[a] = items[b];
    items[b] = t;
  };

  function push(f) {
    const cells = f.cells;
    const state = {
      algorithm,
      order,
      n,
      original,
      step: states.length,
      phase: f.phase,
      title: f.title,
      explanation: f.explanation,
      summary: f.summary,
      next: f.next ?? null,
      array: items.map((x) => (x ? x.v : null)),
      ids: items.map((x) => (x ? x.id : null)),
      cells,
      bands: f.bands ?? null,
      pointers: f.pointers ?? [],
      banner: f.banner ?? null,
      comparison: f.comparison ?? null,
      vars: f.vars ?? [],
      view: f.view ?? null,
      line: f.line,
      relatedLines: f.related ?? [],
      output: f.output ?? '',
      outcome: f.outcome ?? null,
      result: f.result ?? null,
      codeCaption: `${label} · ${orderWord}`,
      stats: { ...counts, sortedCount: cells.filter((s) => s === 'sorted').length, totalSteps: 0 },
    };
    state.facts = buildFacts(state, f);
    state.watch = buildWatch(state, f);
    states.push(state);
    return state;
  }

  /* Final state: everything sorted, the program prints the array. */
  function complete({ text, vars = [], view = null, line = 'print', related = ['call'] }) {
    const sorted = items.map((x) => x.v);
    push({
      phase: 'complete',
      outcome: 'sorted',
      title: 'Sorting Complete',
      explanation: `${text} The array is now in ${orderWord} order: ${fmt(sorted)}, and the program prints it.`,
      summary: `Sorted: ${fmt(sorted)}`,
      cells: items.map(() => 'sorted'),
      bands: items.map(() => 'sorted'),
      banner: { kind: 'text', tone: 'done', text: `Sorted in ${orderWord} order: ${fmt(sorted)}` },
      vars,
      view,
      line,
      related,
      output: `Sorted array: ${sorted.join(' ')}`,
      result: { original, sorted },
      operation: 'Print the sorted array',
      next: 'Finished',
    });
  }

  function finish() {
    const totalSteps = states.length - 1;
    states.forEach((s) => { s.stats.totalSteps = totalSteps; });
    return states;
  }

  return { n, items, counts, states, swap, push, complete, finish, orderWord };
}
