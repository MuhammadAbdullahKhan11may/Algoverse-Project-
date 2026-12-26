import SortArray from './SortArray.jsx';

/* Selection Sort: the scan pointer j, the position i being filled and the current minimum. */
export default function SelectionSortVisualization({ state, scope }) {
  const asc = state.order === 'asc';
  const get = (label) => state.vars.find((v) => v.label === label)?.value;
  const i = get('i');
  const m = get(asc ? 'min index' : 'max index');
  const sortedCount = state.cells.filter((c) => c === 'sorted').length;
  return (
    <div className="sort-view">
      <SortArray state={state} scope={scope} />
      <p className="sort-note">
        {i !== '—' && i != null ? (
          <>
            Filling index <strong>{i}</strong>.{' '}
            {m !== '—' && m != null && <>Current {asc ? 'minimum' : 'maximum'}: <strong>{state.array[m]}</strong> at index {m}. </>}
            Sorted part: {sortedCount ? `indexes 0–${sortedCount - 1}` : 'empty'}.
          </>
        ) : (
          <>Each round scans the unsorted part for its {asc ? 'smallest' : 'largest'} value and swaps it to the front of that part.</>
        )}
      </p>
    </div>
  );
}
