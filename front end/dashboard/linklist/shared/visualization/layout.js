/*
 * Lays out one execution state of a linked list: node positions, link arrows,
 * pointer labels and the null marker, all in pixels. Pure function, no DOM.
 *
 * Rows come from the state (`rows: [{ label, starts: [nodeId] }]`, default: one row
 * from head). Each start begins a segment that follows next pointers until null, a
 * node already placed, or another segment's start. Nodes no row reaches (a new node
 * before it is linked, a node being unlinked or moved between lists) go to a final
 * "detached" row, under the column given by `state.place` or under the node they point
 * to. Arrows are drawn from every node's real next pointer, wherever its target is, so
 * temporary states (two nodes pointing at the same node, a node pointing back to another
 * row) are shown exactly as they are in memory.
 *
 * Doubly linked lists (state.doubly): nodes are [prev | data | next]; next arrows run along
 * the upper half to the target's left edge, prev arrows along the lower half back to the
 * target's right edge, again from every node's real prev pointer. state.nullAt === 'start'
 * (backward traversal) puts the null marker before head, where a backward walk ends.
 *
 * Circular lists (state.circular): the link from the last node of a drawn ring back to its
 * first node is the ring's closing link. It is routed through a lane below the nodes, from
 * the last next field to the first node's bottom edge, and labelled with where it leads
 * (ringLabels). A node that points to itself gets the same loop. Which links close a ring is
 * read from the nodes' real next pointers, so a ring that is open in the middle of a pointer
 * procedure is drawn open. (Any other link that runs backwards in a row uses the lane too,
 * without the closing link's colour and label.)
 *
 * Circular doubly lists draw both: the prev link from a ring's first node to its last one has a
 * second lane below the first, leaves from the prev field and comes in at the last node's right
 * edge (where every prev arrow arrives), so the two closing links never cross. Their labels
 * start with the field they belong to ("next: back to 10", "prev: back to 50").
 */

export const METRICS = {
  regular: { nodeW: 82, dataW: 52, nodeH: 46, gap: 40, nullGap: 20, segGap: 30, chipH: 22, padX: 18, padY: 10, labelH: 20, posH: 22, rowGap: 14, ringH: 28 },
  compact: { nodeW: 68, dataW: 42, nodeH: 42, gap: 28, segGap: 22, chipH: 21, padX: 12, padY: 8, labelH: 20, posH: 20, rowGap: 12, ringH: 26 },
  doubly: { nodeW: 88, prevW: 22, dataW: 44, nodeH: 48, gap: 30, segGap: 26, chipH: 22, padX: 18, padY: 10, labelH: 20, posH: 22, rowGap: 14, ringH: 50, laneGap: 22 },
  doublyCompact: { nodeW: 80, prevW: 20, dataW: 40, nodeH: 44, gap: 26, segGap: 20, chipH: 21, padX: 12, padY: 8, labelH: 20, posH: 20, rowGap: 12, ringH: 46, laneGap: 20 },
};

const NULL_W = 46; // width of the null marker

/* Pointer variables that are drawn at the null marker when they are null. */
const NULL_SHOWN = new Set(['head', 'cur', 'end', 'tail']);

export function layoutList(state, m) {
  const byId = new Map(state.nodes.map((n) => [n.id, n]));
  const rows = (state.rows?.length ? state.rows : [{ label: null, starts: [state.pointers.find((p) => p.name === 'head')?.node ?? null] }])
    .map((r) => ({ label: r.label, starts: r.starts.filter((id) => id && byId.has(id)) }));
  const reserved = new Set(rows.flatMap((r) => r.starts));
  const placed = new Map(); // id -> { row, col }
  const rowInfo = [];

  rows.forEach((row, r) => {
    let col = 0;
    const segments = [];
    row.starts.forEach((start) => {
      if (placed.has(start)) return;
      if (segments.length) col += m.segGap / (m.nodeW + m.gap);
      const ids = [];
      for (let id = start; id && !placed.has(id) && (id === start || !reserved.has(id)); id = byId.get(id).next) {
        placed.set(id, { row: r, col });
        ids.push(id);
        col += 1;
      }
      segments.push(ids);
    });
    rowInfo.push({ label: row.label, cols: col, segments });
  });

  // Detached nodes: chains among the unplaced nodes, each under its hint column.
  const rest = state.nodes.filter((n) => !placed.has(n.id));
  if (rest.length) {
    const r = rowInfo.length;
    const restIds = new Set(rest.map((n) => n.id));
    const hasPred = new Set(rest.filter((n) => n.next !== n.id).map((n) => n.next).filter((id) => restIds.has(id)));
    const starts = rest.filter((n) => !hasPred.has(n.id));
    if (!starts.length) starts.push(rest[0]); // a cycle among detached nodes (not produced by any operation)
    let cursor = 0;
    const segments = [];
    starts.forEach((s) => {
      const hint = state.place?.[s.id];
      const target = s.next && placed.get(s.next);
      let col = hint ?? (target ? Math.max(target.col - 0.5, 0) : cursor);
      col = Math.max(col, cursor);
      const ids = [];
      for (let id = s.id; id && restIds.has(id) && !placed.has(id); id = byId.get(id).next) {
        placed.set(id, { row: r, col });
        ids.push(id);
        col += 1;
      }
      cursor = col;
      segments.push(ids);
    });
    rowInfo.push({ label: 'detached', cols: cursor, segments, detached: true });
  }
  if (!rowInfo.length) rowInfo.push({ label: null, cols: 0, segments: [] });

  // Null marker on the first row for null pointers that mean "end of the list"
  // (before head instead of after the last node when a backward walk ends there).
  const nullPointers = state.hideNullPointers ? [] : state.pointers.filter((p) => p.node === null && NULL_SHOWN.has(p.name) && (p.name !== 'tail' || state.doubly || state.circular));
  const atStart = state.nullAt === 'start';
  const nullCol = rowInfo[0].cols;
  const showNull = atStart || nullPointers.length > 0 || state.nodes.length === 0;
  const lead = atStart ? NULL_W + m.gap : 0;

  // Pointer labels per node (stacked above it).
  const chipsAt = new Map();
  state.pointers.forEach((p) => {
    if (p.node === null) return;
    if (!placed.has(p.node)) return;
    if (!chipsAt.has(p.node)) chipsAt.set(p.node, []);
    chipsAt.get(p.node).push(p.name);
  });
  if (showNull) chipsAt.set('null', nullPointers.map((p) => p.name));

  // Circular: the last node of a drawn ring whose next really is the ring's first node.
  const closes = new Set();
  const closesBack = new Set(); // doubly: the first node of a drawn ring whose prev is the ring's last node
  if (state.circular) {
    rowInfo.forEach((info) => info.segments.forEach((ids) => {
      const last = ids[ids.length - 1];
      if (last && byId.get(last).next === ids[0]) closes.add(last);
      if (last && state.doubly && byId.get(ids[0]).prev === last) closesBack.add(ids[0]);
    }));
  }

  // Row geometry.
  const pitch = m.nodeW + m.gap;
  let y = m.padY;
  const rowY = rowInfo.map((info, r) => {
    const ids = [...placed].filter(([, at]) => at.row === r).map(([id]) => id);
    if (r === 0 && showNull) ids.push('null');
    const chips = Math.max(1, ...ids.map((id) => chipsAt.get(id)?.length ?? 0));
    const top = y;
    const labelH = info.label ? m.labelH : 0;
    const nodeY = top + labelH + chips * m.chipH + 8;
    const posH = r === 0 && state.positions ? m.posH : 4;
    // The lane is kept on every list row, so the diagram does not jump while a ring is open.
    const ringH = state.circular && (!info.detached || info.segments.some((s) => closes.has(s[s.length - 1]))) ? m.ringH : 0;
    y = nodeY + m.nodeH + posH + ringH + m.rowGap;
    return { top, nodeY, chipsTop: top + labelH, lane: nodeY + m.nodeH + posH + 13 };
  });
  const height = y - m.rowGap + m.padY;

  const xOf = (col) => m.padX + lead + col * pitch;
  const nodes = state.nodes.map((n) => {
    const at = placed.get(n.id);
    return { ...n, row: at.row, col: at.col, x: xOf(at.col), y: rowY[at.row].nodeY };
  });
  const nodeAt = new Map(nodes.map((n) => [n.id, n]));

  // The null marker after the last node takes only its own width, not a whole column. With `nullGap`
  // it also stands closer to that node, so that five nodes and the marker fit the desktop diagram.
  const nullX = atStart ? m.padX : xOf(nullCol) - (nullCol ? m.gap - (m.nullGap ?? m.gap) : 0);
  const maxCols = Math.max(...rowInfo.map((info) => info.cols));
  const width = Math.ceil(lead + m.padX * 2 + Math.max(maxCols, 1) * pitch - m.gap);

  // Arrows: every next pointer, from the next field to the target's left edge.
  const nextY = state.doubly ? m.nodeH * 0.34 : m.nodeH / 2;
  const nextX = ((m.prevW ?? 0) + m.dataW + m.nodeW) / 2; // centre of the next field
  const both = state.doubly && state.circular;
  const arrows = [];
  const ringLabels = [];
  nodes.forEach((n) => {
    if (!n.next) return;
    const t = nodeAt.get(n.next);
    if (state.circular && t.row === n.row && t.x <= n.x) {
      const x1 = n.x + nextX;
      const x2 = t.x + (both ? m.prevW + 6 : 9);
      const lane = rowY[n.row].lane;
      const c = 8; // corner radius
      arrows.push({
        from: n.id, to: t.id, lane: true, ring: closes.has(n.id),
        d: `M ${x1} ${n.y + m.nodeH} L ${x1} ${lane - c} Q ${x1} ${lane} ${x1 - c} ${lane} L ${x2 + c} ${lane} Q ${x2} ${lane} ${x2} ${lane - c} L ${x2} ${t.y + m.nodeH}`,
      });
      if (!closes.has(n.id)) return;
      const text = `${both ? 'next: ' : ''}back to ${t.data}`;
      const inset = both ? 70 : 62;
      const span = x1 - x2;
      if (n.id === t.id) {
        if (!both && rowInfo[n.row].segments.length === 1) ringLabels.push({ key: `${n.id}-self`, x: x1 + 40, y: lane, text: 'to itself' });
      } else if (span > 4 * m.nodeW) {
        // A long ring may be wider than the stage: label the link where it leaves and where it arrives.
        ringLabels.push({ key: `${n.id}-out`, x: x1 - inset, y: lane, text }, { key: `${n.id}-in`, x: x2 + inset, y: lane, text: `${both ? 'next: ' : ''}from ${n.data}` });
        for (let x = x2 + 5 * pitch; x < x1 - 3 * pitch; x += 4 * pitch) ringLabels.push({ key: `${n.id}-${x}`, x, y: lane, text: `← ${text}` });
      } else ringLabels.push({ key: `${n.id}-mid`, x: (x1 + x2) / 2, y: lane, text });
      return;
    }
    const x1 = n.x + m.nodeW - 4;
    const y1 = n.y + nextY;
    const x2 = t.x;
    const y2 = t.y + nextY;
    let d;
    if (t.row === n.row && x2 > x1) {
      const k = (x2 - x1) / 3;
      d = `M ${x1} ${y1} C ${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`;
    } else if (state.circular && t.row < n.row) {
      // A detached node below pointing into a ring above: straight up into the node's bottom edge.
      const sx = n.x + nextX;
      const ex = t.x + m.dataW - 9;
      const y0 = t.y + m.nodeH;
      const bend = Math.min(46, (n.y - y0) / 2);
      d = `M ${sx} ${n.y} C ${sx} ${n.y - bend} ${ex} ${y0 + bend} ${ex} ${y0}`;
    } else if (state.circular && t.row > n.row && t.x + m.nodeW + 20 < n.x + m.dataW) {
      // Far back to a node in a row below: down, then in from the right.
      const sx = n.x + nextX;
      const ey = t.y + m.nodeH * 0.78;
      d = `M ${sx} ${n.y + m.nodeH} C ${sx} ${ey} ${t.x + m.nodeW + 60} ${ey} ${t.x + m.nodeW} ${ey}`;
    } else if (t.row === n.row) {
      const dip = m.nodeH * 0.95;
      d = `M ${x1} ${y1} C ${x1 + 34} ${y1 + dip} ${x2 - 34} ${y2 + dip} ${x2} ${y2}`;
    } else {
      const bend = Math.max(30, Math.min(70, Math.abs(x2 - x1) / 2));
      d = `M ${x1} ${y1} C ${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
    }
    arrows.push({ from: n.id, to: t.id, d });
  });

  // Doubly: every prev pointer, from the prev field back to the target's right edge.
  const prevArrows = [];
  if (state.doubly) {
    const prevY = m.nodeH * 0.68;
    nodes.forEach((n) => {
      if (!n.prev) return;
      const t = nodeAt.get(n.prev);
      const x1 = n.x + 4;
      const y1 = n.y + prevY;
      const x2 = t.x + m.nodeW;
      const y2 = t.y + prevY;
      let d;
      if (both && t.row === n.row && t.x >= n.x) {
        // Down to the second lane, right past the target, up and into its right edge.
        const sx = n.x + m.prevW / 2;
        const lane = rowY[n.row].lane + m.laneGap;
        const c = 8;
        const ex = x2 + Math.min(14, m.padX - 3);
        prevArrows.push({
          from: n.id, to: t.id, lane: true, ring: closesBack.has(n.id),
          d: `M ${sx} ${n.y + m.nodeH} L ${sx} ${lane - c} Q ${sx} ${lane} ${sx + c} ${lane} L ${ex - c} ${lane} Q ${ex} ${lane} ${ex} ${lane - c} L ${ex} ${y2 + c} Q ${ex} ${y2} ${ex - c} ${y2} L ${x2} ${y2}`,
        });
        if (!closesBack.has(n.id)) return;
        const text = `prev: back to ${t.data}`;
        if (n.id === t.id) {
          if (rowInfo[n.row].segments.length === 1) ringLabels.push({ key: `${n.id}-self`, x: ex + 8, y: lane - m.laneGap / 2, text: 'next and prev: itself', start: true });
        } else if (ex - sx > 4 * m.nodeW) {
          ringLabels.push({ key: `${n.id}-pout`, x: sx + 74, y: lane, text, back: true }, { key: `${n.id}-pin`, x: ex - 70, y: lane, text: `prev: from ${n.data}`, back: true });
          for (let x = sx + 5 * pitch; x < ex - 3 * pitch; x += 4 * pitch) ringLabels.push({ key: `${n.id}-p${x}`, x, y: lane, text: `${text} →`, back: true });
        } else ringLabels.push({ key: `${n.id}-pmid`, x: (sx + ex) / 2, y: lane, text, back: true });
        return;
      }
      if (both && t.row < n.row) {
        // A detached node below pointing back into a ring above: straight up, beside its next arrow.
        const sx = n.x + m.prevW / 2;
        const ex = t.x + m.prevW + m.dataW - 6;
        const y0 = t.y + m.nodeH;
        const bend = Math.min(46, (n.y - y0) / 2);
        d = `M ${sx} ${n.y} C ${sx} ${n.y - bend} ${ex} ${y0 + bend} ${ex} ${y0}`;
      } else if (t.row === n.row && x2 < x1) {
        const k = (x1 - x2) / 3;
        d = `M ${x1} ${y1} C ${x1 - k} ${y1} ${x2 + k} ${y2} ${x2} ${y2}`;
      } else if (t.row === n.row) {
        const dip = m.nodeH * 0.85;
        d = `M ${x1} ${y1} C ${x1 - 34} ${y1 + dip} ${x2 + 34} ${y2 + dip} ${x2} ${y2}`;
      } else {
        const bend = Math.max(30, Math.min(70, Math.abs(x2 - x1) / 2));
        d = `M ${x1} ${y1} C ${x1 - bend} ${y1} ${x2 + bend} ${y2} ${x2} ${y2}`;
      }
      prevArrows.push({ from: n.id, to: t.id, d });
    });
  }

  const chips = [];
  chipsAt.forEach((names, id) => {
    const base = id === 'null'
      ? { x: nullX + NULL_W / 2, y: rowY[0].nodeY, row: 0 } // centre of the null marker
      : { x: nodeAt.get(id).x + m.nodeW / 2, y: nodeAt.get(id).y, row: nodeAt.get(id).row };
    names.forEach((name, k) => {
      chips.push({ name, target: id, x: base.x, y: base.y - 8 - (names.length - k) * m.chipH });
    });
  });

  return {
    // A one-node ring's label stands beside its loops.
    width: Math.max(width, ...ringLabels.filter((l) => l.start).map((l) => Math.ceil(l.x + 170)), showNull ? Math.ceil(nullX + NULL_W + m.padX) : 0),
    height,
    nodes,
    arrows,
    prevArrows,
    ringLabels,
    chips,
    rows: rowInfo.map((info, r) => ({ label: info.label, detached: info.detached ?? false, y: rowY[r].top, x: m.padX })),
    nullMarker: showNull ? { x: nullX, y: rowY[0].nodeY, w: NULL_W } : null,
    positions: state.positions ? (rowInfo[0].segments[0] ?? []).map((id, i) => ({ id, i, x: nodeAt.get(id).x + (m.prevW ?? 0) + m.dataW / 2, y: nodeAt.get(id).y + m.nodeH + 4 })) : [],
  };
}

/* Horizontal extent of the nodes with the given ids, for follow-scrolling. */
export function spanOf(layout, ids, m) {
  const xs = layout.nodes.filter((n) => ids.includes(n.id)).map((n) => n.x);
  if (!xs.length) return null;
  return { left: Math.min(...xs) - 10, right: Math.max(...xs) + m.nodeW + 10 };
}
