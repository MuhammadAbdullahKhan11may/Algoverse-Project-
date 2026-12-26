import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCompact } from '../../stacks/phase 1/visualization/StackCanvas.jsx';
import { METRICS, badgeSpot, drawGraph, minDistance, toPixels, toPosition } from './geometry.js';

const DRAG_START = 4; // pixels before a press becomes a drag
const NO_ENDS = { from: null, to: null };
const NO_MARKS = { nodes: {}, edges: {}, badges: {} };
const HELP = 'Drag a vertex to move it, or use the arrow keys. Select two vertices to choose the source and destination of a new edge.';
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/*
 * Nodes and edges, both computed from the positions stored in the graph. Dragging changes only
 * those positions, so an edge can never come off its vertices.
 *
 * Algorithms pass `marks` ({ nodes: { id: role }, edges: { id: role }, badges: { id: text } }) to show an
 * execution step, `help` for their own hint, and no onPick: then vertices can only be moved.
 */
export default function GraphCanvas({ graph, ends = NO_ENDS, onPick, onMove, marks = NO_MARKS, help = HELP }) {
  const metrics = useCompact() ? METRICS.compact : METRICS.regular;
  const stage = useRef(null);
  const drag = useRef(null); // { id, start, offset, moved }
  const [dragging, setDragging] = useState(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const measure = () => { if (stage.current.clientWidth) setWidth(stage.current.clientWidth); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  // On touch screens, a drag that starts on a vertex must not scroll the page. React's touch listeners
  // are passive and cannot prevent that, and touch-action on the SVG groups did not stop it in Chrome.
  useEffect(() => {
    const box = stage.current;
    const hold = (event) => { if (event.cancelable && event.target.closest('.gr-node')) event.preventDefault(); };
    box.addEventListener('touchstart', hold, { passive: false });
    return () => box.removeEventListener('touchstart', hold);
  }, []);

  const area = { ...metrics, width };
  const { nodes, edges } = width ? drawGraph(graph, area) : { nodes: [], edges: [] };

  const pointIn = (event) => {
    const box = stage.current.getBoundingClientRect();
    return { x: event.clientX - box.left - stage.current.clientLeft, y: event.clientY - box.top - stage.current.clientTop };
  };
  /* Moves a vertex to a point, unless that is on top of another vertex. Coming apart is always possible. */
  const moveTo = (id, point) => {
    const at = toPosition(point, area);
    const target = toPixels({ x: Math.min(1, Math.max(0, at.x)), y: Math.min(1, Math.max(0, at.y)) }, area);
    const node = nodes.find((n) => n.id === id);
    const distance = (p, n) => Math.hypot(p.x - n.x, p.y - n.y);
    const blocked = nodes.some((n) => n !== node && distance(target, n) < Math.min(minDistance(area), distance(node, n)));
    if (!blocked) onMove(id, at.x, at.y);
  };
  const press = (event, node) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const p = pointIn(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: node.id, start: p, offset: { x: node.x - p.x, y: node.y - p.y }, moved: false };
  };
  const slide = (event) => {
    const now = drag.current;
    if (!now || !event.isPrimary) return;
    const p = pointIn(event);
    if (!now.moved && Math.hypot(p.x - now.start.x, p.y - now.start.y) < DRAG_START) return;
    if (!now.moved) { now.moved = true; setDragging(now.id); }
    moveTo(now.id, { x: p.x + now.offset.x, y: p.y + now.offset.y });
  };
  const release = () => { drag.current = null; setDragging(null); };
  const keyDown = (event, node) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPick?.(node.id);
    } else if (ARROWS[event.key]) {
      event.preventDefault();
      const [dx, dy] = ARROWS[event.key];
      moveTo(node.id, { x: node.x + dx * 12, y: node.y + dy * 12 });
    }
  };
  const edgeRoles = ['', ...new Set(Object.values(marks.edges))]; // one arrowhead per colour
  const roleOf = (id) => (ends.from === id ? 'source' : ends.to === id ? 'destination' : null);

  return (
    <>
      <div className="gr-stage" ref={stage} style={{ height: metrics.height }}>
        <svg width={width} height={metrics.height} role="group" aria-label={`Graph with ${graph.vertices.length} vertices and ${graph.edges.length} edges`}>
          <defs>
            {edgeRoles.map((role) => (
            <marker key={role} id={`gr-arrow${role && `-${role}`}`} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" className={`gr-arrow${role && ` mk-${role}`}`} />
            </marker>
            ))}
          </defs>
          {edges.map((e) => e.d && (
            <path key={e.id} d={e.d} className={`gr-edge${marks.edges[e.id] ? ` mk-${marks.edges[e.id]}` : ''}`} data-from={e.a.label} data-to={e.b.label} markerEnd={graph.directed ? `url(#gr-arrow${marks.edges[e.id] ? `-${marks.edges[e.id]}` : ''})` : undefined} />
          ))}
          {edges.map((e) => e.label && (
            <g key={e.id} className="gr-weight" data-from={e.a.label} data-to={e.b.label} transform={`translate(${e.label.x} ${e.label.y})`}>
              <rect x={-e.label.w / 2} y={-e.label.h / 2} width={e.label.w} height={e.label.h} rx="6" />
              <text dy="0.35em">{e.label.text}</text>
            </g>
          ))}
          {nodes.map((n) => {
            const role = roleOf(n.id);
            const badge = marks.badges[n.id];
            const spot = badge && badgeSpot(n, edges, badge, area);
            return (
              <g
                key={n.id}
                className={`gr-node${role ? ` is-${role}` : ''}${dragging === n.id ? ' is-dragging' : ''}${marks.nodes[n.id] ? ` mk-${marks.nodes[n.id]}` : ''}`}
                data-node={n.label}
                transform={`translate(${n.x} ${n.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={onPick ? Boolean(role) : undefined}
                aria-label={`Vertex ${n.label}${role ? `, ${role} of the new edge` : ''}${badge ? `, ${badge}` : ''}`}
                aria-describedby="gr-canvas-help"
                onPointerDown={(e) => press(e, n)}
                onPointerMove={slide}
                onPointerUp={() => { if (drag.current && !drag.current.moved) onPick?.(n.id); release(); }}
                onPointerCancel={release}
                onClick={(e) => { if (e.detail === 0) onPick?.(n.id); }} // clicks of assistive technology have no pointer events
                onKeyDown={(e) => keyDown(e, n)}
              >
                <circle r={metrics.r} />
                <text dy="0.35em" className={`is-${n.label.length > 3 ? 'long' : n.label.length > 2 ? 'medium' : 'short'}`}>{n.label}</text>
                {badge && <text x={spot.x} y={spot.y} style={{ textAnchor: spot.anchor }} className="gr-node__role gr-node__badge">{badge}</text>}
                {role && <text y={metrics.r + 13} className="gr-node__role">{role === 'source' ? 'from' : 'to'}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="arr-count" id="gr-canvas-help">{help}</p>
    </>
  );
}
