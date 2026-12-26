/*
 * Sample values, input rules, random input, and input that fits a technique. A heap may hold equal
 * values, so unlike the search trees nothing is rejected for being there twice.
 */
import { validateEntries } from '../../../arrays/phase 1/utils/arrayValidation.js';
import { randomBetween, validateValue } from '../../../linklist/shared/structures/validation.js';
import { CAPACITY } from '../structures/heap.js';

export const HEAPS = {
  mixed: [40, 70, 80, 50, 10, 60, 20, 30, 90],
  ascending: [10, 20, 30, 40, 50, 60, 70],
  descending: [70, 60, 50, 40, 30, 20, 10],
  equal: [50, 20, 50, 80, 20, 50, 80],
  negative: [0, -8, 15, -20, 4, -3],
  small: [20, 30, 10],
  full: [42, 7, 88, 19, 63, 35, 71, 5, 94, 28, 56, 12, 80, 49, 23],
};

const WHAT = { target: 'the value to search for', value: 'the value' };

/* Returns { values, params, errors, invalid }, as the shared workspace expects. */
export function validateHeapInput(entries, texts, fields) {
  let values = [];
  const errors = [];
  if (entries.length > CAPACITY) errors.push(`There are ${entries.length} values. The array of the heap has ${CAPACITY} cells.`);
  else if (entries.length) {
    const read = validateEntries(entries);
    values = read.values.map((v) => v || 0); // -0 is 0
    errors.push(...read.errors.map((e) => e.replace(/^Element (\d+) \(index \d+\)/, 'Value $1')));
  }
  const params = {};
  const invalid = {};
  fields.forEach((field) => {
    const { value, error } = validateValue(texts[field], WHAT[field]);
    if (error) { errors.push(error); invalid[field] = true; } else params[field] = value || 0;
  });
  return { values, params, errors, invalid };
}

/*
 * The input when a technique is chosen. null: keep it. undefined: the values do not suit the
 * technique, so its example is needed.
 */
export function fitInput(operation, variant, { values, params }) {
  if (operation === 'deletion') {
    if (!values.length) return undefined;
    return variant !== 'specific' || values.includes(params.value) ? null : { values, params: { ...params, value: values[0] } };
  }
  return operation === 'insertion' && variant === 'build' && !values.length ? undefined : null;
}

/* 6 to 11 values from 1 to 99, sometimes with one of them twice. */
export function randomInput(operation, variant) {
  const values = Array.from({ length: randomBetween(6, 11) }, () => randomBetween(1, 99));
  if (Math.random() < 0.4) values[values.length - 1] = values[randomBetween(0, values.length - 2)];
  const any = () => values[randomBetween(0, values.length - 1)];
  if (operation === 'searching') return { values, params: { target: Math.random() < 0.75 ? any() : randomBetween(1, 99) } };
  if (operation === 'insertion') return { values, params: { value: randomBetween(1, 99) } };
  if (operation === 'deletion') return { values, params: { value: variant === 'specific' && Math.random() < 0.1 ? randomBetween(1, 99) : any() } };
  return { values, params: {} };
}
