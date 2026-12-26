/*
 * Input rules for the queue workspaces: the dashboard's integer rules plus a capacity the
 * elements must fit into. An empty queue is valid, and so are an enqueue that overflows and
 * a dequeue that underflows: showing those is part of the lesson.
 */
import { MAX_SIZE, validateEntries } from '../../../arrays/phase 1/utils/arrayValidation.js';
import { validateValue } from '../../../linklist/shared/structures/validation.js';

export const MAX_CAPACITY = MAX_SIZE;

export function validateElements(entries) {
  if (entries.length === 0) return { values: [], errors: [] };
  if (entries.length > MAX_CAPACITY) {
    return { values: [], errors: [`The queue has ${entries.length} elements. The largest capacity here is ${MAX_CAPACITY}.`] };
  }
  const { values, errors } = validateEntries(entries);
  return { values: values.map((v) => (v === 0 ? 0 : v)), errors };
}

export function wholeNumber(raw, name, min, max) {
  const text = String(raw ?? '').trim();
  const range = `a whole number from ${min} to ${max}`;
  if (text === '') return { value: null, error: `Enter ${name}: ${range}.` };
  if (!/^\+?\d+$/.test(text)) return { value: null, error: `"${text}" is not valid for ${name}. Use ${range}.` };
  const value = Number(text);
  if (value < min || value > max) return { value: null, error: `${value} is out of range for ${name}. Use ${range}.` };
  return { value, error: null };
}

const READ = {
  target: (raw) => validateValue(raw, 'the value to search for'),
  value: (raw) => validateValue(raw, 'the value to enqueue'),
  capacity: (raw) => wholeNumber(raw, 'the capacity', 1, MAX_CAPACITY),
  removed: (raw) => wholeNumber(raw, 'the number of elements that already left', 0, MAX_CAPACITY),
};

/*
 * Validates everything typed in. Returns { values, params, errors, invalid }.
 * reuse: freed slots can be used again (a ring), so earlier elements only decide where FRONT begins.
 */
export function validateQueueInput(entries, texts, fields, { reuse = false } = {}) {
  const { values, errors: elementErrors } = validateElements(entries);
  const params = {};
  const errors = [...elementErrors];
  const invalid = {};
  fields.forEach((field) => {
    const { value, error } = READ[field](texts[field]);
    if (error) { errors.push(error); invalid[field] = true; } else params[field] = value;
  });
  // The elements and the slots used before them must fit into the array together.
  const { capacity, removed: left = 0 } = params;
  if (reuse && capacity !== undefined && left >= capacity) {
    invalid.removed = true;
    errors.push(`FRONT begins at index ${left}, but the last index is ${capacity - 1}. Use a whole number from 0 to ${capacity - 1} for the elements that already left.`);
  }
  const removed = reuse ? 0 : left;
  if (!elementErrors.length && capacity !== undefined && !invalid.removed && values.length + removed > capacity) {
    invalid.capacity = true;
    errors.push(removed
      ? `${values.length} elements plus ${removed} that already left need ${values.length + removed} slots, but the capacity is ${capacity}. Raise the capacity.`
      : `The queue has ${values.length} elements but its capacity is ${capacity}. Raise the capacity or remove ${values.length - capacity}.`);
  }
  return { values, params, errors, invalid };
}
