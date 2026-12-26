/*
 * Deletion input rules.
 *
 * The array rules are Phase 1's, reused as is (integers only, negatives, zero and
 * duplicates allowed, 1 to 20 elements, values -999 to 999). Deletion adds:
 *   - an empty array is rejected with a deletion-specific message (nothing to delete);
 *   - the index (Delete at Index only): a whole number from 0 to n - 1;
 *   - the value to delete (Delete by Value only): one integer in the same range, and it
 *     must be in the array (otherwise nothing would be deleted).
 * Every function returns a message instead of changing anything, so a rejected input
 * never alters the array that is currently visualized.
 */
import { MAX_VALUE, MIN_VALUE } from '../../phase 1/utils/arrayValidation.js';

export { MAX_SIZE, randomArray, splitDirectInput, validateEntries } from '../../phase 1/utils/arrayValidation.js';

const INTEGER = /^[+-]?\d+$/;
const DECIMAL = /^[+-]?(\d+[.,]\d*|[.,]\d+)$/;

export const EMPTY_ARRAY = 'The array is empty, so there is nothing to delete. Add at least one element before generating.';

/*
 * Returns { value, error } for the raw index text. `n` is the array length; when the
 * array itself is invalid (n == null) only the format is checked.
 */
export function validateIndex(raw, n) {
  const text = String(raw ?? '').trim();
  const range = n == null ? 'a whole number starting at 0' : `an index from 0 to ${n - 1}`;
  if (text === '') {
    return { value: null, error: `Enter the index of the element to delete: ${range}.` };
  }
  if (DECIMAL.test(text)) {
    return { value: null, error: `The index "${text}" is a decimal. Indexes are whole numbers, so use ${range}.` };
  }
  if (!INTEGER.test(text)) {
    return { value: null, error: `The index "${text}" is not a whole number. Use ${range}.` };
  }
  const value = Number(text);
  if (value < 0) {
    return { value: null, error: `The index ${value} is negative. Indexes start at 0, so use ${range}.` };
  }
  if (n != null && value >= n) {
    return {
      value: null,
      error: `The index ${value} is too large. An array of ${n} element${n === 1 ? '' : 's'} has indexes 0 to ${n - 1}, so ${n - 1} is the last element you can delete.`,
    };
  }
  return { value: value === 0 ? 0 : value, error: null };
}

/* Returns { value, error } for the raw "value to delete" text (format and range only). */
export function validateTarget(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') {
    return { value: null, error: 'Enter the value to delete. It must be a whole number, for example 20, 0 or -7.' };
  }
  if (DECIMAL.test(text)) {
    return { value: null, error: `The value "${text}" is a decimal. This array stores integers only, so use a whole number such as 20 or -7.` };
  }
  if (!INTEGER.test(text)) {
    return { value: null, error: `The value "${text}" is not a number. Only integers can be deleted, for example 20, 0 or -7.` };
  }
  const value = Number(text);
  if (value < MIN_VALUE || value > MAX_VALUE) {
    return { value: null, error: `The value ${value} is out of range. Use a value between ${MIN_VALUE} and ${MAX_VALUE}.` };
  }
  return { value: value === 0 ? 0 : value, error: null }; // -0 → 0
}

/* Message when the target is not in the array (nothing would be deleted), otherwise null. */
export function checkTargetFound(values, target) {
  if (values.includes(target)) return null;
  return `The value ${target} is not in the array [${values.join(', ')}]. Delete by Value removes the first element equal to the value, ` +
    'so nothing would be deleted and the array stays unchanged. Enter a value that is in the array.';
}

/* A random valid index (0 to n - 1) and a random value taken from the array, so it is always found. */
export const randomIndex = (n) => Math.floor(Math.random() * n);
export const randomTarget = (values) => values[Math.floor(Math.random() * values.length)];
