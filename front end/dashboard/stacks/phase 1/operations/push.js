/* PUSH: check for overflow, move top up, write the value. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { StackRun, plural, topOf, watchCondition } from './StackRun.js';
import { buildStackProgram } from './stackProgram.js';

export function pushStates(values, { capacity, value }) {
  const run = new StackRun(values, capacity, { operation: 'insertion', variant: 'push', value, hand: 1, codeCaption: `PUSH ${value}` }, (r, f) => ({
    vars: [{ label: 'value', value }, { label: 'top', value: topOf(r.main) }, { label: 'size', value: f.pending ? r.main.size() - 1 : r.main.size() }, { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value }, { label: 'top', value: topOf(r.main) }, { label: 'CAPACITY', value: capacity }, watchCondition(f.cond)],
  }));
  const s = run.main;
  const n = values.length;
  const full = s.isFull();

  run.step({
    line: 'build',
    title: `PUSH ${value}`,
    summary: 'Ready',
    explanation: `The stack holds ${plural(n, 'element')} of ${capacity} (top = ${s.top}). PUSH can add a value in one place only: on the top.`,
    facts: [{ label: 'Value', value }, { label: 'top', value: s.top }, { label: 'Capacity', value: capacity }],
  });

  run.held.value = { id: 'new', value };
  run.status.new = 'new';
  run.step({
    line: 'call',
    title: `Call push(${value})`,
    summary: `s.push(${value})`,
    explanation: `push receives ${value}. It is not in the stack yet.`,
    facts: [{ label: 'value', value }],
  });

  const cond = condition(`${s.top} == ${capacity - 1}`, full);
  run.step({
    line: 'pushCheck',
    cond,
    title: 'Is the stack full?',
    summary: `top == CAPACITY - 1 is ${full}`,
    explanation: full
      ? `top is ${s.top}, the last index of the array. There is no free slot for ${value}.`
      : `top is ${s.top} and the last index is ${capacity - 1}, so there is a free slot.`,
    facts: [{ label: 'Condition', value: `${cond.text} is ${full}`, tone: cond.tone }],
  });

  if (full) {
    run.step({
      line: 'pushThrow',
      cond,
      title: 'Stack Overflow',
      summary: 'push refuses the value',
      explanation: `push reports an overflow and stops before changing top or the array. ${value} is rejected.`,
      banner: { kind: 'text', tone: 'swap', text: `Stack Overflow: all ${capacity} slots are in use` },
      facts: [{ label: 'top', value: s.top }],
    });
    delete run.held.value;
    run.output = `Stack Overflow: cannot push ${value}\n${run.printed()}`;
    run.step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'overflow',
      title: 'PUSH failed: overflow',
      summary: 'Stack unchanged',
      explanation: `The program catches the error and prints it. The stack still holds the same ${plural(n, 'element')} and top is still ${s.top}.`,
      facts: [{ label: 'Result', value: 'overflow' }, { label: 'top', value: s.top }],
      result: { values: run.topToBottom().reverse() },
    });
    return run.finish();
  }

  // The two writes of push, one step each. Between them top names a slot without a value: marked pending.
  const oldTop = s.top;
  s.top += 1;
  s.arr[s.top] = null;
  run.step({
    line: 'pushTop',
    pending: true,
    title: 'Move top up',
    summary: `top = ${s.top}`,
    explanation: `top++ changes top from ${oldTop} to ${s.top}${n === 0 ? ', the first slot of the array' : ''}. The push is only half done: slot ${s.top} is reserved but not filled yet.`,
    facts: [{ label: 'top', value: `${oldTop} → ${s.top}` }, { label: 'Push', value: 'in progress' }],
  });

  s.arr[s.top] = run.held.value;
  delete run.held.value;
  run.count('pushes');
  run.status.new = 'inserted';
  run.step({
    line: 'pushWrite',
    title: `Store ${value} at index ${s.top}`,
    summary: `arr[${s.top}] = ${value}`,
    explanation: `arr[${s.top}] = ${value}. ${value} is the new top element. ${n ? `Nothing else moved: ${values[n - 1]} is still at index ${n - 1}, now directly below it.` : 'It is both the top and the bottom of the stack.'}`,
    facts: [{ label: 'New top element', value }, { label: 'Size', value: s.size() }],
  });

  run.output = `Pushed ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    title: 'PUSH complete',
    summary: `${value} is on top`,
    explanation: `${value} is on top at index ${s.top}, so it will be the first to leave: Last In, First Out. ${s.isFull() ? 'The stack is now full; another PUSH would overflow.' : `${plural(capacity - s.size(), 'free slot')} left.`}`,
    facts: [{ label: 'Pushed', value }, { label: 'top', value: s.top }, { label: 'Size', value: `${s.size()} of ${capacity}` }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

export const pushCode = (lang, values, { capacity, value }) => buildStackProgram(lang, {
  values, capacity,
  code: {
    cpp: {
      main: [
        [`int value = ${value};`],
        ['try {'],
        ['    s.push(value);', 'call'],
        ['    cout << "Pushed " << value << endl;', 'report'],
        ['} catch (const overflow_error& e) {'],
        ['    cout << e.what() << ": cannot push " << value << endl;', 'caught'],
        ['}'],
        ['s.print();', 'print'],
      ],
    },
    python: {
      main: [
        [`value = ${value}`],
        ['try:'],
        ['    s.push(value)', 'call'],
        ['    print(f"Pushed {value}")', 'report'],
        ['except OverflowError as e:'],
        ['    print(f"{e}: cannot push {value}")', 'caught'],
        ['s.print()', 'print'],
      ],
    },
  },
});
