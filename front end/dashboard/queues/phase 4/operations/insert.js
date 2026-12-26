/* Insert Front and Insert Rear: check for overflow, move that end one slot outwards around the ring, write the value. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { DEQUE, keysOf } from '../deque.js';

const NAME = { front: 'insertFront', rear: 'insertRear' };
const LABEL = { front: 'Insert Front', rear: 'Insert Rear' };

export function insertStates(setup, value, end, deque = DEQUE) {
  const { values, capacity } = setup;
  const n = values.length;
  const atFront = end === 'front';
  const END = end.toUpperCase();
  const OTHER = atFront ? 'REAR' : 'FRONT';
  const k = keysOf('insert', end);
  const run = new QueueRun(deque, setup, { operation: 'insertion', variant: NAME[end], value, hand: 1, codeCaption: `${LABEL[end]}: ${value}` }, (r, f) => ({
    vars: [{ label: 'value', value }, ...endsOf(r.q), { label: 'count', value: r.q.size() }, { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value }, ...endsOf(r.q), { label: 'count', value: r.q.size() }, watchCondition(f.cond)],
  }));
  const { q } = run;
  const step = (fields) => run.step({ ...(run.states.length && { activeEnd: end }), ...fields });

  step({
    line: 'build',
    title: `${LABEL[end]}: ${value}`,
    summary: 'Ready',
    explanation: `The deque holds ${plural(n, 'element')} in ${plural(capacity, 'slot')} and is open at both ends. This time the new element enters at ${END}${n ? `, ${atFront ? 'before' : 'behind'} ${q.arr[q[end]].value}` : ''}.`,
    facts: [{ label: 'Value', value }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Free slots', value: capacity - n }],
  });

  run.held.value = { id: 'new', value };
  run.status.new = 'new';
  step({
    line: 'call',
    title: `Call ${NAME[end]}(${value})`,
    summary: `q.${NAME[end]}(${value})`,
    explanation: `${NAME[end]} receives ${value}. It is not in the deque yet.`,
    facts: [{ label: 'value', value }],
  });

  const full = condition(`${n} == ${capacity}`, q.isFull());
  step({
    line: k('check'),
    cond: full,
    title: 'Is the deque full?',
    summary: `isFull() is ${full.result}`,
    explanation: full.result
      ? `count is ${n}, the same as CAPACITY. Every slot holds an element, so there is no room at either end.`
      : `count is ${n} and CAPACITY is ${capacity}, so ${plural(capacity - n, 'slot')} ${capacity - n === 1 ? 'is' : 'are'} free. Both ends can use any free slot.`,
    facts: [{ label: 'Condition', value: `${full.text} is ${full.result}`, tone: full.tone }, { label: 'Free slots', value: capacity - n }],
  });

  if (full.result) {
    step({
      line: k('throw'),
      cond: full,
      title: 'Deque Overflow',
      summary: `${NAME[end]} refuses the value`,
      explanation: `${NAME[end]} reports an overflow before changing anything. Moving ${END} would put it on a slot that is in use, and the write would destroy that element.`,
      banner: { kind: 'text', tone: 'swap', text: `Deque Overflow: ${capacity === 1 ? 'the only slot is' : `all ${capacity} slots are`} in use` },
      facts: [{ label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${n} of ${capacity}` }],
    });
    delete run.held.value;
    run.output = `Deque Overflow: cannot insert ${value}\n${run.printed()}`;
    step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'overflow',
      title: `${LABEL[end]} failed: overflow`,
      summary: 'Deque unchanged',
      explanation: `The program catches the error and prints it. The deque still holds the same ${plural(n, 'element')}. One deletion at either end is enough to make room.`,
      facts: [{ label: 'Result', value: 'overflow' }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
      result: { values: run.values() },
    });
    return run.finish();
  }

  const empty = condition(`${n} == 0`, q.isEmpty());
  step({
    line: k('empty'),
    cond: empty,
    title: 'Is the deque empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'count is 0. The first element will be at FRONT and at REAR, so both must be set.' : `count is ${n}. ${OTHER} stays where it is; only ${END} moves.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });

  // The end moves first and the slot is written next. Between the two the state is marked pending.
  const from = q[end];
  q.open(end);
  const to = q[end];
  const wrapped = !empty.result && (atFront ? to > from : to < from);
  const formula = atFront ? `(${from} - 1 + ${capacity}) % ${capacity} = ${to}` : `(${from} + 1) % ${capacity} = ${to}`;
  step({
    line: empty.result ? k('first') : k('move'),
    pending: true,
    ...(atFront && { gap: to }),
    title: empty.result ? 'Set FRONT and REAR to 0' : wrapped ? `${END} wraps around to ${to}` : atFront ? 'Move FRONT backward' : 'Move REAR forward',
    summary: empty.result ? 'front = 0, rear = 0' : `${end} = ${to}`,
    explanation: `${empty.result
      ? 'Both pointers now name slot 0.'
      : `${end} = ${formula}. ${wrapped ? `${END} was in the ${atFront ? 'first' : 'last'} slot, so it continues at the ${atFront ? 'last' : 'first'} one.` : ''}${
        atFront
          ? (wrapped ? ` Adding ${capacity} avoids the index -1.` : `Adding ${capacity} matters only at index 0; here the modulo takes it off again.`)
          : (wrapped ? '' : 'The modulo changes nothing here, because REAR was not in the last slot.')}`} count is now ${q.size()}. Slot ${to} is reserved but not filled yet.`,
    facts: [{ label: end, value: `${from} → ${to}` }, { label: 'count', value: `${n} → ${q.size()}` }, { label: 'Insertion', value: 'in progress' }],
  });

  q.write(end, run.held.value);
  delete run.held.value;
  run.count('insertions');
  run.status.new = 'inserted';
  step({
    line: k('write'),
    title: `Store ${value} at index ${to}`,
    summary: `arr[${to}] = ${value}`,
    explanation: `arr[${end}] = ${value} fills slot ${to}. ${n ? `No other element moved, and ${atFront ? `${values[n - 1]} is still at REAR` : `${values[0]} is still at FRONT`}.` : 'It is the only element: FRONT and REAR name the same slot.'}`,
    facts: [{ label: `New ${END} element`, value }, { label: 'Size', value: q.size() }],
  });

  run.output = `Inserted ${value} at ${END}\n${run.printed()}`;
  step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    outcome: NAME[end],
    title: `${LABEL[end]} complete`,
    summary: `${value} is at ${END}`,
    explanation: `${value} is at ${END}, index ${to}. ${n
      ? `deleteFront would now remove ${q.peekFront().value}, and deleteRear would remove ${q.peekRear().value}.`
      : 'It is the only element, so either deletion would remove it.'} ${q.isFull() ? 'The deque is full; another insertion would overflow.' : `${plural(capacity - q.size(), 'slot')} left.`}`,
    facts: [{ label: 'Inserted', value }, { label: 'At', value: END }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { values: run.values() },
  });
  return run.finish();
}

const PY = { front: 'insert_front', rear: 'insert_rear' };
export const insertCode = (lang, setup, value, end, deque = DEQUE) => buildQueueProgram(deque, lang, setup, {
  uses: end === 'front' ? ['insertFront'] : [],
  code: {
    cpp: {
      main: [
        [`int value = ${value};`],
        ['try {'],
        [`    q.${NAME[end]}(value);`, 'call'],
        [`    cout << "Inserted " << value << " at ${end.toUpperCase()}" << endl;`, 'report'],
        ['} catch (const overflow_error& e) {'],
        ['    cout << e.what() << ": cannot insert " << value << endl;', 'caught'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      main: [
        [`value = ${value}`],
        ['try:'],
        [`    q.${PY[end]}(value)`, 'call'],
        [`    print(f"Inserted {value} at ${end.toUpperCase()}")`, 'report'],
        ['except OverflowError as e:'],
        ['    print(f"{e}: cannot insert {value}")', 'caught'],
        ['q.print()', 'print'],
      ],
    },
  },
});
