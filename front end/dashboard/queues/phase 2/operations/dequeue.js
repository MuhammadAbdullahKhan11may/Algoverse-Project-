/* DEQUEUE on a circular queue: check for underflow, read FRONT, move FRONT around the ring (or reset both to -1). */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { CIRCULAR } from '../circularQueue.js';

export function dequeueStates(setup) {
  const { capacity } = setup;
  const n = setup.values.length;
  let value = null;
  const run = new QueueRun(CIRCULAR, setup, { operation: 'deletion', variant: 'dequeue', hand: 1, codeCaption: 'DEQUEUE' }, (r, f) => ({
    vars: [{ label: 'value', value: value ?? '—' }, ...endsOf(r.q), { label: 'size', value: r.q.size() }, { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value: value ?? '—' }, ...endsOf(r.q), watchCondition(f.cond)],
  }));
  const { q } = run;

  run.step({
    line: 'build',
    title: 'DEQUEUE',
    summary: 'Ready',
    explanation: n
      ? `The queue holds ${plural(n, 'element')}. Only the one at FRONT can leave: ${q.peek().value} has waited longest.`
      : 'The queue is empty: FRONT and REAR are -1.',
    facts: [{ label: 'Elements', value: n }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
  });

  const empty = condition('isEmpty()', q.isEmpty());
  run.step({
    line: 'deqCheck',
    relatedLines: ['call'],
    cond: empty,
    title: 'Is the queue empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'front is -1: there is no element to remove.' : `front is ${q.front}, so there is an element to remove.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });

  if (empty.result) {
    run.step({
      line: 'deqThrow',
      cond: empty,
      title: 'Queue Underflow',
      summary: 'dequeue has nothing to return',
      explanation: 'dequeue reports an underflow and stops before reading the array. front and rear stay -1.',
      banner: { kind: 'text', tone: 'swap', text: 'Queue Underflow: the queue is empty' },
      facts: [{ label: 'front', value: -1 }, { label: 'rear', value: -1 }],
    });
    run.output = `Queue Underflow: nothing to dequeue\n${run.printed()}`;
    run.step({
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

  const el = q.peek();
  value = el.value;
  run.step({
    line: 'deqRead',
    title: `Read ${value} at FRONT`,
    summary: `value = arr[${q.front}] = ${value}`,
    explanation: `value keeps a copy of arr[${q.front}]. ${value} is still in the queue until FRONT moves.`,
    status: { [el.id]: 'deleting' },
    facts: [{ label: 'value', value }, { label: 'Index', value: q.front }],
  });

  const last = condition(`${q.front} == ${q.rear}`, q.front === q.rear);
  run.step({
    line: 'deqLast',
    cond: last,
    title: 'Is it the only element?',
    summary: `front == rear is ${last.result}`,
    explanation: last.result ? `front and rear are both ${q.front}, so ${value} is the only element and the queue will be empty.` : `front is ${q.front} and rear is ${q.rear}, so other elements are waiting behind ${value}.`,
    status: { [el.id]: 'deleting' },
    facts: [{ label: 'Condition', value: `${last.text} is ${last.result}`, tone: last.tone }],
  });

  const oldFront = q.front;
  run.dequeueTo('value', q);
  run.status[el.id] = 'deleting';
  const wrapped = !last.result && q.front < oldFront;
  run.step({
    line: last.result ? 'deqReset' : 'deqFront',
    freed: oldFront,
    title: last.result ? 'Reset FRONT and REAR' : wrapped ? 'FRONT wraps around to 0' : 'Move FRONT forward',
    summary: last.result ? 'front = -1, rear = -1' : `front = ${q.front}`,
    explanation: last.result
      ? `The queue is empty, so both pointers go back to -1. The next ENQUEUE starts at index 0 again.`
      : `front = (${oldFront} + 1) % ${capacity} = ${q.front}. ${wrapped ? 'FRONT was in the last slot, so it continues at index 0. ' : ''}${value} is no longer in the queue, and slot ${oldFront} is free: REAR can use it when it comes round. No element was shifted.`,
    facts: [{ label: 'front', value: `${oldFront} → ${q.front}` }, { label: 'rear', value: q.rear }, { label: 'Freed slot', value: oldFront }],
  });

  run.output = `Dequeued ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['deqReturn', 'report'],
    phase: 'complete',
    freed: oldFront,
    title: 'DEQUEUE complete',
    summary: `${value} was removed`,
    explanation: `dequeue returns ${value}, the element that arrived first: First In, First Out. ${q.isEmpty() ? 'The queue is empty.' : `${q.peek().value} is next.`} ${plural(capacity - q.size(), 'slot')} can take new elements.`,
    facts: [{ label: 'Dequeued', value }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { removed: value, values: run.values() },
  });
  return run.finish();
}

export const dequeueCode = (lang, setup) => buildQueueProgram(CIRCULAR, lang, setup, {
  code: {
    cpp: {
      main: [
        ['try {'],
        ['    int value = q.dequeue();', 'call'],
        ['    cout << "Dequeued " << value << endl;', 'report'],
        ['} catch (const underflow_error& e) {'],
        ['    cout << e.what() << ": nothing to dequeue" << endl;', 'caught'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      main: [
        ['try:'],
        ['    value = q.dequeue()', 'call'],
        ['    print(f"Dequeued {value}")', 'report'],
        ['except IndexError as e:'],
        ['    print(f"{e}: nothing to dequeue")', 'caught'],
        ['q.print()', 'print'],
      ],
    },
  },
});
