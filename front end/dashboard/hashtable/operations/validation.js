/*
 * Input rules of the hash-table workspace. Keys are unique integers from -999 to 999. Values are
 * integers too; a key without one gets key × 10. Everything that is rejected comes with a message,
 * so a table is only built if every entry can be stored.
 */
import { validateValue } from '../../linklist/shared/structures/validation.js';
import { validateEntries } from '../../arrays/phase 1/utils/arrayValidation.js';
import { readHashFunction } from '../structures/hashFunction.js';
import { MAX_CAPACITY, MAX_ENTRIES, MIN_CAPACITY, fittingCapacity, isPrime, unplacedKey } from '../structures/techniques.js';

export const defaultValue = (key) => key * 10 || 0;
const list = (raw) => { const text = String(raw ?? '').trim(); return text === '' ? [] : text.split(','); };
const nearestPrimes = (m) => {
  let low = m; let high = m;
  while (low >= MIN_CAPACITY && !isPrime(low)) low -= 1;
  while (high <= MAX_CAPACITY && !isPrime(high)) high += 1;
  return [low, high].filter((p) => p >= MIN_CAPACITY && p <= MAX_CAPACITY).join(' or ');
};

function readCapacity(raw, technique) {
  const text = String(raw ?? '').trim();
  const range = `a whole number from ${MIN_CAPACITY} to ${MAX_CAPACITY}`;
  if (text === '') return { error: `Enter the capacity: ${range}.` };
  if (!/^\+?\d+$/.test(text)) return { error: `"${text}" is not valid for the capacity. Use ${range}.` };
  const value = Number(text);
  if (value < MIN_CAPACITY || value > MAX_CAPACITY) return { error: `${value} is out of range for the capacity. Use ${range}.` };
  if (technique.prime && !isPrime(value)) {
    return { error: `Quadratic Probing needs a prime capacity, and ${value} is not prime: its probes would repeat slots too early. Use ${nearestPrimes(value)}.` };
  }
  return { value };
}

function readKeys(entries) {
  if (!entries.length) return { keys: [], errors: [] };
  if (entries.length > MAX_ENTRIES) return { keys: [], errors: [`There are ${entries.length} keys. The maximum here is ${MAX_ENTRIES}.`] };
  const { values, errors } = validateEntries(entries);
  if (errors.length) return { keys: [], errors: errors.map((e) => e.replace(/^Element (\d+) \(index \d+\)/, 'Key $1')) };
  const keys = values.map((k) => k || 0);
  const twice = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
  return { keys, errors: twice.map((k) => `Key ${k} appears more than once. Every key can be stored only once.`) };
}

/* Returns { values, params, errors, invalid }, as the shared workspace expects. `values` are the keys. */
export function validateHashInput(technique, entries, texts, fields) {
  const { keys, errors } = readKeys(entries);
  const keysOk = !errors.length;
  const params = {};
  const invalid = {};
  const fail = (field, message) => { errors.push(message); invalid[field] = true; };

  [['target', 'the key to search for'], ['key', technique && fields.includes('newValue') ? 'the key to insert' : 'the key to delete'], ['newValue', 'the value to insert']].forEach(([field, what]) => {
    if (!fields.includes(field)) return;
    const { value, error } = validateValue(texts[field], what);
    if (error) fail(field, error); else params[field] = value;
  });

  const capacity = readCapacity(texts.capacity, technique);
  if (capacity.error) fail('capacity', capacity.error); else params.capacity = capacity.value;

  const hash = readHashFunction(texts.hash);
  if (hash.error) fail('hash', `Hash function: ${hash.error}`); else params.hash = hash.fn.text;

  // Without keys the two lists have nothing to refer to, for example after Clear.
  const given = keysOk && !entries.length ? [] : list(texts.entryValues);
  const checked = given.map((raw, i) => validateValue(raw, `value ${i + 1}`));
  const wrong = checked.find((c) => c.error);
  params.entryValues = keys.map((k, i) => checked[i]?.value ?? defaultValue(k));
  const computed = given.every((raw, i) => Number(raw) === defaultValue(keys[i])); // key × 10 may exceed 999
  if (keysOk && given.length > keys.length) {
    fail('entryValues', `There ${keys.length === 1 ? 'is 1 key' : `are ${keys.length} keys`} but ${given.length} values. Remove ${given.length - keys.length}, or empty the field to use key × 10.`);
  } else if (wrong && !computed) fail('entryValues', wrong.error);
  else if (wrong) params.entryValues = keys.map((k, i) => (i < given.length ? Number(given[i]) : defaultValue(k)));

  const removed = keysOk && !entries.length ? [] : list(texts.deleted);
  params.deleted = [];
  removed.forEach((raw) => {
    if (invalid.deleted) return;
    const { value, error } = validateValue(raw, 'a deleted key');
    if (error) fail('deleted', error);
    else if (keysOk && !keys.includes(value)) fail('deleted', `Key ${value} cannot be deleted before the start, because it is not one of the keys.`);
    else if (params.deleted.includes(value)) fail('deleted', `Key ${value} is listed more than once under the deleted keys.`);
    else params.deleted.push(value);
  });

  if (keysOk && params.capacity && hash.fn) {
    const key = unplacedKey(technique, keys, params.capacity, hash.fn);
    if (key !== null) {
      const fit = fittingCapacity(technique, keys, params.capacity, hash.fn);
      fail('capacity', keys.length > params.capacity
        ? `${technique.label} stores one entry per slot, so ${keys.length} keys do not fit into ${params.capacity} slots. Use a capacity of ${fit} or more.`
        : `Key ${key} finds no free slot with capacity ${params.capacity}: its probe sequence reaches only ${technique.create(params.capacity).probes} slots, and all are taken. Use a capacity of ${fit}.`);
    }
  }
  return { values: keys, params, errors, invalid };
}
