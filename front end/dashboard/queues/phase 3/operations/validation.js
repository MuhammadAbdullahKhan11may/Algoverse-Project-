/* Input rules of the priority queue: the shared queue rules, plus one priority per element. */
import { validateQueueInput, wholeNumber } from '../../shared/operations/validation.js';
import { MAX_PRIORITY, MIN_PRIORITY } from '../priorityQueue.js';

export function validatePriorityInput(entries, texts, fields) {
  const { values, params, errors, invalid } = validateQueueInput(entries, texts, fields.filter((f) => f !== 'priority' && f !== 'priorities'));
  const fail = (field, message) => { invalid[field] = true; errors.push(message); };

  if (fields.includes('priority')) {
    const { value, error } = wholeNumber(texts.priority, 'the priority', MIN_PRIORITY, MAX_PRIORITY);
    if (error) fail('priority', error); else params.priority = value;
  }

  // Without elements there is nothing to rank, so a leftover list is dropped.
  params.priorities = [];
  if (entries.length) {
    const text = String(texts.priorities ?? '').trim();
    const parts = text === '' ? [] : text.split(text.includes(',') ? ',' : /\s+/);
    if (parts.length !== entries.length) {
      fail('priorities', `There ${entries.length === 1 ? 'is 1 element' : `are ${entries.length} elements`} but ${parts.length} ${parts.length === 1 ? 'priority' : 'priorities'}. Enter one priority for each element, in the same order.`);
    } else {
      const checked = parts.map((part, i) => wholeNumber(part, `priority ${i + 1}`, MIN_PRIORITY, MAX_PRIORITY));
      const bad = checked.find((c) => c.error);
      if (bad) fail('priorities', bad.error); else params.priorities = checked.map((c) => c.value);
    }
  }
  return { values, params, errors, invalid };
}
