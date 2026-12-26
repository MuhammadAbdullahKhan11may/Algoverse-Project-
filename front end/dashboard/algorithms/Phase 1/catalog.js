/* The ten algorithms of Phase 1 in three categories. ../catalog.js joins them with Phase 2. */
export const CATEGORIES = [
  {
    id: 'shortest-path', title: 'Shortest Path',
    algorithms: [
      { id: 'dijkstra', label: "Dijkstra's Algorithm", short: 'Dijkstra', hint: 'One source, no negative weights' },
      { id: 'bellman-ford', label: 'Bellman-Ford Algorithm', short: 'Bellman-Ford', hint: 'Allows negative weights' },
      { id: 'floyd-warshall', label: 'Floyd-Warshall Algorithm', short: 'Floyd-Warshall', hint: 'All pairs of vertices' },
      { id: 'a-star', label: 'A* Search Algorithm', short: 'A* Search', hint: 'Guided by a heuristic' },
      { id: 'bidirectional-bfs', label: 'Bidirectional BFS', short: 'Bidirectional BFS', hint: 'Two searches that meet' },
    ],
  },
  {
    id: 'spanning-tree', title: 'Minimum Spanning Tree',
    algorithms: [
      { id: 'prim', label: "Prim's Algorithm", short: 'Prim', hint: 'Grow one tree' },
      { id: 'kruskal', label: "Kruskal's Algorithm", short: 'Kruskal', hint: 'Cheapest edge first' },
      { id: 'boruvka', label: "Borůvka's Algorithm", short: 'Borůvka', hint: 'All components at once' },
    ],
  },
  {
    id: 'graph-analysis', title: 'Graph Analysis',
    algorithms: [
      { id: 'cycle-dfs', label: 'Cycle Detection using DFS', short: 'Cycle Detection (DFS)', hint: 'Back edges' },
      { id: 'cycle-bfs', label: 'Cycle Detection using BFS', short: 'Cycle Detection (BFS)', hint: 'Queue and indegrees' },
    ],
  },
];
