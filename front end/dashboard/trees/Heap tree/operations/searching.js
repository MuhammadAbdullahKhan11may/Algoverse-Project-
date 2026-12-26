/*
 * Linear search, and the largest and smallest value. One of the two is always at the root; for the
 * other one the heap property gives no path, so every element is compared.
 */
import { HeapRun, condition, plural } from '../execution/HeapRun.js';
import { buildProgram } from '../execution/program.js';

/* Compares element after element. Delete Specific Node uses it too. Returns the index or -1. */
export function findValue(run, value, relatedLines = []) {
  const { heap } = run;
  for (let i = 0; i < heap.size; i += 1) {
    const equal = heap.key(i) === value;
    run.v = { value, i };
    run.count('comparisons');
    run.count('visited');
    run.status[run.id(i)] = equal ? 'match' : 'compared';
    run.step({
      line: 'find.equal',
      relatedLines: ['find.loop', ...relatedLines],
      cond: condition(`${heap.key(i)} == ${value}`, equal),
      banner: {
        kind: 'compare', op: equal ? '==' : '!=', tone: equal ? 'match' : 'info',
        left: { label: `index ${i}`, value: heap.key(i) }, right: { label: 'value', value }, verdict: equal ? 'equal' : 'go on',
      },
      title: `Compare index ${i}: ${heap.key(i)}`,
      summary: `${heap.key(i)} ${equal ? '==' : '!='} ${value}`,
      explanation: equal
        ? `The values are equal, so the search ends at index ${i}.`
        : `${heap.key(i)} is not ${value}. The heap does not say on which side ${value} could be, so the next index is checked.`,
      mark: { [i]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Index', value: i }, { label: 'Comparisons', value: run.counters.comparisons }],
    });
    if (equal) return i;
  }
  run.v = { value };
  run.step({
    line: 'find.absent',
    relatedLines: ['find.loop', ...relatedLines],
    title: `${value} is not in the heap`,
    summary: 'return -1',
    explanation: heap.size ? `All ${plural(heap.size, 'element')} were compared, and none of them is ${value}.` : 'The heap is empty, so there is nothing to compare.',
    facts: [{ label: 'Comparisons', value: run.counters.comparisons }],
  });
  return -1;
}

function findExtreme(run, word) {
  const { heap, kind } = run;
  if (!heap.size) {
    run.step({
      line: 'ext.empty',
      cond: condition('size == 0', true),
      title: 'The heap is empty',
      summary: 'return -1',
      explanation: `There is no element, so there is no ${word}.`,
      facts: [{ label: 'Size', value: 0 }],
    });
    return -1;
  }
  run.count('visited');
  if (word === kind.extreme) {
    run.status[run.id(0)] = 'match';
    run.step({
      line: 'ext.root',
      relatedLines: ['ext.empty'],
      cond: condition('size == 0', false),
      title: `The ${word} is the root, ${heap.key(0)}`,
      summary: 'return 0',
      explanation: `In a ${kind.name} ${kind.rule}. So nothing can be ${kind.more} than the root, and no comparison is needed.`,
      facts: [{ label: 'Index', value: 0 }, { label: 'Comparisons', value: 0 }],
    });
    return 0;
  }
  const more = word === 'maximum' ? 'larger' : 'smaller';
  const op = word === 'maximum' ? '>' : '<';
  let best = 0;
  run.v = { best };
  run.step({
    line: 'ext.init',
    relatedLines: ['ext.empty'],
    cond: condition('size == 0', false),
    title: `Start with the root, ${heap.key(0)}`,
    summary: 'best = 0',
    explanation: `The root of a ${kind.name} is its ${kind.extreme}, not its ${word}. The ${word} can be anywhere among the leaves, so all elements are compared.`,
    mark: { 0: 'selected' },
    facts: [{ label: 'Best so far', value: heap.key(0) }],
  });
  for (let i = 1; i < heap.size; i += 1) {
    const old = best;
    const better = op === '>' ? heap.key(i) > heap.key(best) : heap.key(i) < heap.key(best);
    run.count('comparisons');
    run.count('visited');
    if (better) best = i;
    run.v = { best, i };
    run.status[run.id(old)] = 'compared';
    run.status[run.id(i)] = 'compared';
    run.step({
      line: 'ext.compare',
      relatedLines: ['ext.loop'],
      cond: condition(`${heap.key(i)} ${op} ${heap.key(old)}`, better),
      banner: {
        kind: 'compare', op: heap.key(i) === heap.key(old) ? '==' : heap.key(i) > heap.key(old) ? '>' : '<', tone: better ? 'match' : 'info',
        left: { label: `index ${i}`, value: heap.key(i) }, right: { label: 'best', value: heap.key(old) }, verdict: better ? 'new best' : 'keep best',
      },
      title: `Compare ${heap.key(i)} with ${heap.key(old)}`,
      summary: `best = ${best}`,
      explanation: better ? `${heap.key(i)} is ${more} than ${heap.key(old)}, so index ${i} is the best so far.` : `${heap.key(i)} is not ${more} than ${heap.key(old)}, so the best stays at index ${old}.`,
      mark: better ? { [i]: 'selected' } : { [i]: 'comparing', [best]: 'selected' },
      facts: [{ label: 'Best so far', value: heap.key(best) }, { label: 'Comparisons', value: run.counters.comparisons }],
    });
  }
  run.v = { best };
  run.status[run.id(best)] = 'match';
  run.step({
    line: 'ext.done',
    title: `All elements are compared`,
    summary: `return ${best}`,
    explanation: `No element is ${more} than ${heap.key(best)} at index ${best}.`,
    facts: [{ label: 'Index', value: best }, { label: 'Comparisons', value: run.counters.comparisons }],
  });
  return best;
}

const LABELS = { search: 'Linear search', maximum: 'Find maximum', minimum: 'Find minimum' };
const WORDS = { maximum: 'Maximum', minimum: 'Minimum' };

export function searchStates(variant, values, target, kind) {
  const run = new HeapRun(kind, values, { operation: 'searching', variant, codeCaption: LABELS[variant] });
  const { heap } = run;
  const byValue = variant === 'search';
  if (byValue) run.v = { value: target };
  run.step({
    line: 'start',
    title: LABELS[variant],
    summary: 'Ready',
    explanation: `${run.prepared()} ${byValue
      ? `Look for ${target}. A heap has no order between left and right, so the elements are checked one by one.`
      : variant === run.kind.extreme ? `The ${variant} of a ${run.kind.name} is always at the root.` : `The ${variant} of a ${run.kind.name} is not at the root, so all elements have to be compared.`}`,
    facts: [...(byValue ? [{ label: 'Target', value: target }] : []), { label: 'Elements', value: heap.size }],
  });
  const i = byValue ? findValue(run, target) : findExtreme(run, variant);
  const { comparisons, visited } = run.counters;
  const again = byValue && i >= 0 ? heap.keys().flatMap((k, at) => (k === target && at !== i ? [at] : [])) : [];
  run.v = { ...(byValue ? { value: target } : {}), i };
  run.print(byValue ? `${target}: ${i >= 0 ? `index ${i}` : 'not found'}` : `${WORDS[variant]}: ${i >= 0 ? `${heap.key(i)} at index ${i}` : '(empty heap)'}`);
  run.step({
    line: 'report',
    relatedLines: ['main.call'],
    phase: 'complete',
    outcome: i >= 0 ? 'found' : 'not-found',
    title: i < 0 ? (byValue ? `${target} not found` : `No ${variant}`) : byValue ? `Found ${target} at index ${i}` : `${WORDS[variant]}: ${heap.key(i)}`,
    summary: `index ${i}`,
    explanation: i < 0 && !byValue ? 'The heap is empty.' : `${byValue
      ? `The search ended after ${plural(comparisons, 'comparison')} in a heap of ${plural(heap.size, 'element')}.${again.length ? ` ${target} is also at index ${again.join(', ')}; the first index is returned.` : ''}`
      : `The ${variant} is ${heap.key(i)}, at index ${i}. ${comparisons ? `That took ${plural(comparisons, 'comparison')}, one for every other element.` : variant === run.kind.extreme ? 'Only the root was read: O(1).' : 'There is only one element.'}`} The heap did not change.`,
    facts: [
      { label: 'Result', value: i < 0 ? (byValue ? 'not found' : 'empty heap') : byValue ? `index ${i}` : heap.key(i) },
      { label: 'Comparisons', value: comparisons }, { label: 'Elements read', value: visited },
    ],
  });
  return run.finish();
}

export function searchCode(lang, variant, values, target, kind) {
  if (variant === 'search') {
    return buildProgram(lang, kind, values, {
      members: ['find'],
      main: {
        cpp: [
          [`int i = heap.find(${target});`, 'main.call'],
          [`if (i >= 0) cout << "${target}: index " << i << "\\n";`, 'report'],
          [`else cout << "${target}: not found\\n";`, 'report'],
        ],
        python: [[`i = heap.find(${target})`, 'main.call'], [`print("${target}:", f"index {i}" if i >= 0 else "not found")`, 'report']],
      },
    });
  }
  const [cpp, python] = variant === 'maximum' ? ['findMax', 'find_max'] : ['findMin', 'find_min'];
  const word = WORDS[variant];
  return buildProgram(lang, kind, values, {
    members: ['at', cpp],
    main: {
      cpp: [
        [`int i = heap.${cpp}();`, 'main.call'],
        [`if (i >= 0) cout << "${word}: " << heap.at(i) << " at index " << i << "\\n";`, 'report'],
        [`else cout << "${word}: (empty heap)\\n";`, 'report'],
      ],
      python: [[`i = heap.${python}()`, 'main.call'], [`print("${word}:", f"{heap.at(i)} at index {i}" if i >= 0 else "(empty heap)")`, 'report']],
    },
  });
}
