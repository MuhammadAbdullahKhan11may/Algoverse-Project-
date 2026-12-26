import { useMemo, useRef } from 'react';
import { BookOpen, Eye, PanelLeft } from 'lucide-react';
// Shared Phase 1 building blocks
import ArrayInput from '../../phase 1/components/ArrayInput.jsx';
import PlaybackControls from '../../phase 1/components/PlaybackControls.jsx';
import LearningPanel from '../../phase 1/components/LearningPanel.jsx';
import { useRememberedState, useWorkspaceMemory } from '../../phase 1/hooks/useWorkspaceMemory.js';
// Phase 4
import InsertionSelector from './InsertionSelector.jsx';
import InsertionInput from './InsertionInput.jsx';
import InsertionVisualization from './InsertionVisualization.jsx';
import InsertionComplexity from './InsertionComplexity.jsx';
import useInsertion from '../hooks/useInsertion.js';
import { buildInsertCode } from '../utils/insertionCodeMappings.js';
import {
  MAX_SIZE, checkCapacity, randomArray, randomIndex, randomValue, splitDirectInput, validateEntries, validateIndex, validateValue,
} from '../utils/insertionValidation.js';

const DEFAULT_INPUT = { values: [10, 20, 30, 40], value: 5, index: 2 };
const NO_INVALID = { value: false, index: false };
const keyOf = (values) => values.join(',');

export default function InsertionWorkspace({ onOpenSidebar }) {
  // Everything the user sets up is remembered while they visit other operations.
  const memory = useWorkspaceMemory('insertion');
  const [operation, setOperation] = useRememberedState(memory, 'operation', 'beginning');

  // Drafts (being edited) vs. the generated input. `original` is what Reset restores.
  // A rejected input never touches `active`, so the visualized array is never altered by invalid input.
  const [inputMode, setInputMode] = useRememberedState(memory, 'inputMode', 'manual');
  const [manualItems, setManualItems] = useRememberedState(memory, 'manualItems', () => DEFAULT_INPUT.values.map(String));
  const [directText, setDirectText] = useRememberedState(memory, 'directText', DEFAULT_INPUT.values.join(', '));
  const [valueText, setValueText] = useRememberedState(memory, 'valueText', String(DEFAULT_INPUT.value));
  const [indexText, setIndexText] = useRememberedState(memory, 'indexText', String(DEFAULT_INPUT.index));
  const [errors, setErrors] = useRememberedState(memory, 'errors', []);
  const [invalid, setInvalid] = useRememberedState(memory, 'invalid', NO_INVALID);
  const [original, setOriginal] = useRememberedState(memory, 'original', DEFAULT_INPUT);
  const [active, setActive] = useRememberedState(memory, 'active', DEFAULT_INPUT);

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

  const insertion = useInsertion(operation, active, memory);
  const code = useMemo(() => ({
    cpp: buildInsertCode('cpp', operation, active.values, active.value, active.index),
    python: buildInsertCode('python', operation, active.values, active.value, active.index),
  }), [operation, active]);

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const dirty = draftEntries.map((s) => String(s).trim()).join(',') !== keyOf(active.values)
    || valueText.trim() !== String(active.value)
    || (operation === 'index' && indexText.trim() !== String(active.index ?? ''));

  // Insert at Index needs a valid index for the generated array. After switching operation the
  // stored index may not fit (e.g. index 3 for a one-element array): nothing runs, and the
  // message explains the index currently in the field.
  const n = active.values.length;
  const activeIndexValid = Number.isInteger(active.index) && active.index >= 0 && active.index <= n;
  let indexIssue = null;
  if (operation === 'index' && n > 0 && !activeIndexValid) {
    const draft = validateIndex(indexText, n);
    indexIssue = draft.error ? `${draft.error} Enter a valid index and press Generate.` : `Press Generate to insert at index ${draft.value}.`;
  }

  const clearProblems = () => { setErrors([]); setInvalid(NO_INVALID); };

  const loadDrafts = (input) => {
    setManualItems(input.values.map(String));
    setDirectText(input.values.join(', '));
    setValueText(String(input.value));
    // Keep the typed index when it does not fit the generated array (e.g. generated with Insert at Beginning),
    // so switching to Insert at Index can explain exactly what is wrong with it.
    if (input.index != null) setIndexText(String(input.index));
  };

  const changeMode = (mode) => {
    if (inputMode === 'direct' && mode !== 'direct') setManualItems(splitDirectInput(directText).map((s) => s.trim()));
    if (inputMode !== 'direct' && mode === 'direct') setDirectText(manualItems.map((s) => s.trim()).join(', '));
    setInputMode(mode);
    clearProblems();
  };

  const changeOperation = (id) => {
    setOperation(id);
    clearProblems();
  };

  const apply = (input) => {
    setOriginal(input);
    setActive(input);
    loadDrafts(input);
    clearProblems();
    insertion.reset();
    scrollCenterTo(vizRef);
  };

  const generate = () => {
    const { values, errors: arrayErrors } = validateEntries(draftEntries);
    const n = arrayErrors.length ? null : values.length;
    const capacityError = n == null ? null : checkCapacity(n);
    const v = validateValue(valueText);
    const idx = operation === 'index' ? validateIndex(indexText, n) : null;
    const found = [...arrayErrors, capacityError, v.error, idx?.error].filter(Boolean);
    if (found.length) {
      setErrors(found);
      setInvalid({ value: Boolean(v.error), index: Boolean(idx?.error) });
      return;
    }
    // Beginning / end ignore the index; it is kept (when valid) for a later switch to Insert at Index.
    const index = idx ? idx.value : validateIndex(indexText, values.length).value;
    apply({ values, value: v.value, index });
  };

  const reset = () => {
    setActive(original);
    loadDrafts(original);
    clearProblems();
    insertion.reset();
  };

  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive({ ...active, values: [] });
    clearProblems();
  };

  const random = () => {
    const values = randomArray();
    apply({ values, value: randomValue(), index: randomIndex(values.length) });
  };

  // Play restarts from the first step when the execution has finished.
  const replay = () => insertion.play();

  const emptyMessage = indexIssue
    ?? <>The array is empty. Add elements above and press <strong>Generate</strong> to build the visualization.</>;

  return (
    <div className="dash-workspace ins-workspace" data-view={mobileView}>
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
        <section className="dash-card config" aria-labelledby="ins-title">
          <div className="config__head">
            <p className="dash-eyebrow">Array · Phase 4</p>
            <h1 id="ins-title" className="config__title">Array Insertion</h1>
            <p className="config__desc">
              Add a new element at the beginning, at the end or at any index, and watch exactly which elements have to shift one position to the right to make room for it.
            </p>
          </div>

          <div className="config__block">
            <h2 className="dash-label">1. Choose where to insert</h2>
            <InsertionSelector value={operation} onChange={changeOperation} onUseExample={apply} />
          </div>

          <div className="config__block">
            <h2 className="dash-label">2. Provide an array and the value to insert</h2>
            <ArrayInput
              mode={inputMode}
              onModeChange={changeMode}
              manualItems={manualItems}
              onManualChange={(items) => { setManualItems(items); clearProblems(); }}
              directText={directText}
              onDirectChange={(text) => { setDirectText(text); clearProblems(); }}
              onRandom={random}
              randomHelp="Creates 5 to 10 random integers between 1 and 99, a random value to insert and a random valid index, and loads them straight into the visualization. Negative numbers, zero and duplicates can be typed in manually."
              errors={errors}
              dirty={dirty}
              dirtyText={<>You have changes that are not applied yet. Press <strong>Generate</strong> to run the insertion with them.</>}
              onGenerate={generate}
              onReset={reset}
              onClear={clear}
            >
              <InsertionInput
                operation={operation}
                valueText={valueText}
                onValueChange={(text) => { setValueText(text); clearProblems(); }}
                indexText={indexText}
                onIndexChange={(text) => { setIndexText(text); clearProblems(); }}
                onSubmit={generate}
                invalid={invalid}
                draftSize={draftEntries.length}
              />
              <p className="ins-capacity">
                Capacity: an array holds at most {MAX_SIZE} elements, so it can have up to {MAX_SIZE - 1} before an insertion.
              </p>
            </ArrayInput>
          </div>
        </section>

        <InsertionVisualization
          state={insertion.state}
          operation={operation}
          sectionRef={vizRef}
          onReplay={replay}
          emptyMessage={emptyMessage}
        />
        <PlaybackControls traversal={insertion} />
        <InsertionComplexity operation={operation} n={n} index={operation === 'index' ? active.index : null} />
      </main>

      <LearningPanel
        traversal={insertion}
        code={code}
        tab={learnTab}
        onTabChange={setLearnTab}
        emptyMessage={indexIssue ? 'Enter a valid index and press Generate to see the execution steps and the C++ and Python code.' : 'Generate an array to see the execution steps and the C++ and Python code.'}
      />
    </div>
  );
}
