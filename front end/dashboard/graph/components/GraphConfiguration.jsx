import { setWeighted } from '../model/graph.js';
import Switch from './Switch.jsx';

const DIRECTIONS = [{ id: false, label: 'Undirected' }, { id: true, label: 'Directed' }];
const WEIGHTS = [{ id: false, label: 'Unweighted' }, { id: true, label: 'Weighted' }];

/* Direction and weight of the graph. `editor` comes from useGraphEditor. */
export default function GraphConfiguration({ editor: { graph, apply, changeDirection } }) {
  return (
    <>
      <Switch label="Graph direction" options={DIRECTIONS} value={graph.directed} onChange={changeDirection} />
      <Switch label="Edge weight" options={WEIGHTS} value={graph.weighted} onChange={(weighted) => apply(setWeighted(graph, weighted))} />
    </>
  );
}
