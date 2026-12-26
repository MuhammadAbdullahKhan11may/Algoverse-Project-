/*
 * Turns one execution state into coordinates: the stack drawn as a column of array slots
 * (index 0 at the bottom), the auxiliary stack beside it, and above them the elements that
 * are currently held in a variable. No drawing here, so it can be tested without a browser.
 *
 * x runs right, y runs down. An element keeps its id while it moves between the stacks and
 * the variables, which is what lets the canvas animate the move.
 */
export const METRICS = {
  regular: { chipW: 62, slotW: 104, indexW: 30, gapX: 56, slotH: 38, denseH: 28, padX: 18 },
  compact: { chipW: 38, slotW: 60, indexW: 22, gapX: 6, slotH: 32, denseH: 25, padX: 4 },
};
const DENSE_ABOVE = 12; // slots
const PAD_Y = 12;
const LABEL_H = 18;
export const TITLE_H = 24;
const FLOOR_H = 26; // room under the bottom slot, where top = -1 points

export function layoutStack(state, m) {
  const slotH = state.capacity > DENSE_ABOVE ? m.denseH : m.slotH;
  const blockW = m.chipW + m.slotW + m.indexW;
  const twoStacks = state.operation === 'searching' || state.operation === 'sorting';
  const width = m.padX * 2 + blockW * (twoStacks ? 2 : 1) + (twoStacks ? m.gapX : 0);
  const handH = state.hand ? LABEL_H + slotH + 14 : 0;
  const towerTop = PAD_Y + handH + TITLE_H;
  const bottom = towerTop + state.capacity * slotH;
  const slotY = (i) => bottom - (i + 1) * slotH;

  const tower = (key, label, stack, left) => {
    const { top, items } = stack ?? { top: null, items: [] };
    return {
      key, label, top, x: left + m.chipW, y: towerTop, h: state.capacity * slotH,
      created: Boolean(stack),
      size: items.filter(Boolean).length,
      slots: Array.from({ length: state.capacity }, (_, i) => ({
        i, y: slotY(i), isTop: i === top, pending: i < items.length && !items[i],
      })),
      // top = -1 points just below the bottom slot
      chip: top === null ? null : { x: left, y: top >= 0 ? slotY(top) + slotH / 2 : bottom + FLOOR_H / 2, value: top },
    };
  };

  const towers = [tower('main', twoStacks ? 'Stack s' : 'Stack', state.main, m.padX)];
  if (twoStacks) towers.push(tower('aux', 'aux', state.aux, m.padX + blockW + m.gapX));

  const elements = [];
  towers.forEach((t) => {
    (state[t.key]?.items ?? []).forEach((el, i) => {
      if (el) elements.push({ ...el, where: t.key, index: i, isTop: i === t.top, x: t.x, y: slotY(i) });
    });
  });

  // Variables: centred over the diagram (over the slots when there is one stack).
  const { held } = state;
  const handGap = 10;
  const centre = twoStacks ? width / 2 : towers[0].x + m.slotW / 2;
  const handX = (i) => centre - (held.length * m.slotW + (held.length - 1) * handGap) / 2 + i * (m.slotW + handGap);
  held.forEach((el, i) => elements.push({ id: el.id, value: el.value, where: 'held', x: handX(i), y: PAD_Y + LABEL_H }));

  return {
    width, height: bottom + FLOOR_H + PAD_Y, slotH, slotW: m.slotW, towers, elements,
    hand: state.hand
      ? { centre, middle: PAD_Y + (LABEL_H + slotH) / 2, labels: held.map((el, i) => ({ name: el.name, x: handX(i) + m.slotW / 2, y: PAD_Y })) }
      : null,
  };
}

/* The state in words, for screen readers. */
export function describeStack(state) {
  const part = (name, s) => `${name}: top = ${s.top}, ${s.items.length ? `top to bottom ${[...s.items].reverse().map((el) => (el ? el.value : 'slot not filled yet')).join(', ')}` : 'empty'}.`;
  const held = state.held.map((h) => `${h.name} = ${h.value}`).join(', ');
  return `Capacity ${state.capacity}. ${part('Stack', state.main)}${state.aux ? ` ${part('Auxiliary stack', state.aux)}` : ''}${held ? ` In variables: ${held}.` : ''}`;
}
