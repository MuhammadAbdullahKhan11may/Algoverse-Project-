/* All algorithms of Phase 1 by id. Each file exports name, requires (input rules) and run(problem). */
import { validate } from '../engine/validation.js';
import * as dijkstra from './dijkstra.js';
import * as bellmanFord from './bellmanFord.js';
import * as floydWarshall from './floydWarshall.js';
import * as aStar from './aStar.js';
import * as bidirectionalBfs from './bidirectionalBfs.js';
import * as prim from './prim.js';
import * as kruskal from './kruskal.js';
import * as boruvka from './boruvka.js';
import * as cycleDfs from './cycleDfs.js';
import * as cycleBfs from './cycleBfs.js';

export const ALGORITHMS = {
  dijkstra, 'bellman-ford': bellmanFord, 'floyd-warshall': floydWarshall, 'a-star': aStar, 'bidirectional-bfs': bidirectionalBfs,
  prim, kruskal, boruvka, 'cycle-dfs': cycleDfs, 'cycle-bfs': cycleBfs,
};

const NOTHING = [];

/* problem: { graph, source, destination, heuristic }. Returns { errors, invalid, states, result }; nothing runs with errors. */
export function executeAlgorithm(algorithm, problem) {
  const { errors, invalid } = validate(algorithm, problem);
  return errors.length ? { errors, invalid, states: NOTHING, result: null } : { errors, invalid, ...algorithm.run(problem) };
}

export const execute = (id, problem) => executeAlgorithm(ALGORITHMS[id], problem);
