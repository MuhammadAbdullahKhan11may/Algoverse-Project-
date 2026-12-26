import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import QueueWorkspace from './QueueWorkspace.jsx';
import { QUEUE_OPERATIONS, queuePath } from '../queueTypes.js';

function OperationRoute({ id, type, onOpenSidebar }) {
  const { operation } = useParams();
  if (!QUEUE_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={queuePath(undefined, id)} replace />;
  // Keyed so every operation mounts its own workspace (and its own remembered state).
  return <QueueWorkspace key={operation} operation={operation} type={type} onOpenSidebar={onOpenSidebar} />;
}

/* Routes below /app/queue/<id>. An unknown operation opens the traversal. */
export default function QueueRoutes({ id, type, onOpenSidebar }) {
  return (
    <Routes>
      <Route path=":operation" element={<OperationRoute id={id} type={type} onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={queuePath(undefined, id)} replace />} />
    </Routes>
  );
}
