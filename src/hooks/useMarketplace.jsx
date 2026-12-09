// Facade over the Redux store + react-i18next. Keeps the original
// useMarketplace() API so the public pages are untouched, while every new
// portal screen reads the same store.

import { useCallback, useEffect, useMemo } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { I18N_DICT } from '../constants/i18n';
import i18n, { applyOverrides } from '../i18n';
import * as svc from '../services/marketplaceService';
import * as ent from '../services/enterpriseService';
import { adminCan, isSuperAdmin, staffRoleOf } from '../services/rbacService';
import {
  patchData,
  replaced,
  resetDemoData,
  runService,
  selectCurrentUser,
  selectData,
  selectListedTraders,
  selectMyJobs,
  selectMyNotifications,
  selectMyTrader,
  showToast as showToastThunk,
  signedIn,
  signedOut,
  store,
} from '../store';

export const portalPathFor = (role) =>
  role === 'admin' ? '/admin' : role === 'trader' ? '/trader' : '/customer';

/** Rewrite a stored portal link (e.g. "/trader/jobs/J1") into the viewer's own portal */
export const portalLinkFor = (link, role) =>
  (link || '/').replace(/^\/(customer|trader|admin)(?=\/|$)/, portalPathFor(role));

// Keeps <html lang/dir> and i18next in step with the store
function I18nSync() {
  const lang = useSelector((s) => s.marketplace.lang);
  const overrides = useSelector((s) => s.marketplace.settings?.i18nOverrides);
  const code = I18N_DICT[lang] ? lang : 'EN';

  useEffect(() => {
    applyOverrides(overrides || {});
  }, [overrides]);

  useEffect(() => {
    i18n.changeLanguage(code);
    document.documentElement.lang = code.toLowerCase();
    document.documentElement.dir = I18N_DICT[code].rtl ? 'rtl' : 'ltr';
  }, [code]);

  return null;
}

export function MarketplaceProvider({ children }) {
  return (
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <I18nSync />
        {children}
      </I18nextProvider>
    </Provider>
  );
}

export function useMarketplace() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const data = useSelector(selectData);
  const currentUser = useSelector(selectCurrentUser);
  const myTrader = useSelector(selectMyTrader);
  const listedTraders = useSelector(selectListedTraders);
  const myNotifications = useSelector(selectMyNotifications);
  const myJobs = useSelector(selectMyJobs);
  const toastMsg = useSelector((s) => s.ui.toastMsg);
  const toastVisible = useSelector((s) => s.ui.toastVisible);

  const showToast = useCallback((msg) => dispatch(showToastThunk(msg)), [dispatch]);

  // ---------- language / location ----------
  const langCode = I18N_DICT[data.lang] ? data.lang : 'EN';

  // Legacy dictionary object for the public pages: the active i18n bundle
  const dict = useMemo(
    () => ({ ...I18N_DICT.EN, ...(i18n.getResourceBundle(langCode, 'translation') || {}) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [langCode, data.settings?.i18nOverrides]
  );

  const setLanguage = useCallback(
    (code, notify = true) => {
      const c = I18N_DICT[code] ? code : 'EN';
      const s = store.getState();
      const me = selectCurrentUser(s);
      // Persist to localStorage (via the store) and sync to the signed-in profile
      const users = me ? s.marketplace.users.map((u) => (u.id === me.id ? { ...u, lang: c } : u)) : s.marketplace.users;
      dispatch(patchData({ lang: c, users }));
      if (notify) dispatch(showToastThunk(`Language switched to ${I18N_DICT[c].label}${I18N_DICT[c].rtl ? ' (RTL layout active)' : ''}`));
    },
    [dispatch]
  );

  const setCity = useCallback((city) => dispatch(patchData({ city })), [dispatch]);
  const setRadius = useCallback((radius) => dispatch(patchData({ radius: Number(radius) || 10 })), [dispatch]);

  // ---------- auth ----------
  const signInAs = useCallback(
    (user) => {
      dispatch(signedIn(user.id));
      if (user.lang && user.lang !== store.getState().marketplace.lang) dispatch(patchData({ lang: user.lang }));
    },
    [dispatch]
  );

  const login = useCallback(
    (creds) => {
      const res = svc.authenticate(store.getState().marketplace, creds);
      if (res.ok) signInAs(res.result);
      return res;
    },
    [signInAs]
  );

  const loginWithPhone = useCallback(
    (phone) => {
      const res = svc.authenticatePhone(store.getState().marketplace, { phone });
      if (res.ok) signInAs(res.result);
      return res;
    },
    [signInAs]
  );

  const register = useCallback(
    (fields) => {
      const res = svc.registerAccount(store.getState().marketplace, fields);
      if (res.ok) {
        dispatch(replaced(res.state));
        signInAs(res.result);
      }
      return res;
    },
    [dispatch, signInAs]
  );

  const quickLogin = useCallback(
    (id) => {
      const u = store.getState().marketplace.users.find((x) => x.id === id);
      if (u) signInAs(u);
      return u;
    },
    [signInAs]
  );

  // Public: an invited team member joins a company account
  const acceptInvite = useCallback(
    (fields) => {
      const res = svc.acceptInvite(store.getState().marketplace, fields);
      if (res.ok) {
        dispatch(replaced(res.state));
        signInAs(res.result);
      }
      return res;
    },
    [dispatch, signInAs]
  );

  const logout = useCallback(() => dispatch(signedOut()), [dispatch]);
  const resetDemo = useCallback(() => dispatch(resetDemoData()), [dispatch]);

  // ---------- bound service actions ----------
  // Each returns the service result { ok, error, result }. Pass { silent: true }
  // as the LAST argument via action.silent(...) to show errors inline instead of a toast.
  const actions = useMemo(() => {
    const bind = (fn) => {
      const call = (...args) => dispatch(runService(fn, args));
      call.silent = (...args) => dispatch(runService(fn, args, { silent: true }));
      return call;
    };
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
      setBillingInterval: bind(svc.setBillingInterval),
      retryPayment: bind(svc.retrySubscriptionPayment),
      simulateFailedRenewal: bind(svc.simulateFailedRenewal),
      // messaging
      markJobRead: bind(svc.markJobRead),
      reportMessage: bind(svc.reportMessage),
      proposeVisitTimes: bind(svc.proposeVisitTimes),
      acceptVisitTime: bind(svc.acceptVisitTime),
      // company teams
      inviteTeamMember: bind(svc.inviteTeamMember),
      revokeInvite: bind(svc.revokeInvite),
      setTeamRole: bind(svc.setTeamRole),
      setMemberPermissions: bind(svc.setMemberPermissions),
      removeTeamMember: bind(svc.removeTeamMember),
      assignJob: bind(svc.assignJob),
      // pay-per-lead board
      buyLead: bind(svc.traderBuyLead),
      topUpLeads: bind(svc.traderTopUpLeads),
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
      adminAssignJob: bind(svc.adminAssignJob),
      adminSetTeamRole: bind(svc.adminSetTeamRole),
      adminSetMemberPermissions: bind(svc.adminSetMemberPermissions),
      // generic admin collection edit with audit trail: (patch, action, target)
      adminUpdate: bind(svc.adminUpdateCollections),
      // ---- v2.0 enterprise layer (services/enterpriseService.js) ----
      submitVerification: bind(ent.submitVerification),
      addQualification: bind(ent.addQualification),
      reviewVerification: bind(ent.adminReviewVerification),
      startCompanyUpgrade: bind(ent.startCompanyUpgrade),
      resubmitCompanyUpgrade: bind(ent.resubmitCompanyUpgrade),
      inviteToRoster: bind(ent.inviteToRoster),
      respondRosterInvite: bind(ent.respondRosterInvite),
      endRosterLink: bind(ent.endRosterLink),
      onboardExternalWorker: bind(ent.onboardExternalWorker),
      resubmitExternalWorker: bind(ent.resubmitExternalWorker),
      dispatchWork: bind(ent.dispatchWork),
      updateAssignmentStatus: bind(ent.updateAssignmentStatus),
      createChannel: bind(ent.createChannel),
      openDirectThread: bind(ent.openDirectThread),
      postCommunityMessage: bind(ent.postCommunityMessage),
      markChannelRead: bind(ent.markChannelRead),
      postMediationMessage: bind(ent.postMediationMessage),
      mediationVerdict: bind(ent.mediationVerdict),
      reviseReview: bind(ent.reviseReview),
      publishPolicy: bind(ent.publishPolicy),
      rollbackPolicy: bind(ent.rollbackPolicy),
      setTraderBoost: bind(ent.setTraderBoost),
      createStaff: bind(ent.adminCreateStaff),
      updateStaff: bind(ent.adminUpdateStaff),
      saveStaffRole: bind(ent.adminSaveRole),
      deleteStaffRole: bind(ent.adminDeleteRole),
    };
  }, [dispatch]);

  // Legacy shape still read by the public pages
  const legacyState = useMemo(
    () => ({
      ...data,
      traders: listedTraders,
      allTraders: data.traders,
      ukLocations: data.ukLocations.filter((l) => l.active !== false),
      session: {
        signedIn: !!currentUser,
        role: currentUser?.role || 'customer',
        name: currentUser?.name || '',
        email: currentUser?.email || '',
      },
    }),
    [data, listedTraders, currentUser]
  );

  return {
    state: legacyState,
    rawState: data,
    dict,
    t,
    langCode,
    toastMsg,
    toastVisible,
    showToast,
    setLanguage,
    setCity,
    setRadius,
    currentUser,
    myTrader,
    myNotifications,
    myJobs,
    // trader team context
    teamRole: svc.teamRoleOf(currentUser),
    canManageBusiness: svc.canManageBusiness(currentUser),
    // platform staff RBAC (constants/rbac.js): can('jobs', 'write')
    staffRole: staffRoleOf(data, currentUser),
    isSuperAdmin: isSuperAdmin(data, currentUser),
    can: (module, action = 'read') => adminCan(data, currentUser, module, action),
    listedTraders,
    acceptInvite,
    login,
    loginWithPhone,
    register,
    quickLogin,
    logout,
    resetDemo,
    ...actions,
  };
}
