import { toAdjacencyList } from '../model/representations.js';

/* An array of vertices, each pointing to the linked list of its neighbors. */
export default function AdjacencyList({ graph }) {
  const { directed, weighted } = graph;
  return (
    <>
      <div className="gr-box" tabIndex={0} role="group" aria-label="Adjacency list (scrolls inside its box when it is wide)">
        <ul className="gr-list">
          {toAdjacencyList(graph).map(({ vertex, neighbors }) => (
            <li key={vertex.id} className="gr-list__row" data-vertex={vertex.label}>
              <span className="gr-list__head">{vertex.label}</span>
              {neighbors.map((n) => (
                <span key={n.edge} className="gr-list__link">
                  <span className="gr-list__node" data-neighbor={n.vertex.label} data-weight={weighted ? n.weight : undefined}>
                    <span>{n.vertex.label}</span>
                    {weighted && <span className="gr-list__weight">{n.weight}</span>}
                  </span>
                </span>
              ))}
              <span className="gr-list__link"><span className="gr-list__null">null</span></span>
              {!neighbors.length && <span className="gr-list__none">no {directed ? 'outgoing ' : ''}neighbors</span>}
            </li>
          ))}
        </ul>
      </div>
      <p className="arr-count">
        {directed ? 'Each list holds only the outgoing neighbors of its vertex.' : 'Each edge appears in two lists, once for each of its vertices.'}
        {weighted && ' The second field of a node is the weight of the edge.'} Neighbors stand in the order their edges were added.
      </p>
    </>
  );
}
