/*
 * Turns one execution state into coordinates: the stack as a column of nodes (bottom node
 * at the bottom, null under it), the auxiliary stack or the list being merged beside it,
 * and above them the values that are held in a variable. No drawing here, so it can be
 * tested without a browser.
 *
 * Links are read from the `next` of the nodes, never from their position: a link to the node
 * directly below is a short arrow, any other link is a curve, and null ends in a bar.
 */
export const METRICS = {
  regular: { chipW: 58, nodeW: 100, nextW: 28, sideW: 64, pairSideW: 14, gapX: 30, mergedX: 22, nodeH: 34, gapH: 18, denseNodeH: 26, denseGapH: 14, padX: 16 },
  compact: { chipW: 36, nodeW: 64, nextW: 20, sideW: 54, pairSideW: 6, gapX: 10, mergedX: 8, nodeH: 30, gapH: 17, denseNodeH: 25, denseGapH: 14, padX: 4 },
};
const DENSE_ABOVE = 9; // rows
const PAD_Y = 12;
const LABEL_H = 18;
export const TITLE_H = 24;
const FLOOR_H = 28; // room under the bottom node for its null

export function layoutLinked(state, m) {
  const dense = state.rows > DENSE_ABOVE;
  const nodeH = dense ? m.denseNodeH : m.nodeH;
  const pitch = nodeH + (dense ? m.denseGapH : m.gapH);
  const pair = state.operation === 'searching' || state.operation === 'sorting';
  const blockW = m.chipW + m.nodeW + (pair ? m.pairSideW : m.sideW);
  const width = m.padX * 2 + blockW * (pair ? 2 : 1) + (pair ? m.gapX : 0);
  const handH = state.hand ? LABEL_H + nodeH + 16 : 0;
  const top = PAD_Y + handH + TITLE_H;
  const floor = top + state.rows * pitch;
  const rowY = (row) => top + row * pitch;

  const nodes = [];
  const add = (item, where, x, row, extra) => nodes.push({ ...item, where, x, y: rowY(row), row, ...extra });
  const column = (key, label, left, stack, note) => {
    const x = left + m.chipW;
    const size = stack ? stack.items.length : 0;
    (stack?.items ?? []).forEach((item, depth) => add(item, key, x, state.rows - 1 - depth, { isTop: item.node === stack.top }));
    return {
      key, label, note, x, y: top, created: Boolean(stack), top: stack ? stack.top : undefined, topChanged: state.topChanged[key] ?? false, size,
      // TOP points at its node, or below the last row when it is null
      chip: stack ? { x: left, y: size ? rowY(state.rows - size) + nodeH / 2 : floor + 9 } : null,
      nullAt: stack && !size ? { x: x + 4, y: floor + 9 } : null,
    };
  };

  const second = m.padX + blockW + m.gapX;
  const count = (n) => `${n} node${n === 1 ? '' : 's'}`;
  const merging = state.variant === 'merge';
  const columns = [column('main', state.runs ? 'Sub-lists' : pair ? 'Stack s' : 'Stack', m.padX, state.main, merging ? '' : count(state.main.items.length))];
  if (merging) {
    // No TOP here, so the column moves left and its pointer (tail) goes on the right, clear of the links
    columns.push({ key: 'merged', label: 'merged', note: state.merged ? count(state.merged.items.length) : 'empty', x: second + m.mergedX, y: top, created: Boolean(state.merged), size: state.merged?.items.length ?? 0, chip: null, nullAt: null });
  } else if (pair) {
    columns.push(column('aux', 'aux', second, state.aux, state.aux ? count(state.aux.items.length) : 'not created'));
  }
  // A loose node sits in the row it is about to take, or has just left
  if (state.loose) add(state.loose, 'loose', columns[0].x, state.rows - 1 - state.main.items.length, {});
  state.runs?.forEach((run, r) => run.items.forEach((item, i) => add(item, 'run', columns[0].x, run.at + i, { run: r })));
  state.merged?.items.forEach((item, i) => add(item, 'merged', columns[1].x, state.merged.at + i, {}));

  const bySerial = new Map(nodes.map((n) => [n.node, n]));
  const links = nodes.filter((n) => n.next !== '?').map((n) => {
    const x = n.x + m.nodeW - m.nextW / 2;
    const y = n.y + nodeH - 1;
    const base = { id: n.id, from: n.node, to: n.next, changed: state.changed.includes(n.node) };
    if (n.next === null) return { ...base, kind: 'null', points: [x, y, x, y + 3, x, y + 5, x, y + 8], label: { x: n.x + m.nodeW - m.nextW - 2, y: y + 8 } };
    const target = bySerial.get(n.next);
    if (!target) return { ...base, kind: 'broken', points: [x, y, x, y, x, y, x, y] };
    if (target.x === n.x && target.row === n.row + 1) {
      const end = target.y - 1;
      return { ...base, kind: 'down', points: [x, y, x, y + (end - y) / 3, x, end - (end - y) / 3, x, end] };
    }
    const side = target.x < n.x ? target.x + m.nodeW + 3 : target.x - 3;
    const bend = side + (n.x - side) * 0.7;
    const ty = target.y + nodeH / 2;
    return { ...base, kind: 'across', points: [x, y, x, y + pitch * 0.55, bend, ty, side, ty] };
  });

  // Node pointers: beside the node, left of the first column of two, otherwise on the right
  const pointers = state.pointers.map(({ name, node }) => {
    const n = bySerial.get(node);
    const left = pair && n.where !== 'merged';
    return { name, node, side: left ? 'left' : 'right', x: left ? n.x - m.chipW : n.x + m.nodeW, y: n.y + nodeH / 2 };
  });

  const { held } = state;
  const handGap = 10;
  const centre = pair ? width / 2 : columns[0].x + m.nodeW / 2;
  const handX = (i) => centre - (held.length * m.nodeW + (held.length - 1) * handGap) / 2 + i * (m.nodeW + handGap);

  return {
    width, height: floor + FLOOR_H + PAD_Y, nodeH, nodeW: m.nodeW, nextW: m.nextW, columns, nodes, links, pointers,
    held: held.map((el, i) => ({ ...el, x: handX(i), y: PAD_Y + LABEL_H })),
    hand: state.hand ? { centre, middle: PAD_Y + (LABEL_H + nodeH) / 2, labels: held.map((el, i) => ({ name: el.name, x: handX(i) + m.nodeW / 2, y: PAD_Y })) } : null,
  };
}

/* The state in words, for screen readers. */
export function describeLinked(state) {
  const values = (items) => items.map((el) => el.value).join(' → ');
  const part = (name, s) => `${name}: ${s.items.length ? `top → ${values([...s.items].reverse())} → null` : 'top = null, empty'}.`;
  const held = state.held.map((h) => `${h.name} = ${h.value}`).join(', ');
  return [
    part('Stack', state.main),
    state.aux && part('Auxiliary stack', state.aux),
    state.loose && `Outside the stack: a node with ${state.loose.value === '?' ? 'no value yet' : state.loose.value}.`,
    state.runs && `Sub-lists: ${state.runs.filter((r) => r.items.length).map((r) => values(r.items)).join('; ')}.`,
    state.merged?.items.length && `Merged so far: ${values(state.merged.items)}.`,
    held && `In variables: ${held}.`,
    state.pending ? 'The operation is in progress.' : '',
  ].filter(Boolean).join(' ');
}
