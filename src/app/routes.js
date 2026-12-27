export const APP_ROUTES = Object.freeze([
  { id: 'dashboard', path: '/dashboard' },
  { id: 'leads', path: '/sales/leads' },
  { id: 'contacts', path: '/sales/contacts' },
  { id: 'accounts', path: '/sales/accounts' },
  { id: 'deals', path: '/sales/deals' },
  { id: 'pipeline', path: '/sales/pipeline' },
  { id: 'activities', path: '/activities' },
  { id: 'sla', path: '/sla' },
  { id: 'communications', path: '/communications' },
  { id: 'automations', path: '/automations' },
  { id: 'meetings', path: '/meetings' },
  { id: 'invoices', path: '/invoices' },
  { id: 'quotes', path: '/quotes' },
  { id: 'payments', path: '/payments' },
  { id: 'financial-settings', path: '/settings/financial' },
  { id: 'reports', path: '/reports' },
  { id: 'team', path: '/team' },
]);

const LEGACY_ROUTES = Object.freeze([
  { path: '/leads', id: 'leads' },
  { path: '/clients', id: 'accounts' },
  { path: '/pipeline', id: 'pipeline' },
  { path: '/my-day', id: 'activities' },
]);

export const APP_ROUTE_PATHS = Object.freeze([...APP_ROUTES, ...LEGACY_ROUTES]);

const routeById = new Map(APP_ROUTES.map(route => [route.id, route]));
const routeByPath = new Map([
  ...APP_ROUTES.map(route => [route.path, route]),
  ...LEGACY_ROUTES.map(route => [route.path, { id: route.id, path: pathForPage(route.id) }]),
]);

export function pathForPage(page, { demo = false } = {}) {
  const basePath = routeById.get(page)?.path || routeById.get('dashboard').path;
  return demo ? `/demo${basePath}` : basePath;
}

export function pageFromPathname(pathname = '') {
  const normalized = pathname.startsWith('/demo')
    ? pathname.slice('/demo'.length) || '/dashboard'
    : pathname;
  return routeByPath.get(normalized)?.id || 'dashboard';
}

export function isDemoPathname(pathname = '') {
  return pathname === '/demo' || pathname.startsWith('/demo/');
}
