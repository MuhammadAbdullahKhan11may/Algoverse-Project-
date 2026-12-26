import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAttachedLinks } from '../../../linklist/shared/visualization/attachedLinks.js';
import { move, useCompact } from '../../../stacks/phase 1/visualization/StackCanvas.jsx';
import { METRICS, describeTree, layoutTree } from './layout.js';

/*
 * Draws one execution state: the nodes, the pointers between them, the variables, and the rows
 * below the tree (queue, call stack, output, ...). Everything comes from the state, so stepping
 * backwards shows exactly the earlier step. Only nodes move by themselves; edges are kept on them.
 */
const HEADS = ['link', 'trail', 'changed'];
const quick = { duration: 0.18 };

/* One row of keys. It scrolls inside its box, to the end that just changed. */
export function Strip({ strip }) {
  const box = useRef(null);
  const { items } = strip;
  const at = strip.id === 'queue' ? 0 : items.findIndex((i) => i.status === 'current');
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cell = el.firstElementChild?.children[at < 0 ? items.length - 1 : at];
    el.scrollTo({ left: cell ? cell.offsetLeft - el.clientWidth / 2 : 0, behavior: 'smooth' });
  }, [at, items.length]);
  return (
    <div className="bst-strip" data-strip={strip.id}>
      <p className="bst-strip__title"><strong>{strip.title}</strong>{strip.note && <> {strip.note}</>}</p>
      <div className="bst-strip__box" ref={box} tabIndex={0} role="group" aria-label={`${strip.title}: ${items.map((i) => i.text).join(', ') || strip.empty}`}>
        <ol>
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((i) => (
              <motion.li key={i.id} layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={quick} className={`stk-el bst-chip is-${i.status}`} data-key={i.text}>
                {i.text}
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
        {!items.length && <span className="bst-strip__empty">{strip.empty}</span>}
      </div>
    </div>
  );
}

const validity = ({ pending }) => [pending ? 'Update in progress' : 'Valid BST', pending ? 'is-pending' : ''];

/* metrics, className, badge(state), NodeBody and children (below the diagram) are set by the AVL tree. */
export default function TreeCanvas({ state, scope, metrics = METRICS, className = '', badge = validity, NodeBody, children }) {
  const m = useCompact() ? metrics.compact : metrics.regular;
  const [badgeText, badgeClass] = badge(state);
  const layout = useMemo(() => layoutTree(state, m), [state, m]);
  const { nodes, edges, empty, pointers, root, focus } = layout;
  const stage = useRef(null);
  const keyOf = (id) => `${scope}-${id}`;
  const attached = useAttachedLinks(
    nodes.map((n) => ({ key: keyOf(n.id), x: n.x, y: n.y })),
    edges.map((e) => ({ key: keyOf(e.id), d: e.d, from: keyOf(e.from.id), to: keyOf(e.to.id) })),
    18,
  );

  // Keeps the current node in view inside the box. The page itself never scrolls.
  const fx = focus?.x;
  const fy = focus?.y;
  useEffect(() => {
    const box = stage.current;
    if (!box || fx === undefined) return;
    const room = 48;
    const outX = fx - room < box.scrollLeft || fx + room > box.scrollLeft + box.clientWidth;
    const outY = fy - room < box.scrollTop || fy + room > box.scrollTop + box.clientHeight;
    // When the node is in view, stay: this also stops a scroll that is still going to an earlier node.
    box.scrollTo({ left: outX ? fx - box.clientWidth / 2 : box.scrollLeft, top: outY ? fy - box.clientHeight / 2 : box.scrollTop, behavior: outX || outY ? 'smooth' : 'instant' });
  }, [fx, fy, state.step]);

  return (
    <div className={`bst-canvas ${className}`}>
      <div className="bst-head">
        <span className="bst-head__held" aria-live="polite">
          {state.held && <><span className="stk-el bst-chip is-new" data-held={state.held.key}>{state.held.key}</span> new key, not linked yet</>}
        </span>
        <span className={`bst-valid ${badgeClass}`} data-pending={state.pending}>{badgeText}</span>
      </div>

      <div className="stk-stage bst-stage" ref={stage} tabIndex={0} aria-label="Tree diagram (scrolls inside its box when it is large)">
        <p className="stk-sr">{describeTree(state)}</p>
        <div className="stk-plane" style={{ width: layout.width, height: layout.height, '--node': `${m.r * 2}px` }} aria-hidden="true">
          <svg className="bst-edges" width={layout.width} height={layout.height}>
            <defs>
              {HEADS.map((kind) => (
                <marker key={kind} id={`bst-${kind}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" className={`bst-edge-head is-${kind}`} />
                </marker>
              ))}
            </defs>
            {edges.map((e) => (
              <path
                key={keyOf(e.id)}
                ref={attached.ref(keyOf(e.id))}
                d={e.d}
                className={`bst-edge is-${e.kind}`}
                data-from={e.from.id}
                data-to={e.to.id}
                markerEnd={`url(#bst-${e.kind})`}
              />
            ))}
            {empty && <path d={empty.d} className="bst-edge is-null" />}
          </svg>

          {root ? (
            <motion.span className="stk-top-anchor" initial={false} animate={{ x: root.x, y: root.y - m.r - 4 }} transition={move}>
              <span className={`bst-root${state.changed.includes('root') ? ' is-changed' : ''}`} data-root={root.key}>root</span>
            </motion.span>
          ) : !state.split && (
            <span className={`bst-nothing${state.changed.includes('root') ? ' is-changed' : ''}`} data-root="null">root = null<small>The tree is empty</small></span>
          )}

          <AnimatePresence initial={false} onExitComplete={attached.prune}>
            {nodes.map((n) => (
              <motion.span
                key={keyOf(n.id)}
                className="bst-node"
                data-node={n.id}
                data-key={n.key}
                style={attached.at(keyOf(n.id))}
                initial={{ opacity: 0 }}
                animate={{ x: n.x, y: n.y, opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={move}
              >
                <span className={`stk-el bst-circle is-${state.status[n.id] ?? 'default'}`}>{NodeBody ? <NodeBody node={n} /> : n.key}</span>
              </motion.span>
            ))}
          </AnimatePresence>

          {empty && (
            <span className="bst-null" data-null={empty.from} style={{ left: empty.x, top: empty.y }}>
              null{empty.name && <span className="bst-pointer" data-pointer={empty.name}>{empty.name}</span>}
            </span>
          )}
          {pointers.map((p) => (
            <motion.span key={p.id} className="stk-top-anchor" initial={{ x: p.x, y: p.y, opacity: 0 }} animate={{ x: p.x, y: p.y, opacity: 1 }} transition={move}>
              <span className={`bst-pointer is-${p.side}`} data-pointer={p.text} data-at={p.id}>{p.text}</span>
            </motion.span>
          ))}
        </div>
      </div>

      {children}
      {state.strips.map((s) => <Strip key={s.id} strip={s} />)}
    </div>
  );
}
