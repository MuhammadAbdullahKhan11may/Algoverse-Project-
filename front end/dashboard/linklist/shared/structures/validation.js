/*
 * Linked-list input rules. Same limits as the Array module (integers only; negatives,
 * zero and duplicates allowed; values -999 to 999; at most 20 nodes in the input),
 * worded for nodes and positions. Positions are zero-based everywhere: the UI,
 * the explanations and the generated code.
 *
 * Unlike an array, an empty list is a valid structure (head is null). Operations
 * that can run on it accept it; deletion rejects it because there is nothing to remove.
 * Every function only returns messages, so rejected input never changes the list
 * that is currently visualized.
 */
import { MAX_SIZE, MAX_VALUE, MIN_VALUE, randomArray, splitDirectInput } from '../../../arrays/phase 1/utils/arrayValidation.js';

export { MAX_SIZE, MAX_VALUE, MIN_VALUE, randomArray, splitDirectInput };

const INTEGER = /^[+-]?\d+$/;
const DECIMAL = /^[+-]?(\d+[.,]\d*|[.,]\d+)$/;

export const EMPTY_LIST_DELETE = 'The list is empty (head is null), so there is no node to delete. Add at least one node before generating.';

/* Raw text entries -> { values, errors }. */
export function validateNodes(entries, { allowEmpty = true } = {}) {
  if (entries.length === 0) {
    return allowEmpty ? { values: [], errors: [] } : { values: [], errors: [EMPTY_LIST_DELETE] };
  }
  const errors = [];
  const values = [];
  if (entries.length > MAX_SIZE) {
    errors.push(`The list has ${entries.length} nodes. The maximum is ${MAX_SIZE} nodes.`);
  }
  entries.forEach((raw, i) => {
    const text = String(raw).trim();
    const where = `Node ${i + 1} (position ${i})`;
    if (text === '') errors.push(`${where} is empty. Enter a whole number or remove it.`);
    else if (!INTEGER.test(text)) errors.push(`${where} is "${text}", which is not an integer. Use whole numbers like 12 or -5.`);
    else {
      const value = Number(text);
      if (value < MIN_VALUE || value > MAX_VALUE) errors.push(`${where} is ${value}. Keep values between ${MIN_VALUE} and ${MAX_VALUE} so they stay readable.`);
      else values.push(value === 0 ? 0 : value);
    }
  });
  return { values: errors.length ? [] : values, errors };
}

/* One integer value (search target, value to insert). `what` names it in messages. */
export function validateValue(raw, what) {
  const text = String(raw ?? '').trim();
  if (text === '') return { value: null, error: `Enter ${what}: a whole number from ${MIN_VALUE} to ${MAX_VALUE}.` };
  if (DECIMAL.test(text)) return { value: null, error: `${capital(what)} "${text}" is a decimal. Use a whole number.` };
  if (!INTEGER.test(text)) return { value: null, error: `${capital(what)} "${text}" is not a whole number.` };
  const value = Number(text);
  if (value < MIN_VALUE || value > MAX_VALUE) return { value: null, error: `${capital(what)} ${value} is out of range. Use ${MIN_VALUE} to ${MAX_VALUE}.` };
  return { value: value === 0 ? 0 : value, error: null };
}

/*
 * A zero-based position between `min` and `max`. `n` is the list length (null when the
 * list itself is invalid: only the format is checked). `rule` explains the range, and
 * `tooShort` is returned when the list has no valid position at all.
 */
export function validatePosition(raw, { n, min, max, rule, tooShort }) {
  const text = String(raw ?? '').trim();
  if (n != null && max < min) return { value: null, error: tooShort };
  const range = n == null ? 'a whole number' : `a position from ${min} to ${max}`;
  if (text === '') return { value: null, error: `Enter the position: ${range}. ${rule}` };
  if (DECIMAL.test(text)) return { value: null, error: `The position "${text}" is a decimal. Positions are whole numbers, so use ${range}.` };
  if (!INTEGER.test(text)) return { value: null, error: `The position "${text}" is not a whole number. Use ${range}.` };
  const value = Number(text);
  if (value < 0) return { value: null, error: `The position ${value} is negative. Positions start at 0 (the head), so use ${range}.` };
  if (n != null && (value < min || value > max)) {
    return { value: null, error: `Position ${value} is outside the allowed range for a list of ${n} node${n === 1 ? '' : 's'}: use ${range}. ${rule}` };
  }
  return { value: value === 0 ? 0 : value, error: null };
}

function capital(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const randomValue = () => 1 + Math.floor(Math.random() * 99);
export const randomBetween = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
