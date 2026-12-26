import { ArrowLeftToLine, ArrowRightToLine, ListPlus, WandSparkles } from 'lucide-react';
import { INSERT_OPERATIONS, INSERT_ORDER } from '../utils/insertionInfo.js';

const ICONS = { beginning: ArrowLeftToLine, end: ArrowRightToLine, index: ListPlus };

const exampleText = (op) => {
  const { values, value, index } = op.example;
  return `[${values.join(', ')}], value ${value}${op.id === 'index' ? `, index ${index}` : ''}`;
};

/* Three-operation selection (reuses Phase 1's selector card styles). */
export default function InsertionSelector({ value, onChange, onUseExample }) {
  const selected = INSERT_OPERATIONS[value];
  return (
    <>
      <div className="trav-select ins-select" role="radiogroup" aria-label="Insertion operation">
        {INSERT_ORDER.map((id) => {
          const op = INSERT_OPERATIONS[id];
          const Icon = ICONS[id];
          const isSelected = value === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`trav-option ins-option${isSelected ? ' is-selected' : ''}`}
              data-operation={id}
              onClick={() => onChange(id)}
            >
              <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.1} /></span>
              <span className="trav-option__text">
                <span className="trav-option__label">{op.label}</span>
                <span className="ins-option__tagline">{op.tagline}</span>
              </span>
              <span className="trav-option__radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="ins-op-desc" aria-live="polite">
        <p><strong>{selected.label}:</strong> {selected.description}</p>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => onUseExample(selected.example)}>
          <WandSparkles aria-hidden="true" /> Try its example {exampleText(selected)}
        </button>
      </div>
    </>
  );
}
