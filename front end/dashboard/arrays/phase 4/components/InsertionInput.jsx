import { Hash, SquarePlus } from 'lucide-react';

/*
 * "Value to insert" and (Insert at Index only) "Index" fields. Rendered inside Phase 1's
 * ArrayInput (as its children), so array editing, validation messages and the action
 * buttons stay shared with the other operations.
 */
export default function InsertionInput({
  operation, valueText, onValueChange, indexText, onIndexChange, onSubmit, invalid, draftSize,
}) {
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit(); } };
  const where = operation === 'beginning'
    ? 'It will become the element at index 0.'
    : operation === 'end'
      ? `It will go after the last element${draftSize > 0 ? `, at index ${draftSize}` : ''}.`
      : 'Choose where it goes with the index below.';

  return (
    <div className={`ins-fields${operation === 'index' ? ' has-index' : ''}`}>
      <div className="ins-field">
        <label className="ins-field__label" htmlFor="ins-value">
          <SquarePlus aria-hidden="true" /> Value to insert
        </label>
        <input
          id="ins-value"
          className={`dash-input dash-input--mono ins-field__input${invalid.value ? ' is-invalid' : ''}`}
          value={valueText}
          inputMode="numeric"
          placeholder="e.g. 25"
          autoComplete="off"
          spellCheck="false"
          aria-invalid={invalid.value || undefined}
          aria-describedby="ins-value-hint"
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={enter}
        />
        <p className="ins-field__hint" id="ins-value-hint">An integer from -999 to 999. {where}</p>
      </div>

      {operation === 'index' && (
        <div className="ins-field">
          <label className="ins-field__label" htmlFor="ins-index">
            <Hash aria-hidden="true" /> Index to insert at
          </label>
          <input
            id="ins-index"
            className={`dash-input dash-input--mono ins-field__input${invalid.index ? ' is-invalid' : ''}`}
            value={indexText}
            inputMode="numeric"
            placeholder="e.g. 2"
            autoComplete="off"
            spellCheck="false"
            aria-invalid={invalid.index || undefined}
            aria-describedby="ins-index-hint"
            onChange={(e) => onIndexChange(e.target.value)}
            onKeyDown={enter}
          />
          <p className="ins-field__hint" id="ins-index-hint">
            Zero-based: {draftSize > 0 ? <>0 to <strong>{draftSize}</strong> for this array ({draftSize} = after the last element).</> : '0 up to the array length.'}
          </p>
        </div>
      )}
    </div>
  );
}
