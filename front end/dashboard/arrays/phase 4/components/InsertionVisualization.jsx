import { motion } from 'framer-motion';
import { MoveRight } from 'lucide-react';
// Shared Phase 3 building blocks: the animated array row and the step banner / explanation / variables.
import SortArray, { cellMove } from '../../phase 3/components/SortArray.jsx';
import { OperationBanner, SortVariables, StepExplanation } from '../../phase 3/components/SortParts.jsx';
import VizMore from '../../phase 1/components/VizMore.jsx';
import InsertionStatistics from './InsertionStatistics.jsx';
import InsertionResult from './InsertionResult.jsx';
import { CAPACITY, fmt } from '../algorithms/insertion.js';
import { INSERT_OPERATIONS, STATUS_WORDS, legendFor } from '../utils/insertionInfo.js';

/*
 * The value being inserted waits in its own slot. It shares its layoutId with the array
 * cell it will occupy, so on the insert step it visibly drops into the target position
 * (and rises back out when the user steps backwards).
 */
function ValueSlot({ state, scope }) {
  const { value, inserted, target } = state.view;
  const free = state.cells[target] === 'target';
  let text;
  if (inserted) text = <><strong>{value}</strong> has been written into index <strong>{target}</strong>.</>;
  else if (free) text = <>Index <strong>{target}</strong> is free: <strong>{value}</strong> is written there next.</>;
  else if (state.operation === 'end') text = <><strong>{value}</strong> waits here. It goes to index <strong>{target}</strong>, right after the last element, so nothing has to move.</>;
  else text = <><strong>{value}</strong> waits here until index <strong>{target}</strong> is free.</>;

  return (
    <div className="sort-key ins-new" aria-live="polite">
      <span className="sort-key__label">New value</span>
      <div className="sort-key__slot">
        {inserted ? (
          <span className="sort-key__empty">—</span>
        ) : (
          <motion.div layoutId={`${scope}-cell-new`} transition={cellMove} className="viz-cell sort-key__cell">
            <span className="viz-cell__value">{value}</span>
          </motion.div>
        )}
      </div>
      <p className="sort-key__text">{text}</p>
    </div>
  );
}

/* The array before the insertion, kept on screen for comparison. */
function OriginalRow({ state }) {
  const moving = (k) => state.operation !== 'end' && k >= state.target;
  return (
    <div className="ins-original">
      <p className="ins-row-label">Original array <span>n = {state.n}</span></p>
      <ol className="ins-original__list" aria-label={`Original array ${fmt(state.original)}`}>
        {state.original.map((v, k) => (
          <li key={k} className={moving(k) ? 'is-moving' : undefined}>
            <span className="ins-original__value">{v}</span>
            <span className="ins-original__index">{k}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* Which elements change their index, and how far the shifting has got. */
function IndexChanges({ state }) {
  const { moves, value, target, inserted } = state.view;
  const now = state.phase === 'shift' ? state.pointers.find((p) => p.id === 'i')?.index : null;
  return (
    <div className="ins-moves">
      <p className="ins-row-label">Index changes</p>
      <ul className="ins-moves__list">
        {moves.length === 0 && (
          <li className="ins-moves__none">No existing element changes its index: {value} goes after the last element.</li>
        )}
        {moves.map((m) => {
          const status = m.to === now ? 'now' : m.status;
          return (
            <li key={m.from} className={`is-${status}`} data-from={m.from}>
              <strong>{m.value}</strong>
              <span className="ins-moves__path">{m.from}<MoveRight aria-hidden="true" />{m.to}</span>
              <span className="ins-moves__state">{status === 'now' ? 'shifting' : status === 'done' ? 'shifted' : 'waiting'}</span>
            </li>
          );
        })}
        <li className={`is-new${inserted ? ' is-done' : ''}`}>
          <strong>{value}</strong>
          <span className="ins-moves__path">new<MoveRight aria-hidden="true" />{target}</span>
          <span className="ins-moves__state">{inserted ? 'inserted' : 'waiting'}</span>
        </li>
      </ul>
    </div>
  );
}

function InsertLegend({ operation }) {
  return (
    <div className="sort-legend">
      <ul className="viz-legend sort-legend__cells" aria-label="Legend">
        {legendFor(operation).map((item) => (
          <li key={item.id}>
            <span className={`viz-swatch ins-swatch is-${item.id}`} aria-hidden="true" />
            <strong>{item.label}</strong> {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/*
 * Insertion visualization. Every part reads the same execution state from the shared
 * playback hook: banner, explanation, new-value slot, original and working arrays,
 * index changes, variables, statistics and the result.
 */
export default function InsertionVisualization({ state, operation, sectionRef, emptyMessage, onReplay }) {
  const meta = INSERT_OPERATIONS[operation];
  if (!state) {
    return (
      <section className="dash-card viz viz--empty ins-viz" aria-label="Visualization" ref={sectionRef}>
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p>{emptyMessage}</p>
        <VizMore />
      </section>
    );
  }

  // A new run gets its own animation scope, so elements never fly in from a previous run's positions.
  const scope = `ins-${state.operation}-${state.original.join('_')}-${state.value}-${state.target}`;

  return (
    <section className={`dash-card viz ins-viz ins-viz--${state.operation}`} aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p className="sort-order-badge ins-badge">value {state.value} → index {state.target}</p>
      </div>

      {state.phase === 'ready' ? (
        // Phase 3's banner has a sorting-specific ready text, so the ready state has its own.
        <div className="sort-banner">
          <span className="sort-banner__text">Press <strong>Play</strong> or <strong>Next Step</strong> to start the insertion.</span>
        </div>
      ) : (
        <OperationBanner state={state} />
      )}
      <StepExplanation state={state} />

      <div key={scope} className="ins-stage">
        <ValueSlot state={state} scope={scope} />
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
        <InsertionStatistics state={state} />
        {state.phase === 'complete' && <InsertionResult state={state} onReplay={onReplay} />}
        <InsertLegend operation={state.operation} />
      </VizMore>
    </section>
  );
}
