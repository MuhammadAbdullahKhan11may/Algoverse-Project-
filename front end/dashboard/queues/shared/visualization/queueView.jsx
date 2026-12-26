import QueueCanvas from './QueueCanvas.jsx';
import { sayAll } from '../execution/wording.js';

const MOVING = ['moving', 'Moving', 'from FRONT to another REAR'];
const FINAL = ['sorted', 'Final', 'in its final place'];

const LEGENDS = {
  frontToRear: [['current', 'Current', 'named by i'], ['visited', 'Visited', 'already printed']],
  linear: [['comparing', 'Comparing', 'against the target'], ['compared', 'Compared', 'not the target'], ['match', 'Match', 'holds the target']],
  bubble: [['selected', 'Carry', 'crosses the pass'], ['comparing', 'Comparing', 'dequeued neighbours'], ['swapping', 'Swapping', 'goes ahead'], MOVING, FINAL],
  selection: [['selected', 'Selected', 'best so far'], ['comparing', 'Comparing', 'against the best'], MOVING, FINAL],
  insertion: [['selected', 'Key', 'being inserted'], ['comparing', 'Comparing', 'with the key'], MOVING, ['partial', 'Ordered', 'so far'], FINAL],
};

const RESULT_TITLES = {
  overflow: 'Queue Overflow', underflow: 'Queue Underflow', found: 'Value Found', 'not-found': 'Value Not Found',
  traversal: 'Traversal Completed', sorting: 'Sorting Completed',
};

function variantTiles(state, n) {
  const st = state.stats;
  const comparisons = ['Comparisons', st.comparisons, null];
  const moves = [['Dequeues', st.dequeues, null], ['Enqueues', st.enqueues, null]];
  return {
    frontToRear: [['Read', st.visited ?? 0, `of ${n}`]],
    linear: [['Comparisons', st.comparisons, `of ${n} at most`]],
    bubble: [comparisons, ['Swaps', st.swaps ?? 0, `in ${st.passes ?? 0} pass${st.passes === 1 ? '' : 'es'}`], ...moves],
    selection: [comparisons, ['Passes', st.passes ?? 0, `of ${Math.max(n - 1, 0)}`], ...moves],
    insertion: [comparisons, ...moves],
  }[state.variant] ?? [];
}

/*
 * What the shared visualization card shows for a queue. A type adds the legends and result
 * titles of its own insertion and deletion, `unusableText` if some slots cannot be reused, and
 * `ringText` if the slots form a ring. `frontText`, `rearText` and `extraLegend` describe the
 * ends and marks of a type, and `ownTiles(state, n)` adds or replaces tiles per variant.
 * `say` puts the shared legends and tiles into the words of the type.
 */
export function queueView({ legends, resultTitles, unusableText, ringText, frontText = 'next to leave', rearText = 'last to enter', extraLegend = null, ownTiles, say = (text) => text }) {
  return {
    Canvas: QueueCanvas,
    legends: { ...sayAll(LEGENDS, say), ...legends },
    resultTitles: { ...RESULT_TITLES, ...resultTitles },
    direction: 'front → rear',
    pointerLegend: (
      <>
        <li><span className="que-tag is-front is-legend" aria-hidden="true">FRONT</span> {frontText}</li>
        <li><span className="que-tag is-rear is-legend" aria-hidden="true">REAR</span> {rearText}</li>
        {extraLegend}
        {unusableText && <li><span className="viz-swatch que-swatch-unusable" aria-hidden="true" /><strong>Used up</strong> {unusableText}</li>}
        {ringText && <li><span className="que-swatch-ring" aria-hidden="true">↺</span><strong>Ring</strong> {ringText}</li>}
      </>
    ),
    tiles: (state, n) => {
      const { size, front, rear } = state.queues[0];
      return [...(ownTiles?.(state, n)[state.variant] ?? sayAll(variantTiles(state, n), say)), ['Size of q', size, `of ${state.capacity}`], ['front', front, null], ['rear', rear, null]];
    },
  };
}
