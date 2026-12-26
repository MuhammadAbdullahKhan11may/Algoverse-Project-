import { generateBubbleStates } from './bubbleSort.js';
import { generateSelectionStates } from './selectionSort.js';
import { generateInsertionStates } from './insertionSort.js';
import { generateMergeStates } from './mergeSort.js';
import { generateQuickStates } from './quickSort.js';
import { generateHeapStates } from './heapSort.js';

export const GENERATORS = {
  bubble: generateBubbleStates,
  selection: generateSelectionStates,
  insertion: generateInsertionStates,
  merge: generateMergeStates,
  quick: generateQuickStates,
  heap: generateHeapStates,
};

/* Execution states for one algorithm, input array and order ('asc' | 'desc'). */
export function generateSortStates(algorithm, values, order) {
  if (!values || !values.length) return [];
  return GENERATORS[algorithm](values, order);
}
