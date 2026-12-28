const baseUrl = process.env.E2E_BASE_URL?.replace(/\/$/, '');
const publicOnly = process.env.E2E_PUBLIC_ONLY === '1';
const required = process.env.E2E_REQUIRED === '1';
const staticToken = process.env.E2E_CLERK_TOKEN;
const clerkSecretKey = process.env.CLERK_SECRET_KEY;
const clerkUserId = process.env.E2E_CLERK_USER_ID;

async function runPublicChecks(url) {
  for (const pagePath of ['/', '/demo/dashboard']) {
    const response = await fetch(`${url}${pagePath}`);
    if (!response.ok) throw new Error(`${pagePath} returned ${response.status}`);
    const html = await response.text();
    if (!html.includes('CRM Pro')) throw new Error(`${pagePath} did not return the CRM Pro SPA shell.`);
    console.log(`E2E public ${pagePath}: ${response.status}`);
  }

  const unauthApi = await fetch(`${url}/api/dashboard`);
  if (unauthApi.status !== 401) {
    throw new Error(`unauthenticated /api/dashboard returned ${unauthApi.status}, expected 401`);
  }
  const payload = await unauthApi.json().catch(() => null);
  if (payload?.error?.code !== 'unauthorized') {
    throw new Error(`unauthenticated /api/dashboard returned unexpected error contract: ${JSON.stringify(payload)}`);
  }
  console.log('E2E public /api/dashboard (unauth): 401 unauthorized');
}

async function mintClerkSessionToken(secretKey, userId) {
  const sessionRes = await fetch('https://api.clerk.com/v1/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user_id: userId }),
  });
  if (!sessionRes.ok) {
    throw new Error(`Clerk session create failed (${sessionRes.status}): ${await sessionRes.text()}`);
  }
  const session = await sessionRes.json();
  if (!session?.id) throw new Error('Clerk session create did not return a session id.');

  const tokenRes = await fetch(`https://api.clerk.com/v1/sessions/${encodeURIComponent(session.id)}/tokens`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expires_in_seconds: 60 }),
  });
  if (!tokenRes.ok) {
    await revokeClerkSession(secretKey, session.id);
    throw new Error(`Clerk session token mint failed (${tokenRes.status}): ${await tokenRes.text()}`);
  }
  const tokenPayload = await tokenRes.json();
  if (!tokenPayload?.jwt) {
    await revokeClerkSession(secretKey, session.id);
    throw new Error('Clerk session token mint did not return a jwt.');
  }
  return { sessionId: session.id, token: tokenPayload.jwt };
}

async function revokeClerkSession(secretKey, sessionId) {
  try {
    await fetch(`https://api.clerk.com/v1/sessions/${encodeURIComponent(sessionId)}/revoke`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.warn(`Warning: failed to revoke temporary Clerk session ${sessionId}:`, error?.message || error);
  }
}

if (!baseUrl) {
  if (required) {
    console.error('E2E smoke requires E2E_BASE_URL.');
    process.exit(1);
  }
  console.log('E2E smoke skipped: set E2E_BASE_URL to test a deployed environment.');
  process.exit(0);
}

if (publicOnly) {
  await runPublicChecks(baseUrl);
  process.exit(0);
}

let token = staticToken;
let ephemeralSessionId = null;

if (!token && clerkSecretKey && clerkUserId) {
  const minted = await mintClerkSessionToken(clerkSecretKey, clerkUserId);
  token = minted.token;
  ephemeralSessionId = minted.sessionId;
  console.log('E2E auth: minted temporary Clerk session token.');
}

if (!token) {
  if (required) {
    console.error('E2E smoke requires E2E_BASE_URL and either CLERK_SECRET_KEY + E2E_CLERK_USER_ID or E2E_CLERK_TOKEN.');
    process.exit(1);
  }
  console.log('E2E authenticated smoke skipped: set CLERK_SECRET_KEY + E2E_CLERK_USER_ID or E2E_CLERK_TOKEN.');
  process.exit(0);
}

try {
  const headers = { Authorization: `Bearer ${token}` };
  if (process.env.E2E_WORKSPACE_ID) headers['X-Workspace-Id'] = process.env.E2E_WORKSPACE_ID;

  for (const endpoint of ['/api/dashboard', '/api/automations?pageSize=10', '/api/communication-status']) {
    const response = await fetch(`${baseUrl}${endpoint}`, { headers });
    if (!response.ok) throw new Error(`${endpoint} returned ${response.status}: ${await response.text()}`);
    const payload = await response.json();
    if (!payload || !Object.prototype.hasOwnProperty.call(payload, 'data')) throw new Error(`${endpoint} returned an invalid API contract.`);
    console.log(`E2E ${endpoint}: ${response.status}`);
  }
} finally {
  if (ephemeralSessionId && clerkSecretKey) {
    await revokeClerkSession(clerkSecretKey, ephemeralSessionId);
  }
}
