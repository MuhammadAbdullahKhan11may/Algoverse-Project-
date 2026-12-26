import { arcsOf, mark, namesOf, outgoing, pathFrom, plural, roles, show, sum, treeEdges } from '../engine/network.js';
import { recorder } from '../engine/recorder.js';

export const name = 'Bellman-Ford';
export const requires = { inputs: ['source'] };

export function run({ graph, source }) {
  const { name: n, edge, list, path } = namesOf(graph);
  const arcs = arcsOf(graph);
  const passes = graph.vertices.length - 1;
  const distance = new Map(graph.vertices.map((v) => [v.id, Infinity]));
  const parent = new Map();
  const undefinedOnes = new Set(); // vertices whose distance has no lower limit
  let changed = new Set(); // in this pass
  const rec = recorder();

  const view = ({ arc, role = 'current', cycle } = {}) => ({
    nodes: roles(graph, (id) => (cycle?.vertices.includes(id) ? 'cycle' : undefinedOnes.has(id) ? 'rejected' : id === arc?.from ? 'active' : id === arc?.to ? 'target' : distance.get(id) < Infinity ? 'visited' : null)),
    edges: { ...(undefinedOnes.size ? {} : treeEdges(parent)), ...(arc && { [arc.edge]: role }), ...(cycle && mark(cycle.edges, 'cycle')) },
    badges: Object.fromEntries([...distance].map(([id, d]) => [id, undefinedOnes.has(id) ? '−∞' : show(d)])),
    data: [{
      kind: 'table', title: 'Distances', columns: ['Vertex', 'Distance', 'Previous', 'This pass'],
      rows: graph.vertices.map(({ id }) => ({
        key: id,
        tone: undefinedOnes.has(id) ? 'rejected' : id === arc?.to ? 'target' : id === arc?.from ? 'active' : undefined,
        cells: undefinedOnes.has(id) ? [n(id), '−∞', '–', 'undefined'] : [n(id), show(distance.get(id)), n(parent.get(id)?.from), changed.has(id) ? 'changed' : '–'],
      })),
    }],
  });

  rec.ready({
    title: `Shortest paths from ${n(source)}`, ...view(),
    explanation: `A shortest path visits each vertex at most once, so it has at most ${plural(passes, 'edge')}. After ${plural(passes, 'pass', 'passes')} over all edges every distance must be final, unless there is a negative cycle.`,
    facts: [{ label: 'Source', value: n(source) }, { label: 'Passes needed at most', value: passes },
      { label: graph.directed ? 'Edges per pass' : 'Checks per pass (both directions)', value: arcs.length }],
  });
  distance.set(source, 0);
  rec.step({
    title: `Start at ${n(source)}`, summary: `d(${n(source)}) = 0`, ...view(),
    explanation: `The distance of ${n(source)} is 0. All other distances are ∞.`,
    facts: [{ label: `Distance of ${n(source)}`, value: 0 }],
  });

  let stable = arcs.length === 0;
  const check = (arc, pass) => {
    const [du, old] = [distance.get(arc.from), distance.get(arc.to)];
    const next = du + arc.cost;
    const better = next < old;
    if (better) {
      distance.set(arc.to, next);
      parent.set(arc.to, { from: arc.from, edge: arc.edge });
      changed.add(arc.to);
    }
    const last = pass > passes;
    rec.step({
      title: `Check edge ${edge(arc)}`,
      summary: du === Infinity ? `${n(arc.from)} not reached` : better ? `d(${n(arc.to)}): ${show(old)} → ${next}` : `${next} ≥ ${show(old)}`,
      ...view({ arc, role: better ? 'relaxed' : 'rejected' }),
      explanation: du === Infinity
        ? `${n(arc.from)} has not been reached yet, so this edge cannot improve anything.`
        : `Through ${n(arc.from)}, the distance to ${n(arc.to)} is ${sum(du, arc.cost)} = ${next}. ${!better ? `That is not less than ${show(old)}, so nothing changes.` : last
          ? `That is still less than ${old}, although all distances should be final. This is only possible with a negative cycle.`
          : `That is less than ${show(old)}: the distance becomes ${next} and the previous vertex becomes ${n(arc.from)}.`}`,
      facts: [{ label: 'Pass', value: last ? 'Extra check' : `${pass} of ${passes}` }, { label: 'Edge', value: edge(arc) }, { label: 'Weight', value: arc.cost },
        { label: `Distance of ${n(arc.to)}`, value: better ? `${show(old)} → ${next}` : show(old), tone: better ? 'is-true' : undefined }],
    });
    return better;
  };

  for (let pass = 1; pass <= passes && !stable; pass += 1) {
    changed = new Set();
    rec.step({
      title: `Pass ${pass} begins`, summary: plural(arcs.length, 'check'), ...view(),
      explanation: `Every edge is checked once${graph.directed ? '' : ' in each direction'}. After this pass, every shortest path with up to ${plural(pass, 'edge')} is known.`,
      facts: [{ label: 'Pass', value: `${pass} of ${passes}` }],
    });
    for (const arc of arcs) check(arc, pass);
    if (!changed.size) {
      stable = true;
      rec.step({
        title: `Pass ${pass} changed nothing`, summary: 'stop early', ...view(),
        explanation: 'No distance changed in the whole pass, so further passes cannot change anything either. The algorithm stops early, and there is no reachable negative cycle.',
        facts: [{ label: 'Changes in this pass', value: 0 }],
      });
    }
  }

  let cycle = null;
  if (!stable) {
    changed = new Set();
    rec.step({
      title: 'Check for negative cycles', summary: 'one extra pass', ...view(),
      explanation: `All ${plural(passes, 'pass', 'passes')} are done, so the distances should be final. If an edge can still improve one, a negative cycle can be reached from ${n(source)}.`,
      facts: [{ label: 'Pass', value: 'Extra check' }],
    });
    const improvable = arcs.filter((a) => distance.get(a.from) + a.cost < distance.get(a.to)).map((a) => a.to);
    const broken = arcs.find((arc) => check(arc, passes + 1));
    if (broken) {
      // Going back V times certainly ends inside the cycle.
      let at = broken.to;
      for (let i = 0; i < graph.vertices.length; i += 1) at = parent.get(at).from;
      const vertices = [at];
      const edges = [];
      for (let p = parent.get(at); ; p = parent.get(p.from)) {
        vertices.unshift(p.from);
        edges.unshift(p.edge);
        if (p.from === at) break;
      }
      cycle = { vertices, edges, weight: edges.reduce((s, id) => s + arcs.find((a) => a.edge === id).cost, 0) };
      // Everything that can be reached from such a vertex can be made cheaper without end.
      const out = outgoing(graph);
      const stack = [...improvable];
      while (stack.length) {
        const id = stack.pop();
        if (undefinedOnes.has(id)) continue;
        undefinedOnes.add(id);
        stack.push(...out.get(id).map((a) => a.to));
      }
      changed = new Set();
      rec.step({
        title: 'Negative cycle found', summary: `weight ${cycle.weight}`, ...view({ cycle }), outcome: 'not-found',
        explanation: `The cycle ${path(vertices)} has the total weight ${cycle.weight}. Each round makes a path cheaper by ${-cycle.weight}, so there is no shortest path to any vertex behind it.${graph.directed ? '' : ' In an undirected graph a single negative edge is enough, because it can be crossed back and forth.'}`,
        facts: [{ label: 'Cycle', value: path(vertices) }, { label: 'Weight', value: cycle.weight, tone: 'is-false' }, { label: 'Affected vertices', value: list(undefinedOnes) }],
      });
    }
  }

  for (const id of undefinedOnes) distance.set(id, -Infinity);
  const unreached = graph.vertices.filter((v) => distance.get(v.id) === Infinity).map((v) => v.id);
  const pathTo = (id) => (Number.isFinite(distance.get(id)) ? { ...pathFrom(parent, id), cost: distance.get(id) } : null);
  rec.complete({
    title: cycle ? 'Shortest paths are undefined' : 'All distances are final',
    summary: cycle ? 'negative cycle' : 'no negative cycle', outcome: cycle ? 'not-found' : undefined, ...view({ cycle }),
    explanation: cycle
      ? `There is no shortest path to ${list(undefinedOnes)}, because the negative cycle can be repeated without end (−∞). The other distances are correct.`
      : `No edge can improve a distance any more. The highlighted edges form the shortest-path tree of ${n(source)}.${unreached.length ? ` Not reachable: ${list(unreached)}.` : ''}`,
    facts: [{ label: 'Negative cycle', value: cycle ? path(cycle.vertices) : 'none', tone: cycle ? 'is-false' : 'is-true' }, { label: 'Not reachable', value: list(unreached) }],
  });
  return rec.finish({
    source, distance, parent, cycle, pathTo, describe: (p) => path(p.vertices),
    failed: Boolean(cycle),
    headline: cycle ? 'Negative cycle: shortest paths are undefined' : `Shortest paths from ${n(source)}`,
    text: cycle
      ? `The cycle ${path(cycle.vertices)} has weight ${cycle.weight}. The distance of ${list(undefinedOnes)} has no lower limit.`
      : `There is no reachable negative cycle.${unreached.length ? ` There is no path to ${list(unreached)}.` : ''}`,
  });
}
