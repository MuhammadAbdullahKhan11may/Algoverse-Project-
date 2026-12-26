import Switch from '../../../graph/components/Switch.jsx';

const HEURISTICS = [{ id: 'zero', label: 'Zero: h(n) = 0' }, { id: 'own', label: 'Own values' }];

function VertexSelect({ id, label, graph, value, invalid, onChange }) {
  return (
    <div className="gr-field">
      <label className="gr-label" htmlFor={id}>{label}</label>
      <select id={id} className={`dash-input dash-input--mono${invalid ? ' is-invalid' : ''}`} value={value ?? ''} aria-invalid={Boolean(invalid)} disabled={!graph.vertices.length} onChange={(e) => onChange(e.target.value)}>
        {!graph.vertices.length && <option value="">–</option>}
        {graph.vertices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
    </div>
  );
}

/* Source, destination and heuristic, as far as the algorithm needs them. */
export default function InputFields({ graph, requires, sourceLabel, source, destination, heuristicMode, heuristic, invalid, onSource, onDestination, onHeuristicMode, onHeuristic }) {
  const needs = (input) => requires.inputs?.includes(input);
  if (!requires.inputs) return null;
  return (
    <div className="al-inputs">
      {needs('source') && <VertexSelect id="al-source" label={sourceLabel} graph={graph} value={source} invalid={invalid.source} onChange={onSource} />}
      {needs('destination') && <VertexSelect id="al-destination" label="Destination" graph={graph} value={destination} invalid={invalid.destination} onChange={onDestination} />}
      {requires.heuristic && <Switch label="Heuristic" options={HEURISTICS} value={heuristicMode} onChange={onHeuristicMode} />}
      {requires.heuristic && heuristicMode === 'own' && graph.vertices.length > 0 && (
        <fieldset className="al-heuristic">
          <legend className="gr-label">h(n): estimated cost from each vertex to the destination</legend>
          <div className="al-heuristic__grid">
            {graph.vertices.map((v) => {
              const goal = v.id === destination;
              return (
                <label key={v.id}>
                  <span>h({v.label})</span>
                  <input
                    className={`dash-input dash-input--mono${invalid[v.id] ? ' is-invalid' : ''}`}
                    value={goal ? '0' : heuristic[v.id] ?? ''}
                    disabled={goal}
                    title={goal ? 'The destination is always 0' : undefined}
                    inputMode="numeric"
                    autoComplete="off"
                    aria-invalid={Boolean(invalid[v.id])}
                    onChange={(e) => onHeuristic({ ...heuristic, [v.id]: e.target.value })}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}
