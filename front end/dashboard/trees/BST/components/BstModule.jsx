import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import {
  ArrowDownNarrowWide, ArrowDownToLine, ArrowDownWideNarrow, ArrowUpToLine, CornerDownLeft, CornerDownRight, KeyRound, Leaf, ListTree, MoveDownLeft, MoveDownRight, Rows3, Search, Sprout, Target, Trash2, Waypoints,
} from 'lucide-react';
import StackWorkspace from '../../../stacks/phase 1/components/StackWorkspace.jsx';
import { TREE_OPERATIONS, treePath } from '../../shared/treeTypes.js';
import { OPERATIONS } from '../bstCatalog.js';
import { MAX_NODES, fitInput, randomInput } from '../operations/inputs.js';
import { validateTreeInput } from '../operations/validation.js';
import { BST_VIEW } from '../visualization/bstView.jsx';

const ICONS = {
  inorder: Waypoints, preorder: ArrowDownToLine, postorder: ArrowUpToLine, levelOrder: Rows3,
  search: Search, minimum: MoveDownLeft, maximum: MoveDownRight,
  bstSort: ListTree, ascending: ArrowDownNarrowWide, descending: ArrowDownWideNarrow,
  root: ArrowUpToLine, left: CornerDownLeft, right: CornerDownRight, empty: Sprout,
  leaf: Leaf, one: Waypoints, two: ListTree,
};
const HINT = 'An integer from -999 to 999.';
const FIELD_UI = {
  target: { id: 'bst-target', label: 'Key to search for', Icon: Target, hint: HINT },
  key: { id: 'bst-key', label: 'Key', Icon: KeyRound, hint: HINT },
  parent: { id: 'bst-parent', label: 'Parent', Icon: ListTree, hint: 'The key of a node in the tree.' },
};

const inputOf = ({ values, ...params }) => ({ values, params });

/* When a technique is chosen: keep the tree, and let key and parent fit. If the tree cannot be used,
   go back to the last generated one, or load the example of the technique. */
function inputFor(operation, variant, active, original) {
  const fitted = fitInput(operation, variant, active);
  if (fitted !== undefined) return fitted;
  const last = fitInput(operation, variant, original);
  return last === null ? original : last ?? inputOf(OPERATIONS[operation].variants[variant].example);
}

/* The shared stack/queue workspace, set up for the binary search tree. */
const TYPE = {
  key: 'bst',
  eyebrow: 'Trees · Phase 1',
  name: 'binary search tree',
  operations: OPERATIONS,
  view: BST_VIEW,
  icons: ICONS,
  fieldUi: FIELD_UI,
  terms: { item: 'key', items: 'keys', position: 'position', structure: 'tree', Structure: 'Tree' },
  maxItems: MAX_NODES,
  validate: validateTreeInput,
  inputFor,
  random: (operation, params, variant) => randomInput(operation, variant),
  randomHelp: 'Creates a tree from 6 to 10 different keys between 1 and 99 in random order.',
  badges: ({ key, parent, target }, variant) => ({
    traversal: { inorder: 'left · node · right', preorder: 'node · left · right', postorder: 'left · right · node', levelOrder: 'level by level' }[variant],
    searching: { search: `find ${target}`, minimum: 'smallest key', maximum: 'largest key' }[variant],
    sorting: variant === 'descending' ? 'descending' : 'ascending',
    insertion: { root: `${key} as the root`, left: `${key} left of ${parent}`, right: `${key} right of ${parent}`, empty: `${key} as the first node` }[variant],
    deletion: variant === 'root' ? 'delete the root' : `delete ${key}`,
  }),
  inputNote: (operation) => (operation === 'sorting'
    ? 'BST Sort inserts these values one by one. The other two techniques first build the tree from them.'
    : 'The keys are inserted in this order, so the order decides the shape of the tree. Every key must be different. An empty tree is allowed.'),
};

function OperationRoute({ onOpenSidebar }) {
  const { operation } = useParams();
  if (!TREE_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={treePath()} replace />;
  return <StackWorkspace key={operation} operation={operation} type={TYPE} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/trees/bst/:operation. Anything unknown opens the traversal. */
export default function BstModule({ onOpenSidebar }) {
  return (
    <Routes>
      <Route path=":operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={treePath()} replace />} />
    </Routes>
  );
}
