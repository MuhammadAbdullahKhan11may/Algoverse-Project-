/* Learning Panel texts. They describe the ideas in general and never refer to a run on the user's graph. */
export const TECHNIQUE_CONTENT = {
  bfs: {
    description: 'Explores neighboring vertices level by level. It conceptually uses a queue to manage the next vertices to visit.',
    steps: [
      ['Begin at a starting vertex', 'Choose any vertex as the start. It forms level 0.'],
      ['Consider its neighbors', 'All vertices that share an edge with the start form level 1. In a directed graph only outgoing edges count.'],
      ['Organize them with a queue', 'Newly discovered vertices join the rear of the queue, and the next vertex is taken from the front. So vertices are handled in the order they were discovered.'],
      ['Continue level by level', 'Because of the queue, every vertex of one level is handled before the next level begins. Vertices already discovered are not added again.'],
    ],
  },
  dfs: {
    description: 'Explores one branch as deeply as possible before backtracking.',
    steps: [
      ['Begin at a starting vertex', 'Choose any vertex as the start and mark it, so that it is not explored twice.'],
      ['Explore an adjacent branch', 'Pick one neighbor that has not been visited and move on to it. The other neighbors wait.'],
      ['Continue deeper', 'Do the same from the new vertex. The path grows until a vertex has no unvisited neighbors.'],
      ['Backtrack', 'Go back to the previous vertex and try its next unvisited neighbor. The search ends when it has backtracked past the start.'],
    ],
  },
  'iterative-dfs': {
    description: 'Uses an explicit stack to manage the traversal process instead of recursive function calls.',
    steps: [
      ['Keep an explicit stack', 'The program creates its own stack of vertices that still have to be explored. At first it holds only the starting vertex.'],
      ['Pop a vertex', 'A loop takes the vertex from the top of the stack. If it was visited before, it is skipped.'],
      ['Push its neighbors', 'The unvisited neighbors of that vertex are pushed on top of the stack.'],
      ['Let the stack control the order', 'The last vertex pushed is the first one popped, so the search goes deeper first. Older vertices further down are the branches to return to. An empty stack ends the loop.'],
    ],
  },
  'recursive-dfs': {
    description: 'Uses recursion and the program call stack to explore vertices and backtrack.',
    steps: [
      ['Call the function for a vertex', 'The function marks its vertex as visited. The first call gets the starting vertex.'],
      ['Explore the neighbors', 'It looks at the neighbors one after the other and calls itself for each one that has not been visited.'],
      ['Let the call stack remember the path', 'Each waiting call stays on the call stack, together with its place in the list of neighbors. No other stack is needed.'],
      ['Return to backtrack', 'A call returns when its vertex has no unvisited neighbors left. The previous call then continues where it stopped: this is the backtracking.'],
    ],
  },
};

export const REPRESENTATIONS = {
  graphical: {
    label: 'Graphical View',
    description: 'Vertices are circles and edges are lines between them. Positions are only for reading: moving a vertex does not change the graph.',
  },
  list: {
    label: 'Adjacency List',
    description: 'Every vertex has a linked list of its neighbors. It needs O(V + E) memory, which suits graphs with few edges.',
  },
  matrix: {
    label: 'Adjacency Matrix',
    description: 'Row i, column j holds the edge from vertex i to vertex j. In an unweighted graph, 0 means no edge. In a weighted graph, – means no edge because 0 is a valid edge weight. Checking one edge takes O(1), but the table needs O(V²) memory.',
  },
};
