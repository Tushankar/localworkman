import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import LoginPage from '../pages/auth/LoginPage';
import JoinTeamPage from '../pages/auth/JoinTeamPage';
import SignupPage from '../pages/auth/SignupPage';
import HomePage from '../pages/HomePage';
import PricingPage from '../pages/PricingPage';
import SearchPage from '../pages/SearchPage';
import TraderProfilePage from '../pages/TraderProfilePage';
import TrustSafetyPage from '../pages/TrustSafetyPage';
import NotificationsPage from '../portal/NotificationsPage';
import PortalShell, { RequireRole } from '../portal/shell/PortalShell';

import CustomerJobRoom from '../portals/customer/CustomerJobRoom';
import CustomerJobs from '../portals/customer/CustomerJobs';
import CustomerOverview from '../portals/customer/CustomerOverview';
import CustomerPayments from '../portals/customer/CustomerPayments';
import CustomerSettings from '../portals/customer/CustomerSettings';
import RequestQuotePage from '../portals/customer/RequestQuotePage';

import TraderBilling from '../portals/trader/TraderBilling';
import TraderDashboard from '../portals/trader/TraderDashboard';
import TraderJobRoom from '../portals/trader/TraderJobRoom';
import TraderLeads from '../portals/trader/TraderLeads';
import TraderOnboarding from '../portals/trader/TraderOnboarding';
import TraderReviews from '../portals/trader/TraderReviews';
import TraderSchedule from '../portals/trader/TraderSchedule';
import TraderSettings from '../portals/trader/TraderSettings';
import TraderStorefront from '../portals/trader/TraderStorefront';
import TraderTeam from '../portals/trader/TraderTeam';

import AdminAudit from '../portals/admin/AdminAudit';
import AdminCategories from '../portals/admin/AdminCategories';
import AdminCustomerDetail from '../portals/admin/AdminCustomerDetail';
import AdminCustomers from '../portals/admin/AdminCustomers';
import AdminDashboard from '../portals/admin/AdminDashboard';
import AdminDisputes from '../portals/admin/AdminDisputes';
import AdminJobDetail from '../portals/admin/AdminJobDetail';
import AdminJobs from '../portals/admin/AdminJobs';
import AdminLanguages from '../portals/admin/AdminLanguages';
import AdminLocations from '../portals/admin/AdminLocations';
import AdminModeration from '../portals/admin/AdminModeration';
import AdminReports from '../portals/admin/AdminReports';
import AdminSettings from '../portals/admin/AdminSettings';
import AdminTraderDetail from '../portals/admin/AdminTraderDetail';
import AdminTraders from '../portals/admin/AdminTraders';

const guard = (role) => (
  <RequireRole role={role}>
    <PortalShell role={role} />
  </RequireRole>
);

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.SEARCH} element={<SearchPage />} />
        <Route path={ROUTES.PRICING} element={<PricingPage />} />
        <Route path={ROUTES.TRUST_SAFETY} element={<TrustSafetyPage />} />
        <Route path={ROUTES.TRADER_PROFILE} element={<TraderProfilePage />} />
        <Route path={`${ROUTES.TRADER_PROFILE}/:id`} element={<TraderProfilePage />} />

        {/* Auth */}
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route path={ROUTES.JOIN} element={<JoinTeamPage />} />

        {/* Customer portal (free) */}
        <Route element={guard('customer')}>
          <Route path="/customer" element={<CustomerOverview />} />
          <Route path="/customer/jobs" element={<CustomerJobs />} />
          <Route path="/customer/jobs/:id" element={<CustomerJobRoom />} />
          <Route path="/customer/payments" element={<CustomerPayments />} />
          <Route path="/customer/settings" element={<CustomerSettings />} />
          <Route path="/customer/notifications" element={<NotificationsPage />} />
          <Route path={ROUTES.REQUEST_QUOTE} element={<RequestQuotePage />} />
        </Route>

        {/* Trader portal (£50/month) */}
        <Route
          path="/trader/onboarding"
          element={
            <RequireRole role="trader">
              <TraderOnboarding />
            </RequireRole>
          }
        />
        <Route element={guard('trader')}>
          <Route path="/trader" element={<TraderDashboard />} />
          <Route path="/trader/leads" element={<TraderLeads />} />
          <Route path="/trader/jobs/:id" element={<TraderJobRoom />} />
          <Route path="/trader/schedule" element={<TraderSchedule />} />
          <Route path="/trader/storefront" element={<TraderStorefront />} />
          <Route path="/trader/reviews" element={<TraderReviews />} />
          <Route path="/trader/billing" element={<TraderBilling />} />
          <Route path="/trader/team" element={<TraderTeam />} />
          <Route path="/trader/settings" element={<TraderSettings />} />
          <Route path="/trader/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Super Admin */}
        <Route element={guard('admin')}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/customers" element={<AdminCustomers />} />
          <Route path="/admin/customers/:id" element={<AdminCustomerDetail />} />
          <Route path="/admin/traders" element={<AdminTraders />} />
          <Route path="/admin/traders/:id" element={<AdminTraderDetail />} />
          <Route path="/admin/jobs" element={<AdminJobs />} />
          <Route path="/admin/jobs/:id" element={<AdminJobDetail />} />
          <Route path="/admin/moderation" element={<AdminModeration />} />
          <Route path="/admin/disputes" element={<AdminDisputes />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/locations" element={<AdminLocations />} />
          <Route path="/admin/languages" element={<AdminLanguages />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/audit" element={<AdminAudit />} />
          <Route path="/admin/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Legacy static URLs */}
        <Route path="/nearfind-homepage.html" element={<Navigate to={ROUTES.HOME} replace />} />
        <Route path="/search.html" element={<Navigate to={ROUTES.SEARCH} replace />} />
        <Route path="/pricing.html" element={<Navigate to={ROUTES.PRICING} replace />} />
        <Route path="/trust-safety.html" element={<Navigate to={ROUTES.TRUST_SAFETY} replace />} />
        <Route path="/trader-profile.html" element={<Navigate to={ROUTES.TRADER_PROFILE} replace />} />

        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
