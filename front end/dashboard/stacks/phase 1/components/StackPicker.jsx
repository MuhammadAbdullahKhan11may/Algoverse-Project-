import ListTypeOverlay from '../../../linklist/shared/components/ListTypeOverlay.jsx';
import { STACK_TYPES } from '../stackTypes.js';

/* A small stack of three: array slots with one free place, or linked nodes. Uses the picker's own diagram classes. */
function StackDiagram({ id }) {
  const linked = id === 'linked-list';
  const marker = `stk-dg-arrow-${id}`;
  const ys = linked ? [1, 19, 37] : [13, 25, 37];
  return (
    <svg className="ll-type__diagram" viewBox="0 0 150 50" aria-hidden="true">
      <defs>
        <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ll-dg-head" />
        </marker>
      </defs>
      <text x="2" y={ys[0] + 9} className="ll-dg-null">top</text>
      <path d={`M 22 ${ys[0] + 6} L 46 ${ys[0] + 6}`} className="ll-dg-link" markerEnd={`url(#${marker})`} />
      {!linked && <path d="M 49 1 L 49 49 L 101 49 L 101 1" className="ll-dg-link" />}
      {ys.map((y) => <rect key={y} x="52" y={y} width="46" height="10" rx="2.5" className="ll-dg-node" />)}
      {linked && [0, 1].map((i) => <path key={i} d={`M 75 ${ys[i] + 10} L 75 ${ys[i + 1] - 1}`} className="ll-dg-link" markerEnd={`url(#${marker})`} />)}
    </svg>
  );
}

const TEXTS = {
  name: 'stack',
  eyebrow: 'Stack',
  title: 'Choose a stack type',
  description: 'Both types follow Last In, First Out. They differ in how the elements are stored.',
};

/* The Linked List type picker with the stack types in it. */
export default function StackPicker(props) {
  return <ListTypeOverlay {...props} types={STACK_TYPES} texts={TEXTS} Diagram={StackDiagram} />;
}
