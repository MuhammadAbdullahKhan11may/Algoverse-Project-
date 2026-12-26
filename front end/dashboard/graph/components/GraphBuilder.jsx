import { Eraser, Info, RotateCcw } from 'lucide-react';
import { addEdge, addVertex, removeEdge, removeEdgeBetween, removeVertex, removeVertexByLabel, setWeight } from '../model/graph.js';
import EdgeEditor from './EdgeEditor.jsx';
import { NO_ENDS } from './useGraphEditor.js';
import VertexEditor from './VertexEditor.jsx';

/* The card that edits vertices and edges. `editor` comes from useGraphEditor. */
export default function GraphBuilder({ editor }) {
  const { graph, ends, setEnds, apply, pick, problemsOf, clearProblem, chooseEnds, notice, reset, clear } = editor;
  return (
    <section className="dash-card gr-build" aria-label="Build the graph">
      <div className="gr-editors">
        <VertexEditor
          graph={graph}
          ends={ends}
          problem={problemsOf('vertex')}
          onAdd={(label) => apply(addVertex(graph, label), 'vertex')}
          onRemove={(label) => apply(removeVertexByLabel(graph, label), 'vertex')}
          onRemoveId={(id) => apply(removeVertex(graph, id), 'vertex')}
          onPick={pick}
          onEdit={clearProblem}
        />
        <EdgeEditor
          graph={graph}
          ends={ends}
          problem={problemsOf('edge')}
          onEnds={chooseEnds}
          onAdd={(weight) => {
            const added = apply(addEdge(graph, { ...ends, weight }), 'edge');
            if (added) setEnds(NO_ENDS);
            return added;
          }}
          onRemove={() => {
            const removed = apply(removeEdgeBetween(graph, ends.from, ends.to), 'edge');
            if (removed) setEnds(NO_ENDS);
          }}
          onRemoveId={(id) => apply(removeEdge(graph, id), 'edge')}
          onWeight={(id, text) => apply(setWeight(graph, id, text), 'edge')}
          onEdit={clearProblem}
        />
      </div>
      <div role="status" className="gr-status">
        {notice && <p className="gr-notice"><Info aria-hidden="true" /> {notice}</p>}
      </div>
      <div className="arr-actions">
        <button type="button" className="dash-btn dash-btn--ghost" onClick={reset} title="Restore the sample graph and the default configuration">
          <RotateCcw aria-hidden="true" /> Reset Graph
        </button>
        <button type="button" className="dash-btn dash-btn--danger" onClick={clear} disabled={graph.vertices.length === 0} title="Remove all vertices and edges, keep the configuration">
          <Eraser aria-hidden="true" /> Clear Graph
        </button>
      </div>
    </section>
  );
}
