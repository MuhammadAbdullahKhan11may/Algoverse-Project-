import { useMemo } from 'react';
import { usePlayback } from '../../phase 1/hooks/useTraversal.js';
import { generateSortStates } from '../algorithms/index.js';

/*
 * Sorting execution states + the shared Phase 1 playback engine.
 * A new algorithm, order or array produces a new list of states, and the
 * playback starts again from the first one. `memory` keeps the step and the
 * speed while the user visits another operation.
 */
export default function useSorting(algorithm, values, order, memory = null) {
  const states = useMemo(() => generateSortStates(algorithm, values, order), [algorithm, values, order]);
  return usePlayback(states, memory);
}
