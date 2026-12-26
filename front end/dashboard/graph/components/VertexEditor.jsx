import { useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { MAX_LABEL, MAX_VERTICES } from '../model/validation.js';
import Problems from './Problems.jsx';

export default function VertexEditor({ graph, ends, problem, onAdd, onRemove, onRemoveId, onPick, onEdit }) {
  const [label, setLabel] = useState('');
  const input = useRef(null);
  const submit = (operation) => {
    if (operation(label)) setLabel('');
    input.current.focus();
  };
  const { vertices } = graph;

  return (
    <section className="gr-editor" aria-labelledby="gr-vertices">
      <div className="gr-editor__head">
        <h2 className="dash-card__title" id="gr-vertices">Vertices</h2>
        <span className="arr-count">{vertices.length} / {MAX_VERTICES}</span>
      </div>
      <div className="gr-field">
        <label className="gr-label" htmlFor="gr-label">Vertex label</label>
        <input
          id="gr-label"
          ref={input}
          className={`dash-input dash-input--mono${problem.invalid.label ? ' is-invalid' : ''}`}
          value={label}
          placeholder="e.g. E"
          autoComplete="off"
          spellCheck="false"
          aria-invalid={problem.invalid.label}
          aria-describedby="gr-label-hint"
          onChange={(e) => { setLabel(e.target.value); onEdit(); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(onAdd); } }}
        />
      </div>
      <div className="gr-buttons">
        <button type="button" className="dash-btn dash-btn--primary" onClick={() => submit(onAdd)}><Plus aria-hidden="true" /> Add Vertex</button>
        <button type="button" className="dash-btn dash-btn--ghost" onClick={() => submit(onRemove)}><Minus aria-hidden="true" /> Remove Vertex</button>
      </div>
      <p className="arr-count" id="gr-label-hint">Up to {MAX_LABEL} letters or digits. Removing a vertex also removes its edges.</p>
      <Problems errors={problem.errors} />
      {vertices.length > 0 ? (
        <ul className="arr-manual" aria-label="Vertices of the graph">
          {vertices.map((v) => {
            const role = ends.from === v.id ? 'source' : ends.to === v.id ? 'destination' : null;
            return (
              <li key={v.id} className={`arr-manual__item gr-chip${role ? ` is-${role}` : ''}`} data-vertex={v.label}>
                <button type="button" className="gr-chip__name" aria-pressed={Boolean(role)} aria-label={`${v.label}${role ? `, ${role} of the new edge` : ', choose for the new edge'}`} onClick={() => onPick(v.id)}>
                  {v.label}
                </button>
                <button type="button" className="arr-manual__remove" aria-label={`Remove vertex ${v.label}`} onClick={() => onRemoveId(v.id)}><X aria-hidden="true" /></button>
              </li>
            );
          })}
        </ul>
      ) : <p className="arr-preview__empty">No vertices yet.</p>}
    </section>
  );
}
