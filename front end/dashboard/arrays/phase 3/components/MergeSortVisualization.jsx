import SortArray from './SortArray.jsx';

const NODE_WORDS = {
  waiting: 'waiting to be sorted', active: 'being divided', split: 'divided, halves in progress', sorted: 'sorted',
  merging: 'being merged', left: 'left half of the merge', right: 'right half of the merge', done: 'merged into its parent',
};

/* Recursion tree: one node per mergeSort call, placed under the indexes it covers. */
function MergeTree({ view, n }) {
  return (
    <div className="merge-tree" role="group" aria-label="Merge Sort recursion tree">
      <div className="merge-tree__grid" style={{ '--cols': n, '--rows': view.levels }}>
        {view.tree.map((nd) => (
          <div
            key={nd.id}
            className={`merge-node is-${nd.status}${nd.depth ? ' has-parent' : ''}`}
            style={{ gridColumn: `${nd.l + 1} / ${nd.r + 2}`, gridRow: nd.depth + 1 }}
            aria-label={`Indexes ${nd.l} to ${nd.r}: [${nd.values.map((v) => v ?? 'empty').join(', ')}], ${NODE_WORDS[nd.status]}`}
          >
            <div className="merge-node__cells">
              {nd.values.map((v, x) => {
                let cls = '';
                if (nd.status === 'left' || nd.status === 'right') cls = x < nd.taken ? ' is-taken' : x === nd.taken ? ' is-front' : '';
                if (v == null) cls = ' is-empty';
                return <span key={x} className={`merge-node__cell${cls}`}>{v ?? ''}</span>;
              })}
            </div>
            <span className="merge-node__range">{nd.l === nd.r ? nd.l : `${nd.l}–${nd.r}`}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MergeRow({ label, sub, values, start = 0, front, pointer, mark }) {
  return (
    <div className="merge-row">
      <p className="merge-row__label">{label}<small>{sub}</small></p>
      <ol className="merge-row__cells">
        {values.map((v, x) => (
          <li key={x} className={`merge-cell ${mark(x, v)}`}>
            {x === front && <span className="merge-cell__ptr">{pointer}</span>}
            <span className="merge-cell__value">{v ?? ''}</span>
            <span className="merge-cell__index">{start + x}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* The merge in progress: L and R with their front pointers, and the output being built. */
function MergePanel({ merge, order }) {
  const { L, R, i, j, k, l, mid, r, from, compared, output } = merge;
  const half = (side, front) => (x) => {
    if (x < front) return 'is-taken';
    if (x === front) {
      if (from === side) return 'is-selected';
      return compared ? 'is-comparing' : 'is-front';
    }
    return 'is-waiting';
  };
  const out = (x, v) => {
    if (from && x === k - l) return 'is-writing';
    return v == null ? 'is-empty' : 'is-written';
  };
  return (
    <div className="merge-panel" aria-label="Merge in progress">
      <p className="merge-panel__title">
        merge({l}, {mid}, {r}) · take the {order === 'asc' ? 'smaller' : 'larger'} front element each time
      </p>
      <div className="merge-panel__halves">
        <MergeRow label="L" sub={`left half · ${L.length - Math.min(i, L.length) - (from === 'L' ? 1 : 0)} left`} values={L} start={l} front={i} pointer="i" mark={half('L', i)} />
        <MergeRow label="R" sub={`right half · ${R.length - Math.min(j, R.length) - (from === 'R' ? 1 : 0)} left`} values={R} start={mid + 1} front={j} pointer="j" mark={half('R', j)} />
      </div>
      <MergeRow label="Output" sub={`arr[${l}..${r}]`} values={output} start={l} front={from ? k - l : -1} pointer="k" mark={out} />
    </div>
  );
}

/* Merge Sort: the actual array, the recursion tree and the current merge. */
export default function MergeSortVisualization({ state, scope }) {
  const { view } = state;
  return (
    <div className="sort-view">
      <SortArray state={state} scope={scope} track={false} label="Array arr" />
      <p className="merge-section-title">Recursion tree <small>(divide top-down, merge bottom-up)</small></p>
      <MergeTree view={view} n={state.n} />
      {view.merge && <MergePanel merge={view.merge} order={state.order} />}
    </div>
  );
}
