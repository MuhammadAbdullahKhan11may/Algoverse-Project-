/* POP: check for underflow, read the top value, move top down. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { StackRun, plural, topOf, watchCondition } from './StackRun.js';
import { buildStackProgram } from './stackProgram.js';

export function popStates(values, { capacity }) {
  let value = null;
  const run = new StackRun(values, capacity, { operation: 'deletion', variant: 'pop', hand: 1, codeCaption: 'POP' }, (r, f) => ({
    vars: [{ label: 'value', value: value ?? '—' }, { label: 'top', value: topOf(r.main) }, { label: 'size', value: r.main.size() }, { label: 'CAPACITY', value: capacity }],
    watch: [{ label: 'value', value: value ?? '—' }, { label: 'top', value: topOf(r.main) }, watchCondition(f.cond)],
  }));
  const s = run.main;
  const n = values.length;
  const empty = s.isEmpty();

  run.step({
    line: 'build',
    title: 'POP the top element',
    summary: 'Ready',
    explanation: empty
      ? 'The stack is empty (top = -1). POP has nothing to remove, which is an underflow.'
      : `The stack holds ${plural(n, 'element')} and top = ${s.top}. POP can remove one element only: ${s.peek().value}, the last one pushed.`,
    facts: [{ label: 'top', value: s.top }, { label: 'Size', value: n }],
  });

  run.step({
    line: 'call',
    title: 'Call pop()',
    summary: 's.pop()',
    explanation: 'pop takes no position: it always works on the top.',
    facts: [{ label: 'top', value: s.top }],
  });

  const cond = condition(`${s.top} == -1`, empty);
  run.step({
    line: 'popCheck',
    cond,
    title: 'Is the stack empty?',
    summary: `top == -1 is ${empty}`,
    explanation: empty ? 'top is -1, so there is no element to remove.' : `top is ${s.top}, not -1, so there is an element to remove.`,
    facts: [{ label: 'Condition', value: `${cond.text} is ${empty}`, tone: cond.tone }],
  });

  if (empty) {
    run.step({
      line: 'popThrow',
      cond,
      title: 'Stack Underflow',
      summary: 'pop has nothing to return',
      explanation: 'pop reports an underflow and stops before changing top.',
      banner: { kind: 'text', tone: 'swap', text: 'Stack Underflow: the stack is empty' },
      facts: [{ label: 'top', value: s.top }],
    });
    run.output = `Stack Underflow: nothing to pop\n${run.printed()}`;
    run.step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'underflow',
      title: 'POP failed: underflow',
      summary: 'Stack unchanged',
      explanation: 'The program catches the error and prints it. The stack is still empty and top is still -1.',
      facts: [{ label: 'Result', value: 'underflow' }, { label: 'top', value: s.top }],
      result: { values: [] },
    });
    return run.finish();
  }

  const el = s.peek();
  value = el.value;
  run.status[el.id] = 'deleting';
  run.step({
    line: 'popRead',
    title: `Read the top value ${value}`,
    summary: `value = arr[${s.top}] = ${value}`,
    explanation: `value = arr[${s.top}] = ${value}. The value is copied first because top is about to move.`,
    facts: [{ label: 'value', value }],
  });

  const oldTop = s.top;
  run.popTo('value', s);
  run.step({
    line: 'popTop',
    title: 'Move top down',
    summary: `top = ${s.top}`,
    explanation: `top-- changes top from ${oldTop} to ${s.top}. ${value} has left the stack. The array still has that slot, but it is above top, so the next PUSH overwrites it.`,
    facts: [{ label: 'top', value: `${oldTop} → ${s.top}` }, { label: 'New top element', value: s.isEmpty() ? 'none (empty)' : s.peek().value }],
  });

  run.step({
    line: 'popReturn',
    title: `Return ${value}`,
    summary: `return ${value}`,
    explanation: `pop returns the removed value, ${value}, to the caller.`,
    facts: [{ label: 'Returned', value }],
  });

  run.output = `Popped ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    title: 'POP complete',
    summary: `${value} was removed`,
    explanation: `${value} was removed. ${s.isEmpty() ? 'It was the only element, so the stack is empty and top = -1.' : `${s.peek().value} is the new top element at index ${s.top}. The elements below never moved.`}`,
    facts: [{ label: 'Removed', value }, { label: 'top', value: s.top }, { label: 'Size', value: `${s.size()} of ${capacity}` }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

export const popCode = (lang, values, { capacity }) => buildStackProgram(lang, {
  values, capacity,
  code: {
    cpp: {
      main: [
        ['try {'],
        ['    int value = s.pop();', 'call'],
        ['    cout << "Popped " << value << endl;', 'report'],
        ['} catch (const underflow_error& e) {'],
        ['    cout << e.what() << ": nothing to pop" << endl;', 'caught'],
        ['}'],
        ['s.print();', 'print'],
      ],
    },
    python: {
      main: [
        ['try:'],
        ['    value = s.pop()', 'call'],
        ['    print(f"Popped {value}")', 'report'],
        ['except IndexError as e:'],
        ['    print(f"{e}: nothing to pop")', 'caught'],
        ['s.print()', 'print'],
      ],
    },
  },
});
