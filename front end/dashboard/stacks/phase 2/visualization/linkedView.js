/* The parts of the shared visualization card (see ARRAY_VIEW in Phase 1) that differ for the linked stack. */
import LinkedStackCanvas from './LinkedStackCanvas.jsx';

const MOVING = ['moving', 'Moving', 'to a new node'];
const FINAL = ['sorted', 'Final', 'in its final place'];

function variantTiles(state, n) {
  const st = state.stats;
  const comparisons = ['Comparisons', st.comparisons, null];
  const moves = [['Pops', st.pops, 'nodes freed'], ['Pushes', st.pushes, 'nodes created']];
  return {
    topDown: [['Read', st.visited ?? 0, `of ${n}`]],
    linear: [comparisons, ...moves],
    bubble: [comparisons, ['Swaps', st.swaps ?? 0, `in ${st.passes ?? 0} pass${st.passes === 1 ? '' : 'es'}`], ...moves],
    insertion: [comparisons, ...moves],
    merge: [comparisons, ['Splits', st.splits, null], ['Merges', st.merges, null], ['Links written', st.links, null]],
    push: [['Nodes created', state.memory.allocated, null]],
    pop: [['Nodes freed', state.memory.freed, null]],
  }[state.variant];
}

export const LINKED_VIEW = {
  Canvas: LinkedStackCanvas,
  legends: {
    topDown: [['current', 'Current', 'being read'], ['visited', 'Visited', 'already printed']],
    linear: [['comparing', 'Comparing', 'top against the target'], MOVING, ['compared', 'Compared', 'not the target'], ['match', 'Match', 'holds the target']],
    bubble: [['selected', 'Carried', 'going down'], ['comparing', 'Comparing', 'neighbours'], ['swapping', 'Swapping', 'changing places'], MOVING, FINAL],
    insertion: [['selected', 'Key', 'being inserted'], ['comparing', 'Comparing', 'top of aux'], MOVING, ['partial', 'Sorted on aux', 'so far'], FINAL],
    merge: [['selected', 'slow', 'finds the middle'], ['moving', 'fast', 'two nodes at a time'], ['comparing', 'Comparing', 'tops of a and b'], ['inserted', 'Linked', 'to the merged list'], ['partial', 'Sorted part', 'so far'], FINAL],
    push: [['new', 'New node', 'not in the stack yet'], ['inserted', 'Pushed', 'the new top']],
    pop: [['deleting', 'Popped', 'the node being removed']],
  },
  topText: 'pointer to the top node, NULL when empty',
  tiles: (state, n) => [...variantTiles(state, n), ['Nodes in s', state.main.items.length, null]],
};
