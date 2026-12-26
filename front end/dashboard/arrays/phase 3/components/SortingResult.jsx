import { CircleCheck, RotateCcw } from 'lucide-react';
import { SORT_ALGORITHMS } from '../utils/sortingComplexity.js';
import { ORDERS, fmt } from '../algorithms/common.js';

/* Completion panel, shown on the final execution state. */
export default function SortingResult({ state, onReplay }) {
  const { result, stats: st, algorithm, order } = state;
  const moves = algorithm === 'insertion'
    ? { label: 'Total shifts', value: st.shifts }
    : algorithm === 'merge'
      ? { label: 'Elements copied', value: st.writes }
      : { label: 'Total swaps', value: st.swaps };

  return (
    <div className="sort-result" role="status">
      <CircleCheck aria-hidden="true" />
      <div className="sort-result__body">
        <p className="sort-result__title">Sorting Completed Successfully</p>
        <dl className="sort-result__arrays">
          <div><dt>Original array</dt><dd>{fmt(result.original)}</dd></div>
          <div><dt>Sorted array</dt><dd>{fmt(result.sorted)}</dd></div>
        </dl>
        <dl className="sort-result__facts">
          <div><dt>Algorithm</dt><dd>{SORT_ALGORITHMS[algorithm].label}</dd></div>
          <div><dt>Order</dt><dd>{ORDERS[order].label}</dd></div>
          <div><dt>Total comparisons</dt><dd>{st.comparisons}</dd></div>
          <div><dt>{moves.label}</dt><dd>{moves.value}</dd></div>
          <div><dt>Execution steps</dt><dd>{st.totalSteps}</dd></div>
        </dl>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small sort-result__replay" onClick={onReplay}>
          <RotateCcw aria-hidden="true" /> Replay from the start
        </button>
      </div>
    </div>
  );
}
