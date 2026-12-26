/*
 * Bubble, selection and insertion sort for a queue, written only with enqueue, dequeue,
 * peek, peekRear, isEmpty and size. No element is reached by its index, so the same code
 * works for every array-based queue type.
 *
 * Elements pass through auxiliary queues instead of rotating in place (dequeue, then enqueue
 * the same element): rotating would overflow a linear queue whose REAR is in the last slot.
 * Every pass empties a queue before it is filled again, so n slots are always enough.
 *
 * Ascending puts the smallest element at FRONT, so it is served first. Descending is the reverse.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, plural, sizeText, watchCondition } from '../execution/QueueRun.js';
import { buildQueueProgram } from '../execution/queueProgram.js';

const LABELS = { bubble: 'Bubble Sort', selection: 'Selection Sort', insertion: 'Insertion Sort' };
const orderName = (order) => (order === 'asc' ? 'ascending' : 'descending');

function start(adapter, setup, order, variant, { helpers, hand, intro, view }) {
  const run = new QueueRun(adapter, setup, { operation: 'sorting', variant, order, helpers, hand, codeCaption: `${LABELS[variant]}, ${orderName(order)}` }, view);
  run.step({
    line: 'build',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: `${intro} ${order === 'asc' ? 'Ascending: the smallest value ends at FRONT and the largest at REAR.' : 'Descending: the largest value ends at FRONT and the smallest at REAR.'}`,
    facts: [{ label: 'Elements', value: setup.values.length }, { label: 'Order', value: orderName(order) }],
  });
  return run;
}

function complete(run, variant, extra = []) {
  run.q.elements().forEach((el) => { run.status[el.id] = 'sorted'; });
  run.output = run.printed();
  const { comparisons, enqueues, dequeues } = run.counters;
  run.step({
    line: 'print',
    phase: 'complete',
    title: `${LABELS[variant]} complete`,
    summary: 'Queue sorted',
    explanation: `The original queue holds all its elements again, in order. It took ${plural(comparisons, 'comparison')}, ${plural(dequeues, 'dequeue')} and ${plural(enqueues, 'enqueue')}.`,
    facts: [{ label: 'Comparisons', value: comparisons }, ...extra, { label: 'Dequeues + enqueues', value: enqueues + dequeues }],
    result: { values: run.values() },
  });
  return run.finish();
}

/* while (!from.isEmpty()) to.enqueue(from.dequeue()), one step per element */
function drain(run, from, to, names, line, say) {
  while (!from.isEmpty()) {
    const el = run.move(from, to);
    run.step({
      line,
      title: `Move ${el.value} to ${names[1]}`,
      summary: `${names[1]}.enqueue(${names[0]}.dequeue()) → ${el.value}`,
      explanation: say(el, from.isEmpty()),
      status: { [el.id]: 'moving' },
      facts: [{ label: `Size of ${names[0]}`, value: from.size() }, { label: `Size of ${names[1]}`, value: to.size() }],
    });
  }
}

const compareBanner = (left, right, ops, result, yes, no) => ({
  kind: 'compare', op: ops[result ? 0 : 1], tone: result ? 'swap' : 'info', left, right, verdict: result ? yes : no,
});
const heldValue = (run, name) => run.held[name]?.value ?? '—';

/* ==================== Bubble and selection: one auxiliary queue, one pass per final element ====================
 * Both keep q as [unsorted | sorted]. A pass moves everything through aux: the unsorted part
 * element by element with one comparison each, then its largest element (smallest when
 * descending), then the sorted part unchanged. Then aux goes back to q. */
function passSort(adapter, setup, order, variant) {
  const bubble = variant === 'bubble';
  const extreme = order === 'asc' ? 'largest' : 'smallest';
  const kept = bubble ? 'carry' : extreme; // the variable that crosses the pass
  const other = bubble ? 'incoming' : 'value';
  const n = setup.values.length;
  let unsorted = null; let i = null; let swapped = null;

  const run = start(adapter, setup, order, variant, {
    helpers: ['aux'],
    hand: 2,
    intro: bubble
      ? 'Each pass compares neighbours as they leave FRONT and sends the one that belongs first to aux..'
      : `Each pass takes the ${extreme} of the unsorted elements and lets it enter aux behind the others, directly in front of the sorted part.`,
    view: (r, f) => ({
      vars: [{ label: 'unsorted', value: unsorted ?? '—' }, { label: 'i', value: i ?? '—' }, { label: 'q size', value: r.q.size() }, { label: 'aux size', value: sizeText(r.helpers.aux) }, ...(bubble ? [{ label: 'swapped', value: String(swapped ?? '—') }] : [])],
      watch: [{ label: kept, value: heldValue(r, kept) }, { label: other, value: heldValue(r, other) }, { label: 'unsorted', value: unsorted ?? '—' }, watchCondition(f.cond)],
    }),
  });
  const { q } = run;
  const aux = run.createHelper('aux');
  run.step({
    line: 'init',
    title: 'Create the auxiliary queue',
    summary: `n = ${n}`,
    explanation: `aux receives the elements of a pass. n = q.size() = ${n}${n < 2 ? ': fewer than two elements are already sorted, so no pass runs' : ''}.`,
    facts: [{ label: 'n', value: n }],
  });

  for (unsorted = n; unsorted > 1; unsorted--) {
    swapped = bubble ? false : null;
    i = null;
    run.count('passes');
    const first = run.dequeueTo(kept, q);
    run.status[first.id] = 'selected';
    run.step({
      line: 'take',
      relatedLines: ['pass'],
      title: `Pass ${n - unsorted + 1}: take ${first.value}`,
      summary: `${kept} = ${first.value}, unsorted = ${unsorted}`,
      explanation: `The first ${unsorted} elements are unsorted${unsorted < n ? `; the ${plural(n - unsorted, 'element')} behind them ${n - unsorted === 1 ? 'is' : 'are'} already final` : ''}. ${first.value} leaves FRONT into the variable ${kept}${bubble ? '' : `, the ${extreme} so far`}.`,
      facts: [{ label: kept, value: first.value }, { label: 'Unsorted', value: unsorted }],
    });

    for (i = 1; i < unsorted; i++) {
      const a = run.held[kept];
      const b = run.dequeueTo(other, q);
      // bubble asks "must carry go behind incoming?", selection asks "is value a better candidate?"
      const [left, right] = bubble ? [a, b] : [b, a];
      const [leftName, rightName] = bubble ? [kept, other] : [other, kept];
      const op = order === 'asc' ? '>' : '<';
      const yes = order === 'asc' ? left.value > right.value : left.value < right.value;
      const cond = condition(`${left.value} ${op} ${right.value}`, yes);
      run.count('comparisons');
      run.step({
        line: 'compare',
        relatedLines: ['loop', 'takeNext'],
        cond,
        title: `Compare ${left.value} and ${right.value}`,
        summary: `${cond.text} is ${yes}`,
        explanation: `${b.value} leaves FRONT into ${other}. ${bubble
          ? (yes ? `${a.value} ${op} ${b.value}: wrong order, so ${b.value} must go ahead of ${a.value}.` : `${a.value} may stay ahead of ${b.value}.`)
          : (yes ? `${b.value} is the new ${extreme}.` : `${a.value} is still the ${extreme}.`)}`,
        status: { [a.id]: 'comparing', [b.id]: 'comparing' },
        banner: compareBanner({ label: leftName, value: left.value }, { label: rightName, value: right.value }, [op, op === '>' ? '≤' : '≥'], yes, bubble ? 'swap' : `new ${extreme}`, 'keep'),
        facts: [{ label: 'Comparison', value: `${cond.text} is ${yes}`, tone: cond.tone }],
      });

      // Exactly one of the two enters aux; the other one is compared again.
      const bLeads = bubble ? yes : !yes;
      const goes = bLeads ? b : a;
      const stays = bLeads ? a : b;
      aux.enqueue(goes);
      run.count('enqueues');
      delete run.held[other];
      run.held[kept] = stays;
      run.status[goes.id] = 'default';
      run.status[stays.id] = 'selected';
      if (bubble && yes) { swapped = true; run.count('swaps'); }
      run.step({
        line: yes ? 'yes' : 'no',
        cond,
        title: `${goes.value} enters aux`,
        summary: `aux.enqueue(${goes.value}), ${kept} = ${stays.value}`,
        explanation: bubble
          ? (yes ? `${goes.value} enters aux first, which swaps the two. ${stays.value} stays in carry; swapped is true.` : `${goes.value} enters aux, and ${stays.value} becomes the new carry.`)
          : (yes ? `The old ${extreme}, ${goes.value}, goes to aux. ${stays.value} takes its place in the variable.` : `${goes.value} goes to aux. ${stays.value} stays the ${extreme}.`),
        status: { [goes.id]: bubble && yes ? 'swapping' : 'moving' },
        facts: [{ label: kept, value: stays.value }, { label: 'Size of aux', value: aux.size() }],
      });
    }
    i = null;

    const last = run.enqueueFrom(kept, aux);
    run.status[last.id] = 'sorted';
    run.step({
      line: 'place',
      title: `${last.value} is final`,
      summary: `aux.enqueue(${kept}) → ${last.value}`,
      explanation: `${last.value} is the ${extreme} of the ${unsorted} unsorted elements. It enters aux behind them: its final place.`,
      facts: [{ label: 'Final element', value: last.value }, { label: 'Sorted', value: n - unsorted + 1 }],
    });
    drain(run, q, aux, ['q', 'aux'], 'tail', (el, done) => `${el.value} is already final. It follows without a comparison, so the sorted part keeps its order.${done ? ' q is now empty.' : ''}`);
    drain(run, aux, q, ['aux', 'q'], 'restore', (el, done) => `${el.value} returns to q. ${done ? 'aux is empty again, and q holds every element.' : 'First out of aux means first into q, so the order stays the same.'}`);

    if (bubble) {
      const cond = condition('!swapped', !swapped);
      if (!swapped) q.elements().forEach((el) => { run.status[el.id] = 'sorted'; });
      run.step({
        line: 'break',
        cond,
        title: swapped ? 'Was there a swap? Yes' : 'No swap: already sorted',
        summary: `swapped = ${swapped}`,
        explanation: swapped ? `The pass made a swap, so ${unsorted > 2 ? 'another pass is needed' : 'the loop condition is checked again; only one unsorted element is left'}.` : 'Every neighbour was in the right order, so the whole queue is sorted and the remaining passes are skipped.',
        facts: [{ label: 'swapped', value: String(swapped) }],
      });
      if (!swapped) break;
    }
  }
  unsorted = null;
  return complete(run, variant, [{ label: 'Passes', value: run.counters.passes ?? 0 }, ...(bubble ? [{ label: 'Swaps', value: run.counters.swaps ?? 0 }] : [])]);
}

/* ==================== Insertion: a sorted queue that grows, a second one to open a gap ==================== */
function insertionStates(adapter, setup, order) {
  const n = setup.values.length;
  const op = order === 'asc' ? '<=' : '>=';
  const before = (x, key) => (order === 'asc' ? x <= key : x >= key);
  const ops = order === 'asc' ? ['≤', '>'] : ['≥', '<'];
  const run = start(adapter, setup, order, 'insertion', {
    helpers: ['ordered', 'temp'],
    hand: 1,
    intro: 'Elements leave q one at a time and are inserted into the queue ordered, which is always in order. A key that belongs at its REAR is simply enqueued; otherwise ordered is rebuilt through temp with the key in between.',
    view: (r, f) => ({
      vars: [{ label: 'key', value: heldValue(r, 'key') }, { label: 'q size', value: r.q.size() }, { label: 'ordered size', value: sizeText(r.helpers.ordered) }, { label: 'temp size', value: sizeText(r.helpers.temp) }],
      watch: [{ label: 'key', value: heldValue(r, 'key') }, { label: 'ordered size', value: sizeText(r.helpers.ordered) }, watchCondition(f.cond)],
    }),
  });
  const { q } = run;
  const ordered = run.createHelper('ordered');
  const temp = run.createHelper('temp');
  run.step({
    line: 'init',
    title: 'Create the two auxiliary queues',
    summary: 'ordered and temp are empty',
    explanation: 'ordered collects the elements in order. temp is only used while an element is inserted in front of others.',
    facts: [{ label: 'Elements in q', value: n }],
  });

  while (!q.isEmpty()) {
    const key = run.dequeueTo('key', q);
    run.status[key.id] = 'selected';
    run.step({
      line: 'takeKey',
      relatedLines: ['loop'],
      title: `Take ${key.value}`,
      summary: `key = ${key.value}`,
      explanation: `${key.value} leaves FRONT of q into key. Next: find its place among the ${plural(ordered.size(), 'sorted element')}.`,
      facts: [{ label: 'key', value: key.value }, { label: 'Left in q', value: q.size() }],
    });

    const none = ordered.isEmpty();
    const rear = none ? null : ordered.peekRear();
    const atRear = none || before(rear.value, key.value);
    const rearCond = none ? condition('ordered.isEmpty()', true) : condition(`${rear.value} ${op} ${key.value}`, atRear);
    if (!none) run.count('comparisons');
    run.step({
      line: 'checkRear',
      cond: rearCond,
      title: none ? 'ordered is empty' : `Compare REAR (${rear.value}) with ${key.value}`,
      summary: `${rearCond.text} is ${rearCond.result}`,
      explanation: none
        ? `There is nothing to compare with: ${key.value} can go straight in.`
        : atRear ? `The last sorted element is ${rear.value}, so ${key.value} belongs behind it, at REAR.` : `${key.value} belongs somewhere in front of ${rear.value}. A queue only accepts elements at REAR, so ordered must be rebuilt.`,
      status: none ? {} : { [rear.id]: 'comparing', [key.id]: 'comparing' },
      ...(none ? {} : { banner: compareBanner({ label: 'ordered.peekRear()', value: rear.value }, { label: 'key', value: key.value }, ops, atRear, 'append', 'rebuild') }),
      facts: [{ label: 'Condition', value: `${rearCond.text} is ${rearCond.result}`, tone: rearCond.tone }],
    });

    if (atRear) {
      run.enqueueFrom('key', ordered);
      run.status[key.id] = 'partial';
      run.step({
        line: 'append',
        title: `Append ${key.value}`,
        summary: `ordered.enqueue(${key.value})`,
        explanation: `${key.value} enters ordered at REAR. One enqueue is enough, and no other element moves.`,
        status: { [key.id]: 'moving' },
        facts: [{ label: 'Size of ordered', value: ordered.size() }],
      });
      continue;
    }

    // The rear element is known to belong behind key, so this loop always stops before ordered is empty.
    for (;;) {
      const x = ordered.peek();
      const goes = before(x.value, key.value);
      const cond = condition(`${x.value} ${op} ${key.value}`, goes);
      run.count('comparisons');
      run.step({
        line: 'compare',
        cond,
        title: `Compare FRONT (${x.value}) with ${key.value}`,
        summary: `${cond.text} is ${goes}`,
        explanation: goes ? `${x.value} stays in front of ${key.value}, so it moves to temp first.` : `${x.value} belongs behind ${key.value}. The place for ${key.value} is found.`,
        status: { [x.id]: 'comparing', [key.id]: 'comparing' },
        banner: compareBanner({ label: 'ordered.peek()', value: x.value }, { label: 'key', value: key.value }, ops, goes, 'goes first', 'place found'),
        facts: [{ label: 'Comparison', value: `${cond.text} is ${goes}`, tone: cond.tone }],
      });
      if (!goes) break;
      run.move(ordered, temp);
      run.step({
        line: 'before',
        title: `Move ${x.value} to temp`,
        summary: `temp.enqueue(ordered.dequeue()) → ${x.value}`,
        explanation: `${x.value} leaves ordered at FRONT and enters temp, ahead of ${key.value}.`,
        status: { [x.id]: 'moving' },
        facts: [{ label: 'Size of ordered', value: ordered.size() }, { label: 'Size of temp', value: temp.size() }],
      });
    }
    run.enqueueFrom('key', temp);
    run.status[key.id] = 'partial';
    run.step({
      line: 'place',
      title: `Insert ${key.value}`,
      summary: `temp.enqueue(key) → ${key.value}`,
      explanation: `${key.value} enters temp now: behind everything that comes before it and ahead of the ${plural(ordered.size(), 'element')} still in ordered.`,
      status: { [key.id]: 'moving' },
      facts: [{ label: 'Size of temp', value: temp.size() }],
    });
    drain(run, ordered, temp, ['ordered', 'temp'], 'after', (el, done) => `${el.value} follows behind ${key.value} without a comparison.${done ? ' temp now holds all sorted elements in order.' : ''}`);
    drain(run, temp, ordered, ['temp', 'ordered'], 'back', (el, done) => `${el.value} returns to ordered. ${done ? `temp is empty, and ordered holds ${plural(ordered.size(), 'element')} in order.` : 'The order stays the same.'}`);
  }

  drain(run, ordered, q, ['ordered', 'q'], 'restore', (el, done) => `q is empty, so the sorted elements return to it, FRONT first. ${done ? 'All elements are back.' : `${el.value} takes its final place.`}`);
  return complete(run, 'insertion');
}

/* ==================== Programs ==================== */
const goal = (order) => (order === 'asc' ? 'smallest at FRONT, largest at REAR' : 'largest at FRONT, smallest at REAR');
const main = (cppName, pyName) => ({ cpp: [[`${cppName}(q);`, 'call'], ['q.print();', 'print']], python: [[`${pyName}(q)`, 'call'], ['q.print()', 'print']] });
/* One queue's front to another's rear; deep inside a loop the call is split, because the code box can only wrap at spaces. */
const moveLines = (from, to, indent, end) => (indent.length > 12 ? [`${indent}${to}.enqueue(`, `${indent}    ${from}.dequeue()${end}`] : [`${indent}${to}.enqueue(${from}.dequeue()${end}`]);
const cppDrain = (from, to, key, note, indent = '    ') => [[`${indent}while (!${from}.isEmpty()) {${note ? `  // ${note}` : ''}`, key], ...moveLines(from, to, `${indent}    `, ');').map((l) => [l, key]), [`${indent}}`]];
const pyDrain = (from, to, key, note, indent = '    ') => [[`${indent}while not ${from}.is_empty():${note ? `  # ${note}` : ''}`, key], ...moveLines(from, to, `${indent}    `, ')').map((l) => [l, key])];

const PROGRAMS = {
  bubble: (Q, order) => {
    const op = order === 'asc' ? '>' : '<';
    const calls = main('bubbleSort', 'bubble_sort');
    return {
      uses: ['size'],
      code: {
        cpp: {
          functions: [
            [`// Sorts q: ${goal(order)}`],
            [`void bubbleSort(${Q}& q) {`],
            [`    ${Q} aux;  // receives the elements of a pass`, 'init'],
            ['    int n = q.size();', 'init'],
            ['    for (int unsorted = n; unsorted > 1; unsorted--) {', 'pass'],
            ['        bool swapped = false;', 'take'],
            ['        int carry = q.dequeue();', 'take'],
            ['        for (int i = 1; i < unsorted; i++) {', 'loop'],
            ['            int incoming = q.dequeue();', 'takeNext'],
            [`            if (carry ${op} incoming) {`, 'compare'],
            ['                aux.enqueue(incoming);  // goes ahead: a swap', 'yes'],
            ['                swapped = true;', 'yes'],
            ['            } else {'],
            ['                aux.enqueue(carry);', 'no'],
            ['                carry = incoming;', 'no'],
            ['            }'],
            ['        }'],
            ['        aux.enqueue(carry);  // its final place', 'place'],
            ...cppDrain('q', 'aux', 'tail', 'the sorted part follows', '        '),
            ...cppDrain('aux', 'q', 'restore', 'back to q', '        '),
            ['        if (!swapped) break;  // already sorted', 'break'],
            ['    }'],
            ['}'],
          ],
          main: calls.cpp,
        },
        python: {
          functions: [
            [`# Sorts q: ${goal(order)}`],
            ['def bubble_sort(q):'],
            [`    aux = ${Q}()  # receives the elements of a pass`, 'init'],
            ['    n = q.size()', 'init'],
            ['    for unsorted in range(n, 1, -1):', 'pass'],
            ['        swapped = False', 'take'],
            ['        carry = q.dequeue()', 'take'],
            ['        for i in range(1, unsorted):', 'loop'],
            ['            incoming = q.dequeue()', 'takeNext'],
            [`            if carry ${op} incoming:`, 'compare'],
            ['                aux.enqueue(incoming)  # goes ahead: a swap', 'yes'],
            ['                swapped = True', 'yes'],
            ['            else:'],
            ['                aux.enqueue(carry)', 'no'],
            ['                carry = incoming', 'no'],
            ['        aux.enqueue(carry)  # its final place', 'place'],
            ...pyDrain('q', 'aux', 'tail', 'the sorted part follows', '        '),
            ...pyDrain('aux', 'q', 'restore', 'back to q', '        '),
            ['        if not swapped:', 'break'],
            ['            break  # already sorted', 'break'],
          ],
          main: calls.python,
        },
      },
    };
  },
  selection: (Q, order) => {
    const op = order === 'asc' ? '>' : '<';
    const best = order === 'asc' ? 'largest' : 'smallest';
    const calls = main('selectionSort', 'selection_sort');
    return {
      uses: ['size'],
      code: {
        cpp: {
          functions: [
            [`// Sorts q: ${goal(order)}`],
            [`void selectionSort(${Q}& q) {`],
            [`    ${Q} aux;  // receives the elements of a pass`, 'init'],
            ['    int n = q.size();', 'init'],
            ['    for (int unsorted = n; unsorted > 1; unsorted--) {', 'pass'],
            [`        int ${best} = q.dequeue();`, 'take'],
            ['        for (int i = 1; i < unsorted; i++) {', 'loop'],
            ['            int value = q.dequeue();', 'takeNext'],
            [`            if (value ${op} ${best}) {`, 'compare'],
            [`                aux.enqueue(${best});`, 'yes'],
            [`                ${best} = value;`, 'yes'],
            ['            } else {'],
            ['                aux.enqueue(value);', 'no'],
            ['            }'],
            ['        }'],
            [`        aux.enqueue(${best});  // its final place`, 'place'],
            ...cppDrain('q', 'aux', 'tail', 'the sorted part follows', '        '),
            ...cppDrain('aux', 'q', 'restore', 'back to q', '        '),
            ['    }'],
            ['}'],
          ],
          main: calls.cpp,
        },
        python: {
          functions: [
            [`# Sorts q: ${goal(order)}`],
            ['def selection_sort(q):'],
            [`    aux = ${Q}()  # receives the elements of a pass`, 'init'],
            ['    n = q.size()', 'init'],
            ['    for unsorted in range(n, 1, -1):', 'pass'],
            [`        ${best} = q.dequeue()`, 'take'],
            ['        for i in range(1, unsorted):', 'loop'],
            ['            value = q.dequeue()', 'takeNext'],
            [`            if value ${op} ${best}:`, 'compare'],
            [`                aux.enqueue(${best})`, 'yes'],
            [`                ${best} = value`, 'yes'],
            ['            else:'],
            ['                aux.enqueue(value)', 'no'],
            [`        aux.enqueue(${best})  # its final place`, 'place'],
            ...pyDrain('q', 'aux', 'tail', 'the sorted part follows', '        '),
            ...pyDrain('aux', 'q', 'restore', 'back to q', '        '),
          ],
          main: calls.python,
        },
      },
    };
  },
  insertion: (Q, order) => {
    const op = order === 'asc' ? '<=' : '>=';
    const calls = main('insertionSort', 'insertion_sort');
    return {
      uses: ['peek', 'peekRear'],
      code: {
        cpp: {
          functions: [
            [`// Sorts q: ${goal(order)}`],
            [`void insertionSort(${Q}& q) {`],
            [`    ${Q} ordered;  // always in order`, 'init'],
            [`    ${Q} temp;    // opens a gap for a value`, 'init'],
            ['    while (!q.isEmpty()) {', 'loop'],
            ['        int key = q.dequeue();', 'takeKey'],
            [`        if (ordered.isEmpty() || ordered.peekRear() ${op} key) {`, 'checkRear'],
            ['            ordered.enqueue(key);  // belongs at REAR', 'append'],
            ['        } else {'],
            [`            while (ordered.peek() ${op} key) {`, 'compare'],
            ...moveLines('ordered', 'temp', ' '.repeat(16), ');').map((l) => [l, 'before']),
            ['            }'],
            ['            temp.enqueue(key);  // its place', 'place'],
            ...cppDrain('ordered', 'temp', 'after', '', '            '),
            ...cppDrain('temp', 'ordered', 'back', '', '            '),
            ['        }'],
            ['    }'],
            ...cppDrain('ordered', 'q', 'restore', 'back to q'),
            ['}'],
          ],
          main: calls.cpp,
        },
        python: {
          functions: [
            [`# Sorts q: ${goal(order)}`],
            ['def insertion_sort(q):'],
            [`    ordered = ${Q}()  # always in order`, 'init'],
            [`    temp = ${Q}()  # opens a gap for a value`, 'init'],
            ['    while not q.is_empty():', 'loop'],
            ['        key = q.dequeue()', 'takeKey'],
            [`        if ordered.is_empty() or ordered.peek_rear() ${op} key:`, 'checkRear'],
            ['            ordered.enqueue(key)  # belongs at REAR', 'append'],
            ['        else:'],
            [`            while ordered.peek() ${op} key:`, 'compare'],
            ...moveLines('ordered', 'temp', ' '.repeat(16), ')').map((l) => [l, 'before']),
            ['            temp.enqueue(key)  # its place', 'place'],
            ...pyDrain('ordered', 'temp', 'after', '', '            '),
            ...pyDrain('temp', 'ordered', 'back', '', '            '),
            ...pyDrain('ordered', 'q', 'restore', 'back to q'),
          ],
          main: calls.python,
        },
      },
    };
  },
};

export const sortStates = (adapter, variant, setup, order) => (variant === 'insertion' ? insertionStates(adapter, setup, order) : passSort(adapter, setup, order, variant));
export const sortCode = (adapter, variant, lang, setup, order) => buildQueueProgram(adapter, lang, setup, PROGRAMS[variant](adapter.name, order));
