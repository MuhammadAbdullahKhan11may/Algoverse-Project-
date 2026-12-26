import { ArrowLeftFromLine, ArrowRightFromLine, ListMinus, SearchX, WandSparkles } from 'lucide-react';
import { DELETE_OPERATIONS, DELETE_ORDER } from '../utils/deletionInfo.js';

const ICONS = { beginning: ArrowLeftFromLine, end: ArrowRightFromLine, index: ListMinus, value: SearchX };

const exampleText = (op) => {
  const { values, index, target } = op.example;
  return `[${values.join(', ')}]${op.id === 'index' ? `, index ${index}` : ''}${op.id === 'value' ? `, value ${target}` : ''}`;
};

/* Four-operation selection (Phase 1's selector cards with Phase 4's compact option layout). */
export default function DeletionSelector({ value, onChange, onUseExample }) {
  const selected = DELETE_OPERATIONS[value];
  return (
    <>
      <div className="trav-select del-select" role="radiogroup" aria-label="Deletion operation">
        {DELETE_ORDER.map((id) => {
          const op = DELETE_OPERATIONS[id];
          const Icon = ICONS[id];
          const isSelected = value === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`trav-option ins-option del-option${isSelected ? ' is-selected' : ''}`}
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
      <div className="ins-op-desc del-op-desc" aria-live="polite">
        <p><strong>{selected.label}:</strong> {selected.description}</p>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => onUseExample(selected.example)}>
          <WandSparkles aria-hidden="true" /> Try its example {exampleText(selected)}
        </button>
      </div>
    </>
  );
}
