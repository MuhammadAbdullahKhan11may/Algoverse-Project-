import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock3, X } from 'lucide-react';
import { LIST_TYPES } from '../config/listTypes.js';
import '../styles/overlay.css';

/* Small structure diagram for each list type: three nodes, their links, and how the list ends. */
function ListDiagram({ id, shape }) {
  const xs = [8, 52, 96];
  const marker = `ll-dg-arrow-${id}`;
  return (
    <svg className="ll-type__diagram" viewBox="0 0 150 50" aria-hidden="true">
      <defs>
        <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ll-dg-head" />
        </marker>
      </defs>
      {xs.map((x) => (
        <g key={x}>
          <rect x={x} y="10" width="30" height="20" rx="5" className="ll-dg-node" />
          <line x1={x + 19} y1="10" x2={x + 19} y2="30" className="ll-dg-split" />
          {shape.prev && <line x1={x + 9} y1="10" x2={x + 9} y2="30" className="ll-dg-split" />}
        </g>
      ))}
      {[0, 1].map((i) => (
        <path key={`n${i}`} d={`M ${xs[i] + 25} ${shape.prev ? 16 : 20} L ${xs[i + 1] - 1} ${shape.prev ? 16 : 20}`} className="ll-dg-link" markerEnd={`url(#${marker})`} />
      ))}
      {shape.prev && [0, 1].map((i) => (
        <path key={`p${i}`} d={`M ${xs[i + 1] + 5} 25 L ${xs[i] + 31} 25`} className="ll-dg-link is-prev" markerEnd={`url(#${marker})`} />
      ))}
      {shape.circular ? (
        <>
          <path d={`M ${xs[2] + 26} 30 C ${xs[2] + 34} 47, ${xs[0] - 8} 47, ${xs[0] + 4} 31`} className="ll-dg-link is-ring" markerEnd={`url(#${marker})`} />
          {shape.prev && <path d={`M ${xs[0] + 8} 31 C ${xs[0] - 2} 44, ${xs[2] + 28} 44, ${xs[2] + 22} 31`} className="ll-dg-link is-prev is-ring" markerEnd={`url(#${marker})`} />}
        </>
      ) : (
        <>
          <path d={`M ${xs[2] + 25} 20 L ${xs[2] + 38} 20`} className="ll-dg-link" />
          <text x={xs[2] + 40} y="24" className="ll-dg-null">null</text>
        </>
      )}
    </svg>
  );
}

/*
 * Type picker, opened from the navbar's Linked List button (the Stack and Queue modules pass their own
 * `types`, `texts` and `Diagram` to reuse it). It covers the
 * dashboard below the navbar (which stays visible and usable) with a dark, blurred
 * layer. Closing it (×, Escape, or a click outside the panel) never navigates.
 * Only ready types open; the others show when they arrive.
 */
const LIST_TEXTS = {
  name: 'linked list',
  eyebrow: 'Linked List',
  title: 'Choose a linked list type',
  description: 'The four types store nodes the same way but link them differently. Pick one to open its workspace.',
};

export default function ListTypeOverlay({
  open, currentType, onClose, onSelect, onUnavailable, types = LIST_TYPES, texts = LIST_TEXTS, Diagram = ListDiagram, className = '',
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    // Return focus to whatever opened the picker. Some browsers (Safari) do not focus a
    // clicked button, so fall back to the navbar button that controls this dialog.
    const returnTo = document.activeElement && document.activeElement !== document.body
      ? document.activeElement
      : document.querySelector('[aria-haspopup="dialog"][aria-expanded="true"]');
    const frame = requestAnimationFrame(() => {
      panelRef.current?.querySelector('.ll-type.is-ready')?.focus();
    });
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      // Keep keyboard focus inside the dialog while it is open.
      const items = [...panelRef.current.querySelectorAll('button')];
      const first = items[0];
      const last = items[items.length - 1];
      if (!panelRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      // When another module's picker was opened instead, its button keeps the focus.
      const now = document.activeElement;
      const switched = now !== returnTo && now?.matches('[aria-haspopup="dialog"][aria-expanded="true"]');
      if (!switched && returnTo && document.contains(returnTo)) returnTo.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`ll-overlay ${className}`.trim()}
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <motion.div
            ref={panelRef}
            className="ll-overlay__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ll-overlay-title"
            aria-describedby="ll-overlay-desc"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'tween', duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <button type="button" className="dash-icon-btn ll-overlay__close" onClick={onClose} aria-label={`Close ${texts.name} types`}>
              <X aria-hidden="true" />
            </button>
            <p className="dash-eyebrow">{texts.eyebrow}</p>
            <h2 id="ll-overlay-title" className="ll-overlay__title">{texts.title}</h2>
            <p id="ll-overlay-desc" className="ll-overlay__desc">
              {texts.description}
            </p>

            <div className="ll-overlay__grid">
              {types.map((t) => {
                const current = t.id === currentType;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`ll-type${t.ready ? ' is-ready' : ' is-soon'}${current ? ' is-current' : ''}`}
                    data-type={t.id}
                    aria-disabled={t.ready ? undefined : 'true'}
                    aria-current={current ? 'page' : undefined}
                    onClick={() => (t.ready ? onSelect(t) : onUnavailable(t))}
                  >
                    <Diagram id={t.id} shape={t.shape} />
                    <span className="ll-type__text">
                      <span className="ll-type__label">{t.label}</span>
                      <span className="ll-type__desc">{t.description}</span>
                    </span>
                    <span className="ll-type__badge">
                      {t.ready
                        ? <>{current ? 'Current' : 'Open'} <ArrowRight aria-hidden="true" /></>
                        : <><Clock3 aria-hidden="true" /> Phase {t.phase} · Soon</>}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="ll-overlay__hint">Press <kbd>Esc</kbd> or click outside this panel to close it without changing anything.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
