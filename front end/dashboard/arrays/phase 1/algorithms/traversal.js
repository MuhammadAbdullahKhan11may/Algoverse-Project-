/*
 * Array traversal execution engine.
 *
 * generateTraversalStates() turns an array + direction into a list of
 * execution states. The visualization, code viewer, execution steps,
 * statistics and timeline all read the SAME state object, so they can
 * never drift out of sync. Later phases (searching, sorting, insertion,
 * deletion) can produce states with the same shape.
 *
 * State shape:
 *   step          0 = ready, 1..n = visiting an element, n + 1 = completed
 *   phase         'ready' | 'visit' | 'complete'
 *   title         short step heading
 *   explanation   sentence(s) generated from the actual values
 *   array, n, direction
 *   currentIndex  index being visited (null when ready / complete)
 *   currentValue  value at currentIndex (null when ready / complete)
 *   pointer       value of the loop variable i (n or -1 once the loop ends)
 *   visited       indexes already processed, in visiting order
 *   pending       indexes not yet visited, in visiting order
 *   order         values accessed so far, in order (= program output)
 *   condition     { text, result } loop condition checked at this step
 *   line          code-line key that is executing (see codeTemplates.js)
 *   relatedLines  code-line keys shown as context
 *   stats         { visitedCount, remainingCount, totalSteps }
 */

export const DIRECTIONS = {
  forward: {
    id: 'forward',
    label: 'Forward Traversal',
    range: 'index 0 → n - 1',
    update: 'i++',
    summary: 'Starts at the first element and moves right; the index increases by 1 each time.',
  },
  backward: {
    id: 'backward',
    label: 'Backward Traversal',
    range: 'index n - 1 → 0',
    update: 'i--',
    summary: 'Starts at the last element and moves left; the index decreases by 1 each time.',
  },
};

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function duplicateNote(array, index) {
  const value = array[index];
  const others = array.map((v, i) => (v === value && i !== index ? i : null)).filter((i) => i !== null);
  if (!others.length) return '';
  return ` The value ${value} also appears at index ${others.join(', ')}; traversal still visits each position separately because it moves by index, not by value.`;
}

export function generateTraversalStates(values, direction = 'forward') {
  const array = [...values];
  const n = array.length;
  if (n === 0) return [];

  const forward = direction === 'forward';
  const visitOrder = forward ? array.map((_, i) => i) : array.map((_, i) => n - 1 - i);
  const totalSteps = n + 1; // one step per element + the final loop check
  const condition = (i) => (forward ? { text: `${i} < ${n}`, result: i < n } : { text: `${i} >= 0`, result: i >= 0 });

  const states = [];

  states.push({
    step: 0,
    phase: 'ready',
    title: 'Ready to Traverse',
    explanation:
      `The array holds ${plural(n, 'element')} stored at indexes 0 to ${n - 1}, and n = ${n}. ` +
      (forward
        ? `Forward traversal will visit every element from index 0 up to index ${n - 1}.`
        : `Backward traversal will visit every element from index ${n - 1} down to index 0.`) +
      ' Press Play or Next Step to begin.',
    array,
    n,
    direction,
    currentIndex: null,
    currentValue: null,
    pointer: null,
    visited: [],
    pending: [...visitOrder],
    order: [],
    condition: null,
    line: 'array',
    relatedLines: ['size'],
    stats: { visitedCount: 0, remainingCount: n, totalSteps },
  });

  visitOrder.forEach((index, k) => {
    const value = array[index];
    const remaining = n - (k + 1);
    const cond = condition(index);
    let title;
    let explanation;

    if (k === 0) {
      title = 'Initialization';
      explanation = forward
        ? `The loop starts with i = 0, the index of the first element. The condition ${cond.text} is true, so the loop body runs and accesses arr[0] = ${value}. Traversal always begins at the first element when moving forward.`
        : `The loop starts with i = n - 1 = ${index}, the index of the last element. The condition ${cond.text} is true, so the loop body runs and accesses arr[${index}] = ${value}. Backward traversal begins at the end of the array.`;
    } else {
      const prev = visitOrder[k - 1];
      title = 'Visiting the Next Element';
      explanation = forward
        ? `After processing index ${prev}, i++ increases the index from ${prev} to ${index}. The condition ${cond.text} is still true, so the algorithm accesses arr[${index}] = ${value}.`
        : `After processing index ${prev}, i-- decreases the index from ${prev} to ${index}. The condition ${cond.text} is still true, so the algorithm accesses arr[${index}] = ${value}.`;
    }

    explanation += duplicateNote(array, index);
    explanation +=
      remaining > 0
        ? ` ${plural(remaining, 'element')} still ${remaining === 1 ? 'remains' : 'remain'}.`
        : ' This is the last element to visit.';

    states.push({
      step: k + 1,
      phase: 'visit',
      title,
      explanation,
      array,
      n,
      direction,
      currentIndex: index,
      currentValue: value,
      pointer: index,
      visited: visitOrder.slice(0, k),
      pending: visitOrder.slice(k + 1),
      order: visitOrder.slice(0, k + 1).map((i) => array[i]),
      condition: cond,
      line: 'visit',
      relatedLines: ['loop'],
      stats: { visitedCount: k + 1, remainingCount: remaining, totalSteps },
    });
  });

  const endPointer = forward ? n : -1;
  const endCond = condition(endPointer);
  states.push({
    step: n + 1,
    phase: 'complete',
    title: 'Traversal Completed',
    explanation:
      (forward
        ? `i++ makes i = ${n}. The condition ${endCond.text} is false, because index ${n} is past the end of the array, so the loop stops.`
        : `i-- makes i = -1. The condition ${endCond.text} is false, because there is no index below 0, so the loop stops.`) +
      ` All ${plural(n, 'element')} were visited exactly once.`,
    array,
    n,
    direction,
    currentIndex: null,
    currentValue: null,
    pointer: endPointer,
    visited: [...visitOrder],
    pending: [],
    order: visitOrder.map((i) => array[i]),
    condition: endCond,
    line: 'loop',
    relatedLines: ['end'],
    stats: { visitedCount: n, remainingCount: 0, totalSteps },
  });

  return states;
}

/* Visual state of one cell for a given execution state. */
export function cellStatus(state, index) {
  if (!state || state.phase === 'ready') return 'default';
  if (state.currentIndex === index) return 'active';
  if (state.visited.includes(index)) return 'visited';
  return 'pending';
}
