import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { SPEEDS } from '../hooks/useTraversal.js';

export default function PlaybackControls({ traversal, emptyLabel = 'No array' }) {
  const { state, stepIndex, lastStep, isPlaying, speed, setSpeed, play, pause, next, prev, reset, seek } = traversal;
  const disabled = !state;
  const atEnd = !disabled && stepIndex >= lastStep;
  const progress = lastStep ? (stepIndex / lastStep) * 100 : 0;

  return (
    <section className="dash-card playback" aria-label="Playback controls">
      <div className="playback__row">
        <div className="playback__buttons">
          <button type="button" className="pb-btn" onClick={reset} disabled={disabled || stepIndex === 0} aria-label="Reset execution" title="Reset execution">
            <RotateCcw aria-hidden="true" />
          </button>
          <button type="button" className="pb-btn" onClick={prev} disabled={disabled || stepIndex === 0} aria-label="Previous step" title="Previous step">
            <StepBack aria-hidden="true" />
          </button>
          {isPlaying ? (
            <button type="button" className="pb-btn pb-btn--main" onClick={pause} aria-label="Pause" title="Pause">
              <Pause aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="pb-btn pb-btn--main" onClick={play} disabled={disabled} aria-label={atEnd ? 'Replay' : 'Play'} title={atEnd ? 'Replay from the start' : 'Play'}>
              <Play aria-hidden="true" />
            </button>
          )}
          <button type="button" className="pb-btn" onClick={next} disabled={disabled || atEnd} aria-label="Next step" title="Next step">
            <StepForward aria-hidden="true" />
          </button>
        </div>

        <div className="playback__speed" role="radiogroup" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={speed === s}
              className={speed === s ? 'is-active' : ''}
              onClick={() => setSpeed(s)}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      <div className="playback__timeline">
        {/*
          Keyed on whether there is a timeline. When it empties (Clear, an input with
          nothing to run), max drops to 0 and the browser itself moves the thumb to 0.
          React's value tracker never sees that move and keeps the old step, so a later
          drag straight back to that step would look unchanged to React and be ignored.
          A fresh input per timeline starts with a tracker that matches the thumb.
        */}
        <input
          key={disabled ? 'empty' : 'timeline'}
          type="range"
          className="pb-slider"
          min={0}
          max={lastStep}
          step={1}
          value={stepIndex}
          disabled={disabled}
          style={{ '--p': `${progress}%` }}
          aria-label="Execution timeline"
          aria-valuetext={state ? `${state.title}, step ${state.step} of ${state.stats.totalSteps}` : 'No steps'}
          onChange={(e) => seek(Number(e.target.value))}
        />
        <span className="playback__label">
          {state ? (state.phase === 'ready' ? `Ready · ${state.stats.totalSteps} steps` : `Step ${state.step} of ${state.stats.totalSteps}`) : emptyLabel}
        </span>
      </div>
    </section>
  );
}
