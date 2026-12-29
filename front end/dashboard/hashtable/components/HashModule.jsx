import { useState } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Boxes, KeyRound, ListOrdered, MoveDown, Plus, Search, SquareFunction, Tag, Target, Trash2 } from 'lucide-react';
import StackWorkspace from '../../stacks/phase 1/components/StackWorkspace.jsx';
import { useWorkspaceMemory } from '../../arrays/phase 1/hooks/useWorkspaceMemory.js';
import TechniqueSelector from './TechniqueSelector.jsx';
import { HASH_OPERATIONS, HASH_TYPES, hashPath } from '../hashTypes.js';
import { operationsFor } from '../hashCatalog.js';
import { randomInput } from '../operations/randomInput.js';
import { validateHashInput } from '../operations/validation.js';
import { BUILT_IN_TEXT, hashFunction, readHashFunction } from '../structures/hashFunction.js';
import { MAX_CAPACITY, MAX_ENTRIES, MIN_CAPACITY, TECHNIQUES, fittingCapacity } from '../structures/techniques.js';
import { hashView } from '../visualization/hashView.jsx';

const KEY_HINT = 'An integer from -999 to 999.';
const fieldUi = (technique) => ({
  target: { id: 'hsh-target', label: 'Key to search for', Icon: Target, hint: KEY_HINT },
  key: { id: 'hsh-key', label: 'Key', Icon: KeyRound, hint: `${KEY_HINT} The hash function uses only the key.` },
  newValue: { id: 'hsh-value', label: 'Value', Icon: Plus, hint: `${KEY_HINT} An existing key gets this value.` },
  entryValues: { id: 'hsh-values', label: 'Values of the keys', Icon: Tag, inputMode: 'text', placeholder: 'e.g. 100, 170, 50', hint: 'One for each key, in the same order, separated by commas. A key without a value gets key × 10.' },
  hash: {
    id: 'hsh-function', label: 'Hash function', Icon: SquareFunction, inputMode: 'text', placeholder: 'e.g. key * 3 + 1',
    hint: <>h(key) = (<em>your input</em>) mod m. Use <strong>key</strong>, <strong>m</strong>, whole numbers, <strong>+ - * %</strong> and parentheses. <strong>key</strong> alone is the built-in function.</>,
  },
  capacity: {
    id: 'hsh-capacity', label: 'Capacity m', Icon: Boxes,
    hint: technique.prime ? `A prime number: 2, 3, 5, 7, 11, 13, 17, 19 or ${MAX_CAPACITY}.` : `Number of ${technique.open ? 'slots' : 'buckets'}, ${MIN_CAPACITY} to ${MAX_CAPACITY}.`,
  },
  deleted: { id: 'hsh-deleted', label: 'Keys deleted before the start', Icon: Trash2, inputMode: 'text', placeholder: 'none', hint: technique.open ? 'Optional, separated by commas. Each one leaves a tombstone.' : 'Optional, separated by commas.' },
});
const ICONS = { indexOrder: MoveDown, lookup: Search, put: ListOrdered, remove: Trash2 };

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
    validate: (entries, texts, fields) => validateHashInput(technique, entries, texts, fields),
    // Keeps the hash function: the one in the field, or the active one if that is not valid
    random: (operation, params, variant, texts) => randomInput(technique, operation, readHashFunction(texts.hash).fn ?? hashFunction(params.hash)),
    randomHelp: 'Creates 5 to 8 different keys. At least two of them get the same index, so there is always a collision to see.',
    badges: (params) => ({ traversal: 'by index', searching: `find key ${params.target}`, insertion: `insert ${params.key}:${params.newValue}`, deletion: `delete key ${params.key}` }),
    inputNote: () => `Type the keys here; they are inserted in this order. Every key must be different. An empty table is allowed. ${
      technique.prime ? 'The capacity must be prime, so that the first probes all reach different slots.' : technique.open ? 'Every slot holds one entry, so there can be at most as many keys as slots.' : 'There can be more keys than buckets, because a chain has no limit.'}`,
  };
};
const TYPES = Object.fromEntries(HASH_TYPES.map((type) => [type.id, typeOf(type)]));

/*
 * Prepares the remembered input of an operation before its workspace opens. The hash function is
 * shared: the one last applied in any operation is used, and one that is new here is put into the
 * remembered input. The same happens after a change of technique. A capacity that no longer suits
 * the keys is replaced. The step then starts at 0 again. Returns a message about that, or null.
 */
function prepare(memory, last, id, operation) {
  if (!memory || !last) return null;
  const technique = TECHNIQUES[id];
  const text = last.memory?.active?.params.hash ?? BUILT_IN_TEXT;
  const switched = memory.technique !== undefined && memory.technique !== id;
  Object.assign(memory, { technique: id });
  Object.assign(last, { technique: id, operation, memory });
  if (!memory.active) {
    if (text === BUILT_IN_TEXT) return null;
    // First visit: the example of the operation, with the shared function
    const [variant] = Object.values(TYPES[id].operations[operation].variants);
    const { values, ...params } = variant.example;
    const start = { values, params };
    Object.assign(memory, { original: start, active: start, texts: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  }
  const before = memory.active.params;
  if (!switched && before.hash === text) return null;
  Object.assign(memory, { step: 0, errors: [], invalid: {} });
  const fit = ({ values, params }) => ({
    values, params: { ...params, hash: text, capacity: fittingCapacity(technique, values, params.capacity, hashFunction(text)) },
  });
  memory.original = fit(memory.original);
  memory.active = fit(memory.active);
  const { capacity } = memory.active.params;
  // What was typed but not applied yet stays.
  const follow = (field, value) => { if (String(memory.texts[field]).trim() === String(before[field])) memory.texts = { ...memory.texts, [field]: String(value) }; };
  follow('hash', text);
  follow('capacity', capacity);
  if (capacity === before.capacity) return null;
  return `${switched ? `When you switched to ${technique.label}` : 'With the current hash function'}, the capacity was raised from ${before.capacity} to ${capacity}. ${
    memory.active.values.length > before.capacity ? 'Here every slot holds only one entry, and all keys must find one.' : technique.prime ? 'It must be prime, and every key must find a free slot.' : 'Every key must find a free slot.'} The table was built again with the same keys.`;
}

function Workspace({ operation, technique, onOpenSidebar, onNotify }) {
  const memory = useWorkspaceMemory(`hash-table:${operation}`);
  const last = useWorkspaceMemory('hash-table');
  const [notice, setNotice] = useState(() => prepare(memory, last, technique, operation));
  // The samples are made for the built-in function, so they bring it back. That must not happen unnoticed.
  const onApply = (input, { active, texts, sample }) => {
    const applied = active.params.hash;
    const custom = applied !== BUILT_IN_TEXT ? applied : readHashFunction(texts.hash).fn?.text ?? texts.hash.trim();
    if (!sample || custom === BUILT_IN_TEXT) { setNotice(null); return; }
    setNotice(`Samples use the built-in hash function. Your function (${custom}) mod m is no longer active. To use it again, type it into the field “Hash function” and press Generate.`);
    onNotify?.('Switched to the built-in hash function for this sample.');
  };
  const type = { ...TYPES[technique], onApply, head: <TechniqueSelector technique={technique} operation={operation} notice={notice} /> };
  return <StackWorkspace operation={operation} type={type} onOpenSidebar={onOpenSidebar} />;
}

function OperationRoute({ onOpenSidebar, onNotify }) {
  const { technique, operation } = useParams();
  const known = Object.hasOwn(TYPES, technique);
  if (!known || !HASH_OPERATIONS.some((op) => op.id === operation)) return <Navigate to={hashPath(undefined, known ? technique : undefined)} replace />;
  // Keyed: a technique never sees the table or the step of another one, only its input.
  return <Workspace key={`${technique}-${operation}`} technique={technique} operation={operation} onOpenSidebar={onOpenSidebar} onNotify={onNotify} />;
}

/* Without a technique in the address: where the user left off, or the first traversal. */
function Start() {
  const last = useWorkspaceMemory('hash-table');
  return <Navigate to={hashPath(last?.operation, last?.technique)} replace />;
}

/* Routes: /app/hash-table/:technique/:operation. Anything unknown opens a traversal. */
export default function HashModule({ onOpenSidebar, onNotify }) {
  return (
    <Routes>
      <Route path=":technique/:operation" element={<OperationRoute onOpenSidebar={onOpenSidebar} onNotify={onNotify} />} />
      <Route path=":technique" element={<OperationRoute onOpenSidebar={onOpenSidebar} onNotify={onNotify} />} />
      <Route index element={<Start />} />
      <Route path="*" element={<Navigate to={hashPath()} replace />} />
    </Routes>
  );
}
