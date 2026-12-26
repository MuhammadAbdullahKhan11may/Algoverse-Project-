import { createRecorder, fmt, plural, rangeText, relation, symbol } from './common.js';

/*
 * Insertion Sort (the sorting algorithm, not Phase 4's array insertion), as in the code:
 *
 *   for i in 1 .. n-1:                      'outer'
 *     key = arr[i]                          'key'
 *     j = i - 1                             'initJ'
 *     while j >= 0 and arr[j] > key:        'whileCond'  (descending: <)
 *       arr[j + 1] = arr[j]                 'shift'
 *       j -= 1                              'decJ'
 *     arr[j + 1] = key                      'insert'
 *
 * While a key is being inserted, its original slot is shown as a gap that
 * travels left as larger elements shift right (state.array holds null there).
 */
export function generateInsertionStates(values, order = 'asc') {
  const r = createRecorder({ algorithm: 'insertion', label: 'Insertion Sort', values, order });
  const { n, items, counts } = r;
  if (!n) return [];

  const asc = order === 'asc';
  const op = asc ? '>' : '<';
  const moreWord = asc ? 'greater' : 'smaller';

  let i = null;
  let j = null;
  let key = null; // { id, v } while it is lifted out
  let prefixEnd = 0; // indexes 0..prefixEnd form the sorted portion

  const cells = ({ compare = null, shifted = null, placed = null } = {}) => items.map((x, k) => {
    if (x == null) return 'gap';
    if (k === compare) return 'comparing';
    if (k === shifted) return 'shifting';
    if (k === placed) return 'selected';
    if (i == null) return 'default';
    return k <= prefixEnd ? 'partial' : 'default';
  });
  const bands = () => items.map((_, k) => (k <= prefixEnd ? 'partial' : 'unsorted'));
  const vars = () => [
    { label: 'i', value: i ?? '—' },
    { label: 'key', value: key ? key.v : '—' },
    { label: 'j', value: j ?? '—' },
  ];
  const pointers = () => {
    const list = [];
    if (i != null) list.push({ id: 'i', label: 'i', index: i });
    if (j != null && j >= 0) list.push({ id: 'j', label: 'j', index: j });
    return list;
  };
  const gapAt = () => items.findIndex((x) => x == null);
  const view = () => ({ key: key ? { value: key.v, id: key.id } : null, keyFrom: i, gap: gapAt(), j });

  r.push({
    phase: 'ready',
    title: 'Ready to Sort',
    explanation:
      `Insertion Sort will arrange ${plural(n, 'element')} in ${r.orderWord} order. ` +
      'It builds a sorted portion at the front of the array. The first element on its own is already a sorted portion. ' +
      `Each following element is taken as the key, every ${moreWord} element of the sorted portion is shifted one place right, and the key is inserted into the gap. Press Play or Next Step to begin.`,
    summary: `Sort ${fmt(values)}`,
    cells: cells(),
    view: view(),
    line: 'call',
    related: ['array', 'size'],
    operation: 'Not started',
    vars: vars(),
    next: n > 1 ? `Take arr[1] = ${items[1].v} as the key` : 'Check the outer loop',
  });

  if (n === 1) {
    r.push({
      phase: 'key',
      title: 'Only One Element',
      explanation: 'The outer loop starts at i = 1 and runs while i < n, which here is 1 < 1: false. A single element is already a sorted portion, so there is nothing to insert.',
      summary: 'Loop does not run (n = 1)',
      cells: items.map(() => 'sorted'),
      banner: { kind: 'text', text: 'One element is always sorted: nothing to insert.' },
      view: view(),
      line: 'outer',
      operation: 'Loop condition 1 < 1 is false',
      vars: vars(),
      next: 'Print the array',
    });
  }

  for (let pos = 1; pos < n; pos += 1) {
    i = pos;
    j = i - 1;
    key = items[i];
    items[i] = null; // lifted out: a gap at index i
    counts.keys += 1;
    prefixEnd = i;
    r.push({
      phase: 'key',
      title: `Select Key ${key.v}`,
      explanation:
        `${rangeText(0, i - 1)} ${i === 1 ? 'is' : 'are'} the sorted portion. The next element, arr[${i}] = ${key.v}, becomes the key. ` +
        `It is lifted out, which leaves a gap at index ${i}, and j starts at ${i - 1}, the last element of the sorted portion. ` +
        `Every element of the sorted portion that is ${moreWord} than ${key.v} will move one place right.`,
      summary: `key = arr[${i}] = ${key.v}`,
      cells: cells(),
      bands: bands(),
      pointers: pointers(),
      banner: { kind: 'text', text: `Insert the key ${key.v} into the sorted portion ${fmt(items.slice(0, i).map((x) => x.v))}.` },
      view: view(),
      line: 'key',
      related: ['outer', 'initJ'],
      operation: 'Select the key',
      indexes: `${i}`,
      action: { label: 'Key', value: `key = arr[${i}] = ${key.v}` },
      vars: vars(),
      next: `Compare arr[${j}] = ${items[j].v} with the key`,
    });

    let shiftedAny = false;
    while (j >= 0) {
      const a = items[j].v;
      const move = asc ? a > key.v : a < key.v;
      counts.comparisons += 1;
      r.push({
        phase: 'compare',
        title: `Compare ${a} with Key ${key.v}`,
        explanation: move
          ? `The key is ${key.v}. Since ${a} is ${relation(a, key.v)} the key, it must be shifted one position to the right to make room.`
          : `The key is ${key.v}. ${a} is ${relation(a, key.v)} the key, not ${moreWord}, so the key belongs right after it, at index ${j + 1}. The while loop stops.` +
            (a === key.v ? ' Equal values are not shifted, which keeps Insertion Sort stable.' : ''),
        summary: `${a} ${symbol(a, key.v)} key ${key.v} → ${move ? 'shift' : 'stop'}`,
        cells: cells({ compare: j }),
        bands: bands(),
        pointers: pointers(),
        banner: {
          kind: 'compare',
          left: { label: `arr[${j}]`, value: a },
          op: symbol(a, key.v),
          right: { label: 'key', value: key.v },
          verdict: move ? `${asc ? 'Greater' : 'Smaller'} → shift right` : `Not ${moreWord} → insert after it`,
          tone: move ? 'swap' : 'keep',
        },
        comparison: { code: `arr[j] ${op} key`, text: `${a} ${op} ${key.v}`, result: move },
        view: view(),
        line: 'whileCond',
        related: [],
        operation: 'Compare with the key',
        indexes: `${j}`,
        vars: vars(),
        next: move ? `Shift ${a} to index ${j + 1}` : `Insert ${key.v} at index ${j + 1}`,
      });
      if (!move) break;

      items[j + 1] = items[j];
      items[j] = null;
      counts.shifts += 1;
      shiftedAny = true;
      const from = j;
      j -= 1;
      r.push({
        phase: 'shift',
        title: `Shift ${a} Right`,
        explanation:
          `arr[${from + 1}] = arr[${from}]: ${a} moves from index ${from} to index ${from + 1}, so the gap moves left to index ${from}. j decreases to ${j}.` +
          (j < 0
            ? ' j is now -1: every element of the sorted portion was larger, so there is nothing left to compare.'
            : ` Next, arr[${j}] = ${items[j].v} is compared with the key.`),
        summary: `Shift ${a} → index ${from + 1}`,
        cells: cells({ shifted: from + 1 }),
        bands: bands(),
        pointers: pointers(),
        banner: { kind: 'shift', left: { label: `arr[${from}]`, value: a }, right: { label: `arr[${from + 1}]`, value: a }, verdict: 'Shifted one place right', tone: 'swap' },
        view: view(),
        line: 'shift',
        related: ['decJ'],
        operation: 'Shift right',
        indexes: `${from} → ${from + 1}`,
        action: { label: 'Shift', value: `arr[${from + 1}] = arr[${from}] (${a})` },
        vars: vars(),
        next: j < 0 ? `Insert ${key.v} at index 0` : `Compare arr[${j}] with the key`,
      });
    }

    const at = j + 1;
    const placedKey = key;
    items[at] = key;
    key = null;
    r.push({
      phase: 'insert',
      title: `Insert Key ${placedKey.v} at Index ${at}`,
      explanation:
        (j < 0 ? `j = -1, so the condition j >= 0 is false and the loop stops. ` : '') +
        `The key ${placedKey.v} is written into the gap: arr[${at}] = ${placedKey.v}. ` +
        (shiftedAny
          ? `It now sits ${at === 0 ? 'at the very front' : `after ${items[at - 1].v}`}${at < i ? `, before ${items[at + 1].v}` : ''}. `
          : `No element had to move: ${placedKey.v} was already in the right place. `) +
        `${rangeText(0, i)} now form a sorted portion of ${plural(i + 1, 'element')}.`,
      summary: `Insert ${placedKey.v} at index ${at}`,
      cells: cells({ placed: at }),
      bands: bands(),
      pointers: [{ id: 'i', label: 'i', index: i }],
      banner: { kind: 'text', tone: 'done', text: `Key ${placedKey.v} inserted at index ${at}: sorted portion ${fmt(items.slice(0, i + 1).map((x) => x.v))}.` },
      view: view(),
      line: 'insert',
      related: ['whileCond'],
      operation: 'Insert the key',
      indexes: `${at}`,
      action: { label: 'Insert', value: `arr[${at}] = ${placedKey.v}` },
      vars: vars(),
      next: i + 1 < n ? `Take arr[${i + 1}] = ${items[i + 1].v} as the key` : 'Print the sorted array',
    });
  }

  i = null;
  j = null;
  r.complete({
    text: n > 1
      ? `Every key has been inserted. Insertion Sort processed ${plural(counts.keys, 'key')} with ${plural(counts.comparisons, 'comparison')} and ${plural(counts.shifts, 'shift')}.`
      : 'A one-element array needs no insertions.',
    vars: vars(),
    view: view(),
  });
  return r.finish();
}
