/* Logic and invariant tests for the deque. Run: node tests/logic.test.mjs */
import { dequeLogic } from '../../shared/testing/dequeLogic.mjs';
import { Deque } from '../deque.js';
import { OPERATIONS } from '../dequeCatalog.js';

dequeLogic({ OPERATIONS, Deque });
