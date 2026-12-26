/*
 * Linear search execution engine.
 *
 * Produces execution states with the same core shape as Phase 1's traversal
 * states (step, phase, title, explanation, line, relatedLines, stats), plus
 * search-specific fields that the shared Phase 1 components understand:
 *
 *   algorithm     'linear'
 *   array, n, target
 *   cells         visual status of every index:
 *                 'default' | 'current' | 'compared' | 'found' | 'unchecked'
 *   pointers      [{ id: 'i', index }]   (index may be n once the loop ends)
 *   currentIndex  index being compared (null when ready / complete)
 *   currentValue  arr[currentIndex]
 *   comparison    { text, result, relation } or null
 *   result        { found, index, comparisons, reason } on the final state
 *   facts         rows for the Execution Steps card
 *   watch         variables for the code viewer
 *   output        program output so far
 *   summary       one-line label for the step list
 *   outcome       'found' | 'notfound' on the final state
 */

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const listValues = (array, indexes) => indexes.map((i) => array[i]).join(', ');

function relationOf(value, target) {
  if (value === target) return 'equal';
  return value < target ? 'less' : 'greater';
}

export function generateLinearStates(values, target) {
  const array = [...values];
  const n = array.length;
  if (n === 0 || target == null || Number.isNaN(target)) return [];

  const firstMatch = array.indexOf(target);
  const states = [];
  let comparisons = 0;

  const make = (fields) => {
    const examined = fields.examined ?? comparisons;
    const state = {
      algorithm: 'linear',
      array,
      n,
      target,
      currentIndex: null,
      currentValue: null,
      comparison: null,
      result: null,
      outcome: null,
      output: '',
      codeCaption: `Linear search · target ${target}`,
      ...fields,
      step: states.length,
    };
    state.stats = {
      comparisons,
      examined,
      remaining: n - examined,
      totalSteps: 0, // filled in once all states exist
    };
    const i = state.pointers?.[0]?.index;
    state.watch = [
      { label: 'i', value: i ?? '—' },
      { label: 'arr[i]', value: i != null && i < n ? array[i] : '—' },
      { label: 'target', value: target },
      {
        label: state.condition ? 'loop condition' : 'arr[i] == target',
        value: state.condition
          ? `${state.condition.text} → ${state.condition.result}`
          : state.comparison
            ? `${state.comparison.text} → ${state.comparison.result}`
            : '—',
        tone: state.condition
          ? (state.condition.result ? 'is-true' : 'is-false')
          : state.comparison
            ? (state.comparison.result ? 'is-true' : 'is-false')
            : '',
        wide: true,
      },
    ];
    states.push(state);
    return state;
  };

  // Step 0: nothing has happened yet.
  make({
    phase: 'ready',
    title: 'Ready to Search',
    explanation:
      `The array holds ${plural(n, 'element')} (indexes 0 to ${n - 1}) and the target is ${target}. ` +
      `Linear search compares the target with each element in turn, starting at index 0, until it finds a match or runs out of elements. Press Play or Next Step to begin.`,
    cells: array.map(() => 'default'),
    pointers: [],
    line: 'call',
    relatedLines: ['array', 'target'],
    facts: [
      { label: 'Array size', value: `n = ${n}` },
      { label: 'Target', value: target },
      { label: 'Next action', value: 'Start at index 0' },
    ],
    summary: `Search for ${target} in ${plural(n, 'element')}`,
  });

  // Step 1: the loop starts at index 0.
  make({
    phase: 'init',
    title: 'Initialization',
    explanation:
      `The loop starts with i = 0, the index of the first element, so arr[0] = ${array[0]}. ` +
      `Linear search always begins at the first element. The condition 0 < ${n} is true, so the first comparison can take place. The target stays ${target} for the whole search.`,
    cells: array.map((_, k) => (k === 0 ? 'current' : 'unchecked')),
    pointers: [{ id: 'i', index: 0 }],
    currentIndex: 0,
    currentValue: array[0],
    condition: { text: `0 < ${n}`, result: true },
    line: 'loop',
    relatedLines: [],
    facts: [
      { label: 'Current index', value: 'i = 0' },
      { label: 'Current element', value: array[0] },
      { label: 'Target', value: target },
      { label: 'Loop condition', value: `0 < ${n} is true`, tone: 'is-true' },
      { label: 'Next action', value: `Compare arr[0] with ${target}` },
    ],
    summary: 'Start at index 0',
  });

  const lastToCompare = firstMatch === -1 ? n - 1 : firstMatch;

  for (let i = 0; i <= lastToCompare; i += 1) {
    const value = array[i];
    const match = value === target;
    comparisons += 1;
    const isLast = i === n - 1;
    const cells = array.map((_, k) => {
      if (k < i) return 'compared';
      if (k === i) return match ? 'found' : 'current';
      return 'unchecked';
    });

    let explanation = i > 0 ? `i++ moves the search from index ${i - 1} to index ${i}. ` : '';
    let nextAction;
    if (match) {
      explanation += `The current element is ${value} and the target is ${target}. The values are equal, so the target has been located at index ${i}.`;
      const later = array.map((v, k) => (v === target && k > i ? k : null)).filter((k) => k !== null);
      if (later.length) {
        explanation += ` (${target} also appears at index ${later.join(', ')}, but linear search stops at the first match it meets.)`;
      }
      nextAction = `Return index ${i}`;
    } else {
      explanation += `The current element is ${value}, while the target is ${target}. Since these values are different, `;
      explanation += isLast
        ? 'and this was the last element, no elements remain to be checked.'
        : 'the algorithm proceeds to the next index.';
      nextAction = isLast ? 'Leave the loop (end of array)' : `Move to index ${i + 1}`;
    }

    let title;
    if (match) title = 'Match Found';
    else if (i === 0) title = 'First Comparison';
    else title = `Move to Index ${i}`;

    make({
      phase: 'compare',
      title,
      explanation,
      cells,
      pointers: [{ id: 'i', index: i }],
      currentIndex: i,
      currentValue: value,
      comparison: { text: `${value} == ${target}`, result: match, relation: relationOf(value, target) },
      line: 'compare',
      relatedLines: ['loop'],
      examined: i + 1,
      facts: [
        { label: 'Current index', value: `i = ${i}` },
        { label: 'Current element', value: value },
        { label: 'Target', value: target },
        { label: 'Comparison', value: `${value} == ${target}` },
        { label: 'Result', value: match ? 'Equal: match found' : 'Not equal', tone: match ? 'is-true' : 'is-false' },
        { label: 'Next action', value: nextAction },
      ],
      summary: `Compare arr[${i}] = ${value} with ${target} → ${match ? 'match' : 'no match'}`,
    });
  }

  if (firstMatch !== -1) {
    const unexamined = array.map((_, k) => k).filter((k) => k > firstMatch);
    make({
      phase: 'complete',
      outcome: 'found',
      title: 'Target Found',
      explanation:
        `linearSearch returns ${firstMatch}. Because the result is not -1, the program prints "Found at index: ${firstMatch}". ` +
        `The search needed ${plural(comparisons, 'comparison')}.` +
        (unexamined.length
          ? ` ${plural(unexamined.length, 'element')} (${listValues(array, unexamined)}) ${unexamined.length === 1 ? 'was' : 'were'} never examined, because the search stops as soon as it finds the target.`
          : ' The target was the last element, so every element was examined.'),
      cells: array.map((_, k) => (k < firstMatch ? 'compared' : k === firstMatch ? 'found' : 'unchecked')),
      pointers: [{ id: 'i', index: firstMatch, tone: 'found' }],
      currentIndex: firstMatch,
      currentValue: target,
      comparison: { text: `${target} == ${target}`, result: true, relation: 'equal' },
      line: 'found',
      relatedLines: ['check', 'printFound'],
      examined: firstMatch + 1,
      output: `Found at index: ${firstMatch}`,
      result: {
        found: true,
        index: firstMatch,
        comparisons,
        reason: `arr[${firstMatch}] equals the target.`,
      },
      facts: [
        { label: 'Found at index', value: firstMatch, tone: 'is-true' },
        { label: 'Target', value: target },
        { label: 'Comparisons', value: comparisons },
        { label: 'Returned value', value: firstMatch },
        { label: 'Next action', value: 'Search finished' },
      ],
      summary: `Return ${firstMatch} · found`,
    });
  } else {
    make({
      phase: 'complete',
      outcome: 'notfound',
      title: 'Target Not Found',
      explanation:
        `i++ makes i = ${n}. The loop condition ${n} < ${n} is false, so the loop ends: there are no more elements. ` +
        `All ${plural(n, 'element')} were compared with ${target} and none matched, so the function returns -1 and the program prints "Target not found". ` +
        `That took ${plural(comparisons, 'comparison')}, one for every element.`,
      cells: array.map(() => 'compared'),
      pointers: [{ id: 'i', index: n, tone: 'end' }],
      condition: { text: `${n} < ${n}`, result: false },
      line: 'notFound',
      relatedLines: ['loop', 'printNotFound'],
      examined: n,
      output: 'Target not found',
      result: {
        found: false,
        index: -1,
        comparisons,
        reason: `The loop reached the end of the array (i = ${n}) without finding ${target}.`,
      },
      facts: [
        { label: 'Loop condition', value: `${n} < ${n} is false`, tone: 'is-false' },
        { label: 'Target', value: target },
        { label: 'Comparisons', value: comparisons },
        { label: 'Returned value', value: -1, tone: 'is-false' },
        { label: 'Next action', value: 'Search finished' },
      ],
      summary: `End of array (i = ${n}) · not found`,
    });
  }

  const totalSteps = states.length - 1;
  states.forEach((s) => { s.stats.totalSteps = totalSteps; });
  return states;
}
