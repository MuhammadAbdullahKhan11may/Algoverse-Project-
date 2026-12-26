import { useEffect, useMemo, useState } from 'react';
import { usePlayback } from '../../../arrays/phase 1/hooks/useTraversal.js';
import { useWorkspaceMemory } from '../../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { execute } from '../../registry.js';

/*
 * Runs the algorithm on the current graph and connects its states to the shared playback.
 * Only a real change (vertices, edges, configuration, inputs) starts a new execution: moving a
 * vertex keeps the current step.
 */
export default function useExecution(id, problem) {
  const memory = useWorkspaceMemory(`algorithm:${id}`);
  const { graph, ...inputs } = problem;
  const key = JSON.stringify([graph.vertices.map((v) => [v.id, v.label]), graph.edges, graph.directed, graph.weighted, inputs]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for everything the execution depends on
  const execution = useMemo(() => execute(id, problem), [id, key]);
  // The remembered step belongs to the remembered execution only.
  useState(() => { if (memory && memory.key !== key) memory.step = 0; });
  useEffect(() => { if (memory) memory.key = key; }, [memory, key]);
  return { ...execution, playback: usePlayback(execution.states, memory) };
}
