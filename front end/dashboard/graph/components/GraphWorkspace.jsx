import { useEffect } from 'react';
import { BookOpen, CircleDot, Eye, Grid3x3, List, PanelLeft, Waypoints } from 'lucide-react';
import VizMore, { VizMoreCards, VizMoreProvider } from '../../arrays/phase 1/components/VizMore.jsx';
import { useRememberedState } from '../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { arrange, moveVertex } from '../model/graph.js';
import { REPRESENTATIONS } from '../learning/content.js';
import GraphCanvas from '../visualization/GraphCanvas.jsx';
import AdjacencyList from '../visualization/AdjacencyList.jsx';
import AdjacencyMatrix from '../visualization/AdjacencyMatrix.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import GraphBuilder from './GraphBuilder.jsx';
import GraphConfiguration from './GraphConfiguration.jsx';
import GraphLearningPanel from './GraphLearningPanel.jsx';
import Switch from './Switch.jsx';
import useGraphEditor from './useGraphEditor.js';

const VIEWS = [
  { id: 'graphical', label: REPRESENTATIONS.graphical.label, Icon: Waypoints },
  { id: 'list', label: REPRESENTATIONS.list.label, Icon: List },
  { id: 'matrix', label: REPRESENTATIONS.matrix.label, Icon: Grid3x3 },
];

/*
 * The graph editor. The graph lives in useGraphEditor and is the only copy of the data; every
 * representation is computed from it when it is drawn.
 */
export default function GraphWorkspace({ technique, onOpenSidebar }) {
  const editor = useGraphEditor({
    onRestore: () => setView('graphical'),
    resetText: 'Your graph is replaced by the sample graph A, B, C, D: undirected, unweighted, in the graphical view.',
  });
  const { memory, graph, setGraph, ends, pick, question, setQuestion } = editor;
  const [view, setView] = useRememberedState(memory, 'view', 'graphical');
  const [mobileView, setMobileView] = useRememberedState(memory, 'mobileView', 'visualize');

  useEffect(() => { if (memory) memory.technique = technique.id; }, [memory, technique]);

  const empty = graph.vertices.length === 0;

  return (
    <div className="dash-workspace gr-workspace" data-view={mobileView}>
      <div className="dash-mobilebar">
        <button type="button" className="dash-icon-btn" onClick={onOpenSidebar} aria-label="Open graph traversal techniques">
          <PanelLeft aria-hidden="true" />
        </button>
        <div className="dash-segment" role="tablist" aria-label="Workspace view">
          <button type="button" role="tab" aria-selected={mobileView === 'visualize'} className={mobileView === 'visualize' ? 'is-active' : ''} onClick={() => setMobileView('visualize')}>
            <Eye aria-hidden="true" /> Visualize
          </button>
          <button type="button" role="tab" aria-selected={mobileView === 'learn'} className={mobileView === 'learn' ? 'is-active' : ''} onClick={() => setMobileView('learn')}>
            <BookOpen aria-hidden="true" /> Steps &amp; Info
          </button>
        </div>
      </div>

      <main className="dash-center" id="graph-workspace">
        <section className="dash-card config gr-config" aria-labelledby="gr-title">
          <div className="config__head">
            <p className="dash-eyebrow">Graph</p>
            <h1 id="gr-title" className="config__title">Graph Builder</h1>
            <p className="config__desc">Build a graph and see it in three representations.</p>
          </div>
          <div className="gr-switches">
            <GraphConfiguration editor={editor} />
            <Switch label="Graph representation" options={VIEWS} value={view} onChange={setView} />
          </div>
        </section>

        {/* The only card below the graph is its editor, an input. It has its own switch, so it starts open here. */}
        <VizMoreProvider memory={memory} initial>
          <section className="dash-card viz gr-viz" aria-labelledby="gr-viz-title">
            <div className="viz__head">
              <h2 className="dash-card__title" id="gr-viz-title">{REPRESENTATIONS[view].label}</h2>
              {view === 'graphical' && !empty && (
                <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => setGraph(arrange)}>
                  <CircleDot aria-hidden="true" /> Arrange in a circle
                </button>
              )}
            </div>
            {empty ? (
              <div className="gr-empty">
                <Waypoints aria-hidden="true" />
                <p><strong>The graph is empty</strong></p>
                <p>Add your first vertex below, or press Reset Graph for the sample graph.</p>
              </div>
            ) : view === 'graphical' ? (
              <GraphCanvas graph={graph} ends={ends} onPick={pick} onMove={(id, x, y) => setGraph((g) => moveVertex(g, id, x, y))} />
            ) : view === 'list' ? <AdjacencyList graph={graph} /> : <AdjacencyMatrix graph={graph} />}
            <VizMore name="editor" hint="Vertices · Edges" />
          </section>

          <VizMoreCards><GraphBuilder editor={editor} /></VizMoreCards>
        </VizMoreProvider>
      </main>

      <GraphLearningPanel technique={technique} graph={graph} view={view} />
      <ConfirmDialog question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
