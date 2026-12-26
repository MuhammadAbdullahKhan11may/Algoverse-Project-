import HashCanvas from './HashCanvas.jsx';
import { loadFactor } from '../execution/HashRun.js';

const OTHER_KEY = ['compared', 'Other key', 'same index, or a taken slot'];
const COMPARING = ['comparing', 'Comparing', 'its key with the key'];
const LEGENDS = (open) => ({
  indexOrder: [['current', 'Current', 'being printed'], ['visited', 'Visited', 'already printed']],
  lookup: [COMPARING, OTHER_KEY, ['match', 'Match', 'holds the key']],
  bubble: [['current', 'Copied', 'the original stays'], ['comparing', 'Comparing', 'neighbours in the list'], ['swapping', 'Swapping', 'changing places'], ['sorted', 'Final', 'in its final place']],
  put: [['new', 'New entry', 'not in the table yet'], COMPARING, OTHER_KEY, ['inserted', 'Stored', 'new or updated']],
  remove: [COMPARING, OTHER_KEY, ['match', 'Match', 'will be deleted'], ...(open ? [] : [['deleting', 'Unlinked', 'not freed yet']])],
});

const RESULT_TITLES = {
  found: 'Key Found', 'not-found': 'Key Not Found', updated: 'Value Updated', traversal: 'Traversal Completed',
  sorting: 'Sorting Completed · Table Unchanged', insertion: 'Insertion Completed', deletion: 'Deletion Completed',
};

/* What the shared visualization card shows for one technique. */
export const hashView = (technique) => {
  const { open } = technique;
  return {
    Canvas: HashCanvas,
    legends: LEGENDS(open),
    resultTitles: { ...RESULT_TITLES, overflow: technique.prime ? 'No Free Slot Reached' : 'Table Full' },
    direction: 'key:value',
    tiles: ({ stats: st, variant, capacity, table }, n) => {
      const lookup = [...(open ? [['Probes', st.probes, `of ${technique.probes(capacity)}`]] : []), ['Comparisons', st.comparisons, null], ['Collisions', st.collisions, null]];
      return [
        ...({
          indexOrder: [['Visited', st.visited ?? 0, `of ${Math.min(n, table.count)}`]],
          bubble: [['Comparisons', st.comparisons, null], ['Swaps', st.swaps ?? 0, `in ${st.passes ?? 0} pass${st.passes === 1 ? '' : 'es'}`]],
        }[variant] ?? lookup),
        ['Entries n', table.count, `m = ${capacity}`],
        ['Load factor', loadFactor(table.count, capacity), null],
        ...(open ? [['Tombstones', table.tombstones, null]] : []),
      ];
    },
    pointerLegend: open ? (
      <>
        <li><span className="viz-swatch hsh-swatch-empty" aria-hidden="true" /><strong>Empty slot</strong> never used</li>
        <li><span className="viz-swatch hsh-swatch-tombstone" aria-hidden="true" /><strong>Tombstone</strong> deleted, a search goes on</li>
      </>
    ) : <li><span className="viz-swatch hsh-swatch-empty" aria-hidden="true" /><strong>Empty bucket</strong> its pointer is null</li>,
  };
};
