/*
 * Sorting input rules. The array rules are Phase 1's (integers only, negatives
 * and duplicates allowed, 1 to 20 elements, values -999 to 999), reused as is.
 */
export { MAX_SIZE, randomArray, splitDirectInput, validateEntries } from '../../phase 1/utils/arrayValidation.js';

/* True when every neighbouring pair is already in the requested order. */
export function isSortedIn(values, order) {
  for (let i = 1; i < values.length; i += 1) {
    if (order === 'asc' ? values[i - 1] > values[i] : values[i - 1] < values[i]) return false;
  }
  return true;
}
