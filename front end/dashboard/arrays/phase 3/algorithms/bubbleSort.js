import { ORDERS, createRecorder, fmt, plural, rangeText, relation, symbol } from './common.js';

/*
 * Bubble Sort with the early-exit `swapped` flag, exactly as in the C++ / Python code:
 *
 *   for i in 0 .. n-2:                      'outer'
 *     swapped = false                       'flag'
 *     for j in 0 .. n-2-i:                  'inner'
 *       if arr[j] > arr[j+1]:               'compare'   (descending: <)
 *         swap(arr[j], arr[j+1])            'swap'
 *         swapped = true                    'setFlag'
 *     if not swapped: break                 'checkFlag' / 'break'
 */
export function generateBubbleStates(values, order = 'asc') {
  const r = createRecorder({ algorithm: 'bubble', label: 'Bubble Sort', values, order });
  const { n, items, counts } = r;
  if (!n) return [];

  const asc = order === 'asc';
  const op = asc ? '>' : '<';
  const big = asc ? 'largest' : 'smallest';
  const v = (k) => items[k].v;

  let sortedFrom = n; // indexes >= sortedFrom are in their final position
  let pass = 0;
  let swapped = false;

  const cells = ({ compare = [], swap = [], started = true } = {}) => items.map((_, k) => {
    if (k >= sortedFrom) return 'sorted';
    if (swap.includes(k)) return 'swapping';
    if (compare.includes(k)) return 'comparing';
    return started ? 'active' : 'default';
  });
  const bands = () => items.map((_, k) => (k >= sortedFrom ? 'sorted' : 'unsorted'));
  const vars = (j = null) => [
    { label: 'pass', value: pass || '—' },
    { label: 'i', value: pass ? pass - 1 : '—' },
    { label: 'j', value: j ?? '—' },
    { label: 'swapped', value: pass ? String(swapped) : '—' },
  ];
  const pairPointers = (j) => [
    { id: 'j', label: 'j', index: j },
    { id: 'j1', label: 'j+1', index: j + 1 },
  ];

  r.push({
    phase: 'ready',
    title: 'Ready to Sort',
    explanation:
      `Bubble Sort will arrange ${plural(n, 'element')} in ${r.orderWord} order (${ORDERS[order].words}). ` +
      `It walks through the array comparing each pair of neighbours and swaps them when they are in the wrong order. ` +
      `After every pass, the ${big} value that is still unsorted has "bubbled" to the end of the unsorted part. Press Play or Next Step to begin.`,
    summary: `Sort ${fmt(values)}`,
    cells: cells({ started: false }),
    line: 'call',
    related: ['array', 'size'],
    operation: 'Not started',
    vars: vars(),
    next: n > 1 ? 'Start pass 1' : 'Check the outer loop',
  });

  if (n === 1) {
    sortedFrom = 0;
    r.push({
      phase: 'pass',
      title: 'Only One Element',
      explanation:
        'The outer loop runs while i < n - 1, which here is 0 < 0: false. A single element has no neighbour to compare with, so it is already sorted and no pass is needed.',
      summary: 'Loop does not run (n = 1)',
      cells: cells(),
      bands: bands(),
      banner: { kind: 'text', text: 'One element is always sorted: nothing to compare.' },
      line: 'outer',
      operation: 'Loop condition 0 < 0 is false',
      vars: vars(),
      next: 'Print the array',
    });
  }

  for (let i = 0; i < n - 1; i += 1) {
    pass = i + 1;
    swapped = false;
    const end = n - 1 - i; // last index of the unsorted part
    const done = n - 1 - end;
    r.push({
      phase: 'pass',
      title: `Pass ${pass} Begins`,
      explanation:
        `Pass ${pass} (i = ${i}) compares neighbouring pairs in the unsorted part, ${rangeText(0, end)}. ` +
        'swapped is reset to false; it records whether this pass changes anything.' +
        (done ? ` ${rangeText(end + 1, n - 1)} ${done === 1 ? 'is' : 'are'} already sorted, so the inner loop stops before reaching ${done === 1 ? 'it' : 'them'}.` : ''),
      summary: `Pass ${pass} over indexes 0–${end}`,
      cells: cells(),
      bands: bands(),
      banner: { kind: 'text', text: `Pass ${pass}: bubble the ${big} value of ${fmt(items.slice(0, end + 1).map((x) => x.v))} to index ${end}.` },
      line: 'flag',
      related: ['outer'],
      operation: `Start pass ${pass}`,
      indexes: `0–${end}`,
      vars: vars(),
      next: 'Compare index 0 and 1',
    });

    for (let j = 0; j < end; j += 1) {
      const a = v(j);
      const b = v(j + 1);
      const wrong = asc ? a > b : a < b;
      counts.comparisons += 1;
      const after = j + 1 < end ? `Compare index ${j + 1} and ${j + 2}` : `End of pass ${pass}`;
      r.push({
        phase: 'compare',
        title: `Compare Index ${j} and ${j + 1}`,
        explanation: wrong
          ? `Comparing index ${j} (${a}) with index ${j + 1} (${b}). Since ${a} is ${relation(a, b)} ${b}, the pair is in the wrong order for ${r.orderWord} sorting, so the two values must be swapped.`
          : `Comparing index ${j} (${a}) with index ${j + 1} (${b}). Since ${a} is ${relation(a, b)} ${b}, no swap is required.` +
            (a === b ? ' Equal values are never swapped, which keeps Bubble Sort stable.' : ''),
        summary: `${a} ${symbol(a, b)} ${b} → ${wrong ? 'swap' : 'no swap'}`,
        cells: cells({ compare: [j, j + 1] }),
        bands: bands(),
        pointers: pairPointers(j),
        banner: {
          kind: 'compare',
          left: { label: `arr[${j}]`, value: a },
          op: symbol(a, b),
          right: { label: `arr[${j + 1}]`, value: b },
          verdict: wrong ? 'Wrong order → swap' : 'In order → no swap',
          tone: wrong ? 'swap' : 'keep',
        },
        comparison: { code: `arr[j] ${op} arr[j+1]`, text: `${a} ${op} ${b}`, result: wrong },
        line: 'compare',
        related: ['inner'],
        operation: 'Compare neighbours',
        indexes: `${j} and ${j + 1}`,
        vars: vars(j),
        next: wrong ? `Swap ${a} and ${b}` : after,
      });

      if (wrong) {
        r.swap(j, j + 1);
        counts.swaps += 1;
        swapped = true;
        r.push({
          phase: 'swap',
          title: `Swap ${a} and ${b}`,
          explanation:
            `${a} and ${b} exchange places: ${b} moves to index ${j} and ${a} moves to index ${j + 1}. swapped becomes true because this pass changed the array.` +
            (j + 1 === end
              ? ` ${a} has reached index ${end}, the end of the unsorted part.`
              : ` ${a} keeps moving right for as long as it is ${asc ? 'greater' : 'smaller'} than its next neighbour.`),
          summary: `Swap → ${fmt(items.map((x) => x.v))}`,
          cells: cells({ swap: [j, j + 1] }),
          bands: bands(),
          pointers: pairPointers(j),
          banner: {
            kind: 'swap',
            left: { label: `arr[${j}]`, value: b },
            right: { label: `arr[${j + 1}]`, value: a },
            verdict: `${a} moves right`,
            tone: 'swap',
          },
          line: 'swap',
          related: ['setFlag'],
          operation: 'Swap neighbours',
          indexes: `${j} and ${j + 1}`,
          action: { label: 'Swap', value: `arr[${j}] ⇄ arr[${j + 1}] (${a} ⇄ ${b})` },
          vars: vars(j),
          next: after,
        });
      }
    }

    counts.passes += 1;
    if (!swapped) {
      sortedFrom = 0;
      const skipped = n - 2 - i;
      r.push({
        phase: 'early',
        title: 'Early Termination',
        explanation:
          `Pass ${pass} compared every neighbouring pair in ${rangeText(0, end)} and made no swaps, so every pair is already in order and the whole array is sorted. ` +
          `swapped is still false, so break leaves the outer loop early${skipped > 0 ? `, skipping ${plural(skipped, 'remaining pass', 'remaining passes')}` : ''}.`,
        summary: `No swaps in pass ${pass} → stop early`,
        cells: cells(),
        bands: bands(),
        banner: { kind: 'text', tone: 'done', text: `No swaps in pass ${pass}: the array is already sorted, so the algorithm stops early.` },
        line: 'break',
        related: ['checkFlag'],
        operation: 'Stop early (swapped is false)',
        vars: vars(),
        next: 'Print the sorted array',
      });
      break;
    }

    const last = i === n - 2;
    sortedFrom = last ? 0 : end;
    r.push({
      phase: 'passEnd',
      title: `Pass ${pass} Complete`,
      explanation:
        `Pass ${pass} is finished. The ${big} value of the unsorted part, ${v(end)}, has bubbled to index ${end}, which is its final position.` +
        (last
          ? ` Only index 0 is left, and it must hold the ${asc ? 'smallest' : 'largest'} value, so the whole array is sorted.`
          : ` swapped is true, so the array may still be out of order: another pass is needed over ${rangeText(0, end - 1)}.`),
      summary: `Pass ${pass} done: ${v(end)} fixed at index ${end}`,
      cells: cells(),
      bands: bands(),
      banner: { kind: 'text', tone: 'done', text: `${v(end)} is now in its final position (index ${end}).` },
      line: 'checkFlag',
      related: ['outer'],
      operation: 'End of pass',
      vars: vars(),
      next: last ? 'Print the sorted array' : `Start pass ${pass + 1}`,
    });
  }

  r.complete({
    text: counts.passes
      ? `Bubble Sort finished after ${plural(counts.passes, 'pass', 'passes')}, ${plural(counts.comparisons, 'comparison')} and ${plural(counts.swaps, 'swap')}.`
      : 'A one-element array needs no passes.',
    vars: vars(),
  });
  return r.finish();
}
