import { LogOut } from 'lucide-react';
import { randomBetween } from '../../../linklist/shared/structures/validation.js';
import QueueRoutes from '../../shared/components/QueueRoutes.jsx';
import { queueType } from '../../shared/components/QueueWorkspace.jsx';
import { validateQueueInput } from '../../shared/operations/validation.js';
import { queueView } from '../../shared/visualization/queueView.jsx';
import { OPERATIONS } from '../circularQueueCatalog.js';

const HOW = {
  insertion: ' To see an overflow, let the elements fill the capacity.',
  deletion: ' To see an underflow, press Clear.',
};

const CIRCULAR_QUEUE = queueType({
  key: 'circular-queue',
  eyebrow: 'Circular Queue · Phase 2',
  name: 'circular queue',
  operations: OPERATIONS,
  view: queueView({
    legends: {
      enqueue: [['new', 'New value', 'not in the queue yet'], ['inserted', 'Enqueued', 'the new REAR element']],
      dequeue: [['deleting', 'Dequeued', 'the FRONT element being removed']],
    },
    resultTitles: { insertion: 'ENQUEUE Completed', deletion: 'DEQUEUE Completed' },
    ringText: 'index 0 follows the last index',
  }),
  fieldUi: {
    removed: { id: 'que-removed', label: 'Elements that already left', Icon: LogOut, hint: 'FRONT begins at this index. Elements that do not fit behind it wrap to index 0.' },
  },
  validate: (entries, texts, fields) => validateQueueInput(entries, texts, fields, { reuse: true }),
  // FRONT anywhere, so a random queue often wraps around.
  randomParams: (params, values) => {
    const capacity = values.length + randomBetween(0, 3);
    return { ...params, capacity, ...('removed' in params && { removed: randomBetween(0, capacity - 1) }) };
  },
  badges: (params) => ({ traversal: 'front → rear', insertion: `enqueue ${params.value}`, deletion: 'dequeue the front' }),
  inputNote: (operation) => `Values are enqueued in the order shown: the first one is at FRONT, the last one at REAR. An empty queue is allowed.${HOW[operation] ?? ''}`,
});

export default function CircularQueueModule({ onOpenSidebar }) {
  return <QueueRoutes id="circular" type={CIRCULAR_QUEUE} onOpenSidebar={onOpenSidebar} />;
}
