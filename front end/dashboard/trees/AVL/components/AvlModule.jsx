import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import {
  ArrowDownNarrowWide, ArrowDownToLine, ArrowDownWideNarrow, ArrowUpToLine, KeyRound, Leaf, ListTree, MoveDownLeft, MoveDownRight, Plus, RefreshCw, Rows3, Search, Target, Waypoints,
} from 'lucide-react';
import StackWorkspace from '../../../stacks/phase 1/components/StackWorkspace.jsx';
import { validateTreeInput } from '../../BST/operations/validation.js';
import { TREE_OPERATIONS, treePath } from '../../shared/treeTypes.js';
import { OPERATIONS } from '../avlCatalog.js';
import { MAX_NODES, fitInput, randomInput } from '../operations/inputs.js';
import { AVL_VIEW } from '../visualization/avlView.jsx';

const ICONS = {
  inorder: Waypoints, preorder: ArrowDownToLine, postorder: ArrowUpToLine, levelOrder: Rows3,
  search: Search, minimum: MoveDownLeft, maximum: MoveDownRight,
  avlSort: ListTree, ascending: ArrowDownNarrowWide, descending: ArrowDownWideNarrow,
  root: ArrowUpToLine, node: Plus, auto: RefreshCw,
  leaf: Leaf, one: Waypoints, two: ListTree,
};
const HINT = 'An integer from -999 to 999.';
const FIELD_UI = {
  target: { id: 'avl-target', label: 'Key to search for', Icon: Target, hint: HINT },
  key: { id: 'avl-key', label: 'Key', Icon: KeyRound, hint: HINT },
};

const inputOf = ({ values, ...params }) => ({ values, params });

/* As in the BST module: keep the tree when a technique is chosen, or load the example of the technique. */
function inputFor(operation, variant, active, original) {
  const fitted = fitInput(operation, variant, active);
  if (fitted !== undefined) return fitted;
  const last = fitInput(operation, variant, original);
  return last === null ? original : last ?? inputOf(OPERATIONS[operation].variants[variant].example);
}

/* The shared stack/queue workspace, set up for the AVL tree. */
const TYPE = {
  key: 'avl',
  eyebrow: 'Trees · Phase 2',
  name: 'AVL tree',
  operations: OPERATIONS,
  view: AVL_VIEW,
  icons: ICONS,
  fieldUi: FIELD_UI,
  terms: { item: 'key', items: 'keys', position: 'position', structure: 'tree', Structure: 'Tree' },
  maxItems: MAX_NODES,
  validate: validateTreeInput,
  inputFor,
  random: (operation, params, variant) => randomInput(operation, variant),
  randomHelp: 'Creates a tree from 6 to 10 different keys between 1 and 99 in random order.',
  badges: ({ key, target }, variant) => ({
    traversal: { inorder: 'left · node · right', preorder: 'node · left · right', postorder: 'left · right · node', levelOrder: 'level by level' }[variant],
    searching: { search: `find ${target}`, minimum: 'smallest key', maximum: 'largest key' }[variant],
    sorting: variant === 'descending' ? 'descending' : 'ascending',
    insertion: { root: `${key} as the root`, node: `insert ${key}`, auto: 'insert all keys' }[variant],
    deletion: variant === 'root' ? 'delete the root' : `delete ${key}`,
  }),
  inputNote: (operation) => (operation === 'sorting'
    ? 'AVL Tree Sort inserts these values one by one. The other two techniques first build the tree from them.'
    : 'The keys are inserted in this order, and the tree rebalances itself after every one. Every key must be different. An empty tree is allowed.'),
};

function OperationRoute({ onOpenSidebar }) {
  const { operation } = useParams();
  if (!TREE_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={treePath(undefined, 'avl')} replace />;
  return <StackWorkspace key={operation} operation={operation} type={TYPE} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/trees/avl/:operation. Anything unknown opens the traversal. */
export default function AvlModule({ onOpenSidebar }) {
  return (
    <Routes>
      <Route path=":operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={treePath(undefined, 'avl')} replace />} />
    </Routes>
  );
}
