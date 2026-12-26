import ComplexityPanel from '../../phase 1/components/ComplexityPanel.jsx';
import { CAPACITY_NOTE, DELETE_NOTATIONS, DELETE_OPERATIONS, DELETE_ORDER } from '../utils/deletionInfo.js';

const validIndex = (index, n) => Number.isInteger(index) && index >= 0 && index < n;
const word = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/* Why the numbers are what they are, with the user's n (and index / match position) plugged in. */
function Why({ operation, n, index, found, target }) {
  const yours = n > 0;
  if (operation === 'beginning') {
    return (
      <>
        <h3>Why is deleting at the beginning O(n)?</h3>
        <p>
          Removing index 0 leaves a gap at the front, so every later element must move one position to the left to close it: n − 1 shifts, whatever the values are.
          {yours && <> Your array has n = {n}, so this deletion shifts {word(n - 1, 'element')}; an array twice as long would need about twice as many.</>}
          {' '}Because the number of shifts is always n − 1, the best, average and worst cases are all O(n), in fact Θ(n).
        </p>
      </>
    );
  }
  if (operation === 'end') {
    return (
      <>
        <h3>Why is deleting at the end O(1)?</h3>
        <p>
          The last element has nothing after it, so no element has to move: the code reads arr[n − 1] and shrinks the size by one, whatever n is.
          {yours && <> Your array has n = {n}: 0 shifts, and it would still be 0 with 1,000 elements.</>}
          {' '}So every case is O(1), in fact Θ(1).
        </p>
      </>
    );
  }
  if (operation === 'index') {
    const k = validIndex(index, n) ? index : null;
    return (
      <>
        <h3>Why does deleting at an index range from O(1) to O(n)?</h3>
        <p>
          Deleting at index k moves the n − 1 − k elements after it, one position left each.
          {yours && k != null && <> For your n = {n} and index {k}, that is {word(n - 1 - k, 'shift')}.</>}
          {' '}With k = n − 1 (the last element) nothing moves: the best case, O(1). With k = 0 all n − 1 later elements move: the worst case, O(n).
          Averaged over every possible index, about n / 2 elements move, which still grows in proportion to n: O(n).
        </p>
      </>
    );
  }
  const p = found >= 0 ? found : null;
  return (
    <>
      <h3>Why is deleting by value O(n), even in the best case?</h3>
      <p>
        Delete by Value does two jobs. The search compares elements from the left until the first match at some index p: p + 1 comparisons.
        Then the n − 1 − p elements after the match shift one place left. Together that is always (p + 1) + (n − 1 − p) = n operations.
        {yours && p != null && <> In your array (n = {n}) the first {target} is at index {p}: {word(p + 1, 'comparison')} + {word(n - 1 - p, 'shift')} = {n}.</>}
      </p>
      <p>
        The search on its own is O(1) at best (when the first element matches), but then every later element still has to shift, so the deletion as a whole is O(n)
        in the best, average and worst case. If the value is missing, n comparisons find nothing and nothing moves: also O(n).
      </p>
    </>
  );
}

function Comparison({ n, index, found }) {
  const k = validIndex(index, n) ? index : null;
  const p = found >= 0 ? found : null;
  const work = {
    beginning: [0, n - 1],
    end: [0, 0],
    index: k == null ? ['0', 'n − 1 − index'] : [0, n - 1 - k],
    value: p == null ? ['p + 1', 'n − 1 − p'] : [p + 1, n - 1 - p],
  };
  return (
    <div className="ins-compare">
      <h3>The four deletions side by side{n > 0 && <span> (your n = {n})</span>}</h3>
      <div className="ins-compare__scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Operation</th><th scope="col">Comparisons</th><th scope="col">Shifts</th>
              <th scope="col">Best</th><th scope="col">Average</th><th scope="col">Worst</th><th scope="col">Space</th>
            </tr>
          </thead>
          <tbody>
            {DELETE_ORDER.map((id) => {
              const op = DELETE_OPERATIONS[id];
              return (
                <tr key={id}>
                  <th scope="row">
                    {op.label}
                    {id === 'index' && k != null && <small> (index {k})</small>}
                    {id === 'value' && p != null && <small> (match at {p})</small>}
                  </th>
                  <td>{n > 0 ? work[id][0] : '—'}</td>
                  <td>{n > 0 ? work[id][1] : '—'}</td>
                  {op.complexity.map((c) => <td key={c.name}>{c.value}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>
        The number of shifts depends only on where the deleted element was: everything after it moves one place left. Delete by Value also pays for the search that finds it.
      </p>
    </div>
  );
}

export default function DeletionComplexity({ operation, n, index, found, target }) {
  const op = DELETE_OPERATIONS[operation];
  return (
    <ComplexityPanel label={op.label} rows={op.complexity} notations={DELETE_NOTATIONS} n={n}>
      <div className="complexity__why ins-why del-why">
        <Why operation={operation} n={n} index={index} found={found} target={target} />
        <p>
          The extra (auxiliary) space is O(1) for all four: the code only needs a few variables (deleted or pos, and the loop variable i), never a second array.
        </p>
        <p className="ins-capacity-note">{CAPACITY_NOTE}</p>
        <Comparison n={n} index={index} found={found} />
      </div>
    </ComplexityPanel>
  );
}
