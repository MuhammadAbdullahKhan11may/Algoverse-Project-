import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { move, useCompact } from '../../../stacks/phase 1/visualization/StackCanvas.jsx';
import { Strip } from '../../BST/visualization/TreeCanvas.jsx';
import { KINDS } from '../structures/heap.js';
import { METRICS, describeHeap, edgePath, focusOf, labelsOf, treeLayout } from './layout.js';

/*
 * Draws one execution state twice: as a complete tree and as the array that really stores it. Both
 * read the same cells, and an element has the same id in both, so they cannot differ. The places
 * and lines are fixed; the values move.
 */

/* Scrolls the box, never the page, until x is visible. */
function useInView(box, x, step) {
  useEffect(() => {
    const el = box.current;
    if (!el || x === undefined) return;
    const room = 48;
    const out = x - room < el.scrollLeft || x + room > el.scrollLeft + el.clientWidth;
    // When it is in view, stay: this also stops a scroll that is still going to an earlier place.
    el.scrollTo({ left: out ? x - el.clientWidth / 2 : el.scrollLeft, behavior: out ? 'smooth' : 'instant' });
  }, [box, x, step]);
}

/* The values, each at its present place. */
function Values({ state, scope, places, className }) {
  return (
    <AnimatePresence initial={false}>
      {state.cells.map((c, i) => c && (
        <motion.span
          key={`${scope}-${c.id}`}
          className="hp-value"
          data-index={i}
          data-id={c.id}
          data-key={c.key}
          initial={{ x: places[i].x, y: places[i].y - 18, opacity: 0 }}
          animate={{ x: places[i].x, y: places[i].y, opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          transition={move}
        >
          <span className={`stk-el ${className} is-${state.status[c.id] ?? 'default'}`}>{c.key}</span>
        </motion.span>
      ))}
    </AnimatePresence>
  );
}

function HeapTree({ state, scope, m }) {
  const box = useRef(null);
  const { places, width, height } = useMemo(() => treeLayout(state, m), [state, m]);
  const { size, sortedFrom, cells } = state;
  useInView(box, places[focusOf(state)]?.x, state.step);
  const compared = new Set(state.edges);
  const broken = new Set(state.broken);
  return (
    <div className="stk-stage hp-stage" ref={box} tabIndex={0} aria-label="Heap as a tree (scrolls inside its box when it is large)">
      <div className="stk-plane hp-tree" style={{ width, height, '--node': `${m.r * 2}px` }} aria-hidden="true">
        <svg className="bst-edges" width={width} height={height}>
          {places.slice(1, size).map((_, k) => (
            <path key={k + 1} d={edgePath(places, k + 1, m.r)} data-child={k + 1} className={`hp-edge${compared.has(k + 1) ? ' is-compared' : ''}${broken.has(k + 1) ? ' is-broken' : ''}`} />
          ))}
        </svg>
        {places.map((p, i) => cells[i] && (
          <span key={i} className={`hp-place${sortedFrom !== null && i >= sortedFrom ? ' is-out' : ''}`} data-place={i} style={{ left: p.x, top: p.y }}>
            <span className="hp-index">{i}</span>
          </span>
        ))}
        <Values state={state} scope={scope} places={places} className="hp-circle" />
        {labelsOf(state).map(({ index, text }) => (
          <span key={index} className={`bst-pointer is-${index && index % 2 ? 'left' : 'right'}`} data-pointer={text} data-at={index} style={{ left: places[index].x + (index && index % 2 ? 6 : -6), top: places[index].y - m.r - 11 }}>{text}</span>
        ))}
        {!cells.some(Boolean) && <span className="bst-nothing">size = 0<small>The heap is empty</small></span>}
      </div>
      <p className="stk-sr">{describeHeap(state)}</p>
    </div>
  );
}

function HeapArray({ state, scope, m }) {
  const box = useRef(null);
  const { room, size, sortedFrom, cells, building } = state;
  const count = Math.max(room.cells, 1);
  const left = (i) => m.arrayPad + i * m.cell;
  const places = useMemo(() => Array.from({ length: count }, (_, i) => ({ x: m.arrayPad + (i + 0.5) * m.cell, y: 20 + m.box / 2 })), [count, m]);
  const used = cells.findLastIndex(Boolean) + 1;
  useInView(box, places[focusOf(state)]?.x, state.step);
  return (
    <div className="stk-stage hp-stage" ref={box} tabIndex={0} aria-label="Heap as an array (scrolls inside its box when it is large)">
      <div className="stk-plane hp-array" style={{ width: m.arrayPad * 2 + count * m.cell, '--node': `${m.cell - 6}px`, '--box': `${m.box}px` }} aria-hidden="true">
        {places.map((p, i) => (
          <span key={i} className={`hp-cell${cells[i] ? '' : ' is-free'}${sortedFrom !== null && i >= sortedFrom ? ' is-out' : ''}`} data-cell={i} style={{ left: left(i), width: m.cell }}>
            <span className="hp-index">{i}</span>
          </span>
        ))}
        <Values state={state} scope={scope} places={places} className="hp-box" />
        {labelsOf(state).map(({ index, text }) => <span key={index} className="bst-pointer hp-array__pointer" data-pointer={text} data-at={index} style={{ left: places[index].x }}>{text}</span>)}
        {size > 0 && <span className="hp-region" data-region="heap" data-to={size - 1} style={{ left: left(0) + 3, width: size * m.cell - 6 }}>{building ? 'array' : 'heap'}</span>}
        {sortedFrom !== null && sortedFrom < used && <span className="hp-region is-sorted" data-region="sorted" data-from={sortedFrom} style={{ left: left(sortedFrom) + 3, width: (used - sortedFrom) * m.cell - 6 }}>sorted</span>}
      </div>
    </div>
  );
}

const validity = ({ broken, building, sortedFrom, size, kind }) => {
  const { name } = KINDS[kind];
  if (building) return [`Not a ${name} yet`, 'is-pending'];
  if (broken.length) return [`Restoring the ${name}`, 'is-pending'];
  return [size || sortedFrom === null ? `Valid ${name}` : 'All values sorted', ''];
};

export default function HeapCanvas({ state, scope }) {
  const m = useCompact() ? METRICS.compact : METRICS.regular;
  const [text, tone] = validity(state);
  return (
    <div className="bst-canvas hp-canvas">
      <div className="bst-head">
        <span className="hp-kind" data-kind={state.kind}><strong>{KINDS[state.kind].label}</strong> {state.kind === 'max' ? 'parent ≥ children' : 'parent ≤ children'}</span>
        <span className={`bst-valid ${tone}`} data-valid={!state.broken.length && !state.building}>{text}</span>
      </div>
      <p className="hp-caption"><strong>Tree</strong> small numbers are the array indices</p>
      <HeapTree state={state} scope={scope} m={m} />
      <p className="hp-caption">
        <strong>Array</strong> the same elements, as they are stored
        <span className="hp-removed" aria-live="polite">
          {state.removed && <>{state.removed.label} <span className={`stk-el bst-chip is-${state.removed.label === 'removed' ? 'deleting' : 'new'}`} data-removed={state.removed.key}>{state.removed.key}</span></>}
        </span>
      </p>
      <HeapArray state={state} scope={scope} m={m} />
      {state.strips.map((s) => <Strip key={s.id} strip={s} />)}
    </div>
  );
}
