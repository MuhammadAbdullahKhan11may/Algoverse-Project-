/* Texts of the seven algorithms, in the format of the Phase 1 content. */
import { legend } from '../../Phase 1/learning/content.js';

const WEIGHTS = 'Weights make no difference, so weighted and unweighted graphs are both fine.';

export const CONTENT = {
  'cycle-union-find': {
    description: 'Finds out whether an undirected graph contains a cycle by merging sets of connected vertices.',
    legend: legend('active visited cycle', 'current relaxed selected cycle', { 'node:active': 'Ends of the edge', 'node:visited': 'Connected', 'edge:relaxed': 'Accepted now', 'edge:selected': 'Accepted' }),
    purpose: 'Decide whether an undirected graph contains a cycle, also while edges are still being added.',
    idea: 'Keep one set for each connected group of vertices. An edge inside one set is a second connection between its ends, so it closes a cycle.',
    how: ['Put every vertex into its own set, as its own root.', 'Take the next edge and find the roots of its two ends by following the parents.', 'Different roots: accept the edge and merge the sets. The root of the smaller set gets the other root as its parent.', 'Same root: the edge closes a cycle, and the search ends.', 'If no edge is left, there is no cycle.'],
    structures: 'A Disjoint Set Union: a parent for every vertex and a size for every root. Path compression lets the vertices on a search path point directly to the root.',
    complexity: [
      ['Best case', 'O(V)', 'The sets are prepared and a cycle is found among the first edges.'],
      ['Average and worst case', 'O(V + E α(V))', 'Preparing the sets takes O(V), then each edge needs two finds and at most one union. α is the inverse Ackermann function, below 5 for every practical size, so the edges cost O(E α(V)) amortized.'],
      ['Space', 'O(V)', 'Parent and size of every vertex.'],
    ],
    limits: ['Only for undirected graphs. Sets do not know directions, so harmless directed graphs would be reported as cyclic.', WEIGHTS, 'The search stops at the first cycle. It does not list all of them.', 'Self-loops and parallel edges would also be cycles, but the Graph module does not allow them.'],
    reading: 'If there is a cycle, one is highlighted: the last edge together with accepted edges. Otherwise all edges were accepted.',
  },
  'topological-dfs': {
    description: 'Orders the vertices of a directed graph so that every edge leads from an earlier to a later vertex.',
    legend: legend('active target frontier visited path cycle', 'current selected rejected cycle', { 'node:frontier': 'On the recursion stack', 'node:path': 'In the final order', 'edge:selected': 'Tree edge', 'edge:rejected': 'Already finished' }),
    purpose: 'Find an order for tasks that depend on each other, for example courses with prerequisites.',
    idea: 'DFS finishes a vertex only after everything reachable from it. Read backward, the finishing order puts every vertex before its successors.',
    how: ['Start a DFS at every vertex that was not visited.', 'Go deeper along edges to new vertices.', 'An edge to a vertex on the recursion stack is a cycle: no order is possible.', 'When all edges of a vertex are checked, add it to the finishing order.', 'Reverse the finishing order.'],
    structures: 'The recursion stack, a state with discovery and finishing time for every vertex, and the finishing order. The badge shows both times.',
    complexity: [
      ['Best case', 'O(V)', 'A cycle is found right away. Every valid order needs O(V + E).'],
      ['Average and worst case', 'O(V + E)', 'Every vertex and every edge is looked at once.'],
      ['Space', 'O(V + E)', 'Adjacency list, plus O(V) for stack, times and order.'],
    ],
    limits: ['Only for directed graphs without a cycle. With a cycle, no order is shown, not even a partial one.', 'Often several orders are valid. This one can differ from the result of Kahn’s algorithm.', WEIGHTS],
    reading: 'The number at each vertex is its position. Every arrow leads from a smaller to a larger number.',
  },
  kahn: {
    description: 'Builds a topological order by always taking a vertex that has no incoming edges left.',
    legend: legend('active target frontier visited rejected path cycle', 'current rejected cycle', { 'node:frontier': 'In the queue', 'node:visited': 'Placed', 'node:rejected': 'Cannot be placed', 'node:path': 'In the final order', 'edge:rejected': 'Already used' }),
    purpose: 'Find an order for tasks that depend on each other. It also shows which tasks are ready at the same time.',
    idea: 'A vertex without incoming edges waits for nothing, so it can come next. Placing it frees its neighbors.',
    how: ['Count the incoming edges (indegree) of every vertex.', 'Put all vertices with indegree 0 into the queue.', 'Take the front vertex and give it the next position.', 'Lower the indegree of its neighbors. A neighbor that reaches 0 enters the queue.', 'If fewer than V vertices were placed at the end, there is a cycle and no order exists.'],
    structures: 'The indegree of every vertex, a queue with the vertices that are ready, and the order.',
    complexity: [
      ['Best, average and worst case', 'O(V + E)', 'Counting looks at every edge once, and every vertex and edge is processed at most once.'],
      ['Space', 'O(V)', 'Indegrees, queue and order, besides the graph itself.'],
    ],
    limits: ['Only for directed graphs without a cycle. With a cycle, no order is shown, not even a partial one.', 'A vertex behind a cycle cannot be placed either, although it is not on the cycle.', 'Often several orders are valid. Here, vertices that are ready keep the order in which they became ready.', WEIGHTS],
    reading: 'The number at each vertex is its position. Every arrow leads from a smaller to a larger number.',
  },
  'connected-components': {
    description: 'Divides an undirected graph into the groups of vertices that are connected with each other.',
    legend: legend('active target groups', 'relaxed selected rejected', { 'edge:relaxed': 'New vertex found', 'edge:selected': 'Edge in a component', 'edge:rejected': 'Already visited' }),
    purpose: 'Find out which vertices are connected at all, for example separate networks or groups of friends.',
    idea: 'A search from one vertex reaches its whole component and nothing else. So the number of starts is the number of components.',
    how: ['Go through all vertices.', 'A vertex that was not visited opens a new component.', 'A BFS from there gives every vertex it reaches the same component number.', 'When the queue is empty, the component is complete. Continue with the next vertex.'],
    structures: 'A queue, and the component number of every vertex, which also marks it as visited.',
    complexity: [
      ['Best, average and worst case', 'O(V + E)', 'Every vertex enters the queue once, and every edge is looked at from both sides.'],
      ['Space', 'O(V)', 'Queue and component numbers.'],
    ],
    limits: ['Only for undirected graphs. In a directed graph “connected” is not the same in both directions; that needs strongly connected components.', 'An isolated vertex is a component of its own.', WEIGHTS],
    reading: 'Vertices with the same number (C1, C2, …) belong together. With more than four components the colours repeat, the numbers do not.',
  },
  'scc-kosaraju': {
    description: 'Finds the groups of vertices that can all reach each other, with two DFS passes and the reversed graph.',
    legend: legend('active target frontier visited groups', 'current selected rejected', { 'node:frontier': 'On the recursion stack', 'node:visited': 'Finished in pass 1', 'edge:selected': 'Tree edge', 'edge:rejected': 'Skipped, or between components' }),
    purpose: 'Find the parts of a directed graph in which every vertex can reach every other one, for example pages that link in circles.',
    idea: 'The last finished vertex of the first pass lies in a component that no other component leads into. In the reversed graph nothing leads out of it, so a search from there finds exactly this component. Then the same holds for the rest.',
    how: ['Pass 1: run DFS on the graph and push every vertex on a stack when it is finished.', 'Transpose the graph: reverse every edge. The components stay the same.', 'Pass 2: pop the vertices from the stack.', 'A vertex without a component starts a DFS on the transpose graph. Everything it reaches is one component.'],
    structures: 'The finishing stack, the recursion stack, the transpose graph and the component of every vertex. While pass 2 runs, the drawing shows the transpose graph.',
    complexity: [
      ['Best, average and worst case', 'O(V + E)', 'Two DFS passes, and one pass over all edges to reverse them.'],
      ['Space', 'O(V + E)', 'The transpose graph, the stacks and the component numbers.'],
    ],
    limits: ['Only for directed graphs. For undirected graphs use Connected Components.', 'A vertex that is on no cycle is a component of its own.', 'Needs two passes. Tarjan’s algorithm needs one and no reversed graph, but it is harder to follow.', WEIGHTS],
    reading: 'Vertices with the same number (S1, S2, …) can all reach each other. Dotted edges lead from one component to another.',
  },
  'scc-tarjan': {
    description: 'Finds the groups of vertices that can all reach each other, with one DFS, a stack and low-link values.',
    legend: legend('active target frontier groups', 'current relaxed selected rejected', { 'node:frontier': 'On the stack', 'edge:relaxed': 'Low-link gets smaller', 'edge:selected': 'Tree edge', 'edge:rejected': 'No change, or between components' }),
    purpose: 'Find the parts of a directed graph in which every vertex can reach every other one, in a single pass.',
    idea: 'The low-link says how far back a vertex can reach on the stack. If it reaches nothing before itself, it is the root of a component, and this component lies on top of the stack.',
    how: ['Give each new vertex the next index, set its low-link to the same value, and push it on the stack.', 'After returning from a new neighbor v: low(u) = min(low(u), low(v)).', 'For a neighbor v that is still on the stack: low(u) = min(low(u), index(v)).', 'Ignore a neighbor that already belongs to a component.', 'If low(u) = index(u) at the end, pop the stack down to u. The popped vertices are one component.'],
    structures: 'Index and low-link of every vertex (shown as index/low at the vertex) and the stack. A vertex stays on this stack after its call has returned, until its component is complete.',
    complexity: [
      ['Best, average and worst case', 'O(V + E)', 'One DFS. Every vertex is pushed and popped once.'],
      ['Space', 'O(V)', 'Index, low-link, stack and recursion.'],
    ],
    limits: ['Only for directed graphs. For undirected graphs use Connected Components.', 'Not the same as the search for bridges, which also uses low values but has no such stack and other conditions.', 'Components are found in reverse topological order.', WEIGHTS],
    reading: 'Vertices with the same number (S1, S2, …) can all reach each other. Dotted edges lead from one component to another.',
  },
  bridges: {
    description: 'Finds the edges and vertices whose removal would break a connected part of the graph into pieces.',
    legend: legend('active target visited cut', 'current relaxed selected rejected bridge', { 'node:visited': 'Visited', 'edge:relaxed': 'Low gets smaller', 'edge:selected': 'DFS tree edge', 'edge:rejected': 'Ignored, or no change' }),
    purpose: 'Find the weak points of a network: connections and stations that have no replacement.',
    idea: 'low says how far up the part below a vertex can get by a detour. No detour around an edge means it is a bridge. No detour around a vertex means it is an articulation point.',
    how: ['Run a DFS and give every vertex its discovery time disc. low starts with the same value.', 'A back edge to v (not the parent edge): low(u) = min(low(u), disc(v)).', 'After returning from a child v: low(u) = min(low(u), low(v)).', 'Bridge: u — v is a bridge if low(v) > disc(u).', 'Articulation point: u is one if low(v) ≥ disc(u) for a child v. A root is one if it has more than one child.'],
    structures: 'disc and low of every vertex (shown as disc/low at the vertex), its parent edge, and the recursion stack.',
    complexity: [
      ['Best, average and worst case', 'O(V + E)', 'One DFS. Every edge is looked at from both sides.'],
      ['Space', 'O(V)', 'disc, low, parents and recursion.'],
    ],
    limits: ['Only for undirected graphs.', 'The Graph module allows no parallel edges. In a graph with them, a doubled edge would never be a bridge.', 'The ends of a bridge are articulation points only if they have other neighbors.', WEIGHTS],
    reading: 'Removing a bridge, or an articulation point with its edges, increases the number of connected components. Both lists can be empty.',
  },
};
