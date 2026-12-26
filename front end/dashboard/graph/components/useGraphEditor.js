import { useState } from 'react';
import { useRememberedState, useWorkspaceMemory } from '../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { clearGraph, createSampleGraph, edgeName, oppositeEdges, setDirected, vertexById } from '../model/graph.js';

export const NO_ENDS = { from: null, to: null };
const NO_PROBLEM = { area: null, errors: [], invalid: {} };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/*
 * State and actions of the graph editor, used by the Graph and the Algorithms module. Both read the
 * same memory record, so there is only one graph. All operations come from model/graph.js.
 * onRestore runs after Reset; resetText describes what Reset restores.
 */
export default function useGraphEditor({ onRestore, resetText }) {
  const memory = useWorkspaceMemory('graph');
  const [graph, setGraph] = useRememberedState(memory, 'graph', createSampleGraph);
  const [ends, setEnds] = useRememberedState(memory, 'ends', NO_ENDS); // vertices chosen for the next edge
  const [problem, setProblem] = useState(NO_PROBLEM);
  const [notice, setNotice] = useState(null);
  const [question, setQuestion] = useState(null); // open confirmation: { title, text, action, onConfirm }

  /* Takes the result of an operation: stores the new graph, or shows its errors in `area`. Returns true on success. */
  const apply = (result, area) => {
    if (result.errors) {
      setProblem({ area, errors: result.errors, invalid: result.invalid });
      return false;
    }
    setGraph(result.graph);
    setProblem(NO_PROBLEM);
    setNotice(result.notice ?? null);
    // A removed vertex cannot stay chosen.
    setEnds((now) => {
      const kept = (id) => (vertexById(result.graph, id) ? id : null);
      return { from: kept(now.from), to: kept(now.to) };
    });
    return true;
  };

  const chooseEnds = (next) => { setEnds(next); setProblem(NO_PROBLEM); };
  /* First vertex: source. Second: destination. Choosing a chosen vertex again releases it. */
  const pick = (id) => {
    if (ends.from === id) chooseEnds({ ...ends, from: null });
    else if (ends.to === id) chooseEnds({ ...ends, to: null });
    else chooseEnds(ends.from === null ? { ...ends, from: id } : { ...ends, to: id });
  };

  const changeDirection = (directed) => {
    const lost = directed || !graph.directed ? [] : oppositeEdges(graph);
    const change = () => apply(setDirected(graph, directed));
    if (!lost.length) { change(); return; }
    setQuestion({
      title: 'Merge opposite edges?',
      text: `An undirected graph has only one edge between two vertices. ${lost.map((e) => edgeName(graph, e)).join(', ')} will be merged into the opposite edge, which keeps its own weight.`,
      action: 'Merge and switch',
      onConfirm: change,
    });
  };

  const clear = () => setQuestion({
    title: 'Clear the graph?',
    text: `This removes ${plural(graph.vertices.length, 'vertex', 'vertices')} and ${plural(graph.edges.length, 'edge', 'edges')}. The graph stays ${graph.directed ? 'directed' : 'undirected'} and ${graph.weighted ? 'weighted' : 'unweighted'}.`,
    action: 'Clear graph',
    onConfirm: () => apply({ graph: clearGraph(graph) }),
  });
  const restore = () => { apply({ graph: createSampleGraph() }); setEnds(NO_ENDS); onRestore?.(); };
  const reset = () => {
    if (JSON.stringify(graph) === JSON.stringify(createSampleGraph())) { restore(); return; }
    setQuestion({ title: 'Reset the graph?', text: resetText, action: 'Reset graph', onConfirm: restore });
  };

  return {
    memory, graph, setGraph, ends, setEnds, chooseEnds, pick, apply, notice, question, setQuestion, changeDirection, clear, reset,
    problemsOf: (area) => (problem.area === area ? problem : NO_PROBLEM),
    clearProblem: () => setProblem(NO_PROBLEM),
  };
}
