/*
 * Bubble, selection and insertion sort by priority, in place on the queue's array. The sorting
 * key is the priority, never the value. The elements start in arrival order (append), because a
 * priority queue filled with enqueue is always in order already.
 *
 * All three are stable. Bubble and insertion only move an element past a strictly different
 * priority. Selection takes the first of several equal candidates and shifts the elements in
 * between; the usual swap could throw an element behind an equal one.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { MAX_PRIORITY, MIN_PRIORITY, PRIORITY, stepper } from '../priorityQueue.js';

const LABELS = { bubble: 'Bubble Sort', selection: 'Selection Sort', insertion: 'Insertion Sort' };
const orderName = (order) => (order === 'asc' ? 'ascending' : 'descending');
const named = (el) => `${el.value} (priority ${el.priority})`;
const OPPOSITE = { '>': '≤', '<': '≥' };

function start(setup, order, variant, { hand, intro, view }) {
  const run = new QueueRun(PRIORITY, { ...setup, arrival: true }, { operation: 'sorting', variant, order, hand, codeCaption: `${LABELS[variant]} by priority, ${orderName(order)}` }, view);
  const step = stepper(run);
  const n = setup.values.length;
  step({
    line: 'build',
    title: `${LABELS[variant]} by priority`,
    summary: 'Ready',
    explanation: `The elements are in arrival order. They are sorted by priority, not by value. ${intro} ${order === 'asc'
      ? `Ascending: priority ${MIN_PRIORITY} first, which is the processing order.`
      : `Descending: priority ${MAX_PRIORITY} first, the reverse of the processing order.`} Equal priorities keep their insertion order.`,
    facts: [{ label: 'Elements', value: n }, { label: 'Sorting key', value: 'priority' }, { label: 'Order', value: orderName(order) }],
  });
  step({
    line: 'init',
    title: 'Count the elements',
    summary: `n = ${n}`,
    explanation: `n = rear + 1 = ${n}. ${n < 2 ? 'Fewer than two elements are always in order, so the loop does not run.' : 'The sort works inside the array and needs no second one.'}`,
    facts: [{ label: 'n', value: n }],
  });
  return { run, step, n };
}

function complete(run, step, variant, order) {
  const { q } = run;
  q.elements().forEach((el) => { run.status[el.id] = 'sorted'; });
  run.output = run.printed();
  const { comparisons, swaps = 0, shifts = 0 } = run.counters;
  const moves = variant === 'bubble' ? { label: 'Swaps', value: swaps } : { label: 'Shifts', value: shifts };
  step({
    line: 'print',
    phase: 'complete',
    title: `${LABELS[variant]} complete`,
    summary: 'Sorted by priority',
    explanation: q.isEmpty() ? 'The queue is empty, so there was nothing to sort.' : order === 'asc'
      ? `Every element is in processing order: ${named(q.peek())} would be served first. ENQUEUE and DEQUEUE can rely on this order.`
      : 'The array now runs from the lowest priority to the highest. This order is for reading only: DEQUEUE expects the highest priority at index 0, so the queue must be sorted ascending before it is used.',
    facts: [{ label: 'Comparisons', value: comparisons }, moves, { label: 'Sorting key', value: 'priority' }],
    result: { values: run.values() },
  });
  return run.finish();
}

/* The step that compares the priorities of two elements: "left op right?" */
function compare(run, step, { left, right, names, op, yes, no, verdicts, lines, status, relatedLines = [] }) {
  const result = op === '>' ? left.priority > right.priority : left.priority < right.priority;
  const cond = condition(`${left.priority} ${op} ${right.priority}`, result);
  run.count('comparisons');
  step({
    line: lines,
    relatedLines,
    cond,
    title: `Compare priorities ${left.priority} and ${right.priority}`,
    summary: `${cond.text} is ${result}`,
    explanation: `${named(left)} and ${named(right)}: ${result ? yes : no(left.priority === right.priority)}`,
    status: status ?? { [left.id]: 'comparing', [right.id]: 'comparing' },
    banner: {
      kind: 'compare', op: result ? op : OPPOSITE[op], tone: result ? 'swap' : 'info',
      left: { label: names[0], value: left.priority }, right: { label: names[1], value: right.priority }, verdict: verdicts[result ? 0 : 1],
    },
    facts: [{ label: 'Comparison', value: `${cond.text} is ${result}`, tone: cond.tone }],
  });
  return result;
}

/* ==================== Bubble: neighbours, largest key to the end ==================== */
function bubbleStates(setup, order) {
  let end = null; let j = null; let swapped = null;
  const { run, step, n } = start(setup, order, 'bubble', {
    hand: 0,
    intro: 'Each pass compares neighbours and swaps them if their priorities are in the wrong order.',
    view: (r, f) => ({
      vars: [{ label: 'end', value: end ?? '—' }, { label: 'j', value: j ?? '—' }, { label: 'swapped', value: String(swapped ?? '—') }],
      watch: [{ label: 'end', value: end ?? '—' }, { label: 'j', value: j ?? '—' }, { label: 'swapped', value: String(swapped ?? '—') }, watchCondition(f.cond)],
    }),
  });
  const { arr } = run.q;
  const op = order === 'asc' ? '>' : '<';
  for (end = n - 1; end > 0; end--) {
    swapped = false;
    j = null;
    run.count('passes');
    step({
      line: 'pass',
      title: `Pass ${n - end}`,
      summary: `end = ${end}, swapped = false`,
      explanation: `This pass compares the neighbours from index 0 to ${end}.${end < n - 1 ? ` Everything behind index ${end} is final.` : ''}`,
      facts: [{ label: 'end', value: end }, { label: 'Final elements', value: n - 1 - end }],
    });
    for (j = 0; j < end; j++) {
      const a = arr[j]; const b = arr[j + 1];
      const wrong = compare(run, step, {
        left: a, right: b, names: [`arr[${j}].priority`, `arr[${j + 1}].priority`], op, lines: 'compare', relatedLines: ['loop'], verdicts: ['swap', 'keep'],
        yes: 'wrong order, so they change places.',
        no: (equal) => (equal ? 'equal priorities are never swapped, so the one inserted first stays in front.' : 'already in the right order.'),
      });
      if (!wrong) continue;
      arr[j] = b; arr[j + 1] = a;
      swapped = true;
      run.count('swaps');
      step({
        line: 'swap',
        title: `Swap ${a.value} and ${b.value}`,
        summary: `swap(arr[${j}], arr[${j + 1}])`,
        explanation: `${named(b)} is now at index ${j}, ${named(a)} at index ${j + 1}. Value, priority and insertion order move together. swapped is true.`,
        status: { [a.id]: 'swapping', [b.id]: 'swapping' },
        facts: [{ label: 'Swaps', value: run.counters.swaps }, { label: 'swapped', value: 'true' }],
      });
    }
    j = null;
    (swapped ? [arr[end]] : run.q.elements()).forEach((el) => { run.status[el.id] = 'sorted'; });
    const cond = condition('!swapped', !swapped);
    step({
      line: 'break',
      cond,
      title: swapped ? `Index ${end} is final` : 'No swap: already sorted',
      summary: `swapped = ${swapped}`,
      explanation: swapped
        ? `${named(arr[end])} has reached its final place. The pass made a swap, so ${end > 1 ? 'another pass is needed' : 'the loop condition is checked again; only one element is left'}.`
        : 'Every neighbour was in the right order, so the whole array is sorted and the remaining passes are skipped.',
      facts: [{ label: 'swapped', value: String(swapped) }],
    });
    if (!swapped) break;
  }
  end = null;
  return complete(run, step, 'bubble', order);
}

/* ==================== Selection: first best element, then shift instead of swap ==================== */
function selectionStates(setup, order) {
  const extreme = order === 'asc' ? 'smallest' : 'largest';
  const op = order === 'asc' ? '<' : '>';
  let at = null; let best = null; let j = null;
  const chosen = (r) => r.held.chosen?.value ?? '—';
  const { run, step, n } = start(setup, order, 'selection', {
    hand: 1,
    intro: `Each pass finds the ${extreme} priority number that is left and moves its element to the end of the sorted part.`,
    view: (r, f) => ({
      vars: [{ label: 'start', value: at ?? '—' }, { label: 'j', value: j ?? '—' }, { label: 'best', value: best ?? '—' }, { label: 'chosen', value: chosen(r) }],
      watch: [{ label: 'start', value: at ?? '—' }, { label: 'j', value: j ?? '—' }, { label: 'best', value: best ?? '—' }, watchCondition(f.cond)],
    }),
  });
  const { q } = run;
  const { arr } = q;
  for (at = 0; at < n - 1; at++) {
    best = at;
    run.count('passes');
    run.status[arr[at].id] = 'selected';
    step({
      line: 'pass',
      title: `Pass ${at + 1}: start with ${arr[at].value}`,
      summary: `start = ${at}, best = ${at}`,
      explanation: `${at ? `The first ${plural(at, 'element')} ${at === 1 ? 'is' : 'are'} final. ` : ''}${named(arr[at])} is the best candidate until a ${extreme === 'smallest' ? 'smaller' : 'larger'} priority number appears.`,
      facts: [{ label: 'start', value: at }, { label: 'best', value: best }],
    });
    for (j = at + 1; j < n; j++) {
      const old = arr[best];
      const x = arr[j];
      const better = compare(run, step, {
        left: x, right: old, names: [`arr[${j}].priority`, `arr[${best}].priority`], op, lines: 'compare', relatedLines: ['loop'], verdicts: ['new best', 'keep'],
        yes: `${x.value} is the better candidate.`,
        no: (equal) => (equal ? `equal, so ${old.value} stays the best: it was inserted first.` : `${old.value} stays the best.`),
      });
      if (!better) continue;
      best = j;
      run.status[old.id] = 'default';
      run.status[x.id] = 'selected';
      step({
        line: 'better',
        title: `New best: index ${j}`,
        summary: `best = ${j}`,
        explanation: `best remembers index ${j}. ${named(x)} has the ${extreme} priority number so far.`,
        facts: [{ label: 'best', value: j }, { label: 'Priority', value: x.priority }],
      });
    }
    j = null;
    const el = arr[best];
    if (best === at) {
      run.status[el.id] = 'sorted';
      step({
        line: 'place',
        relatedLines: ['take', 'shift'],
        title: `${el.value} is already in place`,
        summary: `arr[${at}] stays ${el.value}`,
        explanation: `best equals start, so the shift loop does not run and ${named(el)} is stored back at index ${at}: its final place.`,
        facts: [{ label: 'Final index', value: at }],
      });
      continue;
    }
    run.held.chosen = el;
    arr[best] = null;
    step({
      line: 'take',
      title: `Take ${el.value} out`,
      summary: `chosen = arr[${best}] = ${el.value}`,
      explanation: `${named(el)} has the ${extreme} priority number that is left. It waits in chosen while the elements between start and best move back.`,
      facts: [{ label: 'chosen', value: el.value }, { label: 'From index', value: best }],
    });
    for (let k = best; k > at; k--) {
      const x = arr[k - 1];
      q.shift(k - 1, k);
      run.count('shifts');
      step({
        line: 'shift',
        title: `Shift ${x.value} one slot back`,
        summary: `arr[${k}] = arr[${k - 1}]`,
        explanation: `${named(x)} moves to index ${k}. Shifting instead of swapping keeps the unsorted elements in insertion order, which makes this selection sort stable.`,
        status: { [x.id]: 'moving' },
        facts: [{ label: 'Moved', value: `${x.value}: ${k - 1} → ${k}` }],
      });
    }
    arr[at] = el;
    delete run.held.chosen;
    run.status[el.id] = 'sorted';
    step({
      line: 'place',
      title: `Store ${el.value} at index ${at}`,
      summary: `arr[${at}] = ${el.value}`,
      explanation: `${named(el)} is final. The sorted part now has ${plural(at + 1, 'element')}.`,
      facts: [{ label: 'Final index', value: at }],
    });
  }
  at = null; best = null;
  return complete(run, step, 'selection', order);
}

/* ==================== Insertion: grow a sorted part at the front ==================== */
function insertionStates(setup, order) {
  const op = order === 'asc' ? '>' : '<';
  let i = null; let j = null;
  const key = (r) => r.held.key?.value ?? '—';
  const { run, step, n } = start(setup, order, 'insertion', {
    hand: 1,
    intro: 'Elements are taken one at a time and inserted into the sorted part in front of them, as ENQUEUE does.',
    view: (r, f) => ({
      vars: [{ label: 'i', value: i ?? '—' }, { label: 'j', value: j ?? '—' }, { label: 'key', value: key(r) }],
      watch: [{ label: 'i', value: i ?? '—' }, { label: 'j', value: j ?? '—' }, { label: 'key', value: key(r) }, watchCondition(f.cond)],
    }),
  });
  const { q } = run;
  const { arr } = q;
  if (n > 1) run.status[arr[0].id] = 'partial';
  for (i = 1; i < n; i++) {
    const el = arr[i];
    run.held.key = el;
    arr[i] = null;
    j = i - 1;
    run.count('passes');
    run.status[el.id] = 'selected';
    step({
      line: 'takeKey',
      relatedLines: ['pass'],
      title: `Take ${el.value}`,
      summary: `key = arr[${i}] = ${el.value}, j = ${j}`,
      explanation: `${named(el)} is the key. The ${plural(i, 'element')} in front of it ${i === 1 ? 'is' : 'are'} sorted among themselves. The search for its place starts at index ${j}.`,
      facts: [{ label: 'key', value: el.value }, { label: 'Priority', value: el.priority }],
    });
    for (;;) {
      if (j < 0) {
        const cond = condition('-1 >= 0', false);
        step({
          line: 'compare',
          cond,
          title: 'The start of the array',
          summary: `${cond.text} is false`,
          explanation: `j is -1: every sorted element belongs behind ${el.value}, so its place is index 0.`,
          facts: [{ label: 'Condition', value: `${cond.text} is false`, tone: cond.tone }],
        });
        break;
      }
      const x = arr[j];
      const moves = compare(run, step, {
        left: x, right: el, names: [`arr[${j}].priority`, 'key.priority'], op, lines: 'compare', verdicts: ['shift', 'place found'],
        yes: `${x.value} belongs behind the key.`,
        no: (equal) => (equal ? `equal, so ${x.value} stays in front: it was inserted first.` : `${x.value} stays in front, and the place is found.`),
      });
      if (!moves) break;
      q.shift(j, j + 1);
      j -= 1;
      run.count('shifts');
      step({
        line: 'shift',
        title: `Shift ${x.value} one slot back`,
        summary: `arr[${j + 2}] = arr[${j + 1}]`,
        explanation: `${named(x)} moves to index ${j + 2}. The open slot is now index ${j + 1}.`,
        status: { [x.id]: 'moving' },
        facts: [{ label: 'Moved', value: `${x.value}: ${j + 1} → ${j + 2}` }, { label: 'j', value: j }],
      });
    }
    arr[j + 1] = el;
    delete run.held.key;
    run.status[el.id] = 'partial';
    step({
      line: 'place',
      title: `Insert ${el.value} at index ${j + 1}`,
      summary: `arr[${j + 1}] = ${el.value}`,
      explanation: `${named(el)} is stored at index ${j + 1}. The first ${i + 1} elements are now in order.`,
      facts: [{ label: 'Index', value: j + 1 }, { label: 'Sorted so far', value: i + 1 }],
    });
  }
  i = null; j = null;
  return complete(run, step, 'insertion', order);
}

export const sortStates = (variant, setup, order) => ({ bubble: bubbleStates, selection: selectionStates, insertion: insertionStates }[variant])(setup, order);

/* ==================== Programs ==================== */
const CODE = {
  bubble: (op) => ({
    cpp: [
      ['void bubbleSort() {'],
      ['    int n = rear + 1;', 'init'],
      ['    for (int end = n - 1; end > 0; end--) {', 'pass'],
      ['        bool swapped = false;', 'pass'],
      ['        for (int j = 0; j < end; j++) {', 'loop'],
      [`            if (arr[j].priority ${op} arr[j + 1].priority) {`, 'compare'],
      ['                swap(arr[j], arr[j + 1]);', 'swap'],
      ['                swapped = true;', 'swap'],
      ['            }'],
      ['        }'],
      ['        if (!swapped) break;  // already in order', 'break'],
      ['    }'],
      ['}'],
    ],
    python: [
      ['def bubble_sort(self):'],
      ['    arr = self.arr'],
      ['    n = self.rear + 1', 'init'],
      ['    for end in range(n - 1, 0, -1):', 'pass'],
      ['        swapped = False', 'pass'],
      ['        for j in range(end):', 'loop'],
      [`            if arr[j].priority ${op} arr[j + 1].priority:`, 'compare'],
      ['                arr[j], arr[j + 1] = arr[j + 1], arr[j]', 'swap'],
      ['                swapped = True', 'swap'],
      ['        if not swapped:', 'break'],
      ['            break  # already in order', 'break'],
    ],
  }),
  selection: (_, op) => ({
    cpp: [
      ['void selectionSort() {'],
      ['    int n = rear + 1;', 'init'],
      ['    for (int start = 0; start < n - 1; start++) {', 'pass'],
      ['        int best = start;', 'pass'],
      ['        for (int j = start + 1; j < n; j++) {', 'loop'],
      [`            if (arr[j].priority ${op} arr[best].priority) {`, 'compare'],
      ['                best = j;', 'better'],
      ['            }'],
      ['        }'],
      ['        Element chosen = arr[best];', 'take'],
      ['        // Shift, do not swap: this keeps the sort stable'],
      ['        for (int k = best; k > start; k--) {', 'shift'],
      ['            arr[k] = arr[k - 1];', 'shift'],
      ['        }'],
      ['        arr[start] = chosen;', 'place'],
      ['    }'],
      ['}'],
    ],
    python: [
      ['def selection_sort(self):'],
      ['    arr = self.arr'],
      ['    n = self.rear + 1', 'init'],
      ['    for start in range(n - 1):', 'pass'],
      ['        best = start', 'pass'],
      ['        for j in range(start + 1, n):', 'loop'],
      [`            if arr[j].priority ${op} arr[best].priority:`, 'compare'],
      ['                best = j', 'better'],
      ['        chosen = arr[best]', 'take'],
      ['        # Shift, do not swap: this keeps the sort stable'],
      ['        for k in range(best, start, -1):', 'shift'],
      ['            arr[k] = arr[k - 1]', 'shift'],
      ['        arr[start] = chosen', 'place'],
    ],
  }),
  insertion: (op) => ({
    cpp: [
      ['void insertionSort() {'],
      ['    int n = rear + 1;', 'init'],
      ['    for (int i = 1; i < n; i++) {', 'pass'],
      ['        Element key = arr[i];', 'takeKey'],
      ['        int j = i - 1;', 'takeKey'],
      [`        while (j >= 0 && arr[j].priority ${op} key.priority) {`, 'compare'],
      ['            arr[j + 1] = arr[j];', 'shift'],
      ['            j--;', 'shift'],
      ['        }'],
      ['        arr[j + 1] = key;', 'place'],
      ['    }'],
      ['}'],
    ],
    python: [
      ['def insertion_sort(self):'],
      ['    arr = self.arr'],
      ['    n = self.rear + 1', 'init'],
      ['    for i in range(1, n):', 'pass'],
      ['        key = arr[i]', 'takeKey'],
      ['        j = i - 1', 'takeKey'],
      [`        while j >= 0 and arr[j].priority ${op} key.priority:`, 'compare'],
      ['            arr[j + 1] = arr[j]', 'shift'],
      ['            j -= 1', 'shift'],
      ['        arr[j + 1] = key', 'place'],
    ],
  }),
};

export function sortCode(variant, lang, setup, order) {
  const ops = order === 'asc' ? ['>', '<'] : ['<', '>'];
  const { cpp, python } = CODE[variant](...ops);
  const says = `sorts by priority, ${order === 'asc' ? `${MIN_PRIORITY} to ${MAX_PRIORITY}` : `${MAX_PRIORITY} to ${MIN_PRIORITY}`}`;
  return buildQueueProgram(PRIORITY, lang, { ...setup, arrival: true }, {
    uses: ['append'],
    code: {
      cpp: { member: [[`// Stable: ${says}`], ...cpp], main: [[`q.${variant}Sort();`, 'call'], ['q.print();', 'print']] },
      python: { member: [[`# Stable: ${says}`], ...python], main: [[`q.${variant}_sort()`, 'call'], ['q.print()', 'print']] },
    },
  });
}
