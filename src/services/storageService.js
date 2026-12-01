import {
  createDefaultState,
  LW_SESSION_KEY,
  LW_STORAGE_KEY,
} from '../constants/defaultState';

export const loadMarketplaceState = () => {
  const fresh = createDefaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(LW_STORAGE_KEY) || 'null');
    if (saved && saved.version === 3 && Array.isArray(saved.jobs) && Array.isArray(saved.traders)) {
      return {
        ...fresh,
        ...saved,
        settings: { ...fresh.settings, ...(saved.settings || {}) },
        analytics: { ...fresh.analytics, ...(saved.analytics || {}) },
        counters: { ...fresh.counters, ...(saved.counters || {}) },
      };
    }
  } catch {
    // Fallback to fresh v2 state
  }
  saveMarketplaceState(fresh);
  return fresh;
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
