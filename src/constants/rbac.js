// Platform staff RBAC (spec 4.8). Every admin user has `adminRoleId`; the
// Super Admin role always has every permission. Other roles are editable in
// Admin → Staff & roles with Read / Write / Approve / Export per module.

export const ADMIN_ACTIONS = [
  { key: 'read', label: 'Read' },
  { key: 'write', label: 'Write' },
  { key: 'approve', label: 'Approve' },
  { key: 'export', label: 'Export' },
];

export const ADMIN_MODULES = [
  { key: 'dashboard', label: 'Dashboard & reports', help: 'Platform KPIs, funnels and exports.' },
  { key: 'customers', label: 'Customers', help: 'Customer accounts, warnings and suspensions.' },
  { key: 'traders', label: 'Traders & companies', help: 'Provider accounts, teams, subscriptions and promoted placement.' },
  { key: 'verification', label: 'Verification queue', help: 'Level 2 manual KYC/KYB approval.' },
  { key: 'jobs', label: 'Jobs', help: 'Job records, stage overrides and assignment.' },
  { key: 'finance', label: 'Billing & payouts', help: 'Stripe subscriptions, Klarna payouts, refunds and VAT ledgers.' },
  { key: 'moderation', label: 'AI moderation', help: 'Flag queue and the moderation guideline document.' },
  { key: 'disputes', label: 'Disputes & mediation', help: 'Job disputes and the review mediation room.' },
  { key: 'ai_rules', label: 'AI recommendation rules', help: 'Ranking weights, natural-language rules and regional promotions.' },
  { key: 'catalog', label: 'Catalogue & locations', help: 'Categories, locations and languages.' },
  { key: 'settings', label: 'Platform settings', help: 'Pricing, grace period and notification providers.' },
  { key: 'staff', label: 'Staff & roles', help: 'Create staff accounts and edit role permissions.' },
  { key: 'audit', label: 'Audit log', help: 'Every admin action with actor and time.' },
];

const perms = (spec) =>
  Object.fromEntries(
    ADMIN_MODULES.map((m) => {
      const s = spec[m.key] || '';
      return [m.key, { read: s.includes('r'), write: s.includes('w'), approve: s.includes('a'), export: s.includes('e') }];
    })
  );

export const SUPER_ADMIN_ROLE_ID = 'role-super';

export const DEFAULT_STAFF_ROLES = [
  { id: SUPER_ADMIN_ROLE_ID, name: 'Super Admin', department: 'Executive', locked: true, permissions: perms(Object.fromEntries(ADMIN_MODULES.map((m) => [m.key, 'rwae']))) },
  {
    id: 'role-accountant',
    name: 'Accountant',
    department: 'Finance',
    permissions: perms({ dashboard: 're', finance: 'rwae', traders: 'r', jobs: 'r', customers: 'r', audit: 're' }),
  },
  {
    id: 'role-operations',
    name: 'Operations Manager',
    department: 'Operations',
    permissions: perms({ dashboard: 'r', verification: 'rwa', disputes: 'rwa', moderation: 'rwa', jobs: 'rwa', traders: 'rw', customers: 'rw', audit: 'r' }),
  },
  {
    id: 'role-sales',
    name: 'Sales',
    department: 'Sales',
    permissions: perms({ dashboard: 'r', traders: 'rw', customers: 'r', finance: 'r' }),
  },
  {
    id: 'role-marketing',
    name: 'Marketing',
    department: 'Marketing',
    permissions: perms({ dashboard: 're', ai_rules: 'rwa', catalog: 'rw', traders: 'r' }),
  },
];

/** Which module guards each admin route (longest prefix wins) */
export const ADMIN_ROUTE_MODULE = [
  ['/admin/reports', 'dashboard'],
  ['/admin/customers', 'customers'],
  ['/admin/traders', 'traders'],
  ['/admin/verification', 'verification'],
  ['/admin/jobs', 'jobs'],
  ['/admin/moderation', 'moderation'],
  ['/admin/disputes', 'disputes'],
  ['/admin/mediation', 'disputes'],
  ['/admin/ai-rules', 'ai_rules'],
  ['/admin/categories', 'catalog'],
  ['/admin/locations', 'catalog'],
  ['/admin/languages', 'catalog'],
  ['/admin/settings', 'settings'],
  ['/admin/staff', 'staff'],
  ['/admin/hierarchy', 'staff'],
  ['/admin/audit', 'audit'],
];

/** Module guarding an admin path; null for pages every staff member can open (notifications, messages) */
export const moduleForAdminPath = (pathname) => {
  if (pathname === '/admin' || pathname === '/admin/') return 'dashboard';
  return ADMIN_ROUTE_MODULE.filter(([p]) => pathname === p || pathname.startsWith(`${p}/`)).sort((a, b) => b[0].length - a[0].length)[0]?.[1] || null;
};
