import { incoming, mark, namesOf, outgoing, pathFrom, plural, roles, treeEdges } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';

export const name = 'Bidirectional BFS';
export const requires = { weighted: false, inputs: ['source', 'destination'] };

export function run({ graph, source, destination }) {
  const { name: n, path } = namesOf(graph);
  const sides = {
    forward: { word: 'Forward', start: source, next: outgoing(graph), parent: new Map(), level: new Map(), queue: [], depth: 0 },
    backward: { word: 'Backward', start: destination, next: incoming(graph), parent: new Map(), level: new Map(), queue: [], depth: 0 },
  };
  const { forward, backward } = sides;
  const edgeName = (side, u, v) => (graph.directed ? (side === forward ? `${n(u)} → ${n(v)}` : `${n(v)} → ${n(u)}`) : `${n(u)} — ${n(v)}`);
  const rec = recorder();

  const view = ({ active, arc, role = 'current', meet, found } = {}) => ({
    nodes: roles(graph, (id) => (found?.vertices.includes(id) ? (id === meet ? 'meet' : 'path') : id === meet ? 'meet' : id === active ? 'active' : id === arc?.to ? 'target'
      : forward.level.has(id) ? 'forward' : backward.level.has(id) ? 'backward' : null)),
    edges: { ...treeEdges(forward.parent, 'forward'), ...treeEdges(backward.parent, 'backward'), ...(arc && { [arc.edge]: role }), ...(found && mark(found.edges, 'path')) },
    badges: Object.fromEntries(graph.vertices.map(({ id }) => [id, [forward.level.has(id) && `F${forward.level.get(id)}`, backward.level.has(id) && `B${backward.level.get(id)}`].filter(Boolean).join(' ')]).filter(([, t]) => t)),
    data: Object.values(sides).flatMap((s) => [
      { kind: 'list', title: `${s.word} queue`, empty: 'empty', items: s.queue.map((id) => ({ key: id, text: n(id) })) },
      { kind: 'list', title: `${s.word} visited (vertex: distance)`, empty: 'none', items: [...s.level].map(([id, d]) => ({ key: id, text: `${n(id)}: ${d}` })) },
    ]),
  });

  rec.ready({
    title: `Shortest path from ${n(source)} to ${n(destination)}`, ...view(),
    explanation: `Two searches run toward each other: one forward from ${n(source)}, one backward from ${n(destination)}.${graph.directed ? ' The backward search follows the edges against their direction.' : ''} The path is complete when they meet.`,
    facts: [{ label: 'Source', value: n(source) }, { label: 'Destination', value: n(destination) }],
  });
  for (const s of [forward, backward]) { s.level.set(s.start, 0); s.queue.push(s.start); }
  rec.step({
    title: 'Start both searches', summary: `${n(source)} and ${n(destination)}`, ...view({ meet: source === destination ? source : undefined }),
    explanation: source === destination ? 'Source and destination are the same vertex, so the searches have already met. The path has no edges.'
      : `${n(source)} enters the forward queue and ${n(destination)} enters the backward queue, both with distance 0.`,
    facts: [{ label: 'Forward queue', value: n(source) }, { label: 'Backward queue', value: n(destination) }],
  });

  let meet = source === destination ? source : null;
  let meetingArc = null;
  while (meet === null && forward.queue.length && backward.queue.length) {
    // Whole levels only. Then the first meeting is certain to give a shortest path.
    const side = forward.queue.length <= backward.queue.length ? forward : backward;
    const other = side === forward ? backward : forward;
    const level = side.queue.length;
    side.depth += 1;
    rec.step({
      title: `${side.word} search: level ${side.depth}`, summary: `expand ${plural(level, 'vertex', 'vertices')}`, ...view(),
      explanation: `The ${side.word.toLowerCase()} queue is ${side.queue.length < other.queue.length ? 'the smaller one' : 'not larger than the other'}, so this side expands its next level. All vertices now in the queue are processed.`,
      facts: [{ label: 'Direction', value: side.word }, { label: 'Forward queue size', value: forward.queue.length }, { label: 'Backward queue size', value: backward.queue.length }],
    });
    for (let i = 0; i < level && meet === null; i += 1) {
      const u = side.queue.shift();
      rec.step({
        title: `${side.word}: take ${n(u)}`, summary: `distance ${side.level.get(u)}`, ...view({ active: u }),
        explanation: `${n(u)} leaves the ${side.word.toLowerCase()} queue. Its ${plural(side.next.get(u).length, side === forward || !graph.directed ? 'neighbor' : 'predecessor')} ${side.next.get(u).length === 1 ? 'is' : 'are'} checked.`,
        facts: [{ label: 'Current vertex', value: n(u) }, { label: side === forward ? 'Distance from source' : 'Distance to destination', value: side.level.get(u) }],
      });
      for (const arc of side.next.get(u)) {
        const v = arc.to;
        const known = side.level.has(v);
        if (!known) {
          side.level.set(v, side.level.get(u) + 1);
          side.parent.set(v, { from: u, edge: arc.edge });
          side.queue.push(v);
          if (other.level.has(v)) { meet = v; meetingArc = arc; }
        }
        const text = edgeName(side, u, v);
        rec.step({
          title: meet !== null ? `The searches meet at ${n(v)}` : `${side.word}: check ${text}`,
          summary: meet !== null ? `edge ${text}` : known ? `${n(v)} already visited` : `visit ${n(v)}`,
          ...view({ active: u, arc, role: known ? 'rejected' : 'relaxed', meet: meet ?? undefined }),
          explanation: known ? `The ${side.word.toLowerCase()} search has already visited ${n(v)}, so nothing changes.`
            : meet !== null ? `The edge ${text} leads to ${n(v)}, which the ${other.word.toLowerCase()} search has already visited. Both halves are joined there: ${forward.level.get(v)} + ${backward.level.get(v)} = ${plural(forward.level.get(v) + backward.level.get(v), 'edge')}.`
              : `${n(v)} is new for this side. It gets the distance ${side.level.get(v)} and enters the ${side.word.toLowerCase()} queue.`,
          facts: [{ label: 'Direction', value: side.word }, { label: 'Edge', value: text }, { label: 'Vertex', value: n(v) }, ...(meet !== null ? [{ label: 'Meeting vertex', value: n(v), tone: 'is-true' }] : [])],
        });
        if (meet !== null) break;
      }
    }
  }

  let found = null;
  if (meet !== null) {
    const [a, b] = [pathFrom(forward.parent, meet), pathFrom(backward.parent, meet)];
    found = { vertices: [...a.vertices, ...b.vertices.reverse().slice(1)], edges: [...a.edges, ...b.edges.reverse()] };
    found.cost = found.edges.length;
  }
  rec.complete({
    title: found ? 'Shortest path found' : 'No path exists', summary: found ? plural(found.cost, 'edge') : 'a queue is empty', outcome: found ? undefined : 'not-found', ...view({ found, meet: meet ?? undefined }),
    explanation: found ? `The forward half ends at ${n(meet)} and the backward half starts there. Together they give ${path(found.vertices)}. Both searches advance by whole levels, so no path can have fewer edges.`
      : `One search has no vertex left and the two never met, so ${n(destination)} cannot be reached from ${n(source)}.`,
    facts: found ? [{ label: 'Path', value: path(found.vertices) }, { label: 'Edges', value: found.cost }, { label: 'Meeting vertex', value: n(meet) }] : [{ label: 'Path', value: 'none', tone: 'is-false' }],
  });
  return rec.finish({
    path: found, meet, meetingEdge: meetingArc?.edge ?? null, failed: !found,
    headline: found ? path(found.vertices) : `No path from ${n(source)} to ${n(destination)}`,
    text: found ? `${plural(found.cost, 'edge')}, meeting at ${n(meet)}. No path is shorter.` : 'The two searches never met.',
  });
}
