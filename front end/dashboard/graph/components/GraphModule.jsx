import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { useWorkspaceMemory } from '../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { graphPath, techniqueById } from '../techniques.js';
import GraphWorkspace from './GraphWorkspace.jsx';

/* The workspace has no key: it stays mounted when the technique changes, so the graph is never touched. */
function TechniqueRoute({ onOpenSidebar }) {
  const technique = techniqueById(useParams().technique);
  if (!technique) return <Navigate to={graphPath()} replace />;
  return <GraphWorkspace technique={technique} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/graphs/:technique. /app/graphs opens the technique chosen last. */
export default function GraphModule({ onOpenSidebar }) {
  const memory = useWorkspaceMemory('graph');
  return (
    <Routes>
      <Route path=":technique" element={<TechniqueRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={graphPath(memory?.technique)} replace />} />
    </Routes>
  );
}
