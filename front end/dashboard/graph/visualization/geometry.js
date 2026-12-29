/* Pixel geometry of the graphical view: node centres, edge paths and weight labels, computed from the graph. */
export const METRICS = {
  regular: { r: 19, pad: 28, height: 340, bend: 21 },
  compact: { r: 19, pad: 26, height: 340, bend: 20 },
};

/* Between a position from 0 to 1 and pixels. The padding keeps whole nodes inside the area. */
export const toPixels = (v, { width, height, pad }) => ({ x: pad + v.x * (width - 2 * pad), y: pad + v.y * (height - 2 * pad) });
export const toPosition = (p, { width, height, pad }) => ({ x: (p.x - pad) / (width - 2 * pad), y: (p.y - pad) / (height - 2 * pad) });

const towards = (a, b, distance) => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: a.x + ((b.x - a.x) / d) * distance, y: a.y + ((b.y - a.y) / d) * distance };
};
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const round = (n) => Math.round(n * 100) / 100;

const LABEL_SPOTS = [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75];

/* The first spot along the edge where the label touches no node, no other label and no border, or else the roomiest one. */
function labelSpot(pointAt, size, nodes, taken, { r, width, height }) {
  let best = null;
  for (const t of LABEL_SPOTS) {
    const p = pointAt(t);
    const room = Math.min(
      p.x - size.w / 2, width - p.x - size.w / 2, p.y - size.h / 2, height - p.y - size.h / 2,
      ...nodes.map((n) => Math.hypot(p.x - n.x, p.y - n.y) - r - size.w / 2),
      ...taken.map((l) => Math.max(Math.abs(p.x - l.x) - (size.w + l.w) / 2, Math.abs(p.y - l.y) - (size.h + l.h) / 2)),
    );
    if (room >= 2) return p;
    if (!best || room > best.room) best = { ...p, room };
  }
  return { x: best.x, y: best.y };
}

/* How far the edge has to bend: 0 is straight. A line through a third vertex would look like two edges. */
const BENDS = [0, 1, -1, 2, -2, 3, -3, 4.5, -4.5];
const OPPOSITE_BENDS = [1, 2, 3, 4.5]; // two opposite edges bend to different sides, so both stay visible

function curveOf(a, b, bend) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const middle = mix(a, b, 0.5);
  return { x: middle.x + ((b.y - a.y) / length) * bend * 2, y: middle.y - ((b.x - a.x) / length) * bend * 2 };
}

function chooseControl(a, b, bends, nodes, { r, bend, width, height }) {
  const others = nodes.filter((n) => n !== a && n !== b);
  let best = null;
  for (const factor of bends) {
    const control = curveOf(a, b, factor * bend);
    let room = Infinity;
    for (let i = 1; i < 24; i += 1) {
      const p = mix(mix(a, control, i / 24), mix(control, b, i / 24), i / 24);
      room = Math.min(room, p.x, width - p.x, p.y, height - p.y, ...others.map((n) => Math.hypot(p.x - n.x, p.y - n.y) - r));
    }
    if (room >= 5) return { control, curved: factor !== 0 };
    if (!best || room > best.room) best = { control, curved: factor !== 0, room };
  }
  return best;
}

/* Closest distance of two vertices, so that the edge between them stays visible. */
export const minDistance = ({ r }) => 2 * r + 16;

/* Where the badge of an execution step stands: the first side of the vertex that is inside the area and has no edge. */
export function badgeSpot(node, edges, text, { r, width, height }) {
  const w = text.length * 6.8;
  const sides = [
    { x: 0, y: r + 13, anchor: 'middle', to: [0, 1] }, { x: 0, y: -r - 6, anchor: 'middle', to: [0, -1] },
    { x: r + 6, y: 4, anchor: 'start', to: [1, 0] }, { x: -r - 6, y: 4, anchor: 'end', to: [-1, 0] },
  ];
  const directions = edges.filter((e) => e.d && (e.a === node || e.b === node)).map((e) => {
    const other = e.a === node ? e.b : e.a;
    const length = Math.hypot(other.x - node.x, other.y - node.y) || 1;
    return [(other.x - node.x) / length, (other.y - node.y) / length];
  });
  const crowded = ({ to }) => Math.max(-1, ...directions.map(([x, y]) => x * to[0] + y * to[1]));
  const inside = (s) => {
    const left = node.x + s.x - (s.anchor === 'middle' ? w / 2 : s.anchor === 'end' ? w : 0);
    return left >= 2 && left + w <= width - 2 && node.y + s.y - 9 >= 1 && node.y + s.y <= height - 2;
  };
  const possible = sides.filter(inside);
  return possible.find((s) => crowded(s) < 0.82) ?? possible.sort((a, b) => crowded(a) - crowded(b))[0] ?? sides[0];
}

export function drawGraph(graph, area) {
  const { r } = area;
  const nodes = graph.vertices.map((v) => ({ ...v, ...toPixels(v, area) }));
  const at = new Map(nodes.map((n) => [n.id, n]));
  const oneWay = new Set(graph.edges.map((e) => `${e.from}>${e.to}`));
  const taken = [];
  const edges = graph.edges.map((e) => {
    const a = at.get(e.from);
    const b = at.get(e.to);
    const opposite = graph.directed && oneWay.has(`${e.to}>${e.from}`);
    const { control, curved } = chooseControl(a, b, opposite ? OPPOSITE_BENDS : BENDS, nodes, area);
    const start = towards(a, control, r);
    const end = towards(b, control, r + (graph.directed ? 2 : 0));
    const pointAt = (t) => mix(mix(start, control, t), mix(control, end, t), t);
    const xy = (p) => `${round(p.x)} ${round(p.y)}`;
    const edge = { ...e, a, b, d: curved ? `M ${xy(start)} Q ${xy(control)} ${xy(end)}` : `M ${xy(start)} L ${xy(end)}` };
    // Nodes can only overlap when a layout made on a large screen is shown on a small one.
    if (Math.hypot(b.x - a.x, b.y - a.y) <= 2 * r + 2) return { ...edge, d: null };
    if (graph.weighted) {
      const size = { w: String(e.weight).length * 8.4 + 12, h: 22 };
      edge.label = { ...labelSpot(pointAt, size, nodes, taken, area), ...size, text: String(e.weight) };
      taken.push(edge.label);
    }
    return edge;
  });
  return { nodes, edges };
}
