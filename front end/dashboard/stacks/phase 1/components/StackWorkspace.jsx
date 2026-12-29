import { useMemo, useRef } from 'react';
import {
  ArrowDownToLine, ArrowRightLeft, ArrowUpFromLine, BookOpen, Boxes, Eye, ListPlus, Merge, MoveDown, PanelLeft, Plus, Search, Target, WandSparkles,
} from 'lucide-react';
// Shared building blocks (reused as is)
import ArrayInput from '../../../arrays/phase 1/components/ArrayInput.jsx';
import PlaybackControls from '../../../arrays/phase 1/components/PlaybackControls.jsx';
import LearningPanel from '../../../arrays/phase 1/components/LearningPanel.jsx';
import ComplexityPanel from '../../../arrays/phase 1/components/ComplexityPanel.jsx';
import { usePlayback } from '../../../arrays/phase 1/hooks/useTraversal.js';
import { useRememberedState, useWorkspaceMemory } from '../../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import { randomArray, splitDirectInput } from '../../../arrays/phase 1/utils/arrayValidation.js';
import { SortOrderToggle } from '../../../arrays/phase 3/components/SortingSelector.jsx';
import { randomBetween, randomValue } from '../../../linklist/shared/structures/validation.js';
// Stack
import StackVisualization, { ARRAY_VIEW } from '../visualization/StackVisualization.jsx';
import { OPERATIONS, notationsFor } from '../stackCatalog.js';
import { MAX_CAPACITY, validateStackInput } from '../operations/validation.js';

const ICONS = {
  topDown: MoveDown, linear: Search, bubble: ArrowRightLeft, selection: Target, insertion: ListPlus, merge: Merge, push: ArrowDownToLine, pop: ArrowUpFromLine,
};
const TERMS = { item: 'element', items: 'elements', position: 'index', structure: 'stack', Structure: 'Stack' };
const FIELD_UI = {
  target: { id: 'stk-target', label: 'Value to search for', Icon: Target, hint: 'An integer. With duplicates, the one closest to the top is found.' },
  value: { id: 'stk-value', label: 'Value to push', Icon: Plus, hint: 'An integer from -999 to 999.' },
  capacity: { id: 'stk-capacity', label: 'Capacity', Icon: Boxes, hint: `Number of slots in the array, 1 to ${MAX_CAPACITY}.` },
};

/*
 * Everything that is specific to one stack type. The linked-list-based stack (Phase 2)
 * passes its own object of this shape, so both types share this workspace. The queues use
 * it too: they also set icons, fieldUi, badges, orderDirection, valueVerb and randomParams,
 * which default to the stack's (see queues/shared/components/QueueWorkspace.jsx). The hash tables
 * also set head (extra content of the first card), maxItems, random(operation, params, variant, texts),
 * onApply(input, { active, texts, sample }), called before new input is shown, and scope,
 * and give their operations `samples` (see hashtable/components/HashModule.jsx). The binary search
 * tree sets inputFor(operation, variant, active, original), the input for a newly chosen variant or
 * null to keep it; its variants can have their own `fields`, `samples`, and a `choice` of two
 * options that takes the place of the order (see trees/BST/components/BstModule.jsx). The heap's
 * complexity also depends on that choice, so spec.complexity gets it as its second argument.
 */
const ARRAY_STACK = {
  key: 'stack',
  eyebrow: 'Stack Based on Array · Phase 1',
  name: 'array-based stack',
  operations: OPERATIONS,
  view: ARRAY_VIEW,
  terms: TERMS,
  validate: validateStackInput,
  randomHelp: 'Creates a stack of 5 to 10 random integers between 1 and 99 with a little free space, and loads it straight into the visualization.',
  inputNote: (operation) => `Values are pushed in the order shown: the first one is at the bottom (index 0), the last one on top. An empty stack is allowed.${
    operation === 'insertion' ? ' To see an overflow, make the capacity equal to the number of elements.' : operation === 'deletion' ? ' To see an underflow, press Clear.' : ''}`,
};

const inputOf = ({ values, ...params }) => ({ values, params });
const asText = (params) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]));

function VariantSelector({ spec, icons, valueVerb, value, onChange, onUseExample }) {
  const ids = Object.keys(spec.variants);
  const selected = spec.variants[value];
  const { values, target, value: pushed, priority, priorities } = selected.example;
  const samples = selected.samples ?? spec.samples;
  return (
    <>
      <div className={`trav-select stk-select--${ids.length}`} role="radiogroup" aria-label={spec.pick}>
        {ids.map((id) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={value === id}
              className={`trav-option ins-option${value === id ? ' is-selected' : ''}`}
              data-variant={id}
              onClick={() => onChange(id)}
            >
              <span className="trav-option__icon"><Icon aria-hidden="true" strokeWidth={2.1} /></span>
              <span className="trav-option__text">
                <span className="trav-option__label">{spec.variants[id].label}</span>
                <span className="ins-option__tagline">{spec.variants[id].tagline}</span>
              </span>
              <span className="trav-option__radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="ins-op-desc" aria-live="polite">
        <p><strong>{selected.label}:</strong> {selected.description}</p>
        {samples ? (
          <div className="stk-samples" role="group" aria-label="Examples">
            {samples.map(([label, sample]) => (
              <button key={label} type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => onUseExample(inputOf(sample))}>
                <WandSparkles aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        ) : (
        <button type="button" className="dash-btn dash-btn--ghost dash-btn--small" onClick={() => onUseExample(inputOf(selected.example))}>
          <WandSparkles aria-hidden="true" /> Try its example [{values.join(', ')}]{priorities ? `, priorities [${priorities.join(', ')}]` : ''}{target != null ? `, target ${target}` : ''}{pushed != null ? `, ${valueVerb} ${pushed}` : ''}{priority != null ? ` with priority ${priority}` : ''}
        </button>
        )}
      </div>
    </>
  );
}

function Fields({ fields, fieldUi, texts, invalid, onChange, onSubmit }) {
  return (
    <div className={`ins-fields${fields.length > 1 ? ' has-index' : ''}`}>
      {fields.map((field) => {
        const { id, label, Icon, hint, inputMode = 'numeric', placeholder = 'e.g. 8' } = fieldUi[field];
        return (
          <div key={field} className="ins-field">
            <label className="ins-field__label" htmlFor={id}><Icon aria-hidden="true" /> {label}</label>
            <input
              id={id}
              className={`dash-input dash-input--mono ins-field__input${invalid[field] ? ' is-invalid' : ''}`}
              value={texts[field]}
              inputMode={inputMode}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck="false"
              aria-invalid={invalid[field] || undefined}
              aria-describedby={`${id}-hint`}
              onChange={(e) => onChange(field, e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSubmit(); } }}
            />
            <p className="ins-field__hint" id={`${id}-hint`}>{hint}</p>
          </div>
        );
      })}
    </div>
  );
}

/*
 * One workspace for the five stack operations. The catalog supplies variants, inputs,
 * generators and complexity; layout, input, playback, Learning Panel and complexity panel
 * are the shared dashboard components. What the user sets up is remembered per operation.
 */
export default function StackWorkspace({ operation, onOpenSidebar, type = ARRAY_STACK }) {
  const spec = type.operations[operation];
  const { structure } = type.terms;
  const memory = useWorkspaceMemory(`${type.key}:${operation}`);
  const firstVariant = Object.keys(spec.variants)[0];
  const defaults = useMemo(() => inputOf(spec.variants[firstVariant].example), [spec, firstVariant]);

  const [variant, setVariant] = useRememberedState(memory, 'variant', firstVariant);
  const [order, setOrder] = useRememberedState(memory, 'order', spec.defaultChoice ?? 'asc');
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
  const { fields = spec.fields, choice } = spec.variants[variant];

  const states = useMemo(() => spec.states(variant, active.values, active.params, order), [spec, variant, active, order]);
  const playback = usePlayback(states, memory);
  const code = useMemo(() => ({
    cpp: spec.code('cpp', variant, active.values, active.params, order),
    python: spec.code('python', variant, active.values, active.params, order),
  }), [spec, variant, active, order]);

  const draftEntries = inputMode === 'direct' ? splitDirectInput(directText) : manualItems;
  const dirty = draftEntries.map((s) => String(s).trim()).join(',') !== active.values.join(',')
    || fields.some((f) => texts[f].trim() !== String(active.params[f]));

  const clearProblems = () => { setErrors([]); setInvalid({}); };
  const showInput = (input) => {
    setActive(input);
    setManualItems(input.values.map(String));
    setDirectText(input.values.join(', '));
    setTexts(asText(input.params));
    clearProblems();
    playback.reset();
  };
  const apply = (input, sample = false) => {
    type.onApply?.(input, { active, texts, sample });
    setOriginal(input);
    showInput(input);
    requestAnimationFrame(() => {
      const center = centerRef.current;
      if (center && vizRef.current) center.scrollTo({ top: Math.max(0, vizRef.current.offsetTop - 12), behavior: 'smooth' });
    });
  };
  const generate = () => {
    const checked = type.validate(draftEntries, texts, fields);
    if (checked.errors.length) {
      setErrors(checked.errors);
      setInvalid(checked.invalid);
      return;
    }
    apply({ values: checked.values, params: { ...active.params, ...checked.params } });
  };
  const chooseVariant = (id) => {
    const input = dirty ? null : type.inputFor?.(operation, id, active, original);
    setVariant(id);
    if (input) showInput(input); else clearProblems();
  };
  const clear = () => {
    setManualItems([]);
    setDirectText('');
    setActive({ ...active, values: [] });
    clearProblems();
  };
  const random = () => {
    if (type.random) {
      apply(type.random(operation, active.params, variant, texts));
      return;
    }
    const values = randomArray();
    let params = { ...active.params };
    if (spec.fields.includes('capacity')) params.capacity = Math.min(MAX_CAPACITY, values.length + randomBetween(1, 3));
    if (operation === 'searching') params.target = Math.random() < 0.8 ? values[randomBetween(0, values.length - 1)] : randomValue();
    if (operation === 'insertion') params.value = randomValue();
    if (type.randomParams) params = type.randomParams(params, values);
    apply({ values, params });
  };

  const meta = spec.variants[variant];
  const badge = {
    traversal: 'top → bottom',
    searching: `target ${active.params.target}`,
    sorting: order === 'asc' ? 'ascending' : 'descending',
    insertion: `push ${active.params.value}`,
    deletion: 'pop the top',
    ...type.badges?.(active.params, variant),
  }[operation];
  const complexity = spec.complexity(variant, order);
  // A new run gets its own animation scope, so elements never fly in from a previous run.
  const scope = `${type.scope ?? type.key}-${operation}-${variant}-${order}-${active.values.join('_')}-${Object.values(active.params).join('_')}`;

  return (
    <div className="dash-workspace stk-workspace" data-view={mobileView}>
      <div className="dash-mobilebar">
        <button type="button" className="dash-icon-btn" onClick={onOpenSidebar} aria-label={`Open ${structure} operations`}>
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

      <main className="dash-center" id={`${structure.replace(' ', '-')}-workspace`} ref={centerRef}>
        <section className="dash-card config" aria-labelledby="stk-title">
          <div className="config__head">
            <p className="dash-eyebrow">{type.eyebrow}</p>
            <h1 id="stk-title" className="config__title">{spec.title}</h1>
            <p className="config__desc">{spec.intro}</p>
          </div>
          {type.head}

          <div className="config__block">
            <h2 className="dash-label">1. {spec.pick}</h2>
            <VariantSelector spec={spec} icons={type.icons ?? ICONS} valueVerb={type.valueVerb ?? 'push'} value={variant} onChange={chooseVariant} onUseExample={(input) => apply(input, true)} />
          </div>

          {spec.hasOrder && (
            <div className="config__block">
              <h2 className="dash-label">2. Choose the order, {type.orderDirection ?? 'from the bottom to the top'}</h2>
              <SortOrderToggle value={order} onChange={setOrder} />
            </div>
          )}

          {choice && (
            <div className="config__block">
              <h2 className="dash-label">2. {choice.title}</h2>
              <SortOrderToggle value={order} onChange={setOrder} options={choice.options} label={choice.label} />
            </div>
          )}

          <div className="config__block">
            <h2 className="dash-label">{spec.hasOrder || choice ? 3 : 2}. Build the {structure}</h2>
            <ArrayInput
              terms={type.terms}
              maxItems={type.maxItems}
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
              randomHelp={type.randomHelp}
              errors={errors}
              dirty={dirty}
              dirtyText={<>You have changes that are not applied yet. Press <strong>Generate</strong> to build the {structure} and run the operation with them.</>}
              onGenerate={generate}
              onReset={() => showInput(original)}
              onClear={clear}
            >
              {fields.length > 0 && (
                <Fields
                  fields={fields}
                  fieldUi={type.fieldUi ?? FIELD_UI}
                  texts={texts}
                  invalid={invalid}
                  onChange={(field, text) => { setTexts((t) => ({ ...t, [field]: text })); clearProblems(); }}
                  onSubmit={generate}
                />
              )}
              <p className="ins-capacity">{type.inputNote(operation)}</p>
            </ArrayInput>
          </div>
        </section>

        <StackVisualization
          state={playback.state}
          title={meta.label}
          badge={badge}
          original={active.values}
          scope={scope}
          sectionRef={vizRef}
          onReplay={playback.play}
          view={type.view}
        />
        <PlaybackControls traversal={playback} emptyLabel={`No ${structure}`} />
        <ComplexityPanel label={meta.label} rows={complexity.rows} notations={notationsFor(complexity.rows, meta.label)}>
          <div className="complexity__why">
            <h3>Why these complexities for {/^[aeiou]/.test(type.name) ? 'an' : 'a'} {type.name}?</h3>
            {complexity.why.map((p) => <p key={p}>{p}</p>)}
          </div>
        </ComplexityPanel>
      </main>

      <LearningPanel traversal={playback} code={code} tab={learnTab} onTabChange={setLearnTab} />
    </div>
  );
}
