/*
 * Linear search from FRONT to REAR for any queue stored in an array. It is a member of the
 * queue and reads the slots by index, so no element is removed and the order cannot change.
 * The first match from FRONT is reported. Index steps come from the adapter's `walk`.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { QueueRun, endsOf, plural, watchCondition } from '../execution/QueueRun.js';
import { buildQueueProgram } from '../execution/queueProgram.js';
import { wordsOf } from '../execution/wording.js';

export function searchStates(adapter, setup, target) {
  let i = null;
  let looked = 0;
  let index = null;
  const run = new QueueRun(adapter, setup, { operation: 'searching', variant: 'linear', target, codeCaption: `Linear search for ${target}` }, (r, f) => ({
    vars: [{ label: 'target', value: target }, ...endsOf(r.q), { label: 'i', value: i ?? '—' }, ...(adapter.walk.counter ? [{ label: 'visited', value: looked }] : []), { label: 'result', value: index ?? '—' }],
    watch: [{ label: 'target', value: target }, { label: 'i', value: i ?? '—' }, { label: 'result', value: index ?? '—' }, watchCondition(f.cond)],
  }));
  const { q } = run;
  const n = setup.values.length;
  const { walk } = adapter;
  const words = wordsOf(adapter);

  run.step({
    line: 'build',
    title: `Search for ${target}`,
    summary: 'Ready',
    explanation: n
      ? `search is a member of the queue, so it may read the array slots directly. It looks at ${n === 1 ? 'the only element' : `up to ${n} elements`} from FRONT to REAR and removes nothing.`
      : `The queue is empty, so ${target} cannot be in it.`,
    facts: [{ label: 'Target', value: target }, { label: 'Elements', value: n }],
  });

  const empty = condition('isEmpty()', q.isEmpty());
  if (empty.result) index = -1;
  run.step({
    line: 'emptyCheck',
    relatedLines: empty.result ? ['emptyReturn'] : [],
    cond: empty,
    title: 'Is the queue empty?',
    summary: `isEmpty() is ${empty.result}`,
    explanation: empty.result ? 'front is -1: there is nothing to compare, so search returns -1.' : `front is ${q.front}, so there is at least one element to compare.`,
    facts: [{ label: 'Condition', value: `${empty.text} is ${empty.result}`, tone: empty.tone }],
  });

  if (!empty.result) {
    i = q.front;
    run.step({
      line: 'init',
      title: 'Start at FRONT',
      summary: `i = front = ${i}`,
      explanation: `i starts at index ${i}, ${words.front}. With duplicates, the one nearest to FRONT is therefore found first.`,
      facts: [{ label: 'i', value: i }],
    });
    while (walk.inside(q, i, looked)) {
      const el = q.arr[i];
      const equal = el.value === target;
      const cond = condition(`${el.value} == ${target}`, equal);
      looked += 1;
      run.count('comparisons');
      run.status[el.id] = equal ? 'match' : 'compared';
      run.step({
        line: 'compare',
        relatedLines: ['loop'],
        cond,
        title: `Compare arr[${i}] (${el.value})`,
        summary: `${el.value} ${equal ? '==' : '!='} ${target}`,
        explanation: equal ? `arr[${i}] is ${el.value}, which equals the target.` : `arr[${i}] is ${el.value}, not ${target}. Nothing is known about the next element, so the search goes on.`,
        status: { [el.id]: equal ? 'match' : 'comparing' },
        banner: {
          kind: 'compare', op: equal ? '==' : '≠', tone: equal ? 'match' : 'info',
          left: { label: `arr[${i}]`, value: el.value }, right: { label: 'target', value: target }, verdict: equal ? 'match' : 'no match',
        },
        facts: [{ label: 'Index', value: i }, ...words.facts(el), { label: 'Comparison', value: `${cond.text} is ${equal}`, tone: cond.tone }],
      });
      if (equal) {
        index = i;
        run.step({
          line: 'found',
          cond,
          title: `Return index ${i}`,
          summary: `return ${i}`,
          explanation: `search returns ${i} at once. ${looked < n ? `The ${plural(n - looked, 'element')} behind it ${n - looked === 1 ? 'is' : 'are'} never examined.` : 'It was the last element, at REAR.'}`,
          facts: [{ label: 'Index', value: i }, { label: 'Place from FRONT', value: looked }],
        });
        break;
      }
      const from = i;
      i = walk.next(q, i);
      const wrap = walk.wraps?.(q, from);
      run.step({
        line: 'move',
        ...(wrap && { wrap: 'i' }),
        title: walk.inside(q, i, looked) ? 'Move towards REAR' : 'Move past REAR',
        summary: `i = ${i}`,
        explanation: `${wrap ? `${wrap} ` : ''}${walk.inside(q, i, looked) ? `i goes from ${from} to ${i}, one element closer to REAR.` : `i goes from ${from} to ${i}. The REAR element was already compared.`}`,
        facts: [{ label: 'i', value: `${from} → ${i}` }],
      });
    }
    if (index === null) {
      index = -1;
      const cond = condition(walk.condition(q, i, looked), false);
      run.step({
        line: 'missing',
        relatedLines: ['loop'],
        cond,
        title: 'Every element was compared',
        summary: 'return -1',
        explanation: `${cond.text} is false, so the loop ends. None of the ${plural(n, 'element')} is ${target}: search returns -1.`,
        facts: [{ label: 'Loop condition', value: `${cond.text} is false`, tone: cond.tone }],
      });
    }
  }

  const found = index >= 0;
  const report = found ? `Found ${target} at index ${index}` : `${target} is not in the queue`;
  run.output = `${report}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report', found ? 'reportFound' : 'reportMissing'],
    phase: 'complete',
    outcome: found ? 'found' : 'not-found',
    title: found ? 'Value found' : 'Value not found',
    summary: found ? `Index ${index}` : 'Not in the queue',
    explanation: `${report}, after ${plural(looked, 'comparison')}. Nothing was removed or moved: the queue is exactly as it was.`,
    facts: [{ label: 'Result', value: found ? `index ${index}` : '-1 (not found)' }, ...(found ? [{ label: 'Place from FRONT', value: looked }] : []), { label: 'Comparisons', value: looked }],
    result: { index, values: run.values() },
  });
  return run.finish();
}

export const searchCode = (adapter, lang, setup, target) => buildQueueProgram(adapter, lang, setup, {
  code: {
    cpp: {
      member: [
        ['// Index of the first match from FRONT, or -1'],
        ['int search(int target) const {'],
        ['    if (isEmpty()) {', 'emptyCheck'],
        ['        return -1;', 'emptyReturn'],
        ['    }'],
        ['    int i = front;', 'init'],
        ...(adapter.walk.counter ? [['    int visited = 0;', 'init']] : []),
        [`    while (${adapter.walk.cpp.loop}) {`, 'loop'],
        ...(adapter.walk.counter ? [['        visited++;', 'compare']] : []),
        [`        if (arr[i]${wordsOf(adapter).valueField} == target) {`, 'compare'],
        ['            return i;', 'found'],
        ['        }'],
        [`        ${adapter.walk.cpp.next}`, 'move'],
        ['    }'],
        ['    return -1;', 'missing'],
        ['}'],
      ],
      main: [
        [`int target = ${target};`],
        ['int index = q.search(target);', 'call'],
        ['if (index != -1) {', 'report'],
        ['    cout << "Found " << target << " at index " << index << endl;', 'reportFound'],
        ['} else {'],
        ['    cout << target << " is not in the queue" << endl;', 'reportMissing'],
        ['}'],
        ['q.print();', 'print'],
      ],
    },
    python: {
      member: [
        ['# Index of the first match from FRONT, or -1'],
        ['def search(self, target):'],
        ['    if self.is_empty():', 'emptyCheck'],
        ['        return -1', 'emptyReturn'],
        ['    i = self.front', 'init'],
        ...(adapter.walk.counter ? [['    visited = 0', 'init']] : []),
        [`    while ${adapter.walk.python.loop}:`, 'loop'],
        ...(adapter.walk.counter ? [['        visited += 1', 'compare']] : []),
        [`        if self.arr[i]${wordsOf(adapter).valueField} == target:`, 'compare'],
        ['            return i', 'found'],
        [`        ${adapter.walk.python.next}`, 'move'],
        ['    return -1', 'missing'],
      ],
      main: [
        [`target = ${target}`],
        ['index = q.search(target)', 'call'],
        ['if index != -1:', 'report'],
        ['    print("Found", target, "at index", index)', 'reportFound'],
        ['else:'],
        ['    print(target, "is not in the queue")', 'reportMissing'],
        ['q.print()', 'print'],
      ],
    },
  },
});
