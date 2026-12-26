/* The seven algorithms of Phase 2. ../catalog.js joins them with Phase 1. */

/* Added to a category of Phase 1: category id -> algorithms. */
export const ADDITIONS = {
  'graph-analysis': [
    { id: 'cycle-union-find', label: 'Cycle Detection using Union-Find', short: 'Cycle Detection (Union-Find)', hint: 'Disjoint sets' },
    { id: 'topological-dfs', label: 'Topological Sorting using DFS', short: 'Topological Sort (DFS)', hint: 'Reverse finishing order' },
    { id: 'kahn', label: "Kahn's Algorithm", short: 'Kahn', hint: 'Topological order by indegree' },
  ],
};

export const NEW_CATEGORIES = [
  {
    id: 'connectivity', title: 'Connectivity',
    algorithms: [
      { id: 'connected-components', label: 'Connected Components', short: 'Connected Components', hint: 'Undirected graphs' },
      { id: 'scc-kosaraju', label: 'Strongly Connected Components: Kosaraju', short: 'SCC (Kosaraju)', hint: 'Two DFS passes' },
      { id: 'scc-tarjan', label: 'Strongly Connected Components: Tarjan', short: 'SCC (Tarjan)', hint: 'One DFS with low-links' },
    ],
  },
  {
    id: 'graph-structure', title: 'Graph Structure',
    algorithms: [
      { id: 'bridges', label: 'Bridges and Articulation Points', short: 'Bridges & Articulation Points', hint: 'Critical edges and vertices' },
    ],
  },
];
