import { useMemo, useRef } from 'react';
import { BookOpen, Eye, PanelLeft } from 'lucide-react';
// Shared Phase 1 building blocks
import ArrayInput from '../../phase 1/components/ArrayInput.jsx';
import PlaybackControls from '../../phase 1/components/PlaybackControls.jsx';
import LearningPanel from '../../phase 1/components/LearningPanel.jsx';
import { randomArray, splitDirectInput, validateEntries } from '../../phase 1/utils/arrayValidation.js';
import { useRememberedState, useWorkspaceMemory } from '../../phase 1/hooks/useWorkspaceMemory.js';
// Phase 2
import SearchSelector from './SearchSelector.jsx';
import SearchInput from './SearchInput.jsx';
import SearchVisualization from './SearchVisualization.jsx';
import SearchComplexity from './SearchComplexity.jsx';
import { SortRequired, SortedCopyInfo } from './SortNotice.jsx';
import useSearch from '../hooks/useSearch.js';
import { buildSearchCode } from '../utils/searchCodeMappings.js';
import { firstUnsortedIndex, isSortedAscending, randomTarget, sortedCopy, validateTarget } from '../utils/searchValidation.js';

const EXAMPLE = [12, 25, 8, 41, 16];
const EXAMPLE_TARGET = 41;
const keyOf = (values) => values.join(',');

export default function SearchWorkspace({ onOpenSidebar }) {
  // Everything the user sets up is remembered while they visit other operations.
  const memory = useWorkspaceMemory('searching');
  const [algorithm, setAlgorithm] = useRememberedState(memory, 'algorithm', 'linear');

  // Draft input (being edited) vs. the generated array and target.
  const [inputMode, setInputMode] = useRememberedState(memory, 'inputMode', 'manual');
  const [manualItems, setManualItems] = useRememberedState(memory, 'manualItems', () => EXAMPLE.map(String));
  const [directText, setDirectText] = useRememberedState(memory, 'directText', EXAMPLE.join(', '));
  const [targetText, setTargetText] = useRememberedState(memory, 'targetText', String(EXAMPLE_TARGET));
  const [errors, setErrors] = useRememberedState(memory, 'errors', []);
  const [targetInvalid, setTargetInvalid] = useRememberedState(memory, 'targetInvalid', false);
  const [original, setOriginal] = useRememberedState(memory, 'original', { values: EXAMPLE, target: EXAMPLE_TARGET }); // used by Reset
  const [active, setActive] = useRememberedState(memory, 'active', EXAMPLE);
  const [target, setTarget] = useRememberedState(memory, 'target', EXAMPLE_TARGET);
  // Binary search on unsorted input only runs after the user asks for a sorted copy of *this* array.
  const [sortedCopyFor, setSortedCopyFor] = useRememberedState(memory, 'sortedCopyFor', null);

  const [mobileView, setMobileView] = useRememberedState(memory, 'mobileView', 'visualize');
  const [learnTab, setLearnTab] = useRememberedState(memory, 'learnTab', 'steps');
  const centerRef = useRef(null);
  const configRef = useRef(null);
  const vizRef = useRef(null);

  const scrollCenterTo = (ref) => {
    requestAnimationFrame(() => {
      const center = centerRef.current;
      const el = ref.current;
      if (center && el) center.scrollTo({ top: Math.max(0, el.offsetTop - 12), behavior: 'smooth' });
    });
  };

  const binary = algorithm === 'binary';
  const sorted = useMemo(() => isSortedAscending(active), [active]);
  const usingSortedCopy = binary && !sorted && sortedCopyFor === keyOf(active);
  const working = useMemo(() => {
    if (!binary || sorted) return active;
    return usingSortedCopy ? sortedCopy(active) : null; // null: precondition not met
  }, [binary, sorted, usingSortedCopy, active]);
  const needsSorting = binary && active.length > 0 && !sorted && !usingSortedCopy;

  const search = useSearch(algorithm, working, target, memory);
  const code = useMemo(() => {
    const values = working ?? active;
    return {
      cpp: buildSearchCode('cpp', algorithm, values, target),
      python: buildSearchCode('python', algorithm, values, target),
    };
  }, [algorithm, working, active, target]);

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const arrayDirty = draftEntries.map((s) => String(s).trim()).join(',') !== keyOf(active);
  const targetDirty = targetText.trim() !== String(target ?? '');
  const dirty = arrayDirty || targetDirty;

  const loadDrafts = (values, t) => {
    setManualItems(values.map(String));
    setDirectText(values.join(', '));
    setTargetText(t == null ? '' : String(t));
  };

  const changeMode = (mode) => {
    if (inputMode === 'direct' && mode !== 'direct') setManualItems(splitDirectInput(directText).map((s) => s.trim()));
    if (inputMode !== 'direct' && mode === 'direct') setDirectText(manualItems.map((s) => s.trim()).join(', '));
    setInputMode(mode);
    setErrors([]);
  };

  const apply = (values, t) => {
    setOriginal({ values, target: t });
    setActive(values);
    setTarget(t);
    loadDrafts(values, t);
    setErrors([]);
    setTargetInvalid(false);
    search.reset();
    scrollCenterTo(vizRef);
  };

  const generate = () => {
    const { values, errors: arrayErrors } = validateEntries(draftEntries);
    const { value: t, error: targetError } = validateTarget(targetText);
    const found = [...arrayErrors, ...(targetError ? [targetError] : [])];
    if (found.length) {
      setErrors(found);
      setTargetInvalid(Boolean(targetError));
      return;
    }
    apply(values, t);
  };

  const randomize = () => {
    const raw = randomArray();
    // In Binary Search mode the generated array is sorted up front (the user typed nothing to preserve).
    const values = binary ? sortedCopy(raw) : raw;
    apply(values, randomTarget(values));
  };

  const reset = () => {
    setActive(original.values);
    setTarget(original.target);
    loadDrafts(original.values, original.target);
    setErrors([]);
    setTargetInvalid(false);
    search.reset();
  };

  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive([]);
    setErrors([]);
    setTargetInvalid(false);
  };

  const editManually = () => {
    changeMode('direct');
    scrollCenterTo(configRef);
    requestAnimationFrame(() => {
      const input = document.getElementById('arr-direct');
      if (input) { input.focus(); input.select(); }
    });
  };

  const emptyMessage = active.length === 0
    ? <>The array is empty. Add elements above and press <strong>Generate Search</strong>.</>
    : <>Binary Search cannot run yet: the array is not sorted. Choose one of the options above.</>;

  return (
    <div className="dash-workspace srch-workspace" data-view={mobileView}>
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
        <section className="dash-card config" aria-labelledby="srch-title" ref={configRef}>
          <div className="config__head">
            <p className="dash-eyebrow">Array · Phase 2</p>
            <h1 id="srch-title" className="config__title">Array Searching</h1>
            <p className="config__desc">
              Learn how searching algorithms locate specific elements in an array through interactive visualizations and step-by-step execution.
            </p>
          </div>

          <div className="config__block">
            <h2 className="dash-label">1. Choose a search algorithm</h2>
            <SearchSelector value={algorithm} onChange={setAlgorithm} />
          </div>

          <div className="config__block">
            <h2 className="dash-label">2. Provide an array and a target</h2>
            <ArrayInput
              mode={inputMode}
              onModeChange={changeMode}
              manualItems={manualItems}
              onManualChange={(items) => { setManualItems(items); setErrors([]); }}
              directText={directText}
              onDirectChange={(text) => { setDirectText(text); setErrors([]); }}
              onRandom={randomize}
              randomHelp={binary
                ? 'Creates 5 to 10 random integers between 1 and 99, already sorted for Binary Search, and picks a target (usually one of the values, sometimes a missing one).'
                : 'Creates 5 to 10 random integers between 1 and 99 and picks a target (usually one of the values, sometimes a missing one).'}
              errors={errors}
              dirty={dirty}
              dirtyText={<>You have changes{targetDirty && !arrayDirty ? ' to the target' : ''} that are not searched yet. Press <strong>Generate Search</strong> to apply them.</>}
              generateLabel="Generate Search"
              onGenerate={generate}
              onReset={reset}
              onClear={clear}
            >
              <SearchInput
                value={targetText}
                onChange={(text) => { setTargetText(text); setErrors([]); setTargetInvalid(false); }}
                onSubmit={generate}
                activeTarget={target}
                invalid={targetInvalid}
              />
            </ArrayInput>
          </div>
        </section>

        {needsSorting && (
          <SortRequired
            values={active}
            breakAt={firstUnsortedIndex(active)}
            onSortCopy={() => { setSortedCopyFor(keyOf(active)); scrollCenterTo(vizRef); }}
            onEditManually={editManually}
          />
        )}
        {usingSortedCopy && (
          <SortedCopyInfo original={active} working={working} onUndo={() => setSortedCopyFor(null)} />
        )}

        <SearchVisualization
          state={search.state}
          algorithm={algorithm}
          sortedCopy={usingSortedCopy}
          sectionRef={vizRef}
          emptyMessage={emptyMessage}
        />
        <PlaybackControls traversal={search} emptyLabel={needsSorting ? 'Needs sorted array' : 'No array'} />
        <SearchComplexity algorithm={algorithm} n={(working ?? active).length} sortedCopy={usingSortedCopy} />
      </main>

      <LearningPanel
        traversal={search}
        code={code}
        tab={learnTab}
        onTabChange={setLearnTab}
        emptyMessage={needsSorting
          ? 'Binary Search needs a sorted array. Sort a copy or enter a sorted array to see its execution steps and code.'
          : 'Generate an array and a target to see the execution steps and code.'}
      />
    </div>
  );
}
