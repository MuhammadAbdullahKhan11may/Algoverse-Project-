/*
 * Sorting is not a hash-table operation: the position of an entry comes from its hash. So the
 * entries are copied out of the table and the copy is sorted by key with bubble sort. The table
 * itself is only read.
 */
import { HashRun, condition, plural, show } from '../execution/HashRun.js';
import { buildProgram } from '../execution/program.js';

export function sortStates(technique, setup, order) {
  const asc = order === 'asc';
  const run = new HashRun(technique, setup, { operation: 'sorting', variant: 'bubble', order, codeCaption: `Bubble sort of the entries, ${asc ? 'ascending' : 'descending'}` });
  const { table } = run;
  const n = table.count;
  const op = asc ? '>' : '<';
  run.v = { n, end: null, j: null, swapped: null };
  Object.assign(run.counters, { swaps: 0, passes: 0 });

  run.step({
    line: 'build',
    title: 'Sort the entries by key',
    summary: 'Ready',
    explanation: 'A hash table has no order to sort: every entry must stay where its hash put it. Therefore the entries are copied into a separate list, and only that list is sorted.',
    facts: [{ label: 'Entries n', value: n }, { label: 'Order', value: asc ? 'ascending' : 'descending' }],
  });

  run.copy = [];
  run.step({
    line: 'srt.start',
    relatedLines: ['srt.call'],
    title: 'Create an empty list',
    summary: 'result = []',
    explanation: `The table is read from index 0 to ${setup.capacity - 1}, and every entry is copied into this list.`,
    facts: [{ label: 'Copied', value: `0 of ${n}` }],
  });
  for (let index = 0; index < setup.capacity; index += 1) {
    const found = technique.open ? [table.slots[index]].filter((s) => s.id && s.state === 'occupied') : table.chain(index);
    found.forEach((entry) => {
      run.at = index;
      run.copy.push({ id: `c${entry.id}`, key: entry.key, value: entry.value });
      run.step({
        line: 'srt.copy',
        relatedLines: ['srt.scan'],
        title: `Copy ${show(entry)} from ${technique.open ? 'slot' : 'bucket'} ${index}`,
        summary: `copy ${run.copy.length} of ${n}`,
        explanation: `${show(entry)} is added to the list. The original stays in the table.`,
        status: { [entry.id]: 'current', [`c${entry.id}`]: 'new' },
        facts: [{ label: 'Copied', value: `${run.copy.length} of ${n}` }],
      });
      run.status[entry.id] = 'visited';
    });
  }
  run.at = null;

  const a = run.copy;
  let early = false;
  for (let end = n - 1; end > 0; end -= 1) {
    let swapped = false;
    run.count('passes');
    Object.assign(run.v, { end, j: null, swapped });
    run.step({
      line: 'srt.pass',
      relatedLines: ['srt.sort'],
      cond: condition(`${end} > 0`, true),
      title: `Pass ${run.counters.passes}`,
      summary: `compare positions 0 to ${end}`,
      explanation: `This pass moves the ${asc ? 'largest' : 'smallest'} key of positions 0 to ${end} to position ${end}.`,
      facts: [{ label: 'Pass', value: run.counters.passes }, { label: 'end', value: end }],
    });
    for (let j = 0; j < end; j += 1) {
      const [left, right] = [a[j], a[j + 1]];
      const wrong = asc ? left.key > right.key : left.key < right.key;
      const cond = condition(`${left.key} ${op} ${right.key}`, wrong);
      run.v.j = j;
      run.count('comparisons');
      run.step({
        line: 'srt.compare',
        relatedLines: ['srt.inner'],
        cond,
        banner: { kind: 'compare', op, tone: wrong ? 'swap' : 'keep', left: { label: `a[${j}]`, value: left.key }, right: { label: `a[${j + 1}]`, value: right.key }, verdict: wrong ? 'swap' : 'keep' },
        title: `Compare ${left.key} and ${right.key}`,
        summary: `${cond.text} is ${wrong}`,
        explanation: wrong ? `${left.key} belongs behind ${right.key}, so the two entries change places.` : `${left.key} and ${right.key} are already in the right order.`,
        status: { [left.id]: 'comparing', [right.id]: 'comparing' },
        facts: [{ label: 'Comparison', value: `${cond.text} is ${wrong}`, tone: cond.tone }],
      });
      if (wrong) {
        [a[j], a[j + 1]] = [right, left];
        swapped = true;
        run.v.swapped = true;
        run.count('swaps');
        run.step({
          line: 'srt.swap',
          cond,
          banner: { kind: 'swap', tone: 'swap', left: { label: `a[${j}]`, value: left.key }, right: { label: `a[${j + 1}]`, value: right.key }, verdict: 'swapped' },
          title: `Swap ${left.key} and ${right.key}`,
          summary: `${right.key} before ${left.key}`,
          explanation: 'Whole entries are swapped, so every value stays with its key.',
          status: { [left.id]: 'swapping', [right.id]: 'swapping' },
          facts: [{ label: 'Swaps so far', value: run.counters.swaps }],
        });
      }
    }
    run.status[a[end].id] = 'sorted';
    early = !swapped;
    if (early) a.forEach((e) => { run.status[e.id] = 'sorted'; });
    run.step({
      line: 'srt.early',
      cond: condition('swapped is false', !swapped),
      title: swapped ? `${a[end].key} is in its final place` : 'No swap in this pass: stop',
      summary: swapped ? `position ${end} is final` : 'already sorted',
      explanation: swapped ? `After the pass, position ${end} holds its final key.` : 'If no neighbours had to be swapped, the whole list is in order and no further pass is needed.',
      facts: [{ label: 'swapped', value: String(swapped) }],
    });
    if (early) break;
  }

  a.forEach((e) => { run.status[e.id] = 'sorted'; });
  run.output = `Sorted by key: ${a.length ? a.map(show).join(' ') : '(empty)'}`;
  run.printTable();
  run.step({
    line: 'report',
    phase: 'complete',
    title: 'Sorting completed',
    summary: 'the table is unchanged',
    explanation: `The list is sorted ${asc ? 'from the smallest to the largest key' : 'from the largest to the smallest key'}, after ${plural(run.counters.comparisons, 'comparison')} and ${plural(run.counters.swaps, 'swap')}. The hash table is exactly as before: moving its entries would make them impossible to find.`,
    facts: [{ label: 'Passes', value: run.counters.passes }, { label: 'Comparisons', value: run.counters.comparisons }, { label: 'Swaps', value: run.counters.swaps }],
  });
  return run.finish(a.map(show));
}

const SORT = {
  cpp: (op) => [
    ['void bubbleSort(vector<Entry>& a) {', 'srt.sort'],
    ['    int n = static_cast<int>(a.size());'],
    ['    for (int end = n - 1; end > 0; end--) {', 'srt.pass'],
    ['        bool swapped = false;', 'srt.pass'],
    ['        for (int j = 0; j < end; j++) {', 'srt.inner'],
    [`            if (a[j].key ${op} a[j + 1].key) {`, 'srt.compare'],
    ['                swap(a[j], a[j + 1]);', 'srt.swap'],
    ['                swapped = true;', 'srt.swap'],
    ['            }'],
    ['        }'],
    ['        if (!swapped) break;', 'srt.early'],
    ['    }'],
    ['}'],
  ],
  python: (op) => [
    ['def bubble_sort(a):', 'srt.sort'],
    ['    for end in range(len(a) - 1, 0, -1):', 'srt.pass'],
    ['        swapped = False', 'srt.pass'],
    ['        for j in range(end):', 'srt.inner'],
    [`            if a[j][0] ${op} a[j + 1][0]:`, 'srt.compare'],
    ['                a[j], a[j + 1] = a[j + 1], a[j]', 'srt.swap'],
    ['                swapped = True', 'srt.swap'],
    ['        if not swapped:', 'srt.early'],
    ['            break', 'srt.early'],
  ],
};

export const sortCode = (technique, lang, setup, order) => buildProgram(technique, lang, setup, {
  members: ['entries'],
  functions: SORT[lang](order === 'asc' ? '>' : '<'),
  main: lang === 'cpp'
    ? [
      ['vector<Entry> sorted = table.entries();', 'srt.call'],
      ['bubbleSort(sorted);', 'srt.sort'],
      ['cout << "Sorted by key:" << (sorted.empty() ? " (empty)" : "");', 'report'],
      ['for (const Entry& e : sorted) cout << " " << e.key << ":" << e.value;', 'report'],
      ['cout << endl;', 'report'],
      ['table.print();', 'report'],
    ]
    : [
      ['ordered = table.entries()', 'srt.call'],
      ['bubble_sort(ordered)', 'srt.sort'],
      ['shown = " ".join(f"{key}:{value}" for key, value in ordered)', 'report'],
      ['print("Sorted by key:", shown or "(empty)")', 'report'],
      ['table.print()', 'report'],
    ],
});
