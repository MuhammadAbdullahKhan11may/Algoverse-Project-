/*
 * Insertion input rules.
 *
 * The array rules are Phase 1's, reused as is (integers only, negatives, zero and
 * duplicates allowed, 1 to 20 elements, values -999 to 999). Insertion adds:
 *   - the value to insert: one integer in the same range;
 *   - the index (Insert at Index only): a whole number from 0 to n;
 *   - the capacity: the result may not exceed the 20-element maximum, so the array
 *     can hold at most 19 elements before the insertion.
 * Every function returns a message instead of changing anything, so a rejected input
 * never alters the array that is currently visualized.
 */
import { MAX_SIZE, MAX_VALUE, MIN_VALUE } from '../../phase 1/utils/arrayValidation.js';

export { MAX_SIZE, randomArray, splitDirectInput, validateEntries } from '../../phase 1/utils/arrayValidation.js';

const INTEGER = /^[+-]?\d+$/;
const DECIMAL = /^[+-]?(\d+[.,]\d*|[.,]\d+)$/;

/* Returns { value, error } for the raw "value to insert" text. */
export function validateValue(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') {
    return { value: null, error: 'Enter the value to insert. It must be a whole number, for example 25, 0 or -7.' };
  }
  if (DECIMAL.test(text)) {
    return { value: null, error: `The value "${text}" is a decimal. This array stores integers only, so use a whole number such as 25 or -7.` };
  }
  if (!INTEGER.test(text)) {
    return { value: null, error: `The value "${text}" is not a number. Only integers can be inserted, for example 25, 0 or -7.` };
  }
  const value = Number(text);
  if (value < MIN_VALUE || value > MAX_VALUE) {
    return { value: null, error: `The value ${value} is out of range. Use a value between ${MIN_VALUE} and ${MAX_VALUE} so it stays readable.` };
  }
  return { value: value === 0 ? 0 : value, error: null }; // -0 → 0
}

/*
 * Returns { value, error } for the raw index text. `n` is the array length; when the
 * array itself is invalid (n == null) only the format is checked.
 */
export function validateIndex(raw, n) {
  const text = String(raw ?? '').trim();
  const range = n == null ? 'a whole number starting at 0' : `an index from 0 to ${n}`;
  if (text === '') {
    return { value: null, error: `Enter the index where the value should be inserted: ${range}.` };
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
  if (n != null && value > n) {
    return {
      value: null,
      error: `The index ${value} is too large. An array of ${n} element${n === 1 ? '' : 's'} accepts indexes 0 to ${n} (index ${n} inserts after the last element).`,
    };
  }
  return { value: value === 0 ? 0 : value, error: null };
}

/* Message when one more element would exceed the maximum array size, otherwise null. */
export function checkCapacity(n) {
  if (n < MAX_SIZE) return null;
  return `The array already holds ${n} elements, the maximum size of ${MAX_SIZE}. Inserting one more would exceed it, so the insertion is rejected. Remove an element first.`;
}

/* A random value to insert (1 to 99) and a random valid index (0 to n). */
export const randomValue = () => 1 + Math.floor(Math.random() * 99);
export const randomIndex = (n) => Math.floor(Math.random() * (n + 1));
