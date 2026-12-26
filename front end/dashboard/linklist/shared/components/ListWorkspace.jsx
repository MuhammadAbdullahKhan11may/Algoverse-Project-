import { useMemo, useRef } from 'react';
import {
  ArrowLeftFromLine, ArrowRightFromLine, ArrowRightLeft, BookOpen, Eye, GitMerge, Hash, ListMinus, ListPlus, MoveLeft, MoveRight,
  PanelLeft, Plus, Search, Target, WandSparkles,
} from 'lucide-react';
// Shared Array building blocks (reused as is)
import ArrayInput from '../../../arrays/phase 1/components/ArrayInput.jsx';
import PlaybackControls from '../../../arrays/phase 1/components/PlaybackControls.jsx';
import LearningPanel from '../../../arrays/phase 1/components/LearningPanel.jsx';
import ComplexityPanel from '../../../arrays/phase 1/components/ComplexityPanel.jsx';
import { usePlayback } from '../../../arrays/phase 1/hooks/useTraversal.js';
import { useRememberedState, useWorkspaceMemory } from '../../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { SortOrderToggle } from '../../../arrays/phase 3/components/SortingSelector.jsx';
// Linked list
import ListVisualization from '../visualization/ListVisualization.jsx';
import { activeIssue, notationsFor, operationSpec, validateFields } from '../operations/catalog.js';
import { MAX_SIZE, randomArray, randomBetween, randomValue, splitDirectInput, validateNodes } from '../structures/validation.js';

const ICONS = {
  forward: MoveRight, backward: MoveLeft, sequential: Search,
  bubble: ArrowRightLeft, selection: Target, insertion: ListPlus, merge: GitMerge,
  beginning: ArrowLeftFromLine, end: ArrowRightFromLine, middle: Plus,
};

const DEFAULTS = {
  traversal: { values: [10, 20, 30, 40, 50], params: {} },
  searching: { values: [12, 7, 25, 7, 31], params: { target: 7 } },
  sorting: { values: [29, 10, 14, 37, 13], params: {} },
  insertion: { values: [10, 20, 40, 50], params: { value: 30, position: 2 } },
  deletion: { values: [10, 20, 30, 40, 50], params: { position: 2 } },
};

const TERMS = { item: 'node', items: 'nodes', position: 'position', structure: 'list', Structure: 'List' };
const NO_CODE = { lines: [], map: {}, text: '' };
const keyOf = (values) => values.join(',');
const asText = (params) => ({
  target: params.target != null ? String(params.target) : '',
  value: params.value != null ? String(params.value) : '',
  position: params.position != null ? String(params.position) : '',
});

const FIELD_UI = {
  target: { id: 'll-target', label: 'Value to search for', Icon: Target, placeholder: 'e.g. 25', hint: () => 'An integer. If it appears more than once, the first occurrence (closest to head) is reported.' },
  value: { id: 'll-value', label: 'Value to insert', Icon: Plus, placeholder: 'e.g. 25', hint: () => `An integer from -999 to 999. Duplicates are allowed.` },
  position: {
    id: 'll-position', label: 'Position', Icon: Hash, placeholder: 'e.g. 2',
    hint: (operation, n) => (operation === 'insertion'
      ? <>Zero-based. Insert at Middle uses 1 to <strong>n − 1</strong>{n >= 2 ? <> (1 to {n - 1} for this list)</> : ''}: the new node lands between two existing nodes.</>
      : <>Zero-based. Delete at Middle uses 1 to <strong>n − 2</strong>{n >= 3 ? <> (1 to {n - 2} for this list)</> : ''}: a node with a node on each side.</>),
  },
};

function Fields({ operation, fields, texts, onChange, invalid, onSubmit, draftSize }) {
  if (!fields.length) return null;
  return (
    <div className="ins-fields ll-fields">
      {fields.map((field) => {
        const ui = FIELD_UI[field];
        return (
          <div key={field} className="ins-field">
            <label className="ins-field__label" htmlFor={ui.id}><ui.Icon aria-hidden="true" /> {ui.label}</label>
            <input
              id={ui.id}
              className={`dash-input dash-input--mono ins-field__input${invalid[field] ? ' is-invalid' : ''}`}
              value={texts[field]}
              inputMode="numeric"
              placeholder={ui.placeholder}
              autoComplete="off"
              spellCheck="false"
              aria-invalid={invalid[field] || undefined}
              aria-describedby={`${ui.id}-hint`}
              onChange={(e) => onChange(field, e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit(); } }}
            />
            <p className="ins-field__hint" id={`${ui.id}-hint`}>{ui.hint(operation, draftSize)}</p>
          </div>
        );
      })}
    </div>
  );
}

function VariantSelector({ spec, ids, value, onChange, onUseExample }) {
  const selected = spec.variants[value];
  const ex = selected.example;
  const extra = [ex.target != null && `target ${ex.target}`, ex.value != null && `value ${ex.value}`, ex.position != null && `position ${ex.position}`].filter(Boolean).join(', ');
  return (
    <>
      <div className={`trav-select ll-select ll-select--${ids.length}`} role="radiogroup" aria-label={spec.pick}>
        {ids.map((id) => {
          const v = spec.variants[id];
          const Icon = ICONS[id];
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={value === id}
              className={`trav-option ins-option ll-option${value === id ? ' is-selected' : ''}`}
              data-variant={id}
              onClick={() => onChange(id)}
            >
              <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.1} /></span>
              <span className="trav-option__text">
                <span className="trav-option__label">{v.label}</span>
                <span className="ins-option__tagline">{v.tagline}</span>
              </span>
              <span className="trav-option__radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="ins-op-desc ll-op-desc" aria-live="polite">
        <p><strong>{selected.label}:</strong> {selected.description}</p>
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => onUseExample(ex)}>
          <WandSparkles aria-hidden="true" /> Try its example {ex.values.join(' → ')}{extra ? `, ${extra}` : ''}
        </button>
      </div>
    </>
  );
}

/*
 * One workspace for every linked-list operation and list type. The operation catalog
 * supplies the variants, inputs, generators and complexity; the list-type adapter
 * supplies the type-specific behaviour. Everything the user sets up is remembered per
 * type and operation while they visit other operations.
 */
export default function ListWorkspace({ type, operation, onOpenSidebar }) {
  // The shared operation with this list type's wording and complexities (stable per type).
  const spec = useMemo(() => operationSpec(type, operation), [type, operation]);
  const ids = spec.variantIds(type);
  const memory = useWorkspaceMemory(`ll:${type.id}:${operation}`);
  const defaults = DEFAULTS[operation];

  const [variant, setVariant] = useRememberedState(memory, 'variant', ids[0]);
  const [order, setOrder] = useRememberedState(memory, 'order', 'asc');
  const [inputMode, setInputMode] = useRememberedState(memory, 'inputMode', 'manual');
  const [manualItems, setManualItems] = useRememberedState(memory, 'manualItems', () => defaults.values.map(String));
  const [directText, setDirectText] = useRememberedState(memory, 'directText', defaults.values.join(', '));
  const [texts, setTexts] = useRememberedState(memory, 'texts', () => asText(defaults.params));
  const [errors, setErrors] = useRememberedState(memory, 'errors', []);
  const [invalid, setInvalid] = useRememberedState(memory, 'invalid', {});
  const [original, setOriginal] = useRememberedState(memory, 'original', defaults);
  const [active, setActive] = useRememberedState(memory, 'active', defaults);
  const [mobileView, setMobileView] = useRememberedState(memory, 'mobileView', 'visualize');
  const [learnTab, setLearnTab] = useRememberedState(memory, 'learnTab', 'steps');
  const centerRef = useRef(null);
  const vizRef = useRef(null);

  const fields = spec.fields(variant);
  const issue = activeIssue(operation, variant, active);
  const states = useMemo(
    () => (issue ? [] : spec.states(type, variant, active.values, active.params, order)),
    [issue, spec, type, variant, active, order],
  );
  const playback = usePlayback(states, memory);
  const code = useMemo(() => (issue ? { cpp: NO_CODE, python: NO_CODE } : {
    cpp: spec.code(type, 'cpp', variant, active.values, active.params, order),
    python: spec.code(type, 'python', variant, active.values, active.params, order),
  }), [issue, spec, type, variant, active, order]);

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const dirty = draftEntries.map((s) => String(s).trim()).join(',') !== keyOf(active.values)
    || fields.some((f) => texts[f].trim() !== String(active.params[f] ?? ''));

  const scrollCenterTo = (ref) => {
    requestAnimationFrame(() => {
      const center = centerRef.current;
      const el = ref.current;
      if (center && el) center.scrollTo({ top: Math.max(0, el.offsetTop - 12), behavior: 'smooth' });
    });
  };
  const clearProblems = () => { setErrors([]); setInvalid({}); };

  const apply = (input) => {
    setOriginal(input);
    setActive(input);
    setManualItems(input.values.map(String));
    setDirectText(input.values.join(', '));
    setTexts((t) => ({ ...t, ...Object.fromEntries(Object.entries(asText(input.params)).filter(([, v]) => v !== '')) }));
    clearProblems();
    playback.reset();
    scrollCenterTo(vizRef);
  };

  const generate = () => {
    const list = validateNodes(draftEntries, { allowEmpty: operation !== 'deletion' });
    const n = list.errors.length ? null : list.values.length;
    const checked = validateFields(operation, variant, texts, n);
    const found = [...list.errors, ...checked.errors];
    if (found.length) {
      setErrors(found);
      setInvalid(checked.invalid);
      return;
    }
    // Inputs this variant does not use keep their generated values for a later switch
    // (a position that no longer fits is explained when that variant is selected).
    apply({ values: list.values, params: { ...active.params, ...checked.params } });
  };

  const reset = () => {
    setActive(original);
    setManualItems(original.values.map(String));
    setDirectText(original.values.join(', '));
    setTexts((t) => ({ ...t, ...Object.fromEntries(Object.entries(asText(original.params)).filter(([, v]) => v !== '')) }));
    clearProblems();
    playback.reset();
  };

  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive({ ...active, values: [] });
    clearProblems();
  };

  const random = () => {
    const values = randomArray();
    const n = values.length;
    const params = { ...active.params };
    if (operation === 'searching') params.target = Math.random() < 0.8 ? values[randomBetween(0, n - 1)] : randomValue();
    if (operation === 'insertion') { params.value = randomValue(); params.position = randomBetween(1, n - 1); }
    if (operation === 'deletion') params.position = randomBetween(1, n - 2);
    apply({ values, params });
  };

  const meta = spec.variants[variant];
  const title = `${type.label} ${spec.title}`;
  const badge = {
    traversal: type.shape.circular ? (variant === 'backward' ? 'tail → … → back to tail' : 'head → … → back to head') : variant === 'backward' ? 'tail → null' : 'head → null',
    searching: `target ${active.params.target}`,
    sorting: order === 'asc' ? 'ascending' : 'descending',
    insertion: `insert ${active.params.value} at position ${variant === 'beginning' ? 0 : variant === 'end' ? active.values.length : active.params.position}`,
    deletion: `delete position ${variant === 'beginning' ? 0 : variant === 'end' ? active.values.length - 1 : active.params.position}`,
  }[operation];
  const complexity = spec.complexity(variant);

  const emptyMessage = issue
    ? <>{issue} {operation === 'deletion' && active.values.length === 0 ? <>Add nodes above and press <strong>Generate</strong>.</> : <>Enter a valid input above and press <strong>Generate</strong>.</>}</>
    : 'Generate a list to build the visualization.';

  return (
    <div className="dash-workspace ll-workspace" data-view={mobileView}>
      <div className="dash-mobilebar">
        <button type="button" className="dash-icon-btn" onClick={onOpenSidebar} aria-label="Open linked list operations">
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

      <main className="dash-center" id="list-workspace" ref={centerRef}>
        <section className="dash-card config" aria-labelledby="ll-title">
          <div className="config__head">
            <p className="dash-eyebrow">{type.label} · Phase {type.phase}</p>
            <h1 id="ll-title" className="config__title">{title}</h1>
            <p className="config__desc">{spec.intro}</p>
          </div>

          <div className="config__block">
            <h2 className="dash-label">1. {spec.pick}</h2>
            <VariantSelector spec={spec} ids={ids} value={variant} onChange={(id) => { setVariant(id); clearProblems(); }} onUseExample={(ex) => apply({ values: ex.values, params: { ...active.params, ...Object.fromEntries(['target', 'value', 'position'].filter((k) => ex[k] != null).map((k) => [k, ex[k]])) } })} />
          </div>

          {spec.hasOrder && (
            <div className="config__block">
              <h2 className="dash-label">2. Choose the order</h2>
              <SortOrderToggle value={order} onChange={setOrder} />
            </div>
          )}

          <div className="config__block">
            <h2 className="dash-label">{spec.hasOrder ? 3 : 2}. Build the list{fields.length ? ` and enter the ${fields.map((f) => FIELD_UI[f].label.toLowerCase()).join(' and ')}` : ''}</h2>
            <ArrayInput
              terms={TERMS}
              mode={inputMode}
              onModeChange={(mode) => {
                if (inputMode === 'direct' && mode !== 'direct') setManualItems(splitDirectInput(directText).map((s) => s.trim()));
                if (inputMode !== 'direct' && mode === 'direct') setDirectText(manualItems.map((s) => s.trim()).join(', '));
                setInputMode(mode);
                clearProblems();
              }}
              manualItems={manualItems}
              onManualChange={(items) => { setManualItems(items); clearProblems(); }}
              directText={directText}
              onDirectChange={(text) => { setDirectText(text); clearProblems(); }}
              onRandom={random}
              randomHelp={`Creates a list of 5 to 10 random integers between 1 and 99${fields.length ? ' with a matching random input' : ''} and loads it straight into the visualization. Negative numbers, zero and duplicates can be typed in manually.`}
              errors={errors}
              dirty={dirty}
              dirtyText={<>You have changes that are not applied yet. Press <strong>Generate</strong> to build the list and run the operation with them.</>}
              onGenerate={generate}
              onReset={reset}
              onClear={clear}
            >
              <Fields
                operation={operation}
                fields={fields}
                texts={texts}
                onChange={(field, value) => { setTexts((t) => ({ ...t, [field]: value })); clearProblems(); }}
                invalid={invalid}
                onSubmit={generate}
                draftSize={draftEntries.length}
              />
              <p className="ins-capacity ll-capacity">
                A list holds 0 to {MAX_SIZE} nodes here{operation === 'deletion' ? '; an empty list has nothing to delete' : '; an empty list (head = null) is allowed'}.
                Unlike an array it has no fixed capacity: {operation === 'insertion' ? `inserting into a list of ${MAX_SIZE} simply makes ${MAX_SIZE + 1} nodes.` : 'nodes are created one at a time.'}
              </p>
            </ArrayInput>
          </div>
        </section>

        <ListVisualization
          state={playback.state}
          title={meta.label}
          badge={badge}
          original={active.values}
          sectionRef={vizRef}
          emptyMessage={emptyMessage}
          onReplay={() => playback.play()}
        />
        <PlaybackControls traversal={playback} emptyLabel="No list" />
        <ComplexityPanel label={meta.label} rows={complexity.rows} notations={notationsFor(complexity.rows, meta.label)}>
          <div className="complexity__why">
            <h3>Why these complexities for a {type.label.toLowerCase()}?</h3>
            {complexity.why.map((p) => <p key={p}>{p}</p>)}
          </div>
        </ComplexityPanel>
      </main>

      <LearningPanel
        traversal={playback}
        code={code}
        tab={learnTab}
        onTabChange={setLearnTab}
        emptyMessage={issue ? 'Enter a valid input and press Generate to see the execution steps and the C++ and Python code.' : 'Generate a list to see the execution steps and the C++ and Python code.'}
      />
    </div>
  );
}
