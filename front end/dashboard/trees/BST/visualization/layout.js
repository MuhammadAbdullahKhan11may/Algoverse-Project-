/*
 * Where everything of one state is drawn. The column of a node is the rank of its key in sorted
 * order and the row is its depth. So two nodes never share a column, an edge never crosses a node,
 * a chain of any depth stays readable, and the keys ascend from left to right. The shape is always
 * the real one: nothing is balanced for the drawing.
 */
/* `pad` leaves room for the name of a variable beside the first and the last node. */
export const METRICS = {
  regular: { r: 17, column: 39, rows: [53, 46, 40], pad: 74, top: 48 },
  compact: { r: 18, column: 41, rows: [60, 52, 45], pad: 78, top: 54 },
};

/* A straight line between two circles, from border to border. */
function line(a, b, r, end = r) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;
  const n = (v) => Math.round(v * 10) / 10;
  return `M ${n(a.x + ux * r)} ${n(a.y + uy * r)} L ${n(b.x - ux * (end + 2))} ${n(b.y - uy * (end + 2))}`;
}

export function layoutTree(state, m) {
  const { nodes, room, root, gap } = state;
  // Deeper trees get flatter rows.
  const row = m.rows[room.levels <= 5 ? 0 : room.levels <= 8 ? 1 : 2];
  const width = Math.max(m.pad * 2 + Math.max(room.nodes - 1, 0) * m.column, 200);
  const height = m.top + Math.max(room.levels, 1) * row + 14;
  const start = (width - Math.max(nodes.length - 1, 0) * m.column) / 2;
  const placed = new Map(nodes.map((n) => [n.id, { ...n, x: start + n.x * m.column, y: m.top + n.depth * row }]));

  const changed = new Set(state.changed);
  const trail = new Set(state.trail);
  const edges = [...placed.values()].flatMap((from) => ['left', 'right'].flatMap((side) => {
    const to = placed.get(from[side]);
    if (!to) return [];
    const name = `${from.id}-${side}`;
    return [{ id: `${name}-${to.id}`, from, to, d: line(from, to, m.r), kind: changed.has(name) ? 'changed' : trail.has(name) ? 'trail' : 'link' }];
  }));

  // The null child a variable has reached, half a column beside its parent: no node can be there.
  let empty = null;
  if (gap?.parent && placed.has(gap.parent)) {
    const from = placed.get(gap.parent);
    const at = { x: from.x + (gap.side === 'left' ? -0.5 : 0.5) * m.column, y: from.y + row * 0.72 };
    empty = { ...at, from: from.id, name: gap.name, d: line(from, at, m.r, 9) };
  }

  const names = new Map();
  state.pointers.forEach(({ name, id }) => names.set(id, [...(names.get(id) ?? []), name]));
  // A label is above its node, on the side away from the parent, where no edge can be; beside the root label.
  const pointers = [...names].map(([id, list]) => {
    const node = placed.get(id);
    const from = edges.find((e) => e.to === node)?.from;
    // During a rotation a node can be without a parent: then the label avoids the node of the next column, one row up.
    const raw = nodes.find((n) => n.id === id);
    const beside = !from && nodes.some((n) => n.x === raw.x + 1 && n.depth === raw.depth - 1);
    const side = id !== root && (beside || from?.x > node.x) ? 'left' : 'right';
    const shift = id === root ? 25 : -4;
    return { id, side, text: list.join(' · '), x: node.x + (side === 'left' ? -shift : shift), y: node.y - m.r - (id === root ? 17 : 11) };
  });

  const active = ['comparing', 'current', 'match', 'inserted', 'deleting', 'moving'].map((s) => nodes.find((n) => state.status[n.id] === s)).find(Boolean);
  const pointed = pointers.at(-1);
  const focus = empty ?? (pointed && placed.get(pointed.id)) ?? (active && placed.get(active.id)) ?? placed.get(root) ?? null;
  return { nodes: [...placed.values()], edges, empty, pointers, root: placed.get(root) ?? null, focus, width, height };
}

const list = (keys) => keys.join(', ');

/* The same state in words, for screen readers. */
export function describeTree({ nodes, root, count, height, held, pending }) {
  if (!nodes.length) return `Empty tree: the root pointer is null.${held ? ` A new node ${held.key} is not linked yet.` : ''}`;
  const key = new Map(nodes.map((n) => [n.id, n.key]));
  const children = nodes.filter((n) => n.left || n.right).map((n) => `${n.key} has ${[n.left && `left child ${key.get(n.left)}`, n.right && `right child ${key.get(n.right)}`].filter(Boolean).join(' and ')}`);
  return `Tree with ${count} nodes on ${height} levels. Root ${key.get(root) ?? 'null'}. ${children.length ? `${children.join('; ')}. ` : ''}Keys from left to right: ${list(nodes.map((n) => n.key))}.${held ? ` A new node ${held.key} is not linked yet.` : ''}${pending ? ' A pointer change is not finished.' : ''}`;
}
