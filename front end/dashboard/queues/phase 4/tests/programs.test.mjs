/* C++ / Python / app comparison for the deque. Run: node tests/programs.test.mjs <empty work folder> */
import { dequePrograms } from '../../shared/testing/dequePrograms.mjs';
import { DEQUE } from '../deque.js';
import { OPERATIONS } from '../dequeCatalog.js';

await dequePrograms({ OPERATIONS, adapter: DEQUE, folder: process.argv[2] });
