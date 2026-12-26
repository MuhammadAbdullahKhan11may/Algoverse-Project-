/* The four sorts for circular lists, with the same ids and entry shape as ../../sorting/index.js. */
import { circularBubbleCode, circularBubbleStates } from './bubble.js';
import { circularSelectionCode, circularSelectionStates } from './selection.js';
import { circularInsertionSortCode, circularInsertionSortStates } from './insertion.js';
import { circularMergeCode, circularMergeStates } from './merge.js';

export const CIRCULAR_SORTS = {
  bubble: { states: circularBubbleStates, code: circularBubbleCode },
  selection: { states: circularSelectionStates, code: circularSelectionCode },
  insertion: { states: circularInsertionSortStates, code: circularInsertionSortCode },
  merge: { states: circularMergeStates, code: circularMergeCode },
};
