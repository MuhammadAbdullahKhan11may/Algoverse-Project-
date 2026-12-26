/*
 * The four traversal techniques, for the sidebar and the routes. Plain data, loaded with the
 * dashboard; the module itself loads on first visit. Choosing a technique only changes the
 * explanation in the Learning Panel (learning/content.js). Nothing is executed on the graph.
 */
export const GRAPH_TECHNIQUES = [
  { id: 'bfs', label: 'Breadth-First Search (BFS)', short: 'BFS', ready: true, hint: 'Level by level' },
  { id: 'dfs', label: 'Depth-First Search (DFS)', short: 'DFS', ready: true, hint: 'One branch at a time' },
  { id: 'iterative-dfs', label: 'Iterative DFS', short: 'Iterative DFS', ready: true, hint: 'With an explicit stack' },
  { id: 'recursive-dfs', label: 'Recursive DFS', short: 'Recursive DFS', ready: true, hint: 'With the call stack' },
];

export const techniqueById = (id) => GRAPH_TECHNIQUES.find((t) => t.id === id);
export const graphPath = (technique = 'bfs') => `/app/graphs/${technique}`;
