import { ArrowRightLeft, Boxes, ListPlus, LogIn, LogOut, MoveRight, Plus, Search, Target } from 'lucide-react';
import StackWorkspace from '../../../stacks/phase 1/components/StackWorkspace.jsx';
import { randomBetween } from '../../../linklist/shared/structures/validation.js';
import { MAX_CAPACITY, validateQueueInput } from '../operations/validation.js';

const ICONS = { frontToRear: MoveRight, linear: Search, bubble: ArrowRightLeft, selection: Target, insertion: ListPlus, enqueue: LogIn, dequeue: LogOut };
const FIELD_UI = {
  target: { id: 'que-target', label: 'Value to search for', Icon: Target, hint: 'An integer. With duplicates, the one closest to FRONT is found.' },
  value: { id: 'que-value', label: 'Value to enqueue', Icon: Plus, hint: 'An integer from -999 to 999.' },
  capacity: { id: 'que-capacity', label: 'Capacity', Icon: Boxes, hint: `Number of slots in the array, 1 to ${MAX_CAPACITY}.` },
  removed: { id: 'que-removed', label: 'Elements that already left', Icon: LogOut, hint: 'They were dequeued before the start, so FRONT begins at this index.' },
};

/*
 * Everything the shared stack/queue workspace needs for one queue type. The defaults here
 * hold for every type; a phase passes key, eyebrow, name, operations, view, badges and
 * inputNote, and can override any default.
 */
export const queueType = (options) => ({
  terms: { item: 'element', items: 'elements', position: 'arrival', structure: 'queue', Structure: 'Queue' },
  orderDirection: 'from FRONT to REAR',
  valueVerb: 'enqueue',
  validate: validateQueueInput,
  randomHelp: 'Creates a queue of 5 to 10 random integers between 1 and 99 with a little free space, and loads it straight into the visualization.',
  // Room for the elements, for the slots used before them, and one to three free ones.
  randomParams: (params, values) => {
    const removed = 'removed' in params ? { removed: randomBetween(0, 2) } : {};
    return { ...params, ...removed, capacity: values.length + (removed.removed ?? 0) + randomBetween(1, 3) };
  },
  ...options,
  icons: { ...ICONS, ...options.icons },
  fieldUi: { ...FIELD_UI, ...options.fieldUi },
});

export default function QueueWorkspace(props) {
  return <StackWorkspace {...props} />;
}
