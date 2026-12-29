import TreeCanvas from '../../BST/visualization/TreeCanvas.jsx';
import { BST_VIEW } from '../../BST/visualization/bstView.jsx';
import { signed } from '../structures/tree.js';
import RebalancePanel from './RebalancePanel.jsx';

/* The nodes are larger than those of the BST, because height and balance factor are inside them. */
const METRICS = {
  regular: { r: 26, column: 47, rows: [66, 62, 59], pad: 84, top: 58 },
  compact: { r: 26, column: 48, rows: [72, 68, 62], pad: 86, top: 64 },
};
/* Insert Root shows several parts side by side. There, neighbours in key order can be in the same row. */
const WIDE = Object.fromEntries(Object.entries(METRICS).map(([size, m]) => [size, { ...m, column: m.r * 2 + 8 }]));
const BADGE = {
  ok: ['Balanced AVL tree', ''],
  stale: ['Heights are being updated', 'is-pending'],
  unbalanced: ['Unbalanced', 'is-unbalanced'],
  pending: ['Update in progress', 'is-pending'],
  split: ['Split into parts', 'is-pending'],
};

function NodeBody({ node }) {
  const old = node.stale ? ' is-old' : '';
  return (
    <>
      <span className={`avl-h${old}`} data-height={node.height}>h {node.height}</span>
      <span className="avl-key">{node.key}</span>
      <span className={`avl-bf${old}${Math.abs(node.balance) > 1 ? ' is-out' : ''}`} data-bf={node.balance}>BF {signed(node.balance)}</span>
    </>
  );
}

function AvlCanvas({ state, scope }) {
  const changes = state.operation === 'insertion' || state.operation === 'deletion' || state.variant === 'avlSort';
  return (
    <TreeCanvas state={state} scope={scope} metrics={state.operation === 'insertion' && state.variant === 'root' ? WIDE : METRICS} className="avl-canvas" badge={(s) => BADGE[s.condition]} NodeBody={NodeBody}>
      {changes && <RebalancePanel fix={state.fix} />}
    </TreeCanvas>
  );
}

const COMPARING = ['comparing', 'Checking', 'compared or updated now'];
const PATH = ['compared', 'Path', 'already compared'];
const CHECKED = ['visited', 'Checked', 'height and BF are right'];
const UNBALANCED = ['unbalanced', 'Unbalanced', 'BF is not -1, 0 or +1'];
const MIDDLE = ['moving', 'Moving', 'subtree that changes its parent'];
const insertion = [COMPARING, PATH, ['match', 'Equal or new top', 'same key, or top after a rotation'], ['inserted', 'New or rising', 'new node, or going up'], CHECKED, UNBALANCED, MIDDLE];
const deletion = [COMPARING, PATH, ['match', 'Target or new top', 'node to delete, or top after a rotation'], ['moving', 'Neighbour or moving', 'taken over by another node'], ['inserted', 'New key or rising', 'copied key, or going up'], ['deleting', 'Unlinked', 'not freed yet'], CHECKED, UNBALANCED];
const LEGENDS = {
  insertion: { node: insertion, auto: insertion, root: [COMPARING, PATH, ['moving', 'Smaller part', 'or subtree that moves'], ['visited', 'Larger part', 'or checked node'], ['inserted', 'Joining', 'connects both parts, or going up'], ['match', 'Equal or new top', 'same key, or top of the tree'], UNBALANCED] },
  sorting: { avlSort: [...insertion.slice(0, 2), insertion[3], UNBALANCED, ['moving', 'Waiting', 'call still running, or moving'], ['current', 'Visiting', 'written to the output'], ['visited', 'Visited', 'or checked']] },
};

/* What the shared visualization card shows for the AVL tree. */
export const AVL_VIEW = {
  ...BST_VIEW,
  Canvas: AvlCanvas,
  legends: (state) => (state.operation === 'deletion' ? deletion : LEGENDS[state.operation]?.[state.variant] ?? BST_VIEW.legends(state)),
  tiles: ({ operation, variant, stats: st, count, height }) => {
    const changes = operation === 'insertion' || operation === 'deletion' || variant === 'avlSort';
    return [
      ...(!changes && variant !== 'search' || variant === 'avlSort' ? [['Visited', st.visited, `of ${count}`]] : []),
      ...(variant === 'search' || (changes && !(operation === 'deletion' && variant === 'root')) ? [['Comparisons', st.comparisons, null]] : []),
      ...(changes ? [['Rotations', st.rotations, null]] : []),
      ['Nodes n', count, null],
      ['Height h', height, height === 1 ? 'level' : 'levels'],
    ];
  },
  pointerLegend: (
    <>
      {BST_VIEW.pointerLegend}
      <li><span className="avl-legend">h</span> height in levels, a leaf has 1</li>
      <li><span className="avl-legend">BF</span> balance factor: left height - right height</li>
      <li><span className="avl-legend is-old">h</span> old value, updated soon</li>
    </>
  ),
};
