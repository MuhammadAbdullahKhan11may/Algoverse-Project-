import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { cancelFrame, frame, motionValue } from 'framer-motion';

/*
 * Keeps arrows on their nodes while the nodes move.
 *
 * Nodes and arrows used to be separate animations. An arrow that was new in a step was drawn
 * at its final place at once, and the others took their own way there, so arrows left their
 * nodes until every animation had ended. Now only the nodes are animated. On every frame, each
 * arrow is its final path with the two ends moved along with the nodes they belong to.
 */

/*
 * A path from the layout whose start is moved by (sx, sy) and end by (ex, ey). The first half of
 * the points of a curve or line follows the start and the rest the end; in a longer path (a
 * circular list's lane) the first four points, down to and around the first corner, do.
 */
export function moveEnds(d, sx, sy, ex, ey) {
  if (!sx && !sy && !ex && !ey) return d;
  const count = d.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi).length / 2;
  const first = count <= 4 ? count / 2 : 4;
  let k = 0;
  return d.replace(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi, (n) => {
    const atStart = Math.floor(k / 2) < first;
    const vertical = k % 2 === 1;
    k += 1;
    return String(+n + (vertical ? (atStart ? sy : ey) : (atStart ? sx : ex)));
  });
}

/*
 * nodes: [{ key, x, y }]; a node that appears starts `rise` pixels higher.
 * links: [{ key, d, from, to }], from and to being node keys; one without d is an HTML label
 * that follows `from`.
 * Returns at(key) → { x, y } motion values for the node's style, ref(key) for each link's
 * element, and prune() for when leaving nodes are gone.
 */
export function useAttachedLinks(nodes, links, rise) {
  const live = useRef(new Map()); // node key → motion values, also while the node fades out
  const parts = useRef(new Map()); // link key → what draw() needs
  const elements = useRef(new Map());
  const refs = useRef(new Map());
  const current = useRef(nodes);
  const started = useRef(false);

  const draw = useCallback(() => {
    parts.current.forEach(({ d, from, to }, key) => {
      const el = elements.current.get(key);
      if (!el) return;
      const sx = from.at.x.get() - from.x;
      const sy = from.at.y.get() - from.y;
      if (d) el.setAttribute('d', moveEnds(d, sx, sy, to.at.x.get() - to.x, to.at.y.get() - to.y));
      else el.style.translate = `${sx}px ${sy}px`;
    });
  }, []);

  current.current = nodes; // before prune() can run, so it never drops a node that has just come back
  nodes.forEach((n) => {
    if (live.current.has(n.key)) return;
    const at = { x: motionValue(n.x), y: motionValue(n.y - (started.current ? rise : 0)) };
    // Values change before the frame is rendered, so nodes and arrows are painted together.
    const redraw = () => frame.render(draw);
    at.x.on('change', redraw);
    at.y.on('change', redraw);
    live.current.set(n.key, at);
  });

  useLayoutEffect(() => {
    started.current = true;
    const byKey = new Map(nodes.map((n) => [n.key, { x: n.x, y: n.y, at: live.current.get(n.key) }]));
    // A link that is fading out keeps its last entry and still follows its nodes.
    parts.current.forEach((_, key) => { if (!elements.current.has(key)) parts.current.delete(key); });
    links.forEach((l) => {
      const from = byKey.get(l.from);
      parts.current.set(l.key, { d: l.d, from, to: byKey.get(l.to) ?? from });
    });
    draw();
  });

  useEffect(() => () => cancelFrame(draw), [draw]);

  return {
    at: (key) => live.current.get(key),
    ref: (key) => {
      if (!refs.current.has(key)) {
        refs.current.set(key, (el) => { if (el) elements.current.set(key, el); else elements.current.delete(key); });
      }
      return refs.current.get(key);
    },
    prune: () => {
      const keep = new Set(current.current.map((n) => n.key));
      live.current.forEach((_, key) => { if (!keep.has(key)) live.current.delete(key); });
    },
  };
}
