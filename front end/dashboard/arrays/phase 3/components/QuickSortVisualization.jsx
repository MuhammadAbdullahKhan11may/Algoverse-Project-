import SortArray from './SortArray.jsx';

/* Quick Sort: active partition, pivot, i / j pointers, partition regions and the recursion stack. */
export default function QuickSortVisualization({ state, scope }) {
  const { range, pivot, pending = [] } = state.view ?? {};
  return (
    <div className="sort-view">
      <SortArray state={state} scope={scope} />
      <dl className="sort-quick">
        <div>
          <dt>Current call</dt>
          <dd>{range ? `quickSort(${range.low}, ${range.high})` : '—'}</dd>
        </div>
        <div>
          <dt>Pivot</dt>
          <dd className="is-pivot">{pivot ?? '—'}</dd>
        </div>
        <div className="is-wide">
          <dt>Waiting to be sorted (recursion stack)</dt>
          <dd>
            {pending.length
              ? [...pending].reverse().map((p) => (
                <span key={`${p.low}-${p.high}`} className="sort-chip">quickSort({p.low}, {p.high})</span>
              ))
              : 'nothing'}
          </dd>
        </div>
      </dl>
    </div>
  );
}
