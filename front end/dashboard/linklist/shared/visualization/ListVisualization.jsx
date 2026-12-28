import { CircleCheck, RotateCcw } from 'lucide-react';
// Shared Array building blocks (Phase 3): operation banner, step explanation, variables
import { OperationBanner, SortVariables, StepExplanation } from '../../../arrays/phase 3/components/SortParts.jsx';
import VizMore from '../../../arrays/phase 1/components/VizMore.jsx';
import ListCanvas from './ListCanvas.jsx';

const LEGENDS = {
  traversal: [['current', 'Current', 'the node cur is visiting'], ['visited', 'Visited', 'already printed']],
  searching: [['compared', 'Compared', 'not the target'], ['match', 'Match', 'first node holding the target']],
  sorting: [['comparing', 'Comparing', 'values being compared'], ['swapping', 'Relinking', 'nodes whose links are changing'], ['selected', 'Selected', 'chosen node'], ['moving', 'Moving', 'node being placed'], ['partial', 'Sorted list', 'placed so far'], ['sorted', 'Final', 'in its final place']],
  insertion: [['new', 'New node', 'being linked in'], ['inserted', 'Inserted', 'now part of the list']],
  deletion: [['deleting', 'Deleting', 'the node being removed']],
};

// The node states each sorting algorithm actually uses.
const SORT_STATES = {
  bubble: ['comparing', 'swapping', 'sorted'],
  selection: ['comparing', 'selected', 'sorted'],
  insertion: ['comparing', 'selected', 'moving', 'partial', 'sorted'],
  merge: ['comparing', 'moving', 'partial', 'sorted'],
};
const legendFor = (state) => LEGENDS[state.operation]
  .filter(([id]) => state.operation !== 'sorting' || SORT_STATES[state.variant]?.includes(id));

const join = (values, { doubly = false, circular = false } = {}) => {
  if (!values.length) return 'null (empty)';
  if (circular && doubly) return `${values.join(' ⇄ ')} ⇄ back to ${values[0]}`;
  if (circular) return `${values.join(' → ')} → back to ${values[0]}`;
  return doubly ? `null ← ${values.join(' ⇄ ')} → null` : `${values.join(' → ')} → null`;
};

function Statistics({ state, n }) {
  const st = state.stats;
  const keepsLength = state.doubly || state.circular;
  const tiles = {
    traversal: [['Visited', st.visited ?? 0, `of ${n}`]],
    searching: [['Comparisons', st.comparisons ?? 0, null], ['Target', state.target, null]],
    sorting: [
      ['Comparisons', st.comparisons ?? 0, null],
      ...(state.variant === 'bubble' ? [['Node swaps', st.swaps ?? 0, `in ${st.passes ?? 0} pass${st.passes === 1 ? '' : 'es'}`]] : []),
      ...(state.variant === 'selection' ? [['Rounds', st.rounds ?? 0, `of ${n}`]] : []),
      ...(state.variant === 'insertion' ? [['Nodes placed', st.inserted ?? 0, `of ${Math.max(n - 1, 0)}`]] : []),
      ...(state.variant === 'merge' ? [['Splits / merges', `${st.splits ?? 0} / ${st.merges ?? 0}`, null]] : []),
    ],
    insertion: [['Pointer moves', st.traversed ?? 0, 'walking'], keepsLength ? ['Length', state.length, `was ${n}`] : ['Nodes', state.nodes.length, `was ${n}`]],
    deletion: [['Pointer moves', st.traversed ?? 0, 'walking'], keepsLength ? ['Length', state.length, `was ${n}`] : ['Nodes', state.nodes.length, `was ${n}`]],
  }[state.operation];
  const all = [
    ...tiles,
    ...(state.operation === 'traversal' || state.operation === 'searching' ? [] : [['Pointer updates', st.pointerUpdates, null]]),
    ['Step', state.step, `of ${st.totalSteps}`],
  ];
  return (
    <div className="ins-stats ll-stats" aria-label="Execution statistics">
      <dl className="viz-stats ins-stats__grid">
        {all.map(([label, value, small]) => (
          <div key={label} className="viz-stat">
            <dt>{label}</dt>
            <dd>{value}{small && <small> {small}</small>}</dd>
          </div>
        ))}
      </dl>
      <details className="sort-counting">
        <summary>How are these counted?</summary>
        <p>
          Every number is counted from the statements executed up to this step, so it goes back down when you step backwards.
          {state.doubly
            ? <>Pointer moves count cur / prev = …next (or …prev) walks. Pointer updates count writes to a next or prev field or to a list pointer such as head or tail
              (building the list at the start is not counted). Length is the number of nodes the list holds; it changes when a node is linked in or unlinked.</>
            : state.circular
              ? <>Pointer moves count cur / prev = …next walks. Pointer updates count writes to a next field or to a list pointer such as head or tail
              (building the ring at the start is not counted). Length is the number of nodes in the ring; it changes when a node is linked in or unlinked.</>
              : <>Pointer moves count cur / prev = …next walks. Pointer updates count writes to a next field or to a list pointer such as head
              (building the list at the start is not counted).</>}
          {' '}Comparisons count the data comparisons in the highlighted code.
        </p>
      </details>
    </div>
  );
}

function Result({ state, original, onReplay }) {
  const title = {
    traversal: 'Traversal Completed', searching: state.outcome === 'found' ? 'Value Found' : 'Value Not Found',
    sorting: 'Sorting Completed', insertion: 'Insertion Completed', deletion: 'Deletion Completed',
  }[state.operation];
  return (
    <div className={`sort-result ll-result${state.outcome === 'not-found' ? ' is-missing' : ''}`} role="status">
      <CircleCheck aria-hidden="true" />
      <div className="sort-result__body">
        <p className="sort-result__title">{title}</p>
        <dl className="sort-result__arrays">
          <div><dt>Original list</dt><dd>{join(original, state)}</dd></div>
          <div><dt>{state.operation === 'traversal' || state.operation === 'searching' ? 'List (unchanged)' : 'Resulting list'}</dt><dd>{join(state.result.values, state)}</dd></div>
        </dl>
        <dl className="sort-result__facts">
          {state.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
          <div><dt>Execution steps</dt><dd>{state.stats.totalSteps}</dd></div>
        </dl>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small sort-result__replay" onClick={onReplay}>
          <RotateCcw aria-hidden="true" /> Replay from the start
        </button>
      </div>
    </div>
  );
}

/*
 * The linked-list visualization card. Every part reads the same execution state from the
 * shared playback hook: banner, explanation, diagram, variables, statistics and result.
 */
export default function ListVisualization({ state, title, badge, original, sectionRef, emptyMessage, onReplay }) {
  if (!state) {
    return (
      <section className="dash-card viz viz--empty ll-viz" aria-label="Visualization" ref={sectionRef}>
        <h2 className="dash-card__title">Visualization · {title}</h2>
        <p>{emptyMessage}</p>
        <VizMore />
      </section>
    );
  }
  // A new run gets its own animation scope, so nodes never fly in from a previous run's positions.
  const scope = `ll-${state.operation}-${state.variant}-${state.order ?? ''}-${original.join('_')}-${state.target ?? ''}-${state.value ?? ''}-${state.position ?? ''}`;

  return (
    <section className={`dash-card viz ll-viz ll-viz--${state.operation}`} aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization · {title}</h2>
        {badge && <p className="sort-order-badge ll-badge">{badge}</p>}
      </div>

      {state.phase === 'ready' || !state.banner ? (
        <div className="sort-banner">
          <span className="sort-banner__text">
            {state.phase === 'ready'
              ? <>Press <strong>Play</strong> or <strong>Next Step</strong> to start.</>
              : <span className="ll-banner-code">{state.summary}</span>}
          </span>
        </div>
      ) : (
        <OperationBanner state={state} />
      )}
      <StepExplanation state={state} />

      <ListCanvas key={scope} state={state} scope={scope} />

      <VizMore>
        <SortVariables vars={state.vars} />
        <Statistics state={state} n={original.length} />
        {state.phase === 'complete' && <Result state={state} original={original} onReplay={onReplay} />}

        <div className="sort-legend">
          <ul className="viz-legend sort-legend__cells ll-legend" aria-label="Legend">
            {legendFor(state).map(([id, label, text]) => (
              <li key={id}><span className={`viz-swatch ll-swatch is-${id}`} aria-hidden="true" /><strong>{label}</strong> {text}</li>
            ))}
            {state.doubly && (
              <li><span className="ll-swatch-link is-prev" aria-hidden="true" /><strong>prev link</strong> lower arrow, from a node back to the node before it</li>
            )}
            {state.circular && (
              <li><span className="ll-swatch-link is-ring" aria-hidden="true" /><strong>Closing link</strong> the last node's next, back to the first node</li>
            )}
            {state.circular && state.doubly && (
              <li><span className="ll-swatch-link is-ring-prev" aria-hidden="true" /><strong>Closing prev link</strong> the first node's prev, back to the last node</li>
            )}
            <li><span className="ll-swatch-link is-changed" aria-hidden="true" /><strong>Changed link</strong> {state.doubly ? 'next or prev pointer' : 'next pointer'} written in this step</li>
            <li><span className="ll-swatch-link is-followed" aria-hidden="true" /><strong>Followed link</strong> pointer moved along it</li>
          </ul>
        </div>
      </VizMore>
    </section>
  );
}
