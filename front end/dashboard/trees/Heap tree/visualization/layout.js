/*
 * Where the places of a heap are drawn. Every index has one fixed place in the tree and one in the
 * array. During a run only the values move between the places, so a line of the tree always ends
 * at its two circles.
 */
import { KINDS, levelOf, parentOf } from '../structures/heap.js';

export const METRICS = {
  regular: { r: 17, leaf: { 4: 46, 3: 66, 2: 94, 1: 94 }, row: 60, pad: 44, top: 44, cell: 37, arrayPad: 8, box: 32 },
  compact: { r: 18, leaf: { 4: 46, 3: 62, 2: 92, 1: 92 }, row: 66, pad: 46, top: 46, cell: 38, arrayPad: 10, box: 38 },
};

export function treeLayout({ room }, m) {
  const levels = Math.max(room.levels, 1);
  const leaf = m.leaf[levels];
  const inner = leaf * 2 ** (levels - 1);
  const place = (i) => {
    const level = levelOf(i);
    const step = inner / 2 ** level;
    return { x: m.pad - leaf / 2 + (i - (2 ** level - 1) + 0.5) * step, y: m.top + level * m.row };
  };
  const places = Array.from({ length: room.cells }, (_, i) => place(i));
  return { places, width: m.pad * 2 + inner - leaf, height: m.top + (levels - 1) * m.row + m.r + 24 };
}

/* The line from the parent of index i to index i, from border to border. */
export function edgePath(places, i, r) {
  const a = places[parentOf(i)];
  const b = places[i];
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
  const n = (v) => Math.round(v * 10) / 10;
  return `M ${n(a.x + ux * r)} ${n(a.y + uy * r)} L ${n(b.x - ux * r)} ${n(b.y - uy * r)}`;
}

/* Index variables by index: "i", or "best·i" when two are equal. */
export function labelsOf(state) {
  const names = new Map();
  state.pointers.forEach(({ name, index }) => names.set(index, [...(names.get(index) ?? []), name]));
  return [...names].map(([index, list]) => ({ index, text: list.join('·') }));
}

/* The index that must stay in view. */
export function focusOf(state) {
  const at = state.pointers.find((p) => p.name === 'i') ?? state.pointers.at(-1);
  if (at) return at.index;
  const marked = ['swapping', 'deleting', 'inserted', 'match', 'selected'].map((s) => state.cells.findIndex((c) => c && state.status[c.id] === s)).find((i) => i >= 0);
  return marked ?? 0;
}

/* The same state in words, for screen readers. */
export function describeHeap({ kind, cells, size, capacity, sortedFrom, broken, building }) {
  const keys = (from, to) => cells.slice(from, to).map((c) => c.key).join(', ');
  const { name } = KINDS[kind];
  const heap = size
    ? `${building ? 'Array that becomes a' : 'A'} ${name}, ${size} of ${capacity} cells used. Values by index: ${keys(0, size)}. ${cells.slice(1, size).map((c, k) => `${c.key} is a child of ${cells[parentOf(k + 1)].key}`).join('; ')}.`
    : `The ${name} is empty.`;
  const used = cells.findLastIndex(Boolean) + 1;
  return `${heap}${sortedFrom !== null && sortedFrom < used ? ` Sorted section: ${keys(sortedFrom, used)}.` : ''}${broken.length ? ` The heap property is broken at index ${broken.join(', ')}.` : ''}`;
}
