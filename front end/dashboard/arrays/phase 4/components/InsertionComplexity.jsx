import ComplexityPanel from '../../phase 1/components/ComplexityPanel.jsx';
import { CAPACITY_NOTE, INSERT_NOTATIONS, INSERT_OPERATIONS, INSERT_ORDER } from '../utils/insertionInfo.js';

const validIndex = (index, n) => Number.isInteger(index) && index >= 0 && index <= n;

/* Why the numbers are what they are, with the user's n (and index) plugged in. */
function Why({ operation, n, index }) {
  const yours = n > 0;
  if (operation === 'beginning') {
    return (
      <>
        <h3>Why is inserting at the beginning O(n)?</h3>
        <p>
          Index 0 is already in use, so before the new value can go there every existing element must move one position to the right,
          the last one first. That is exactly n shifts, whatever the values are.
          {yours && <> Your array has n = {n}, so this insertion shifts {n} {n === 1 ? 'element' : 'elements'}; an array twice as long would need twice as many.</>}
          {' '}Because the number of shifts is always n, the best, average and worst cases are all O(n), in fact Θ(n).
        </p>
      </>
    );
  }
  if (operation === 'end') {
    return (
      <>
        <h3>Why is inserting at the end O(1)?</h3>
        <p>
          The new value goes into index n, the first free position after the last element. No other element is read or moved: there is one write
          and one size update, whatever n is.
          {yours && <> Your array has n = {n}: 0 shifts, and it would still be 0 with 1,000 elements.</>}
          {' '}So every case is O(1), in fact Θ(1).
        </p>
      </>
    );
  }
  const k = validIndex(index, n) ? index : null;
  return (
    <>
      <h3>Why does inserting at an index range from O(1) to O(n)?</h3>
      <p>
        Inserting at index k moves the n − k elements at indexes k to n − 1, one position each.
        {yours && k != null && <> For your n = {n} and index {k}, that is {n - k} {n - k === 1 ? 'shift' : 'shifts'}.</>}
        {' '}With k = n (the end) nothing moves: the best case, O(1). With k = 0 all n elements move: the worst case, O(n).
        Averaged over every possible index, about n / 2 elements move, which still grows in proportion to n: O(n).
      </p>
    </>
  );
}

function Comparison({ n, index }) {
  const k = validIndex(index, n) ? index : null;
  const shifts = { beginning: n, end: 0, index: k == null ? 'n − index' : n - k };
  return (
    <div className="ins-compare">
      <h3>The three insertions side by side{n > 0 && <span> (your n = {n})</span>}</h3>
      <div className="ins-compare__scroll">
        <table>
          <thead>
            <tr><th scope="col">Operation</th><th scope="col">Shifts</th><th scope="col">Best</th><th scope="col">Average</th><th scope="col">Worst</th><th scope="col">Space</th></tr>
          </thead>
          <tbody>
            {INSERT_ORDER.map((id) => {
              const op = INSERT_OPERATIONS[id];
              return (
                <tr key={id}>
                  <th scope="row">{op.label}{id === 'index' && k != null && <small> (index {k})</small>}</th>
                  <td>{n > 0 ? shifts[id] : '—'}</td>
                  {op.complexity.map((c) => <td key={c.name}>{c.value}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>The number of shifts depends only on where the value goes: everything from the insertion position onward has to move one place right.</p>
    </div>
  );
}

export default function InsertionComplexity({ operation, n, index }) {
  const op = INSERT_OPERATIONS[operation];
  return (
    <ComplexityPanel label={op.label} rows={op.complexity} notations={INSERT_NOTATIONS} n={n}>
      <div className="complexity__why ins-why">
        <Why operation={operation} n={n} index={index} />
        <p>
          The extra (auxiliary) space is O(1) for all three: the code only needs the loop variable i, and the new element uses a position the
          array already had room for.
        </p>
        <p className="ins-capacity-note">{CAPACITY_NOTE}</p>
        <Comparison n={n} index={index} />
      </div>
    </ComplexityPanel>
  );
}
