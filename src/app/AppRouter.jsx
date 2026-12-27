import React, { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '../ErrorBoundary.jsx';
import { DemoModeProvider } from '../demo/demo-context.jsx';
import { APP_ROUTE_PATHS } from './routes.js';

const CRMApp = lazy(() => import('../../crm-system.jsx'));

const demoEnabled = import.meta.env.VITE_DEMO_ENABLED !== 'false';

function RoutedCRMApp({ isDemo = false }) {
  return (
    <ErrorBoundary>
      <DemoModeProvider isDemo={isDemo}>
        <Suspense
          fallback={(
            <div className="min-h-screen bg-[#F4F8FB] p-6 md:p-8" aria-busy="true" aria-label="Loading CRM application">
              <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
                <div className="h-10 w-56 rounded-lg bg-slate-200" />
                <div className="h-72 rounded-2xl bg-white shadow-sm" />
              </div>
            </div>
          )}
        >
          <CRMApp />
        </Suspense>
      </DemoModeProvider>
    </ErrorBoundary>
  );
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      {demoEnabled && (
        <>
          <Route path="/demo" element={<Navigate to="/demo/dashboard" replace />} />
          {APP_ROUTE_PATHS.map(route => (
            <Route key={`demo-${route.id}-${route.path}`} path={`/demo${route.path}`} element={<RoutedCRMApp isDemo />} />
          ))}
        </>
      )}
      {APP_ROUTE_PATHS.map(route => (
        <Route key={`${route.id}-${route.path}`} path={route.path} element={<RoutedCRMApp />} />
      ))}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
