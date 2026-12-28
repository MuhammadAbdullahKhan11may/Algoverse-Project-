import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';
import VizMore from '../../phase 1/components/VizMore.jsx';
import BubbleSortVisualization from './BubbleSortVisualization.jsx';
import SelectionSortVisualization from './SelectionSortVisualization.jsx';
import InsertionSortVisualization from './InsertionSortVisualization.jsx';
import MergeSortVisualization from './MergeSortVisualization.jsx';
import QuickSortVisualization from './QuickSortVisualization.jsx';
import HeapSortVisualization from './HeapSortVisualization.jsx';
import SortingStatistics from './SortingStatistics.jsx';
import SortingResult from './SortingResult.jsx';
import { OperationBanner, SortLegend, SortVariables, StepExplanation } from './SortParts.jsx';
import { SORT_ALGORITHMS } from '../utils/sortingComplexity.js';

const VIEWS = {
  bubble: BubbleSortVisualization,
  selection: SelectionSortVisualization,
  insertion: InsertionSortVisualization,
  merge: MergeSortVisualization,
  quick: QuickSortVisualization,
  heap: HeapSortVisualization,
};

/*
 * Common frame for the six algorithm views. Every part reads the same execution
 * state from the shared playback hook: the operation banner, the explanation,
 * the algorithm-specific view, variables, statistics and the result.
 */
export default function SortingVisualization({ state, algorithm, sectionRef, emptyMessage, onReplay }) {
  const meta = SORT_ALGORITHMS[algorithm];
  if (!state) {
    return (
      <section className="dash-card viz viz--empty" aria-label="Visualization" ref={sectionRef}>
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p>{emptyMessage}</p>
        <VizMore />
      </section>
    );
  }

  const View = VIEWS[state.algorithm];
  const asc = state.order === 'asc';
  // A new run (algorithm, order or array) gets its own animation scope, so elements
  // never fly in from a previous run's positions.
  const scope = `sort-${state.algorithm}-${state.order}-${state.original.join('_')}`;

  return (
    <section className={`dash-card viz sort-viz sort-viz--${state.algorithm}`} aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p className="sort-order-badge">
          {asc ? <ArrowUpNarrowWide aria-hidden="true" /> : <ArrowDownWideNarrow aria-hidden="true" />}
          {asc ? 'Ascending' : 'Descending'}
        </p>
      </div>

      <OperationBanner state={state} />
      <StepExplanation state={state} />
      <View key={scope} state={state} scope={scope} />
      <VizMore>
        <SortVariables vars={state.vars} />
        <SortingStatistics state={state} />
        {state.phase === 'complete' && <SortingResult state={state} onReplay={onReplay} />}
        <SortLegend algorithm={state.algorithm} order={state.order} />
      </VizMore>
    </section>
  );
}
