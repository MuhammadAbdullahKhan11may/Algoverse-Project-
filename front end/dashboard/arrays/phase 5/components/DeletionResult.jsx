import { CircleCheck, RotateCcw } from 'lucide-react';
import { OPERATION_LABELS, fmt } from '../algorithms/deletion.js';

/* Completion panel, shown on the final execution state (reuses Phase 3's result styles). */
export default function DeletionResult({ state, onReplay }) {
  const { result, stats: st } = state;
  const byValue = state.operation === 'value';
  return (
    <div className="sort-result ins-result del-result" role="status">
      <CircleCheck aria-hidden="true" />
      <div className="sort-result__body">
        <p className="sort-result__title">Deletion Completed Successfully</p>
        <dl className="sort-result__arrays">
          <div><dt>Original array</dt><dd>{fmt(result.original)}</dd></div>
          <div><dt>Updated array</dt><dd>{fmt(result.updated)}</dd></div>
        </dl>
        <dl className="sort-result__facts">
          <div><dt>Operation</dt><dd>{OPERATION_LABELS[state.operation]}</dd></div>
          <div><dt>Deleted value</dt><dd>{result.deletedValue}</dd></div>
          <div><dt>Deleted index</dt><dd>{result.index}</dd></div>
          {byValue && <div><dt>Comparisons</dt><dd>{result.comparisons}</dd></div>}
          <div><dt>Elements shifted</dt><dd>{result.shifts}</dd></div>
          <div><dt>Size</dt><dd>{result.original.length} → {result.updated.length}</dd></div>
          <div><dt>Execution steps</dt><dd>{st.totalSteps}</dd></div>
        </dl>
        {byValue && result.duplicates.length > 0 && (
          <p className="del-result__dups">
            Only the first {result.deletedValue} (index {result.index}) was deleted. The other occurrence{result.duplicates.length > 1 ? 's' : ''} at
            original index{result.duplicates.length > 1 ? 'es' : ''} {result.duplicates.join(', ')} stayed and moved to
            index{result.duplicates.length > 1 ? 'es' : ''} {result.duplicates.map((k) => k - 1).join(', ')}.
          </p>
        )}
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small sort-result__replay" onClick={onReplay}>
          <RotateCcw aria-hidden="true" /> Replay from the start
        </button>
      </div>
    </div>
  );
}
