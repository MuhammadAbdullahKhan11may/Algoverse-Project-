import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Link2, MoveDown, Rabbit } from 'lucide-react';
import { HASH_TYPES, hashPath } from '../hashTypes.js';

const ICONS = { chaining: Link2, linear: MoveDown, quadratic: Rabbit };

/* Switches the technique of the current operation. The keys, values and capacity stay the same if the new technique can use them. */
export default function TechniqueSelector({ technique, operation, notice }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const selectedRef = useRef(null);

  // Every technique mounts its own workspace, so the focus has to follow the click.
  useEffect(() => {
    if (state?.technique) selectedRef.current?.focus({ preventScroll: true });
  }, [state]);

  return (
    <div className="config__block">
      <h2 className="dash-label">Collision resolution</h2>
      <div className="trav-select stk-select--3" role="radiogroup" aria-label="Collision-resolution technique">
        {HASH_TYPES.map(({ id, label, tagline }) => {
          const Icon = ICONS[id];
          const selected = id === technique;
          return (
            <button
              key={id}
              ref={selected ? selectedRef : undefined}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`trav-option ins-option${selected ? ' is-selected' : ''}`}
              data-technique={id}
              onClick={() => { if (!selected) navigate(hashPath(operation, id), { state: { technique: true } }); }}
            >
              <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.1} /></span>
              <span className="trav-option__text">
                <span className="trav-option__label">{label}</span>
                <span className="ins-option__tagline">{tagline}</span>
              </span>
              <span className="trav-option__radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {notice && <p className="ins-capacity-note hsh-notice" role="status">{notice}</p>}
    </div>
  );
}
