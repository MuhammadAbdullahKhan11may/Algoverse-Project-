/*
 * Words that depend on which element comes first. The defaults describe First In, First Out.
 * A type with another rule (the priority queue) passes its own as `words` on its adapter.
 */
const ARRIVAL = {
  readOrder: 'They are read in the order they arrived, and none is removed.',
  first: () => 'This element arrived first, so it is read first.',
  next: 'the element that arrived next',
  readDone: 'in arrival order',
  front: 'the element that has waited longest',
  show: (el) => `${el.value}`, // an element as the programs print it
  facts: () => [],             // extra facts of the element a step reads
  valueField: '',              // how the programs get the value of arr[i], for example ".value"
};

/* Applies `say` to every text inside a value: strings, lists and objects. Functions and numbers stay as they are. */
export function sayAll(value, say) {
  if (typeof value === 'string') return say(value);
  if (Array.isArray(value)) return value.map((x) => sayAll(x, say));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, x]) => [k, sayAll(x, say)]));
  return value;
}

export const wordsOf = (adapter) => ({ ...ARRIVAL, ...adapter.words });
