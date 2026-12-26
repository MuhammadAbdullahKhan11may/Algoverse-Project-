import { motion } from 'framer-motion';
import SortArray, { cellMove } from './SortArray.jsx';

/*
 * Insertion Sort: the key is lifted out of the array into its own slot (it shares
 * its layoutId with the array cell, so it visibly rises out of the array and drops
 * back into the gap); larger values shift right one at a time.
 */
export default function InsertionSortVisualization({ state, scope }) {
  const { key, keyFrom, gap } = state.view ?? {};
  return (
    <div className="sort-view">
      <div className="sort-key" aria-live="polite">
        <span className="sort-key__label">key</span>
        <div className="sort-key__slot">
          {key ? (
            <motion.div layoutId={`${scope}-cell-${key.id}`} transition={cellMove} className="viz-cell sort-key__cell">
              <span className="viz-cell__value">{key.value}</span>
            </motion.div>
          ) : (
            <span className="sort-key__empty">—</span>
          )}
        </div>
        <p className="sort-key__text">
          {key
            ? <>Key <strong>{key.value}</strong> was taken from index {keyFrom}. The gap is now at index <strong>{gap}</strong>; the key will be written into it.</>
            : 'No key is held right now. The next element of the array becomes the key.'}
        </p>
      </div>
      <SortArray state={state} scope={scope} />
    </div>
  );
}
