import { SORT_ALGORITHMS } from '../utils/sortingComplexity.js';

const varOf = (state, label) => state.vars.find((v) => v.label === label)?.value ?? '—';

/* Algorithm-specific counters; every value comes from executed operations in the state. */
const SPECIFIC = {
  bubble: (s, st) => [
    { label: 'Passes completed', value: st.passes },
    { label: 'Current pass', value: varOf(s, 'pass') },
    { label: 'Swapped this pass', value: varOf(s, 'swapped') },
  ],
  selection: (s, st) => [
    { label: s.order === 'asc' ? 'Minimum updates' : 'Maximum updates', value: st.minUpdates },
    { label: s.order === 'asc' ? 'Current minimum' : 'Current maximum', value: varOf(s, s.order === 'asc' ? 'current min' : 'current max') },
    { label: 'Filling index', value: varOf(s, 'i') },
  ],
  insertion: (s, st) => [
    { label: 'Keys processed', value: st.keys },
    { label: 'Shifts', value: st.shifts },
    { label: 'Current key', value: varOf(s, 'key') },
  ],
  merge: (s, st) => [
    { label: 'Splits', value: st.splits },
    { label: 'Merges completed', value: st.merges },
    { label: 'Elements merged', value: st.writes },
  ],
  quick: (s, st) => [
    { label: 'Pivot selections', value: st.pivots },
    { label: 'Partitions completed', value: st.partitions },
    { label: 'Current pivot', value: varOf(s, 'pivot') },
  ],
  heap: (s, st) => [
    { label: 'Heapify operations', value: st.heapifies },
    { label: 'Extractions', value: st.extractions },
    { label: 'Heap size', value: s.phase === 'complete' ? 0 : s.view?.size ?? s.n },
  ],
};

function Tile({ label, value, small, cls }) {
  return (
    <div className={`viz-stat${cls ? ` ${cls}` : ''}`}>
      <dt>{label}</dt>
      <dd>{value}{small && <small> {small}</small>}</dd>
    </div>
  );
}

export default function SortingStatistics({ state }) {
  const { stats: st, n, algorithm } = state;
  const meta = SORT_ALGORITHMS[algorithm];
  const noSwaps = algorithm === 'insertion' ? 'uses shifts' : algorithm === 'merge' ? 'uses copies' : null;
  const general = [
    { label: 'Step', value: state.step, small: `of ${st.totalSteps}` },
    { label: 'Comparisons', value: st.comparisons },
    { label: 'Swaps', value: st.swaps, small: noSwaps },
    { label: 'Array length', value: n },
    { label: 'Sorted (final)', value: st.sortedCount, small: `of ${n}` },
  ];

  return (
    <div className="sort-stats" aria-label="Execution statistics">
      <dl className="viz-stats sort-stats__row">
        {general.map((t) => <Tile key={t.label} {...t} />)}
      </dl>
      <dl className="viz-stats sort-stats__row sort-stats__row--specific" aria-label={`${meta.label} statistics`}>
        {SPECIFIC[algorithm](state, st).map((t) => <Tile key={t.label} {...t} cls="is-specific" />)}
      </dl>
      <details className="sort-counting">
        <summary>How are these counted?</summary>
        <p>{meta.counting} Every number is counted from the operations executed up to this step, so it goes back down when you step backwards.</p>
      </details>
    </div>
  );
}
