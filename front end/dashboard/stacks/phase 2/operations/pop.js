/* POP: check for underflow, remember the top node and its value, move top down, free the node. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { LinkedRun, nodeText, plural, topText, watchCondition } from './LinkedRun.js';
import { buildLinkedProgram } from './linkedProgram.js';

export function popStates(values) {
  let value = null;
  let old; // undefined: not declared yet, false: the node was freed
  const oldText = () => (old === false ? 'freed' : nodeText(old));
  const run = new LinkedRun(values, { operation: 'deletion', variant: 'pop', hand: 1, codeCaption: 'POP' }, (r, f) => ({
    vars: [{ label: 'value', value: value ?? '—' }, { label: 'top', value: topText(r.main) }, { label: 'old', value: oldText() }],
    watch: [{ label: 'old', value: oldText() }, { label: 'value', value: value ?? '—' }, { label: 'top', value: topText(r.main) }, watchCondition(f.cond)],
  }));
  const s = run.main;
  const n = values.length;
  const empty = s.isEmpty();

  run.step({
    line: 'build',
    title: 'POP the top node',
    summary: 'Ready',
    explanation: empty
      ? 'The stack is empty (top is null). POP has nothing to remove, which is an underflow.'
      : `The stack holds ${plural(n, 'node')}. POP can remove one node only: ${s.peek().value}, the last one pushed.`,
    facts: [{ label: 'top', value: topText(s) }, { label: 'Nodes', value: n }],
  });

  run.step({
    line: 'call',
    title: 'Call pop()',
    summary: 's.pop()',
    explanation: 'pop takes no position: it always works on the top node.',
    facts: [{ label: 'top', value: topText(s) }],
  });

  const cond = condition('top == null', empty);
  run.step({
    line: 'popCheck',
    cond,
    title: 'Is the stack empty?',
    summary: `top == null is ${empty}`,
    explanation: empty ? 'top is null, so there is no node to remove.' : `top points to ${s.peek().value}, so there is a node to remove.`,
    facts: [{ label: 'Condition', value: `${cond.text} is ${empty}`, tone: cond.tone }],
  });

  if (empty) {
    run.step({
      line: 'popThrow',
      cond,
      title: 'Stack Underflow',
      summary: 'pop has nothing to return',
      explanation: 'pop reports an underflow and stops. Without this check it would read through a null pointer.',
      banner: { kind: 'text', tone: 'swap', text: 'Stack Underflow: the stack is empty' },
      facts: [{ label: 'top', value: 'null' }],
    });
    run.output = `Stack Underflow: nothing to pop\n${run.printed()}`;
    run.step({
      line: 'print',
      relatedLines: ['caught'],
      phase: 'complete',
      outcome: 'underflow',
      title: 'POP failed: underflow',
      summary: 'Stack unchanged',
      explanation: 'The program catches the error and prints it. The stack is still empty and top is still null.',
      facts: [{ label: 'Result', value: 'underflow' }, { label: 'top', value: 'null' }],
      result: { values: [] },
    });
    return run.finish();
  }

  old = s.top;
  const el = old.data;
  run.pointers = { old };
  run.status[el.id] = 'deleting';
  run.step({
    line: 'popOld',
    title: 'Remember the top node',
    summary: `old = top → ${el.value}`,
    explanation: `old points to the same node as top. It is needed because top is about to move, and the node must still be reachable to be freed.`,
    facts: [{ label: 'old', value: nodeText(old) }],
  });

  value = el.value;
  run.held.value = { id: 'copy', value };
  run.status.copy = 'deleting';
  run.step({
    line: 'popRead',
    title: `Save the value ${value}`,
    summary: `value = old->data = ${value}`,
    explanation: `The value is copied out now, because the node's memory may not be read after it is freed.`,
    facts: [{ label: 'value', value }],
  });

  s.top = old.next;
  run.loose = old;
  const below = s.top ? s.top.data.value : null;
  run.step({
    line: 'popTop',
    title: below === null ? 'Set TOP to null' : `Move TOP to ${below}`,
    summary: `top = old->next ${below === null ? '= null' : `→ ${below}`}`,
    explanation: `${below === null ? `${value} was the only node, so top becomes null: the stack is empty.` : `top now points to ${below}, the node below.`} The node ${value} is no longer in the stack, but it still uses memory.`,
    facts: [{ label: 'top', value: `${value} → ${below ?? 'null'}` }, { label: 'Pop', value: 'in progress' }],
  });

  s.heap.free(old);
  old = false;
  run.loose = null;
  run.pointers = {};
  run.count('pops');
  run.step({
    line: 'popFree',
    title: `Free the node ${value}`,
    summary: 'delete old',
    explanation: 'The removed node is given back to the system. old now holds an address that must not be used, and it disappears when pop returns.',
    facts: [{ label: 'Nodes freed', value: 1 }, { label: 'Nodes left', value: n - 1 }],
  });

  run.output = `Popped ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report', 'popReturn'],
    phase: 'complete',
    title: 'POP complete',
    summary: `${value} was removed`,
    explanation: `pop returned ${value}. ${below === null ? 'The stack is empty now.' : `${below} is the new top.`} No other node was read or changed.`,
    facts: [{ label: 'Popped', value }, { label: 'top', value: topText(s) }, { label: 'Nodes', value: n - 1 }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

export const popCode = (lang, values) => buildLinkedProgram(lang, {
  values,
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
        ['    print("Popped", value)', 'report'],
        ['except IndexError as e:'],
        ['    print(f"{e}: nothing to pop")', 'caught'],
        ['s.print()', 'print'],
      ],
    },
  },
});
