import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAttachedLinks } from './attachedLinks.js';
import { METRICS, layoutList, spanOf } from './layout.js';

/*
 * Draws one execution state of a linked list: nodes as [data | next] boxes (doubly:
 * [prev | data | next]), next pointers as arrows (doubly: next arrows above, prev arrows
 * below; circular: a closing link under the row, from the last node back to the first, and in
 * a doubly ring a second one from the first node's prev to the last),
 * pointer variables as labels above the nodes they point to, and a null marker
 * for pointers that are null. Everything is computed from the state, so
 * stepping backwards and forwards always shows exactly that step.
 *
 * Only the nodes move by themselves; arrows are kept on them (attachedLinks.js).
 * Moves are eased tweens (see Phase 3's SortArray: interrupted spring layout animations
 * can throw in framer-motion 15). Long lists scroll sideways inside the stage, and the
 * stage follows the nodes the current step is working on.
 */
const ease = [0.22, 1, 0.36, 1];
const move = { type: 'tween', duration: 0.38, ease };
const linkExit = { duration: 0.15 }; // gone before the node it belongs to (0.3)

const POINTER_TONES = {
  head: 'head', sortedHead: 'head', merged: 'head', left: 'head', right: 'head',
  cur: 'cur', pos: 'cur', a: 'cur', b: 'cur', slow: 'cur', fast: 'cur',
  prev: 'prev', minPrev: 'prev', maxPrev: 'prev', tail: 'prev', sortedTail: 'prev',
  nxt: 'next', nextNode: 'next', rest: 'next', first: 'next',
  newNode: 'new', pick: 'new', minNode: 'select', maxNode: 'select',
  temp: 'del', last: 'del', target: 'del',
  end: 'end',
};

function useCompact() {
  const query = '(max-width: 639.98px)';
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setCompact(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return compact;
}

function describeList(state) {
  const byId = new Map(state.nodes.map((n) => [n.id, n]));
  const head = state.rows?.[0]?.starts?.[0] ?? null;
  const out = [];
  for (let id = head; id && out.length <= state.nodes.length; id = byId.get(id)?.next) out.push(byId.get(id).data);
  const pointers = state.pointers.map((p) => `${p.name} → ${p.node ? byId.get(p.node)?.data : 'null'}`).join(', ');
  if (state.circular) {
    // One full round from the first node; the words say whether the walk really came back to it.
    const ids = [];
    for (let id = head; id && !ids.includes(id); id = byId.get(id)?.next) ids.push(id);
    const closed = ids.length > 0 && byId.get(ids[ids.length - 1]).next === head;
    const text = ids.length ? `${ids.map((id) => byId.get(id).data).join(' → ')} → ${closed ? `back to ${byId.get(head).data}` : 'ring not closed yet'}` : 'empty (head and tail are null)';
    let rev = '';
    if (state.doubly && ids.length) {
      const last = state.pointers.find((p) => p.name === 'tail')?.node ?? byId.get(head).prev;
      const seen = [];
      for (let id = last; id && !seen.includes(id); id = byId.get(id)?.prev) seen.push(id);
      rev = ` Backward along prev: ${seen.map((id) => byId.get(id).data).join(' → ')} → ${byId.get(seen[seen.length - 1]).prev === last ? `back to ${byId.get(last).data}` : 'ring not closed yet'}.`;
    }
    return `Circular list: ${text}.${rev} ${pointers ? `Pointers: ${pointers}.` : ''}`;
  }
  let back = '';
  if (state.doubly) {
    const tail = state.pointers.find((p) => p.name === 'tail')?.node ?? null;
    const rev = [];
    for (let id = tail; id && rev.length <= state.nodes.length; id = byId.get(id)?.prev) rev.push(byId.get(id).data);
    back = ` Backward from tail along prev: ${rev.length ? `${rev.join(' → ')} → null` : 'null'}.`;
  }
  return `List: ${out.length ? `${out.join(' → ')} → null` : 'empty (head is null)'}.${back} ${pointers ? `Pointers: ${pointers}.` : ''}`;
}

export default function ListCanvas({ state, scope }) {
  const compact = useCompact();
  const m = state.doubly ? (compact ? METRICS.doublyCompact : METRICS.doubly) : (compact ? METRICS.compact : METRICS.regular);
  const layout = useMemo(() => layoutList(state, m), [state, m]);
  const stageRef = useRef(null);
  const changed = new Set(state.changedPointers ?? []);
  const nodeKey = (id) => `${scope}-${id}`;
  // A link in the lane has its own key: it fades in instead of turning into a straight arrow.
  const linkKey = (a) => (a.lane ? `lane-${a.from}` : a.from);
  const prevKey = (a) => (a.lane ? `p-lane-${a.from}` : `p-${a.from}`);
  const linkOf = (key) => (a) => ({ key: key(a), d: a.d, from: nodeKey(a.from), to: nodeKey(a.to) });
  const attached = useAttachedLinks(
    layout.nodes.map((n) => ({ key: nodeKey(n.id), x: n.x, y: n.y })),
    [...layout.arrows.map(linkOf(linkKey)), ...layout.prevArrows.map(linkOf(prevKey))],
    14,
  );

  // Follow the nodes the step is working on when the list is wider than the stage.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || stage.scrollWidth <= stage.clientWidth + 1) return;
    const span = spanOf(layout, state.focus ?? [], m);
    if (!span) return;
    const view = { left: stage.scrollLeft, right: stage.scrollLeft + stage.clientWidth };
    if (span.left >= view.left && span.right <= view.right) return;
    const width = span.right - span.left;
    const left = width >= stage.clientWidth ? span.left : span.left - (stage.clientWidth - width) / 2;
    stage.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [layout, state.focus, m]);

  return (
    <div className="ll-stage" ref={stageRef} tabIndex={0} aria-label="Linked list diagram (scrolls sideways for long lists)">
      <p className="ll-sr">{describeList(state)}</p>
      <div className="ll-plane" style={{ width: layout.width, height: layout.height }} aria-hidden="true">
        <svg className="ll-links" width={layout.width} height={layout.height}>
          <defs>
            {['base', 'changed', 'followed', ...(state.doubly ? ['prev'] : []), ...(state.circular ? ['ring'] : []), ...(state.circular && state.doubly ? ['ring-prev'] : [])].map((tone) => (
              <marker key={tone} id={`ll-arrow-${scope}-${tone}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" className={`ll-arrowhead is-${tone}`} />
              </marker>
            ))}
          </defs>
          <AnimatePresence initial={false}>
            {layout.arrows.map((a) => {
              const tone = state.links?.[a.from] ?? 'base';
              return (
                <motion.path
                  key={linkKey(a)}
                  ref={attached.ref(linkKey(a))}
                  d={a.d}
                  data-from={a.from}
                  data-to={a.to}
                  className={`ll-link${a.ring ? ' ll-link--ring' : ''} is-${tone}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: linkExit }}
                  transition={move}
                  markerEnd={`url(#ll-arrow-${scope}-${a.ring && tone === 'base' ? 'ring' : tone})`}
                />
              );
            })}
            {layout.prevArrows.map((a) => {
              const tone = state.prevLinks?.[a.from] ?? 'base';
              return (
                <motion.path
                  key={prevKey(a)}
                  ref={attached.ref(prevKey(a))}
                  d={a.d}
                  data-from={a.from}
                  data-to={a.to}
                  className={`ll-link ll-link--prev${a.ring ? ' ll-link--ring-prev' : ''} is-${tone}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: linkExit }}
                  transition={move}
                  markerEnd={`url(#ll-arrow-${scope}-${tone !== 'base' ? tone : a.ring ? 'ring-prev' : 'prev'})`}
                />
              );
            })}
          </AnimatePresence>
        </svg>

        {layout.rows.map((r, i) => r.label && (
          <span key={`row-${i}`} className={`ll-row-label${r.detached ? ' is-detached' : ''}`} style={{ left: r.x, top: r.y }}>{r.label}</span>
        ))}

        <AnimatePresence initial={false} onExitComplete={attached.prune}>
          {layout.nodes.map((n) => {
            const status = state.status?.[n.id] ?? 'default';
            return (
              <motion.div
                key={nodeKey(n.id)}
                data-node={n.id}
                className={`ll-node is-${status}${state.doubly ? ' is-doubly' : ''}${state.links?.[n.id] === 'changed' ? ' has-changed-link' : ''}${state.prevLinks?.[n.id] === 'changed' ? ' has-changed-prev' : ''}`}
                style={{ ...attached.at(nodeKey(n.id)), width: m.nodeW, height: m.nodeH, '--data-w': `${m.dataW}px`, ...(state.doubly ? { '--prev-w': `${m.prevW}px` } : {}) }}
                initial={{ opacity: 0 }}
                animate={{ x: n.x, y: n.y, opacity: 1 }}
                exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.3 } }}
                transition={move}
              >
                {state.doubly && (
                  <span className="ll-node__prev">{n.prev ? <span className="ll-node__dot" /> : <span className="ll-node__null">null</span>}</span>
                )}
                <span className="ll-node__data">{n.data}</span>
                <span className="ll-node__next">{n.next ? <span className="ll-node__dot" /> : <span className="ll-node__null">null</span>}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {layout.nullMarker && (
          <div className="ll-null" style={{ left: layout.nullMarker.x, top: layout.nullMarker.y, width: layout.nullMarker.w, height: m.nodeH }}>null</div>
        )}

        {layout.ringLabels.map((l) => (
          <span key={l.key} className={`ll-ring-label${l.back ? ' is-back' : ''}${l.start ? ' is-start' : ''}`} style={{ left: l.x, top: l.y }}>{l.text}</span>
        ))}

        {layout.positions.map((p) => (
          <span key={`pos-${p.i}`} className="ll-pos" style={{ left: p.x, top: p.y }}>{p.i}</span>
        ))}

        {layout.chips.map((c) => (
          // The anchor moves; the label is centred on it by CSS (framer owns the anchor's transform).
          <motion.span key={c.name} className="ll-chip-anchor" initial={false} animate={{ x: c.x, y: c.y }} transition={move}>
            <span className={`ll-chip is-${(state.doubly || state.circular) && c.name === 'tail' ? 'head' : POINTER_TONES[c.name] ?? 'cur'}${changed.has(c.name) ? ' is-changed' : ''}`} style={{ height: m.chipH - 3 }}>
              {c.name}
            </span>
          </motion.span>
        ))}
      </div>
    </div>
  );
}
