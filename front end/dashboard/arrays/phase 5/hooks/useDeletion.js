import { useMemo } from 'react';
import { usePlayback } from '../../phase 1/hooks/useTraversal.js';
import { generateDeleteStates } from '../algorithms/deletion.js';

/*
 * Deletion execution states + the shared Phase 1 playback engine.
 * `active` is the generated input { values, index, target }. A new operation or a newly
 * generated input produces a new list of states, and playback starts again from the
 * first one. `memory` keeps the step and the speed while the user visits another operation.
 */
export default function useDeletion(operation, active, memory = null) {
  const states = useMemo(
    () => generateDeleteStates(operation, active.values, active.index, active.target),
    [operation, active],
  );
  return usePlayback(states, memory);
}
