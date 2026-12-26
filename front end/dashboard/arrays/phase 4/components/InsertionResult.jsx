import { CircleCheck, RotateCcw } from 'lucide-react';
import { OPERATION_LABELS, fmt } from '../algorithms/insertion.js';

/* Completion panel, shown on the final execution state (reuses Phase 3's result styles). */
export default function InsertionResult({ state, onReplay }) {
  const { result, stats: st } = state;
  return (
    <div className="sort-result ins-result" role="status">
      <CircleCheck aria-hidden="true" />
      <div className="sort-result__body">
        <p className="sort-result__title">Insertion Completed Successfully</p>
        <dl className="sort-result__arrays">
          <div><dt>Original array</dt><dd>{fmt(result.original)}</dd></div>
          <div><dt>Updated array</dt><dd>{fmt(result.updated)}</dd></div>
        </dl>
        <dl className="sort-result__facts">
          <div><dt>Operation</dt><dd>{OPERATION_LABELS[state.operation]}</dd></div>
          <div><dt>Inserted value</dt><dd>{result.value}</dd></div>
          <div><dt>Index</dt><dd>{result.index}</dd></div>
          <div><dt>Elements shifted</dt><dd>{result.shifts}</dd></div>
          <div><dt>Size</dt><dd>{result.original.length} → {result.updated.length}</dd></div>
          <div><dt>Execution steps</dt><dd>{st.totalSteps}</dd></div>
        </dl>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small sort-result__replay" onClick={onReplay}>
          <RotateCcw aria-hidden="true" /> Replay from the start
        </button>
      </div>
    </div>
  );
}
