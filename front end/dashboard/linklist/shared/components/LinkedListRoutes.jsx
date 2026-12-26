import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import ListWorkspace from './ListWorkspace.jsx';
import { LIST_OPERATION_IDS, listPath } from '../config/listTypes.js';

/*
 * Builds the Linked List module from the registered type adapters. Routes are
 * /app/linked-list/:typeId/:operation. A type without a ready adapter (a future
 * phase) or an unknown operation redirects instead of opening a half-built page.
 */
export function createLinkedListModule(adapters) {
  const byId = Object.fromEntries(adapters.filter((a) => a.ready).map((a) => [a.id, a]));
  const fallback = adapters.find((a) => a.ready).id;

  function TypeRoute({ onOpenSidebar }) {
    const { typeId, operation } = useParams();
    const type = byId[typeId];
    if (!type) return <Navigate to={listPath(fallback)} replace />;
    if (!LIST_OPERATION_IDS.includes(operation)) return <Navigate to={listPath(type.id)} replace />;
    // Keyed so every type/operation pair mounts its own workspace (and its own remembered state).
    return <ListWorkspace key={`${type.id}:${operation}`} type={type} operation={operation} onOpenSidebar={onOpenSidebar} />;
  }

  return function LinkedListModule({ onOpenSidebar }) {
    return (
      <Routes>
        <Route path=":typeId/:operation" element={<TypeRoute onOpenSidebar={onOpenSidebar} />} />
        <Route path=":typeId" element={<TypeRoute onOpenSidebar={onOpenSidebar} />} />
        <Route path="*" element={<Navigate to={listPath(fallback)} replace />} />
      </Routes>
    );
  };
}
