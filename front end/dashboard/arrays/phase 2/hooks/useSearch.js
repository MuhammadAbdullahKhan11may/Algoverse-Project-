import { useMemo } from 'react';
import { usePlayback } from '../../phase 1/hooks/useTraversal.js';
import { generateLinearStates } from '../algorithms/linearSearch.js';
import { generateBinaryStates } from '../algorithms/binarySearch.js';

/*
 * Search execution states + the shared Phase 1 playback engine.
 * `values` is null when the algorithm's precondition is not met
 * (binary search on an unsorted array): then there is nothing to play.
 * `memory` keeps the step and speed while the user is on another operation.
 */
export default function useSearch(algorithm, values, target, memory = null) {
  const states = useMemo(() => {
    if (!values || !values.length || target == null) return [];
    return algorithm === 'binary' ? generateBinaryStates(values, target) : generateLinearStates(values, target);
  }, [algorithm, values, target]);
  return usePlayback(states, memory);
}
