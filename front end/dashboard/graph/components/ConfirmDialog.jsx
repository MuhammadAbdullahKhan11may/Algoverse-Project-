import { useEffect, useRef } from 'react';

/* Asks before an action that loses data. The native dialog handles focus and the Escape key. */
export default function ConfirmDialog({ question, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (question && !dialog.current.open) dialog.current.showModal();
  }, [question]);
  if (!question) return null;
  const { title, text, action, onConfirm } = question;
  return (
    <dialog ref={dialog} className="gr-dialog" aria-labelledby="gr-dialog-title" aria-describedby="gr-dialog-text" onClose={onClose}>
      <h2 id="gr-dialog-title" className="dash-card__title">{title}</h2>
      <p id="gr-dialog-text">{text}</p>
      <div className="gr-dialog__actions">
        <button type="button" className="dash-btn dash-btn--ghost" onClick={() => dialog.current.close()}>Cancel</button>
        <button type="button" className="dash-btn dash-btn--danger" onClick={() => { onConfirm(); dialog.current.close(); }}>{action}</button>
      </div>
    </dialog>
  );
}
