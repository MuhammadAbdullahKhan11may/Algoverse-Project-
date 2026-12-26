/* Delete Front and Delete Rear: check for underflow, read that end, move it one slot inwards around the ring (or reset both to -1). */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../../shared/execution/QueueRun.js';
import { buildQueueProgram } from '../../shared/execution/queueProgram.js';
import { DEQUE, keysOf } from '../deque.js';

const NAME = { front: 'deleteFront', rear: 'deleteRear' };
const LABEL = { front: 'Delete Front', rear: 'Delete Rear' };

export function deleteStates(setup, end, deque = DEQUE) {
  const { capacity } = setup;
  const n = setup.values.length;
  const atFront = end === 'front';
  const END = end.toUpperCase();
  const OTHER = atFront ? 'REAR' : 'FRONT';
  const k = keysOf('delete', end);
  let value = null;
  const run = new QueueRun(deque, setup, { operation: 'deletion', variant: NAME[end], hand: 1, codeCaption: LABEL[end] }, (r, f) => ({
    vars: [{ label: 'value', value: value ?? '—' }, ...endsOf(r.q), { label: 'count', value: r.q.size() }, { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value: value ?? '—' }, ...endsOf(r.q), { label: 'count', value: r.q.size() }, watchCondition(f.cond)],
  }));
  const { q } = run;
  const step = (fields) => run.step({ ...(run.states.length && { activeEnd: end }), ...fields });

  step({
    line: 'build',
    title: LABEL[end],
    summary: 'Ready',
    explanation: n
      ? `The deque holds ${plural(n, 'element')} and is open at both ends. This time the element at ${END} leaves: ${q.arr[q[end]].value}.`
      : 'The deque is empty: count is 0, and FRONT and REAR are -1.',
    facts: [{ label: 'Elements', value: n }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
  });

  const empty = condition(`${n} == 0`, q.isEmpty());
  step({
    line: k('check'),
    relatedLines: ['call'],
    cond: empty,
    title: 'Is the deque empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'count is 0: there is no element to remove.' : `count is ${n}, so there is an element to remove.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });

  if (empty.result) {
    step({
      line: k('throw'),
      cond: empty,
      title: 'Deque Underflow',
      summary: `${NAME[end]} has nothing to return`,
      explanation: `${NAME[end]} reports an underflow and stops before reading the array. front and rear stay -1.`,
      banner: { kind: 'text', tone: 'swap', text: 'Deque Underflow: the deque is empty' },
      facts: [{ label: 'front', value: -1 }, { label: 'rear', value: -1 }],
    });
    run.output = `Deque Underflow: nothing to delete\n${run.printed()}`;
    step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'underflow',
      title: `${LABEL[end]} failed: underflow`,
      summary: 'Deque still empty',
      explanation: 'The program catches the error and prints it. The deque is still empty.',
      facts: [{ label: 'Result', value: 'underflow' }],
      result: { values: [] },
    });
    return run.finish();
  }

  const from = q[end];
  const el = q.arr[from];
  value = el.value;
  step({
    line: k('read'),
    title: `Read ${value} at ${END}`,
    summary: `value = arr[${from}] = ${value}`,
    explanation: `value keeps a copy of arr[${end}], slot ${from}. ${value} is still in the deque until ${END} moves.`,
    status: { [el.id]: 'deleting' },
    facts: [{ label: 'value', value }, { label: 'Index', value: from }],
  });

  const last = condition(`${n} == 1`, n === 1);
  step({
    line: k('last'),
    cond: last,
    title: 'Is it the only element?',
    summary: `count == 1 is ${last.result}`,
    explanation: last.result ? `count is 1: ${value} is at both ends, and the deque will be empty.` : `count is ${n}, so other elements stay. ${OTHER} does not move.`,
    status: { [el.id]: 'deleting' },
    facts: [{ label: 'Condition', value: `${last.text} is ${last.result}`, tone: last.tone }],
  });

  run.held.value = q[NAME[end]]();
  run.count('deletions');
  run.status[el.id] = 'deleting';
  const to = q[end];
  const wrapped = !last.result && (atFront ? to < from : to > from);
  const formula = atFront ? `(${from} + 1) % ${capacity} = ${to}` : `(${from} - 1 + ${capacity}) % ${capacity} = ${to}`;
  step({
    line: last.result ? k('reset') : k('move'),
    freed: from,
    title: last.result ? 'Reset FRONT and REAR' : wrapped ? `${END} wraps around to ${to}` : atFront ? 'Move FRONT forward' : 'Move REAR backward',
    summary: last.result ? 'front = -1, rear = -1' : `${end} = ${to}`,
    explanation: last.result
      ? 'The deque is empty, so count is 0 and both pointers go back to -1. The next insertion, at either end, starts at index 0 again.'
      : `${end} = ${formula}. ${wrapped ? `${END} was in the ${atFront ? 'last' : 'first'} slot, so it continues at the ${atFront ? 'first' : 'last'} one. ` : ''}count is now ${q.size()}. ${value} is no longer in the deque, and slot ${from} is free for either end. No element was shifted.`,
    facts: [{ label: end, value: `${from} → ${to}` }, { label: 'count', value: `${n} → ${q.size()}` }, { label: 'Freed slot', value: from }],
  });

  run.output = `Deleted ${value} from ${END}\n${run.printed()}`;
  step({
    line: 'print',
    relatedLines: [k('return'), 'report'],
    phase: 'complete',
    outcome: NAME[end],
    freed: from,
    title: `${LABEL[end]} complete`,
    summary: `${value} was removed`,
    explanation: `${NAME[end]} returns ${value}. ${q.isEmpty() ? 'The deque is empty.' : `FRONT is now ${q.peekFront().value} and REAR is ${q.peekRear().value}.`} ${plural(capacity - q.size(), 'slot')} can take new elements.`,
    facts: [{ label: 'Deleted', value }, { label: 'From', value: END }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }, { label: 'Size', value: `${q.size()} of ${capacity}` }],
    result: { removed: value, values: run.values() },
  });
  return run.finish();
}

const PY = { front: 'delete_front', rear: 'delete_rear' };
export const deleteCode = (lang, setup, end, deque = DEQUE) => buildQueueProgram(deque, lang, setup, {
  uses: end === 'rear' ? ['deleteRear'] : [],
  code: {
    cpp: {
      main: [
        ['try {'],
        [`    int value = q.${NAME[end]}();`, 'call'],
        [`    cout << "Deleted " << value << " from ${end.toUpperCase()}" << endl;`, 'report'],
        ['} catch (const underflow_error& e) {'],
        ['    cout << e.what() << ": nothing to delete" << endl;', 'caught'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      main: [
        ['try:'],
        [`    value = q.${PY[end]}()`, 'call'],
        [`    print(f"Deleted {value} from ${end.toUpperCase()}")`, 'report'],
        ['except IndexError as e:'],
        ['    print(f"{e}: nothing to delete")', 'caught'],
        ['q.print()', 'print'],
      ],
    },
  },
});
