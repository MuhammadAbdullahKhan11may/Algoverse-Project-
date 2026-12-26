/*
 * Input rules for the stack workspace: the Array module's integer rules, plus a capacity
 * the elements must fit into. An empty stack is valid, and so are a push onto a full stack
 * and a pop from an empty one: those show overflow and underflow.
 */
import { MAX_SIZE, validateEntries } from '../../../arrays/phase 1/utils/arrayValidation.js';
import { validateValue } from '../../../linklist/shared/structures/validation.js';

export const MAX_CAPACITY = MAX_SIZE;

export function validateElements(entries) {
  if (entries.length === 0) return { values: [], errors: [] };
  if (entries.length > MAX_CAPACITY) {
    return { values: [], errors: [`The stack has ${entries.length} elements. The largest capacity here is ${MAX_CAPACITY}.`] };
  }
  const { values, errors } = validateEntries(entries);
  return { values: values.map((v) => (v === 0 ? 0 : v)), errors };
}

/* n: number of elements, or null when they are invalid themselves. */
export function validateCapacity(raw, n) {
  const text = String(raw ?? '').trim();
  const range = `a whole number from 1 to ${MAX_CAPACITY}`;
  if (text === '') return { value: null, error: `Enter the capacity: ${range}.` };
  if (!/^\+?\d+$/.test(text)) return { value: null, error: `The capacity "${text}" is not valid. Use ${range}.` };
  const value = Number(text);
  if (value < 1 || value > MAX_CAPACITY) return { value: null, error: `The capacity ${value} is out of range. Use ${range}.` };
  if (n != null && n > value) {
    return { value: null, error: `The stack has ${n} elements but its capacity is ${value}. Raise the capacity or remove ${n - value}.` };
  }
  return { value, error: null };
}

/* Validates everything typed in. Returns { values, params, errors, invalid }. */
export function validateStackInput(entries, texts, fields) {
  const elements = validateElements(entries);
  const params = {};
  const errors = [...elements.errors];
  const invalid = {};
  fields.forEach((field) => {
    const res = field === 'capacity'
      ? validateCapacity(texts.capacity, elements.errors.length ? null : elements.values.length)
      : validateValue(texts[field], field === 'target' ? 'the value to search for' : 'the value to push');
    if (res.error) { errors.push(res.error); invalid[field] = true; } else params[field] = res.value;
  });
  return { values: elements.values, params, errors, invalid };
}
