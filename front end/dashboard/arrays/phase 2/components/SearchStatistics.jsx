/* Live statistics for the current execution state. */
export default function SearchStatistics({ state }) {
  const { stats, n } = state;
  const dash = (v) => (v == null ? '—' : v);

  const tiles = state.algorithm === 'binary'
    ? [
      { label: 'Low', value: state.range.low, cls: 'is-low' },
      { label: 'Mid', value: dash(state.bounds.mid), cls: 'is-mid' },
      { label: 'High', value: state.range.high, cls: 'is-high' },
      { label: 'Middle value', value: dash(state.bounds.mid != null ? state.array[state.bounds.mid] : null) },
      { label: 'Comparisons', value: stats.comparisons },
      { label: 'Range left', value: stats.remaining, small: `of ${n}` },
      { label: 'Eliminated', value: stats.eliminated },
    ]
    : [
      { label: 'Current index', value: dash(state.currentIndex ?? (state.phase === 'complete' ? `i = ${state.pointers[0]?.index}` : null)) },
      { label: 'Current value', value: dash(state.currentValue) },
      { label: 'Target', value: state.target },
      { label: 'Comparisons', value: stats.comparisons },
      { label: 'Examined', value: stats.examined, small: `of ${n}` },
      { label: 'Remaining', value: stats.remaining },
    ];

  return (
    <dl className={`viz-stats srch-stats srch-stats--${state.algorithm}`} aria-label="Execution statistics">
      {tiles.map((t) => (
        <div key={t.label} className={`viz-stat${t.cls ? ` ${t.cls}` : ''}`}>
          <dt>{t.label}</dt>
          <dd>{t.value}{t.small && <small> {t.small}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}
