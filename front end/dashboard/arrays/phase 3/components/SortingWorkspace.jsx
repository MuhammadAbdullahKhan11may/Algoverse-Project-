import { useMemo, useRef } from 'react';
import { BookOpen, Eye, PanelLeft } from 'lucide-react';
// Shared Phase 1 building blocks
import ArrayInput from '../../phase 1/components/ArrayInput.jsx';
import PlaybackControls from '../../phase 1/components/PlaybackControls.jsx';
import LearningPanel from '../../phase 1/components/LearningPanel.jsx';
import { useRememberedState, useWorkspaceMemory } from '../../phase 1/hooks/useWorkspaceMemory.js';
// Phase 3
import SortingSelector, { SortOrderToggle } from './SortingSelector.jsx';
import SortingVisualization from './SortingVisualization.jsx';
import SortingComplexity from './SortingComplexity.jsx';
import useSorting from '../hooks/useSorting.js';
import { buildSortCode } from '../utils/sortingCodeMappings.js';
import { SORT_ALGORITHMS } from '../utils/sortingComplexity.js';
import { isSortedIn, randomArray, splitDirectInput, validateEntries } from '../utils/sortingValidation.js';

const EXAMPLE = SORT_ALGORITHMS.bubble.example;
const keyOf = (values) => values.join(',');

export default function SortingWorkspace({ onOpenSidebar }) {
  // Everything the user sets up is remembered while they visit other operations.
  const memory = useWorkspaceMemory('sorting');
  const [algorithm, setAlgorithm] = useRememberedState(memory, 'algorithm', 'bubble');
  const [order, setOrder] = useRememberedState(memory, 'order', 'asc');

  // Draft input (being edited) vs. the generated array. `original` is what Reset restores;
  // the engines always sort a copy, so neither array is ever mutated.
  const [inputMode, setInputMode] = useRememberedState(memory, 'inputMode', 'manual');
  const [manualItems, setManualItems] = useRememberedState(memory, 'manualItems', () => EXAMPLE.map(String));
  const [directText, setDirectText] = useRememberedState(memory, 'directText', EXAMPLE.join(', '));
  const [errors, setErrors] = useRememberedState(memory, 'errors', []);
  const [original, setOriginal] = useRememberedState(memory, 'original', EXAMPLE);
  const [active, setActive] = useRememberedState(memory, 'active', EXAMPLE);

  const [mobileView, setMobileView] = useRememberedState(memory, 'mobileView', 'visualize');
  const [learnTab, setLearnTab] = useRememberedState(memory, 'learnTab', 'steps');
  const centerRef = useRef(null);
  const vizRef = useRef(null);

  const scrollCenterTo = (ref) => {
    requestAnimationFrame(() => {
      const center = centerRef.current;
      const el = ref.current;
      if (center && el) center.scrollTo({ top: Math.max(0, el.offsetTop - 12), behavior: 'smooth' });
    });
  };

  const sorting = useSorting(algorithm, active, order, memory);
  const code = useMemo(() => ({
    cpp: buildSortCode('cpp', algorithm, active, order),
    python: buildSortCode('python', algorithm, active, order),
  }), [algorithm, active, order]);

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const dirty = draftEntries.map((s) => String(s).trim()).join(',') !== keyOf(active);

  const loadDrafts = (values) => {
    setManualItems(values.map(String));
    setDirectText(values.join(', '));
  };

  const changeMode = (mode) => {
    if (inputMode === 'direct' && mode !== 'direct') setManualItems(splitDirectInput(directText).map((s) => s.trim()));
    if (inputMode !== 'direct' && mode === 'direct') setDirectText(manualItems.map((s) => s.trim()).join(', '));
    setInputMode(mode);
    setErrors([]);
  };

  const apply = (values) => {
    setOriginal(values);
    setActive(values);
    loadDrafts(values);
    setErrors([]);
    sorting.reset();
    scrollCenterTo(vizRef);
  };

  const generate = () => {
    const { values, errors: found } = validateEntries(draftEntries);
    if (found.length) {
      setErrors(found);
      return;
    }
    apply(values);
  };

  const reset = () => {
    setActive(original);
    loadDrafts(original);
    setErrors([]);
    sorting.reset();
  };

  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive([]);
    setErrors([]);
  };

  // Play restarts from the first step when the execution has finished.
  const replay = () => sorting.play();

  const alreadySorted = active.length > 1 && isSortedIn(active, order);

  return (
    <div className="dash-workspace sort-workspace" data-view={mobileView}>
      <div className="dash-mobilebar">
        <button type="button" className="dash-icon-btn" onClick={onOpenSidebar} aria-label="Open array operations">
          <PanelLeft aria-hidden="true" />
        </button>
        <div className="dash-segment" role="tablist" aria-label="Workspace view">
          <button type="button" role="tab" aria-selected={mobileView === 'visualize'} className={mobileView === 'visualize' ? 'is-active' : ''} onClick={() => setMobileView('visualize')}>
            <Eye aria-hidden="true" /> Visualize
          </button>
          <button type="button" role="tab" aria-selected={mobileView === 'learn'} className={mobileView === 'learn' ? 'is-active' : ''} onClick={() => setMobileView('learn')}>
            <BookOpen aria-hidden="true" /> Code &amp; Steps
          </button>
        </div>
      </div>

      <main className="dash-center" id="array-workspace" ref={centerRef}>
        <section className="dash-card config" aria-labelledby="sort-title">
          <div className="config__head">
            <p className="dash-eyebrow">Array · Phase 3</p>
            <h1 id="sort-title" className="config__title">Array Sorting</h1>
            <p className="config__desc">
              Choose one of six sorting algorithms and watch it put your array in order, one comparison, swap, shift, split, merge, partition or heap operation at a time.
            </p>
          </div>

          <div className="config__block">
            <h2 className="dash-label">1. Choose a sorting algorithm</h2>
            <SortingSelector value={algorithm} onChange={setAlgorithm} onUseExample={apply} />
          </div>

          <div className="config__block">
            <h2 className="dash-label">2. Choose the order</h2>
            <SortOrderToggle value={order} onChange={setOrder} />
          </div>

          <div className="config__block">
            <h2 className="dash-label">3. Provide an array</h2>
            <ArrayInput
              mode={inputMode}
              onModeChange={changeMode}
              manualItems={manualItems}
              onManualChange={(items) => { setManualItems(items); setErrors([]); }}
              directText={directText}
              onDirectChange={(text) => { setDirectText(text); setErrors([]); }}
              onRandom={() => apply(randomArray())}
              randomHelp="Creates 5 to 10 random integers between 1 and 99 and loads them straight into the visualization. Negative numbers and duplicates can be typed in manually."
              errors={errors}
              dirty={dirty}
              dirtyText={<>You have changes that are not sorted yet. Press <strong>Generate</strong> to apply them.</>}
              onGenerate={generate}
              onReset={reset}
              onClear={clear}
            />
          </div>
          {alreadySorted && (
            <p className="sort-presorted">
              This array is already in {order === 'asc' ? 'ascending' : 'descending'} order. That is the best case for some algorithms (Bubble and Insertion Sort finish in one pass) and the worst case for Quick Sort with a last-element pivot.
            </p>
          )}
        </section>

        <SortingVisualization
          state={sorting.state}
          algorithm={algorithm}
          sectionRef={vizRef}
          onReplay={replay}
          emptyMessage={<>The array is empty. Add elements above and press <strong>Generate</strong> to build the visualization.</>}
        />
        <PlaybackControls traversal={sorting} />
        <SortingComplexity algorithm={algorithm} n={active.length} />
      </main>

      <LearningPanel
        traversal={sorting}
        code={code}
        tab={learnTab}
        onTabChange={setLearnTab}
        emptyMessage="Generate an array to see the execution steps and the C++ and Python code."
      />
    </div>
  );
}
