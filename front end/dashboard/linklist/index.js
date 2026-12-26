/*
 * Linked List module entry, loaded lazily by the dashboard for /app/linked-list/*.
 *
 * Each phase contributes one list-type adapter. To add a phase: write its adapter
 * in "phase N/", set `ready: true` for it in shared/config/listTypes.js, and add
 * it to the list below. The shared operations, workspace and visualization are
 * reused unchanged (see README.md).
 */
import './shared/styles/linked-list.css';
import { createLinkedListModule } from './shared/components/LinkedListRoutes.jsx';
import singly from './phase 1/index.js';
import doubly from './phase 2/index.js';
import circularSingly from './phase 3/index.js';
import circularDoubly from './phase 4/index.js';

export default createLinkedListModule([singly, doubly, circularSingly, circularDoubly]);
