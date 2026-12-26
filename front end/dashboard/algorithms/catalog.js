/* All algorithms by category, for the sidebar and the routes. Plain data, loaded with the dashboard; the module itself loads on first visit. */
import { CATEGORIES as PHASE_1 } from './Phase 1/catalog.js';
import { ADDITIONS, NEW_CATEGORIES } from './Phase 2/catalog.js';

export const CATEGORIES = [
  ...PHASE_1.map((c) => ({ ...c, algorithms: [...c.algorithms, ...(ADDITIONS[c.id] ?? [])] })),
  ...NEW_CATEGORIES,
];

const ALL = CATEGORIES.flatMap((c) => c.algorithms.map((a) => ({ ...a, category: c.title })));
export const algorithmById = (id) => ALL.find((a) => a.id === id);
export const algorithmPath = (id = ALL[0].id) => `/app/algorithms/${id}`;
