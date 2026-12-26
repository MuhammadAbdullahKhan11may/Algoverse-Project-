/*
 * Input rules of the tree workspace: at most 15 different integers from -999 to 999. A run accepts
 * keys that are absent or do not fit its technique, because showing the rejection is part of the
 * lesson. Only a parent that does not exist is refused here.
 */
import { validateValue } from '../../../linklist/shared/structures/validation.js';
import { validateEntries } from '../../../arrays/phase 1/utils/arrayValidation.js';
import { MAX_NODES } from './inputs.js';

function readKeys(entries) {
  if (!entries.length) return { keys: [], errors: [] };
  if (entries.length > MAX_NODES) return { keys: [], errors: [`There are ${entries.length} keys. The maximum here is ${MAX_NODES}.`] };
  const { values, errors } = validateEntries(entries);
  if (errors.length) return { keys: [], errors: errors.map((e) => e.replace(/^Element (\d+) \(index \d+\)/, 'Key $1')) };
  const keys = values.map((k) => k || 0);
  const twice = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
  return { keys, errors: twice.map((k) => `Key ${k} appears more than once. A key can be in the tree only once.`) };
}

const WHAT = { target: 'the key to search for', key: 'the key', parent: 'the parent' };

/* Returns { values, params, errors, invalid }, as the shared workspace expects. `values` are the keys. */
export function validateTreeInput(entries, texts, fields) {
  const { keys, errors } = readKeys(entries);
  const keysOk = !errors.length;
  const params = {};
  const invalid = {};
  const fail = (field, message) => { errors.push(message); invalid[field] = true; };
  fields.forEach((field) => {
    const { value, error } = validateValue(texts[field], WHAT[field]);
    if (error) fail(field, error); else params[field] = value || 0;
  });
  if (keysOk && fields.includes('parent') && !invalid.parent) {
    if (!keys.length) fail('parent', 'The tree is empty, so there is no parent. Add a node, or use Insert into Empty Tree.');
    else if (!keys.includes(params.parent)) fail('parent', `There is no node ${params.parent} in the tree. Choose one of its keys as the parent.`);
  }
  return { values: keys, params, errors, invalid };
}
