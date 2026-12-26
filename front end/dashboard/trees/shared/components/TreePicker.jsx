import ListTypeOverlay from '../../../linklist/shared/components/ListTypeOverlay.jsx';
import { TREE_TYPES } from '../treeTypes.js';
import '../styles/picker.css';

/* Small trees in the picker's own diagram classes: [x, y] of the nodes, and the edges between them. */
const SHAPES = {
  bst: { nodes: [[62, 7], [36, 25], [92, 25], [20, 43], [54, 43]], edges: [[0, 1], [0, 2], [1, 3], [1, 4]] },
  avl: { nodes: [[70, 7], [40, 25], [100, 25], [24, 43], [56, 43], [116, 43]], edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]] },
  heap: { nodes: [[70, 7], [40, 25], [100, 25], [24, 43], [56, 43], [84, 43], [116, 43]], edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]] },
};
function TreeDiagram({ id }) {
  const { nodes, edges } = SHAPES[id];
  return (
    <svg className="ll-type__diagram" viewBox="0 0 150 50" aria-hidden="true">
      {edges.map(([a, b]) => <path key={`${a}-${b}`} d={`M ${nodes[a].join(' ')} L ${nodes[b].join(' ')}`} className="ll-dg-link" />)}
      {nodes.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="6" className="tree-dg-back" />
          <circle cx={x} cy={y} r="6" className="ll-dg-node" />
        </g>
      ))}
    </svg>
  );
}

const TEXTS = {
  name: 'tree',
  eyebrow: 'Trees',
  title: 'Choose a tree type',
  description: 'All three types are ready: Binary Search Tree, AVL Tree and Heap Tree.',
};

/* The Linked List type picker with the tree types in it. */
export default function TreePicker(props) {
  return <ListTypeOverlay {...props} types={TREE_TYPES} texts={TEXTS} Diagram={TreeDiagram} className="tree-overlay" />;
}
