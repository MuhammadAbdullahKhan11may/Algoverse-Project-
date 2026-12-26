import { CircleCheck, TriangleAlert } from 'lucide-react';

/* The final result, shown at the last step. Shortest-path results also let the user look at single paths. */
export default function ResultCard({ graph, result, chosen, path, onChoose }) {
  const Icon = result.failed ? TriangleAlert : CircleCheck;
  const allPairs = Boolean(result.pathBetween);
  const select = (key, label, none) => (
    <div className="gr-field">
      <label className="gr-label" htmlFor={`al-path-${key}`}>{label}</label>
      <select id={`al-path-${key}`} className="dash-input dash-input--mono" value={chosen[key] ?? ''} onChange={(e) => onChoose({ ...chosen, [key]: e.target.value || null })}>
        <option value="">{none}</option>
        {graph.vertices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
    </div>
  );
  const complete = chosen.to && (!allPairs || chosen.from);
  return (
    <section className={`dash-card al-result${result.failed ? ' is-failed' : ''}`} aria-labelledby="al-result-title" role="status">
      <Icon aria-hidden="true" />
      <div>
        <p className="dash-eyebrow">Final result</p>
        <h2 className="dash-card__title" id="al-result-title">{result.headline}</h2>
        <p className="al-result__text">{result.text}</p>
        {(result.pathTo || allPairs) && (
          <div className="al-inspect">
            {allPairs && select('from', 'Path from', 'choose')}
            {select('to', allPairs ? 'to' : 'Show the path to', allPairs ? 'choose' : 'all')}
            {complete && (
              <p className="al-inspect__path">
                {path ? <><strong>{result.describe(path)}</strong> <span>distance {path.cost}</span></> : 'There is no shortest path: the vertex is not reachable, or a negative cycle lies on the way.'}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
