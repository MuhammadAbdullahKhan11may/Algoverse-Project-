import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { edgeName } from '../model/graph.js';
import { MAX_WEIGHT } from '../model/validation.js';
import Problems from './Problems.jsx';

const ENDS = [['from', 'Source'], ['to', 'Destination']];

/* Weight of an existing edge. A valid number is applied while typing; an invalid one is dropped on leaving the field. */
function EdgeWeight({ edge, name, invalid, onWeight, onEdit }) {
  const [draft, setDraft] = useState(null);
  return (
    <input
      className={`arr-manual__input gr-chip__weight${invalid ? ' is-invalid' : ''}`}
      value={draft ?? String(edge.weight)}
      inputMode="text"
      autoComplete="off"
      aria-label={`Weight of edge ${name}`}
      aria-invalid={invalid}
      onChange={(e) => { setDraft(e.target.value); onWeight(edge.id, e.target.value); }}
      onBlur={() => { setDraft(null); if (invalid) onEdit(); }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
    />
  );
}

export default function EdgeEditor({ graph, ends, problem, onEnds, onAdd, onRemove, onRemoveId, onWeight, onEdit }) {
  const [weight, setWeight] = useState('');
  const { vertices, edges, directed, weighted } = graph;
  const add = () => { if (onAdd(weight)) setWeight(''); };

  return (
    <section className="gr-editor" aria-labelledby="gr-edges">
      <div className="gr-editor__head">
        <h2 className="dash-card__title" id="gr-edges">Edges</h2>
        <span className="arr-count">{edges.length}</span>
      </div>
      <div className={`gr-edge-fields${weighted ? ' has-weight' : ''}`}>
        {ENDS.map(([end, label]) => (
          <div className="gr-field" key={end}>
            <label className="gr-label" htmlFor={`gr-${end}`}>{label}</label>
            <select
              id={`gr-${end}`}
              className={`dash-input dash-input--mono${problem.invalid[end] ? ' is-invalid' : ''}`}
              value={ends[end] ?? ''}
              aria-invalid={problem.invalid[end]}
              onChange={(e) => onEnds({ ...ends, [end]: e.target.value || null })}
            >
              <option value="">–</option>
              {vertices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </div>
        ))}
        {weighted && (
          <div className="gr-field">
            <label className="gr-label" htmlFor="gr-weight">Weight</label>
            <input
              id="gr-weight"
              className={`dash-input dash-input--mono${problem.invalid.weight ? ' is-invalid' : ''}`}
              value={weight}
              placeholder="e.g. 4"
              autoComplete="off"
              aria-invalid={problem.invalid.weight}
              onChange={(e) => { setWeight(e.target.value); onEdit(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            />
          </div>
        )}
      </div>
      <div className="gr-buttons">
        <button type="button" className="dash-btn dash-btn--primary" onClick={add}><Plus aria-hidden="true" /> Add Edge</button>
        <button type="button" className="dash-btn dash-btn--ghost" onClick={onRemove}><Minus aria-hidden="true" /> Remove Edge</button>
      </div>
      <p className="arr-count">
        No self-loops and no duplicate edges.{weighted && ` Weights are integers from -${MAX_WEIGHT} to ${MAX_WEIGHT}.`}
      </p>
      <Problems errors={problem.errors} />
      {edges.length > 0 ? (
        <ul className="arr-manual" aria-label="Edges of the graph">
          {edges.map((e) => {
            const name = edgeName(graph, e);
            return (
              <li key={e.id} className="arr-manual__item gr-chip" data-edge={name}>
                <span className="gr-chip__name">{name}</span>
                {weighted && <EdgeWeight edge={e} name={name} invalid={Boolean(problem.invalid[e.id])} onWeight={onWeight} onEdit={onEdit} />}
                <button type="button" className="arr-manual__remove" aria-label={`Remove edge ${name}`} onClick={() => onRemoveId(e.id)}><X aria-hidden="true" /></button>
              </li>
            );
          })}
        </ul>
      ) : <p className="arr-preview__empty">No {directed ? 'directed ' : ''}edges yet.</p>}
    </section>
  );
}
