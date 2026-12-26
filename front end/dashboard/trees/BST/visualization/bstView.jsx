import TreeCanvas from './TreeCanvas.jsx';

const COMPARING = ['comparing', 'Comparing', 'with the key'];
const PATH = ['compared', 'Path', 'already compared'];
const recursive = [['comparing', 'Entered', 'its call starts'], ['moving', 'Waiting', 'its call is still running'], ['current', 'Visiting', 'written to the output'], ['visited', 'Visited', 'already written']];
const extreme = [['current', 'Current', 'node of cur'], ['compared', 'Path', 'not the result'], ['match', 'Result', 'no further child']];
const insertion = [COMPARING, PATH, ['match', 'Equal', 'the key is already there'], ['inserted', 'New node', 'linked to the tree']];
const NEIGHBOUR = ['moving', 'Neighbour', 'successor, predecessor or taken over'];

const LEGENDS = {
  inorder: recursive, preorder: recursive, postorder: recursive,
  levelOrder: [['moving', 'Waiting', 'in the queue'], ['comparing', 'Dequeued', 'left the queue'], ['current', 'Visiting', 'written to the output'], ['visited', 'Visited', 'already written']],
  search: [['current', 'Current', 'node of cur'], COMPARING, PATH, ['match', 'Match', 'holds the key']],
  minimum: extreme, maximum: extreme,
  bstSort: [COMPARING, PATH, ['inserted', 'New node', 'linked to the tree'], ...recursive.slice(1)],
  ascending: recursive, descending: recursive,
  root: [...insertion, ['moving', 'Taken over', 'subtree that changes its parent']],
  left: insertion, right: insertion,
  empty: [['match', 'Root', 'the tree is not empty'], ['inserted', 'New node', 'linked to the tree']],
  leaf: [COMPARING, PATH, ['match', 'Target', 'node to delete'], ['deleting', 'Unlinked', 'not freed yet']],
  one: [COMPARING, PATH, ['match', 'Target', 'node to delete'], ['moving', 'Child', 'takes its place'], ['deleting', 'Unlinked', 'not freed yet']],
  two: [COMPARING, PATH, ['match', 'Target', 'node to delete'], NEIGHBOUR, ['inserted', 'New key', 'copied from the neighbour'], ['deleting', 'Old node', 'to be removed']],
};
const DELETE_ROOT = [['match', 'Root', 'node to delete'], NEIGHBOUR, ['inserted', 'New key', 'copied from the neighbour'], ['deleting', 'Old node', 'to be removed']];

/* What the shared visualization card shows for the tree. */
export const BST_VIEW = {
  Canvas: TreeCanvas,
  // Insert Root and Delete Root have the same id, so the operation decides.
  legends: (state) => (state.operation === 'deletion' && state.variant === 'root' ? DELETE_ROOT : LEGENDS[state.variant]),
  resultTitles: {
    found: 'Key Found', 'not-found': 'Key Not Found', rejected: 'Rejected · Tree Unchanged', underflow: 'Empty Tree · Nothing to Delete',
    traversal: 'Traversal Completed', sorting: 'Sorted Output Completed', insertion: 'Insertion Completed', deletion: 'Deletion Completed',
  },
  direction: 'preorder',
  tiles: ({ operation, variant, stats: st, count, height }) => [
    ...(operation === 'traversal' || operation === 'sorting' || variant === 'minimum' || variant === 'maximum' ? [['Visited', st.visited, `of ${count}`]] : []),
    ...(['bstSort', 'search', 'left', 'right', 'leaf', 'one', 'two'].includes(variant) || (variant === 'root' && operation === 'insertion') ? [['Comparisons', st.comparisons, null]] : []),
    ...(variant === 'root' && operation === 'insertion' ? [['Rotations', st.rotations, null]] : []),
    ['Nodes n', count, null],
    ['Height h', height, height === 1 ? 'level' : 'levels'],
  ],
  pointerLegend: (
    <>
      <li><span className="bst-swatch-edge" aria-hidden="true" /><strong>Path</strong> pointers followed</li>
      <li><span className="bst-swatch-edge is-changed" aria-hidden="true" /><strong>Changed</strong> pointer just written</li>
    </>
  ),
};
