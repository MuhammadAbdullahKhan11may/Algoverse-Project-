import SortArray from './SortArray.jsx';

/* Bubble Sort: neighbours j and j+1, with the sorted part growing from the right. */
export default function BubbleSortVisualization({ state, scope }) {
  const pass = state.vars.find((v) => v.label === 'pass')?.value;
  const fixed = state.cells.filter((c) => c === 'sorted').length;
  const big = state.order === 'asc' ? 'largest' : 'smallest';
  return (
    <div className="sort-view">
      <SortArray state={state} scope={scope} />
      <p className="sort-note">
        {pass !== '—' && pass != null && <>Pass <strong>{pass}</strong> of at most {Math.max(state.n - 1, 0)}. </>}
        {fixed > 0 && state.phase !== 'complete'
          ? <><strong>{fixed}</strong> of {state.n} values have bubbled into their final place at the right end.</>
          : <>Each pass carries the {big} remaining value to the right end of the unsorted part.</>}
      </p>
    </div>
  );
}
