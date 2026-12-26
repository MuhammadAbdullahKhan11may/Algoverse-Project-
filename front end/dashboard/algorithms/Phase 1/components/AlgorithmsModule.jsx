import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { useWorkspaceMemory } from '../../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { algorithmById, algorithmPath } from '../../catalog.js';
import AlgorithmWorkspace from './AlgorithmWorkspace.jsx';

/* The key gives every algorithm its own playback. The graph and the chosen vertices are remembered, so they stay. */
function AlgorithmRoute({ onOpenSidebar }) {
  const algorithm = algorithmById(useParams().algorithm);
  if (!algorithm) return <Navigate to={algorithmPath()} replace />;
  return <AlgorithmWorkspace key={algorithm.id} algorithm={algorithm} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/algorithms/:algorithm. /app/algorithms opens the algorithm chosen last. */
export default function AlgorithmsModule({ onOpenSidebar }) {
  const memory = useWorkspaceMemory('algorithms');
  return (
    <Routes>
      <Route path=":algorithm" element={<AlgorithmRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={algorithmPath(memory?.algorithm)} replace />} />
    </Routes>
  );
}
