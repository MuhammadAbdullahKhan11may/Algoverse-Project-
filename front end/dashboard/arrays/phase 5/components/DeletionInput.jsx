import { Hash, Target } from 'lucide-react';

/*
 * "Index to delete" (Delete at Index) and "Value to delete" (Delete by Value) fields.
 * Rendered inside Phase 1's ArrayInput (as its children), so array editing, validation
 * messages and the action buttons stay shared with the other operations. Delete at
 * Beginning and Delete at End need the array only, so they show a short note instead.
 */
export default function DeletionInput({
  operation, indexText, onIndexChange, targetText, onTargetChange, onSubmit, invalid, draftSize,
}) {
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit(); } };

  if (operation === 'beginning' || operation === 'end') {
    return (
      <p className="del-note">
        {operation === 'beginning'
          ? 'Delete at Beginning needs the array only: the element at index 0 is removed.'
          : <>Delete at End needs the array only: the last element{draftSize > 0 ? <>, at index <strong>{draftSize - 1}</strong>,</> : ''} is removed.</>}
      </p>
    );
  }

  if (operation === 'index') {
    return (
      <div className="ins-fields">
        <div className="ins-field">
          <label className="ins-field__label" htmlFor="del-index">
            <Hash aria-hidden="true" /> Index to delete
          </label>
          <input
            id="del-index"
            className={`dash-input dash-input--mono ins-field__input${invalid.index ? ' is-invalid' : ''}`}
            value={indexText}
            inputMode="numeric"
            placeholder="e.g. 2"
            autoComplete="off"
            spellCheck="false"
            aria-invalid={invalid.index || undefined}
            aria-describedby="del-index-hint"
            onChange={(e) => onIndexChange(e.target.value)}
            onKeyDown={enter}
          />
          <p className="ins-field__hint" id="del-index-hint">
            Zero-based: {draftSize > 0 ? <>0 to <strong>{draftSize - 1}</strong> for this array ({draftSize - 1} = the last element).</> : '0 up to the array length − 1.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="ins-fields">
      <div className="ins-field">
        <label className="ins-field__label" htmlFor="del-target">
          <Target aria-hidden="true" /> Value to delete
        </label>
        <input
          id="del-target"
          className={`dash-input dash-input--mono ins-field__input${invalid.target ? ' is-invalid' : ''}`}
          value={targetText}
          inputMode="numeric"
          placeholder="e.g. 20"
          autoComplete="off"
          spellCheck="false"
          aria-invalid={invalid.target || undefined}
          aria-describedby="del-target-hint"
          onChange={(e) => onTargetChange(e.target.value)}
          onKeyDown={enter}
        />
        <p className="ins-field__hint" id="del-target-hint">
          An integer that is in the array. If it appears more than once, only the first occurrence is deleted.
        </p>
      </div>
    </div>
  );
}
