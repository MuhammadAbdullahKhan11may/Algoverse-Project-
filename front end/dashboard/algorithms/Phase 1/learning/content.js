/* Texts of the workspace and the Learning Panel. */

/* Default meaning of the colours; `legend` of an algorithm names the roles it uses and may reword them. */
const ROLES = {
  active: 'Current vertex', target: 'Vertex being checked', frontier: 'Known, not final', visited: 'Finished', path: 'Result path', cycle: 'Cycle', rejected: 'Undefined (−∞)',
  forward: 'Forward search', backward: 'Backward search', meet: 'Meeting vertex', groups: 'Colour = component', cut: 'Articulation point',
};
const EDGE_ROLES = {
  current: 'Edge being checked', relaxed: 'Improvement', selected: 'Best path so far', candidate: 'Candidate', rejected: 'No improvement', path: 'Result path', cycle: 'Cycle',
  forward: 'Forward search', backward: 'Backward search', bridge: 'Bridge',
};
export const legend = (nodes, edges, words = {}) => [
  ...nodes.split(' ').map((role) => ({ kind: 'node', role, text: words[`node:${role}`] ?? ROLES[role] })),
  ...edges.split(' ').map((role) => ({ kind: 'edge', role, text: words[`edge:${role}`] ?? EDGE_ROLES[role] })),
];

const MST_LIMITS = [
  'Only for undirected, weighted graphs. Weights may be negative or 0.',
  'If the graph is not connected, the result is a minimum spanning forest: one tree for each connected part.',
  'With equal weights there can be several correct trees. They all have the same total weight.',
];

export const CONTENT = {
  dijkstra: {
    description: 'Finds the shortest paths from one source to every reachable vertex. Weights must not be negative.',
    legend: legend('active target frontier visited path', 'current relaxed selected rejected path', { 'node:frontier': 'In the queue', 'node:visited': 'Distance is final' }),
    purpose: 'Find the shortest path from one source vertex to all other vertices, for example in a road map.',
    idea: 'Always finish the closest open vertex next. Because no weight is negative, no detour can make it closer later.',
    how: ['Set the distance of the source to 0 and all others to ∞.', 'Take the vertex with the smallest distance from the priority queue. Its distance is final.', 'Relax its edges: if the way through this vertex is shorter, store the new distance and the previous vertex.', 'Repeat until the queue is empty.'],
    structures: 'A priority queue (binary heap), the distance and the previous vertex of every vertex, and the adjacency list.',
    complexity: [
      ['Best case', 'O(V)', 'The source has no outgoing edges, so only the distances are prepared.'],
      ['Average and worst case', 'O((V + E) log V)', 'Each vertex leaves the heap once, each edge can change it once, and each heap operation costs O(log V).'],
      ['Space', 'O(V + E)', 'Adjacency list, distances and heap.'],
    ],
    limits: ['Negative weights are refused, because a finished vertex is never opened again.', 'Weight 0 is allowed.', 'In an unweighted graph every edge counts as 1.'],
    reading: 'The distance is the total weight of the shortest path. ∞ means that there is no path. Follow the previous vertices back to the source to read the path.',
  },
  'bellman-ford': {
    description: 'Finds the shortest paths from one source, also with negative weights, and detects negative cycles.',
    legend: legend('active target visited rejected path cycle', 'relaxed selected rejected path cycle', { 'node:active': 'Start of the edge', 'node:target': 'End of the edge', 'node:visited': 'Reached' }),
    purpose: 'Find the shortest paths from one source when weights can be negative, for example costs and refunds.',
    idea: 'Relax every edge again and again. After pass i, all shortest paths with up to i edges are known, and no shortest path needs more than V − 1 edges.',
    how: ['Set the distance of the source to 0 and all others to ∞.', 'Relax every edge once. This is one pass. Repeat up to V − 1 times.', 'Stop early if a pass changes nothing.', 'If an edge can still be relaxed after V − 1 passes, a negative cycle can be reached.'],
    structures: 'The list of edges, and the distance and previous vertex of every vertex. No queue is needed.',
    complexity: [
      ['Best case', 'O(V + E)', 'The first pass finds all distances and the second one changes nothing.'],
      ['Average and worst case', 'O(VE)', 'V − 1 passes over all E edges.'],
      ['Space', 'O(V)', 'Distances and previous vertices, besides the graph itself.'],
    ],
    limits: ['A vertex behind a reachable negative cycle has no shortest path. It is shown as −∞.', 'In an undirected graph every reachable negative edge is a negative cycle, because it can be crossed back and forth.', "Slower than Dijkstra's algorithm when no weight is negative."],
    reading: 'A number is the length of the shortest path, ∞ means unreachable, and −∞ means that the path can be made cheaper without end.',
  },
  'floyd-warshall': {
    description: 'Finds the shortest distances between all pairs of vertices with one matrix.',
    legend: legend('active target path cycle', 'path', { 'node:active': 'Intermediate vertex k', 'node:target': 'Pair being updated', 'node:cycle': 'On a negative cycle' }),
    purpose: 'Find the shortest distance between every pair of vertices, for example for a table of distances between cities.',
    idea: 'Allow one more intermediate vertex k at a time. For each pair, keep the old distance or go through k, whichever is shorter.',
    how: ['Fill the matrix: 0 on the diagonal, the weight for each edge, ∞ where there is no edge.', 'Choose the next intermediate vertex k.', 'For every pair (i, j), compare d(i, j) with d(i, k) + d(k, j) and keep the smaller one.', 'After the last k, a negative value on the diagonal shows a negative cycle.'],
    structures: 'A V × V distance matrix, and a second matrix with the next vertex of each path.',
    complexity: [
      ['Best, average and worst case', 'O(V³)', 'Three nested loops over all vertices, whatever the graph looks like.'],
      ['Space', 'O(V²)', 'The two matrices.'],
    ],
    limits: ['An absent edge is ∞. Weight 0 is a normal edge.', 'Pairs that can use a negative cycle have no shortest path (−∞).', 'In an undirected graph every negative edge is a negative cycle.', 'Only updates are shown as steps; the pairs without a shorter path are compared, too.'],
    reading: 'Read the row as the start and the column as the end. ∞ means that there is no path.',
  },
  'a-star': {
    description: 'Finds a path from a source to a destination. A heuristic h(n) guides the search toward the destination.',
    legend: legend('active target frontier visited path', 'current relaxed selected rejected path', { 'node:frontier': 'Open set', 'node:visited': 'Closed set' }),
    purpose: 'Find one path to one destination without exploring everything, for example in navigation or games.',
    idea: 'Continue with the vertex that has the smallest f(n) = g(n) + h(n): the cost so far plus the estimated rest.',
    how: ['Put the source into the open set with g = 0.', 'Select the vertex with the smallest f and move it to the closed set.', 'If it is the destination, follow the previous vertices back: the path is complete.', 'Otherwise update every neighbor that gets a smaller g.', 'If the open set becomes empty, there is no path.'],
    structures: 'The open set (a priority queue ordered by f), the closed set, and g, h, f and the previous vertex of every vertex.',
    complexity: [
      ['Time', 'depends on h(n)', "There is no single bound for all heuristics. A very good one leads almost directly to the destination. With h(n) = 0, A* does the work of Dijkstra's algorithm: O((V + E) log V). A bad, inconsistent one can open vertices many times."],
      ['Space', 'O(V)', 'Open set, closed set and costs, besides the graph itself.'],
    ],
    limits: ['The path is certain to be the shortest only if h is admissible: it never exceeds the real remaining cost.', 'If h is also consistent, h(u) ≤ weight + h(v) for every edge, no vertex is opened twice.', 'h of the destination must be 0.', 'Negative weights are refused in this version.', 'In an unweighted graph every edge counts as 1.'],
    reading: 'The path is highlighted and its total cost is g of the destination. If the heuristic is not admissible, the result says whether the path is really the shortest.',
  },
  'bidirectional-bfs': {
    description: 'Finds a path with the fewest edges by searching from both ends at the same time.',
    legend: legend('active target forward backward meet path', 'relaxed forward backward rejected path', { 'edge:relaxed': 'New vertex found', 'edge:rejected': 'Already visited' }),
    purpose: 'Find a shortest path between two vertices in an unweighted graph, for example the shortest connection between two people.',
    idea: 'Two small searches usually visit far fewer vertices than one large one. Each only has to cover about half of the distance.',
    how: ['Start one BFS at the source and one at the destination.', 'Let the side with the smaller queue expand one whole level.', 'In a directed graph the backward search follows edges against their direction.', 'When one side reaches a vertex of the other, join both halves at this meeting vertex.', 'If a queue becomes empty first, there is no path.'],
    structures: 'Two queues, two visited sets with distances, and the previous vertices of both sides.',
    complexity: [
      ['Typical', 'O(b^(d/2))', 'With about b new neighbors per vertex and distance d. One normal BFS would need O(b^d).'],
      ['Best case', 'O(1) search steps', 'Source and destination are the same or adjacent, besides preparing the data.'],
      ['Worst case', 'O(V + E)', 'Both searches together look at the whole graph.'],
      ['Space', 'O(V)', 'Queues and visited sets.'],
    ],
    limits: ['Only for unweighted graphs, because it counts edges.', 'The destination must be known in advance.', 'The backward search needs the incoming edges of each vertex.'],
    reading: 'The path has the smallest possible number of edges. Other paths with the same number can exist.',
  },
  prim: {
    description: 'Builds a minimum spanning tree by growing one tree, always with the cheapest edge that leaves it.',
    legend: legend('active frontier visited', 'relaxed candidate selected rejected', { 'node:active': 'Added now', 'node:frontier': 'Next to the tree', 'node:visited': 'In the tree', 'edge:relaxed': 'Chosen now', 'edge:selected': 'In the tree', 'edge:rejected': 'Rejected' }),
    purpose: 'Connect all vertices with the smallest total weight, for example with cables or pipes.',
    idea: 'The cheapest edge between the tree and the rest always belongs to some minimum spanning tree.',
    how: ['Start with one vertex.', 'Put all edges that leave the tree into a priority queue.', 'Take the cheapest one. If its other end is already in the tree, reject it.', 'Otherwise add the edge and the vertex, and add its edges as new candidates.', 'If no candidate is left but vertices are missing, start a new tree.'],
    structures: 'A priority queue (binary heap) with candidate edges, the set of vertices in the tree, and the adjacency list.',
    complexity: [
      ['Best, average and worst case', 'O(E log V)', 'Each edge enters and leaves the heap at most once, for a graph with at least about V edges.'],
      ['Space', 'O(V + E)', 'Adjacency list and heap.'],
    ],
    limits: MST_LIMITS,
    reading: 'The highlighted edges connect everything that can be connected, without a cycle and with the smallest total weight.',
  },
  kruskal: {
    description: 'Builds a minimum spanning tree by taking the edges from cheap to expensive.',
    legend: legend('active visited', 'current relaxed selected rejected', { 'node:active': 'Ends of the edge', 'node:visited': 'Connected', 'edge:relaxed': 'Accepted now', 'edge:selected': 'Accepted', 'edge:rejected': 'Rejected' }),
    purpose: 'Connect all vertices with the smallest total weight. Works well when there are few edges.',
    idea: 'The cheapest edge that joins two different components is always safe. An edge inside one component would close a cycle.',
    how: ['Sort all edges by weight.', 'Take the next edge and find the components of its two ends.', 'If they differ, accept the edge and merge the components.', 'If they are the same, reject the edge.', 'Stop when V − 1 edges are accepted or no edge is left.'],
    structures: 'The sorted list of edges and a Disjoint Set Union with path compression and union by size.',
    complexity: [
      ['Best, average and worst case', 'O(E log E)', 'Sorting takes the most time. The find and merge operations are almost constant.'],
      ['Space', 'O(V + E)', 'The sorted edges and the disjoint sets.'],
    ],
    limits: MST_LIMITS,
    reading: 'The accepted edges form the tree. Before the end they can be several separate pieces.',
  },
  boruvka: {
    description: 'Builds a minimum spanning tree in phases: every component picks its cheapest outgoing edge.',
    legend: legend('active visited', 'current relaxed candidate selected', { 'node:active': 'Current component', 'node:visited': 'Connected', 'edge:current': 'Picked now', 'edge:relaxed': 'Added now', 'edge:candidate': 'Picked in this phase', 'edge:selected': 'In the tree' }),
    purpose: 'Connect all vertices with the smallest total weight. The components work independently, so it suits parallel computers.',
    idea: 'The cheapest edge that leaves a component is always safe, so all components can choose at the same time.',
    how: ['Start with every vertex as its own component.', 'Each component picks its cheapest edge to another component.', 'Add all picked edges and merge the components. An edge picked from both sides counts once.', 'Repeat until no edge leaves any component.'],
    structures: 'The list of edges, the cheapest edge of each component, and a Disjoint Set Union with path compression and union by size.',
    complexity: [
      ['Best case', 'O(E)', 'One phase connects everything, for a connected graph.'],
      ['Average and worst case', 'O(E log V)', 'Each phase looks at all edges and at least halves the number of components that can still grow.'],
      ['Space', 'O(V + E)', 'The edges and the disjoint sets.'],
    ],
    limits: [...MST_LIMITS, 'Equal weights need one fixed rule, or a cycle could appear. Here the edge entered first wins.'],
    reading: 'The highlighted edges form the tree. The number of phases is at most about log₂ V.',
  },
  'cycle-dfs': {
    description: 'Finds out whether a graph contains a cycle by searching depth first.',
    legend: legend('active target frontier visited cycle', 'current selected rejected cycle', { 'node:frontier': 'On the current path', 'edge:selected': 'Tree edge', 'edge:rejected': 'No cycle' }),
    purpose: 'Decide whether a graph contains a cycle, for example whether tasks wait for each other in a circle.',
    idea: 'While searching deeper, an edge that leads back to the current path closes a cycle. Such an edge is called a back edge.',
    how: ['Start at a vertex that was not visited and put it on the current path.', 'Follow an edge to a new vertex and go deeper.', 'Directed graph: an edge to a vertex on the current path is a cycle, an edge to a finished vertex is not.', 'Undirected graph: any visited neighbor is a cycle, except over the edge we came through.', 'When all edges of a vertex are checked, it is finished and leaves the path.'],
    structures: 'A state for each vertex (not visited, on the current path, finished), its parent, and the recursion stack.',
    complexity: [
      ['Best case', 'O(V)', 'A cycle is found right away, after the states are prepared.'],
      ['Average and worst case', 'O(V + E)', 'Every vertex and every edge is looked at once (an undirected edge from both sides).'],
      ['Space', 'O(V)', 'States, parents and the recursion stack.'],
    ],
    limits: ['The search stops at the first cycle. It does not list all of them.', 'The rule for undirected graphs is wrong for directed ones, and the other way round.', 'In a directed graph A → B and B → A are already a cycle. In an undirected graph a single edge is not.'],
    reading: 'If there is a cycle, one is highlighted. Otherwise every vertex was finished without a back edge.',
  },
  'cycle-bfs': {
    description: 'Finds out whether a graph contains a cycle with a queue. Directed and undirected graphs use different methods.',
    legend: legend('active target frontier visited rejected cycle', 'current relaxed selected rejected cycle', { 'node:frontier': 'In the queue', 'node:visited': 'Processed', 'node:rejected': 'Cannot be processed', 'edge:relaxed': 'New vertex found', 'edge:selected': 'Tree edge', 'edge:rejected': 'Ignored or removed' }),
    purpose: 'Decide whether a graph contains a cycle without recursion.',
    idea: 'Undirected graph: a second way to a visited vertex closes a cycle. Directed graph: vertices without incoming edges cannot be on a cycle, so they are removed until none is left.',
    how: ['Undirected: run a BFS and remember the edge through which each vertex was reached.', 'Undirected: a visited neighbor over any other edge means a cycle.', 'Directed: count the incoming edges (indegree) of every vertex.', 'Directed: put vertices with indegree 0 into the queue, process them, and lower the indegree of their neighbors.', 'Directed: if the queue is empty before all vertices are processed, the rest contains a cycle.'],
    structures: 'A queue, and for each vertex its parent (undirected) or its indegree (directed).',
    complexity: [
      ['Best case', 'O(V)', 'Undirected: a cycle is found right away. A directed graph always needs O(V + E), because the indegrees must be counted.'],
      ['Average and worst case', 'O(V + E)', 'Every vertex and every edge is processed once (an undirected edge from both sides).'],
      ['Space', 'O(V)', 'Queue, parents or indegrees.'],
    ],
    limits: ['The parent check must not be used for directed graphs: two paths to the same vertex are not a directed cycle.', 'One cycle is shown, not all of them.', 'In a directed graph, a vertex behind a cycle cannot be processed either, although it is not on the cycle.'],
    reading: 'If there is a cycle, one is highlighted. Otherwise all vertices could be processed.',
  },
};
