/*
 * Search-specific validation. Array validation itself is Phase 1's
 * validateEntries() (integers only, no empty entries, max 20, duplicates allowed).
 */
import { MAX_VALUE, MIN_VALUE } from '../../phase 1/utils/arrayValidation.js';

const INTEGER = /^[+-]?\d+$/;

/* Returns { value, error } for the raw target text. */
export function validateTarget(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') return { value: null, error: 'Enter a target value to search for.' };
  if (!INTEGER.test(text)) {
    return { value: null, error: `The target "${text}" is not an integer. Use a whole number like 41 or -7.` };
  }
  const value = Number(text);
  if (value < MIN_VALUE || value > MAX_VALUE) {
    return { value: null, error: `The target ${value} is out of range. Use a value between ${MIN_VALUE} and ${MAX_VALUE}.` };
  }
  return { value, error: null };
}

/* True when every element is >= the one before it (duplicates are fine). */
export function isSortedAscending(values) {
  for (let i = 1; i < values.length; i += 1) if (values[i] < values[i - 1]) return false;
  return true;
}

/* First position where the order breaks, for a helpful message. */
export function firstUnsortedIndex(values) {
  for (let i = 1; i < values.length; i += 1) if (values[i] < values[i - 1]) return i;
  return -1;
}

export const sortedCopy = (values) => [...values].sort((a, b) => a - b);

/* A target for a random array: usually one of its values, sometimes absent. */
export function randomTarget(values) {
  if (values.length && Math.random() < 0.75) return values[Math.floor(Math.random() * values.length)];
  let t;
  do t = 1 + Math.floor(Math.random() * 99); while (values.includes(t));
  return t;
}
