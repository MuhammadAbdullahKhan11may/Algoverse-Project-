/* ENQUEUE on a circular queue: check for overflow, move REAR one slot around the ring, write the value. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { CIRCULAR } from '../circularQueue.js';

export function enqueueStates(setup, value) {
  const { values, capacity } = setup;
  const n = values.length;
  const run = new QueueRun(CIRCULAR, setup, { operation: 'insertion', variant: 'enqueue', value, hand: 1, codeCaption: `ENQUEUE ${value}` }, (r, f) => ({
    vars: [{ label: 'value', value }, ...endsOf(r.q), { label: 'size', value: r.q.size() }, { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value }, ...endsOf(r.q), watchCondition(f.cond)],
  }));
  const { q } = run;

  run.step({
    line: 'build',
    title: `ENQUEUE ${value}`,
    summary: 'Ready',
    explanation: `The queue holds ${plural(n, 'element')} in ${plural(capacity, 'slot')}. A new element enters behind REAR. The slots form a ring: index 0 follows index ${capacity - 1}.`,
    facts: [{ label: 'Value', value }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Free slots', value: capacity - n }],
  });

  run.held.value = { id: 'new', value };
  run.status.new = 'new';
  run.step({
    line: 'call',
    title: `Call enqueue(${value})`,
    summary: `q.enqueue(${value})`,
    explanation: `enqueue receives ${value}. It is not in the queue yet.`,
    facts: [{ label: 'value', value }],
  });

  const next = (q.rear + 1) % capacity;
  const full = condition(`(${q.rear} + 1) % ${capacity} == ${q.front}`, q.isFull());
  run.step({
    line: 'enqCheck',
    cond: full,
    title: 'Is the queue full?',
    summary: `isFull() is ${full.result}`,
    explanation: full.result
      ? `The slot after REAR is index ${next}, and that is FRONT. No slot is free between the two ends, so the queue is full.`
      : n
        ? `The slot after REAR is index ${next}. FRONT is at ${q.front}, so slot ${next} is free.`
        : `front is -1, and no index equals -1, so an empty queue is never taken for a full one.`,
    facts: [{ label: 'Condition', value: `${full.text} is ${full.result}`, tone: full.tone }, { label: 'Free slots', value: capacity - n }],
  });

  if (full.result) {
    run.step({
      line: 'enqThrow',
      cond: full,
      title: 'Queue Overflow',
      summary: 'enqueue refuses the value',
      explanation: `enqueue reports an overflow before changing anything. Writing to index ${next} would destroy ${q.peek().value}, which has not been served yet.`,
      banner: { kind: 'text', tone: 'swap', text: `Queue Overflow: ${capacity === 1 ? 'the only slot is' : `all ${capacity} slots are`} in use` },
      facts: [{ label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${n} of ${capacity}` }],
    });
    delete run.held.value;
    run.output = `Queue Overflow: cannot enqueue ${value}\n${run.printed()}`;
    run.step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'overflow',
      title: 'ENQUEUE failed: overflow',
      summary: 'Queue unchanged',
      explanation: `The program catches the error and prints it. The queue still holds the same ${plural(n, 'element')}. One DEQUEUE is enough to make room: the ring reuses its slot at once.`,
      facts: [{ label: 'Result', value: 'overflow' }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
      result: { values: run.values() },
    });
    return run.finish();
  }

  const empty = condition('isEmpty()', q.isEmpty());
  run.step({
    line: 'enqEmpty',
    cond: empty,
    title: 'Is the queue empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'front is -1. The first element will be at FRONT and at REAR, so both must be set.' : `front is ${q.front}. FRONT stays where it is; only REAR moves.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });

  // The pointers move first and the slot is written next. Between the two the state is marked pending.
  const oldRear = q.rear;
  q.advanceRear();
  const wrapped = q.rear < oldRear;
  run.step({
    line: empty.result ? 'enqFirst' : 'enqRear',
    pending: true,
    title: empty.result ? 'Set FRONT and REAR to 0' : wrapped ? 'REAR wraps around to 0' : 'Move REAR forward',
    summary: empty.result ? 'front = 0, rear = 0' : `rear = ${q.rear}`,
    explanation: `${empty.result
      ? 'Both pointers now name slot 0.'
      : `rear = (${oldRear} + 1) % ${capacity} = ${q.rear}. ${wrapped ? 'REAR was in the last slot, so it continues at index 0. An element left this slot earlier, and now it is used again.' : 'The modulo changes nothing here, because REAR was not in the last slot.'}`} The enqueue is only half done: slot ${q.rear} is reserved but not filled yet.`,
    facts: [{ label: 'rear', value: `${oldRear} → ${q.rear}` }, { label: 'Enqueue', value: 'in progress' }],
  });

  q.write(run.held.value);
  delete run.held.value;
  run.count('enqueues');
  run.status.new = 'inserted';
  run.step({
    line: 'enqWrite',
    title: `Store ${value} at index ${q.rear}`,
    summary: `arr[${q.rear}] = ${value}`,
    explanation: `arr[${q.rear}] = ${value}. ${n ? `No other element moved, and ${values[0]} is still at FRONT.` : 'It is the only element: FRONT and REAR name the same slot.'}`,
    facts: [{ label: 'New REAR element', value }, { label: 'Size', value: q.size() }],
  });

  const behind = q.front > q.rear;
  run.output = `Enqueued ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    title: 'ENQUEUE complete',
    summary: `${value} is at REAR`,
    explanation: `${value} is at REAR, index ${q.rear}. ${n ? `The ${plural(n, 'element')} in front of it will leave first: First In, First Out.` : 'Nothing is in front of it, so it will be the next to leave.'} ${behind ? `REAR (${q.rear}) is now a smaller index than FRONT (${q.front}), but the order still runs from FRONT around the ring to REAR. ` : ''}${q.isFull() ? 'The queue is full; another ENQUEUE would overflow.' : `${plural(capacity - q.size(), 'slot')} left.`}`,
    facts: [{ label: 'Enqueued', value }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { values: run.values() },
  });
  return run.finish();
}

export const enqueueCode = (lang, setup, value) => buildQueueProgram(CIRCULAR, lang, setup, {
  code: {
    cpp: {
      main: [
        [`int value = ${value};`],
        ['try {'],
        ['    q.enqueue(value);', 'call'],
        ['    cout << "Enqueued " << value << endl;', 'report'],
        ['} catch (const overflow_error& e) {'],
        ['    cout << e.what() << ": cannot enqueue " << value << endl;', 'caught'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      main: [
        [`value = ${value}`],
        ['try:'],
        ['    q.enqueue(value)', 'call'],
        ['    print(f"Enqueued {value}")', 'report'],
        ['except OverflowError as e:'],
        ['    print(f"{e}: cannot enqueue {value}")', 'caught'],
        ['q.print()', 'print'],
      ],
    },
  },
});
