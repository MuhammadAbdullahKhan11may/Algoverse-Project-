/*
 * Vertex positions. x and y run from 0 to 1 across the drawing area, so they fit every screen
 * size and a vertex can never be outside. The canvas turns them into pixels.
 */
const ASPECT = 1.7; // typical width / height of the drawing area
const clamp = (n) => Math.min(1, Math.max(0, n));

export const place = (vertex, x, y) => ({ ...vertex, x: clamp(x), y: clamp(y) });

/* On an ellipse no straight edge can run through a third vertex. */
export function inCircle(vertices) {
  if (vertices.length === 1) return [place(vertices[0], 0.5, 0.5)];
  return vertices.map((v, i) => {
    const angle = (2 * Math.PI * i) / vertices.length - Math.PI / 2;
    return place(v, 0.5 + 0.46 * Math.cos(angle), 0.5 + 0.48 * Math.sin(angle));
  });
}

function distanceToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / length) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/* The grid point with the most room around it, away from vertices and edges. */
export function freeSpot({ vertices, edges }) {
  const scaled = (v) => ({ x: v.x * ASPECT, y: v.y });
  const at = new Map(vertices.map((v) => [v.id, scaled(v)]));
  let best = { x: 0.5, y: 0.5, room: -1 };
  for (let row = 0; row <= 8; row += 1) {
    for (let col = 0; col <= 12; col += 1) {
      const spot = { x: col / 12, y: row / 8 };
      const p = scaled(spot);
      const room = Math.min(
        9,
        ...[...at.values()].map((v) => Math.hypot(p.x - v.x, p.y - v.y)),
        ...edges.map((e) => 1.6 * distanceToSegment(p, at.get(e.from), at.get(e.to))),
      );
      if (room > best.room + 1e-9) best = { ...spot, room };
    }
  }
  return { x: best.x, y: best.y };
}
