import { useMemo, useRef, useState } from 'react';
import { BookOpen, Eye, PanelLeft } from 'lucide-react';
import TraversalSelector from './TraversalSelector.jsx';
import ArrayInput from './ArrayInput.jsx';
import ArrayVisualization from './ArrayVisualization.jsx';
import PlaybackControls from './PlaybackControls.jsx';
import ComplexityPanel from './ComplexityPanel.jsx';
import LearningPanel from './LearningPanel.jsx';
import useTraversal from '../hooks/useTraversal.js';
import { buildCode } from '../algorithms/codeTemplates.js';
import { randomArray, splitDirectInput, validateEntries } from '../utils/arrayValidation.js';

const EXAMPLE = [12, 25, 8, 41, 16];

export default function TraversalWorkspace({ onOpenSidebar }) {
  const [direction, setDirection] = useState('forward');

  // Draft input (what the user is editing) vs. the generated arrays.
  const [inputMode, setInputMode] = useState('manual');
  const [manualItems, setManualItems] = useState(EXAMPLE.map(String));
  const [directText, setDirectText] = useState(EXAMPLE.join(', '));
  const [errors, setErrors] = useState([]);
  const [original, setOriginal] = useState(EXAMPLE); // last generated array (used by Reset)
  const [active, setActive] = useState(EXAMPLE); // array being visualized

  const [mobileView, setMobileView] = useState('visualize');
  const centerRef = useRef(null);
  const vizRef = useRef(null);

  // After a new array is generated, bring the visualization into view.
  const showVisualization = () => {
    requestAnimationFrame(() => {
      const center = centerRef.current;
      const viz = vizRef.current;
      if (center && viz) center.scrollTo({ top: Math.max(0, viz.offsetTop - 12), behavior: 'smooth' });
    });
  };

  const traversal = useTraversal(active, direction);
  const code = useMemo(
    () => ({ cpp: buildCode('cpp', direction, active), python: buildCode('python', direction, active) }),
    [direction, active],
  );

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const dirty = draftEntries.map((s) => String(s).trim()).join(',') !== active.join(',');

  const loadDrafts = (values) => {
    setManualItems(values.map(String));
    setDirectText(values.join(', '));
  };

  const changeMode = (mode) => {
    // keep both drafts describing the same array when switching input method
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
    traversal.reset();
    showVisualization();
  };

  const generate = () => {
    const { values, errors: found } = validateEntries(draftEntries);
    if (found.length) {
      setErrors(found);
      return;
    }
    apply(values);
  };

  const randomize = () => apply(randomArray());

  const reset = () => {
    setActive(original);
    loadDrafts(original);
    setErrors([]);
    traversal.reset();
  };

  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive([]);
    setErrors([]);
  };

  return (
    <div className="dash-workspace" data-view={mobileView}>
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
        <section className="dash-card config" aria-labelledby="trav-title">
          <div className="config__head">
            <p className="dash-eyebrow">Array · Phase 1</p>
            <h1 id="trav-title" className="config__title">Array Traversal</h1>
            <p className="config__desc">Explore how an algorithm visits each element of an array, one step at a time.</p>
          </div>

          <div className="config__block">
            <h2 className="dash-label">1. Choose a traversal type</h2>
            <TraversalSelector value={direction} onChange={setDirection} />
          </div>

          <div className="config__block">
            <h2 className="dash-label">2. Provide an array</h2>
            <ArrayInput
              mode={inputMode}
              onModeChange={changeMode}
              manualItems={manualItems}
              onManualChange={(items) => { setManualItems(items); setErrors([]); }}
              directText={directText}
              onDirectChange={(text) => { setDirectText(text); setErrors([]); }}
              onRandom={randomize}
              errors={errors}
              dirty={dirty}
              onGenerate={generate}
              onReset={reset}
              onClear={clear}
            />
          </div>
        </section>

        <ArrayVisualization state={traversal.state} direction={direction} onDirectionChange={setDirection} sectionRef={vizRef} />
        <PlaybackControls traversal={traversal} />
        <ComplexityPanel direction={direction} n={active.length} />
      </main>

      <LearningPanel traversal={traversal} code={code} />
    </div>
  );
}
