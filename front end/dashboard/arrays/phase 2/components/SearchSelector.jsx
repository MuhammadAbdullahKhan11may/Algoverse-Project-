import { ListOrdered, SplitSquareHorizontal } from 'lucide-react';
import { SEARCH_ALGORITHMS } from '../algorithms/searchInfo.js';

const ICONS = { linear: ListOrdered, binary: SplitSquareHorizontal };

/* Algorithm selection bar. Reuses Phase 1's selector card styles. */
export default function SearchSelector({ value, onChange }) {
  const selected = SEARCH_ALGORITHMS[value];
  return (
    <>
      <div className="trav-select srch-select" role="radiogroup" aria-label="Search algorithm">
        {Object.values(SEARCH_ALGORITHMS).map((a) => {
          const Icon = ICONS[a.id];
          const isSelected = value === a.id;
          return (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`trav-option${isSelected ? ' is-selected' : ''}`}
              data-algorithm={a.id}
              onClick={() => onChange(a.id)}
            >
              <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.1} /></span>
              <span className="trav-option__text">
                <span className="trav-option__label">{a.label}</span>
                <span className="trav-option__range">{a.tagline} · {a.requirement}</span>
              </span>
              <span className="trav-option__radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <p className="srch-algo-desc" aria-live="polite">
        <strong>{selected.label}:</strong> {selected.description}
      </p>
    </>
  );
}
