import QueueRoutes from '../../shared/components/QueueRoutes.jsx';
import { queueType } from '../../shared/components/QueueWorkspace.jsx';
import { queueView } from '../../shared/visualization/queueView.jsx';
import { OPERATIONS } from '../linearQueueCatalog.js';

const HOW = {
  insertion: ' To see an overflow, let the elements and the ones that already left fill the capacity.',
  deletion: ' To see an underflow, press Clear.',
};

const LINEAR_QUEUE = queueType({
  key: 'linear-queue',
  eyebrow: 'Linear Queue · Phase 1',
  name: 'linear queue',
  operations: OPERATIONS,
  view: queueView({
    legends: {
      enqueue: [['new', 'New value', 'not in the queue yet'], ['inserted', 'Enqueued', 'the new REAR element']],
      dequeue: [['deleting', 'Dequeued', 'the FRONT element being removed']],
    },
    resultTitles: { insertion: 'ENQUEUE Completed', deletion: 'DEQUEUE Completed' },
    unusableText: 'freed, but not reusable until the queue is empty',
  }),
  badges: (params) => ({ traversal: 'front → rear', insertion: `enqueue ${params.value}`, deletion: 'dequeue the front' }),
  inputNote: (operation) => `Values are enqueued in the order shown: the first one is at FRONT, the last one at REAR. An empty queue is allowed.${HOW[operation] ?? ''}`,
});

export default function LinearQueueModule({ onOpenSidebar }) {
  return <QueueRoutes id="linear" type={LINEAR_QUEUE} onOpenSidebar={onOpenSidebar} />;
}
