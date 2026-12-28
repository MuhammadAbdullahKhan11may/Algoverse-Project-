import { motion } from 'framer-motion';
import { MoveRight } from 'lucide-react';
// Shared Phase 3 building blocks: the animated array row and the step banner / explanation / variables.
import SortArray, { cellMove } from '../../phase 3/components/SortArray.jsx';
import { OperationBanner, SortVariables, StepExplanation } from '../../phase 3/components/SortParts.jsx';
import VizMore from '../../phase 1/components/VizMore.jsx';
import DeletionStatistics from './DeletionStatistics.jsx';
import DeletionResult from './DeletionResult.jsx';
import { CAPACITY, fmt } from '../algorithms/deletion.js';
import { DELETE_OPERATIONS, STATUS_WORDS, legendFor } from '../utils/deletionInfo.js';

/*
 * The deleted element leaves the array into its own slot. It shares its layoutId with the
 * array cell it came from, so on the step that removes it (the first shift overwrites it,
 * or the shrink drops it) it visibly moves out of the array, and back in when stepping backwards.
 */
function DeletedSlot({ state, scope }) {
  const v = state.view;
  const value = state.original[v.index ?? 0];
  let text;
  if (state.operation === 'value' && v.index == null) {
    text = <>Searching for <strong>{v.target}</strong>: the first element that matches is deleted.</>;
  } else if (v.removed) {
    text = <><strong>{value}</strong> has been removed from index <strong>{v.index}</strong>.</>;
  } else if (v.selected) {
    const overwrite = v.index < state.n - 1;
    text = <><strong>{value}</strong> at index <strong>{v.index}</strong> is selected. It leaves the array when {overwrite ? <>the next element overwrites it</> : <>the array shrinks</>}.</>;
  } else {
    text = <>arr[{v.index}] = <strong>{value}</strong> will be deleted.</>;
  }

  return (
    <div className="sort-key ins-new del-slot" aria-live="polite">
      <span className="sort-key__label">Deleted value</span>
      <div className="sort-key__slot">
        {v.removed ? (
          <motion.div layoutId={`${scope}-cell-${v.removedId}`} transition={cellMove} className="viz-cell sort-key__cell del-slot__cell">
            <span className="viz-cell__value">{value}</span>
          </motion.div>
        ) : (
          <span className="sort-key__empty">—</span>
        )}
      </div>
      <p className="sort-key__text">{text}</p>
    </div>
  );
}

/* The array before the deletion, kept on screen for comparison. */
function OriginalRow({ state }) {
  const t = state.view.index;
  const mark = (k) => {
    if (t == null) return undefined;
    if (k === t) return 'is-deleted';
    return k > t ? 'is-moving' : undefined;
  };
  return (
    <div className="ins-original">
      <p className="ins-row-label">Original array <span>n = {state.n}</span></p>
      <ol className="ins-original__list" aria-label={`Original array ${fmt(state.original)}`}>
        {state.original.map((v, k) => (
          <li key={k} className={mark(k)}>
            <span className="ins-original__value">{v}</span>
            <span className="ins-original__index">{k}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* Which element is removed, which elements change their index, and how far the shifting has got. */
function IndexChanges({ state }) {
  const { moves, index, removed, target } = state.view;
  if (index == null) {
    return (
      <div className="ins-moves">
        <p className="ins-row-label">Index changes</p>
        <ul className="ins-moves__list">
          <li className="ins-moves__none">Known once the search finds the first {target}: the elements after it will shift one place left.</li>
        </ul>
      </div>
    );
  }
  const now = state.phase === 'shift' ? state.pointers.find((p) => p.id === 'i')?.index : null;
  const value = state.original[index];
  return (
    <div className="ins-moves">
      <p className="ins-row-label">Index changes</p>
      <ul className="ins-moves__list">
        <li className={`del-moves__removed${removed ? ' is-done' : ''}`}>
          <strong>{value}</strong>
          <span className="ins-moves__path">{index}<MoveRight aria-hidden="true" />out</span>
          <span className="ins-moves__state">{removed ? 'deleted' : 'to delete'}</span>
        </li>
        {moves.map((m) => {
          const status = m.to === now ? 'now' : m.status;
          return (
            <li key={m.from} className={`is-${status}`} data-from={m.from}>
              <strong>{m.value}</strong>
              <span className="ins-moves__path">{m.from}<MoveRight aria-hidden="true" />{m.to}</span>
              <span className="ins-moves__state">
                {status === 'now' ? 'shifting' : status === 'done' ? 'shifted' : 'waiting'}
                {m.duplicate && <em className="del-moves__dup"> · same value, kept</em>}
              </span>
            </li>
          );
        })}
        {moves.length === 0 && (
          <li className="ins-moves__none">No other element changes its index: {value} is the last element.</li>
        )}
      </ul>
    </div>
  );
}

function DeleteLegend({ operation }) {
  return (
    <div className="sort-legend">
      <ul className="viz-legend sort-legend__cells" aria-label="Legend">
        {legendFor(operation).map((item) => (
          <li key={item.id}>
            <span className={`viz-swatch del-swatch is-${item.id}`} aria-hidden="true" />
            <strong>{item.label}</strong> {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/*
 * Deletion visualization. Every part reads the same execution state from the shared
 * playback hook: banner, explanation, deleted-value slot, original and working arrays,
 * index changes, variables, statistics and the result.
 */
export default function DeletionVisualization({ state, operation, sectionRef, emptyMessage, onReplay }) {
  const meta = DELETE_OPERATIONS[operation];
  if (!state) {
    return (
      <section className="dash-card viz viz--empty del-viz" aria-label="Visualization" ref={sectionRef}>
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p>{emptyMessage}</p>
        <VizMore />
      </section>
    );
  }

  // A new run gets its own animation scope, so elements never fly in from a previous run's positions.
  const scope = `del-${state.operation}-${state.original.join('_')}-${state.operation === 'value' ? `v${state.target}` : state.result?.index ?? state.stats.deletedIndex}`;
  const badge = state.operation === 'value'
    ? `delete first ${state.target}`
    : `delete index ${state.stats.deletedIndex}`;

  return (
    <section className={`dash-card viz del-viz del-viz--${state.operation}`} aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p className="sort-order-badge ins-badge del-badge">{badge}</p>
      </div>

      {state.phase === 'ready' ? (
        // Phase 3's banner has a sorting-specific ready text, so the ready state has its own.
        <div className="sort-banner">
          <span className="sort-banner__text">Press <strong>Play</strong> or <strong>Next Step</strong> to start the deletion.</span>
        </div>
      ) : (
        <OperationBanner state={state} />
      )}
      <StepExplanation state={state} />

      <div key={scope} className="ins-stage">
        <DeletedSlot state={state} scope={scope} />
        <OriginalRow state={state} />
        <div className="ins-working">
          <p className="ins-row-label">
            {state.phase === 'complete' ? 'Updated array' : 'Working array'}
            <span>size {state.stats.size} · capacity {CAPACITY}</span>
          </p>
          <SortArray state={state} scope={scope} gapLabel="free" label="Working array" statusWords={STATUS_WORDS} />
        </div>
      </div>

      <VizMore>
        <IndexChanges state={state} />
        <SortVariables vars={state.vars} />
        <DeletionStatistics state={state} />
        {state.phase === 'complete' && <DeletionResult state={state} onReplay={onReplay} />}
        <DeleteLegend operation={state.operation} />
      </VizMore>
    </section>
  );
}
