import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, CircleCheck, Database, Hash, Hourglass, Zap } from 'lucide-react';
import VizMore from './VizMore.jsx';
import { cellStatus } from '../algorithms/traversal.js';

const LEGEND = [
  { id: 'default', label: 'Default', text: 'Not started yet' },
  { id: 'pending', label: 'Pending', text: 'Waiting to be visited' },
  { id: 'active', label: 'Active', text: 'Being visited now' },
  { id: 'visited', label: 'Visited', text: 'Already processed' },
];

const pointerSpring = { type: 'spring', stiffness: 420, damping: 34 };

function Pointer({ value }) {
  return (
    <motion.div layoutId="trav-pointer" className="viz-pointer" transition={pointerSpring}>
      <span className="viz-pointer__label">i = {value}</span>
      <ArrowDown aria-hidden="true" className="viz-pointer__arrow" />
    </motion.div>
  );
}

/* Position just outside the array where i ends up when the loop stops. */
function EndSlot({ state, side }) {
  const shown = state.phase === 'complete';
  return (
    <div className={`viz-col viz-col--end${shown ? ' is-shown' : ''}`} aria-hidden={!shown}>
      <div className="viz-pointer-slot">{shown && <Pointer value={state.pointer} />}</div>
      <div className="viz-cell viz-cell--end">{side === 'start' ? 'before' : 'past'}<br />end</div>
      <div className="viz-index">{state.pointer ?? (side === 'start' ? -1 : state.n)}</div>
    </div>
  );
}

export default function ArrayVisualization({ state, direction, onDirectionChange, sectionRef }) {
  const trackRef = useRef(null);
  const forward = direction === 'forward';

  // Keep the active cell visible when a long array overflows horizontally.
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
  }, [state?.currentIndex]);

  if (!state) {
    return (
      <section className="dash-card viz viz--empty" aria-label="Visualization" ref={sectionRef}>
        <h2 className="dash-card__title">Visualization</h2>
        <p>The array is empty. Add elements above and press <strong>Generate</strong> to build the visualization.</p>
        <VizMore />
      </section>
    );
  }

  const { array, n, phase } = state;
  const complete = phase === 'complete';
  const visitNumber = (i) => {
    const order = [...state.visited, ...(state.currentIndex != null ? [state.currentIndex] : [])];
    const k = order.indexOf(i);
    return k === -1 ? null : k + 1;
  };
  const values = (indexes) => indexes.map((i) => array[i]);
  const DirIcon = forward ? ArrowRight : ArrowLeft;

  return (
    <section className="dash-card viz" aria-label="Visualization" ref={sectionRef}>
      <div className="viz__head">
        <h2 className="dash-card__title">Visualization</h2>
        <div className="viz__dir-toggle" role="radiogroup" aria-label="Traversal direction">
          <button type="button" role="radio" aria-checked={forward} className={forward ? 'is-active' : ''} onClick={() => onDirectionChange('forward')}>
            <ArrowRight aria-hidden="true" /> Forward <code>i++</code>
          </button>
          <button type="button" role="radio" aria-checked={!forward} className={forward ? '' : 'is-active'} onClick={() => onDirectionChange('backward')}>
            <ArrowLeft aria-hidden="true" /> Backward <code>i--</code>
          </button>
        </div>
      </div>

      <div className="viz-stage">
        <div className="viz-rowlabels" aria-hidden="true">
          <span className="viz-rowlabels__pointer">pointer</span>
          <span className="viz-rowlabels__value">arr</span>
          <span className="viz-rowlabels__index">index</span>
        </div>

        <div className="viz-track" ref={trackRef} role="list" aria-label={`Array of ${n} elements`}>
          {!forward && <EndSlot state={state} side="start" />}
          {array.map((value, i) => {
            const status = cellStatus(state, i);
            const num = visitNumber(i);
            return (
              <div
                key={i}
                className={`viz-col is-${status}`}
                data-index={i}
                role="listitem"
                aria-label={`Index ${i}, value ${value}, ${status}`}
              >
                <div className="viz-pointer-slot">{status === 'active' && <Pointer value={i} />}</div>
                <motion.div
                  className="viz-cell"
                  animate={{ scale: status === 'active' ? 1.08 : 1, y: status === 'active' ? -3 : 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <span className="viz-cell__value">{value}</span>
                  {num && <span className="viz-cell__order" title={`Visited #${num}`}>{num}</span>}
                </motion.div>
                <div className="viz-index">{i}</div>
              </div>
            );
          })}
          {forward && <EndSlot state={state} side="end" />}
        </div>
      </div>

      <VizMore>
        <div className={`viz-direction${forward ? '' : ' is-backward'}`}>
          <DirIcon aria-hidden="true" />
          <span>
            {forward
              ? `Direction: left to right. The index increases by 1 each step (0 → ${n - 1}).`
              : `Direction: right to left. The index decreases by 1 each step (${n - 1} → 0).`}
          </span>
        </div>

        <dl className="viz-stats viz-stats--icons">
          <div className="viz-stat">
            <dt><Hash aria-hidden="true" />Current index</dt>
            <dd>{state.currentIndex ?? (complete ? `i = ${state.pointer}` : '—')}</dd>
          </div>
          <div className="viz-stat">
            <dt><Database aria-hidden="true" />Current value</dt>
            <dd>{state.currentValue ?? '—'}</dd>
          </div>
          <div className="viz-stat">
            <dt><CircleCheck aria-hidden="true" />Elements visited</dt>
            <dd>{state.stats.visitedCount} <small>of {n}</small></dd>
          </div>
          <div className="viz-stat">
            <dt><Hourglass aria-hidden="true" />Elements remaining</dt>
            <dd>{state.stats.remainingCount}</dd>
          </div>
          <div className="viz-stat">
            <dt><Zap aria-hidden="true" />Execution step</dt>
            <dd>{state.step} <small>of {state.stats.totalSteps}</small></dd>
          </div>
        </dl>

        {complete ? (
          <div className="viz-complete" role="status">
            <CircleCheck aria-hidden="true" />
            <div>
              <p className="viz-complete__title">Traversal Completed Successfully</p>
              <p className="viz-complete__order" aria-label="Traversal order">
                {state.order.map((v, k) => (
                  <span key={k}>{k > 0 && <span className="viz-arrow">→</span>}<span className="viz-chip">{v}</span></span>
                ))}
              </p>
            </div>
          </div>
        ) : (
          <div className="viz-progress">
            <p><span className="viz-progress__label is-visited">Visited</span>{state.visited.length ? values(state.visited).join(', ') : 'none yet'}</p>
            <p><span className="viz-progress__label is-active">Current</span>{state.currentValue ?? 'not started'}</p>
            <p><span className="viz-progress__label is-pending">Remaining</span>{state.pending.length ? values(state.pending).join(', ') : 'none'}</p>
          </div>
        )}

        <ul className="viz-legend" aria-label="Legend">
          {LEGEND.map((item) => (
            <li key={item.id}>
              <span className={`viz-swatch is-${item.id}`} aria-hidden="true" />
              <strong>{item.label}</strong> {item.text}
            </li>
          ))}
        </ul>
      </VizMore>
    </section>
  );
}
