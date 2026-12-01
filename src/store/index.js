// Redux Toolkit store (spec §3.1): persists the marketplace data, the session,
// the active language and the active search location. The pure functions in
// services/marketplaceService.js act as the mock REST/Socket backend; the
// `runService` thunk applies them, so swapping in a real API later means
// replacing that thunk with createAsyncThunk calls.

import { configureStore, createSelector, createSlice } from '@reduxjs/toolkit';
import * as svc from '../services/marketplaceService';
import {
  loadMarketplaceState,
  loadSessionUserId,
  resetMarketplaceState,
  saveMarketplaceState,
  saveSessionUserId,
  subscribeToExternalChanges,
} from '../services/storageService';

// ---------- slices ----------

const marketplaceSlice = createSlice({
  name: 'marketplace',
  initialState: () => loadMarketplaceState(),
  reducers: {
    // Whole-state replacement from a service call or another tab (live sync)
    replaced: (_state, action) => action.payload,
  },
});

// Demo mode: ?demo=<userId> signs straight in (for client walkthroughs and
// screenshots). Remove together with the demo-accounts panel before launch.
const demoUserFromUrl = () => {
  try {
    return new URLSearchParams(window.location.search).get('demo');
  } catch {
    return null;
  }
};

const sessionSlice = createSlice({
  name: 'session',
  initialState: () => ({ userId: demoUserFromUrl() || loadSessionUserId() }),
  reducers: {
    signedIn: (state, action) => {
      state.userId = action.payload;
    },
    signedOut: (state) => {
      state.userId = null;
    },
  },
});

const uiSlice = createSlice({
  name: 'ui',
  initialState: { toastMsg: '', toastVisible: false },
  reducers: {
    toastShown: (state, action) => {
      state.toastMsg = action.payload;
      state.toastVisible = true;
    },
    toastHidden: (state) => {
      state.toastVisible = false;
    },
  },
});

export const { replaced } = marketplaceSlice.actions;
export const { signedIn, signedOut } = sessionSlice.actions;

// ---------- store ----------

export const store = configureStore({
  reducer: {
    marketplace: marketplaceSlice.reducer,
    session: sessionSlice.reducer,
    ui: uiSlice.reducer,
  },
  // The marketplace object is plain JSON already; skip the deep dev checks for speed
  middleware: (getDefault) => getDefault({ serializableCheck: false, immutableCheck: false }),
});

// Persist on change
let lastData = store.getState().marketplace;
let lastUser = store.getState().session.userId;
store.subscribe(() => {
  const { marketplace, session } = store.getState();
  if (marketplace !== lastData) {
    lastData = marketplace;
    saveMarketplaceState(marketplace);
  }
  if (session.userId !== lastUser) {
    lastUser = session.userId;
    saveSessionUserId(session.userId);
  }
});

// Live sync between tabs: stands in for the Socket.io broadcast
subscribeToExternalChanges((next) => {
  if (next?.version !== 2) return;
  lastData = next;
  store.dispatch(replaced(next));
});

// ---------- selectors ----------

export const selectData = (s) => s.marketplace;
export const selectUserId = (s) => s.session.userId;

export const selectCurrentUser = createSelector([selectData, selectUserId], (data, id) => {
  const u = data.users.find((x) => x.id === id) || null;
  return u && u.status === 'active' ? u : null;
});

export const selectMyTrader = createSelector([selectData, selectCurrentUser], (data, user) =>
  user?.role === 'trader' ? data.traders.find((t) => t.id === user.traderId) || null : null
);

export const selectListedTraders = createSelector([selectData], (data) =>
  data.traders.filter((t) => svc.isTraderListed(data, t))
);

export const selectMyNotifications = createSelector([selectData, selectCurrentUser], (data, user) =>
  user ? data.notifications.filter((n) => n.userId === user.id) : []
);

export const selectMyJobs = createSelector([selectData, selectCurrentUser], (data, user) => {
  if (!user) return [];
  if (user.role === 'customer') return data.jobs.filter((j) => j.customerId === user.id);
  if (user.role === 'trader') return data.jobs.filter((j) => j.traderId === user.traderId);
  return data.jobs;
});

// ---------- thunks ----------

let toastTimer = null;
export const showToast = (msg) => (dispatch) => {
  dispatch(uiSlice.actions.toastShown(msg));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dispatch(uiSlice.actions.toastHidden()), 3200);
};

/**
 * Run a pure service function as the signed-in user.
 * opts.silent: do not toast the error (the caller shows it inline).
 */
export const runService = (fn, args, opts = {}) => (dispatch, getState) => {
  const state = getState();
  const res = fn(state.marketplace, selectCurrentUser(state), ...args);
  if (res.state !== state.marketplace) dispatch(replaced(res.state));
  if (!res.ok && res.error && !opts.silent) dispatch(showToast(res.error));
  return res;
};

export const patchData = (patch) => (dispatch, getState) => {
  dispatch(replaced({ ...getState().marketplace, ...patch }));
};

export const resetDemoData = () => (dispatch) => {
  const fresh = resetMarketplaceState();
  lastData = fresh;
  dispatch(replaced(fresh));
  dispatch(showToast('Demo data reset'));
};
