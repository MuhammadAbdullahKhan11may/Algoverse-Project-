import { useCallback, useEffect, useMemo, useState } from 'react';
import { generateTraversalStates } from '../algorithms/traversal.js';
import { useRememberedState } from './useWorkspaceMemory.js';

export const SPEEDS = [1, 1.5, 2];
const BASE_DELAY = 1200; // ms per step at 1x

/*
 * Shared execution state + controlled playback for any list of execution states
 * (traversal here, searching in Phase 2). Everything on screen reads `state`
 * from here; nothing animates on its own.
 *
 * `memory` (optional, see useWorkspaceMemory) keeps the current step and the
 * speed while the user visits another operation. Playback always comes back
 * paused, at the step where it was left.
 */
export function usePlayback(states, memory = null) {
  const [cursor, setCursor] = useState(() => ({ states, step: memory?.step ?? 0 }));
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useRememberedState(memory, 'speed', 1);

  // New execution (array, direction, algorithm, ...): start again from the first state.
  if (cursor.states !== states) {
    setCursor({ states, step: 0 });
    if (isPlaying) setIsPlaying(false);
  }

  const lastStep = Math.max(states.length - 1, 0);
  const stepIndex = cursor.states === states ? Math.min(cursor.step, lastStep) : 0;
  const state = states[stepIndex] ?? null;

  useEffect(() => {
    if (memory) memory.step = stepIndex;
  }, [memory, stepIndex]);

  const seek = useCallback(
    (step) => setCursor({ states, step: Math.max(0, Math.min(step, states.length - 1)) }),
    [states],
  );

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (stepIndex >= lastStep) {
      setIsPlaying(false);
      return undefined;
    }
    // Speed changes only reschedule the next tick; the current step is kept.
    const timer = setTimeout(() => seek(stepIndex + 1), BASE_DELAY / speed);
    return () => clearTimeout(timer);
  }, [isPlaying, stepIndex, lastStep, speed, seek]);

  const play = useCallback(() => {
    if (!states.length) return;
    if (stepIndex >= lastStep) seek(0);
    setIsPlaying(true);
  }, [states.length, stepIndex, lastStep, seek]);

  const pause = useCallback(() => setIsPlaying(false), []);
  const next = useCallback(() => { setIsPlaying(false); seek(stepIndex + 1); }, [seek, stepIndex]);
  const prev = useCallback(() => { setIsPlaying(false); seek(stepIndex - 1); }, [seek, stepIndex]);
  const reset = useCallback(() => { setIsPlaying(false); seek(0); }, [seek]);
  const scrub = useCallback((step) => { setIsPlaying(false); seek(step); }, [seek]);

  return {
    states,
    state,
    stepIndex,
    lastStep,
    isPlaying,
    speed,
    setSpeed,
    play,
    pause,
    next,
    prev,
    reset,
    seek: scrub,
  };
}

export default function useTraversal(values, direction, memory = null) {
  const states = useMemo(() => generateTraversalStates(values, direction), [values, direction]);
  return usePlayback(states, memory);
}
