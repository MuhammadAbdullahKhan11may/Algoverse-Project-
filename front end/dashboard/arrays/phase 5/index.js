/* Array module, Phase 5 (Deletion: at the beginning, at the end, at an index, by value).
   Routed by the shared Array dashboard (phase 1/components/ArrayDashboard.jsx) at /app/array/deletion.
   The array row, banner and result styles are Phase 3's and the option cards, fields, original row,
   index changes and statistics grid are Phase 4's (imported here too, so this phase does not depend
   on import order; the bundler includes each stylesheet once). */
import '../phase 3/styles/visualization.css';
import '../phase 3/styles/sorting.css';
import '../phase 3/styles/responsive.css';
import '../phase 4/styles/insertion.css';
import '../phase 4/styles/visualization.css';
import '../phase 4/styles/responsive.css';
import './styles/deletion.css';
import './styles/visualization.css';
import './styles/responsive.css';

export { default } from './components/DeletionWorkspace.jsx';
