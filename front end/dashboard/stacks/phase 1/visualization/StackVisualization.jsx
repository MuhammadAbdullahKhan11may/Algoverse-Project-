import { CircleCheck, RotateCcw, TriangleExclamationPoint } from 'lucide-react';
// Shared Array building blocks: operation banner, step explanation, variables
import { OperationBanner, SortVariables, StepExplanation } from '../../../arrays/phase 3/components/SortParts.jsx';
import VizMore from '../../../arrays/phase 1/components/VizMore.jsx';
import StackCanvas from './StackCanvas.jsx';

const MOVING = ['moving', 'Moving', 'between s and aux'];
const FINAL = ['sorted', 'Final', 'in its final place'];
const LEGENDS = {
  topDown: [['current', 'Current', 'being read'], ['visited', 'Visited', 'already printed']],
  linear: [['comparing', 'Comparing', 'top against the target'], MOVING, ['compared', 'Compared', 'not the target'], ['match', 'Match', 'holds the target']],
  bubble: [['comparing', 'Comparing', 'popped neighbours'], ['swapping', 'Swapping', 'changing places'], MOVING, FINAL],
  selection: [['selected', 'Selected', 'best so far'], ['comparing', 'Comparing', 'against the best'], MOVING, FINAL],
  insertion: [['selected', 'Key', 'being inserted'], ['comparing', 'Comparing', 'top of aux'], MOVING, ['partial', 'Sorted on aux', 'so far'], FINAL],
  push: [['new', 'New value', 'not in the stack yet'], ['inserted', 'Pushed', 'the new top']],
  pop: [['deleting', 'Popped', 'the top being removed']],
};

const RESULT_TITLES = {
  overflow: 'Stack Overflow', underflow: 'Stack Underflow', found: 'Value Found', 'not-found': 'Value Not Found',
  traversal: 'Traversal Completed', sorting: 'Sorting Completed', insertion: 'PUSH Completed', deletion: 'POP Completed',
};
const FAILURES = ['overflow', 'underflow', 'rejected'];
const PROBLEMS = [...FAILURES, 'not-found'];

const join = (values) => (values.length ? values.join(', ') : '(empty)');

/* The tiles of each variant. Phase 2 and the queues have their own view with the parts of ARRAY_VIEW below. */
function arrayTiles(state, n) {
  const st = state.stats;
  const comparisons = ['Comparisons', st.comparisons, null];
  const moves = [['Pops', st.pops, null], ['Pushes', st.pushes, null]];
  return {
    topDown: [['Read', st.visited ?? 0, `of ${n}`]],
    linear: [comparisons, ...moves],
    bubble: [comparisons, ['Swaps', st.swaps ?? 0, `in ${st.passes ?? 0} pass${st.passes === 1 ? '' : 'es'}`], ...moves],
    selection: [comparisons, ['Rounds', st.rounds ?? 0, `of ${Math.max(n - 1, 0)}`], ...moves],
    insertion: [comparisons, ...moves],
  }[state.variant] ?? [];
}

export const ARRAY_VIEW = {
  Canvas: StackCanvas,
  legends: LEGENDS,
  topText: 'index of the top element, -1 when empty',
  // Optional, for structures other than a stack: resultTitles, direction, pointerLegend (replaces the TOP entry)
  tiles: (state, n) => [
    ...arrayTiles(state, n),
    ['Size', state.main.items.filter(Boolean).length, `of ${state.capacity}`],
    ['top', state.main.top, null],
  ],
};

function Statistics({ state, n, view }) {
  const all = [...view.tiles(state, n), ['Step', state.step, `of ${state.stats.totalSteps}`]];
  return (
    <dl className="viz-stats stk-stats" aria-label="Execution statistics">
      {all.map(([label, value, small]) => (
        <div key={label} className="viz-stat">
          <dt>{label}</dt>
          <dd>{value}{small && <small> {small}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}

function Result({ state, original, onReplay, titles = RESULT_TITLES, direction = 'bottom → top' }) {
  const problem = PROBLEMS.includes(state.outcome);
  const Icon = problem ? TriangleExclamationPoint : CircleCheck;
  return (
    <div className={`sort-result stk-result${problem ? ' is-problem' : ''}`} role="status">
      <Icon aria-hidden="true" />
      <div className="sort-result__body">
        <p className="sort-result__title">{titles[state.outcome ?? state.operation]}</p>
        <dl className="sort-result__arrays">
          <div><dt>Before ({direction})</dt><dd>{join(state.result.before ?? original)}</dd></div>
          <div><dt>After ({direction})</dt><dd>{join(state.result.after ?? state.result.values)}</dd></div>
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

/* The visualization card. Every part reads the same execution state from the shared playback hook. */
export default function StackVisualization({ state, title, badge, original, scope, sectionRef, onReplay, view = ARRAY_VIEW }) {
  const { Canvas } = view;
  const legend = typeof view.legends === 'function' ? view.legends(state) : view.legends[state.variant];
  return (
    <section className={`dash-card viz stk-viz stk-viz--${state.operation}${FAILURES.includes(state.outcome) ? ' is-failed' : ''}`} aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization · {title}</h2>
        <p className="sort-order-badge stk-badge">{badge}</p>
      </div>

      {state.phase === 'ready' || !state.banner ? (
        <div className="sort-banner">
          <span className="sort-banner__text">
            {state.phase === 'ready'
              ? <>Press <strong>Play</strong> or <strong>Next Step</strong> to start.</>
              : <span className="stk-banner-code">{state.summary}</span>}
          </span>
        </div>
      ) : (
        <OperationBanner state={state} />
      )}
      <StepExplanation state={state} />

      <Canvas key={scope} state={state} scope={scope} />

      <VizMore>
        <SortVariables vars={state.vars} />
        <Statistics state={state} n={original.length} view={view} />
        {state.phase === 'complete' && <Result state={state} original={original} onReplay={onReplay} titles={view.resultTitles} direction={view.direction} />}

        <div className="sort-legend">
          <ul className="viz-legend sort-legend__cells stk-legend" aria-label="Legend">
            {legend.map(([id, label, text]) => (
              <li key={id}><span className={`viz-swatch stk-swatch is-${id}`} aria-hidden="true" /><strong>{label}</strong> {text}</li>
            ))}
            {view.pointerLegend ?? <li><span className="stk-top stk-top--legend" aria-hidden="true">TOP</span> {view.topText}</li>}
          </ul>
        </div>
      </VizMore>
    </section>
  );
}
