import { useState } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { ArrowRightLeft, Boxes, KeyRound, ListOrdered, MoveDown, Plus, Search, Tag, Target, Trash2 } from 'lucide-react';
import StackWorkspace from '../../stacks/phase 1/components/StackWorkspace.jsx';
import { useWorkspaceMemory } from '../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import TechniqueSelector from './TechniqueSelector.jsx';
import { HASH_OPERATIONS, HASH_TYPES, hashPath } from '../hashTypes.js';
import { operationsFor } from '../hashCatalog.js';
import { randomInput } from '../operations/randomInput.js';
import { validateHashInput } from '../operations/validation.js';
import { MAX_CAPACITY, MAX_ENTRIES, MIN_CAPACITY, TECHNIQUES, fittingCapacity } from '../structures/techniques.js';
import { hashView } from '../visualization/hashView.jsx';

const KEY_HINT = 'An integer from -999 to 999.';
const fieldUi = (technique) => ({
  target: { id: 'hsh-target', label: 'Key to search for', Icon: Target, hint: KEY_HINT },
  key: { id: 'hsh-key', label: 'Key', Icon: KeyRound, hint: `${KEY_HINT} The hash function uses only the key.` },
  newValue: { id: 'hsh-value', label: 'Value', Icon: Plus, hint: `${KEY_HINT} An existing key gets this value.` },
  entryValues: { id: 'hsh-values', label: 'Values of the keys', Icon: Tag, inputMode: 'text', placeholder: 'e.g. 100, 170, 50', hint: 'One for each key, in the same order, separated by commas. A key without a value gets key × 10.' },
  capacity: {
    id: 'hsh-capacity', label: 'Capacity m', Icon: Boxes,
    hint: technique.prime ? `A prime number: 2, 3, 5, 7, 11, 13, 17, 19 or ${MAX_CAPACITY}.` : `Number of ${technique.open ? 'slots' : 'buckets'}, ${MIN_CAPACITY} to ${MAX_CAPACITY}.`,
  },
  deleted: { id: 'hsh-deleted', label: 'Keys deleted before the start', Icon: Trash2, inputMode: 'text', placeholder: 'none', hint: technique.open ? 'Optional, separated by commas. Each one leaves a tombstone.' : 'Optional, separated by commas.' },
});
const ICONS = { indexOrder: MoveDown, lookup: Search, bubble: ArrowRightLeft, put: ListOrdered, remove: Trash2 };

/*
 * The shared stack/queue workspace, set up for one technique. All techniques use the same key,
 * so they share the remembered input of an operation; `scope` keeps their diagrams apart.
 */
const typeOf = ({ id, label }) => {
  const technique = TECHNIQUES[id];
  return {
    key: 'hash-table',
    scope: `hash-${id}`,
    eyebrow: `Hash Table · ${label}`,
    name: `hash table with ${label.toLowerCase()}`,
    operations: operationsFor(id),
    view: hashView(technique),
    icons: ICONS,
    fieldUi: fieldUi(technique),
    terms: { item: 'key', items: 'keys', position: 'position', structure: 'hash table', Structure: 'Hash table' },
    maxItems: MAX_ENTRIES,
    orderDirection: 'by key',
    validate: (entries, texts, fields) => validateHashInput(technique, entries, texts, fields),
    random: (operation) => randomInput(technique, operation),
    randomHelp: 'Creates 5 to 8 different keys. At least two of them get the same index, so there is always a collision to see.',
    badges: (params) => ({ traversal: 'by index', searching: `find key ${params.target}`, insertion: `insert ${params.key}:${params.newValue}`, deletion: `delete key ${params.key}` }),
    inputNote: () => `Type the keys here; they are inserted in this order. Every key must be different. An empty table is allowed. ${
      technique.prime ? 'The capacity must be prime, so that the first probes all reach different slots.' : technique.open ? 'Every slot holds one entry, so there can be at most as many keys as slots.' : 'There can be more keys than buckets, because a chain has no limit.'}`,
  };
};
const TYPES = Object.fromEntries(HASH_TYPES.map((type) => [type.id, typeOf(type)]));

/*
 * The remembered input may come from another technique. The step then starts at 0 again, and a
 * capacity that this technique cannot use is replaced. Returns the message about that, or null.
 */
function adapt(memory, id) {
  if (!memory || memory.technique === id) return null;
  memory.technique = id;
  if (!memory.active) return null;
  Object.assign(memory, { step: 0, errors: [], invalid: {} });
  const technique = TECHNIQUES[id];
  const fit = (input) => {
    const capacity = fittingCapacity(technique, input.values, input.params.capacity);
    return capacity === input.params.capacity ? input : { ...input, params: { ...input.params, capacity } };
  };
  const from = memory.active.params.capacity;
  memory.original = fit(memory.original);
  memory.active = fit(memory.active);
  const to = memory.active.params.capacity;
  if (to === from) return null;
  if (String(memory.texts.capacity).trim() === String(from)) memory.texts = { ...memory.texts, capacity: String(to) };
  return `When you switched to ${technique.label}, the capacity was raised from ${from} to ${to}. ${
    memory.active.values.length > from ? 'Here every slot holds only one entry, and all keys must find one.' : technique.prime ? 'It must be prime, and every key must find a free slot.' : 'Every key must find a free slot.'} The table was built again with the same keys.`;
}

function Workspace({ operation, technique, onOpenSidebar }) {
  const memory = useWorkspaceMemory(`hash-table:${operation}`);
  const [notice] = useState(() => adapt(memory, technique));
  const type = { ...TYPES[technique], head: <TechniqueSelector technique={technique} operation={operation} notice={notice} /> };
  return <StackWorkspace operation={operation} type={type} onOpenSidebar={onOpenSidebar} />;
}

function OperationRoute({ onOpenSidebar }) {
  const { technique, operation } = useParams();
  const known = Object.hasOwn(TYPES, technique);
  if (!known || !HASH_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={hashPath(undefined, known ? technique : undefined)} replace />;
  // Keyed: a technique never sees the table or the step of another one, only its input.
  return <Workspace key={`${technique}-${operation}`} technique={technique} operation={operation} onOpenSidebar={onOpenSidebar} />;
}

/* Routes: /app/hash-table/:technique/:operation. Anything unknown opens a traversal. */
export default function HashModule({ onOpenSidebar }) {
  return (
    <Routes>
      <Route path=":technique/:operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path=":technique" element={<OperationRoute onOpenSidebar={onOpenSidebar} />} />
      <Route path="*" element={<Navigate to={hashPath()} replace />} />
    </Routes>
  );
}
