import { createRecorder, fmt, plural, rangeText, relation, symbol } from './common.js';

/*
 * Selection Sort, as in the C++ / Python code (descending looks for the maximum):
 *
 *   for i in 0 .. n-2:                      'outer'
 *     minIndex = i                          'assume'
 *     for j in i+1 .. n-1:                  'inner'
 *       if arr[j] < arr[minIndex]:          'compare'   (descending: >)
 *         minIndex = j                      'update'
 *     if minIndex != i:                     'checkSwap'
 *       swap(arr[i], arr[minIndex])         'swap'
 */
export function generateSelectionStates(values, order = 'asc') {
  const r = createRecorder({ algorithm: 'selection', label: 'Selection Sort', values, order });
  const { n, items, counts } = r;
  if (!n) return [];

  const asc = order === 'asc';
  const word = asc ? 'minimum' : 'maximum';
  const extreme = asc ? 'smallest' : 'largest';
  const op = asc ? '<' : '>';
  const idx = asc ? 'minIndex' : 'maxIndex';
  const v = (k) => items[k].v;

  let sortedTo = 0; // indexes < sortedTo are final
  let i = null;
  let m = null;

  const cells = ({ compare = null, swap = [] } = {}) => items.map((_, k) => {
    if (k < sortedTo) return 'sorted';
    if (swap.includes(k)) return 'swapping';
    if (k === compare) return 'comparing';
    if (k === m) return 'selected';
    return i == null ? 'default' : 'active';
  });
  const bands = () => items.map((_, k) => (k < sortedTo ? 'sorted' : 'unsorted'));
  const vars = (j = null) => [
    { label: 'i', value: i ?? '—' },
    { label: 'j', value: j ?? '—' },
    { label: asc ? 'min index' : 'max index', value: m ?? '—' },
    { label: `current ${asc ? 'min' : 'max'}`, value: m == null ? '—' : v(m) },
  ];
  const pointers = (j = null) => {
    const list = [];
    if (i != null) list.push({ id: 'i', label: 'i', index: i });
    if (m != null) list.push({ id: 'm', label: asc ? 'min' : 'max', index: m, tone: 'selected' });
    if (j != null) list.push({ id: 'j', label: 'j', index: j });
    return list;
  };

  r.push({
    phase: 'ready',
    title: 'Ready to Sort',
    explanation:
      `Selection Sort will arrange ${plural(n, 'element')} in ${r.orderWord} order. ` +
      `It repeatedly scans the unsorted part to find the ${extreme} remaining value, then places it at the beginning of the unsorted part with a single swap. ` +
      'The sorted part grows by one element per round. Press Play or Next Step to begin.',
    summary: `Sort ${fmt(values)}`,
    cells: cells(),
    line: 'call',
    related: ['array', 'size'],
    operation: 'Not started',
    vars: vars(),
    next: n > 1 ? 'Start at position 0' : 'Check the outer loop',
  });

  if (n === 1) {
    sortedTo = 1;
    r.push({
      phase: 'select',
      title: 'Only One Element',
      explanation: 'The outer loop runs while i < n - 1, which here is 0 < 0: false. A single element is already in its final position, so there is nothing to select.',
      summary: 'Loop does not run (n = 1)',
      cells: cells(),
      bands: bands(),
      banner: { kind: 'text', text: 'One element is always sorted: nothing to select.' },
      line: 'outer',
      operation: 'Loop condition 0 < 0 is false',
      vars: vars(),
      next: 'Print the array',
    });
  }

  for (let pos = 0; pos < n - 1; pos += 1) {
    i = pos;
    m = pos;
    r.push({
      phase: 'select',
      title: `Position ${i}: Assume ${v(i)} Is the ${asc ? 'Minimum' : 'Maximum'}`,
      explanation:
        (i === 0 ? 'Nothing is sorted yet. ' : `${rangeText(0, i - 1)} ${i === 1 ? 'is' : 'are'} already sorted. `) +
        `To fill index ${i}, the algorithm must find the ${extreme} value in the unsorted part, ${rangeText(i, n - 1)}. ` +
        `It starts by assuming the first unsorted element, arr[${i}] = ${v(i)}, is the ${word} (${idx} = ${i}), then scans the rest.`,
      summary: `i = ${i}: assume ${word} ${v(i)}`,
      cells: cells(),
      bands: bands(),
      pointers: pointers(),
      banner: { kind: 'text', text: `Find the ${extreme} value in ${fmt(items.slice(i).map((x) => x.v))} and move it to index ${i}.` },
      line: 'assume',
      related: ['outer'],
      operation: `Assume the ${word}`,
      indexes: `${i}`,
      vars: vars(),
      next: `Compare arr[${i + 1}] with the ${word}`,
    });

    for (let j = i + 1; j < n; j += 1) {
      const a = v(j);
      const b = v(m);
      const better = asc ? a < b : a > b;
      counts.comparisons += 1;
      r.push({
        phase: 'compare',
        title: `Compare ${a} with the Current ${asc ? 'Minimum' : 'Maximum'}`,
        explanation: better
          ? `Comparing arr[${j}] = ${a} with the current ${word} arr[${m}] = ${b}. ${a} is ${relation(a, b)} ${b}, so the ${word} must be updated.`
          : `Comparing arr[${j}] = ${a} with the current ${word} arr[${m}] = ${b}. ${a} is ${relation(a, b)} ${b}, so the current ${word} is still ${b} at index ${m}.` +
            (j < n - 1 ? ' The algorithm continues scanning the remaining unsorted elements.' : ' That was the last element: the scan is over.'),
        summary: `${a} ${symbol(a, b)} ${b} → ${better ? `new ${word}` : 'keep'}`,
        cells: cells({ compare: j }),
        bands: bands(),
        pointers: pointers(j),
        banner: {
          kind: 'compare',
          left: { label: `arr[${j}]`, value: a },
          op: symbol(a, b),
          right: { label: `${asc ? 'min' : 'max'} arr[${m}]`, value: b },
          verdict: better ? `${asc ? 'Smaller' : 'Larger'} → new ${word}` : `Not ${asc ? 'smaller' : 'larger'} → keep ${b}`,
          tone: better ? 'swap' : 'keep',
        },
        comparison: { code: `arr[j] ${op} arr[${idx}]`, text: `${a} ${op} ${b}`, result: better },
        line: 'compare',
        related: ['inner'],
        operation: `Scan for the ${word}`,
        indexes: `${j} and ${m}`,
        vars: vars(j),
        next: better ? `Update ${idx} to ${j}` : j < n - 1 ? `Compare arr[${j + 1}]` : `Place the ${word} at index ${i}`,
      });

      if (better) {
        m = j;
        counts.minUpdates += 1;
        r.push({
          phase: 'update',
          title: `New ${asc ? 'Minimum' : 'Maximum'}: ${a}`,
          explanation:
            `${idx} = ${j}. The current ${word} is now ${a} at index ${j}. ` +
            (j < n - 1
              ? `The algorithm continues scanning the remaining unsorted elements, because a ${asc ? 'smaller' : 'larger'} value may still appear later.`
              : 'That was the last element, so the scan is over.'),
          summary: `${idx} = ${j} (${a})`,
          cells: cells(),
          bands: bands(),
          pointers: pointers(j),
          banner: { kind: 'text', text: `The current ${word} is ${a} at index ${j}.` },
          line: 'update',
          related: ['compare'],
          operation: `Update the ${word}`,
          indexes: `${j}`,
          action: { label: 'Update', value: `${idx} = ${j}` },
          vars: vars(j),
          next: j < n - 1 ? `Compare arr[${j + 1}]` : `Place the ${word} at index ${i}`,
        });
      }
    }

    const chosen = v(m);
    if (m !== i) {
      const old = v(i);
      const from = m;
      r.swap(i, m);
      counts.swaps += 1;
      sortedTo = i + 1;
      r.push({
        phase: 'swap',
        title: `Place ${chosen} at Index ${i}`,
        explanation:
          `The scan of ${rangeText(i, n - 1)} is complete: the ${extreme} value is ${chosen} at index ${from}. ` +
          `${idx} ≠ i, so arr[${i}] and arr[${from}] are swapped: ${chosen} moves to index ${i} and ${old} moves to index ${from}. ` +
          `Index ${i} is now sorted and will not change again.`,
        summary: `Swap ${chosen} into index ${i}`,
        cells: cells({ swap: [i, from] }).map((s, k) => (k === i ? 'swapping' : s)),
        bands: bands(),
        pointers: [{ id: 'i', label: 'i', index: i }, { id: 'm', label: asc ? 'min' : 'max', index: from, tone: 'selected' }],
        banner: {
          kind: 'swap',
          left: { label: `arr[${i}]`, value: chosen },
          right: { label: `arr[${from}]`, value: old },
          verdict: `${chosen} placed at index ${i}`,
          tone: 'swap',
        },
        line: 'swap',
        related: ['checkSwap'],
        operation: `Place the ${word}`,
        indexes: `${i} and ${from}`,
        action: { label: 'Swap', value: `arr[${i}] ⇄ arr[${from}] (${old} ⇄ ${chosen})` },
        vars: vars(),
        next: i + 1 < n - 1 ? `Fill position ${i + 1}` : 'Print the sorted array',
      });
      m = null;
    } else {
      sortedTo = i + 1;
      m = null;
      r.push({
        phase: 'noswap',
        title: `${chosen} Is Already in Place`,
        explanation:
          `The scan is complete and the ${extreme} value is arr[${i}] = ${chosen} itself (${idx} == i), so no swap is needed. ` +
          `Index ${i} is now sorted.`,
        summary: `${chosen} stays at index ${i}`,
        cells: cells(),
        bands: bands(),
        pointers: [{ id: 'i', label: 'i', index: i }],
        banner: { kind: 'text', tone: 'done', text: `${chosen} is already at index ${i}: no swap needed.` },
        line: 'checkSwap',
        related: ['inner'],
        operation: 'No swap needed',
        indexes: `${i}`,
        condition: { code: `${idx} != i`, text: `${i} != ${i}`, result: false },
        vars: vars(),
        next: i + 1 < n - 1 ? `Fill position ${i + 1}` : 'Print the sorted array',
      });
    }
  }

  i = null;
  r.complete({
    text: n > 1
      ? `After index ${n - 2} is filled, the one remaining element must be the ${asc ? 'largest' : 'smallest'}, so it is already in place. Selection Sort used ${plural(counts.comparisons, 'comparison')}, ${plural(counts.minUpdates, `${word} update`)} and ${plural(counts.swaps, 'swap')}.`
      : 'A one-element array needs no rounds.',
    vars: vars(),
  });
  return r.finish();
}
