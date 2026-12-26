import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { move, useCompact } from '../../../stacks/phase 1/visualization/StackCanvas.jsx';
import { METRICS, describeQueues, inOrder, layoutQueues, wrapText } from './layout.js';

/* Width of the stage, so the slots can wrap to fit. A hidden stage (0) keeps the last width. */
function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const measure = () => { if (ref.current?.clientWidth) setWidth(ref.current.clientWidth); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/* FRONT points down at its slot, REAR points up: they never cover each other, even on the same slot. */
function Tag({ end, tag, y, active }) {
  if (!tag) return null;
  return (
    <motion.span className={`que-tag-anchor${active ? ' is-active' : ''}`} initial={false} animate={{ x: tag.x, y }} transition={move}>
      <span className={`que-tag is-${end}`} data-end={end} data-index={tag.index}>{end.toUpperCase()}</span>
    </motion.span>
  );
}

/* The way between the last slot and slot 0. It lights up, with the modulo step, when a pointer takes it. */
function Ring({ block: b, capacity }) {
  const backwards = b.wrapped?.endsWith('-back');
  return (
    <>
      <svg className={`que-ring${b.wrapped ? ' is-active' : ''}`} data-wrapped={b.wrapped ?? ''}>
        <path d={b.ring.line} className="que-ring__line" />
        {!backwards && <path d={b.ring.head} className="que-ring__head" />}
        {(backwards || (b.bothEnds && !b.wrapped)) && <path d={b.ring.back} className="que-ring__head" data-back="" />}
      </svg>
      {b.wrapped && <span className="que-ring__label" style={{ left: b.ring.labelX, top: b.ring.bottom }}>{wrapText(b.wrapped, capacity)}</span>}
    </>
  );
}

/* An element of a priority queue: its value, its priority and when it was inserted. */
function Ranked({ el }) {
  return (
    <>
      <span className="que-el__value">{el.value}</span>
      <span className={`que-priority${el.best ? ' is-best' : ''}`}>P{el.priority}</span>
      <span className="que-el__order">{el.insertionOrder === undefined ? 'new' : `#${el.insertionOrder}`}</span>
    </>
  );
}

/*
 * The elements as the user of a deque sees them: a line that is open at both ends. With `places`
 * each one also shows its place k in that line and the slot it is stored in, (front + k) % capacity.
 */
function OrderLine({ queue }) {
  const items = inOrder(queue);
  const end = (name) => <span className={`que-order__end is-${name}`}>{name.toUpperCase()} <span aria-hidden="true">⇄</span></span>;
  return (
    <p className="que-order" aria-hidden="true">
      {end('front')}
      {items.length ? items.map((el, k) => <span key={el?.id ?? `open-${k}`} className="que-order__item">{el ? el.value : '…'}{queue.places && <small>{k} → {(queue.front + k) % queue.slots.length}</small>}</span>) : <em>empty</em>}
      {end('rear')}
    </p>
  );
}

function QueueRow({ block: b, layout, capacity }) {
  return (
    <div className={`que-block${b.created ? '' : ' is-absent'}`} data-queue={b.key}>
      <p className="que-title" style={{ left: layout.left, top: b.titleY }}>
        <strong>{b.label}</strong> <span>{b.created ? `${b.size}/${capacity}` : 'not created'}</span>
        {b.created && b.front < 0 && <em>empty: FRONT = REAR = -1</em>}
      </p>
      {b.ring && <Ring block={b} capacity={capacity} />}
      {b.slots.map((s) => (
        <span key={s.i} className={`que-slot${s.pending ? ' is-pending' : ''}${s.unusable ? ' is-unusable' : ''}${s.freed ? ' is-freed' : ''}`} data-slot={s.i} style={{ left: s.x, top: s.y }}>
          {s.freed && <span className="que-slot__note">free</span>}
          <span className={`que-index${s.i === b.front ? ' is-front' : ''}${s.i === b.rear ? ' is-rear' : ''}`}>{s.i}</span>
        </span>
      ))}
      <Tag end="front" tag={b.frontTag} y={b.frontTag ? b.frontTag.slotY - layout.tagH : 0} active={b.activeEnd === 'front'} />
      <Tag end="rear" tag={b.rearTag} y={b.rearTag ? b.rearTag.slotY + layout.slotH + (layout.tagH > 20 ? 17 : 15) : 0} active={b.activeEnd === 'rear'} />
    </div>
  );
}

/*
 * Draws one execution state: the queues as rows of array slots with FRONT and REAR, and the
 * dequeued elements above. Everything comes from the state, so stepping backwards and
 * forwards always shows exactly that step.
 */
export default function QueueCanvas({ state, scope }) {
  const ref = useRef(null);
  const width = useWidth(ref);
  const m = useCompact() ? METRICS.compact : METRICS.regular;
  const layout = useMemo(() => (width ? layoutQueues(state, width, m) : null), [state, width, m]);

  return (
    <div className="stk-stage que-stage" tabIndex={0} aria-label="Queue diagram" ref={ref}>
      <p className="stk-sr">{describeQueues(state)}</p>
      {layout && (
        <div className="stk-plane" style={{ height: layout.height, '--slot-w': `${layout.slotW}px`, '--slot-h': `${layout.slotH + 4}px` }} aria-hidden="true">
          {layout.hand && layout.hand.labels.length === 0 && (
            <span className="stk-hand-empty" style={{ left: layout.hand.centre, top: layout.hand.middle }}>no variable in use</span>
          )}
          {layout.hand?.labels.map((l) => <span key={l.name} className="stk-hand-label" style={{ left: l.x, top: l.y }}>{l.name}</span>)}

          {layout.blocks.map((b) => <QueueRow key={b.key} block={b} layout={layout} capacity={state.capacity} />)}

          <AnimatePresence initial={false}>
            {layout.elements.map((el) => (
              <motion.div
                key={`${scope}-${el.id}`}
                className={`stk-el que-el is-${state.status[el.id] ?? 'default'}${el.priority === undefined ? '' : ' has-priority'}`}
                data-where={el.where}
                data-index={el.index}
                initial={{ x: el.x, y: el.y - 26, opacity: 0 }}
                animate={{ x: el.x, y: el.y, opacity: 1 }}
                exit={{ y: el.y - 26, opacity: 0, transition: { duration: 0.3 } }}
                transition={move}
              >
                {el.priority === undefined ? el.value : <Ranked el={el} />}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {state.queues[0].bothEnds && <OrderLine queue={state.queues[0]} />}
    </div>
  );
}
