import { legendFor, bandsFor } from '../utils/sortingComplexity.js';

/* The current operation in symbols: a comparison, a swap, a shift or a short note. */
export function OperationBanner({ state }) {
  const b = state.banner;
  if (!b || state.phase === 'ready') {
    return (
      <div className="sort-banner">
        <span className="sort-banner__text">Press <strong>Play</strong> or <strong>Next Step</strong> to start sorting.</span>
      </div>
    );
  }
  if (b.kind === 'text') {
    return (
      <div className={`sort-banner is-${b.tone ?? 'info'}`} aria-live="polite">
        <span className="sort-banner__text">{b.text}</span>
      </div>
    );
  }
  const sym = b.kind === 'compare' ? b.op : b.kind === 'swap' ? '⇄' : '→';
  return (
    <div className={`sort-banner is-${b.kind} is-${b.tone ?? 'info'}`} aria-live="polite">
      <span className="sort-banner__kind">{b.kind === 'compare' ? 'Compare' : b.kind === 'swap' ? 'Swap' : 'Shift'}</span>
      <span className="sort-banner__operand"><small>{b.left.label}</small>{b.left.value}</span>
      <span className="sort-banner__op" aria-hidden="true">{sym}</span>
      <span className="sort-banner__operand"><small>{b.right.label}</small>{b.right.value}</span>
      <span className="sort-banner__verdict">{b.verdict}</span>
    </div>
  );
}

/* Why this step happens: the generated explanation of the current state. */
export function StepExplanation({ state }) {
  return (
    <div className={`sort-explain is-${state.phase}`} aria-live="polite">
      <p className="sort-explain__title">
        {state.phase === 'ready' ? 'Before execution' : `Step ${state.step} of ${state.stats.totalSteps} · ${state.title}`}
      </p>
      <p className="sort-explain__text">{state.explanation}</p>
    </div>
  );
}

/* Algorithm variables of the current state (pass, i, j, key, pivot, heap size, ...). */
export function SortVariables({ vars }) {
  if (!vars?.length) return null;
  return (
    <dl className="sort-vars" aria-label="Algorithm variables">
      {vars.map((v) => (
        <div key={v.label}>
          <dt>{v.label}</dt>
          <dd>{v.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SortLegend({ algorithm, order }) {
  const cells = legendFor(algorithm, order);
  const bands = bandsFor(algorithm, order);
  return (
    <div className="sort-legend">
      <ul className="viz-legend sort-legend__cells" aria-label="Legend">
        {cells.map((item) => (
          <li key={item.id}>
            <span className={`viz-swatch sort-swatch is-${item.id}`} aria-hidden="true" />
            <strong>{item.label}</strong> {item.text}
          </li>
        ))}
      </ul>
      {bands.length > 0 && (
        <ul className="sort-legend__bands" aria-label="Regions under the array">
          {bands.map((b) => (
            <li key={b.id}>
              <span className={`sort-band-swatch is-${b.id}`} aria-hidden="true" /> {b.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
