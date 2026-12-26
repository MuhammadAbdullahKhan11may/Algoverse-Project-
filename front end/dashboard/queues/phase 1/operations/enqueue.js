/* ENQUEUE on a linear queue: check for overflow, move REAR (or start both at 0), write the value. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { LINEAR } from '../linearQueue.js';

export function enqueueStates(setup, value) {
  const { values, capacity } = setup;
  const n = values.length;
  const run = new QueueRun(LINEAR, setup, { operation: 'insertion', variant: 'enqueue', value, hand: 1, codeCaption: `ENQUEUE ${value}` }, (r, f) => ({
    vars: [{ label: 'value', value }, ...endsOf(r.q), { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value }, ...endsOf(r.q), watchCondition(f.cond)],
  }));
  const { q } = run;
  const freed = Math.max(q.front, 0);

  run.step({
    line: 'build',
    title: `ENQUEUE ${value}`,
    summary: 'Ready',
    explanation: `The queue holds ${plural(n, 'element')} in ${plural(capacity, 'slot')}. A new element can only enter at REAR: it arrived last, so it must be served last.`,
    facts: [{ label: 'Value', value }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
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

  const full = condition(`${q.rear} == ${capacity - 1}`, q.isFull());
  run.step({
    line: 'enqCheck',
    cond: full,
    title: 'Is REAR in the last slot?',
    summary: `rear == CAPACITY - 1 is ${full.result}`,
    explanation: full.result
      ? `rear is ${q.rear}, the last index. REAR cannot move forward, and a linear queue never goes back to index 0.`
      : `rear is ${q.rear} and the last index is ${capacity - 1}, so there is a slot behind REAR.`,
    facts: [{ label: 'Condition', value: `${full.text} is ${full.result}`, tone: full.tone }],
  });

  if (full.result) {
    const wasted = freed ? `${plural(freed, 'slot')} before FRONT ${freed === 1 ? 'is' : 'are'} empty, but a linear queue cannot reuse ${freed === 1 ? 'it' : 'them'}.` : `All ${plural(capacity, 'slot')} hold elements.`;
    run.step({
      line: 'enqThrow',
      cond: full,
      title: 'Queue Overflow',
      summary: 'enqueue refuses the value',
      explanation: `enqueue reports an overflow before changing anything. ${wasted}`,
      banner: { kind: 'text', tone: 'swap', text: freed ? `Queue Overflow: REAR is at the end, although ${plural(freed, 'slot')} at the start ${freed === 1 ? 'is' : 'are'} empty` : 'Queue Overflow: every slot is in use' },
      facts: [{ label: 'rear', value: q.rear }, { label: 'Empty slots before FRONT', value: freed }],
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
      explanation: `The program catches the error and prints it. The queue still holds the same ${plural(n, 'element')}. ${freed ? 'A circular queue would use the empty slots at the start.' : 'An element must leave first, and because both ends only move forward, the queue must even become empty before slots are usable again.'}`,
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
  run.step({
    line: empty.result ? 'enqFirst' : 'enqRear',
    pending: true,
    title: empty.result ? 'Set FRONT and REAR to 0' : 'Move REAR forward',
    summary: empty.result ? 'front = 0, rear = 0' : `rear = ${q.rear}`,
    explanation: `${empty.result ? 'Both pointers now name slot 0.' : `rear++ changes rear from ${oldRear} to ${q.rear}.`} The enqueue is only half done: slot ${q.rear} is reserved but not filled yet.`,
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

  run.output = `Enqueued ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    title: 'ENQUEUE complete',
    summary: `${value} is at REAR`,
    explanation: `${value} is at REAR, index ${q.rear}. ${n ? `The ${plural(n, 'element')} in front of it will leave first: First In, First Out.` : 'Nothing is in front of it, so it will be the next to leave.'} ${q.isFull() ? 'REAR is now in the last slot; another ENQUEUE would overflow.' : `${plural(capacity - 1 - q.rear, 'slot')} left behind REAR.`}`,
    facts: [{ label: 'Enqueued', value }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { values: run.values() },
  });
  return run.finish();
}

export const enqueueCode = (lang, setup, value) => buildQueueProgram(LINEAR, lang, setup, {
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
