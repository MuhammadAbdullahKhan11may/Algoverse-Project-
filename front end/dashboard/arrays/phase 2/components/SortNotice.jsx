import { ArrowDownUp, Info, PencilLine, TriangleExclamationPoint, Undo2 } from 'lucide-react';

/*
 * Binary search precondition. Shown when the generated array is not sorted:
 * either the user asks for a sorted working copy, or goes back to edit.
 */
export function SortRequired({ values, breakAt, onSortCopy, onEditManually }) {
  return (
    <section className="dash-card srch-notice srch-notice--warn" role="alert" aria-labelledby="srch-sort-title">
      <div className="srch-notice__head">
        <TriangleExclamationPoint aria-hidden="true" />
        <h2 id="srch-sort-title">Binary Search requires a sorted array. Your current array is not sorted.</h2>
      </div>
      <p>
        Your array is <code>[{values.join(', ')}]</code>.
        {breakAt > 0 && <> The order breaks at index {breakAt}: {values[breakAt - 1]} comes before {values[breakAt]}, which is smaller.</>}
        {' '}Binary search discards half of the range by assuming every element to the left of the middle is smaller, so on unsorted data it can miss the target.
      </p>
      <div className="srch-notice__actions">
        <button type="button" className="dash-btn dash-btn--primary" onClick={onSortCopy}>
          <ArrowDownUp aria-hidden="true" /> Let AlgoVerse sort a copy
        </button>
        <button type="button" className="dash-btn dash-btn--ghost" onClick={onEditManually}>
          <PencilLine aria-hidden="true" /> I will enter a sorted array
        </button>
      </div>
    </section>
  );
}

export function SortedCopyInfo({ original, working, onUndo }) {
  return (
    <section className="dash-card srch-notice srch-notice--info" role="status" aria-labelledby="srch-sorted-title">
      <div className="srch-notice__head">
        <Info aria-hidden="true" />
        <h2 id="srch-sorted-title">Searching a sorted copy of your array</h2>
      </div>
      <dl className="srch-notice__arrays">
        <div><dt>Your input (unchanged)</dt><dd><code>[{original.join(', ')}]</code></dd></div>
        <div><dt>Sorted working array</dt><dd><code>[{working.join(', ')}]</code></dd></div>
      </dl>
      <p>
        Indexes in the visualization, the code and the result refer to the <strong>sorted working array</strong>.
        Sorting is a preprocessing step (about O(n log n)) and is not part of binary search&apos;s O(log n) search
        complexity. Sorting itself is animated in Phase 3.
      </p>
      <div className="srch-notice__actions">
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={onUndo}>
          <Undo2 aria-hidden="true" /> Stop using the sorted copy
        </button>
      </div>
    </section>
  );
}
