import ListTypeOverlay from '../../../linklist/shared/components/ListTypeOverlay.jsx';
import { QUEUE_TYPES } from '../queueTypes.js';
import '../styles/picker.css';

/* What sets each type apart: straight or wrapping slots, priorities, and which ends are open. */
const SHAPES = {
  linear: {},
  circular: { ring: true },
  priority: { numbers: ['1', '2', '3', '4'] },
  deque: { both: true },
  'circular-deque': { both: true, ring: true },
};

/* Four array slots with arrows at the open ends. Uses the picker's own diagram classes. */
function QueueDiagram({ id }) {
  const shape = SHAPES[id];
  const marker = `que-dg-arrow-${id}`;
  const y = shape.ring ? 9 : 15;
  const mid = y + 10;
  const arrow = (d) => <path d={d} className="ll-dg-link" markerEnd={`url(#${marker})`} />;
  return (
    <svg className="ll-type__diagram" viewBox="0 0 150 50" aria-hidden="true">
      <defs>
        <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ll-dg-head" />
        </marker>
      </defs>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={29 + i * 23} y={y} width="21" height="20" rx="4" className="ll-dg-node" />
          {shape.numbers && <text x={39.5 + i * 23} y={mid + 3.5} textAnchor="middle" className="ll-dg-null">{shape.numbers[i]}</text>}
        </g>
      ))}
      {shape.both ? (
        <>
          {arrow(`M 25 ${mid - 5} L 4 ${mid - 5}`)}
          {arrow(`M 4 ${mid + 5} L 25 ${mid + 5}`)}
          {arrow(`M 146 ${mid - 5} L 124 ${mid - 5}`)}
          {arrow(`M 124 ${mid + 5} L 146 ${mid + 5}`)}
        </>
      ) : (
        <>
          {arrow(`M 25 ${mid} L 4 ${mid}`)}
          {arrow(`M 146 ${mid} L 124 ${mid}`)}
        </>
      )}
      {shape.ring && <path d={`M 109 ${y + 22} C 109 49, 39 49, 39 ${y + 23}`} className="ll-dg-link is-ring" markerEnd={`url(#${marker})`} />}
    </svg>
  );
}

const TEXTS = {
  name: 'queue',
  eyebrow: 'Queue',
  title: 'Choose a queue type',
  description: 'The five types differ in where elements enter and leave, and in which one leaves first.',
};

/* The Linked List type picker with the queue types in it. */
export default function QueuePicker(props) {
  return <ListTypeOverlay {...props} types={QUEUE_TYPES} texts={TEXTS} Diagram={QueueDiagram} className="que-overlay" />;
}
