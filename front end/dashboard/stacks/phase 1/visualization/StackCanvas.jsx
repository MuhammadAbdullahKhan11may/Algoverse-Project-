import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { METRICS, TITLE_H, describeStack, layoutStack } from './layout.js';

/*
 * Draws one execution state: the stack as a column of array slots with TOP pointing at the
 * top element, the auxiliary stack beside it, and popped elements above. Everything comes
 * from the state, so stepping backwards and forwards always shows exactly that step.
 */
export const move = { type: 'tween', duration: 0.38, ease: [0.22, 1, 0.36, 1] };
const COMPACT = '(max-width: 639.98px)';

export function useCompact() {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT).matches);
  useEffect(() => {
    const mq = window.matchMedia(COMPACT);
    const onChange = () => setCompact(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return compact;
}

function Tower({ tower: t, layout, chipW, capacity }) {
  return (
    <div className={`stk-tower is-${t.key}${t.created ? '' : ' is-absent'}`} data-tower={t.key}>
      <p className="stk-tower__title" style={{ left: t.x, top: t.y - TITLE_H }}>
        <strong>{t.label}</strong> <span>{t.created ? `${t.size}/${capacity}` : 'not created'}</span>
      </p>
      <span className="stk-tower__walls" style={{ left: t.x, top: t.y, height: t.h }} />
      {t.slots.map((s) => <span key={`slot-${s.i}`} className={`stk-slot${s.pending ? ' is-pending' : ''}`} style={{ left: t.x, top: s.y }} />)}
      {t.slots.map((s) => <span key={`index-${s.i}`} className={`stk-index${s.isTop ? ' is-top' : ''}`} style={{ left: t.x + layout.slotW, top: s.y }}>{s.i}</span>)}
      {t.chip && (
        // The anchor moves; the label is centred on it by CSS (framer owns the anchor's transform).
        <motion.span className="stk-top-anchor" initial={false} animate={{ x: t.chip.x, y: t.chip.y }} transition={move}>
          <span className="stk-top" data-top={t.chip.value} style={{ width: chipW - 6 }}>TOP</span>
          {t.chip.value < 0 && <span className="stk-top-note" style={{ left: chipW + 4 }}>-1 (empty)</span>}
        </motion.span>
      )}
    </div>
  );
}

export default function StackCanvas({ state, scope }) {
  const m = useCompact() ? METRICS.compact : METRICS.regular;
  const layout = useMemo(() => layoutStack(state, m), [state, m]);
  const { hand } = layout;

  return (
    <div className="stk-stage" tabIndex={0} aria-label="Stack diagram">
      <p className="stk-sr">{describeStack(state)}</p>
      <div
        className="stk-plane"
        style={{ width: layout.width, height: layout.height, '--slot-h': `${layout.slotH}px`, '--slot-w': `${layout.slotW}px` }}
        aria-hidden="true"
      >
        {hand && hand.labels.length === 0 && (
          <span className="stk-hand-empty" style={{ left: hand.centre, top: hand.middle }}>no variable in use</span>
        )}
        {hand?.labels.map((l) => <span key={l.name} className="stk-hand-label" style={{ left: l.x, top: l.y }}>{l.name}</span>)}

        {layout.towers.map((t) => <Tower key={t.key} tower={t} layout={layout} chipW={m.chipW} capacity={state.capacity} />)}

        <AnimatePresence initial={false}>
          {layout.elements.map((el) => (
            <motion.div
              key={`${scope}-${el.id}`}
              className={`stk-el is-${state.status[el.id] ?? 'default'}${el.isTop ? ' is-top' : ''}`}
              data-where={el.where}
              data-index={el.index}
              initial={{ x: el.x, y: el.y - 26, opacity: 0 }}
              animate={{ x: el.x, y: el.y, opacity: 1 }}
              exit={{ y: el.y - 26, opacity: 0, transition: { duration: 0.3 } }}
              transition={move}
            >
              {el.value}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
