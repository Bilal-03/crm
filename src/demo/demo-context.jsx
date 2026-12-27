import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { createDemoApiClient } from './demo-api-client.js';
import { DEMO_USER } from './demo-data.js';

const DemoContext = createContext({ isDemo: false, demoUser: null, demoApi: null, resetDemo: () => {}, resetVersion: 0 });

export function DemoModeProvider({ isDemo = false, children }) {
  const demoApi = useMemo(() => (isDemo ? createDemoApiClient() : null), [isDemo]);
  const [resetVersion, setResetVersion] = useState(0);

  const resetDemo = useCallback(() => {
    demoApi?.reset();
    setResetVersion(version => version + 1);
  }, [demoApi]);

  const value = useMemo(() => ({
    isDemo,
    demoUser: isDemo ? DEMO_USER : null,
    demoApi,
    resetDemo,
    resetVersion,
  }), [isDemo, demoApi, resetDemo, resetVersion]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemoMode() {
  return useContext(DemoContext);
}
