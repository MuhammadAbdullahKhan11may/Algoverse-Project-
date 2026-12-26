import { ArrowLeftFromLine, ArrowLeftToLine, ArrowRightFromLine, ArrowRightToLine, LogOut } from 'lucide-react';
import { randomBetween } from '../../../linklist/shared/structures/validation.js';
import QueueRoutes from '../../shared/components/QueueRoutes.jsx';
import { queueType } from '../../shared/components/QueueWorkspace.jsx';
import { validateQueueInput } from '../../shared/operations/validation.js';
import { queueView } from '../../shared/visualization/queueView.jsx';
import { OPERATIONS } from '../dequeCatalog.js';
import { say } from '../wording.js';

const HOW = {
  insertion: ' To see an overflow, let the elements fill the capacity.',
  deletion: ' To see an underflow, press Clear.',
};

/* Also the base of the circular deque (Phase 5). */
export const DEQUE_OPTIONS = {
  terms: { item: 'element', items: 'elements', position: 'place', structure: 'deque', Structure: 'Deque' },
  valueVerb: 'insert',
  icons: { insertFront: ArrowRightToLine, insertRear: ArrowLeftToLine, deleteFront: ArrowLeftFromLine, deleteRear: ArrowRightFromLine },
  viewOptions: {
    say,
    legends: {
      insertFront: [['new', 'New value', 'not in the deque yet'], ['inserted', 'Inserted', 'the new FRONT element']],
      insertRear: [['new', 'New value', 'not in the deque yet'], ['inserted', 'Inserted', 'the new REAR element']],
      deleteFront: [['deleting', 'Deleted', 'the FRONT element being removed']],
      deleteRear: [['deleting', 'Deleted', 'the REAR element being removed']],
    },
    resultTitles: {
      overflow: 'Deque Overflow', underflow: 'Deque Underflow',
      insertFront: 'Insert Front Completed', insertRear: 'Insert Rear Completed', deleteFront: 'Delete Front Completed', deleteRear: 'Delete Rear Completed',
    },
    frontText: 'insert and delete here',
    rearText: 'insert and delete here too',
    ringText: 'both ends can go around it, in both directions',
  },
  fieldUi: {
    value: { id: 'que-value', label: 'Value to insert', Icon: ArrowRightToLine, hint: 'An integer from -999 to 999.' },
    removed: { id: 'que-removed', label: 'Elements that already left', Icon: LogOut, hint: 'They left at FRONT, so FRONT begins at this index. Elements that do not fit behind it wrap to index 0.' },
  },
  validate: (entries, texts, fields) => {
    const checked = validateQueueInput(entries, texts, fields, { reuse: true });
    return { ...checked, errors: checked.errors.map(say) };
  },
  randomHelp: 'Creates a deque of 5 to 10 random integers between 1 and 99 with a little free space, and loads it straight into the visualization.',
  // FRONT anywhere, so a random deque often wraps around.
  randomParams: (params, values) => {
    const capacity = values.length + randomBetween(0, 3);
    return { ...params, capacity, removed: randomBetween(0, capacity - 1) };
  },
  badges: (params, variant) => ({
    traversal: 'front → rear',
    insertion: `insert ${params.value} at ${variant === 'insertFront' ? 'FRONT' : 'REAR'}`,
    deletion: `delete at ${variant === 'deleteFront' ? 'FRONT' : 'REAR'}`,
  }),
  inputNote: (operation) => `The first value is at FRONT, the last one at REAR. An empty deque is allowed.${HOW[operation] ?? ''}`,
};

export const dequeType = ({ viewOptions, ...options }) => queueType({ ...options, view: queueView(viewOptions) });

const DEQUE_TYPE = dequeType({ ...DEQUE_OPTIONS, key: 'deque', eyebrow: 'Deque · Phase 4', name: 'deque in a circular array', operations: OPERATIONS });

export default function DequeModule({ onOpenSidebar }) {
  return <QueueRoutes id="deque" type={DEQUE_TYPE} onOpenSidebar={onOpenSidebar} />;
}
