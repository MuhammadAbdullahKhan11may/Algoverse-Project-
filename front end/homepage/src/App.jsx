import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Home from './pages/Home.jsx';

// The learning workspace lives in front end/dashboard/ and loads only when /app is opened.
const ArrayDashboard = lazy(() => import('../../dashboard/arrays/phase 1/index.js'));

function DashboardLoading() {
  return <div className="dashboard-loading" role="status">Loading the AlgoVerse workspace…</div>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/app/*"
          element={(
            <Suspense fallback={<DashboardLoading />}>
              <ArrayDashboard />
            </Suspense>
          )}
        />
        <Route path="*" element={<Home />} />
      </Routes>
    </MotionConfig>
  );
}
