// Staff permission checks (spec 4.8). Pure helpers with no service imports so
// marketplaceService can use them without an import cycle.

import { ADMIN_MODULES, DEFAULT_STAFF_ROLES, SUPER_ADMIN_ROLE_ID } from '../constants/rbac';

export const staffRolesOf = (state) => (state?.staffRoles?.length ? state.staffRoles : DEFAULT_STAFF_ROLES);

/** The staff role of an admin user; legacy admins without one are Super Admins */
export const staffRoleOf = (state, user) => {
  if (user?.role !== 'admin') return null;
  const id = user.adminRoleId || SUPER_ADMIN_ROLE_ID;
  return staffRolesOf(state).find((r) => r.id === id) || staffRolesOf(state).find((r) => r.id === SUPER_ADMIN_ROLE_ID);
};

export const isSuperAdmin = (state, user) => staffRoleOf(state, user)?.id === SUPER_ADMIN_ROLE_ID;

/** Can this admin user do `action` (read | write | approve | export) on `module`? */
export const adminCan = (state, user, module, action = 'read') => {
  if (user?.role !== 'admin' || user.status !== 'active') return false;
  const role = staffRoleOf(state, user);
  if (!role) return false;
  if (role.id === SUPER_ADMIN_ROLE_ID) return true;
  return !!role.permissions?.[module]?.[action];
};

const moduleLabel = (key) => ADMIN_MODULES.find((m) => m.key === key)?.label || key;

/** Error text for a refused admin action, or null when allowed */
export const adminDenied = (state, user, module, action = 'write') => {
  if (user?.role !== 'admin' || user.status !== 'active') return 'Only Local Workman staff can do this.';
  if (adminCan(state, user, module, action)) return null;
  const role = staffRoleOf(state, user);
  return `Your role (${role?.name || 'Staff'}) does not have ${action} access to ${moduleLabel(module)}.`;
};

/** Guess the module an adminUpdateCollections patch touches */
export const moduleForPatch = (patch = {}, action = '') => {
  const keys = Object.keys(patch);
  if (keys.some((k) => ['categories', 'categoryGroups', 'ukLocations', 'ukTopics'].includes(k))) return 'catalog';
  if (keys.includes('settings') && /language|translation|i18n/i.test(action)) return 'catalog';
  if (keys.includes('staffRoles')) return 'staff';
  if (keys.includes('adminPolicies')) return 'ai_rules';
  if (keys.includes('traders')) return 'traders';
  if (keys.includes('users')) return 'customers';
  return 'settings';
};
