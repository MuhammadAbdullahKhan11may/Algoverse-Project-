import { createRecorder, fmt, plural, rangeText } from './common.js';

/*
 * Top-down Merge Sort, as in the C++ / Python code:
 *
 *   mergeSort(left, right):
 *     if left >= right: return               'baseCheck' / 'base'
 *     mid = left + (right - left) / 2        'mid'
 *     mergeSort(left, mid)                   'recurseLeft'
 *     mergeSort(mid + 1, right)              'recurseRight'
 *     merge(left, mid, right)                'mergeCall'
 *
 *   merge: copy halves into L and R          'copyHalves', 'mergeInit'
 *     while both non-empty:                  'mergeLoop'
 *       if L[i] <= R[j]: arr[k] = L[i]       'mergeCompare', 'takeLeft'   (descending: >=)
 *       else:            arr[k] = R[j]       'takeRight'
 *     copy what is left of L, then of R      'copyLeft', 'copyRight'
 *
 * view.tree is the recursion tree (one node per call, revealed as the calls
 * happen); view.merge describes the merge in progress (L, R, output, i, j, k).
 */
export function generateMergeStates(values, order = 'asc') {
  const r = createRecorder({ algorithm: 'merge', label: 'Merge Sort', values, order });
  const { n, items, counts } = r;
  if (!n) return [];

  const asc = order === 'asc';
  const better = asc ? 'smaller' : 'larger';
  const op = asc ? '<=' : '>=';
  const slice = (lo, hi) => items.slice(lo, hi + 1).map((x) => x.v);

  // ---- recursion tree: one node per mergeSort call ----
  const nodes = [];
  const build = (lo, hi, depth, parent) => {
    const id = nodes.length;
    const node = { id, l: lo, r: hi, depth, parent, mid: null, left: null, right: null, status: 'hidden', values: null, taken: 0 };
    nodes.push(node);
    if (lo < hi) {
      node.mid = lo + Math.floor((hi - lo) / 2);
      node.left = build(lo, node.mid, depth + 1, id);
      node.right = build(node.mid + 1, hi, depth + 1, id);
    }
    return id;
  };
  build(0, n - 1, 0, null);
  const levels = Math.max(...nodes.map((nd) => nd.depth)) + 1;
  nodes[0].status = 'waiting';
  nodes[0].values = slice(0, n - 1);

  let active = null; // range of the current call
  let merge = null; // merge in progress
  let writing = null; // index written by this step
  const written = new Set(); // indexes already written by the current merge
  const final = new Set(); // written by the last (root) merge: final positions
  let vars = [];

  const cells = () => items.map((_, k) => {
    if (final.has(k) && k !== writing) return 'sorted';
    if (!active) return 'default';
    if (k < active.l || k > active.r) return 'inactive';
    if (k === writing) return 'writing';
    if (written.has(k)) return 'written';
    return 'active';
  });
  const view = () => ({
    levels,
    tree: nodes.filter((nd) => nd.status !== 'hidden').map((nd) => ({
      id: nd.id, l: nd.l, r: nd.r, depth: nd.depth, status: nd.status, values: [...nd.values], taken: nd.taken,
    })),
    range: active,
    merge: merge && { ...merge, L: [...merge.L], R: [...merge.R], output: [...merge.output] },
  });
  const push = (f) => r.push({ ...f, cells: cells(), view: view(), vars });

  push({
    phase: 'ready',
    title: 'Ready to Sort',
    explanation:
      `Merge Sort will arrange ${plural(n, 'element')} in ${r.orderWord} order using divide and conquer. ` +
      'It splits the array in half again and again until every piece has one element (one element is always sorted), ' +
      `then merges the pieces back together, always taking the ${better} front element first, so every merged piece is sorted. Press Play or Next Step to begin.`,
    summary: `Sort ${fmt(values)}`,
    line: 'call',
    related: ['array', 'size'],
    operation: 'Not started',
    next: n > 1 ? 'Divide the whole array' : 'Check the base case',
  });

  const mergeNode = (id) => {
    const nd = nodes[id];
    const { l, mid } = nd;
    const hi = nd.r;
    const Ln = nodes[nd.left];
    const Rn = nodes[nd.right];
    const Litems = items.slice(l, mid + 1);
    const Ritems = items.slice(mid + 1, hi + 1);
    const L = Litems.map((x) => x.v);
    const R = Ritems.map((x) => x.v);
    const root = id === 0;
    active = { l, r: hi };
    written.clear();
    nd.status = 'merging';
    nd.values = Array(hi - l + 1).fill(null);
    Ln.status = 'left';
    Rn.status = 'right';
    Ln.taken = 0;
    Rn.taken = 0;
    merge = { l, mid, r: hi, L, R, i: 0, j: 0, k: l, from: null, compared: false, output: nd.values, root };
    vars = [{ label: 'left', value: l }, { label: 'mid', value: mid }, { label: 'right', value: hi }, { label: 'i', value: 0 }, { label: 'j', value: 0 }, { label: 'k', value: l }];
    push({
      phase: 'mergeStart',
      title: `Merge ${fmt(L)} and ${fmt(R)}`,
      explanation:
        `Both halves are now sorted. merge(${l}, ${mid}, ${hi}) copies them into L = ${fmt(L)} and R = ${fmt(R)}, ` +
        `then rebuilds arr[${l}..${hi}] from the left (k = ${l}): each time it compares the front elements of L and R and copies the ${better} one into the output.` +
        (root ? ' This is the final merge, so every value it writes lands in its final position.' : ''),
      summary: `merge(${l}, ${mid}, ${hi})`,
      banner: { kind: 'text', text: `Merge L = ${fmt(L)} with R = ${fmt(R)} into arr[${l}..${hi}].` },
      line: 'copyHalves',
      related: ['mergeCall', 'mergeInit'],
      operation: 'Start merging',
      indexes: `${l}–${hi}`,
      next: `Compare L[0] = ${L[0]} with R[0] = ${R[0]}`,
    });

    let i = 0;
    let j = 0;
    let k = l;
    const place = ({ fromLeft, compared }) => {
      const value = fromLeft ? L[i] : R[j];
      items[k] = fromLeft ? Litems[i] : Ritems[j];
      counts.writes += 1;
      if (compared) counts.comparisons += 1;
      nd.values[k - l] = value;
      writing = k;
      if (root) final.add(k);
      merge = { ...merge, i, j, k, from: fromLeft ? 'L' : 'R', compared, output: nd.values };
      vars = [
        { label: 'i', value: i }, { label: 'j', value: j }, { label: 'k', value: k },
        { label: 'L[i]', value: i < L.length ? L[i] : '—' }, { label: 'R[j]', value: j < R.length ? R[j] : '—' },
      ];
      const last = k === hi;
      if (last) {
        nd.status = 'sorted';
        Ln.status = 'done';
        Rn.status = 'done';
        counts.merges += 1;
      }
      const merged = nd.values;
      const finished = last
        ? ` That completes the merge: ${fmt(merged)} (${rangeText(l, hi)}) is now sorted.${root ? ' It is the whole array.' : ''}`
        : '';
      let explanation;
      let title;
      let line;
      let related;
      let banner;
      if (compared) {
        const a = L[i];
        const b = R[j];
        const first = i === 0 && j === 0;
        const intro = first
          ? `The left subarray begins with ${a} and the right subarray begins with ${b}.`
          : `The left subarray's next element is ${a} and the right subarray's next element is ${b}.`;
        if (a === b) {
          explanation = `${intro} They are equal, and L[i] ${op} R[j] is true, so the left one is taken first: arr[${k}] = ${a}. Taking from the left on ties keeps equal values in their original order, which makes Merge Sort stable.`;
        } else {
          explanation = `${intro} Since ${value} is ${better}, it is added to the output first: arr[${k}] = ${value}.`;
        }
        explanation += finished;
        title = `Take ${value} from ${fromLeft ? 'Left' : 'Right'}`;
        line = fromLeft ? 'takeLeft' : 'takeRight';
        related = ['mergeCompare', 'advanceK'];
        banner = {
          kind: 'compare',
          left: { label: `L[${i}]`, value: a },
          op: a === b ? '=' : a < b ? '<' : '>',
          right: { label: `R[${j}]`, value: b },
          verdict: `Take ${value} from ${fromLeft ? 'L' : 'R'}`,
          tone: 'keep',
        };
      } else {
        const other = fromLeft ? 'R' : 'L';
        explanation =
          `${other} is used up, so the remaining elements of ${fromLeft ? 'L' : 'R'} are already in order and are copied directly, without comparisons: arr[${k}] = ${value}.` +
          finished;
        title = `Copy ${value} from ${fromLeft ? 'Left' : 'Right'}`;
        line = fromLeft ? 'copyLeft' : 'copyRight';
        related = [fromLeft ? 'leftLoop' : 'rightLoop'];
        banner = { kind: 'text', text: `${other} is empty: copy ${value} from ${fromLeft ? 'L' : 'R'} to arr[${k}].` };
      }
      push({
        phase: compared ? 'mergeTake' : 'mergeCopy',
        title,
        explanation,
        summary: `arr[${k}] = ${value}${compared ? ` (${L[i]} vs ${R[j]})` : ' (copy)'}`,
        pointers: [{ id: 'k', label: 'k', index: k }],
        banner,
        comparison: compared
          ? { code: `L[i] ${op} R[j]`, text: `${L[i]} ${op} ${R[j]}`, result: fromLeft }
          : undefined,
        line,
        related,
        operation: compared ? 'Compare fronts and take one' : 'Copy the leftover',
        indexes: `k = ${k}`,
        action: { label: 'Write', value: `arr[${k}] = ${value}` },
        next: last ? 'Return from this call' : 'Fill the next output position',
      });
      written.add(k);
      writing = null;
      if (fromLeft) i += 1;
      else j += 1;
      k += 1;
      Ln.taken = i;
      Rn.taken = j;
    };

    while (i < L.length && j < R.length) {
      const fromLeft = asc ? L[i] <= R[j] : L[i] >= R[j];
      place({ fromLeft, compared: true });
    }
    while (i < L.length) place({ fromLeft: true, compared: false });
    while (j < R.length) place({ fromLeft: false, compared: false });
    merge = null;
    written.clear();
  };

  const sortRange = (id) => {
    const nd = nodes[id];
    const { l } = nd;
    const hi = nd.r;
    active = { l, r: hi };
    vars = [{ label: 'left', value: l }, { label: 'right', value: hi }, { label: 'depth', value: nd.depth }];
    if (l >= hi) {
      nd.status = 'sorted';
      nd.values = slice(l, l);
      push({
        phase: 'base',
        title: `Base Case [${items[l].v}]`,
        explanation:
          `mergeSort(${l}, ${hi}) receives a subarray with a single element, [${items[l].v}]. left >= right, so this is the base case: ` +
          'one element is always sorted, and the call returns immediately.',
        summary: `[${items[l].v}] is sorted (one element)`,
        banner: { kind: 'text', text: `[${items[l].v}] has one element: already sorted.` },
        line: 'base',
        related: ['baseCheck'],
        operation: 'Base case',
        indexes: `${l}`,
        next: n === 1 ? 'Print the array' : 'Return to the caller',
      });
      return;
    }

    const { mid } = nd;
    const Ln = nodes[nd.left];
    const Rn = nodes[nd.right];
    counts.splits += 1;
    nd.status = 'active';
    nd.values = slice(l, hi);
    Ln.status = 'waiting';
    Rn.status = 'waiting';
    Ln.values = slice(Ln.l, Ln.r);
    Rn.values = slice(Rn.l, Rn.r);
    vars = [{ label: 'left', value: l }, { label: 'mid', value: mid }, { label: 'right', value: hi }, { label: 'depth', value: nd.depth }];
    push({
      phase: 'split',
      title: `Divide Indexes ${l}–${hi}`,
      explanation:
        `mergeSort(${l}, ${hi}) works on ${fmt(nd.values)}. It has more than one element, so it is divided at mid = ${l} + (${hi} − ${l}) / 2 = ${mid}: ` +
        `the left half ${fmt(Ln.values)} (${rangeText(l, mid)}) and the right half ${fmt(Rn.values)} (${rangeText(mid + 1, hi)}). ` +
        'Each half is sorted by its own recursive call, the left half first; then the two sorted halves are merged.',
      summary: `Split ${fmt(nd.values)} at mid = ${mid}`,
      banner: { kind: 'text', text: `${fmt(nd.values)} → ${fmt(Ln.values)} | ${fmt(Rn.values)}` },
      line: 'mid',
      related: ['baseCheck', 'recurseLeft', 'recurseRight'],
      operation: 'Divide',
      indexes: `${l}–${mid} | ${mid + 1}–${hi}`,
      next: `Sort the left half ${fmt(Ln.values)}`,
    });
    nd.status = 'split';
    sortRange(nd.left);
    sortRange(nd.right);
    mergeNode(id);
  };

  sortRange(0);
  active = null;
  vars = [];
  r.complete({
    text: n > 1
      ? `Merge Sort divided the array ${plural(counts.splits, 'time')} and performed ${plural(counts.merges, 'merge')}, using ${plural(counts.comparisons, 'comparison')} and ${plural(counts.writes, 'element copy', 'element copies')}.`
      : 'A one-element array is already sorted: the first call is the base case.',
    view: view(),
  });
  return r.finish();
}
