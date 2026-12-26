import { Crosshair } from 'lucide-react';

/*
 * Target value field. Rendered inside Phase 1's ArrayInput (as its children),
 * so array editing, validation messages and the action buttons stay shared.
 */
export default function SearchInput({ value, onChange, onSubmit, activeTarget, invalid }) {
  return (
    <div className="srch-target-field">
      <label className="srch-target-field__label" htmlFor="srch-target">
        <Crosshair aria-hidden="true" /> Target Value
      </label>
      <div className="srch-target-field__row">
        <input
          id="srch-target"
          className={`dash-input dash-input--mono srch-target-field__input${invalid ? ' is-invalid' : ''}`}
          value={value}
          inputMode="numeric"
          placeholder="e.g. 41"
          autoComplete="off"
          spellCheck="false"
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit(); } }}
        />
        <p className="srch-target-field__hint">
          {activeTarget != null
            ? <>Currently searching for <strong>{activeTarget}</strong>.</>
            : 'The value the algorithm will look for.'}
        </p>
      </div>
    </div>
  );
}
