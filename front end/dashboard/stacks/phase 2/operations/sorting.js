/*
 * Bubble and insertion sort for a linked stack (merge sort is in merging.js). They use only
 * peek, push and pop with one auxiliary stack; bubble sort also asks for the size once.
 *
 * Ascending puts the smallest value at the bottom and the largest on top, as in Phase 1.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { peekText } from '../../phase 1/operations/StackRun.js';
import { LinkedRun, plural, topText, watchCondition } from './LinkedRun.js';
import { CPP_PRINT, PYTHON_PRINT, buildLinkedProgram } from './linkedProgram.js';
import { MERGE_SORT_CLASS, mergeStates } from './merging.js';

const OP = { asc: '<', desc: '>' };
const test = { asc: (a, b) => a < b, desc: (a, b) => a > b };
export const orderText = (order) => (order === 'asc'
  ? 'Ascending: the smallest value ends at the bottom and the largest on top.'
  : 'Descending: the largest value ends at the bottom and the smallest on top.');

function start(values, order, variant, label, { hand, intro, view }) {
  const run = new LinkedRun(values, { operation: 'sorting', variant, order, hand, codeCaption: `${label}, ${order === 'asc' ? 'ascending' : 'descending'}` }, view);
  run.step({
    line: 'build',
    title: label,
    summary: 'Ready',
    explanation: `${intro} ${orderText(order)}`,
    facts: [{ label: 'Nodes', value: values.length }, { label: 'Order', value: order === 'asc' ? 'ascending' : 'descending' }],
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
    explanation: `The original stack holds all its values again, in order, and aux is empty. It took ${plural(comparisons, 'comparison')}, ${plural(pops, 'pop')} and ${pushes} push${pushes === 1 ? '' : 'es'}: every pop freed a node and every push created one.`,
    facts: [{ label: 'Comparisons', value: comparisons }, ...extra, { label: 'Nodes created and freed', value: pushes }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

const tops = (run) => [{ label: 'top of s', value: topText(run.main) }, { label: 'top of aux', value: topText(run.aux) }];

/* s.push(aux.pop()) until aux is empty */
function restoreAll(run, why) {
  while (!run.aux.isEmpty()) {
    const el = run.move(run.aux, run.main);
    run.step({
      line: 'restore',
      relatedLines: ['restoreLoop'],
      title: `Return ${el.value} to s`,
      summary: `s.push(aux.pop()) → ${el.value}`,
      explanation: `${el.value} leaves aux and gets a new node on top of s. ${run.aux.isEmpty() ? why : `${run.aux.size()} left on aux.`}`,
      status: { [el.id]: 'moving' },
      facts: tops(run),
    });
  }
}

const compareBanner = (a, b, op, yes, no, result) => ({
  kind: 'compare', op: result ? op : op === '<' ? '≥' : '≤', tone: result ? 'swap' : 'info', left: a, right: b, verdict: result ? yes : no,
});

/* ==================== Bubble ==================== */
function bubbleStates(values, _params, order) {
  let left = null; let swapped = null;
  const label = 'Bubble Sort';
  const small = order === 'asc' ? 'smaller' : 'larger';
  const run = start(values, order, 'bubble', label, {
    hand: 2,
    intro: `Each pass carries one value down the stack in a variable. It is compared with the value below it; the ${small} of the two is carried on and the other goes to aux. The carried value ends at the bottom, in its final place.`,
    view: (r, f) => ({
      vars: [{ label: 'left', value: left ?? '—' }, { label: 'carry', value: r.held.carry?.value ?? '—' }, { label: 'top', value: topText(r.main) }, { label: 'aux top', value: topText(r.aux) }, { label: 'swapped', value: String(swapped ?? '—') }],
      watch: [{ label: 'carry', value: r.held.carry?.value ?? '—' }, { label: 'below', value: r.held.below?.value ?? '—' }, { label: 'swapped', value: String(swapped ?? '—') }, watchCondition(f.cond)],
    }),
  });
  const s = run.main;
  run.createAux();
  const { aux } = run;
  const n = s.size();
  run.step({
    line: 'init', title: 'Create the auxiliary stack', summary: `n = ${n}`,
    explanation: `aux holds the values that were already passed. A linked stack stores no counter, so size() follows the links once and counts ${plural(n, 'node')}${n < 2 ? ': fewer than two are already sorted, so no pass runs' : ''}.`,
    facts: [{ label: 'n', value: n }],
  });

  for (left = n - 1; left > 0; left--) {
    const done = n - 1 - left;
    swapped = false;
    run.count('passes');
    const first = run.popTo('carry', s);
    run.status[first.id] = 'selected';
    run.step({
      line: 'popCarry', relatedLines: ['pass'], title: `Pass ${done + 1}: carry ${first.value}`, summary: `carry = ${first.value}, swapped = false`,
      explanation: `${first.value} is popped from the top (its node is freed) and carried down. ${done ? `The bottom ${plural(done, 'value')} ${done === 1 ? 'is' : 'are'} final, so` : 'All values are unsorted, so'} this pass makes ${plural(left, 'comparison')}.`,
      facts: [{ label: 'Pass', value: done + 1 }, { label: 'Comparisons in this pass', value: left }],
    });
    for (let i = 0; i < left; i++) {
      const below = run.popTo('below', s);
      const { carry } = run.held;
      const wrong = test[order](carry.value, below.value);
      run.count('comparisons');
      const cond = condition(`${carry.value} ${OP[order]} ${below.value}`, wrong);
      run.step({
        line: 'compare', relatedLines: ['popBelow', 'loop'], cond, title: `Compare ${carry.value} and ${below.value}`, summary: `${cond.text} is ${wrong}${wrong ? ' → swap' : ''}`,
        explanation: wrong
          ? `${below.value} is popped: it was directly below ${carry.value}. ${cond.text}, so the ${small} value is above the ${order === 'asc' ? 'larger' : 'smaller'} one: wrong order.`
          : `${below.value} is popped: it was directly below ${carry.value}. ${cond.text} is false, so these neighbours are already in order.`,
        status: { [carry.id]: 'comparing', [below.id]: 'comparing' },
        banner: compareBanner({ label: 'carry', value: carry.value }, { label: 'below', value: below.value }, OP[order], 'swap', 'keep', wrong),
        facts: [{ label: 'Comparison', value: `${cond.text} is ${wrong}`, tone: cond.tone }],
      });
      if (wrong) {
        run.pushFrom('below', aux);
        swapped = true;
        run.count('swaps');
        run.step({
          line: 'swap', title: `Swap: ${carry.value} sinks past ${below.value}`, summary: `aux.push(${below.value}), swapped = true`,
          explanation: `${below.value} goes to aux first, so it will end above ${carry.value}: the neighbours have changed places. ${carry.value} is carried further down.`,
          status: { [below.id]: 'swapping', [carry.id]: 'swapping' },
          facts: [{ label: 'carry', value: carry.value }, { label: 'top of aux', value: topText(aux) }],
        });
      } else {
        run.pushFrom('carry', aux);
        run.held = { carry: below };
        delete run.status[carry.id];
        run.status[below.id] = 'selected';
        run.step({
          line: 'keep', title: `${carry.value} to aux, carry ${below.value}`, summary: `aux.push(${carry.value}), carry = ${below.value}`,
          explanation: `${carry.value} stays above ${below.value}, so it goes to aux. ${below.value} is the ${small} (or equal) value and is carried down from here.`,
          status: { [carry.id]: 'moving' },
          facts: [{ label: 'carry', value: below.value }, { label: 'top of aux', value: topText(aux) }],
        });
      }
    }
    const last = run.pushFrom('carry', s);
    run.status[last.id] = 'sorted';
    run.step({
      line: 'place', title: `Place ${last.value}`, summary: `s.push(${last.value})`,
      explanation: `${last.value} is the ${order === 'asc' ? 'smallest' : 'largest'} unsorted value. ${done ? `s holds only the ${plural(done, 'final value')}, so it lands directly above them` : 's is empty, so it lands at the bottom'}: its final place.`,
      facts: [{ label: 'Final values', value: done + 1 }, { label: 'top of s', value: topText(s) }],
    });
    restoreAll(run, `Pass ${done + 1} is over.`);
    if (!swapped) {
      run.step({
        line: 'break', cond: condition('!swapped', true), title: 'No swap: stop early', summary: 'swapped is false → break',
        explanation: `Pass ${done + 1} made no swap, so every neighbouring pair is in order and the stack is sorted.`,
        facts: [{ label: 'swapped', value: 'false', tone: 'is-false' }],
      });
      break;
    }
  }
  return complete(run, label, [{ label: 'Swaps', value: run.counters.swaps ?? 0 }, { label: 'Passes', value: run.counters.passes ?? 0 }]);
}

/* ==================== Insertion ==================== */
function insertionStates(values, _params, order) {
  let moved = null;
  const label = 'Insertion Sort';
  const run = start(values, order, 'insertion', label, {
    hand: 1,
    intro: `aux is kept sorted with its ${order === 'asc' ? 'smallest' : 'largest'} value on top. Each value popped from s is inserted into aux; the values above its place step aside onto s for a moment. Emptying aux into s at the end reverses it into the final order.`,
    view: (r, f) => ({
      vars: [{ label: 'key', value: r.held.key?.value ?? '—' }, { label: 'moved', value: moved ?? '—' }, { label: 'top', value: topText(r.main) }, { label: 'aux top', value: topText(r.aux) }],
      watch: [{ label: 'key', value: r.held.key?.value ?? '—' }, { label: 'aux.peek()', value: peekText(r.aux) }, { label: 'moved', value: moved ?? '—' }, watchCondition(f.cond)],
    }),
  });
  const s = run.main;
  run.createAux();
  const { aux } = run;
  run.step({ line: 'init', title: 'Create the auxiliary stack', summary: 'aux is empty', explanation: 'aux is a second linked stack for the sorted part. It is empty, so it is sorted already.', facts: [{ label: 'Values to insert', value: values.length }] });

  while (!s.isEmpty()) {
    const key = run.popTo('key', s);
    moved = 0;
    run.status[key.id] = 'selected';
    run.step({
      line: 'popKey', relatedLines: ['loop'], title: `Take ${key.value}`, summary: `key = ${key.value}, moved = 0`,
      explanation: `${key.value} is popped from s into key and its node is freed. Next: find its place among the ${plural(aux.size(), 'sorted value')} on aux.`,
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
        explanation: `${el.value} waits on top of s. moved = ${moved} remembers how many values must return. ${aux.isEmpty() ? 'aux is empty, so key becomes its bottom node.' : ''}`.trim(),
        status: { [el.id]: 'moving' },
        facts: [{ label: 'moved', value: moved }, { label: 'top of aux', value: topText(aux) }],
      });
    }
    run.pushFrom('key', aux);
    run.status[key.id] = 'partial';
    run.step({
      line: 'place', title: `Insert ${key.value} into aux`, summary: `aux.push(${key.value})`,
      explanation: `A new node for ${key.value} becomes the top of aux. ${moved ? `${plural(moved, 'value')} still ${moved === 1 ? 'has' : 'have'} to return on top of it.` : 'Nothing was moved aside.'}`,
      status: { [key.id]: 'inserted' },
      facts: [{ label: 'top of aux', value: topText(aux) }, { label: 'moved', value: moved }],
    });
    while (moved > 0) {
      const el = run.move(s, aux);
      moved -= 1;
      run.step({
        line: 'back', relatedLines: ['backLoop'], title: `Return ${el.value} to aux`, summary: `aux.push(s.pop()) → ${el.value}`,
        explanation: `${el.value} goes back on top of aux. ${moved ? `${moved} more to return.` : `aux is sorted again, with ${plural(aux.size(), 'value')}.`}`,
        status: { [el.id]: 'moving' },
        facts: [{ label: 'moved', value: moved }, { label: 'top of aux', value: topText(aux) }],
      });
    }
  }
  moved = null;
  restoreAll(run, 'aux is empty and s is sorted.');
  return complete(run, label);
}

/* ==================== Code ==================== */
const goal = (order) => (order === 'asc' ? 'smallest at the bottom, largest on top' : 'largest at the bottom, smallest on top');
const main = (cppCall, pyCall) => ({ cpp: [[cppCall, 'call'], ['s.print();', 'print']], python: [[pyCall, 'call'], ['s.print()', 'print']] });

const CODE = {
  bubble: (order) => {
    const m = main('bubbleSort(s);', 'bubble_sort(s)');
    return {
      cpp: {
        functions: [
          [`// Sorts s: ${goal(order)}`],
          ['void bubbleSort(LinkedStack& s) {'],
          ['    LinkedStack aux;  // holds the values already passed', 'init'],
          ['    int n = s.size();', 'init'],
          ['    for (int left = n - 1; left > 0; left--) {', 'pass'],
          ['        bool swapped = false;', 'popCarry'],
          ['        int carry = s.pop();', 'popCarry'],
          ['        for (int i = 0; i < left; i++) {', 'loop'],
          ['            int below = s.pop();', 'popBelow'],
          [`            if (carry ${OP[order]} below) {  // wrong order`, 'compare'],
          ['                aux.push(below);  // carry sinks past it', 'swap'],
          ['                swapped = true;', 'swap'],
          ['            } else {'],
          ['                aux.push(carry);', 'keep'],
          ['                carry = below;', 'keep'],
          ['            }'],
          ['        }'],
          ['        s.push(carry);  // its final place', 'place'],
          ['        while (!aux.isEmpty()) {', 'restoreLoop'],
          ['            s.push(aux.pop());', 'restore'],
          ['        }'],
          ['        if (!swapped) break;  // already sorted', 'break'],
          ['    }'],
          ['}'],
        ],
        main: m.cpp,
      },
      python: {
        functions: [
          [`# Sorts s: ${goal(order)}`],
          ['def bubble_sort(s):'],
          ['    aux = LinkedStack()  # holds the values already passed', 'init'],
          ['    n = s.size()', 'init'],
          ['    for left in range(n - 1, 0, -1):', 'pass'],
          ['        swapped = False', 'popCarry'],
          ['        carry = s.pop()', 'popCarry'],
          ['        for i in range(left):', 'loop'],
          ['            below = s.pop()', 'popBelow'],
          [`            if carry ${OP[order]} below:  # wrong order`, 'compare'],
          ['                aux.push(below)  # carry sinks past it', 'swap'],
          ['                swapped = True', 'swap'],
          ['            else:'],
          ['                aux.push(carry)', 'keep'],
          ['                carry = below', 'keep'],
          ['        s.push(carry)  # its final place', 'place'],
          ['        while not aux.is_empty():', 'restoreLoop'],
          ['            s.push(aux.pop())', 'restore'],
          ['        if not swapped:', 'break'],
          ['            break  # already sorted', 'break'],
        ],
        main: m.python,
      },
    };
  },
  insertion: (order) => {
    const m = main('insertionSort(s);', 'insertion_sort(s)');
    const top = order === 'asc' ? 'smallest' : 'largest';
    return {
      cpp: {
        functions: [
          [`// Sorts s: ${goal(order)}`],
          ['void insertionSort(LinkedStack& s) {'],
          [`    LinkedStack aux;  // sorted part, ${top} on top`, 'init'],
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
          ['    while (!aux.isEmpty()) {', 'restoreLoop'],
          ['        s.push(aux.pop());  // reverses aux into s', 'restore'],
          ['    }'],
          ['}'],
        ],
        main: m.cpp,
      },
      python: {
        functions: [
          [`# Sorts s: ${goal(order)}`],
          ['def insertion_sort(s):'],
          [`    aux = LinkedStack()  # sorted part, ${top} on top`, 'init'],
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
          ['    while not aux.is_empty():', 'restoreLoop'],
          ['        s.push(aux.pop())  # reverses aux into s', 'restore'],
        ],
        main: m.python,
      },
    };
  },
  merge: () => {
    const m = main('s.sort();', 's.sort()');
    return { cpp: { main: m.cpp }, python: { main: m.python } };
  },
};

export const SORT_STATES = { bubble: bubbleStates, insertion: insertionStates, merge: mergeStates };

/* Bubble sort needs the number of nodes; the stack stores no counter. */
const SIZE = {
  cpp: [
    ['    int size() const {  // walks all links: O(n)'],
    ['        int n = 0;'],
    ['        for (Node* node = top; node != nullptr; node = node->next) n++;'],
    ['        return n;'],
    ['    }'],
  ],
  python: [
    ['    def size(self):  # walks all links: O(n)'],
    ['        n = 0'],
    ['        node = self.top'],
    ['        while node is not None:'],
    ['            n += 1'],
    ['            node = node.next'],
    ['        return n'],
  ],
};

export const sortCode = (variant, lang, values, _params, order) => {
  const members = { merge: MERGE_SORT_CLASS(order), bubble: SIZE }[variant];
  return buildLinkedProgram(lang, {
    values,
    code: CODE[variant](order),
    extra: members && { cpp: [...CPP_PRINT, [''], ...members.cpp], python: [...PYTHON_PRINT, [''], ...members.python] },
  });
};
