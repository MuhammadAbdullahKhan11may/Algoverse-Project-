/* Logic, texts and examples of all phases, for the workspace. Loaded with the module. */
import { ALGORITHMS as PHASE_1, executeAlgorithm } from './Phase 1/algorithms/index.js';
import { CONTENT as CONTENT_1 } from './Phase 1/learning/content.js';
import { exampleOf as exampleOf1 } from './Phase 1/learning/examples.js';
import { ALGORITHMS as PHASE_2 } from './Phase 2/algorithms/index.js';
import { CONTENT as CONTENT_2 } from './Phase 2/learning/content.js';
import { exampleOf as exampleOf2 } from './Phase 2/learning/examples.js';

export const ALGORITHMS = { ...PHASE_1, ...PHASE_2 };
export const CONTENT = { ...CONTENT_1, ...CONTENT_2 };
export const exampleOf = (id) => (id in PHASE_2 ? exampleOf2(id) : exampleOf1(id));
export const execute = (id, problem) => executeAlgorithm(ALGORITHMS[id], problem);
