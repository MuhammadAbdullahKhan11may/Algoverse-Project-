import { useState } from 'react';
import { Eraser, Keyboard, Play, Plus, RotateCcw, Shuffle, TextCursorInput, TriangleExclamationPoint, X } from 'lucide-react';
import { MAX_SIZE, splitDirectInput } from '../utils/arrayValidation.js';

const MODES = [
  { id: 'manual', label: 'Manual', Icon: Keyboard },
  { id: 'direct', label: 'Comma-separated', Icon: TextCursorInput },
  { id: 'random', label: 'Random', Icon: Shuffle },
];

const isInt = (s) => /^[+-]?\d+$/.test(String(s).trim());

// Wording for the structure being built; other modules (e.g. linked lists) pass their own.
const ARRAY_TERMS = { item: 'element', items: 'elements', position: 'index', structure: 'array', Structure: 'Array' };

function Preview({ entries, terms }) {
  if (!entries.length) return <p className="arr-preview__empty">No {terms.items} yet.</p>;
  return (
    <ol className="arr-preview" aria-label={`${terms.Structure} preview`}>
      {entries.map((raw, i) => {
        const text = String(raw).trim();
        return (
          <li key={i} className={`arr-preview__item${isInt(text) ? '' : ' is-invalid'}`}>
            <span className="arr-preview__value">{text || '∅'}</span>
            <span className="arr-preview__index">{i}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function ArrayInput({
  mode, onModeChange, manualItems, onManualChange, directText, onDirectChange,
  onRandom, errors, dirty, onGenerate, onReset, onClear,
  // Optional, for operations that need more than an array (e.g. a search target):
  generateLabel = 'Generate', randomHelp, dirtyText, children, terms = ARRAY_TERMS, maxItems = MAX_SIZE,
}) {
  const [newValue, setNewValue] = useState('');
  const full = manualItems.length >= maxItems;

  const addValue = () => {
    if (full) return;
    const value = newValue.trim();
    onManualChange([...manualItems, value]);
    setNewValue('');
  };

  const directEntries = splitDirectInput(directText);

  return (
    <div className="arr-input">
      <div className="arr-tabs" role="tablist" aria-label="Input method">
        {MODES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={`arr-tab${mode === id ? ' is-active' : ''}`}
            onClick={() => onModeChange(id)}
          >
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <div className="arr-panel">
        {mode === 'manual' && (
          <>
            <p className="arr-help">Edit any value, remove {terms.items} with ×, or add new integers below.</p>
            {manualItems.length > 0 ? (
              <ol className="arr-manual" aria-label={`${terms.Structure} ${terms.items}`}>
                {manualItems.map((value, i) => (
                  <li key={i} className={`arr-manual__item${value.trim() !== '' && !isInt(value) ? ' is-invalid' : ''}`}>
                    <span className="arr-manual__index">[{i}]</span>
                    <input
                      className="arr-manual__input"
                      value={value}
                      inputMode="numeric"
                      aria-label={`Value at ${terms.position} ${i}`}
                      onChange={(e) => onManualChange(manualItems.map((v, j) => (j === i ? e.target.value : v)))}
                    />
                    <button
                      type="button"
                      className="arr-manual__remove"
                      aria-label={`Remove ${terms.item} at ${terms.position} ${i}`}
                      onClick={() => onManualChange(manualItems.filter((_, j) => j !== i))}
                    >
                      <X aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="arr-preview__empty">No {terms.items} yet. Add your first value.</p>
            )}
            <div className="arr-add">
              <input
                className="dash-input"
                value={newValue}
                inputMode="numeric"
                placeholder={full ? `Maximum of ${maxItems} ${terms.items} reached` : 'Enter an integer, e.g. 42'}
                aria-label={`New ${terms.item} value`}
                disabled={full}
                onChange={(e) => setNewValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addValue(); } }}
              />
              <button type="button" className="dash-btn dash-btn--ghost" onClick={addValue} disabled={full}>
                <Plus aria-hidden="true" /> Add
              </button>
            </div>
            <p className="arr-count">{manualItems.length} / {maxItems} {terms.items}</p>
          </>
        )}

        {mode === 'direct' && (
          <>
            <label className="arr-help" htmlFor="arr-direct">Type integers separated by commas.</label>
            <input
              id="arr-direct"
              className="dash-input dash-input--mono"
              value={directText}
              placeholder="12, 25, 8, 41, 16"
              spellCheck="false"
              autoComplete="off"
              onChange={(e) => onDirectChange(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onGenerate(); } }}
            />
            <p className="arr-subhead">Preview</p>
            <Preview entries={directEntries} terms={terms} />
            <p className="arr-count">{directEntries.length} / {maxItems} {terms.items}</p>
          </>
        )}

        {mode === 'random' && (
          <>
            <p className="arr-help">{randomHelp ?? 'Creates 5 to 10 random integers between 1 and 99 and loads them straight into the visualization.'}</p>
            <button type="button" className="dash-btn dash-btn--ghost" onClick={onRandom}>
              <Shuffle aria-hidden="true" /> Generate random {terms.structure}
            </button>
            <p className="arr-subhead">Current {terms.structure}</p>
            <Preview entries={manualItems} terms={terms} />
          </>
        )}
      </div>

      {children}

      {errors.length > 0 && (
        <div className="arr-errors" role="alert">
          <TriangleExclamationPoint aria-hidden="true" />
          <ul>{errors.map((err) => <li key={err}>{err}</li>)}</ul>
        </div>
      )}

      {dirty && errors.length === 0 && (
        <p className="arr-dirty">{dirtyText ?? <>You have changes that are not visualized yet. Press <strong>{generateLabel}</strong> to apply them.</>}</p>
      )}

      <div className="arr-actions">
        <button type="button" className="dash-btn dash-btn--primary" onClick={onGenerate}>
          <Play aria-hidden="true" /> {generateLabel}
        </button>
        <button type="button" className="dash-btn dash-btn--ghost" onClick={onReset} title={`Restore the last generated ${terms.structure} and restart execution`}>
          <RotateCcw aria-hidden="true" /> Reset
        </button>
        <button type="button" className="dash-btn dash-btn--danger" onClick={onClear} title={`Remove all ${terms.items}`}>
          <Eraser aria-hidden="true" /> Clear
        </button>
      </div>
    </div>
  );
}
