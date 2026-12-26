/*
 * Binary search execution engine (iterative, ascending sorted input).
 *
 * Same state shape as linearSearch.js, with:
 *   algorithm   'binary'
 *   cells       'default' | 'range' | 'mid' | 'discard' | 'eliminated' | 'found'
 *   pointers    [{ id: 'low' | 'mid' | 'high', index }]  (low may reach n, high may reach -1)
 *   bounds      { low, mid, high } current variable values (mid null when not computed)
 *   range       { low, high } current search range (empty when low > high)
 *
 * The caller must pass an array sorted in ascending order (see searchValidation.js).
 */

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const span = (lo, hi) => (lo === hi ? `index ${lo}` : `indexes ${lo} to ${hi}`);

export function generateBinaryStates(values, target) {
  const array = [...values];
  const n = array.length;
  if (n === 0 || target == null || Number.isNaN(target)) return [];

  const states = [];
  let comparisons = 0;

  const rangeValues = (lo, hi) => (lo <= hi ? array.slice(lo, hi + 1) : []);
  const rangeText = (lo, hi) =>
    lo <= hi ? `[${lo}, ${hi}] · ${plural(hi - lo + 1, 'element')}` : `empty (low ${lo} > high ${hi})`;

  const make = (fields) => {
    const { low, high, mid } = fields.bounds;
    const inRange = low <= high ? high - low + 1 : 0;
    const state = {
      algorithm: 'binary',
      array,
      n,
      target,
      currentIndex: mid ?? null,
      currentValue: mid != null ? array[mid] : null,
      comparison: null,
      condition: null,
      result: null,
      outcome: null,
      output: '',
      codeCaption: `Binary search · target ${target}`,
      ...fields,
      range: { low, high },
      step: states.length,
    };
    state.pointers = [
      { id: 'low', index: low },
      ...(mid != null ? [{ id: 'mid', index: mid, tone: fields.outcome === 'found' ? 'found' : undefined }] : []),
      { id: 'high', index: high },
    ];
    state.stats = {
      comparisons,
      remaining: inRange,
      eliminated: n - inRange,
      totalSteps: 0,
    };
    const check = state.comparison ?? state.condition;
    state.watch = [
      { label: 'low', value: low },
      { label: 'mid', value: mid ?? '—' },
      { label: 'high', value: high },
      { label: 'arr[mid]', value: mid != null ? array[mid] : '—' },
      { label: 'target', value: target },
      {
        label: state.comparison ? 'comparison' : state.condition ? 'loop condition' : 'check',
        value: check ? `${check.text} → ${check.result}` : '—',
        tone: check ? (check.result ? 'is-true' : 'is-false') : '',
        wide: true,
      },
    ];
    states.push(state);
    return state;
  };

  const cellsFor = (lo, hi, { mid = null, found = false, discard = null } = {}) =>
    array.map((_, k) => {
      if (k === mid) return found ? 'found' : 'mid';
      if (discard && k >= discard[0] && k <= discard[1]) return 'discard';
      return k >= lo && k <= hi ? 'range' : 'eliminated';
    });

  const boundFacts = (lo, mid, hi) => [
    { label: 'Low', value: lo },
    { label: 'Mid', value: mid ?? '—' },
    { label: 'High', value: hi },
    { label: 'Middle element', value: mid != null ? array[mid] : '—' },
    { label: 'Target', value: target },
  ];

  let low = 0;
  let high = n - 1;

  make({
    phase: 'ready',
    title: 'Ready to Search',
    explanation:
      `The sorted array holds ${plural(n, 'element')} (indexes 0 to ${n - 1}) and the target is ${target}. ` +
      `Binary search compares the target with the middle of the current search range and throws away the half that cannot contain it. Press Play or Next Step to begin.`,
    bounds: { low, high, mid: null },
    cells: array.map(() => 'default'),
    line: 'call',
    relatedLines: ['array', 'target'],
    facts: [
      { label: 'Array size', value: `n = ${n}` },
      { label: 'Target', value: target },
      { label: 'Search range', value: rangeText(0, n - 1) },
      { label: 'Next action', value: 'Set low = 0 and high = n - 1' },
    ],
    summary: `Search for ${target} in ${plural(n, 'element')}`,
  });

  let iteration = 0;
  let foundAt = -1;

  while (low <= high) {
    iteration += 1;
    const mid = low + Math.floor((high - low) / 2);
    const value = array[mid];
    const midFormula = `mid = ${low} + (${high} - ${low}) / 2 = ${mid}`;

    if (iteration === 1) {
      make({
        phase: 'init',
        title: 'Initialization',
        explanation:
          `Binary search begins with the entire sorted array as its search range: low = 0 and high = n - 1 = ${high}. ` +
          `The middle index is ${midFormula} (the same as floor((${low} + ${high}) / 2)), so the middle element is arr[${mid}] = ${value}.`,
        bounds: { low, high, mid },
        cells: cellsFor(low, high, { mid }),
        condition: { text: `${low} <= ${high}`, result: true },
        line: 'mid',
        relatedLines: ['init', 'loop'],
        facts: [
          ...boundFacts(low, mid, high),
          { label: 'Mid formula', value: midFormula },
          { label: 'Search range', value: rangeText(low, high) },
          { label: 'Next action', value: `Compare ${value} with ${target}` },
        ],
        summary: `low = ${low}, high = ${high}, mid = ${mid}`,
      });
    }

    comparisons += 1;
    const intro = iteration === 1
      ? ''
      : `The loop condition ${low} <= ${high} is true, so the search continues on ${span(low, high)}. ${midFormula}, so the middle element is arr[${mid}] = ${value}. `;
    const title = iteration === 1 ? 'First Comparison' : `Comparison ${iteration}`;

    if (value === target) {
      foundAt = mid;
      const dupes = array.map((v, k) => (v === target && k !== mid ? k : null)).filter((k) => k !== null);
      make({
        phase: 'compare',
        title,
        explanation:
          intro +
          `The middle element is ${value} and the target is ${target}. They are equal, so the target is at index ${mid}.` +
          (dupes.length
            ? ` (${target} also appears at index ${dupes.join(', ')}. Binary search returns the matching position it reaches first, which is not necessarily the first occurrence.)`
            : ''),
        bounds: { low, high, mid },
        cells: cellsFor(low, high, { mid, found: true }),
        comparison: { text: `${value} == ${target}`, result: true, relation: 'equal' },
        line: 'compare',
        relatedLines: iteration === 1 ? ['mid'] : ['loop', 'mid'],
        facts: [
          ...boundFacts(low, mid, high),
          { label: 'Comparison', value: `${value} == ${target}` },
          { label: 'Result', value: 'Equal: match found', tone: 'is-true' },
          { label: 'Search range', value: rangeText(low, high) },
          { label: 'Next action', value: `Return index ${mid}` },
        ],
        summary: `mid = ${mid}: ${value} == ${target} → found`,
      });
      break;
    }

    const goRight = value < target;
    const discard = goRight ? [low, mid] : [mid, high];
    const newLow = goRight ? mid + 1 : low;
    const newHigh = goRight ? high : mid - 1;
    const discardCount = discard[1] - discard[0] + 1;

    make({
      phase: 'compare',
      title,
      explanation:
        intro +
        (goRight
          ? `The middle element is ${value}. Since ${value} is smaller than the target ${target}, every element to the left of the middle position can be eliminated, together with the middle element itself: the array is sorted, so arr[${discard[0]}] … arr[${mid}] are all ≤ ${value} < ${target}. The target can only be in the right half.`
          : `The middle element is ${value}. Since ${value} is greater than the target ${target}, every element to the right of the middle position can be eliminated, together with the middle element itself: the array is sorted, so arr[${mid}] … arr[${discard[1]}] are all ≥ ${value} > ${target}. The target can only be in the left half.`),
      bounds: { low, high, mid },
      cells: cellsFor(low, high, { mid, discard }),
      comparison: { text: `${value} < ${target}`, result: goRight, relation: goRight ? 'less' : 'greater' },
      line: 'less',
      relatedLines: iteration === 1 ? ['compare'] : ['loop', 'mid', 'compare'],
      facts: [
        ...boundFacts(low, mid, high),
        { label: 'Comparison', value: `${value} ${goRight ? '<' : '>'} ${target}` },
        { label: 'Result', value: goRight ? 'Smaller: go right' : 'Greater: go left', tone: 'is-false' },
        { label: 'Search range', value: rangeText(low, high) },
        { label: 'Next action', value: `Eliminate ${span(discard[0], discard[1])}` },
      ],
      summary: `mid = ${mid}: ${value} ${goRight ? '<' : '>'} ${target} → ${goRight ? 'right' : 'left'} half`,
    });

    const empty = newLow > newHigh;
    const remainingValues = rangeValues(newLow, newHigh);
    make({
      phase: 'update',
      title: 'Update Search Range',
      explanation:
        (goRight
          ? `Since ${value} < ${target}, low moves to mid + 1 = ${newLow} while high stays at ${newHigh}.`
          : `Since ${value} > ${target}, high moves to mid - 1 = ${newHigh} while low stays at ${newLow}.`) +
        ` ${plural(discardCount, 'element')} (${span(discard[0], discard[1])}) ${discardCount === 1 ? 'is' : 'are'} now eliminated and shown faded. ` +
        (empty
          ? `The new range would be low = ${newLow} to high = ${newHigh}, but low is greater than high, so no valid elements remain.`
          : `The search continues in the ${goRight ? 'right' : 'left'} portion: ${span(newLow, newHigh)}, values [${remainingValues.join(', ')}] (${plural(remainingValues.length, 'element')}).`),
      bounds: { low: newLow, high: newHigh, mid: null },
      cells: cellsFor(newLow, newHigh),
      line: goRight ? 'goRight' : 'goLeft',
      relatedLines: ['less'],
      facts: [
        { label: 'Low', value: newLow, tone: goRight ? 'is-changed' : undefined },
        { label: 'Mid', value: '—' },
        { label: 'High', value: newHigh, tone: goRight ? undefined : 'is-changed' },
        { label: 'Target', value: target },
        { label: 'Eliminated now', value: span(discard[0], discard[1]) },
        { label: 'Search range', value: rangeText(newLow, newHigh) },
        { label: 'Next action', value: empty ? `Check ${newLow} <= ${newHigh} (false)` : `Check ${newLow} <= ${newHigh} and find the new middle` },
      ],
      summary: goRight ? `low = mid + 1 = ${newLow}` : `high = mid - 1 = ${newHigh}`,
    });

    low = newLow;
    high = newHigh;
  }

  if (foundAt !== -1) {
    const { low: lo, high: hi } = states[states.length - 1].range;
    make({
      phase: 'complete',
      outcome: 'found',
      title: 'Target Found',
      explanation:
        `binarySearch returns ${foundAt}. Because the result is not -1, the program prints "Found at index: ${foundAt}". ` +
        `It took ${plural(comparisons, 'comparison')} on an array of ${plural(n, 'element')}` +
        (n > 1 ? `; a linear scan from the start would have needed ${array.indexOf(target) + 1}.` : '.'),
      bounds: { low: lo, high: hi, mid: foundAt },
      cells: cellsFor(lo, hi, { mid: foundAt, found: true }),
      comparison: { text: `${target} == ${target}`, result: true, relation: 'equal' },
      line: 'found',
      relatedLines: ['check', 'printFound'],
      output: `Found at index: ${foundAt}`,
      result: { found: true, index: foundAt, comparisons, reason: `arr[${foundAt}] equals the target.`, low: lo, high: hi },
      facts: [
        { label: 'Found at index', value: foundAt, tone: 'is-true' },
        { label: 'Target', value: target },
        { label: 'Comparisons', value: comparisons },
        { label: 'Final range', value: rangeText(lo, hi) },
        { label: 'Next action', value: 'Search finished' },
      ],
      summary: `Return ${foundAt} · found`,
    });
  } else {
    make({
      phase: 'complete',
      outcome: 'notfound',
      title: 'Target Not Found',
      explanation:
        `The loop condition low <= high is now ${low} <= ${high}, which is false. No valid elements remain in the search range, so the search terminates and returns -1, and the program prints "Target not found". ` +
        `Every element was ruled out after ${plural(comparisons, 'comparison')}` +
        (n > 1 ? `, far fewer than the ${n} a linear search would need.` : '.'),
      bounds: { low, high, mid: null },
      cells: cellsFor(low, high),
      condition: { text: `${low} <= ${high}`, result: false },
      line: 'notFound',
      relatedLines: ['loop', 'printNotFound'],
      output: 'Target not found',
      result: {
        found: false,
        index: -1,
        comparisons,
        low,
        high,
        reason: `The search range became empty: low = ${low} is greater than high = ${high}.`,
      },
      facts: [
        { label: 'Low', value: low },
        { label: 'High', value: high },
        { label: 'Loop condition', value: `${low} <= ${high} is false`, tone: 'is-false' },
        { label: 'Comparisons', value: comparisons },
        { label: 'Returned value', value: -1, tone: 'is-false' },
        { label: 'Next action', value: 'Search finished' },
      ],
      summary: `low ${low} > high ${high} · not found`,
    });
  }

  const totalSteps = states.length - 1;
  states.forEach((s) => { s.stats.totalSteps = totalSteps; });
  return states;
}
