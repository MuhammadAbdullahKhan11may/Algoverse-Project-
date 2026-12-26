import ComplexityPanel from '../../phase 1/components/ComplexityPanel.jsx';
import { SEARCH_ALGORITHMS, SEARCH_NOTATIONS, maxBinaryComparisons } from '../algorithms/searchInfo.js';

/* Phase 1's ComplexityPanel, filled with search-specific content. */
export default function SearchComplexity({ algorithm, n, sortedCopy }) {
  const meta = SEARCH_ALGORITHMS[algorithm];
  const binary = algorithm === 'binary';
  const maxCmp = maxBinaryComparisons(n);

  return (
    <ComplexityPanel label={meta.label} rows={meta.complexity} notations={SEARCH_NOTATIONS}>
      <div className="complexity__why">
        {binary ? (
          <>
            <h3>Why is binary search O(log n)?</h3>
            <p>
              Every comparison throws away about half of the remaining range: n → n/2 → n/4 → … → 1.
              The number of halvings needed to reach a single element is about log₂ n, so at most
              ⌊log₂ n⌋ + 1 comparisons are ever needed.
              {n > 0 && <> For your array, n = {n}, so binary search needs at most {maxCmp} {maxCmp === 1 ? 'comparison' : 'comparisons'}, while linear search could need {n}.</>}
            </p>
            <p>
              The O(1) space assumes the iterative version shown in the code: it only keeps <code>low</code>,{' '}
              <code>high</code> and <code>mid</code>. A recursive version would use O(log n) space for its call stack.
              {sortedCopy && <> Sorting your input first costs about O(n log n); that preprocessing step is not part of the search complexity.</>}
            </p>
          </>
        ) : (
          <>
            <h3>Why is linear search O(n)?</h3>
            <p>
              Linear search has no way to skip elements: it compares one element per step. If the target is first, one
              comparison is enough; if it is last or missing, every element must be compared.
              {n > 0 && <> For your array, n = {n}: the best case is 1 comparison and the worst case is {n}.</>}
            </p>
            <p>
              The O(1) space assumes the iterative loop shown in the code: it only keeps the index <code>i</code>,
              however large the array is.
            </p>
          </>
        )}
        <p className="complexity__cases-note">
          <strong>Cases versus notations:</strong> best, average and worst case describe <em>which input</em> is being
          analysed. O, Ω and Θ describe <em>how tightly</em> the work is bounded for that case. They are separate
          ideas: the worst case of linear search is O(n), Ω(n), and therefore Θ(n).
        </p>
      </div>
    </ComplexityPanel>
  );
}
