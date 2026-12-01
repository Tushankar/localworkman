import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { I18N_DICT } from '../constants/i18n';
import * as svc from '../services/marketplaceService';
import {
  loadMarketplaceState,
  loadSessionUserId,
  resetMarketplaceState,
  saveMarketplaceState,
  saveSessionUserId,
  subscribeToExternalChanges,
} from '../services/storageService';

const MarketplaceContext = createContext(null);

export const portalPathFor = (role) =>
  role === 'admin' ? '/admin' : role === 'trader' ? '/trader' : '/customer';

export function MarketplaceProvider({ children }) {
  const [state, setState] = useState(() => loadMarketplaceState());
  const [userId, setUserId] = useState(() => loadSessionUserId());
  const stateRef = useRef(state);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  const commit = useCallback((next) => {
    stateRef.current = next;
    saveMarketplaceState(next);
    setState(next);
  }, []);

  // Live sync: another tab (e.g. the trader) changed the data → re-render here
  useEffect(
    () =>
      subscribeToExternalChanges((next) => {
        if (next?.version !== 2) return;
        stateRef.current = next;
        setState(next);
      }),
    []
  );

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 3200);
  }, []);

  useEffect(() => () => toastTimerRef.current && clearTimeout(toastTimerRef.current), []);

  const currentUser = useMemo(() => {
    const u = state.users.find((x) => x.id === userId) || null;
    return u && u.status === 'active' ? u : null;
  }, [state.users, userId]);

  const myTrader = useMemo(
    () => (currentUser?.role === 'trader' ? state.traders.find((t) => t.id === currentUser.traderId) || null : null),
    [currentUser, state.traders]
  );

  const userRef = useRef(currentUser);
  userRef.current = currentUser;

  // Run a pure service function against the latest state as the signed-in user
  const run = useCallback(
    (fn, ...args) => {
      const res = fn(stateRef.current, userRef.current, ...args);
      if (res.state !== stateRef.current) commit(res.state);
      if (!res.ok && res.error) showToast(res.error);
      return res;
    },
    [commit, showToast]
  );

  // ---------- language / location ----------
  const langCode = I18N_DICT[state.lang] ? state.lang : 'EN';
  const dict = useMemo(
    () => ({ ...I18N_DICT.EN, ...I18N_DICT[langCode], ...(state.settings?.i18nOverrides?.[langCode] || {}) }),
    [langCode, state.settings?.i18nOverrides]
  );

  useEffect(() => {
    document.documentElement.lang = langCode.toLowerCase();
    document.documentElement.dir = I18N_DICT[langCode].rtl ? 'rtl' : 'ltr';
  }, [langCode]);

  const setLanguage = useCallback(
    (code, notify = true) => {
      const c = I18N_DICT[code] ? code : 'EN';
      commit({ ...stateRef.current, lang: c });
      if (notify) showToast(`Language switched to ${I18N_DICT[c].label}${I18N_DICT[c].rtl ? ' (RTL layout active)' : ''}`);
    },
    [commit, showToast]
  );

  const setCity = useCallback((city) => commit({ ...stateRef.current, city }), [commit]);
  const setRadius = useCallback((radius) => commit({ ...stateRef.current, radius: Number(radius) || 10 }), [commit]);

  // ---------- auth ----------
  const signInAs = useCallback((user) => {
    saveSessionUserId(user.id);
    setUserId(user.id);
  }, []);

  const login = useCallback(
    (creds) => {
      const res = svc.authenticate(stateRef.current, creds);
      if (res.ok) signInAs(res.result);
      return res;
    },
    [signInAs]
  );

  const loginWithPhone = useCallback(
    (phone) => {
      const res = svc.authenticatePhone(stateRef.current, { phone });
      if (res.ok) signInAs(res.result);
      return res;
    },
    [signInAs]
  );

  const register = useCallback(
    (data) => {
      const res = svc.registerAccount(stateRef.current, data);
      if (res.ok) {
        commit(res.state);
        signInAs(res.result);
      }
      return res;
    },
    [commit, signInAs]
  );

  const quickLogin = useCallback(
    (id) => {
      const u = stateRef.current.users.find((x) => x.id === id);
      if (u) signInAs(u);
      return u;
    },
    [signInAs]
  );

  const logout = useCallback(() => {
    saveSessionUserId(null);
    setUserId(null);
  }, []);

  const resetDemo = useCallback(() => {
    const fresh = resetMarketplaceState();
    stateRef.current = fresh;
    setState(fresh);
    showToast('Demo data reset');
  }, [showToast]);

  // ---------- bound actions ----------
  const actions = useMemo(() => {
    const bind = (fn) => (...args) => run(fn, ...args);
    return {
      updateProfile: bind(svc.updateUserProfile),
      saveAddresses: bind(svc.saveAddresses),
      createJobRequest: bind(svc.createJobRequest),
      sendJobMessage: bind(svc.sendJobMessage),
      sendQuote: bind(svc.traderSendQuote),
      acceptQuote: bind(svc.customerAcceptQuote),
      counterOffer: bind(svc.customerCounterOffer),
      declineQuote: bind(svc.customerDeclineQuote),
      respondToCounter: bind(svc.traderRespondToCounter),
      declineLead: bind(svc.traderDeclineLead),
      cancelJob: bind(svc.customerCancelJob),
      completeAndInvoice: bind(svc.traderCompleteAndInvoice),
      payInvoice: bind(svc.customerPayInvoice),
      submitReview: bind(svc.submitReview),
      replyToReview: bind(svc.traderReplyToReview),
      raiseDispute: bind(svc.raiseDispute),
      markNotificationsRead: bind(svc.markNotificationsRead),
      updateStorefront: bind(svc.updateStorefront),
      uploadDocument: bind(svc.uploadTraderDocument),
      startSubscription: bind(svc.startSubscription),
      updateCard: bind(svc.updateCard),
      setCancelAtPeriodEnd: bind(svc.setCancelAtPeriodEnd),
      retryPayment: bind(svc.retrySubscriptionPayment),
      simulateFailedRenewal: bind(svc.simulateFailedRenewal),
      // admin
      setUserStatus: bind(svc.adminSetUserStatus),
      warnUser: bind(svc.adminWarnUser),
      setKyc: bind(svc.adminSetKyc),
      reviewDocument: bind(svc.adminReviewDocument),
      setSubscription: bind(svc.adminSetSubscription),
      resolveFlag: bind(svc.adminResolveFlag),
      resolveDispute: bind(svc.adminResolveDispute),
      setJobStage: bind(svc.adminSetJobStage),
      markPayout: bind(svc.adminMarkPayout),
      // generic admin collection edit with audit trail: (patch, action, target)
      adminUpdate: bind(svc.adminUpdateCollections),
    };
  }, [run]);

  const listedTraders = useMemo(
    () => state.traders.filter((t) => svc.isTraderListed(state, t)),
    [state]
  );

  const myNotifications = useMemo(
    () => (currentUser ? state.notifications.filter((n) => n.userId === currentUser.id) : []),
    [state.notifications, currentUser]
  );

  // Legacy shape still read by the public pages
  const legacyState = useMemo(
    () => ({
      ...state,
      traders: listedTraders,
      allTraders: state.traders,
      ukLocations: state.ukLocations.filter((l) => l.active !== false),
      session: {
        signedIn: !!currentUser,
        role: currentUser?.role || 'customer',
        name: currentUser?.name || '',
        email: currentUser?.email || '',
      },
    }),
    [state, listedTraders, currentUser]
  );

  const value = {
    state: legacyState,
    rawState: state,
    dict,
    toastMsg,
    toastVisible,
    showToast,
    setLanguage,
    setCity,
    setRadius,
    currentUser,
    myTrader,
    myNotifications,
    listedTraders,
    login,
    loginWithPhone,
    register,
    quickLogin,
    logout,
    resetDemo,
    ...actions,
  };

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
