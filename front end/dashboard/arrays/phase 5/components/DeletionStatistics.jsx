const SHORT = { beginning: 'Beginning', end: 'End', index: 'At index', value: 'By value' };

function Tile({ label, value, small, cls }) {
  return (
    <div className={`viz-stat${cls ? ` ${cls}` : ''}`}>
      <dt>{label}</dt>
      <dd>{value}{small && <small> {small}</small>}</dd>
    </div>
  );
}

/*
 * Operation statistics; every number comes from the operations executed up to this step.
 * A statistic that does not apply (comparisons outside Delete by Value, the index while the
 * search is still running) shows a dash with a short reason instead of an invented value.
 */
export default function DeletionStatistics({ state }) {
  const st = state.stats;
  const byValue = state.operation === 'value';
  const searching = st.deletedIndex == null;
  const deletedValue = byValue ? state.target : st.deletedValue;
  const tiles = [
    { label: 'Operation', value: SHORT[state.operation], cls: 'is-text' },
    { label: 'Deleted value', value: deletedValue, small: st.removed ? 'deleted' : searching ? 'searching' : 'to delete' },
    { label: 'Deleted index', value: searching ? '—' : st.deletedIndex, small: searching ? 'not found yet' : null },
    byValue
      ? { label: 'Comparisons', value: st.comparisons, small: `of ${st.comparisonsNeeded}`, cls: 'is-specific' }
      : { label: 'Comparisons', value: '—', small: 'no search' },
    { label: 'Elements shifted', value: st.shifts, small: searching ? null : `of ${st.shiftsNeeded}`, cls: 'is-specific' },
    { label: 'Original size', value: st.originalSize },
    { label: 'Updated size', value: st.size, small: st.size < st.originalSize ? '(−1)' : null, cls: 'is-specific' },
    { label: 'Total steps', value: st.totalSteps, small: `now ${state.step}` },
  ];

  return (
    <div className="ins-stats del-stats" aria-label="Execution statistics">
      <dl className="viz-stats ins-stats__grid">
        {tiles.map((t) => <Tile key={t.label} {...t} />)}
      </dl>
      <details className="sort-counting">
        <summary>How are these counted?</summary>
        <p>
          Comparisons counts the arr[i] == target checks executed so far (Delete by Value only; the other deletions know the index and do not search).
          Elements shifted counts the arr[i] = arr[i + 1] operations executed so far; &quot;of&quot; shows how many this deletion needs in total.
          Updated size is n in the C++ code and len(arr) in Python: it drops by one after the shifting. Every number is counted from the executed operations,
          so it goes back down when you step backwards.
        </p>
      </details>
    </div>
  );
}
