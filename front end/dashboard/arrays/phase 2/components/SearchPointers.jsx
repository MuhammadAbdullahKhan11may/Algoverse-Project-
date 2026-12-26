import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

const spring = { type: 'spring', stiffness: 420, damping: 34 };
const ORDER = { low: 0, mid: 1, high: 2, i: 0 };

/*
 * Pointer labels above one array position (i for linear search; low, mid and
 * high for binary search). Each pointer keeps a layoutId, so it slides from
 * its previous position whenever the execution state changes.
 */
export default function SearchPointers({ pointers }) {
  if (!pointers.length) return null;
  const sorted = [...pointers].sort((a, b) => ORDER[a.id] - ORDER[b.id]);
  return (
    <div className="srch-ptrs">
      {sorted.map((p) => (
        <motion.span
          key={p.id}
          layoutId={`srch-ptr-${p.id}`}
          transition={spring}
          className={`srch-ptr srch-ptr--${p.id}${p.tone ? ` is-${p.tone}` : ''}`}
        >
          {p.id === 'i' ? `i = ${p.index}` : p.id}
        </motion.span>
      ))}
      <ArrowDown aria-hidden="true" className="srch-ptrs__arrow" />
    </div>
  );
}
