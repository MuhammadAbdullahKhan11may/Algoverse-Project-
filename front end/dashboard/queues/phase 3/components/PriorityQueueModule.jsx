import { ListOrdered, Star, Target } from 'lucide-react';
import { randomBetween } from '../../../linklist/shared/structures/validation.js';
import QueueRoutes from '../../shared/components/QueueRoutes.jsx';
import { queueType } from '../../shared/components/QueueWorkspace.jsx';
import { queueView } from '../../shared/visualization/queueView.jsx';
import { validatePriorityInput } from '../operations/validation.js';
import { MAX_PRIORITY, MIN_PRIORITY } from '../priorityQueue.js';
import { OPERATIONS } from '../priorityQueueCatalog.js';

const NOTES = {
  sorting: 'Here the elements are stored as they arrive, so there is something to sort.',
  insertion: 'To see an overflow, make the capacity equal to the number of elements.',
  deletion: 'To see an underflow, press Clear.',
};
const COMPARING = ['comparing', 'Comparing', 'their priorities'];
const SHIFTING = ['moving', 'Shifting', 'by one slot'];
const FINAL = ['sorted', 'Final', 'in its final place'];
const randomPriority = () => randomBetween(MIN_PRIORITY, 5); // a small range, so that some are equal

const PRIORITY_QUEUE = queueType({
  key: 'priority-queue',
  eyebrow: 'Priority Queue · Phase 3',
  name: 'priority queue in a sorted array',
  orderDirection: 'by priority from FRONT to REAR',
  operations: OPERATIONS,
  view: queueView({
    legends: {
      bubble: [COMPARING, ['swapping', 'Swapping', 'changing places'], FINAL],
      selection: [['selected', 'Selected', 'best so far'], COMPARING, SHIFTING, FINAL],
      insertion: [['selected', 'Key', 'being inserted'], COMPARING, SHIFTING, ['partial', 'Ordered', 'so far'], FINAL],
      enqueue: [['new', 'New element', 'not in the queue yet'], COMPARING, SHIFTING, ['inserted', 'Enqueued', 'in its place']],
      dequeue: [['deleting', 'Dequeued', 'the highest priority'], SHIFTING],
    },
    resultTitles: { insertion: 'ENQUEUE Completed', deletion: 'DEQUEUE Completed' },
    frontText: 'index 0',
    rearText: 'last element',
    extraLegend: (
      <>
        <li><span className="que-priority is-best" aria-hidden="true">P1</span> highest priority present</li>
        <li><span className="que-priority" aria-hidden="true">P2</span> other priorities</li>
        <li><span className="que-legend-order" aria-hidden="true">#1</span> insertion order</li>
      </>
    ),
    ownTiles: ({ stats: st }, n) => {
      const comparisons = ['Comparisons', st.comparisons, null];
      const shifts = ['Shifts', st.shifts ?? 0, null];
      return {
        bubble: [comparisons, ['Swaps', st.swaps ?? 0, `in ${st.passes ?? 0} pass${st.passes === 1 ? '' : 'es'}`]],
        selection: [comparisons, ['Passes', st.passes ?? 0, `of ${Math.max(n - 1, 0)}`], shifts],
        insertion: [comparisons, shifts],
        enqueue: [comparisons, shifts],
        dequeue: [shifts],
      };
    },
  }),
  fieldUi: {
    target: { id: 'que-target', label: 'Value to search for', Icon: Target, hint: 'An integer. With duplicates, the one that would be served first is found.' },
    priority: { id: 'que-priority', label: 'Its priority', Icon: Star, hint: `${MIN_PRIORITY} is the highest priority, ${MAX_PRIORITY} the lowest.` },
    priorities: {
      id: 'que-priorities', label: 'Priorities of the elements', Icon: ListOrdered, inputMode: 'text', placeholder: 'e.g. 3, 1, 2',
      hint: `One for each element, in the same order, separated by commas. ${MIN_PRIORITY} is the highest, ${MAX_PRIORITY} the lowest.`,
    },
  },
  validate: validatePriorityInput,
  randomHelp: 'Creates a queue of 5 to 10 random integers between 1 and 99 with random priorities and a little free space, and loads it straight into the visualization.',
  randomParams: (params, values) => ({
    ...params,
    capacity: values.length + randomBetween(1, 3),
    priorities: values.map(randomPriority),
    ...('priority' in params && { priority: randomPriority() }),
  }),
  badges: (params) => ({ traversal: 'highest priority first', insertion: `enqueue ${params.value}, priority ${params.priority}`, deletion: 'dequeue the highest priority' }),
  inputNote: (operation) => `A smaller priority number is served first; equal priorities are served in the order entered here. An empty queue is allowed. ${NOTES[operation] ?? ''}`,
});

export default function PriorityQueueModule({ onOpenSidebar }) {
  return <QueueRoutes id="priority" type={PRIORITY_QUEUE} onOpenSidebar={onOpenSidebar} />;
}
