import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CircleDot, Eye, Info, Lightbulb, ListOrdered, PanelLeft, Waypoints } from 'lucide-react';
import LearningPanel from '../../../arrays/phase 1/components/LearningPanel.jsx';
import PlaybackControls from '../../../arrays/phase 1/components/PlaybackControls.jsx';
import VizMore, { VizMoreCards } from '../../../arrays/phase 1/components/VizMore.jsx';
import { useRememberedState, useWorkspaceMemory } from '../../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import ConfirmDialog from '../../../graph/components/ConfirmDialog.jsx';
import GraphBuilder from '../../../graph/components/GraphBuilder.jsx';
import GraphConfiguration from '../../../graph/components/GraphConfiguration.jsx';
import Problems from '../../../graph/components/Problems.jsx';
import useGraphEditor from '../../../graph/components/useGraphEditor.js';
import { arrange, createSampleGraph, moveVertex, vertexById } from '../../../graph/model/graph.js';
import GraphCanvas from '../../../graph/visualization/GraphCanvas.jsx';
import { ALGORITHMS, CONTENT, exampleOf } from '../../registry.js';
import { mark, transpose } from '../engine/network.js';
import AboutPanel from './AboutPanel.jsx';
import DataPanels from './DataPanels.jsx';
import InputFields from './InputFields.jsx';
import ResultCard from './ResultCard.jsx';
import useExecution from './useExecution.js';

const TABS = [{ id: 'steps', label: 'Execution Steps', Icon: ListOrdered }, { id: 'about', label: 'About', Icon: BookOpen }];
const NOBODY = { from: null, to: null };
const COUNTS_WEIGHTS = ['dijkstra', 'bellman-ford', 'floyd-warshall', 'a-star'];
const isBuiltIn = (graph) => [createSampleGraph(), ...Object.keys(ALGORITHMS).map((id) => exampleOf(id).graph)].some((g) => JSON.stringify(g) === JSON.stringify(graph));

/* What the graph means for this algorithm, if that is not obvious. */
function noteFor(id, graph) {
  if (ALGORITHMS[id].requires.ignoresWeights && graph.weighted) return 'Weights make no difference for this algorithm.';
  if (!COUNTS_WEIGHTS.includes(id)) return null;
  if (!graph.weighted) return 'The graph is unweighted, so every edge counts as 1.';
  if (!graph.directed && graph.edges.some((e) => e.weight < 0) && (id === 'bellman-ford' || id === 'floyd-warshall')) {
    return 'In an undirected graph a negative edge can be crossed back and forth, so it is a negative cycle.';
  }
  return null;
}

/*
 * One algorithm on the graph of the Graph module. The graph comes from useGraphEditor, the steps from
 * algorithms/, and everything on screen shows the current state of the shared playback.
 */
export default function AlgorithmWorkspace({ algorithm, onOpenSidebar }) {
  const { id } = algorithm;
  const content = CONTENT[id];
  const { requires } = ALGORITHMS[id];
  const editor = useGraphEditor({ resetText: 'Your graph is replaced by the sample graph A, B, C, D: undirected and unweighted.' });
  const { graph, setGraph, apply, question, setQuestion } = editor;
  const memory = useWorkspaceMemory('algorithms');
  const [sourceChoice, setSource] = useRememberedState(memory, 'source', null);
  const [destinationChoice, setDestination] = useRememberedState(memory, 'destination', null);
  const [heuristicMode, setHeuristicMode] = useRememberedState(memory, 'heuristicMode', 'zero');
  const [heuristic, setHeuristic] = useRememberedState(memory, 'heuristic', {}); // vertex id -> text
  const [tab, setTab] = useRememberedState(memory, 'tab', 'steps');
  const [mobileView, setMobileView] = useRememberedState(memory, 'mobileView', 'visualize');
  useEffect(() => { if (memory) memory.algorithm = id; }, [memory, id]);

  // Until the user chooses, or when a chosen vertex was removed: the first and the last vertex.
  const source = vertexById(graph, sourceChoice)?.id ?? graph.vertices[0]?.id ?? null;
  const destination = vertexById(graph, destinationChoice)?.id ?? graph.vertices.at(-1)?.id ?? null;
  const problem = {
    graph,
    ...(requires.inputs?.includes('source') && { source }),
    ...(requires.inputs?.includes('destination') && { destination }),
    ...(requires.heuristic && { heuristic: heuristicMode === 'zero' ? null : Object.fromEntries(graph.vertices.map((v) => [v.id, v.id === destination ? '0' : heuristic[v.id] ?? ''])) }),
  };
  const { errors, invalid, result, playback } = useExecution(id, problem);
  const { state, states, seek } = playback;

  // One path of the result, chosen in the result card.
  const [inspect, setInspect] = useState({ result: null, chosen: NOBODY });
  const chosen = inspect.result === result ? inspect.chosen : NOBODY;
  const finished = state?.phase === 'complete';
  const path = !finished || !chosen.to ? null : result.pathTo ? result.pathTo(chosen.to) : chosen.from ? result.pathBetween(chosen.from, chosen.to) : null;
  const marks = path ? { ...state, nodes: mark(path.vertices, 'path'), edges: mark(path.edges, 'path') } : state ?? undefined;

  const loadExample = () => {
    const load = () => {
      const example = exampleOf(id);
      apply({ graph: example.graph, notice: 'The example graph was loaded. You can change it here.' });
      setSource(null);
      setDestination(null);
      if (example.heuristic) { setHeuristic(example.heuristic); setHeuristicMode('own'); }
    };
    if (!graph.vertices.length || isBuiltIn(graph)) { load(); return; }
    setQuestion({
      title: 'Load the example?', text: `Your graph is replaced by an example for ${algorithm.label}, here and in the Graphs module.`, action: 'Load example', onConfirm: load,
    });
  };

  const shownGraph = useMemo(() => (state?.transposed ? transpose(graph) : graph), [state?.transposed, graph]);

  // Kept while a vertex is dragged: the list of all steps can be long, and it does not depend on positions.
  const learningPanel = useMemo(() => (
    <LearningPanel
      traversal={{ state, states, seek }}
      tabs={TABS}
      tab={tab}
      onTabChange={setTab}
      views={{ about: <AboutPanel algorithm={algorithm} content={content} /> }}
      emptyMessage="The algorithm cannot run on this input yet. The reason is shown in the workspace."
    />
  ), [state, states, seek, tab, setTab, algorithm, content]);

  const note = noteFor(id, graph);
  const empty = graph.vertices.length === 0;

  return (
    <div className="dash-workspace gr-workspace al-workspace" data-view={mobileView}>
      <div className="dash-mobilebar">
        <button type="button" className="dash-icon-btn" onClick={onOpenSidebar} aria-label="Open the list of algorithms">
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

      <main className="dash-center" id="algorithm-workspace">
        <section className="dash-card config gr-config" aria-labelledby="al-title">
          <div className="al-head">
            <div className="config__head">
              <p className="dash-eyebrow">{algorithm.category}</p>
              <h1 id="al-title" className="config__title">{algorithm.label}</h1>
              <p className="config__desc">{content.description}</p>
            </div>
            <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={loadExample} title="Load a graph that suits this algorithm">
              <Lightbulb aria-hidden="true" /> Load example
            </button>
          </div>
          <div className="gr-switches"><GraphConfiguration editor={editor} /></div>
          <InputFields
            graph={graph}
            requires={requires}
            sourceLabel={id === 'prim' ? 'Start vertex' : 'Source'}
            source={source}
            destination={destination}
            heuristicMode={heuristicMode}
            heuristic={heuristic}
            invalid={invalid}
            onSource={setSource}
            onDestination={setDestination}
            onHeuristicMode={setHeuristicMode}
            onHeuristic={setHeuristic}
          />
          <Problems errors={errors} />
          {note && !errors.length && <p className="gr-notice"><Info aria-hidden="true" /> {note}</p>}
        </section>

        <section className="dash-card viz gr-viz" aria-labelledby="al-viz-title">
          <div className="viz__head">
            <h2 className="dash-card__title" id="al-viz-title">{state?.transposed ? 'Transpose graph (every edge reversed)' : 'Graph'}</h2>
            {!empty && (
              <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => setGraph(arrange)}>
                <CircleDot aria-hidden="true" /> Arrange in a circle
              </button>
            )}
          </div>
          {empty ? (
            <div className="gr-empty">
              <Waypoints aria-hidden="true" />
              <p><strong>The graph is empty</strong></p>
              <p>Add vertices and edges below, or load the example.</p>
            </div>
          ) : (
            <GraphCanvas graph={shownGraph} marks={marks} onMove={(v, x, y) => setGraph((g) => moveVertex(g, v, x, y))} help="Drag a vertex to move it, or use the arrow keys. The execution keeps its step." />
          )}
          {state && (
            <>
              <p className="al-caption"><strong>{state.phase === 'ready' ? 'Ready' : `Step ${state.step}`}</strong> {state.title}{state.summary && <span>{state.summary}</span>}</p>
              <VizMore hint="Legend · Data structures · Result">
                <ul className="viz-legend al-legend" aria-label="Meaning of the colours">
                  {content.legend.map(({ kind, role, text }) => <li key={kind + role}><span className={`al-swatch is-${kind} mk-${role}`} aria-hidden="true" /> {text}</li>)}
                </ul>
              </VizMore>
            </>
          )}
        </section>

        <PlaybackControls traversal={playback} emptyLabel="Not ready" />

        {state && (
          <VizMoreCards>
            <section className="dash-card" aria-label="Data structures of the current step"><DataPanels data={state.data} /></section>
            {finished && <ResultCard graph={graph} result={result} chosen={chosen} path={path} onChoose={(next) => setInspect({ result, chosen: next })} />}
          </VizMoreCards>
        )}

        <GraphBuilder editor={editor} />
      </main>

      {learningPanel}
      <ConfirmDialog question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
