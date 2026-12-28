import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check, Crosshair, X } from 'lucide-react';
import SearchPointers from './SearchPointers.jsx';
import VizMore from '../../phase 1/components/VizMore.jsx';
import SearchStatistics from './SearchStatistics.jsx';
import SearchResult from './SearchResult.jsx';
import { SEARCH_ALGORITHMS } from '../algorithms/searchInfo.js';

const LEGENDS = {
  linear: [
    { id: 'default', label: 'Default', text: 'Not examined yet (before the search starts)' },
    { id: 'current', label: 'Current', text: 'Being compared now' },
    { id: 'compared', label: 'Compared', text: 'Examined, not equal to the target' },
    { id: 'found', label: 'Found', text: 'Equal to the target' },
    { id: 'unchecked', label: 'Unchecked', text: 'Still waiting to be examined' },
  ],
  binary: [
    { id: 'range', label: 'In range', text: 'Still inside low … high' },
    { id: 'mid', label: 'Mid', text: 'Middle element being compared' },
    { id: 'discard', label: 'Discarding', text: 'Half about to be eliminated' },
    { id: 'eliminated', label: 'Eliminated', text: 'Ruled out, outside the range' },
    { id: 'found', label: 'Found', text: 'Equal to the target' },
  ],
};

const STATUS_WORDS = {
  default: 'not examined', current: 'being compared', compared: 'compared, not equal', found: 'found',
  unchecked: 'unchecked', range: 'in search range', mid: 'middle element', discard: 'about to be eliminated',
  eliminated: 'eliminated',
};

/* The comparison happening at this step, in words and symbols. */
function ComparisonBanner({ state }) {
  const binary = state.algorithm === 'binary';
  const idx = binary ? 'mid' : 'i';
  const c = state.comparison;

  if (state.phase === 'ready') {
    return <div className="srch-compare"><span className="srch-compare__text">Press <strong>Play</strong> or <strong>Next Step</strong> to start searching for <strong>{state.target}</strong>.</span></div>;
  }
  if (state.phase === 'init') {
    return (
      <div className="srch-compare">
        <span className="srch-compare__text">
          {binary
            ? <>Search range is the whole array: low = {state.range.low}, high = {state.range.high}. The middle element arr[{state.bounds.mid}] = <strong>{state.currentValue}</strong> will be compared with the target <strong>{state.target}</strong>.</>
            : <>Starting at index 0: arr[0] = <strong>{state.currentValue}</strong> will be compared with the target <strong>{state.target}</strong>.</>}
        </span>
      </div>
    );
  }
  if (state.phase === 'update') {
    const { low, high } = state.range;
    return (
      <div className="srch-compare is-update">
        <span className="srch-compare__text">
          {low <= high
            ? <>New search range: low = <strong>{low}</strong>, high = <strong>{high}</strong> → [{state.array.slice(low, high + 1).join(', ')}]</>
            : <>low = <strong>{low}</strong> is now greater than high = <strong>{high}</strong>: the search range is empty.</>}
        </span>
      </div>
    );
  }
  if (state.phase === 'complete') {
    return (
      <div className={`srch-compare ${state.result.found ? 'is-equal' : 'is-miss'}`}>
        <span className="srch-compare__text">
          {state.result.found
            ? <>Returned index <strong>{state.result.index}</strong>: arr[{state.result.index}] = {state.target}.</>
            : <>Returned <strong>-1</strong>: {state.result.reason}</>}
        </span>
      </div>
    );
  }

  // compare
  const rel = c.relation;
  const symbol = rel === 'equal' ? '=' : binary ? (rel === 'less' ? '<' : '>') : '≠';
  let verdict;
  if (rel === 'equal') verdict = 'Equal → target found';
  else if (!binary) verdict = 'Not equal → move to the next index';
  else verdict = rel === 'less' ? 'Smaller → discard the left half' : 'Greater → discard the right half';

  return (
    <div className={`srch-compare ${rel === 'equal' ? 'is-equal' : 'is-miss'}`} aria-live="polite">
      <span className="srch-compare__operand"><small>arr[{idx}]</small>{state.currentValue}</span>
      <span className="srch-compare__op" aria-label={rel}>{symbol}</span>
      <span className="srch-compare__operand is-target"><small>target</small>{state.target}</span>
      <span className="srch-compare__verdict">{verdict}</span>
    </div>
  );
}

function GhostCol({ index, pointers, binary }) {
  return (
    <div className="viz-col srch-col srch-col--ghost" aria-hidden="true">
      <div className="viz-pointer-slot srch-pointer-slot"><SearchPointers pointers={pointers} /></div>
      <div className="viz-cell viz-cell--end">{index < 0 ? <>before<br />start</> : <>past<br />end</>}</div>
      <div className="viz-index">{index}</div>
      {binary && <div className="srch-rangebar" />}
    </div>
  );
}

function Progress({ state }) {
  const { array, cells } = state;
  const pick = (...kinds) => array.filter((_, k) => kinds.includes(cells[k]));
  const fmt = (vals) => (vals.length ? vals.join(', ') : 'none');
  if (state.algorithm === 'binary') {
    const { low, high } = state.range;
    return (
      <div className="viz-progress srch-progress">
        <p><span className="viz-progress__label is-active">Search range</span>{low <= high ? `[${array.slice(low, high + 1).join(', ')}] · indexes ${low}–${high}` : 'empty'}</p>
        <p><span className="viz-progress__label is-pending">Eliminated</span>{fmt(pick('eliminated'))}</p>
        <p><span className="viz-progress__label is-discard">Discarding next</span>{fmt(pick('discard'))}</p>
      </div>
    );
  }
  return (
    <div className="viz-progress srch-progress">
      <p><span className="viz-progress__label is-compared">Compared</span>{fmt(pick('compared'))}</p>
      <p><span className="viz-progress__label is-active">Current</span>{state.currentValue ?? 'not started'}</p>
      <p><span className="viz-progress__label is-pending">Unchecked</span>{fmt(pick('unchecked', 'default'))}</p>
    </div>
  );
}

export default function SearchVisualization({ state, algorithm, sortedCopy, sectionRef, emptyMessage }) {
  const trackRef = useRef(null);
  const meta = SEARCH_ALGORITHMS[algorithm];

  // Keep the compared cell visible when a long array overflows horizontally.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || state?.currentIndex == null) return;
    const cell = track.querySelector(`[data-index="${state.currentIndex}"]`);
    if (!cell) return;
    const left = cell.offsetLeft;
    const right = left + cell.offsetWidth;
    if (left < track.scrollLeft || right > track.scrollLeft + track.clientWidth) {
      track.scrollTo({ left: left - track.clientWidth / 2 + cell.offsetWidth / 2, behavior: 'smooth' });
    }
  }, [state?.currentIndex, state?.step]);

  if (!state) {
    return (
      <section className="dash-card viz viz--empty" aria-label="Visualization" ref={sectionRef}>
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p>{emptyMessage}</p>
        <VizMore />
      </section>
    );
  }

  const { array, n, cells, pointers } = state;
  const binary = state.algorithm === 'binary';
  const at = (k) => pointers.filter((p) => p.index === k);
  const before = at(-1);
  const after = at(n);
  const inRange = (k) => binary && state.phase !== 'ready' && k >= state.range.low && k <= state.range.high;

  return (
    <section className={`dash-card viz srch-viz srch-viz--${state.algorithm}`} aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization · {meta.label}</h2>
        <p className="srch-target-badge" aria-label={`Target value ${state.target}`}>
          <Crosshair aria-hidden="true" /> Target <strong>{state.target}</strong>
        </p>
      </div>

      {sortedCopy && (
        <p className="srch-working-note">Showing the <strong>sorted working copy</strong>. Indexes refer to this sorted array, not to your original input.</p>
      )}

      <ComparisonBanner state={state} />

      <div className={`viz-stage srch-stage${binary ? ' srch-stage--binary' : ''}`}>
        <div className="viz-rowlabels srch-rowlabels" aria-hidden="true">
          <span>{binary ? 'pointers' : 'pointer'}</span>
          <span>arr</span>
          <span>index</span>
          {binary && <span>range</span>}
        </div>

        <div className="viz-track" ref={trackRef} role="list" aria-label={`Array of ${n} elements`}>
          {before.length > 0 && <GhostCol index={-1} pointers={before} binary={binary} />}
          {array.map((value, i) => {
            const status = cells[i];
            const emphasised = status === 'current' || status === 'mid' || status === 'found';
            return (
              <div
                key={i}
                className={`viz-col srch-col is-${status}${inRange(i) ? ' in-range' : ''}`}
                data-index={i}
                role="listitem"
                aria-label={`Index ${i}, value ${value}, ${STATUS_WORDS[status]}`}
              >
                <div className="viz-pointer-slot srch-pointer-slot"><SearchPointers pointers={at(i)} /></div>
                <motion.div
                  className="viz-cell"
                  animate={{ scale: emphasised ? 1.08 : 1, y: emphasised ? -3 : 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="viz-cell__value">{value}</span>
                  {status === 'found' && <span className="srch-mark is-found" aria-hidden="true"><Check /></span>}
                  {status === 'compared' && <span className="srch-mark is-miss" aria-hidden="true"><X /></span>}
                </motion.div>
                <div className="viz-index">{i}</div>
                {binary && <div className="srch-rangebar" />}
              </div>
            );
          })}
          {after.length > 0 && <GhostCol index={n} pointers={after} binary={binary} />}
        </div>
      </div>

      <VizMore>
        <SearchStatistics state={state} />

        {state.phase === 'complete' ? <SearchResult state={state} sortedCopy={sortedCopy} /> : <Progress state={state} />}

        <ul className="viz-legend srch-legend" aria-label="Legend">
          {LEGENDS[state.algorithm].map((item) => (
            <li key={item.id}>
              <span className={`viz-swatch srch-swatch is-${item.id}`} aria-hidden="true" />
              <strong>{item.label}</strong> {item.text}
            </li>
          ))}
          {binary && (
            <li className="srch-legend__ptrs">
              <span className="srch-ptr srch-ptr--low">low</span>
              <span className="srch-ptr srch-ptr--mid">mid</span>
              <span className="srch-ptr srch-ptr--high">high</span>
              pointers
            </li>
          )}
        </ul>
      </VizMore>
    </section>
  );
}
