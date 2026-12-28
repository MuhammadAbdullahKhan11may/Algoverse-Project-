import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownNarrowWide, ArrowLeftRight, Boxes, Combine, GitBranch, Grid3x3, Info, Layers, ListOrdered, Navigation, RefreshCw, Repeat, RotateCw, Route as RouteIcon, Rows3, Sprout, Undo2, Unlink, Unplug, Workflow,
} from 'lucide-react';
import ArrayNavbar from './ArrayNavbar.jsx';
import ArraySidebar, { OPERATIONS as ARRAY_OPERATIONS } from './ArraySidebar.jsx';
import { VizMoreProvider } from './VizMore.jsx';
import TraversalWorkspace from './TraversalWorkspace.jsx';
import SearchWorkspace from '../../phase 2/index.js';
import SortingWorkspace from '../../phase 3/index.js';
import InsertionWorkspace from '../../phase 4/index.js';
import DeletionWorkspace from '../../phase 5/index.js';
import { WorkspaceMemoryContext, useWorkspaceMemoryStore } from '../hooks/useWorkspaceMemory.js';
import ListTypeOverlay from '../../../linklist/shared/components/ListTypeOverlay.jsx';
import { LIST_OPERATIONS, LIST_TYPES, listPath, listTypeById } from '../../../linklist/shared/config/listTypes.js';
import StackPicker from '../../../stacks/phase 1/components/StackPicker.jsx';
import { STACK_OPERATIONS, STACK_TYPES, stackPath } from '../../../stacks/phase 1/stackTypes.js';
import QueuePicker from '../../../queues/shared/components/QueuePicker.jsx';
import { QUEUE_OPERATIONS, QUEUE_TYPES, queuePath, queueTypeById } from '../../../queues/shared/queueTypes.js';
import HashPicker from '../../../hashtable/components/HashPicker.jsx';
import { HASH_OPERATIONS, HASH_TYPES, hashPath, hashTypeById } from '../../../hashtable/hashTypes.js';
import TreePicker from '../../../trees/shared/components/TreePicker.jsx';
import { TREE_OPERATIONS, TREE_TYPES, treePath, treeTypeById } from '../../../trees/shared/treeTypes.js';
import { GRAPH_TECHNIQUES, graphPath, techniqueById } from '../../../graph/techniques.js';
import { CATEGORIES, algorithmById, algorithmPath } from '../../../algorithms/catalog.js';

// The Linked List module (its workspace, visualization and algorithms) loads on first visit.
const LinkedListModule = lazy(() => import('../../../linklist/index.js'));
const StackModule = lazy(() => import('../../../stacks/phase 1/index.js'));
const LinkedStackModule = lazy(() => import('../../../stacks/phase 2/index.js'));
const LinearQueueModule = lazy(() => import('../../../queues/phase 1/index.js'));
const CircularQueueModule = lazy(() => import('../../../queues/phase 2/index.js'));
const PriorityQueueModule = lazy(() => import('../../../queues/phase 3/index.js'));
const DequeModule = lazy(() => import('../../../queues/phase 4/index.js'));
const CircularDequeModule = lazy(() => import('../../../queues/phase 5/index.js'));
const HashModule = lazy(() => import('../../../hashtable/index.js'));
const BstModule = lazy(() => import('../../../trees/BST/index.js'));
const AvlModule = lazy(() => import('../../../trees/AVL/index.js'));
const HeapModule = lazy(() => import('../../../trees/Heap tree/index.js'));
const GraphModule = lazy(() => import('../../../graph/index.js'));
const AlgorithmsModule = lazy(() => import('../../../algorithms/Phase 1/index.js'));
const ICON_BY_OPERATION = Object.fromEntries(ARRAY_OPERATIONS.map((op) => [op.id, op.Icon]));
const LIST_SIDEBAR_OPERATIONS = LIST_OPERATIONS.map((op) => ({ ...op, Icon: ICON_BY_OPERATION[op.id] }));
const STACK_SIDEBAR_OPERATIONS = STACK_OPERATIONS.map((op) => ({ ...op, Icon: ICON_BY_OPERATION[op.id] }));
const QUEUE_SIDEBAR_OPERATIONS = QUEUE_OPERATIONS.map((op) => ({ ...op, Icon: ICON_BY_OPERATION[op.id] }));
const HASH_SIDEBAR_OPERATIONS = HASH_OPERATIONS.map((op) => ({ ...op, Icon: ICON_BY_OPERATION[op.id] }));
const TREE_SIDEBAR_OPERATIONS = TREE_OPERATIONS.map((op) => ({ ...op, Icon: ICON_BY_OPERATION[op.id] }));
const TECHNIQUE_ICONS = { bfs: Rows3, dfs: GitBranch, 'iterative-dfs': Layers, 'recursive-dfs': Repeat };
const GRAPH_SIDEBAR_TECHNIQUES = GRAPH_TECHNIQUES.map((t) => ({ ...t, Icon: TECHNIQUE_ICONS[t.id] }));
const ALGORITHM_ICONS = {
  dijkstra: RouteIcon, 'bellman-ford': Repeat, 'floyd-warshall': Grid3x3, 'a-star': Navigation, 'bidirectional-bfs': ArrowLeftRight,
  prim: Sprout, kruskal: ListOrdered, boruvka: Combine, 'cycle-dfs': Undo2, 'cycle-bfs': RotateCw,
  'cycle-union-find': Unplug, 'topological-dfs': Workflow, kahn: ArrowDownNarrowWide,
  'connected-components': Boxes, 'scc-kosaraju': RefreshCw, 'scc-tarjan': Layers, bridges: Unlink,
};
const ALGORITHM_GROUPS = CATEGORIES.map((c) => ({ ...c, operations: c.algorithms.map((a) => ({ ...a, Icon: ALGORITHM_ICONS[a.id], ready: true })) }));
const LIST_NOTE = {
  title: 'Linked List · Phases 1–4',
  text: 'All four types are available: Singly, Doubly, Circular Singly and Circular Doubly.',
};
const STACK_NOTE = {
  title: 'Stack · Phases 1–2',
  text: 'Both types are available: based on an array and based on a linked list.',
};
const QUEUE_NOTE = {
  title: 'Queue · Phase 5 of 5',
  text: 'All five types are available: Linear Queue, Circular Queue, Priority Queue, Deque and Circular Deque.',
};
const HASH_NOTE = {
  title: 'Hash Table · 3 techniques',
  text: 'Separate Chaining, Linear Probing and Quadratic Probing share the same data, so you can compare them.',
};
const TREE_NOTE = {
  title: 'Trees · Phases 1–3',
  text: 'All three types are available: Binary Search Tree, AVL Tree and Heap Tree.',
};
const GRAPH_NOTE = {
  title: 'Graph · Concepts',
  text: 'A technique changes the explanation on the right. Your graph stays as it is.',
};
const ALGORITHMS_NOTE = {
  title: 'Algorithms · Phases 1–2',
  text: 'All algorithms run on the graph of the Graphs module. Changes to it appear in both places.',
};

const TRAVERSAL_PATH = '/app/array/traversal';
const OPERATION_TITLES = {
  traversal: 'Array Traversal', searching: 'Array Searching', sorting: 'Array Sorting', insertion: 'Array Insertion',
  deletion: 'Array Deletion',
};

/* Dashboard shell: top navbar, operation sidebar (Array, Linked List, Stack, Queue, Hash Table, Trees, Graph or Algorithms), and the routed workspace. */
export default function ArrayDashboard() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const listMatch = pathname.match(/^\/app\/linked-list(?:\/([\w-]+))?(?:\/(\w+))?/);
  const listType = listMatch ? (listTypeById(listMatch[1])?.ready ? listTypeById(listMatch[1]) : LIST_TYPES[0]) : null;
  const stackMatch = pathname.match(/^\/app\/stack(?:\/([\w-]+))?(?:\/(\w+))?/);
  const stackType = stackMatch ? STACK_TYPES.find((t) => t.id === stackMatch[1]) ?? STACK_TYPES[0] : null;
  const queueMatch = pathname.match(/^\/app\/queue(?:\/([\w-]+))?(?:\/(\w+))?/);
  const queueType = queueMatch ? (queueTypeById(queueMatch[1])?.ready ? queueTypeById(queueMatch[1]) : QUEUE_TYPES[0]) : null;
  const hashMatch = pathname.match(/^\/app\/hash-table(?:\/([\w-]+))?(?:\/(\w+))?/);
  const hashType = hashMatch ? hashTypeById(hashMatch[1]) ?? HASH_TYPES[0] : null;
  const treeMatch = pathname.match(/^\/app\/trees(?:\/([\w-]+))?(?:\/(\w+))?/);
  const treeType = treeMatch ? (treeTypeById(treeMatch[1])?.ready ? treeTypeById(treeMatch[1]) : TREE_TYPES[0]) : null;
  const graphMatch = pathname.match(/^\/app\/graphs(?:\/([\w-]+))?/);
  const algorithmMatch = pathname.match(/^\/app\/algorithms(?:\/([\w-]+))?/);
  const activeModule = listMatch ? 'linked-list' : stackMatch ? 'stack' : queueMatch ? 'queue' : hashMatch ? 'hash-table' : treeMatch ? 'trees' : graphMatch ? 'graphs' : algorithmMatch ? 'algorithms' : 'array';
  const activeOperation = (listMatch ? listMatch[2] : stackMatch ? stackMatch[2] : queueMatch ? queueMatch[2] : hashMatch ? hashMatch[2] : treeMatch ? treeMatch[2] : graphMatch ? graphMatch[1] : algorithmMatch ? algorithmMatch[1] : pathname.match(/^\/app\/array\/(\w+)/)?.[1]) ?? 'traversal';
  const [drawerOpen, setDrawerOpen] = useState(false); // sidebar drawer on small screens
  const [openPicker, setOpenPicker] = useState(null); // module whose type picker is open: 'linked-list', 'stack', 'queue', 'hash-table', 'trees' or null
  const [toast, setToast] = useState(null);
  // Per-operation workspace state that survives switching between operations (see useWorkspaceMemory).
  const workspaceMemory = useWorkspaceMemoryStore();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const previousTitle = document.title;
    return () => { document.title = previousTitle; };
  }, []);

  useEffect(() => {
    const listOperation = LIST_OPERATIONS.find((op) => op.id === activeOperation);
    const stackOperation = STACK_OPERATIONS.find((op) => op.id === activeOperation);
    const queueOperation = QUEUE_OPERATIONS.find((op) => op.id === activeOperation);
    const hashOperation = HASH_OPERATIONS.find((op) => op.id === activeOperation);
    const treeOperation = TREE_OPERATIONS.find((op) => op.id === activeOperation);
    document.title = activeModule === 'algorithms'
      ? `${algorithmById(activeOperation)?.label ?? 'Algorithms'} | AlgoVerse`
      : activeModule === 'graphs'
      ? `Graph${techniqueById(activeOperation) ? ` · ${techniqueById(activeOperation).short}` : ''} | AlgoVerse`
      : treeType
      ? `${treeType.short}${treeOperation ? ` ${treeOperation.label}` : ''} | AlgoVerse`
      : hashType
      ? `Hash Table (${hashType.label})${hashOperation ? ` ${hashOperation.label}` : ''} | AlgoVerse`
      : queueType
      ? `${queueType.label}${queueOperation ? ` ${queueOperation.label}` : ''} | AlgoVerse`
      : stackType
      ? `Stack (${stackType.short})${stackOperation ? ` ${stackOperation.label}` : ''} | AlgoVerse`
      : listType
      ? `${listType.label}${listOperation ? ` ${listOperation.label}` : ''} | AlgoVerse`
      : `${OPERATION_TITLES[activeOperation] ?? 'Array'} | AlgoVerse`;
  }, [activeOperation, listType, stackType, queueType, hashType, treeType, activeModule]);

  // Any navigation closes the type picker.
  useEffect(() => { setOpenPicker(null); }, [pathname]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const comingSoon = useCallback((name) => setToast({ id: Date.now(), text: `${name} is coming soon.` }), []);
  const openArray = useCallback(() => {
    setOpenPicker(null);
    if (!pathname.startsWith('/app/array/')) navigate(TRAVERSAL_PATH);
    setDrawerOpen(true);
  }, [navigate, pathname]);

  const selectModule = useCallback((id) => {
    if (id === 'graphs' || id === 'algorithms') { // no type picker: opens the module, or its sidebar when it is already open
      setOpenPicker(null);
      if (!pathname.startsWith(`/app/${id}`)) navigate(`/app/${id}`);
      setDrawerOpen(true);
      return;
    }
    setDrawerOpen(false);
    setOpenPicker((open) => (open === id ? null : id));
  }, [navigate, pathname]);
  const closePicker = useCallback(() => setOpenPicker(null), []);
  const selectListType = useCallback((type) => {
    setOpenPicker(null);
    if (listType?.id !== type.id) navigate(listPath(type.id));
  }, [navigate, listType]);
  const selectStackType = useCallback((type) => {
    setOpenPicker(null);
    if (stackType?.id !== type.id) navigate(stackPath(undefined, type.id));
  }, [navigate, stackType]);
  const selectQueueType = useCallback((type) => {
    setOpenPicker(null);
    if (queueType?.id !== type.id) navigate(queuePath(undefined, type.id));
  }, [navigate, queueType]);
  const selectHashType = useCallback((type) => {
    setOpenPicker(null);
    // The operation stays the same, so the techniques can be compared.
    if (hashType?.id !== type.id) navigate(hashPath(hashType ? activeOperation : undefined, type.id));
  }, [navigate, hashType, activeOperation]);
  const selectTreeType = useCallback((type) => {
    setOpenPicker(null);
    if (treeType?.id !== type.id) navigate(treePath(undefined, type.id));
  }, [navigate, treeType]);

  const selectOperation = useCallback((id) => {
    setDrawerOpen(false);
    if (id === activeOperation) return;
    navigate(listType ? listPath(listType.id, id) : stackType ? stackPath(id, stackType.id) : queueType ? queuePath(id, queueType.id) : hashType ? hashPath(id, hashType.id) : treeType ? treePath(id, treeType.id) : activeModule === 'graphs' ? graphPath(id) : activeModule === 'algorithms' ? algorithmPath(id) : `/app/array/${id}`);
  }, [navigate, activeOperation, listType, stackType, queueType, hashType, treeType, activeModule]);
  const openSidebar = useCallback(() => setDrawerOpen(true), []);

  return (
    <div className="dash">
      <ArrayNavbar
        activeModule={activeModule}
        onSelectArray={openArray}
        onSelectModule={selectModule}
        onComingSoon={comingSoon}
        openPicker={openPicker}
      />

      <div className="dash__body">
        <ArraySidebar
          activeOperation={activeOperation}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          onSelect={selectOperation}
          onComingSoon={comingSoon}
          {...(listType && {
            title: listType.label,
            operations: LIST_SIDEBAR_OPERATIONS,
            label: `${listType.label} operations`,
            note: LIST_NOTE,
          })}
          {...(stackType && {
            title: stackType.label,
            operations: STACK_SIDEBAR_OPERATIONS,
            label: `${stackType.label} operations`,
            note: STACK_NOTE,
          })}
          {...(queueType && {
            title: queueType.label,
            operations: QUEUE_SIDEBAR_OPERATIONS.map((op) => ({ ...op, hint: queueType.hints?.[op.id] ?? op.hint })),
            label: `${queueType.label} operations`,
            note: QUEUE_NOTE,
          })}
          {...(hashType && {
            title: hashType.label,
            operations: HASH_SIDEBAR_OPERATIONS,
            label: `${hashType.label} operations`,
            note: HASH_NOTE,
          })}
          {...(treeType && {
            title: treeType.short,
            operations: TREE_SIDEBAR_OPERATIONS,
            label: `${treeType.short} operations`,
            note: TREE_NOTE,
          })}
          {...(graphMatch && {
            title: 'Graph',
            listTitle: 'Graph Traversal',
            operations: GRAPH_SIDEBAR_TECHNIQUES,
            label: 'Graph traversal techniques',
            note: GRAPH_NOTE,
          })}
          {...(algorithmMatch && {
            title: 'Algorithms',
            eyebrow: 'On graphs',
            listTitle: 'Categories',
            groups: ALGORITHM_GROUPS,
            label: 'Algorithms',
            note: ALGORITHMS_NOTE,
          })}
        />
        <WorkspaceMemoryContext.Provider value={workspaceMemory}>
          <VizMoreProvider>
          <Routes>
            <Route index element={<Navigate to={TRAVERSAL_PATH} replace />} />
            <Route path="array/traversal" element={<TraversalWorkspace onOpenSidebar={() => setDrawerOpen(true)} />} />
            <Route path="array/searching" element={<SearchWorkspace onOpenSidebar={() => setDrawerOpen(true)} />} />
            <Route path="array/sorting" element={<SortingWorkspace onOpenSidebar={() => setDrawerOpen(true)} />} />
            <Route path="array/insertion" element={<InsertionWorkspace onOpenSidebar={() => setDrawerOpen(true)} />} />
            <Route path="array/deletion" element={<DeletionWorkspace onOpenSidebar={() => setDrawerOpen(true)} />} />
            <Route
              path="linked-list/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading linked list…</p></main>}>
                  <LinkedListModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="stack/linked-list/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading stack…</p></main>}>
                  <LinkedStackModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="stack/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading stack…</p></main>}>
                  <StackModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="queue/linear/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading queue…</p></main>}>
                  <LinearQueueModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="queue/circular/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading queue…</p></main>}>
                  <CircularQueueModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="queue/priority/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading queue…</p></main>}>
                  <PriorityQueueModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="queue/deque/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading queue…</p></main>}>
                  <DequeModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="queue/circular-deque/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading queue…</p></main>}>
                  <CircularDequeModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            {/* Unknown queue types open the linear queue. */}
            <Route path="queue/*" element={<Navigate to={queuePath()} replace />} />
            <Route
              path="hash-table/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading hash table…</p></main>}>
                  <HashModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="trees/bst/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading tree…</p></main>}>
                  <BstModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="trees/avl/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading tree…</p></main>}>
                  <AvlModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="trees/heap/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading heap…</p></main>}>
                  <HeapModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            {/* Unknown tree types open the binary search tree. */}
            <Route path="trees/*" element={<Navigate to={treePath()} replace />} />
            <Route
              path="graphs/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading graph…</p></main>}>
                  <GraphModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route
              path="algorithms/*"
              element={(
                <Suspense fallback={<main className="dash-center" aria-busy="true"><p className="dash-eyebrow">Loading algorithms…</p></main>}>
                  <AlgorithmsModule onOpenSidebar={openSidebar} />
                </Suspense>
              )}
            />
            <Route path="*" element={<Navigate to={TRAVERSAL_PATH} replace />} />
          </Routes>
          </VizMoreProvider>
        </WorkspaceMemoryContext.Provider>
        <ListTypeOverlay
          open={openPicker === 'linked-list'}
          currentType={listType?.id}
          onClose={closePicker}
          onSelect={selectListType}
          onUnavailable={(t) => comingSoon(`${t.label} (Linked List Phase ${t.phase})`)}
        />
        <StackPicker
          open={openPicker === 'stack'}
          currentType={stackType?.id}
          onClose={closePicker}
          onSelect={selectStackType}
          onUnavailable={(t) => comingSoon(`${t.label} (Stack Phase ${t.phase})`)}
        />
        <QueuePicker
          open={openPicker === 'queue'}
          currentType={queueType?.id}
          onClose={closePicker}
          onSelect={selectQueueType}
          onUnavailable={(t) => comingSoon(`${t.label} (Queue Phase ${t.phase})`)}
        />
        <HashPicker open={openPicker === 'hash-table'} currentType={hashType?.id} onClose={closePicker} onSelect={selectHashType} />
        <TreePicker
          open={openPicker === 'trees'}
          currentType={treeType?.id}
          onClose={closePicker}
          onSelect={selectTreeType}
          onUnavailable={(t) => comingSoon(`${t.label} (Trees Phase ${t.phase})`)}
        />
      </div>

      <div className="dash-toast-region" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              className="dash-toast"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25 }}
            >
              <Info aria-hidden="true" /> {toast.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
