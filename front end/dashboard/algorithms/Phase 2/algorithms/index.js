/* All algorithms of Phase 2 by id. Each file exports name, requires (input rules) and run(problem). */
import * as unionFind from './unionFind.js';
import * as topologicalDfs from './topologicalDfs.js';
import * as kahn from './kahn.js';
import * as connectedComponents from './connectedComponents.js';
import * as kosaraju from './kosaraju.js';
import * as tarjan from './tarjan.js';
import * as bridges from './bridges.js';

export const ALGORITHMS = {
  'cycle-union-find': unionFind, 'topological-dfs': topologicalDfs, kahn,
  'connected-components': connectedComponents, 'scc-kosaraju': kosaraju, 'scc-tarjan': tarjan, bridges,
};
