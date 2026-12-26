/* One small graph per algorithm of Phase 2, in the format of the Phase 1 examples. */
import { buildExample } from '../../Phase 1/learning/examples.js';

const TASKS = { A: [0.03, 0.2], B: [0.03, 0.8], C: [0.33, 0.5], D: [0.62, 0.12], E: [0.62, 0.88], F: [0.95, 0.5] };
const THREE_PARTS = { A: [0.04, 0.12], B: [0.3, 0.08], C: [0.17, 0.62], D: [0.6, 0.1], E: [0.94, 0.12], F: [0.62, 0.68], G: [0.92, 0.72], H: [0.36, 0.92] };
const TWO_LOOPS = { A: [0.03, 0.12], B: [0.03, 0.88], C: [0.27, 0.5], D: [0.5, 0.12], E: [0.5, 0.88], F: [0.74, 0.5], G: [0.97, 0.5] };
const STRONG = { directed: true, weighted: false, spots: TWO_LOOPS, edges: 'AB BC CA CD DE EF FD FG' };

const SPECS = {
  'cycle-union-find': { directed: false, weighted: false, spots: TASKS, edges: 'AC DF BC DE CD EF CE' },
  'topological-dfs': { directed: true, weighted: false, spots: TASKS, edges: 'AC BC AD CD CE DF EF' },
  kahn: { directed: true, weighted: false, spots: TASKS, edges: 'AC BC AD CD CE DF EF' },
  'connected-components': { directed: false, weighted: false, spots: THREE_PARTS, edges: 'AB BC CA DE DF EG' },
  'scc-kosaraju': STRONG,
  'scc-tarjan': STRONG,
  bridges: { directed: false, weighted: false, spots: TWO_LOOPS, edges: 'AB BC CA CF DE EF FD FG' },
};

export const exampleOf = (id) => buildExample(SPECS[id]);
