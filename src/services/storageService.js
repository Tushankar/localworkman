import {
  createDefaultState,
  LW_SESSION_KEY,
  LW_STORAGE_KEY,
} from '../constants/defaultState';
import { CATALOG_VERSION, slugify } from '../constants/categoryCatalog';
import { applyEnterpriseSeed, ENTERPRISE_SCHEMA } from '../constants/enterpriseSeed';

export const loadMarketplaceState = () => {
  const fresh = createDefaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(LW_STORAGE_KEY) || 'null');
    if (saved && saved.version === 4 && Array.isArray(saved.jobs) && Array.isArray(saved.traders)) {
      const merged = migrateCatalog(
        {
          ...fresh,
          ...saved,
          settings: { ...fresh.settings, ...(saved.settings || {}) },
          analytics: { ...fresh.analytics, ...(saved.analytics || {}) },
          counters: { ...fresh.counters, ...(saved.counters || {}) },
        },
        fresh,
        saved.catalogVersion || 1
      );
      // v2.0 enterprise features: fill new fields and demo records into older saved data once
      return saved.enterpriseSchema === ENTERPRISE_SCHEMA ? merged : applyEnterpriseSeed(merged);
    }
  } catch {
    // Fallback to fresh v2 state
  }
  saveMarketplaceState(fresh);
  return fresh;
};

// Catalog v2 brought category groups, slugs and sort order; v3 the homepage grid fields.
// Keep admin edits to existing categories, fill in the new fields, and add the
// default categories saved data does not have yet.
// savedVersion comes from the raw saved data: the merged state already carries
// the fresh catalogVersion.
const migrateCatalog = (state, fresh, savedVersion) => {
  if (savedVersion >= CATALOG_VERSION) return state;
  const seedById = new Map(fresh.categories.map((c) => [c.id, c]));
  const fallbackGroup = fresh.categoryGroups[0].id;
  const kept = (state.categories || []).map((c) => {
    const seed = seedById.get(c.id);
    return {
      slug: slugify(c.name),
      groupId: seed?.groupId || fallbackGroup,
      sort: seed?.sort || 999,
      ...c,
      // Homepage grid fields arrived in v3; take them from the seed so the grid
      // matches the catalogue (v2 was never released, so nothing admin-made is lost)
      featured: seed?.featured || false,
      homeSort: seed?.homeSort ?? null,
      homeLabel: seed?.homeLabel || '',
    };
  });
  const keptIds = new Set(kept.map((c) => c.id));
  return {
    ...state,
    catalogVersion: CATALOG_VERSION,
    categoryGroups: state.categoryGroups?.length ? state.categoryGroups : fresh.categoryGroups,
    categories: [...kept, ...fresh.categories.filter((c) => !keptIds.has(c.id))],
  };
};

export const saveMarketplaceState = (state) => {
  try {
    localStorage.setItem(LW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
};

export const resetMarketplaceState = () => {
  const fresh = createDefaultState();
  saveMarketplaceState(fresh);
  return fresh;
};

export const loadSessionUserId = () => {
  try {
    return localStorage.getItem(LW_SESSION_KEY) || null;
  } catch {
    return null;
  }
};

export const saveSessionUserId = (userId) => {
  try {
    if (userId) localStorage.setItem(LW_SESSION_KEY, userId);
    else localStorage.removeItem(LW_SESSION_KEY);
  } catch {
    // Ignore storage quota errors
  }
};

export const subscribeToExternalChanges = (onChange) => {
  const handler = (ev) => {
    if (ev.key !== LW_STORAGE_KEY || !ev.newValue) return;
    try {
      const parsed = JSON.parse(ev.newValue);
      if (parsed) onChange(parsed);
    } catch {
      // Ignore malformed storage payload
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
};
