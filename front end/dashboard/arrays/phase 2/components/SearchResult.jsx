import { CircleCheck, CircleX } from 'lucide-react';
import { SEARCH_ALGORITHMS } from '../algorithms/searchInfo.js';

/* Final result panel, shown on the last execution state. */
export default function SearchResult({ state, sortedCopy }) {
  const { result, target } = state;
  const algorithm = SEARCH_ALGORITHMS[state.algorithm].label;
  const Icon = result.found ? CircleCheck : CircleX;

  return (
    <div className={`srch-result ${result.found ? 'is-found' : 'is-notfound'}`} role="status">
      <Icon aria-hidden="true" />
      <div>
        <p className="srch-result__title">{result.found ? 'Target Found Successfully' : 'Target Not Found'}</p>
        <p className="srch-result__line">
          {result.found
            ? <>Target {target} found at index {result.index}{sortedCopy ? ' of the sorted working array' : ''}.</>
            : <>{target} is not in the array.</>}
        </p>
        <dl className="srch-result__facts">
          <div><dt>Target value</dt><dd>{target}</dd></div>
          {result.found && <div><dt>Found index</dt><dd>{result.index}</dd></div>}
          <div><dt>{result.found ? 'Comparisons' : 'Total comparisons'}</dt><dd>{result.comparisons}</dd></div>
          <div><dt>Algorithm</dt><dd>{algorithm}</dd></div>
          {!result.found && state.algorithm === 'binary' && (
            <div><dt>Final low / high</dt><dd>low = {result.low}, high = {result.high}</dd></div>
          )}
        </dl>
        {!result.found && <p className="srch-result__reason"><strong>Why the search stopped:</strong> {result.reason}</p>}
      </div>
    </div>
  );
}
