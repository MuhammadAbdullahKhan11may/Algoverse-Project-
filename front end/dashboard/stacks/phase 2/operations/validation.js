/* Phase 1's input rules without a capacity: a linked stack grows until memory runs out. */
import { MAX_CAPACITY, validateStackInput } from '../../phase 1/operations/validation.js';

export const MAX_NODES = MAX_CAPACITY; // only a limit of the diagram

export function validateLinkedInput(entries, texts, fields) {
  if (entries.length <= MAX_NODES) return validateStackInput(entries, texts, fields);
  const { params, errors, invalid } = validateStackInput([], texts, fields);
  return {
    values: [], params, invalid,
    errors: [`The stack has ${entries.length} elements. A linked stack has no capacity, but this diagram starts with at most ${MAX_NODES}.`, ...errors],
  };
}
