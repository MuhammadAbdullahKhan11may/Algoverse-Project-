import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import StackWorkspace from './StackWorkspace.jsx';
import { STACK_OPERATIONS, stackPath } from '../stackTypes.js';

function OperationRoute({ onOpenSidebar }) {
  const { operation } = useParams();
  if (!STACK_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={stackPath()} replace />;
  // Keyed so every operation mounts its own workspace (and its own remembered state).
  return <StackWorkspace key={operation} operation={operation} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/stack/array/:operation. The dashboard sends /app/stack/linked-list to Phase 2; anything else opens the array stack's traversal. */
export default function StackRoutes({ onOpenSidebar }) {
  return (
    <Routes>
      <Route path="array/:operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={stackPath()} replace />} />
    </Routes>
  );
}
