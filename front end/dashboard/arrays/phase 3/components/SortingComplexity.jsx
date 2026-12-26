import ComplexityPanel from '../../phase 1/components/ComplexityPanel.jsx';
import { SORT_ALGORITHMS, SORT_NOTATIONS } from '../utils/sortingComplexity.js';

const log2 = (n) => Math.log2(n);
const round = (x) => Math.round(x);

/* Why the numbers are what they are, with the user's n plugged in. */
function Why({ algorithm, n }) {
  const nn = n * n;
  const pairs = (n * (n - 1)) / 2;
  const nlogn = n > 1 ? round(n * log2(n)) : 0;
  const levels = n > 1 ? Math.ceil(log2(n)) : 0;
  const yours = n > 0;

  switch (algorithm) {
    case 'bubble':
      return (
        <>
          <h3>Why is Bubble Sort O(n²), but O(n) at best?</h3>
          <p>
            Pass 1 compares n − 1 pairs, pass 2 compares n − 2, and so on: in total up to n(n − 1) / 2 comparisons, which grows like n².
            {yours && <> For your n = {n}, that is at most {pairs} comparisons (n² = {nn}).</>}
          </p>
          <p>
            The <code>swapped</code> flag makes the best case linear: on an already sorted array the first pass makes no swaps and the loop stops after
            n − 1 comparisons. Space is O(1): the array is sorted in place.
          </p>
        </>
      );
    case 'selection':
      return (
        <>
          <h3>Why is Selection Sort O(n²) in every case?</h3>
          <p>
            To fill each position it must scan the whole unsorted part, even if the array is already sorted. That is (n − 1) + (n − 2) + … + 1 = n(n − 1) / 2 comparisons for every input.
            {yours && <> For your n = {n}: exactly {pairs} comparisons.</>}
          </p>
          <p>Its strength is the number of swaps: at most n − 1, one per position. Space is O(1).</p>
        </>
      );
    case 'insertion':
      return (
        <>
          <h3>Why does Insertion Sort range from O(n) to O(n²)?</h3>
          <p>
            Each key is compared with the elements to its left until it finds its place. In a sorted array that takes one comparison per key (n − 1 in total, so O(n));
            in a reversed array every key passes the whole sorted portion: up to n(n − 1) / 2 comparisons and shifts, so O(n²).
            {yours && <> For your n = {n}: between {Math.max(n - 1, 0)} and {pairs} comparisons.</>}
          </p>
          <p>It is fast on nearly sorted data and sorts in place with O(1) extra space.</p>
        </>
      );
    case 'merge':
      return (
        <>
          <h3>Why is Merge Sort O(n log n) in every case?</h3>
          <p>
            Halving the array again and again creates about log₂ n levels of subarrays, and merging one whole level touches all n elements once.
            n elements × log₂ n levels gives O(n log n), whatever the input order.
            {yours && n > 1 && <> For your n = {n}: {levels} levels, about {nlogn} element operations (compare n² = {nn}).</>}
          </p>
          <p>The temporary arrays L and R hold copies of the data being merged, so this standard array-based version needs O(n) extra space.</p>
        </>
      );
    case 'quick':
      return (
        <>
          <h3>Why is Quick Sort usually O(n log n), but O(n²) in the worst case?</h3>
          <p>
            Partitioning a range of size m costs m − 1 comparisons. If each pivot splits its range roughly in half, there are about log₂ n levels: O(n log n).
            With the last element as pivot, an already sorted (or reversed) array gives the worst split every time: one side is empty, so the work is
            (n − 1) + (n − 2) + … = O(n²).
            {yours && n > 1 && <> For your n = {n}: about {nlogn} comparisons when balanced, up to {pairs} in the worst case.</>}
          </p>
          <p>It sorts in place, but each recursive call uses stack space: O(log n) on average and O(n) in the worst case.</p>
        </>
      );
    default:
      return (
        <>
          <h3>Why is Heap Sort O(n log n) in every case?</h3>
          <p>
            A heap with n nodes is a complete binary tree of height about log₂ n. Building the heap costs O(n), and each of the n − 1 extractions
            sifts one value down at most log₂ n levels, so the total is O(n log n) for every input.
            {yours && n > 1 && <> For your n = {n}: the tree has {Math.floor(log2(n)) + 1} levels.</>}
          </p>
          <p>
            It sorts in place with O(1) auxiliary space: the heapify shown here is iterative (a while loop), so it needs no recursion stack,
            only a few index variables.
          </p>
        </>
      );
  }
}

/* Phase 1's ComplexityPanel, filled with sorting-specific content. */
export default function SortingComplexity({ algorithm, n }) {
  const meta = SORT_ALGORITHMS[algorithm];
  return (
    <ComplexityPanel label={meta.label} rows={meta.complexity} notations={SORT_NOTATIONS}>
      <div className="complexity__why">
        <Why algorithm={algorithm} n={n} />
        <p className="complexity__cases-note">
          <strong>Cases versus notations:</strong> best, average and worst case describe <em>which input</em> is being analysed
          (sorted, random, reversed …). O, Ω and Θ describe <em>how tightly</em> the work is bounded for that case. They are separate ideas:
          Quick Sort's worst case is Θ(n²), while its average case is Θ(n log n).
        </p>
      </div>
    </ComplexityPanel>
  );
}
