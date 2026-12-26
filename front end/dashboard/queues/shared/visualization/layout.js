/*
 * Turns one execution state into coordinates: every queue as a row of array slots with
 * FRONT above and REAR below, auxiliary queues underneath, and on top the elements that are
 * held in a variable. Rows wrap when the capacity does not fit, so nothing is cut off on a
 * phone. No drawing here, so it can be tested without a browser.
 *
 * It only reads the snapshot ({ front, rear, size, slots, unusable, ring, wrapped }), never the
 * rules of the queue type. `priorities` makes the slots taller, `best` names the element with the
 * highest priority. `ring` adds an arrow from the last slot back to slot 0;
 * with `bothEnds` it can be taken in both directions. An element keeps its id while it moves between queues and variables,
 * which is what lets the canvas animate the move.
 */
export const METRICS = {
  regular: { padX: 18, minSlot: 46, maxSlot: 62, slotH: 42, tagH: 22, indexH: 17, gap: 5 },
  compact: { padX: 8, minSlot: 42, maxSlot: 54, slotH: 34, tagH: 19, indexH: 15, gap: 4 },
};
const PAD_Y = 12;
const TITLE_H = 24;
const HAND_LABEL_H = 18;
const QUEUE_GAP = 12;
const RING = { padX: 8, reach: 9, height: 28, label: 92, backLabel: 108 }; // label, backLabel: half the width kept free for the modulo text

const PRIORITY_H = { regular: 22, compact: 24 }; // extra slot height for the priority and the insertion order

export function layoutQueues(state, stageWidth, metrics) {
  const { capacity, queues, held } = state;
  const extra = queues.some((queue) => queue.priorities) ? PRIORITY_H[metrics === METRICS.compact ? 'compact' : 'regular'] : 0;
  const m = { ...metrics, slotH: metrics.slotH + extra };
  const ring = queues.some((queue) => queue.ring);
  const padX = m.padX + (ring ? RING.padX : 0);
  const usable = stageWidth - 2 * padX;
  let columns = Math.min(capacity, Math.floor(usable / m.minSlot));
  if (columns < capacity && columns > 5) columns = columns >= 10 ? 10 : 5; // rows of 5 or 10 keep indexes easy to read
  const pitch = Math.min(m.maxSlot, Math.floor(usable / Math.max(columns, 2)));
  const slotW = pitch - m.gap;
  const left = Math.max(padX, Math.round((stageWidth - columns * pitch + m.gap) / 2));
  const rowH = m.tagH * 2 + m.slotH + m.indexH;
  const rows = Math.ceil(capacity / columns);
  const handH = state.hand ? HAND_LABEL_H + m.slotH + 14 : 0;

  let y = PAD_Y + handH;
  const blocks = queues.map((queue) => {
    const top = y + TITLE_H;
    const at = (i) => ({ x: left + (i % columns) * pitch, y: top + Math.floor(i / columns) * rowH + m.tagH });
    const tag = (i) => (i < 0 ? null : { index: i, x: at(i).x + slotW / 2, slotY: at(i).y });
    const slots = queue.slots.map((el, i) => ({ i, ...at(i), unusable: queue.unusable.includes(i), pending: Boolean(state.pending) && queue.key === 'q' && i === (state.gap ?? queue.rear) && !el, freed: queue.key === 'q' && state.freed === i }));
    const block = { key: queue.key, label: queue.label, created: queue.created, size: queue.size, front: queue.front, rear: queue.rear, bothEnds: Boolean(queue.bothEnds), activeEnd: queue.key === 'q' ? state.activeEnd ?? null : null, titleY: y, slots, frontTag: tag(queue.front), rearTag: tag(queue.rear) };
    y = top + rows * rowH + QUEUE_GAP;
    if (queue.ring) {
      block.ring = ringPath(at(capacity - 1), at(0), { slotW, slotH: m.slotH, bottom: top + rows * rowH + 14, stageWidth, half: block.bothEnds ? RING.backLabel : RING.label });
      block.wrapped = queue.wrapped ?? (queue.key === 'q' ? state.wrap ?? null : null);
      y += RING.height;
    }
    return block;
  });

  const elements = [];
  queues.forEach((queue, k) => queue.slots.forEach((el, i) => {
    if (el) elements.push({ id: el.id, value: el.value, ...rank(el), best: queue.best === el.id, where: queue.key, index: i, x: blocks[k].slots[i].x, y: blocks[k].slots[i].y });
  }));

  // Variables stand side by side, centred, far enough apart for their names.
  const handPitch = Math.max(slotW + 14, 84);
  const handX = (i) => stageWidth / 2 - ((held.length - 1) * handPitch) / 2 + i * handPitch - slotW / 2;
  held.forEach((el, i) => elements.push({ id: el.id, value: el.value, ...rank(el), where: 'held', x: handX(i), y: PAD_Y + HAND_LABEL_H }));

  return {
    height: y - QUEUE_GAP + PAD_Y, left, columns, rows, slotW, slotH: m.slotH, tagH: m.tagH, blocks, elements,
    hand: state.hand
      ? { centre: stageWidth / 2, middle: PAD_Y + (HAND_LABEL_H + m.slotH) / 2, labels: held.map((el, i) => ({ name: el.name, x: handX(i) + slotW / 2, y: PAD_Y })) }
      : null,
  };
}

const rank = ({ priority, insertionOrder }) => (priority === undefined ? {} : { priority, insertionOrder });

/* From the right side of the last slot, below the row, to the left side of slot 0. */
function ringPath(last, first, { slotW, slotH, bottom, stageWidth, half }) {
  const right = last.x + slotW + RING.reach;
  const leftX = first.x - RING.reach;
  const mid = (slot) => slot.y + slotH / 2;
  return {
    right, leftX, bottom,
    line: `M ${last.x + slotW} ${mid(last)} H ${right} V ${bottom} H ${leftX} V ${mid(first)} H ${first.x - 2}`,
    head: `M ${first.x - 6} ${mid(first) - 4} L ${first.x - 1} ${mid(first)} L ${first.x - 6} ${mid(first) + 4} Z`,
    back: `M ${last.x + slotW + 6} ${mid(last) - 4} L ${last.x + slotW + 1} ${mid(last)} L ${last.x + slotW + 6} ${mid(last) + 4} Z`, // backwards, into the last slot
    labelX: Math.min(Math.max((right + leftX) / 2, half), stageWidth - half),
  };
}

/* "REAR: (7 + 1) % 8 = 0", or backwards "FRONT: (0 - 1 + 8) % 8 = 7" */
export const wrapText = (end, capacity) => {
  const [name, back] = end.split('-');
  return `${name === 'i' ? 'i' : name.toUpperCase()}: ${back ? `(0 - 1 + ${capacity}) % ${capacity} = ${capacity - 1}` : `(${capacity - 1} + 1) % ${capacity} = 0`}`;
};

/* The elements from FRONT to REAR, going around a ring. A reserved slot that is not filled yet gives null. */
export const inOrder = ({ front, size, slots }) => Array.from({ length: size }, (_, k) => slots[(front + k) % slots.length]);

/* The state in words, for screen readers. */
export function describeQueues(state) {
  const part = (s) => `${s.label}: ${s.size ? `front = ${s.front}, rear = ${s.rear}, slots in use: ${s.slots.map((el, i) => (el ? `${i} holds ${el.value}${el.priority === undefined ? '' : ` with priority ${el.priority}, inserted as number ${el.insertionOrder}`}` : null)).filter(Boolean).join(', ')}` : 'empty, front = -1, rear = -1'}.`;
  const held = state.held.map((h) => `${h.name} = ${h.value}`).join(', ');
  return `Capacity ${state.capacity}. ${state.queues.filter((s) => s.created).map(part).join(' ')}${held ? ` In variables: ${held}.` : ''}${state.pending ? (state.gap === undefined ? ' The new slot is not filled yet.' : ` Slot ${state.gap} is open.`) : ''}${state.queues.map((s) => s.wrapped ?? (s.key === 'q' ? state.wrap : null)).filter(Boolean).map((end) => ` Wrapped around, ${wrapText(end, state.capacity)}.`).join('')}`;
}
