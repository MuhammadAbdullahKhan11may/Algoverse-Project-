import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import StackWorkspace from '../../phase 1/components/StackWorkspace.jsx';
import { STACK_OPERATIONS, stackPath } from '../../phase 1/stackTypes.js';
import { MAX_NODES, validateLinkedInput } from '../operations/validation.js';
import { OPERATIONS } from '../stackCatalog.js';
import { LINKED_VIEW } from '../visualization/linkedView.js';

/* The linked stack for the shared stack workspace (see ARRAY_STACK in Phase 1's StackWorkspace). */
const LINKED_STACK = {
  key: 'linked-stack',
  eyebrow: 'Stack Based on Linked List · Phase 2',
  name: 'linked-list-based stack',
  operations: OPERATIONS,
  view: LINKED_VIEW,
  terms: { item: 'value', items: 'values', position: 'push order', structure: 'stack', Structure: 'Stack' },
  validate: validateLinkedInput,
  randomHelp: 'Creates a stack of 5 to 10 random integers between 1 and 99 and loads it straight into the visualization.',
  inputNote: (operation) => `Values are pushed in the order shown: the first one becomes the bottom node, the last one the top. An empty stack is allowed.${
    operation === 'insertion' ? ` There is no capacity to set: a linked stack grows with every PUSH (the diagram starts with at most ${MAX_NODES} nodes).` : operation === 'deletion' ? ' To see an underflow, press Clear.' : ''}`,
};

const linkedPath = (operation) => stackPath(operation, 'linked-list');

function OperationRoute({ onOpenSidebar }) {
  const { operation } = useParams();
  if (!STACK_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={linkedPath()} replace />;
  return <StackWorkspace key={operation} operation={operation} onOpenSidebar={onOpenSidebar} type={LINKED_STACK} />;
}

/* Routes below /app/stack/linked-list. An unknown operation opens the traversal. */
export default function LinkedStackRoutes({ onOpenSidebar }) {
  return (
    <Routes>
      <Route path=":operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={linkedPath()} replace />} />
    </Routes>
  );
}
