import ListTypeOverlay from '../../linklist/shared/components/ListTypeOverlay.jsx';
import { HASH_TYPES } from '../hashTypes.js';
import '../styles/picker.css';

/* Four slots; a collision continues in a chain, in the next slot, or further ahead. Uses the picker's own diagram classes. */
function HashDiagram({ id }) {
  const marker = `hsh-dg-arrow-${id}`;
  const slot = (i) => 1 + i * 12;
  const jump = id === 'linear' ? [1, 2] : [1, 3];
  return (
    <svg className="ll-type__diagram" viewBox="0 0 150 50" aria-hidden="true">
      <defs>
        <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ll-dg-head" />
        </marker>
      </defs>
      {[0, 1, 2, 3].map((i) => <rect key={i} x="30" y={slot(i)} width="30" height="11" rx="2.5" className="ll-dg-node" />)}
      <path d={`M 6 ${slot(1) + 5.5} L 28 ${slot(1) + 5.5}`} className="ll-dg-link" markerEnd={`url(#${marker})`} />
      {id === 'chaining' ? [0, 1].map((k) => (
        <g key={k}>
          <path d={`M ${61 + k * 41} ${slot(1) + 5.5} L ${72 + k * 41} ${slot(1) + 5.5}`} className="ll-dg-link" markerEnd={`url(#${marker})`} />
          <rect x={74 + k * 41} y={slot(1)} width="27" height="11" rx="2.5" className="ll-dg-node" />
        </g>
      )) : (
        <path d={`M 61 ${slot(jump[0]) + 5.5} C 84 ${slot(jump[0]) + 5.5}, 84 ${slot(jump[1]) + 5.5}, 63 ${slot(jump[1]) + 5.5}`} className="ll-dg-link" markerEnd={`url(#${marker})`} />
      )}
    </svg>
  );
}

const TEXTS = {
  name: 'hash table',
  eyebrow: 'Hash Table',
  title: 'Choose a collision-resolution technique',
  description: 'All three use the same hash function. They differ in what happens when two keys get the same index.',
};

/* The Linked List type picker with the three techniques in it. */
export default function HashPicker(props) {
  return <ListTypeOverlay {...props} types={HASH_TYPES} texts={TEXTS} Diagram={HashDiagram} className="hsh-overlay" />;
}
