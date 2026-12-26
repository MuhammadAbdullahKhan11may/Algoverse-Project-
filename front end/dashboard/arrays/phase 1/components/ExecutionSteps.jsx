import { useEffect, useRef } from 'react';

function StepCard({ state }) {
  const label = state.phase === 'ready' ? 'Before execution' : `Step ${state.step} – ${state.title}`;
  return (
    <article className={`step-card is-${state.phase}${state.outcome ? ` is-${state.outcome}` : ''}`} aria-live="polite">
      <p className="step-card__kicker">{label}</p>
      {state.phase === 'ready' && <h3 className="step-card__title">{state.title}</h3>}
      <p className="step-card__label">Explanation</p>
      <p className="step-card__text">{state.explanation}</p>
      {state.facts ? (
        <dl className="step-card__facts">
          {state.facts.map((f) => (
            <div key={f.label}><dt>{f.label}</dt><dd className={f.tone || undefined}>{f.value}</dd></div>
          ))}
        </dl>
      ) : (
      <dl className="step-card__facts">
        <div><dt>Current index</dt><dd>{state.currentIndex ?? (state.phase === 'complete' ? `i = ${state.pointer} (out of range)` : '—')}</dd></div>
        <div><dt>Current value</dt><dd>{state.currentValue ?? '—'}</dd></div>
        {state.condition && (
          <div><dt>Loop condition</dt><dd className={state.condition.result ? 'is-true' : 'is-false'}>{state.condition.text} is {String(state.condition.result)}</dd></div>
        )}
      </dl>
      )}
    </article>
  );
}

const shortLabel = (s) => {
  if (s.summary) return s.summary;
  if (s.phase === 'ready') return 'Ready';
  if (s.phase === 'complete') return `Loop ends (i = ${s.pointer})`;
  return `Visit index ${s.currentIndex} → ${s.currentValue}`;
};

export default function ExecutionSteps({ state, states, onSeek }) {
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector('[aria-current="step"]');
    if (!list || !item) return;
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: top - list.clientHeight / 2, behavior: 'smooth' });
    }
  }, [state.step]);

  return (
    <div className="steps">
      <StepCard state={state} />
      <p className="steps__heading">All steps <span>(click a step to jump to it)</span></p>
      <ol className="steps__list" ref={listRef}>
        {states.map((s) => (
          <li key={s.step}>
            <button
              type="button"
              className={`steps__item is-${s.phase}${s.step === state.step ? ' is-current' : s.step < state.step ? ' is-done' : ''}`}
              aria-current={s.step === state.step ? 'step' : undefined}
              onClick={() => onSeek(s.step)}
            >
              <span className="steps__num">{s.phase === 'ready' ? '0' : s.step}</span>
              <span className="steps__text">
                <span className="steps__title">{s.phase === 'ready' ? 'Before execution' : s.title}</span>
                <span className="steps__sub">{shortLabel(s)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
