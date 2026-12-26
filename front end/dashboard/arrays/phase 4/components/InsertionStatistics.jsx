const SHORT = { beginning: 'Beginning', end: 'End', index: 'At index' };

function Tile({ label, value, small, cls }) {
  return (
    <div className={`viz-stat${cls ? ` ${cls}` : ''}`}>
      <dt>{label}</dt>
      <dd>{value}{small && <small> {small}</small>}</dd>
    </div>
  );
}

/* Operation statistics; every number comes from the operations executed up to this step. */
export default function InsertionStatistics({ state }) {
  const st = state.stats;
  const tiles = [
    { label: 'Step', value: state.step, small: `of ${st.totalSteps}` },
    { label: 'Operation', value: SHORT[state.operation], cls: 'is-text' },
    { label: 'Inserted value', value: state.value, small: st.inserted ? 'inserted' : 'waiting' },
    { label: 'Target index', value: state.target },
    { label: 'Elements shifted', value: st.shifts, small: `of ${st.shiftsNeeded}`, cls: 'is-specific' },
    { label: 'Original size', value: st.originalSize },
    { label: 'Current size', value: st.size, small: st.size > st.originalSize ? '(+1)' : null, cls: 'is-specific' },
    { label: 'Total steps', value: st.totalSteps },
  ];

  return (
    <div className="ins-stats" aria-label="Execution statistics">
      <dl className="viz-stats ins-stats__grid">
        {tiles.map((t) => <Tile key={t.label} {...t} />)}
      </dl>
      <details className="sort-counting">
        <summary>How are these counted?</summary>
        <p>
          Elements shifted counts the arr[i] = arr[i - 1] operations executed up to this step; &quot;of&quot; shows how many this insertion needs in total.
          Current size is n in the C++ code and len(arr) in Python: it grows by one before the shifting starts (for Insert at End, when the value is written).
          Every number is counted from the executed operations, so it goes back down when you step backwards.
        </p>
      </details>
    </div>
  );
}
