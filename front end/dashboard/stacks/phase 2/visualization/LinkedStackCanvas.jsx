import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAttachedLinks } from '../../../linklist/shared/visualization/attachedLinks.js';
import { move, useCompact } from '../../phase 1/visualization/StackCanvas.jsx';
import { METRICS, TITLE_H, describeLinked, layoutLinked } from './layout.js';

/*
 * Draws one execution state of the linked stack: nodes with a value and a next cell, the
 * links between them, TOP and the other node pointers. Everything comes from the state, so
 * stepping backwards and forwards always shows exactly that step. Only the nodes move by
 * themselves; links are kept on them (attachedLinks.js).
 */
const path = ([x, y, ...c]) => `M ${x} ${y} C ${c.join(' ')}`;
const bar = ([, , , , , , x, y]) => `M ${x - 6} ${y} L ${x + 6} ${y}`;
const HEADS = [['link', 'lst-head'], ['changed', 'lst-head is-changed']];

function Column({ column: c, chipW }) {
  return (
    <div className={`stk-tower is-${c.key}${c.created ? '' : ' is-absent'}`} data-tower={c.key}>
      <p className="stk-tower__title" style={{ left: c.x, top: c.y - TITLE_H }}><strong>{c.label}</strong> <span>{c.note}</span></p>
      {c.nullAt && <span className="lst-null lst-null--top" style={{ left: c.nullAt.x, top: c.nullAt.y }}>NULL</span>}
      {c.chip && (
        <motion.span className="stk-top-anchor" initial={false} animate={{ x: c.chip.x, y: c.chip.y }} transition={move}>
          <span className={`stk-top${c.topChanged ? ' is-changed' : ''}`} data-top={c.top ?? 'null'} style={{ width: chipW - 4 }}>TOP</span>
        </motion.span>
      )}
    </div>
  );
}

export default function LinkedStackCanvas({ state, scope }) {
  const m = useCompact() ? METRICS.compact : METRICS.regular;
  const layout = useMemo(() => layoutLinked(state, m), [state, m]);
  const { hand } = layout;
  const keyOf = (id) => `${scope}-${id}`;
  const nodeKeys = new Map(layout.nodes.map((n) => [n.node, keyOf(n.id)]));
  const attached = useAttachedLinks(
    // An element keeps its identity between a node and a variable, so held ones are included
    [...layout.nodes, ...layout.held].map((el) => ({ key: keyOf(el.id), x: el.x, y: el.y })),
    layout.links.flatMap((l) => {
      const ends = { from: nodeKeys.get(l.from), to: nodeKeys.get(l.to) };
      const link = { key: keyOf(l.id), d: path(l.points), ...ends };
      return l.kind === 'null' ? [link, { key: `bar-${l.id}`, d: bar(l.points), ...ends }, { key: `label-${l.id}`, ...ends }] : [link];
    }),
    22,
  );
  const appear = (el) => ({
    initial: { opacity: 0 },
    style: attached.at(keyOf(el.id)),
    animate: { x: el.x, y: el.y, opacity: 1 },
    exit: { opacity: 0, transition: { duration: 0.25 } },
    transition: move,
  });

  return (
    <div className="stk-stage" tabIndex={0} aria-label="Linked stack diagram">
      <p className="stk-sr">{describeLinked(state)}</p>
      <p className={`lst-status${state.pending ? ' is-pending' : ''}`} data-pending={state.pending} aria-hidden="true">
        {state.pending ? 'Update in progress' : 'Valid stack'}
      </p>
      <div
        className="stk-plane"
        style={{ width: layout.width, height: layout.height, '--slot-h': `${layout.nodeH}px`, '--slot-w': `${layout.nodeW}px`, '--next-w': `${layout.nextW}px` }}
        aria-hidden="true"
      >
        {hand && hand.labels.length === 0 && (
          <span className="stk-hand-empty" style={{ left: hand.centre, top: hand.middle }}>no variable in use</span>
        )}
        {hand?.labels.map((l) => <span key={l.name} className="stk-hand-label" style={{ left: l.x, top: l.y }}>{l.name}</span>)}

        {layout.columns.map((c) => <Column key={c.key} column={c} chipW={m.chipW} />)}

        <AnimatePresence initial={false} onExitComplete={attached.prune}>
          {layout.nodes.map((n) => (
            <motion.div
              key={keyOf(n.id)}
              className={`stk-el lst-node is-${state.status[n.id] ?? 'default'}${n.isTop ? ' is-top' : ''}${n.where === 'loose' ? ' is-loose' : ''}`}
              data-where={n.where}
              data-node={n.node}
              data-next={String(n.next)}
              {...appear(n)}
            >
              <span className="lst-node__value">{n.value}</span>
              <span className="lst-node__next">{n.next === '?' ? '?' : '•'}</span>
            </motion.div>
          ))}
          {layout.held.map((el) => (
            <motion.div key={keyOf(el.id)} className={`stk-el lst-held is-${state.status[el.id] ?? 'default'}`} data-where="held" {...appear(el)}>
              <span className="lst-node__value">{el.value}</span>
            </motion.div>
          ))}
        </AnimatePresence>

        <svg className="lst-links" width={layout.width} height={layout.height}>
          <defs>
            {HEADS.map(([id, cls]) => (
              <marker key={id} id={`lst-${id}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" className={cls} />
              </marker>
            ))}
          </defs>
          {layout.links.map((l) => (
            <path
              key={keyOf(l.id)}
              ref={attached.ref(keyOf(l.id))}
              d={path(l.points)}
              className={`lst-link is-${l.kind}${l.changed ? ' is-changed' : ''}`}
              data-from={l.from}
              data-to={String(l.to)}
              markerEnd={l.kind === 'null' ? undefined : `url(#lst-${l.changed ? 'changed' : 'link'})`}
            />
          ))}
          {layout.links.filter((l) => l.kind === 'null').map((l) => (
            <path key={keyOf(`bar-${l.id}`)} ref={attached.ref(`bar-${l.id}`)} d={bar(l.points)} className={`lst-link${l.changed ? ' is-changed' : ''}`} />
          ))}
        </svg>
        {layout.links.filter((l) => l.label).map((l) => (
          <span key={l.id} ref={attached.ref(`label-${l.id}`)} className={`lst-null${l.changed ? ' is-changed' : ''}`} style={{ left: l.label.x, top: l.label.y }}>NULL</span>
        ))}

        {layout.pointers.map((p) => (
          <motion.span key={p.name} className="stk-top-anchor" initial={false} animate={{ x: p.x, y: p.y }} transition={move}>
            <span className={`lst-pointer is-${p.side}`} data-pointer={p.name} data-node={p.node} style={p.side === 'left' ? { width: m.chipW - 4 } : undefined}>{p.name}</span>
          </motion.span>
        ))}
      </div>
    </div>
  );
}
