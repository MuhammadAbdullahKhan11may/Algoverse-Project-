import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import {
  ArrowDownNarrowWide, ArrowDownToLine, ArrowDownWideNarrow, ArrowUpFromLine, ArrowUpToLine, ChevronsDown, ChevronsUp, Hammer, Plus, Rows3, Search, Target, Trash2, Waypoints,
} from 'lucide-react';
import StackWorkspace from '../../../stacks/phase 1/components/StackWorkspace.jsx';
import { TREE_OPERATIONS, treePath } from '../../shared/treeTypes.js';
import { OPERATIONS } from '../heapCatalog.js';
import { fitInput, randomInput, validateHeapInput } from '../operations/inputs.js';
import { CAPACITY } from '../structures/heap.js';
import { HEAP_VIEW } from '../visualization/heapView.jsx';

const ICONS = {
  levelOrder: Rows3, preorder: ArrowDownToLine, inorder: Waypoints, postorder: ArrowUpToLine,
  search: Search, maximum: ChevronsUp, minimum: ChevronsDown,
  ascending: ArrowDownNarrowWide, descending: ArrowDownWideNarrow,
  node: Plus, maxHeap: ChevronsUp, minHeap: ChevronsDown, build: Hammer,
  root: ArrowUpFromLine, specific: Target, last: Trash2,
};
const HINT = 'An integer from -999 to 999.';
const FIELD_UI = {
  target: { id: 'heap-target', label: 'Value to search for', Icon: Target, hint: `${HINT} Of equal values, the first index is found.` },
  value: { id: 'heap-value', label: 'Value', Icon: Plus, hint: HINT },
};

const inputOf = ({ values, ...params }) => ({ values, params });

/* As in the other tree modules: keep the values when a technique is chosen, or load its example. */
function inputFor(operation, variant, active, original) {
  const fitted = fitInput(operation, variant, active);
  if (fitted !== undefined) return fitted;
  const last = fitInput(operation, variant, original);
  return last === null ? original : last ?? inputOf(OPERATIONS[operation].variants[variant].example);
}

/* The shared stack/queue workspace, set up for the heap. */
const TYPE = {
  key: 'heap',
  eyebrow: 'Trees · Phase 3',
  name: 'heap',
  operations: OPERATIONS,
  view: HEAP_VIEW,
  icons: ICONS,
  fieldUi: FIELD_UI,
  terms: { item: 'value', items: 'values', position: 'index', structure: 'heap', Structure: 'Heap' },
  maxItems: CAPACITY,
  validate: validateHeapInput,
  inputFor,
  random: (operation, params, variant) => randomInput(operation, variant),
  randomHelp: 'Creates 6 to 11 values between 1 and 99 in random order. Some of them can be equal.',
  badges: ({ target, value }, variant) => ({
    traversal: { levelOrder: 'level by level', preorder: 'root · left · right', inorder: 'left · root · right', postorder: 'left · right · root' }[variant],
    searching: { search: `find ${target}`, maximum: 'largest value', minimum: 'smallest value' }[variant],
    sorting: variant,
    insertion: variant === 'build' ? 'build bottom-up' : `insert ${value}`,
    deletion: { root: 'extract the root', specific: `delete ${value}`, last: 'delete the last' }[variant],
  }),
  inputNote: (operation) => `${operation === 'sorting'
    ? 'Heap Sort works on a copy, so this list stays as it is.'
    : 'Type the values in any order: Build Heap arranges them, and it does so again when you switch the heap type. To watch that step by step, open Insertion → Build Heap.'} Equal values are allowed. The array has ${CAPACITY} cells.`,
};

function OperationRoute({ onOpenSidebar }) {
  const { operation } = useParams();
  if (!TREE_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={treePath(undefined, 'heap')} replace />;
  return <StackWorkspace key={operation} operation={operation} type={TYPE} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/trees/heap/:operation. Anything unknown opens the traversal. */
export default function HeapModule({ onOpenSidebar }) {
  return (
    <Routes>
      <Route path=":operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={treePath(undefined, 'heap')} replace />} />
    </Routes>
  );
}
