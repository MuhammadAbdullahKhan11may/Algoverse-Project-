/* DEQUEUE on a priority queue: check for underflow, take the element at index 0, close the gap. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { PRIORITY, RULE, rankFacts, stepper } from '../priorityQueue.js';

export function dequeueStates(setup) {
  const { capacity } = setup;
  const n = setup.values.length;
  let i = null;
  const first = (r) => r.held.first?.value ?? '—';
  const run = new QueueRun(PRIORITY, setup, { operation: 'deletion', variant: 'dequeue', hand: 1, codeCaption: 'DEQUEUE' }, (r, f) => ({
    vars: [{ label: 'first', value: first(r) }, { label: 'i', value: i ?? '—' }, ...endsOf(r.q), { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'first', value: first(r) }, { label: 'i', value: i ?? '—' }, ...endsOf(r.q), watchCondition(f.cond)],
  }));
  const { q } = run;
  const step = stepper(run);

  step({
    line: 'build',
    title: 'DEQUEUE',
    summary: 'Ready',
    explanation: n ? `The queue holds ${plural(n, 'element')} in processing order. ${RULE}` : 'The queue is empty: FRONT and REAR are -1.',
    facts: [{ label: 'Elements', value: n }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
  });

  const empty = condition(`${q.rear} == -1`, q.isEmpty());
  step({
    line: 'deqCheck',
    relatedLines: ['call'],
    cond: empty,
    title: 'Is the queue empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'rear is -1: there is no element to remove.' : `rear is ${q.rear}, so there is an element to remove.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });

  if (empty.result) {
    step({
      line: 'deqThrow',
      cond: empty,
      title: 'Queue Underflow',
      summary: 'dequeue has nothing to return',
      explanation: 'dequeue reports an underflow and stops before reading the array. front and rear stay -1.',
      banner: { kind: 'text', tone: 'swap', text: 'Queue Underflow: the queue is empty' },
      facts: [{ label: 'front', value: -1 }, { label: 'rear', value: -1 }],
    });
    run.output = `Queue Underflow: nothing to dequeue\n${run.printed()}`;
    step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'underflow',
      title: 'DEQUEUE failed: underflow',
      summary: 'Queue still empty',
      explanation: 'The program catches the error and prints it. The queue is still empty.',
      facts: [{ label: 'Result', value: 'underflow' }],
      result: { values: [] },
    });
    return run.finish();
  }

  const why = PRIORITY.words.first(q);
  const el = q.peek();
  run.held.first = el;
  q.arr[0] = null;
  run.count('dequeues');
  run.status[el.id] = 'deleting';
  step({
    line: 'deqTake',
    title: `Take ${el.value} from FRONT`,
    summary: `first = arr[0] = ${el.value}`,
    explanation: `${why} No search is needed, because the array is already in processing order. ${n > 1 ? 'Slot 0 is now open.' : 'It is the only element.'}`,
    facts: [{ label: 'first', value: el.value }, ...rankFacts(el)],
  });

  for (i = 1; i <= q.rear; i++) {
    const x = q.arr[i];
    const cond = condition(`${i} <= ${q.rear}`, true);
    q.shift(i, i - 1);
    run.count('shifts');
    step({
      line: 'deqShift',
      relatedLines: ['deqLoop'],
      cond,
      title: `Shift ${x.value} one slot forward`,
      summary: `arr[${i - 1}] = arr[${i}]`,
      explanation: `${x.value} (priority ${x.priority}) moves from index ${i} to ${i - 1}. ${i === 1 ? 'It is the new FRONT element. ' : ''}All elements move by one slot, so their order cannot change.`,
      status: { [x.id]: 'moving' },
      facts: [{ label: 'Moved', value: `${x.value}: ${i} → ${i - 1}` }, { label: 'Open slot', value: i }],
    });
  }
  i = null;

  q.shrink();
  step({
    line: 'deqShrink',
    relatedLines: ['deqLoop'],
    title: q.isEmpty() ? 'Reset FRONT and REAR' : 'Move REAR back',
    summary: q.isEmpty() ? 'front = -1, rear = -1' : `rear = ${q.rear}`,
    explanation: q.isEmpty() ? 'The last element has left, so front and rear are both -1 and the next ENQUEUE starts at index 0.' : `The last slot in use is open now, so rear goes back to ${q.rear}. FRONT stays at index 0.`,
    facts: [{ label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
  });

  const shifts = run.counters.shifts ?? 0;
  run.output = `Dequeued ${el.value} with priority ${el.priority}\n${run.printed()}`;
  step({
    line: 'print',
    relatedLines: ['deqReturn', 'report'],
    phase: 'complete',
    title: 'DEQUEUE complete',
    summary: `${el.value} was removed`,
    explanation: `dequeue returns ${el.value} with priority ${el.priority}. ${q.isEmpty() ? 'The queue is empty.' : `Next in line is ${q.peek().value} with priority ${q.peek().priority}.`}`,
    facts: [{ label: 'Dequeued', value: el.value }, ...rankFacts(el), { label: 'Shifts', value: shifts }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { removed: el.value, values: run.values() },
  });
  return run.finish();
}

export const dequeueCode = (lang, setup) => buildQueueProgram(PRIORITY, lang, setup, {
  code: {
    cpp: {
      main: [
        ['try {'],
        ['    Element first = q.dequeue();', 'call'],
        ['    cout << "Dequeued " << first.value', 'report'],
        ['         << " with priority " << first.priority << endl;', 'report'],
        ['} catch (const underflow_error& e) {'],
        ['    cout << e.what() << ": nothing to dequeue" << endl;', 'caught'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      main: [
        ['try:'],
        ['    first = q.dequeue()', 'call'],
        ['    print("Dequeued", first.value,', 'report'],
        ['          "with priority", first.priority)', 'report'],
        ['except IndexError as e:'],
        ['    print(f"{e}: nothing to dequeue")', 'caught'],
        ['q.print()', 'print'],
      ],
    },
  },
});
