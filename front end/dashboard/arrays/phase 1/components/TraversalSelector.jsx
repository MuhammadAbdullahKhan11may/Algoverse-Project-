import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DIRECTIONS } from '../algorithms/traversal.js';

const ICONS = { forward: ArrowRight, backward: ArrowLeft };

export default function TraversalSelector({ value, onChange }) {
  return (
    <div className="trav-select" role="radiogroup" aria-label="Traversal type">
      {Object.values(DIRECTIONS).map((d) => {
        const Icon = ICONS[d.id];
        const selected = value === d.id;
        return (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`trav-option${selected ? ' is-selected' : ''}`}
            onClick={() => onChange(d.id)}
          >
            <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.2} /></span>
            <span className="trav-option__text">
              <span className="trav-option__label">{d.label}</span>
              <span className="trav-option__range">{d.range} · {d.update}</span>
            </span>
            <span className="trav-option__radio" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
