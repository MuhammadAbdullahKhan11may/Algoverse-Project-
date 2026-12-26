import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import SortArray from './SortArray.jsx';

const SLOT = 48; // width of one bottom-level slot in SVG units
const LEVEL_H = 66;
const R = 17;
const nodeSpring = { type: 'spring', stiffness: 260, damping: 30 };

/* Position of index k in a complete binary tree with `levels` levels. */
function position(k, width) {
  const depth = Math.floor(Math.log2(k + 1));
  const slot = k - (2 ** depth - 1);
  return { x: ((slot + 0.5) / 2 ** depth) * width, y: depth * LEVEL_H + R + 12 };
}

/*
 * The heap as a binary tree. Positions are fixed per index (so nodes can never
 * overlap); each value is a group keyed by its element id that moves to the
 * position of its current index, so swaps travel along the tree edges.
 */
function HeapTree({ state, scope }) {
  const { array, ids, cells, n, view } = state;
  const levels = Math.floor(Math.log2(n)) + 1;
  const width = Math.max(2 ** (levels - 1) * SLOT, 240);
  const height = levels * LEVEL_H + 8;
  const size = view?.size ?? n;
  const focus = (k) => view && view.parent != null && (k === view.left || k === view.right) && k < size;

  // A 16-20 node tree is wider than a phone screen and scrolls sideways: keep the nodes being
  // compared / swapped / selected in view. Uses their index positions (where the nodes are moving to).
  const boxRef = useRef(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    const busy = cells.flatMap((c, k) => (c === 'comparing' || c === 'swapping' || c === 'selected' ? [k] : []));
    if (!busy.length) return;
    const svg = box.querySelector('svg').getBoundingClientRect();
    const scale = svg.width / width;
    const origin = svg.left - box.getBoundingClientRect().left + box.scrollLeft;
    const xs = busy.map((k) => origin + position(k, width).x * scale);
    const left = Math.min(...xs) - R * scale - 8;
    const right = Math.max(...xs) + R * scale + 8;
    if (left >= box.scrollLeft && right <= box.scrollLeft + box.clientWidth) return;
    const span = right - left;
    box.scrollTo({ left: Math.max(0, span >= box.clientWidth ? left : left - (box.clientWidth - span) / 2), behavior: 'smooth' });
  }, [cells, width]);

  return (
    <div ref={boxRef} className="heap-tree" role="img" aria-label={`Binary heap tree of ${n} nodes, heap size ${size}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`heap-tree__svg heap-tree__svg--l${levels}`}
        preserveAspectRatio="xMidYMin meet"
      >
        {array.map((_, k) => {
          if (k === 0) return null;
          const p = Math.floor((k - 1) / 2);
          const a = position(p, width);
          const b = position(k, width);
          const cls = k >= size ? 'is-cut' : focus(k) && p === view.parent ? 'is-focus' : '';
          return <line key={`e${k}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`heap-edge ${cls}`} />;
        })}
        {array.map((_, k) => {
          const { x, y } = position(k, width);
          return <text key={`i${k}`} x={x} y={y + R + 13} className="heap-index">{k}</text>;
        })}
        {array.map((value, k) => {
          const { x, y } = position(k, width);
          const len = String(value).length;
          return (
            <motion.g
              key={`${scope}-${ids[k]}`}
              initial={false}
              animate={{ x, y }}
              transition={nodeSpring}
              className={`heap-node is-${cells[k]}`}
            >
              <circle r={R} />
              <text className="heap-node__value" dy="0.35em" style={{ fontSize: len >= 4 ? 11 : len === 3 ? 12.5 : 14 }}>{value}</text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

function IndexFormula({ view }) {
  if (!view || view.parent == null) {
    return (
      <p className="heap-formula">
        Index rules (zero-based): parent(i) = ⌊(i − 1) / 2⌋ · left(i) = 2i + 1 · right(i) = 2i + 2
      </p>
    );
  }
  const i = view.parent;
  return (
    <p className="heap-formula">
      For i = <strong>{i}</strong>: left = 2·{i} + 1 = <strong>{view.left}</strong>, right = 2·{i} + 2 = <strong>{view.right}</strong>
      {i > 0 && <>, parent = ⌊({i} − 1) / 2⌋ = <strong>{Math.floor((i - 1) / 2)}</strong></>}
      {view.left >= view.size ? ' · no children inside the heap' : view.right >= view.size ? ' · only the left child is inside the heap' : ''}
    </p>
  );
}

/* Heap Sort: the tree and the array show the same data, side by side, from one state. */
export default function HeapSortVisualization({ state, scope }) {
  const { view } = state;
  const stage = view?.stage;
  const heapName = state.order === 'asc' ? 'max heap' : 'min heap';
  return (
    <div className="sort-view">
      <p className="heap-stage">
        <span className={`sort-chip${stage === 'build' ? ' is-on' : ''}`}>1 · Build the {heapName}</span>
        <span className={`sort-chip${stage === 'extract' ? ' is-on' : ''}`}>2 · Extract the root</span>
        <span className="heap-stage__size">Heap size <strong>{state.phase === 'complete' ? 0 : view?.size ?? state.n}</strong> of {state.n}</span>
      </p>
      <HeapTree state={state} scope={scope} />
      <IndexFormula view={view} />
      <p className="merge-section-title">Array representation <small>(the same data as the tree)</small></p>
      <SortArray state={state} scope={`${scope}-arr`} label="Heap array" />
    </div>
  );
}
