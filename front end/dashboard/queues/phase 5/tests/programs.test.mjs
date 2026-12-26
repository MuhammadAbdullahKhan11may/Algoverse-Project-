/* C++ / Python / app comparison for the circular deque. Run: node tests/programs.test.mjs <empty work folder> */
import { dequePrograms } from '../../shared/testing/dequePrograms.mjs';
import { CIRCULAR_DEQUE } from '../circularDeque.js';
import { OPERATIONS } from '../circularDequeCatalog.js';

await dequePrograms({ OPERATIONS, adapter: CIRCULAR_DEQUE, folder: process.argv[2] });
