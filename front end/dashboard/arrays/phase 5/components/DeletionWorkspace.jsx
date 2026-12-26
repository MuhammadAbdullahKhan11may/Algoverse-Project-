import { useMemo, useRef } from 'react';
import { BookOpen, Eye, PanelLeft } from 'lucide-react';
// Shared Phase 1 building blocks
import ArrayInput from '../../phase 1/components/ArrayInput.jsx';
import PlaybackControls from '../../phase 1/components/PlaybackControls.jsx';
import LearningPanel from '../../phase 1/components/LearningPanel.jsx';
import { useRememberedState, useWorkspaceMemory } from '../../phase 1/hooks/useWorkspaceMemory.js';
// Phase 5
import DeletionSelector from './DeletionSelector.jsx';
import DeletionInput from './DeletionInput.jsx';
import DeletionVisualization from './DeletionVisualization.jsx';
import DeletionComplexity from './DeletionComplexity.jsx';
import useDeletion from '../hooks/useDeletion.js';
import { buildDeleteCode } from '../utils/deletionCodeMappings.js';
import {
  EMPTY_ARRAY, MAX_SIZE, checkTargetFound, randomArray, randomIndex, randomTarget, splitDirectInput, validateEntries, validateIndex, validateTarget,
} from '../utils/deletionValidation.js';

const DEFAULT_INPUT = { values: [10, 20, 30, 40, 50], index: 2, target: 20 };
const NO_INVALID = { index: false, target: false };
const keyOf = (values) => values.join(',');

export default function DeletionWorkspace({ onOpenSidebar }) {
  // Everything the user sets up is remembered while they visit other operations.
  const memory = useWorkspaceMemory('deletion');
  const [operation, setOperation] = useRememberedState(memory, 'operation', 'beginning');

  // Drafts (being edited) vs. the generated input. `original` is what Reset restores.
  // A rejected input never touches `active`, so the visualized array is never altered by invalid input.
  const [inputMode, setInputMode] = useRememberedState(memory, 'inputMode', 'manual');
  const [manualItems, setManualItems] = useRememberedState(memory, 'manualItems', () => DEFAULT_INPUT.values.map(String));
  const [directText, setDirectText] = useRememberedState(memory, 'directText', DEFAULT_INPUT.values.join(', '));
  const [indexText, setIndexText] = useRememberedState(memory, 'indexText', String(DEFAULT_INPUT.index));
  const [targetText, setTargetText] = useRememberedState(memory, 'targetText', String(DEFAULT_INPUT.target));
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

  const deletion = useDeletion(operation, active, memory);
  const code = useMemo(() => ({
    cpp: buildDeleteCode('cpp', operation, active.values, active.index, active.target),
    python: buildDeleteCode('python', operation, active.values, active.index, active.target),
  }), [operation, active]);

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const dirty = draftEntries.map((s) => String(s).trim()).join(',') !== keyOf(active.values)
    || (operation === 'index' && indexText.trim() !== String(active.index ?? ''))
    || (operation === 'value' && targetText.trim() !== String(active.target ?? ''));

  // Delete at Index needs a valid index, Delete by Value a value that is in the generated array.
  // After switching operation the stored index / value may not fit (e.g. index 4 for a
  // three-element array): nothing runs, and the message explains what is in the field.
  const n = active.values.length;
  let inputIssue = null;
  if (n > 0 && operation === 'index' && !(Number.isInteger(active.index) && active.index >= 0 && active.index < n)) {
    const draft = validateIndex(indexText, n);
    inputIssue = draft.error ? `${draft.error} Enter a valid index and press Generate.` : `Press Generate to delete the element at index ${draft.value}.`;
  }
  if (n > 0 && operation === 'value' && !(Number.isInteger(active.target) && active.values.includes(active.target))) {
    const draft = validateTarget(targetText);
    const missing = draft.error ?? checkTargetFound(active.values, draft.value);
    inputIssue = missing ? `${missing} Then press Generate.` : `Press Generate to delete the first ${draft.value}.`;
  }

  const clearProblems = () => { setErrors([]); setInvalid(NO_INVALID); };

  const loadDrafts = (input) => {
    setManualItems(input.values.map(String));
    setDirectText(input.values.join(', '));
    // Keep a typed index / value that does not fit the generated array, so switching to
    // Delete at Index / Delete by Value can explain exactly what is wrong with it.
    if (input.index != null) setIndexText(String(input.index));
    if (input.target != null) setTargetText(String(input.target));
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
    deletion.reset();
    scrollCenterTo(vizRef);
  };

  const generate = () => {
    const { values, errors: arrayErrors } = draftEntries.length === 0 ? { values: [], errors: [EMPTY_ARRAY] } : validateEntries(draftEntries);
    const size = arrayErrors.length ? null : values.length;
    const idx = operation === 'index' ? validateIndex(indexText, size) : null;
    const tgt = operation === 'value' ? validateTarget(targetText) : null;
    const notFound = tgt && !tgt.error && size != null ? checkTargetFound(values, tgt.value) : null;
    const found = [...arrayErrors, idx?.error, tgt?.error, notFound].filter(Boolean);
    if (found.length) {
      setErrors(found);
      setInvalid({ index: Boolean(idx?.error), target: Boolean(tgt?.error || notFound) });
      return;
    }
    // Other operations ignore the index / value; they are kept (when valid) for a later switch.
    const index = idx ? idx.value : validateIndex(indexText, values.length).value;
    const target = tgt ? tgt.value : validateTarget(targetText).value;
    apply({ values, index, target });
  };

  const reset = () => {
    setActive(original);
    loadDrafts(original);
    clearProblems();
    deletion.reset();
  };

  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive({ ...active, values: [] });
    clearProblems();
  };

  const random = () => {
    const values = randomArray();
    apply({ values, index: randomIndex(values.length), target: randomTarget(values) });
  };

  // Play restarts from the first step when the execution has finished.
  const replay = () => deletion.play();

  const emptyMessage = inputIssue
    ?? <>The array is empty, so there is nothing to delete. Add elements above and press <strong>Generate</strong> to build the visualization.</>;

  return (
    <div className="dash-workspace del-workspace" data-view={mobileView}>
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
        <section className="dash-card config" aria-labelledby="del-title">
          <div className="config__head">
            <p className="dash-eyebrow">Array · Phase 5</p>
            <h1 id="del-title" className="config__title">Array Deletion</h1>
            <p className="config__desc">
              Remove an element from the beginning, from the end, at any index, or by its value, and watch exactly which elements have to shift one position to the left to close the gap.
            </p>
          </div>

          <div className="config__block">
            <h2 className="dash-label">1. Choose what to delete</h2>
            <DeletionSelector value={operation} onChange={changeOperation} onUseExample={apply} />
          </div>

          <div className="config__block">
            <h2 className="dash-label">2. Provide an array{operation === 'index' ? ' and the index to delete' : operation === 'value' ? ' and the value to delete' : ''}</h2>
            <ArrayInput
              mode={inputMode}
              onModeChange={changeMode}
              manualItems={manualItems}
              onManualChange={(items) => { setManualItems(items); clearProblems(); }}
              directText={directText}
              onDirectChange={(text) => { setDirectText(text); clearProblems(); }}
              onRandom={random}
              randomHelp="Creates 5 to 10 random integers between 1 and 99, a random valid index and a random value taken from the array, and loads them straight into the visualization. Negative numbers, zero and duplicates can be typed in manually."
              errors={errors}
              dirty={dirty}
              dirtyText={<>You have changes that are not applied yet. Press <strong>Generate</strong> to run the deletion with them.</>}
              onGenerate={generate}
              onReset={reset}
              onClear={clear}
            >
              <DeletionInput
                operation={operation}
                indexText={indexText}
                onIndexChange={(text) => { setIndexText(text); clearProblems(); }}
                targetText={targetText}
                onTargetChange={(text) => { setTargetText(text); clearProblems(); }}
                onSubmit={generate}
                invalid={invalid}
                draftSize={draftEntries.length}
              />
              <p className="ins-capacity del-capacity">An array holds 1 to {MAX_SIZE} elements; an empty array has nothing to delete.</p>
            </ArrayInput>
          </div>
        </section>

        <DeletionVisualization
          state={deletion.state}
          operation={operation}
          sectionRef={vizRef}
          onReplay={replay}
          emptyMessage={emptyMessage}
        />
        <PlaybackControls traversal={deletion} />
        <DeletionComplexity
          operation={operation}
          n={n}
          index={operation === 'index' ? active.index : null}
          found={operation === 'value' ? active.values.indexOf(active.target) : -1}
          target={active.target}
        />
      </main>

      <LearningPanel
        traversal={deletion}
        code={code}
        tab={learnTab}
        onTabChange={setLearnTab}
        emptyMessage={inputIssue ? 'Enter a valid input and press Generate to see the execution steps and the C++ and Python code.' : 'Generate an array to see the execution steps and the C++ and Python code.'}
      />
    </div>
  );
}
