/*
 * Traversal from FRONT to REAR for any queue stored in an array. How the index starts,
 * advances and ends comes from the adapter's `walk`, so a circular queue only changes that.
 * A walk that counts the elements (`counter`) adds the variable `visited` to the program.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../execution/QueueRun.js';
import { buildQueueProgram } from '../execution/queueProgram.js';
import { wordsOf } from '../execution/wording.js';

export function traversalStates(adapter, setup) {
  let i = null;
  let visited = 0;
  const run = new QueueRun(adapter, setup, { operation: 'traversal', variant: 'frontToRear', codeCaption: 'Traversal, front to rear' }, (r, f) => ({
    vars: [...endsOf(r.q), { label: 'i', value: i ?? '—' }, { label: 'visited', value: visited }],
    watch: [...endsOf(r.q), { label: 'i', value: i ?? '—' }, { label: 'arr[i]', value: i === null || !r.q.arr[i] || !adapter.walk.inside(r.q, i, visited) ? '—' : r.q.arr[i].value }, watchCondition(f.cond)],
  }));
  const { q } = run;
  const n = setup.values.length;
  const { walk } = adapter;
  const words = wordsOf(adapter);

  run.step({
    line: 'build',
    title: 'Traverse the queue',
    summary: 'Ready',
    explanation: n
      ? `The queue holds ${plural(n, 'element')}, from index ${q.front} (FRONT) to index ${q.rear} (REAR). ${words.readOrder}`
      : 'The queue is empty: FRONT and REAR are -1.',
    facts: [{ label: 'Elements', value: n }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
  });

  const empty = condition('isEmpty()', q.isEmpty());
  run.step({
    line: 'emptyCheck',
    cond: empty,
    title: 'Is the queue empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'front is -1, so there is nothing to read.' : `front is ${q.front}, so there is at least one element to read.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });
  if (empty.result) {
    run.output = '(empty)';
    run.step({
      line: 'emptyPrint',
      phase: 'complete',
      title: 'Nothing to traverse',
      summary: 'The queue is empty',
      explanation: 'The program prints (empty) and returns. No slot was read.',
      facts: [{ label: 'Visited', value: 0 }],
      result: { values: [] },
    });
    return run.finish();
  }

  i = q.front;
  run.step({
    line: 'init',
    title: 'Start at FRONT',
    summary: `i = front = ${i}`,
    explanation: `i starts at FRONT, index ${i}. ${words.first(q)}`,
    status: { [q.arr[i].id]: 'current' },
    facts: [{ label: 'i', value: i }],
  });

  while (walk.inside(q, i, visited)) {
    const el = q.arr[i];
    const cond = condition(walk.condition(q, i, visited), true);
    visited += 1;
    run.count('visited');
    run.output += `${words.show(el)} `;
    run.status[el.id] = 'visited';
    run.step({
      line: 'visit',
      relatedLines: ['loop'],
      cond,
      title: `Read ${el.value}`,
      summary: `arr[${i}] = ${el.value}`,
      explanation: `${cond.text} holds, so i names an occupied slot. arr[${i}] is ${el.value}; it is printed and stays in the queue.`,
      status: { [el.id]: 'current' },
      facts: [{ label: 'Index', value: i }, { label: 'Value', value: el.value }, ...words.facts(el), { label: 'Visited', value: `${visited} of ${n}` }],
    });
    const from = i;
    i = walk.next(q, i);
    const more = walk.inside(q, i, visited);
    const wrap = walk.wraps?.(q, from);
    run.step({
      line: 'move',
      ...(wrap && { wrap: 'i' }),
      title: more ? 'Move towards REAR' : 'Move past REAR',
      summary: `i = ${i}`,
      explanation: `${wrap ? `${wrap} ` : ''}${more ? `i goes from ${from} to ${i}, ${words.next}.` : `i goes from ${from} to ${i}. ${el.value} was the REAR element, so nothing is left to read.`}`,
      status: more ? { [q.arr[i].id]: 'current' } : {},
      facts: [{ label: 'i', value: `${from} → ${i}` }],
    });
  }

  const end = condition(walk.condition(q, i, visited), false);
  run.step({
    line: 'done',
    relatedLines: ['loop'],
    cond: end,
    phase: 'complete',
    title: 'Traversal complete',
    summary: `${plural(n, 'element')} read`,
    explanation: `${end.text} is false, so the loop ends. All ${plural(n, 'element')} were read ${words.readDone}, and the queue is unchanged.`,
    facts: [{ label: 'Visited', value: n }, { label: 'front', value: q.front }, { label: 'rear', value: q.rear }],
    result: { values: run.values() },
  });
  return run.finish();
}

export const traversalCode = (adapter, lang, setup) => buildQueueProgram(adapter, lang, setup, {
  code: {
    cpp: {
      member: [
        ['// Reads every element from FRONT to REAR without removing any'],
        ['void traverse() const {'],
        ['    if (isEmpty()) {', 'emptyCheck'],
        ['        cout << "(empty)" << endl;', 'emptyPrint'],
        ['        return;', 'emptyPrint'],
        ['    }'],
        ['    int i = front;', 'init'],
        ...(adapter.walk.counter ? [['    int visited = 0;', 'init']] : []),
        [`    while (${adapter.walk.cpp.loop}) {`, 'loop'],
        ['        cout << arr[i] << " ";', 'visit'],
        ...(adapter.walk.counter ? [['        visited++;', 'visit']] : []),
        [`        ${adapter.walk.cpp.next}`, 'move'],
        ['    }'],
        ['    cout << endl;', 'done'],
        ['}'],
      ],
      main: [['q.traverse();', 'call']],
    },
    python: {
      member: [
        ['# Reads every element from FRONT to REAR without removing any'],
        ['def traverse(self):'],
        ['    if self.is_empty():', 'emptyCheck'],
        ['        print("(empty)")', 'emptyPrint'],
        ['        return', 'emptyPrint'],
        ['    i = self.front', 'init'],
        ...(adapter.walk.counter ? [['    visited = 0', 'init']] : []),
        [`    while ${adapter.walk.python.loop}:`, 'loop'],
        ['        print(self.arr[i], end=" ")', 'visit'],
        ...(adapter.walk.counter ? [['        visited += 1', 'visit']] : []),
        [`        ${adapter.walk.python.next}`, 'move'],
        ['    print()', 'done'],
      ],
      main: [['q.traverse()', 'call']],
    },
  },
});
