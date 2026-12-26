import { useMemo } from 'react';
import { usePlayback } from '../../phase 1/hooks/useTraversal.js';
import { generateInsertStates } from '../algorithms/insertion.js';

/*
 * Insertion execution states + the shared Phase 1 playback engine.
 * `active` is the generated input { values, value, index }. A new operation or a newly
 * generated input produces a new list of states, and playback starts again from the
 * first one. `memory` keeps the step and the speed while the user visits another operation.
 */
export default function useInsertion(operation, active, memory = null) {
  const states = useMemo(
    () => generateInsertStates(operation, active.values, active.value, active.index),
    [operation, active],
  );
  return usePlayback(states, memory);
}
