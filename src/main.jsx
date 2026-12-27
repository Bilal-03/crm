import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { ClerkProvider } from '@clerk/clerk-react'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import AppRouter from './app/AppRouter.jsx'
import { AppProviders } from './app/AppProviders.jsx'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
const clerkDeploymentMode = (import.meta.env.VITE_CLERK_DEPLOYMENT_MODE || 'production').trim().toLowerCase()
const isProductionTestKey = clerkDeploymentMode !== 'development' && PUBLISHABLE_KEY?.startsWith('pk_test_')
const isDemoPath = typeof window !== 'undefined' && (window.location.pathname === '/demo' || window.location.pathname.startsWith('/demo/'))
const demoEnabled = import.meta.env.VITE_DEMO_ENABLED !== 'false'

const root = ReactDOM.createRoot(document.getElementById('root'))

root.render(
  <React.StrictMode>
    {PUBLISHABLE_KEY && !isProductionTestKey ? (
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
        <AppProviders>
          <ErrorBoundary>
            <AppRouter />
          </ErrorBoundary>
        </AppProviders>
      </ClerkProvider>
    ) : isDemoPath && demoEnabled ? (
      <AppProviders>
        <ErrorBoundary>
          <AppRouter />
        </ErrorBoundary>
      </AppProviders>
    ) : (
      <main className="min-h-screen grid place-items-center bg-[#F4F8FB] p-6">
        <section className="max-w-lg rounded-2xl border border-[#D9E5EC] bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-[#0F2438]">Application configuration is incomplete</h1>
          <p className="mt-2 text-sm text-[#627D98]">
            {isProductionTestKey
              ? 'Production builds must use a live Clerk publishable key (pk_live_…) or set VITE_CLERK_DEPLOYMENT_MODE=development for deliberate non-production builds.'
              : 'Set VITE_CLERK_PUBLISHABLE_KEY and rebuild the application.'}
          </p>
          {demoEnabled && (
            <a
              href="/demo/dashboard"
              className="crm-btn crm-btn-primary mt-5 inline-flex"
            >
              Explore Interactive Demo (No Sign-in Required)
            </a>
          )}
        </section>
      </main>
    )}
  </React.StrictMode>,
)
