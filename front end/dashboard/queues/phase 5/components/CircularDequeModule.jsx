import QueueRoutes from '../../shared/components/QueueRoutes.jsx';
import { DEQUE_OPTIONS, dequeType } from '../../phase 4/components/DequeModule.jsx';
import { say } from '../circularDeque.js';
import { OPERATIONS } from '../circularDequeCatalog.js';

/* The settings of the deque, with the operations, texts and legend of the circular deque. */
const CIRCULAR_DEQUE_TYPE = dequeType({
  ...DEQUE_OPTIONS,
  key: 'circular-deque',
  eyebrow: 'Circular Deque · Phase 5',
  name: 'circular deque',
  operations: OPERATIONS,
  viewOptions: {
    ...DEQUE_OPTIONS.viewOptions,
    say,
    extraLegend: <li><span className="que-swatch-place" aria-hidden="true">0 → 3</span><strong>Place → slot</strong> place k from FRONT is in slot (front + k) % capacity</li>,
  },
});

export default function CircularDequeModule({ onOpenSidebar }) {
  return <QueueRoutes id="circular-deque" type={CIRCULAR_DEQUE_TYPE} onOpenSidebar={onOpenSidebar} />;
}
