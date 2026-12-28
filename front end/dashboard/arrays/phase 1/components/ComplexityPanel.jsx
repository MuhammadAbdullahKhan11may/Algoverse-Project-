import { Gauge } from 'lucide-react';
import { VizMoreCards } from './VizMore.jsx';

const NOTATIONS = [
  {
    symbol: 'O',
    name: 'Big O – upper bound',
    text: 'The most work an algorithm can ever need. "Traversal is O(n)" means it never takes more than a constant times n steps.',
  },
  {
    symbol: 'Ω',
    name: 'Big Omega – lower bound',
    text: 'The least work it can ever need. Traversal is Ω(n): even in the luckiest case it must still touch all n elements.',
  },
  {
    symbol: 'Θ',
    name: 'Big Theta – tight bound',
    text: 'Used when the upper and lower bounds match. Traversal is Θ(n): its work grows exactly in step with n.',
  },
];

/*
 * Defaults describe traversal. Other operations pass their own label, rows
 * ({ name, value, note? }), explanation (children) and notation texts.
 */
export default function ComplexityPanel({ direction, n, label: customLabel, rows: customRows, notations = NOTATIONS, children }) {
  const label = customLabel ?? (direction === 'forward' ? 'Forward Traversal' : 'Backward Traversal');
  const rows = customRows ?? [
    { name: 'Best Case', value: 'O(n)' },
    { name: 'Average Case', value: 'O(n)' },
    { name: 'Worst Case', value: 'O(n)' },
    { name: 'Space Complexity', value: 'O(1)' },
  ];

  return (
    <VizMoreCards>
      <section className="dash-card complexity" aria-labelledby="complexity-title">
        <div className="complexity__head">
          <Gauge aria-hidden="true" />
          <h2 id="complexity-title" className="dash-card__title">Complexity Analysis · {label}</h2>
        </div>

        <dl className="complexity__grid">
          {rows.map((r) => (
            <div key={r.name} className={`complexity__item${r.name.startsWith('Space') ? ' is-space' : ''}`}>
              <dt>{r.name}</dt>
              <dd>{r.value}</dd>
              {r.note && <p className="complexity__note">{r.note}</p>}
            </div>
          ))}
        </dl>

        {children ?? (
        <div className="complexity__why">
          <h3>Why does traversal take O(n) time?</h3>
          <p>
            Traversal's job is to visit <em>every</em> element, so there is no shortcut: an array of n elements always
            needs n loop iterations, whether it is traversed forward or backward.
            {n > 0 && <> Your array has n = {n}, so the loop body runs exactly {n} {n === 1 ? 'time' : 'times'} and the condition is checked {n + 1} times.</>}
            {' '}That is why the best, average and worst cases are all the same.
          </p>
          <p>
            The space is O(1) because the algorithm only needs one extra variable, the index <code>i</code>, no matter how
            large the array is.
          </p>
        </div>
        )}

        <div className="complexity__notations">
          {notations.map((item) => (
            <div key={item.symbol} className="notation">
              <span className="notation__symbol" aria-hidden="true">{item.symbol}</span>
              <div>
                <h4>{item.name}</h4>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </VizMoreCards>
  );
}
