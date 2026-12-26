import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

/*
 * Layout moves are eased tweens, not springs. In framer-motion 15.0.3 an
 * interrupted spring layout animation (several cells moving while the timeline is
 * dragged or stepped quickly) can throw "this.edgeVelocity is not a function"
 * during React's commit and unmount the page. Tweens never take that code path.
 */
const ease = [0.22, 1, 0.36, 1];
export const pointerMove = { type: 'tween', duration: 0.28, ease };
export const cellMove = { type: 'tween', duration: 0.38, ease };

const STATUS_WORDS = {
  default: 'not processed yet', comparing: 'being compared', selected: 'selected', swapping: 'being swapped',
  sorted: 'in its final position', active: 'in the current range', inactive: 'outside the current range',
  partial: 'in the sorted portion', shifting: 'just shifted right', gap: 'empty gap', written: 'already merged', writing: 'being written',
};

// Cell states that mark the element(s) being worked on, used when a step shows no pointer.
const BUSY = ['comparing', 'swapping', 'selected', 'writing', 'shifting', 'checking', 'deleting', 'inserted', 'target'];

/*
 * When a long array scrolls sideways inside its track (phones, or 20 elements on
 * desktop), keep the columns being worked on in view: the pointer columns, or else
 * the highlighted cells. Same follow-scroll as Phase 1's traversal track. Only the
 * track scrolls, and only when its focus is outside the visible part.
 * When the pointers are too far apart to show together (insertion's fixed target at
 * index 0 while i walks in from the end), follow the pointer that just moved; if
 * none moved and one is already in view, leave the view where it is.
 */
function useFollowFocus(trackRef, state) {
  const lastPointers = useRef(new Map());
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const cols = [...track.children];
    const pointers = new Map();
    cols.forEach((c, k) => c.querySelectorAll('.sort-ptr').forEach((p) => {
      pointers.set([...p.classList].find((n) => n.startsWith('sort-ptr--')), k);
    }));
    const before = lastPointers.current;
    lastPointers.current = pointers;
    if (track.scrollWidth <= track.clientWidth + 1) return;
    let focus = cols.filter((c) => c.querySelector('.sort-ptr'));
    if (!focus.length) focus = cols.filter((c) => BUSY.some((s) => c.classList.contains(`is-${s}`)));
    if (!focus.length) return;
    const origin = track.getBoundingClientRect().left - track.scrollLeft;
    const edges = (list) => [
      Math.min(...list.map((c) => c.getBoundingClientRect().left - origin)),
      Math.max(...list.map((c) => c.getBoundingClientRect().right - origin)),
    ];
    const inView = ([l, r]) => l >= track.scrollLeft && r <= track.scrollLeft + track.clientWidth;
    let [left, right] = edges(focus);
    if (right - left > track.clientWidth) {
      const moved = [...pointers].filter(([id, k]) => before.get(id) !== k).map(([, k]) => cols[k]);
      if (moved.length) [left, right] = edges(moved);
      else if (focus.some((c) => inView(edges([c])))) return;
    }
    if (inView([left, right])) return;
    const span = right - left;
    const target = span >= track.clientWidth ? left - 8 : left - (track.clientWidth - span) / 2;
    track.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [trackRef, state]);
}

function Pointers({ list, scope }) {
  if (!list.length) return null;
  return (
    <div className="sort-ptrs">
      {list.map((p) => (
        <motion.span
          key={p.id}
          layoutId={`${scope}-ptr-${p.id}`}
          transition={pointerMove}
          className={`sort-ptr sort-ptr--${p.id}${p.tone ? ` is-${p.tone}` : ''}`}
        >
          {p.label}
        </motion.span>
      ))}
      <ArrowDown aria-hidden="true" className="sort-ptrs__arrow" />
    </div>
  );
}

/*
 * One array row: pointer labels, value cells, indexes and an optional region band.
 * Columns are positional (index k). With `track`, every value cell carries its
 * element's id as a layoutId, so a swap or shift visibly moves the element to its
 * new column whenever the execution state changes, forward or backward.
 */
export default function SortArray({
  state, scope, values = state.array, cells = state.cells, pointers = state.pointers, bands = state.bands,
  track = true, gapLabel = 'gap', label = 'Array',
  statusWords = STATUS_WORDS, // optional: other operations (Phase 4 insertion) describe their own cell states
}) {
  const ids = state.ids;
  const at = (k) => pointers.filter((p) => p.index === k);
  const trackRef = useRef(null);
  useFollowFocus(trackRef, state);

  return (
    <div className={`viz-stage sort-stage${bands ? ' has-bands' : ''}`}>
      <div ref={trackRef} className="viz-track sort-track" role="list" aria-label={`${label} of ${values.length} elements`}>
        {values.map((value, k) => {
          const status = cells[k];
          const id = ids?.[k];
          let cell;
          if (value == null) {
            cell = <div className="viz-cell sort-cell--gap"><span>{gapLabel}</span></div>;
          } else if (track && id != null) {
            cell = (
              <motion.div layoutId={`${scope}-cell-${id}`} transition={cellMove} className="viz-cell">
                <span className="viz-cell__value">{value}</span>
              </motion.div>
            );
          } else {
            cell = <div className="viz-cell"><span className="viz-cell__value">{value}</span></div>;
          }
          return (
            <div
              key={k}
              className={`viz-col sort-col is-${status}`}
              data-index={k}
              role="listitem"
              aria-label={`Index ${k}, ${value == null ? 'empty' : `value ${value}`}, ${statusWords[status] ?? status}`}
            >
              <div className="viz-pointer-slot sort-pointer-slot"><Pointers list={at(k)} scope={scope} /></div>
              {cell}
              <div className="viz-index">{k}</div>
              {bands && <div className={`sort-band is-${bands[k] || 'none'}`} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
