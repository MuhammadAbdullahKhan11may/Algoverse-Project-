import { toAdjacencyMatrix } from '../model/representations.js';

/* Rows are sources, columns are destinations. A missing edge is 0, but "–" in a weighted graph, where 0 is a weight. */
export default function AdjacencyMatrix({ graph }) {
  const { directed, weighted } = graph;
  const { vertices, cells } = toAdjacencyMatrix(graph);
  const noEdge = weighted ? '–' : 0;
  return (
    <>
      <div className="gr-box" tabIndex={0} role="group" aria-label="Adjacency matrix (scrolls inside its box when it is large)">
        <table className="gr-matrix">
          <thead>
            <tr>
              <td aria-hidden="true" />
              {vertices.map((v) => <th key={v.id} scope="col">{v.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {vertices.map((row, i) => (
              <tr key={row.id}>
                <th scope="row">{row.label}</th>
                {vertices.map((column, j) => (
                  <td key={column.id} className={cells[i][j] === null ? undefined : 'is-edge'} data-cell={`${row.label},${column.label}`}>{cells[i][j] ?? noEdge}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="arr-count">
        {directed ? 'Row = source, column = destination.' : 'The matrix is symmetric, because an undirected edge counts in both directions.'}
        {weighted ? ' A cell holds the weight of the edge, which can be 0; – means no edge.' : ' 1 means an edge, 0 means no edge.'}
      </p>
    </>
  );
}
