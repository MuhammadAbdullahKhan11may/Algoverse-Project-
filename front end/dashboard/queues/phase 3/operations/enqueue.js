/* ENQUEUE on a priority queue: check for overflow, open a slot at REAR, shift lower priorities back, store the element. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { PRIORITY, RULE, rankFacts, stepper } from '../priorityQueue.js';

export function enqueueStates(setup, value, priority) {
  const { capacity } = setup;
  const n = setup.values.length;
  let i = null;
  const run = new QueueRun(PRIORITY, setup, { operation: 'insertion', variant: 'enqueue', value, hand: 1, codeCaption: `ENQUEUE ${value} with priority ${priority}` }, (r, f) => ({
    vars: [{ label: 'value', value }, { label: 'priority', value: priority }, { label: 'i', value: i ?? '—' }, ...endsOf(r.q), { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'priority', value: priority }, { label: 'i', value: i ?? '—' }, ...endsOf(r.q), watchCondition(f.cond)],
  }));
  const { q } = run;
  const step = stepper(run);

  step({
    line: 'build',
    title: `ENQUEUE ${value} with priority ${priority}`,
    summary: 'Ready',
    explanation: `The queue holds ${plural(n, 'element')} in ${plural(capacity, 'slot')}, in processing order. ${RULE}`,
    facts: [{ label: 'Value', value }, { label: 'Priority', value: priority }, { label: 'Free slots', value: capacity - n }],
  });

  run.held.e = { id: 'new', value, priority };
  run.status.new = 'new';
  step({
    line: 'call',
    title: `Call enqueue(${value}, ${priority})`,
    summary: `q.enqueue(${value}, ${priority})`,
    explanation: `enqueue receives the value ${value} and its priority ${priority}. The value says nothing about the place; only the priority does.`,
    facts: [{ label: 'value', value }, { label: 'priority', value: priority }],
  });

  const full = condition(`${q.rear} == ${capacity - 1}`, q.isFull());
  step({
    line: 'enqCheck',
    cond: full,
    title: 'Is the queue full?',
    summary: `isFull() is ${full.result}`,
    explanation: full.result ? `rear is ${q.rear}, the last index. Every slot holds an element.` : `rear is ${q.rear}, not the last index ${capacity - 1}, so there is a free slot.`,
    facts: [{ label: 'Condition', value: `${full.text} is ${full.result}`, tone: full.tone }, { label: 'Free slots', value: capacity - n }],
  });

  if (full.result) {
    step({
      line: 'enqThrow',
      cond: full,
      title: 'Queue Overflow',
      summary: 'enqueue refuses the element',
      explanation: 'enqueue reports an overflow before changing anything. A high priority does not help: no waiting element is thrown out for it.',
      banner: { kind: 'text', tone: 'swap', text: `Queue Overflow: ${capacity === 1 ? 'the only slot is' : `all ${capacity} slots are`} in use` },
      facts: [{ label: 'Size', value: `${n} of ${capacity}` }],
    });
    delete run.held.e;
    run.output = `Queue Overflow: cannot enqueue ${value}\n${run.printed()}`;
    step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'overflow',
      title: 'ENQUEUE failed: overflow',
      summary: 'Queue unchanged',
      explanation: `The program catches the error and prints it. The queue still holds the same ${plural(n, 'element')}. After one DEQUEUE there would be room.`,
      facts: [{ label: 'Result', value: 'overflow' }, { label: 'Size', value: `${n} of ${capacity}` }],
      result: { values: run.values() },
    });
    return run.finish();
  }

  const e = q.create(run.held.e);
  run.held.e = e;
  step({
    line: 'enqCreate',
    title: `Number the element: #${e.insertionOrder}`,
    summary: `insertionOrder = ${e.insertionOrder}`,
    explanation: `${value} is insertion number ${e.insertionOrder}. This number matters only between equal priorities: the smaller one was inserted first and is served first.`,
    facts: rankFacts(e),
  });

  q.extend();
  i = q.rear;
  step({
    line: 'enqExtend',
    title: 'Open a slot at REAR',
    summary: `rear = ${i}, i = ${i}`,
    explanation: `rear moves to index ${i}. The slot is open, and i marks it. ${n ? 'From here the search for the right place runs towards FRONT.' : 'It is the only slot in use, so it is also FRONT.'}`,
    facts: [{ label: 'rear', value: i }, { label: 'Open slot', value: i }],
  });

  for (;;) {
    const x = i > 0 ? q.arr[i - 1] : null;
    const cond = x ? condition(`${x.priority} > ${priority}`, x.priority > priority) : condition('0 > 0', false);
    if (x) run.count('comparisons');
    const equal = x?.priority === priority;
    step({
      line: 'enqCompare',
      cond,
      title: x ? `Compare priorities ${x.priority} and ${priority}` : 'The start of the array',
      summary: `${cond.text} is ${cond.result}`,
      explanation: !x
        ? `i is 0: there is nothing in front of the open slot. ${n ? `Every other element has a larger priority number, so ${value} will be served first.` : `${value} is the only element.`}`
        : cond.result
          ? `${x.value} has priority ${x.priority}, a larger number and therefore a lower priority. It has to wait behind ${value}.`
          : equal
            ? `${x.value} also has priority ${priority}, but it was inserted earlier (#${x.insertionOrder} before #${e.insertionOrder}). It stays in front: equal priorities keep their insertion order.`
            : `${x.value} has priority ${x.priority}, a smaller number and therefore a higher priority. It stays in front of ${value}.`,
      status: x ? { [x.id]: 'comparing', new: 'comparing' } : {},
      ...(x && {
        banner: {
          kind: 'compare', op: cond.result ? '>' : equal ? '==' : '<', tone: cond.result ? 'swap' : 'info',
          left: { label: `arr[${i - 1}].priority`, value: x.priority }, right: { label: 'priority', value: priority }, verdict: cond.result ? 'shift' : 'place found',
        },
      }),
      facts: [{ label: x ? 'Comparison' : 'Condition', value: `${cond.text} is ${cond.result}`, tone: cond.tone }, { label: 'Open slot', value: i }],
    });
    if (!cond.result) break;
    q.shift(i - 1, i);
    i -= 1;
    run.count('shifts');
    step({
      line: 'enqShift',
      title: `Shift ${x.value} one slot back`,
      summary: `arr[${i + 1}] = arr[${i}]`,
      explanation: `${x.value} (priority ${x.priority}) moves from index ${i} to ${i + 1}. The open slot is now index ${i}.`,
      status: { [x.id]: 'moving' },
      facts: [{ label: 'Moved', value: `${x.value}: ${i} → ${i + 1}` }, { label: 'Open slot', value: i }],
    });
  }

  q.arr[i] = e;
  delete run.held.e;
  run.count('enqueues');
  run.status.new = 'inserted';
  const shifts = run.counters.shifts ?? 0;
  step({
    line: 'enqPlace',
    title: `Store ${value} at index ${i}`,
    summary: `arr[${i}] = ${value}`,
    explanation: `arr[${i}] receives ${value} with priority ${priority}. ${i ? `The ${plural(i, 'element')} in front ${i === 1 ? 'is' : 'are'} served earlier` : 'Nothing is in front of it'}${shifts ? `; ${plural(shifts, 'element')} moved back to make room.` : i ? ', and no element had to move.' : '.'}`,
    facts: [{ label: 'Index', value: i }, { label: 'Shifts', value: shifts }],
  });

  run.output = `Enqueued ${value} with priority ${priority}\n${run.printed()}`;
  step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    title: 'ENQUEUE complete',
    summary: `${value} is number ${i + 1} in line`,
    explanation: `${value} is at index ${i}. The array is in processing order again: priority numbers never decrease, and equal ones are in insertion order. ${q.isFull() ? 'The queue is full; another ENQUEUE would overflow.' : `${plural(capacity - q.size(), 'slot')} left.`}`,
    facts: [{ label: 'Enqueued', value }, ...rankFacts(e), { label: 'Index', value: i }, { label: 'Shifts', value: shifts }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { values: run.values() },
  });
  return run.finish();
}

export const enqueueCode = (lang, setup, value, priority) => buildQueueProgram(PRIORITY, lang, setup, {
  code: {
    cpp: {
      main: [
        [`int value = ${value};`],
        [`int priority = ${priority};`],
        ['try {'],
        ['    q.enqueue(value, priority);', 'call'],
        ['    cout << "Enqueued " << value', 'report'],
        ['         << " with priority " << priority << endl;', 'report'],
        ['} catch (const overflow_error& e) {'],
        ['    cout << e.what() << ": cannot enqueue " << value << endl;', 'caught'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      main: [
        [`value = ${value}`],
        [`priority = ${priority}`],
        ['try:'],
        ['    q.enqueue(value, priority)', 'call'],
        ['    print(f"Enqueued {value}",', 'report'],
        ['          f"with priority {priority}")', 'report'],
        ['except OverflowError as e:'],
        ['    print(f"{e}: cannot enqueue {value}")', 'caught'],
        ['q.print()', 'print'],
      ],
    },
  },
});
