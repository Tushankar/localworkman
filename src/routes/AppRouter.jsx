import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import PortalShell, { RequireRole } from '../portal/shell/PortalShell';
import ScrollManager from './ScrollManager';
import { PageFade, PageTransitions, sectionKey } from './RouteTransition';

// Public pages
const HomePage = lazy(() => import('../pages/HomePage'));
const SearchPage = lazy(() => import('../pages/SearchPage'));
const PricingPage = lazy(() => import('../pages/PricingPage'));
const LeadsPage = lazy(() => import('../pages/LeadsPage'));
const TrustSafetyPage = lazy(() => import('../pages/TrustSafetyPage'));
const TraderProfilePage = lazy(() => import('../pages/TraderProfilePage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

// Auth pages
const SignupPage = lazy(() => import('../pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const GuidesPage = lazy(() => import('../pages/content/GuidesPage'));
const ArticlePage = lazy(() => import('../pages/content/ArticlePage'));
const AboutPage = lazy(() => import('../pages/content/InfoPages').then((m) => ({ default: m.AboutPage })));
const HelpPage = lazy(() => import('../pages/content/InfoPages').then((m) => ({ default: m.HelpPage })));
const AdvertisePage = lazy(() => import('../pages/content/InfoPages').then((m) => ({ default: m.AdvertisePage })));
const CareersPage = lazy(() => import('../pages/content/InfoPages').then((m) => ({ default: m.CareersPage })));
const LegalPage = lazy(() => import('../pages/content/InfoPages').then((m) => ({ default: m.LegalPage })));
const JoinTeamPage = lazy(() => import('../pages/auth/JoinTeamPage'));

// Shared portal pages
const NotificationsPage = lazy(() => import('../portal/NotificationsPage'));
const MessagesPage = lazy(() => import('../portal/messages/MessagesPage'));

// Customer portal
const CustomerOverview = lazy(() => import('../portals/customer/CustomerOverview'));
const CustomerJobs = lazy(() => import('../portals/customer/CustomerJobs'));
const CustomerJobRoom = lazy(() => import('../portals/customer/CustomerJobRoom'));
const CustomerPayments = lazy(() => import('../portals/customer/CustomerPayments'));
const CustomerSettings = lazy(() => import('../portals/customer/CustomerSettings'));
const RequestQuotePage = lazy(() => import('../portals/customer/RequestQuotePage'));

// Trader portal
const TraderDashboard = lazy(() => import('../portals/trader/TraderDashboard'));
const TraderLeads = lazy(() => import('../portals/trader/TraderLeads'));
const TraderJobRoom = lazy(() => import('../portals/trader/TraderJobRoom'));
const TraderSchedule = lazy(() => import('../portals/trader/TraderSchedule'));
const TraderStorefront = lazy(() => import('../portals/trader/TraderStorefront'));
const TraderReviews = lazy(() => import('../portals/trader/TraderReviews'));
const TraderBilling = lazy(() => import('../portals/trader/TraderBilling'));
const TraderTeam = lazy(() => import('../portals/trader/TraderTeam'));
const TraderSettings = lazy(() => import('../portals/trader/TraderSettings'));
const TraderOnboarding = lazy(() => import('../portals/trader/TraderOnboarding'));

// Admin portal
const AdminDashboard = lazy(() => import('../portals/admin/AdminDashboard'));
const AdminReports = lazy(() => import('../portals/admin/AdminReports'));
const AdminCustomers = lazy(() => import('../portals/admin/AdminCustomers'));
const AdminCustomerDetail = lazy(() => import('../portals/admin/AdminCustomerDetail'));
const AdminTraders = lazy(() => import('../portals/admin/AdminTraders'));
const AdminTraderDetail = lazy(() => import('../portals/admin/AdminTraderDetail'));
const AdminJobs = lazy(() => import('../portals/admin/AdminJobs'));
const AdminJobDetail = lazy(() => import('../portals/admin/AdminJobDetail'));
const AdminModeration = lazy(() => import('../portals/admin/AdminModeration'));
const AdminDisputes = lazy(() => import('../portals/admin/AdminDisputes'));
const AdminCategories = lazy(() => import('../portals/admin/AdminCategories'));
const AdminLocations = lazy(() => import('../portals/admin/AdminLocations'));
const AdminLanguages = lazy(() => import('../portals/admin/AdminLanguages'));
const AdminSettings = lazy(() => import('../portals/admin/AdminSettings'));
const AdminAudit = lazy(() => import('../portals/admin/AdminAudit'));

// v2.0 enterprise screens (Kyptronix spec v2)
const MediationRoom = lazy(() => import('../portal/mediation/MediationRoom'));
const TraderVerification = lazy(() => import('../portals/trader/TraderVerification'));
const TraderWorkforce = lazy(() => import('../portals/trader/TraderWorkforce'));
const TraderCompanyWork = lazy(() => import('../portals/trader/TraderCompanyWork'));
const TraderCommunity = lazy(() => import('../portals/trader/TraderCommunity'));
const AdminVerification = lazy(() => import('../portals/admin/AdminVerification'));
const AdminMediation = lazy(() => import('../portals/admin/AdminMediation'));
const AdminAiRules = lazy(() => import('../portals/admin/AdminAiRules'));
const AdminStaff = lazy(() => import('../portals/admin/AdminStaff'));
const AdminHierarchy = lazy(() => import('../portals/admin/AdminHierarchy'));

const guard = (role) => (
  <RequireRole role={role}>
    <PortalShell role={role} />
  </RequireRole>
);

// Sign-in is modal-only. /login (used by the portal guard, emails and old links)
// opens the homepage with the sign-in modal, keeping ?next and ?method.
function LoginRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set('signin', '1');
  return <Navigate to={`/?${params}`} replace />;
}

// Shown only on a cold load while the first page's code downloads (later navigations keep
// the current page on screen while the next one loads).
function RouteFallback() {
  return (
    <div aria-busy="true" style={{ minHeight: '60vh' }}>
      <span className="visually-hidden" role="status">
        Loading page
      </span>
    </div>
  );
}

// Each new page (or portal section) fades in; see RouteTransition.jsx
function FadingRoutes({ children }) {
  const { pathname } = useLocation();
  return <PageFade key={sectionKey(pathname)}>{children}</PageFade>;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <PageTransitions />
      <Suspense fallback={<RouteFallback />}>
        <FadingRoutes>
        <Routes>
          {/* Public */}
          <Route path={ROUTES.HOME} element={<HomePage />} />
          <Route path={ROUTES.SEARCH} element={<SearchPage />} />
          <Route path={ROUTES.PRICING} element={<PricingPage />} />
          <Route path={ROUTES.LEADS} element={<LeadsPage />} />
          <Route path={ROUTES.TRUST_SAFETY} element={<TrustSafetyPage />} />
          <Route path={ROUTES.TRADER_PROFILE} element={<TraderProfilePage />} />
          <Route path="/guides" element={<GuidesPage />} />
          <Route path="/guides/:slug" element={<ArticlePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/advertise" element={<AdvertisePage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/legal/:doc" element={<LegalPage />} />
          <Route path={`${ROUTES.TRADER_PROFILE}/:id`} element={<TraderProfilePage />} />

          {/* Auth */}
          <Route path={ROUTES.LOGIN} element={<LoginRedirect />} />
          <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          <Route path={ROUTES.JOIN} element={<JoinTeamPage />} />

          {/* Customer portal (free) */}
          <Route element={guard('customer')}>
            <Route path="/customer" element={<CustomerOverview />} />
            <Route path="/customer/jobs" element={<CustomerJobs />} />
            <Route path="/customer/jobs/:id" element={<CustomerJobRoom />} />
            <Route path="/customer/messages" element={<MessagesPage />} />
            <Route path="/customer/messages/:id" element={<MessagesPage />} />
            <Route path="/customer/payments" element={<CustomerPayments />} />
            <Route path="/customer/settings" element={<CustomerSettings />} />
            <Route path="/customer/notifications" element={<NotificationsPage />} />
            <Route path="/customer/mediation/:id" element={<MediationRoom />} />
            <Route path={ROUTES.REQUEST_QUOTE} element={<RequestQuotePage />} />
          </Route>

          {/* Provider portal: Individual £50/month, Company £120/month */}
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
            <Route path="/trader/messages" element={<MessagesPage />} />
            <Route path="/trader/messages/:id" element={<MessagesPage />} />
            <Route path="/trader/schedule" element={<TraderSchedule />} />
            <Route path="/trader/storefront" element={<TraderStorefront />} />
            <Route path="/trader/reviews" element={<TraderReviews />} />
            <Route path="/trader/billing" element={<TraderBilling />} />
            <Route path="/trader/team" element={<TraderTeam />} />
            <Route path="/trader/settings" element={<TraderSettings />} />
            <Route path="/trader/notifications" element={<NotificationsPage />} />
            <Route path="/trader/verification" element={<TraderVerification />} />
            <Route path="/trader/workforce" element={<TraderWorkforce />} />
            <Route path="/trader/company-work" element={<TraderCompanyWork />} />
            <Route path="/trader/community" element={<TraderCommunity />} />
            <Route path="/trader/mediation/:id" element={<MediationRoom />} />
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
            <Route path="/admin/verification" element={<AdminVerification />} />
            <Route path="/admin/verification/:id" element={<AdminVerification />} />
            <Route path="/admin/mediation" element={<AdminMediation />} />
            <Route path="/admin/mediation/:id" element={<MediationRoom />} />
            <Route path="/admin/ai-rules" element={<AdminAiRules />} />
            <Route path="/admin/staff" element={<AdminStaff />} />
            <Route path="/admin/hierarchy" element={<AdminHierarchy />} />
          </Route>

          {/* Legacy static URLs */}
          <Route path="/nearfind-homepage.html" element={<Navigate to={ROUTES.HOME} replace />} />
          <Route path="/search.html" element={<Navigate to={ROUTES.SEARCH} replace />} />
          <Route path="/pricing.html" element={<Navigate to={ROUTES.PRICING} replace />} />
          <Route path="/trust-safety.html" element={<Navigate to={ROUTES.TRUST_SAFETY} replace />} />
          <Route path="/trader-profile.html" element={<Navigate to={ROUTES.TRADER_PROFILE} replace />} />

          {/* Short addresses people type or that older emails used */}
          <Route path="/privacy" element={<Navigate to={ROUTES.PRIVACY} replace />} />
          <Route path="/terms" element={<Navigate to={ROUTES.TERMS} replace />} />
          <Route path="/cookies" element={<Navigate to={ROUTES.COOKIES} replace />} />
          <Route path="/complaints" element={<Navigate to={ROUTES.COMPLAINTS} replace />} />
          <Route path="/contact" element={<Navigate to={ROUTES.HELP} replace />} />
          <Route path="/legal" element={<Navigate to={ROUTES.TERMS} replace />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </FadingRoutes>
      </Suspense>
    </BrowserRouter>
  );
}
