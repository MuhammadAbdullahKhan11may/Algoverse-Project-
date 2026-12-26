import { ArrowDownWideNarrow, ArrowRightLeft, ArrowUpNarrowWide, GitMerge, ListPlus, Network, Split, Target, WandSparkles } from 'lucide-react';
import { SORT_ALGORITHMS, SORT_ORDER } from '../utils/sortingComplexity.js';

const ICONS = { bubble: ArrowRightLeft, selection: Target, insertion: ListPlus, merge: GitMerge, quick: Split, heap: Network };

/* Six-algorithm selection grid (reuses Phase 1's selector card styles). */
export default function SortingSelector({ value, onChange, onUseExample }) {
  const selected = SORT_ALGORITHMS[value];
  return (
    <>
      <div className="trav-select sort-select" role="radiogroup" aria-label="Sorting algorithm">
        {SORT_ORDER.map((id) => {
          const a = SORT_ALGORITHMS[id];
          const Icon = ICONS[id];
          const isSelected = value === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`trav-option sort-option${isSelected ? ' is-selected' : ''}`}
              data-algorithm={id}
              onClick={() => onChange(id)}
            >
              <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.1} /></span>
              <span className="trav-option__text">
                <span className="trav-option__label">{a.label}</span>
                <span className="sort-option__tagline">{a.tagline}</span>
              </span>
              <span className="trav-option__radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="sort-algo-desc" aria-live="polite">
        <p><strong>{selected.label}:</strong> {selected.description}</p>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => onUseExample(selected.example)}>
          <WandSparkles aria-hidden="true" /> Try its example [{selected.example.join(', ')}]
        </button>
      </div>
    </>
  );
}

const ORDER_OPTIONS = [
  { id: 'asc', label: 'Ascending', hint: 'smallest → largest', Icon: ArrowUpNarrowWide },
  { id: 'desc', label: 'Descending', hint: 'largest → smallest', Icon: ArrowDownWideNarrow },
];

/* Ascending / descending switch, or another choice of two with its own options. Changing it regenerates the whole execution. */
export function SortOrderToggle({ value, onChange, options = ORDER_OPTIONS, label: name = 'Sorting order' }) {
  return (
    <div className="sort-order" role="radiogroup" aria-label={name}>
      {options.map(({ id, label, hint, Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          className={`sort-order__btn${value === id ? ' is-active' : ''}`}
          data-order={id}
          onClick={() => onChange(id)}
        >
          {Icon && <Icon aria-hidden="true" />}
          <span>{label}</span>
          <small>{hint}</small>
        </button>
      ))}
    </div>
  );
}
