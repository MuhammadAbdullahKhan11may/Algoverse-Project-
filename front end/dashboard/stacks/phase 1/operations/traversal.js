/* Traversal: the stack's own display routine reads its array from index top down to 0. Nothing is removed. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { StackRun, plural, topOf, watchCondition } from './StackRun.js';
import { buildStackProgram } from './stackProgram.js';

export function traversalStates(values, { capacity }) {
  let i = null;
  let visited = 0;
  const item = (run) => (i !== null && i >= 0 ? run.main.arr[i] : null);
  const run = new StackRun(values, capacity, { operation: 'traversal', variant: 'topDown', codeCaption: 'Traversal, top to bottom' }, (r, f) => ({
    index: i,
    vars: [{ label: 'top', value: topOf(r.main) }, { label: 'i', value: i ?? '—' }, { label: 'arr[i]', value: item(r)?.value ?? '—' }, { label: 'visited', value: visited }],
    watch: [{ label: 'top', value: topOf(r.main) }, { label: 'i', value: i ?? '—' }, { label: 'arr[i]', value: item(r)?.value ?? '—' }, watchCondition(f.cond)],
  }));
  const n = values.length;

  run.step({
    line: 'build',
    title: 'Traverse from top to bottom',
    summary: 'Ready',
    explanation: n
      ? `The stack holds ${plural(n, 'element')} and top = ${n - 1}. The last element pushed (${values[n - 1]}) is read first: Last In, First Out.`
      : 'The stack is empty (top = -1), so there is nothing to read.',
    facts: [{ label: 'top', value: n - 1 }, { label: 'Elements', value: n }],
  });

  i = run.main.top;
  run.step({
    line: 'init',
    title: 'Start at the top',
    summary: `i = top = ${i}`,
    explanation: n
      ? `i starts at top (${i}), the index of the element pushed last. top itself does not change during a traversal.`
      : 'i = top = -1: there is no element at this index.',
    facts: [{ label: 'i', value: i }],
  });

  while (i >= 0) {
    const el = run.main.arr[i];
    const cond = condition(`${i} >= 0`, true);
    visited += 1;
    run.count('visited');
    run.output += `${el.value} `;
    run.status[el.id] = 'current';
    run.step({
      line: 'visit',
      relatedLines: ['loop'],
      cond,
      title: `Read index ${i}`,
      summary: `arr[${i}] = ${el.value}`,
      explanation: `i is ${i}, so the loop runs and prints arr[${i}] = ${el.value}${i === run.main.top ? ', the top element' : i === 0 ? ', the bottom element: it was pushed first and is read last' : ''}.`,
      facts: [{ label: 'Index', value: i }, { label: 'Value', value: el.value }, { label: 'Loop condition', value: `${cond.text} is true`, tone: cond.tone }],
    });
    run.status[el.id] = 'visited';
    i -= 1;
    run.step({
      line: 'move',
      title: 'Move one slot down',
      summary: `i = ${i}`,
      explanation: i >= 0
        ? `i-- moves to index ${i}, the element that was pushed just before ${el.value}.`
        : `i-- makes i = -1. Index 0 was the bottom, so no element is left.`,
      facts: [{ label: 'i', value: i }],
    });
  }

  const cond = condition(`${i} >= 0`, false);
  run.step({
    line: 'done',
    relatedLines: ['loop'],
    cond,
    phase: 'complete',
    title: 'Traversal complete',
    summary: `${plural(n, 'element')} read`,
    explanation: `i is -1, so the loop ends. ${n ? `All ${plural(n, 'element')} were read from top to bottom, the reverse of the order they were pushed.` : 'Nothing was printed.'} The stack is unchanged.`,
    facts: [{ label: 'Elements read', value: n }, { label: 'Loop condition', value: `${cond.text} is false`, tone: cond.tone }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

export const traversalCode = (lang, values, { capacity }) => buildStackProgram(lang, {
  values, capacity, traverse: true,
  code: { cpp: { main: [['s.traverse();', 'call']] }, python: { main: [['s.traverse()', 'call']] } },
});
