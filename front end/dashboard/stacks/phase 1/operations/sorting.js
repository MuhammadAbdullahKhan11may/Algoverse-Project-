/*
 * Bubble, selection and insertion sort for a stack. Only peek, push and pop are used, with
 * one auxiliary stack and one or two variables; no element is ever reached by its index.
 *
 * Ascending puts the smallest element at the bottom (index 0) and the largest on top, so
 * the array reads in ascending order. Descending is the reverse.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { StackRun, peekText, plural, topOf, watchCondition } from './StackRun.js';
import { buildStackProgram } from './stackProgram.js';

const OP = { asc: '<', desc: '>' };
const test = { asc: (a, b) => a < b, desc: (a, b) => a > b };

function start(values, order, variant, label, hand, view) {
  const run = new StackRun(values, view.capacity, { operation: 'sorting', variant, order, hand, codeCaption: `${label}, ${order === 'asc' ? 'ascending' : 'descending'}` }, view.fn);
  const n = values.length;
  run.step({
    line: 'build',
    title: label,
    summary: 'Ready',
    explanation: `${view.intro} ${order === 'asc' ? 'Ascending: the smallest value ends at the bottom and the largest on top.' : 'Descending: the largest value ends at the bottom and the smallest on top.'}`,
    facts: [{ label: 'Elements', value: n }, { label: 'Order', value: order === 'asc' ? 'ascending' : 'descending' }],
  });
  return run;
}

function complete(run, label, extra = []) {
  run.main.snapshot().items.forEach((el) => { run.status[el.id] = 'sorted'; });
  run.output = run.printed();
  const { comparisons, pushes, pops } = run.counters;
  run.step({
    line: 'print',
    phase: 'complete',
    title: `${label} complete`,
    summary: 'Stack sorted',
    explanation: `The original stack holds all its elements again, in order, and aux is empty. It took ${plural(comparisons, 'comparison')}, ${plural(pops, 'pop')} and ${pushes} push${pushes === 1 ? '' : 'es'}.`,
    facts: [{ label: 'Comparisons', value: comparisons }, ...extra, { label: 'Pops + pushes', value: pops + pushes }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

/* s.push(aux.pop()) until aux is empty */
function restoreAll(run, line, loop, why) {
  while (!run.aux.isEmpty()) {
    const el = run.move(run.aux, run.main);
    run.step({
      line,
      relatedLines: [loop],
      title: `Return ${el.value} to s`,
      summary: `s.push(aux.pop()) → ${el.value}`,
      explanation: `${el.value} goes from aux back to s, at index ${run.main.top}. ${run.aux.isEmpty() ? why : `${run.aux.size()} left on aux.`}`,
      status: { [el.id]: 'moving' },
      facts: [{ label: 'top of s', value: run.main.top }, { label: 'top of aux', value: run.aux.top }],
    });
  }
}

const compareBanner = (a, b, op, yes, no, result) => ({
  kind: 'compare', op: result ? op : op === '<' ? '≥' : '≤', tone: result ? 'swap' : 'info', left: a, right: b, verdict: result ? yes : no,
});

/* ==================== Bubble ==================== */
function bubbleStates(values, { capacity }, order) {
  let pass = null; let i = null; let swapped = null;
  const label = 'Bubble Sort';
  const run = start(values, order, 'bubble', label, 2, {
    capacity,
    intro: 'Each pass pops two neighbours, swaps them if they are in the wrong order, puts the upper one on aux and the lower one back. The element that belongs lowest sinks to the bottom.',
    fn: (r, f) => ({
      vars: [{ label: 'pass', value: pass ?? '—' }, { label: 'i', value: i ?? '—' }, { label: 'top', value: topOf(r.main) }, { label: 'aux top', value: topOf(r.aux) }, { label: 'swapped', value: String(swapped ?? '—') }],
      watch: [{ label: 'upper', value: r.held.upper?.value ?? '—' }, { label: 'lower', value: r.held.lower?.value ?? '—' }, { label: 'swapped', value: String(swapped ?? '—') }, watchCondition(f.cond)],
    }),
  });
  const n = values.length;
  const s = run.main;
  run.createAux();
  const aux = run.aux;
  run.step({ line: 'init', title: 'Create the auxiliary stack', summary: `n = ${n}`, explanation: `aux holds the upper elements during a pass. n = s.size() = ${n}${n < 2 ? ': fewer than two elements are already sorted, so no pass runs' : ''}.`, facts: [{ label: 'n', value: n }] });

  for (pass = 0; pass < n - 1; pass++) {
    swapped = false;
    i = null;
    run.count('passes');
    run.step({
      line: 'pass', relatedLines: ['swappedInit'], title: `Pass ${pass + 1}`, summary: `pass = ${pass}, swapped = false`,
      explanation: `Pass ${pass + 1} starts at the top. ${pass ? `The bottom ${plural(pass, 'element')} ${pass === 1 ? 'is' : 'are'} final, so` : 'All elements are unsorted, so'} it makes ${plural(n - 1 - pass, 'comparison')}.`,
      facts: [{ label: 'Pass', value: pass + 1 }, { label: 'Comparisons in this pass', value: n - 1 - pass }],
    });
    for (i = 0; i < n - 1 - pass; i++) {
      const up = run.popTo('upper', s);
      const low = run.popTo('lower', s);
      run.status[up.id] = 'comparing';
      run.status[low.id] = 'comparing';
      run.step({
        line: 'popPair', relatedLines: ['loop'], title: `Pop ${up.value} and ${low.value}`, summary: `upper = ${up.value}, lower = ${low.value}`,
        explanation: `The top two elements are popped into variables: upper = ${up.value} was on top, lower = ${low.value} was right below it.`,
        facts: [{ label: 'upper', value: up.value }, { label: 'lower', value: low.value }],
      });
      const wrong = test[order](up.value, low.value);
      run.count('comparisons');
      const cond = condition(`${up.value} ${OP[order]} ${low.value}`, wrong);
      run.step({
        line: 'compare', cond, title: `Compare ${up.value} and ${low.value}`, summary: `${cond.text} is ${wrong}${wrong ? ' → swap' : ''}`,
        explanation: wrong
          ? `${cond.text}: the ${order === 'asc' ? 'smaller' : 'larger'} value is above the ${order === 'asc' ? 'larger' : 'smaller'} one, which is the wrong order.`
          : `${cond.text} is false, so the two are already in the right order.`,
        banner: compareBanner({ label: 'upper', value: up.value }, { label: 'lower', value: low.value }, OP[order], 'swap', 'keep', wrong),
        facts: [{ label: 'Comparison', value: `${cond.text} is ${wrong}`, tone: cond.tone }],
      });
      if (wrong) {
        run.held = { upper: low, lower: up };
        swapped = true;
        run.count('swaps');
        run.step({
          line: 'swap', title: `Swap ${up.value} and ${low.value}`, summary: `upper = ${low.value}, lower = ${up.value}`,
          explanation: `The two variables exchange values: ${low.value} will go above ${up.value}. swapped = true, so another pass may be needed.`,
          status: { [up.id]: 'swapping', [low.id]: 'swapping' },
          banner: { kind: 'swap', tone: 'swap', left: { label: 'upper', value: up.value }, right: { label: 'lower', value: low.value }, verdict: 'exchange' },
          facts: [{ label: 'upper', value: low.value }, { label: 'lower', value: up.value }],
        });
      }
      const u = run.pushFrom('upper', aux);
      const l = run.pushFrom('lower', s);
      delete run.status[u.id];
      delete run.status[l.id];
      run.step({
        line: 'place', title: `${u.value} to aux, ${l.value} back to s`, summary: `aux.push(${u.value}), s.push(${l.value})`,
        explanation: `The upper value ${u.value} waits on aux. The lower value ${l.value} goes back on s, ready to be compared with the element below it.`,
        status: { [u.id]: 'moving', [l.id]: 'moving' },
        facts: [{ label: 'top of s', value: s.top }, { label: 'top of aux', value: aux.top }],
      });
    }
    i = null;
    run.status[s.peek().id] = 'sorted';
    restoreAll(run, 'restore', 'restoreLoop', `The pass is over and index ${pass} is final.`);
    const cond = condition('!swapped', !swapped);
    if (!swapped) {
      run.step({
        line: 'break', cond, title: 'No swap: stop early', summary: 'swapped is false → break',
        explanation: `Pass ${pass + 1} made no swap, so every neighbouring pair is in order and the stack is sorted.`,
        facts: [{ label: 'swapped', value: 'false', tone: 'is-false' }],
      });
      break;
    }
  }
  return complete(run, label, [{ label: 'Swaps', value: run.counters.swaps ?? 0 }, { label: 'Passes', value: run.counters.passes ?? 0 }]);
}

/* ==================== Selection ==================== */
function selectionStates(values, { capacity }, order) {
  let placed = null; let i = null;
  const best = order === 'asc' ? 'smallest' : 'largest';
  const label = 'Selection Sort';
  const run = start(values, order, 'selection', label, 2, {
    capacity,
    intro: `Each round pops all unsorted elements onto aux while a variable keeps the ${best} one. That one is pushed onto the sorted part at the bottom of s, then aux is emptied back on top of it.`,
    fn: (r, f) => ({
      vars: [{ label: 'placed', value: placed ?? '—' }, { label: 'i', value: i ?? '—' }, { label: 'top', value: topOf(r.main) }, { label: 'aux top', value: topOf(r.aux) }, { label: best, value: r.held[best]?.value ?? '—' }],
      watch: [{ label: best, value: r.held[best]?.value ?? '—' }, { label: 'value', value: r.held.value?.value ?? '—' }, { label: 'placed', value: placed ?? '—' }, watchCondition(f.cond)],
    }),
  });
  const n = values.length;
  const s = run.main;
  run.createAux();
  const aux = run.aux;
  run.step({ line: 'init', title: 'Create the auxiliary stack', summary: `n = ${n}`, explanation: `aux holds the elements that are not chosen in a round. n = s.size() = ${n}${n < 2 ? ': fewer than two elements are already sorted, so no round runs' : ''}.`, facts: [{ label: 'n', value: n }] });

  for (placed = 0; placed < n - 1; placed++) {
    i = null;
    run.count('rounds');
    let b = run.popTo(best, s);
    run.status[b.id] = 'selected';
    run.step({
      line: 'popBest', relatedLines: ['round'], title: `Round ${placed + 1}: start with ${b.value}`, summary: `${best} = ${b.value}`,
      explanation: `${b.value} is popped from the top and is the ${best} seen so far in this round. ${placed ? `The bottom ${plural(placed, 'element')} ${placed === 1 ? 'is' : 'are'} already final.` : ''}`.trim(),
      facts: [{ label: 'Round', value: placed + 1 }, { label: best, value: b.value }],
    });
    for (i = placed + 1; i < n; i++) {
      const el = run.popTo('value', s);
      run.status[el.id] = 'comparing';
      run.step({
        line: 'popValue', relatedLines: ['loop'], title: `Pop ${el.value}`, summary: `value = ${el.value}`,
        explanation: `The next unsorted element, ${el.value}, is popped so it can be compared with ${b.value}.`,
        facts: [{ label: 'value', value: el.value }, { label: best, value: b.value }],
      });
      const better = test[order](el.value, b.value);
      run.count('comparisons');
      const cond = condition(`${el.value} ${OP[order]} ${b.value}`, better);
      run.step({
        line: 'compare', cond, title: `Compare ${el.value} and ${b.value}`, summary: `${cond.text} is ${better}`,
        explanation: better ? `${el.value} is ${order === 'asc' ? 'smaller' : 'larger'} than ${b.value}, so it becomes the new ${best}.` : `${el.value} is not ${order === 'asc' ? 'smaller' : 'larger'} than ${b.value}, so ${b.value} stays the ${best}.`,
        banner: compareBanner({ label: 'value', value: el.value }, { label: best, value: b.value }, OP[order], `new ${best}`, 'keep', better),
        facts: [{ label: 'Comparison', value: `${cond.text} is ${better}`, tone: cond.tone }],
      });
      if (better) {
        const old = run.pushFrom(best, aux);
        delete run.status[old.id];
        run.held = { [best]: el };
        b = el;
        run.status[el.id] = 'selected';
        run.step({
          line: 'newBest', title: `${el.value} is the new ${best}`, summary: `aux.push(${old.value}), ${best} = ${el.value}`,
          explanation: `The old choice ${old.value} goes to aux and ${el.value} takes its place in the variable.`,
          status: { [old.id]: 'moving' },
          facts: [{ label: best, value: el.value }, { label: 'top of aux', value: aux.top }],
        });
      } else {
        run.pushFrom('value', aux);
        delete run.status[el.id];
        run.step({
          line: 'keep', title: `Move ${el.value} to aux`, summary: `aux.push(${el.value})`,
          explanation: `${el.value} is not chosen in this round and waits on aux.`,
          status: { [el.id]: 'moving' },
          facts: [{ label: best, value: b.value }, { label: 'top of aux', value: aux.top }],
        });
      }
    }
    i = null;
    run.pushFrom(best, s);
    run.status[b.id] = 'sorted';
    run.step({
      line: 'place', title: `Place ${b.value} at index ${placed}`, summary: `s.push(${b.value})`,
      explanation: `${b.value} is the ${best} unsorted element. ${placed ? `s holds only the ${plural(placed, 'final element')}, so` : 's is empty, so'} the push puts it at index ${placed}, its final place.`,
      facts: [{ label: 'Final index', value: placed }, { label: 'top of s', value: s.top }],
    });
    restoreAll(run, 'restore', 'restoreLoop', `The round is over: ${plural(placed + 1, 'element')} at the bottom ${placed === 0 ? 'is' : 'are'} final.`);
  }
  return complete(run, label, [{ label: 'Rounds', value: run.counters.rounds ?? 0 }]);
}

/* ==================== Insertion ==================== */
function insertionStates(values, { capacity }, order) {
  let moved = null;
  const label = 'Insertion Sort';
  const run = start(values, order, 'insertion', label, 1, {
    capacity,
    intro: `aux is kept sorted with its ${order === 'asc' ? 'smallest' : 'largest'} element on top. Each element popped from s is inserted into aux; the elements above its place step aside onto s for a moment. Emptying aux into s at the end reverses it into the final order.`,
    fn: (r, f) => ({
      vars: [{ label: 'key', value: r.held.key?.value ?? '—' }, { label: 'moved', value: moved ?? '—' }, { label: 'top', value: topOf(r.main) }, { label: 'aux top', value: topOf(r.aux) }],
      watch: [{ label: 'key', value: r.held.key?.value ?? '—' }, { label: 'aux.peek()', value: peekText(r.aux) }, { label: 'moved', value: moved ?? '—' }, watchCondition(f.cond)],
    }),
  });
  const n = values.length;
  const s = run.main;
  run.createAux();
  const aux = run.aux;
  run.step({ line: 'init', title: 'Create the auxiliary stack', summary: 'aux is empty', explanation: 'aux will hold the sorted part. It is empty, so it is sorted already.', facts: [{ label: 'Elements to insert', value: n }] });

  while (!s.isEmpty()) {
    const key = run.popTo('key', s);
    moved = 0;
    run.status[key.id] = 'selected';
    run.step({
      line: 'popKey', relatedLines: ['loop'], title: `Take ${key.value}`, summary: `key = ${key.value}, moved = 0`,
      explanation: `key = ${key.value} is popped from s. Next: find its place in the ${plural(aux.size(), 'sorted element')} on aux.`,
      facts: [{ label: 'key', value: key.value }, { label: 'Sorted so far', value: aux.size() }],
    });
    while (!aux.isEmpty()) {
      const el = aux.peek();
      const shift = test[order](el.value, key.value);
      run.count('comparisons');
      const cond = condition(`${el.value} ${OP[order]} ${key.value}`, shift);
      run.step({
        line: 'compare', cond, title: `Compare ${el.value} and ${key.value}`, summary: `${cond.text} is ${shift}`,
        explanation: shift ? `The top of aux, ${el.value}, belongs above ${key.value}, so it has to step aside.` : `${el.value} belongs below ${key.value} (or is equal), so key goes on top of it.`,
        status: { [el.id]: 'comparing' },
        banner: compareBanner({ label: 'aux.peek()', value: el.value }, { label: 'key', value: key.value }, OP[order], 'move aside', 'place found', shift),
        facts: [{ label: 'Comparison', value: `${cond.text} is ${shift}`, tone: cond.tone }],
      });
      if (!shift) break;
      run.move(aux, s);
      moved += 1;
      run.step({
        line: 'aside', title: `Move ${el.value} aside`, summary: `s.push(aux.pop()) → ${el.value}`,
        explanation: `${el.value} waits on top of s. moved = ${moved} remembers how many elements must return. ${aux.isEmpty() ? 'aux is empty, so key goes to its bottom.' : ''}`.trim(),
        status: { [el.id]: 'moving' },
        facts: [{ label: 'moved', value: moved }, { label: 'top of aux', value: aux.top }],
      });
    }
    run.pushFrom('key', aux);
    run.status[key.id] = 'partial';
    run.step({
      line: 'place', title: `Insert ${key.value} into aux`, summary: `aux.push(${key.value})`,
      explanation: `${key.value} is pushed onto aux at index ${aux.top}. ${moved ? `${plural(moved, 'element')} still ${moved === 1 ? 'has' : 'have'} to return on top of it.` : 'Nothing was moved aside.'}`,
      status: { [key.id]: 'inserted' },
      facts: [{ label: 'Index on aux', value: aux.top }, { label: 'moved', value: moved }],
    });
    while (moved > 0) {
      const el = run.move(s, aux);
      moved -= 1;
      run.step({
        line: 'back', relatedLines: ['backLoop'], title: `Return ${el.value} to aux`, summary: `aux.push(s.pop()) → ${el.value}`,
        explanation: `${el.value} goes back on top of aux. ${moved ? `${moved} more to return.` : `aux is sorted again, with ${plural(aux.size(), 'element')}.`}`,
        status: { [el.id]: 'moving' },
        facts: [{ label: 'moved', value: moved }, { label: 'top of aux', value: aux.top }],
      });
    }
  }
  moved = null;
  restoreAll(run, 'restore', 'restoreLoop', 'aux is empty and s is sorted.');
  return complete(run, label);
}

/* ==================== Code ==================== */
const CPP_MAIN = (fn) => [[`${fn}(s);`, 'call'], ['s.print();', 'print']];
const PY_MAIN = (fn) => [[`${fn}(s)`, 'call'], ['s.print()', 'print']];
const CPP_RESTORE = (indent, note) => [
  [`${indent}while (!aux.isEmpty()) {`, 'restoreLoop'],
  [`${indent}    s.push(aux.pop());${note ? `  // ${note}` : ''}`, 'restore'],
  [`${indent}}`],
];
const PY_RESTORE = (indent, note) => [
  [`${indent}while not aux.is_empty():`, 'restoreLoop'],
  [`${indent}    s.push(aux.pop())${note ? `  # ${note}` : ''}`, 'restore'],
];
const goal = (order) => (order === 'asc' ? 'smallest at the bottom, largest on top' : 'largest at the bottom, smallest on top');

const CODE = {
  bubble: (order) => ({
    cpp: {
      functions: [
        [`// Sorts s: ${goal(order)}`],
        ['void bubbleSort(ArrayStack& s) {'],
        ['    ArrayStack aux;  // holds the upper elements during a pass', 'init'],
        ['    int n = s.size();', 'init'],
        ['    for (int pass = 0; pass < n - 1; pass++) {', 'pass'],
        ['        bool swapped = false;', 'swappedInit'],
        ['        for (int i = 0; i < n - 1 - pass; i++) {', 'loop'],
        ['            int upper = s.pop();', 'popPair'],
        ['            int lower = s.pop();', 'popPair'],
        [`            if (upper ${OP[order]} lower) {`, 'compare'],
        ['                int temp = upper;  // wrong order: swap', 'swap'],
        ['                upper = lower;', 'swap'],
        ['                lower = temp;', 'swap'],
        ['                swapped = true;', 'swap'],
        ['            }'],
        ['            aux.push(upper);', 'place'],
        ['            s.push(lower);  // compared again with the next one', 'place'],
        ['        }'],
        ...CPP_RESTORE('        '),
        ['        if (!swapped) break;  // already sorted', 'break'],
        ['    }'],
        ['}'],
      ],
      main: CPP_MAIN('bubbleSort'),
    },
    python: {
      functions: [
        [`# Sorts s: ${goal(order)}`],
        ['def bubble_sort(s):'],
        ['    aux = ArrayStack()  # holds the upper elements during a pass', 'init'],
        ['    n = s.size()', 'init'],
        ['    for pass_no in range(n - 1):', 'pass'],
        ['        swapped = False', 'swappedInit'],
        ['        for i in range(n - 1 - pass_no):', 'loop'],
        ['            upper = s.pop()', 'popPair'],
        ['            lower = s.pop()', 'popPair'],
        [`            if upper ${OP[order]} lower:`, 'compare'],
        ['                upper, lower = lower, upper  # wrong order: swap', 'swap'],
        ['                swapped = True', 'swap'],
        ['            aux.push(upper)', 'place'],
        ['            s.push(lower)  # compared again with the next one', 'place'],
        ...PY_RESTORE('        '),
        ['        if not swapped:', 'break'],
        ['            break  # already sorted', 'break'],
      ],
      main: PY_MAIN('bubble_sort'),
    },
  }),
  selection: (order) => {
    const best = order === 'asc' ? 'smallest' : 'largest';
    return {
      cpp: {
        functions: [
          [`// Sorts s: ${goal(order)}`],
          ['void selectionSort(ArrayStack& s) {'],
          ['    ArrayStack aux;  // holds the elements that are not chosen', 'init'],
          ['    int n = s.size();', 'init'],
          ['    for (int placed = 0; placed < n - 1; placed++) {', 'round'],
          [`        int ${best} = s.pop();`, 'popBest'],
          ['        for (int i = placed + 1; i < n; i++) {', 'loop'],
          ['            int value = s.pop();', 'popValue'],
          [`            if (value ${OP[order]} ${best}) {`, 'compare'],
          [`                aux.push(${best});`, 'newBest'],
          [`                ${best} = value;`, 'newBest'],
          ['            } else {'],
          ['                aux.push(value);', 'keep'],
          ['            }'],
          ['        }'],
          [`        s.push(${best});  // its final place`, 'place'],
          ...CPP_RESTORE('        '),
          ['    }'],
          ['}'],
        ],
        main: CPP_MAIN('selectionSort'),
      },
      python: {
        functions: [
          [`# Sorts s: ${goal(order)}`],
          ['def selection_sort(s):'],
          ['    aux = ArrayStack()  # holds the elements that are not chosen', 'init'],
          ['    n = s.size()', 'init'],
          ['    for placed in range(n - 1):', 'round'],
          [`        ${best} = s.pop()`, 'popBest'],
          ['        for i in range(placed + 1, n):', 'loop'],
          ['            value = s.pop()', 'popValue'],
          [`            if value ${OP[order]} ${best}:`, 'compare'],
          [`                aux.push(${best})`, 'newBest'],
          [`                ${best} = value`, 'newBest'],
          ['            else:'],
          ['                aux.push(value)', 'keep'],
          [`        s.push(${best})  # its final place`, 'place'],
          ...PY_RESTORE('        '),
        ],
        main: PY_MAIN('selection_sort'),
      },
    };
  },
  insertion: (order) => ({
    cpp: {
      functions: [
        [`// Sorts s: ${goal(order)}`],
        ['void insertionSort(ArrayStack& s) {'],
        [`    ArrayStack aux;  // sorted part, ${order === 'asc' ? 'smallest' : 'largest'} on top`, 'init'],
        ['    while (!s.isEmpty()) {', 'loop'],
        ['        int key = s.pop();', 'popKey'],
        ['        int moved = 0;', 'popKey'],
        [`        while (!aux.isEmpty() && aux.peek() ${OP[order]} key) {`, 'compare'],
        ['            s.push(aux.pop());  // step aside', 'aside'],
        ['            moved++;', 'aside'],
        ['        }'],
        ['        aux.push(key);', 'place'],
        ['        while (moved > 0) {', 'backLoop'],
        ['            aux.push(s.pop());  // return', 'back'],
        ['            moved--;', 'back'],
        ['        }'],
        ['    }'],
        ...CPP_RESTORE('    ', 'reverses aux into s'),
        ['}'],
      ],
      main: CPP_MAIN('insertionSort'),
    },
    python: {
      functions: [
        [`# Sorts s: ${goal(order)}`],
        ['def insertion_sort(s):'],
        [`    aux = ArrayStack()  # sorted part, ${order === 'asc' ? 'smallest' : 'largest'} on top`, 'init'],
        ['    while not s.is_empty():', 'loop'],
        ['        key = s.pop()', 'popKey'],
        ['        moved = 0', 'popKey'],
        [`        while not aux.is_empty() and aux.peek() ${OP[order]} key:`, 'compare'],
        ['            s.push(aux.pop())  # step aside', 'aside'],
        ['            moved += 1', 'aside'],
        ['        aux.push(key)', 'place'],
        ['        while moved > 0:', 'backLoop'],
        ['            aux.push(s.pop())  # return', 'back'],
        ['            moved -= 1', 'back'],
        ...PY_RESTORE('    ', 'reverses aux into s'),
      ],
      main: PY_MAIN('insertion_sort'),
    },
  }),
};

export const SORT_STATES = { bubble: bubbleStates, selection: selectionStates, insertion: insertionStates };
export const sortCode = (variant, lang, values, { capacity }, order) => buildStackProgram(lang, { values, capacity, code: CODE[variant](order) });
