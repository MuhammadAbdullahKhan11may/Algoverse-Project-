/* The four linked-list sorts, keyed by id. Each entry: states(type, values, order), code(type, lang, values, order). */
import { bubbleCode, bubbleStates } from './bubble.js';
import { selectionCode, selectionStates } from './selection.js';
import { insertionSortCode, insertionSortStates } from './insertion.js';
import { mergeCode, mergeStates } from './merge.js';

export const SORTS = {
  bubble: { states: bubbleStates, code: bubbleCode },
  selection: { states: selectionStates, code: selectionCode },
  insertion: { states: insertionSortStates, code: insertionSortCode },
  merge: { states: mergeStates, code: mergeCode },
};
