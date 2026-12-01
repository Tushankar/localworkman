import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import logoImg from '../../assets/localworkman-logo.png';
import {
  BriefcaseIcon,
  CalendarIcon,
  CardIcon,
  ChartIcon,
  ChatIcon,
  FileIcon,
  FlagIcon,
  GlobeIcon,
  GridIcon,
  HomeIcon,
  InboxIcon,
  ListIcon,
  LogoutIcon,
  MenuIcon,
  PinIcon,
  PlusIcon,
  ScaleIcon,
  SearchIcon,
  SettingsIcon,
  StarIcon,
  StoreIcon,
  TagIcon,
  UsersIcon,
} from '../../components/Icons';
import { useMarketplace, portalPathFor } from '../../hooks/useMarketplace';
import { effectiveSubscription, hasTraderPermission, unreadCountFor } from '../../services/marketplaceService';
import { AccountMenu, LanguageSwitcher, LocationSwitcher, NotificationsBell } from './TopbarControls';

// ---------- navigation per role ----------

function useNav(role) {
  const { rawState, currentUser, myTrader, myJobs } = useMarketplace();
  return useMemo(() => {
    const party = role === 'trader' ? 'trader' : 'customer';
    const unreadMsgs = myJobs.reduce((n, j) => n + unreadCountFor(j, party), 0);
    if (role === 'customer') {
      return [
        { to: '/customer', key: 'nav.overview', icon: HomeIcon, end: true },
        { to: '/customer/jobs', key: 'nav.jobs', icon: BriefcaseIcon },
        { to: '/customer/messages', key: 'nav.messages', icon: ChatIcon, count: unreadMsgs },
        { to: '/search', key: 'nav.findTrader', icon: SearchIcon },
        { to: '/customer/payments', key: 'nav.payments', icon: CardIcon },
        { to: '/customer/settings', key: 'nav.settings', icon: SettingsIcon },
      ];
    }
    if (role === 'trader') {
      const newLeads = myJobs.filter((j) => j.stage === 'NEW INQUIRY').length;
      const canLeads = hasTraderPermission(currentUser, 'leads');
      const canStorefront = hasTraderPermission(currentUser, 'storefront');
      const canReviews = hasTraderPermission(currentUser, 'reviews');
      const canBilling = hasTraderPermission(currentUser, 'billing');
      const canTeam = hasTraderPermission(currentUser, 'team') && myTrader?.accountType === 'company';
      const businessLinks = [
        ...(canStorefront ? [{ to: '/trader/storefront', key: 'nav.storefront', icon: StoreIcon }] : []),
        ...(canReviews ? [{ to: '/trader/reviews', key: 'nav.reviews', icon: StarIcon }] : []),
        ...(canBilling ? [{ to: '/trader/billing', key: 'nav.billing', icon: CardIcon }] : []),
        ...(canTeam ? [{ to: '/trader/team', key: 'nav.team', icon: UsersIcon }] : []),
      ];
      return [
        { group: 'Workspace' },
        { to: '/trader', key: 'nav.dashboard', icon: GridIcon, end: true },
        { to: '/trader/leads', key: canLeads ? 'nav.leads' : 'nav.myJobs', icon: InboxIcon, count: newLeads, match: ['/trader/jobs'] },
        { to: '/trader/messages', key: 'nav.messages', icon: ChatIcon, count: unreadMsgs },
        { to: '/trader/schedule', key: 'nav.schedule', icon: CalendarIcon },
        ...(businessLinks.length > 0 ? [{ group: 'Business' }, ...businessLinks] : []),
        { group: 'Account' },
        { to: '/trader/settings', key: 'nav.settings', icon: SettingsIcon },
      ];
    }
    const openFlags = rawState.moderationQueue.filter((m) => m.status === 'Open').length;
    const openDisputes = rawState.jobs.filter((j) => j.dispute?.status === 'open').length;
    const pendingKyc = rawState.traders.filter((t) => t.kyc === 'pending').length;
    return [
      { group: 'Overview' },
      { to: '/admin', key: 'nav.dashboard', icon: ChartIcon, end: true },
      { to: '/admin/reports', key: 'nav.reports', icon: FileIcon },
      { group: 'People' },
      { to: '/admin/customers', key: 'nav.customers', icon: UsersIcon },
      { to: '/admin/traders', key: 'nav.traders', icon: StoreIcon, count: pendingKyc },
      { group: 'Operations' },
      { to: '/admin/jobs', key: 'nav.allJobs', icon: BriefcaseIcon },
      { to: '/admin/moderation', key: 'nav.moderation', icon: FlagIcon, count: openFlags },
      { to: '/admin/disputes', key: 'nav.disputes', icon: ScaleIcon, count: openDisputes },
      { group: 'Configuration' },
      { to: '/admin/categories', key: 'nav.categories', icon: TagIcon },
      { to: '/admin/locations', key: 'nav.locations', icon: PinIcon },
      { to: '/admin/languages', key: 'nav.languages', icon: GlobeIcon },
      { to: '/admin/settings', key: 'nav.platformSettings', icon: SettingsIcon },
      { to: '/admin/audit', key: 'nav.audit', icon: ListIcon },
    ];
  }, [role, rawState, currentUser, myTrader, myJobs]);
}

function NavItems({ items }) {
  const { t } = useTranslation();
  return items.map((it) =>
    it.group ? (
      <div key={it.group} className="pt-nav-group">
        {it.group}
      </div>
    ) : (
      <NavLink key={it.to} to={it.to} end={it.end} className="pt-nav-link">
        <it.icon size={18} />
        <span>{t(it.key)}</span>
        {it.count > 0 && (
          <span className="pt-nav-count">
            {it.count}
            <span className="visually-hidden"> open</span>
          </span>
        )}
      </NavLink>
    )
  );
}

// NavLink sets aria-current on the <a>; mirror it for styling
function useActiveLabel(items) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const match = items
    .filter((i) => i.to)
    .filter((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(`${i.to}/`) || (i.match || []).some((m) => pathname.startsWith(m))))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match ? t(match.key) : '';
}

export default function PortalShell({ role }) {
  const { t } = useTranslation();
  const { logout } = useMarketplace();
  const items = useNav(role);
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  const active = useActiveLabel(items);

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  const roleLabel = t(role === 'customer' ? 'shell.portalCustomer' : role === 'trader' ? 'shell.portalTrader' : 'shell.portalAdmin');

  if (role === 'customer') {
    return (
      <div className="pt-app pt-app--top">
        <a href="#pt-main" className="visually-hidden">Skip to content</a>
        <header className="pt-topbar">
          <div className="pt-container">
            <div className="pt-topbar-row">
              <Link to="/" className="pt-brand" aria-label="Local Workman home">
                <img src={logoImg} alt="" width="131" height="32" />
              </Link>
              <div className="pt-spacer" />
              <div className="pt-topbar-end">
                <span className="pt-hide-sm"><LocationSwitcher /></span>
                <LanguageSwitcher />
                <NotificationsBell />
                <Link to="/request-quote" className="lw-btn lw-btn-primary pt-hide-sm">
                  <PlusIcon size={16} /> Request a quote
                </Link>
                <AccountMenu />
              </div>
            </div>
            <nav className="pt-tabs-nav" aria-label={`${roleLabel} navigation`}>
              <TabLinks items={items} />
            </nav>
          </div>
        </header>
        <main id="pt-main" className="pt-main">
          <div className="pt-container">
            <Outlet />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={`pt-app pt-app--side ${drawer ? 'is-drawer-open' : ''}`}>
      <a href="#pt-main" className="visually-hidden">Skip to content</a>
      <aside className="pt-side" aria-label={`${roleLabel} navigation`}>
        <div className="pt-side-head">
          <Link to={portalPathFor(role)} className="pt-brand" aria-label="Local Workman dashboard">
            <img src={logoImg} alt="" width="131" height="32" />
          </Link>
          <div className="pt-role">{roleLabel} portal</div>
        </div>
        <nav className="pt-nav">
          <NavItems items={items} />
        </nav>
        <div className="pt-side-foot">
          <Link to="/" className="pt-nav-link">
            <GlobeIcon size={18} /> {t('nav.viewSite')}
          </Link>
          <button type="button" className="pt-nav-link" onClick={logout}>
            <LogoutIcon size={18} /> {t('nav.signOut')}
          </button>
        </div>
      </aside>
      <button type="button" className="pt-drawer-backdrop" aria-label={t('action.close')} tabIndex={-1} onClick={() => setDrawer(false)} />
      <div className="pt-body">
        <header className="pt-topbar">
          <div className="pt-topbar-inner">
            <div className="pt-topbar-start">
              <button type="button" className="pt-iconbtn pt-menu-btn" aria-label={t('nav.menu')} aria-expanded={drawer} onClick={() => setDrawer(true)}>
                <MenuIcon size={20} />
              </button>
              <div className="pt-crumbs">
                <span className="pt-hide-sm">{roleLabel}</span>
                {active && <span className="pt-hide-sm" aria-hidden="true">/</span>}
                <span aria-current="page">{active}</span>
              </div>
            </div>
            <div className="pt-topbar-end">
              <LanguageSwitcher compact />
              <NotificationsBell />
              <AccountMenu />
            </div>
          </div>
        </header>
        <main id="pt-main" className="pt-main">
          <div className="pt-container">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function TabLinks({ items }) {
  const { t } = useTranslation();
  return items.map((it) => (
    <NavLink key={it.to} to={it.to} end={it.end} className="pt-nav-link">
      {t(it.key)}
      {it.count > 0 && (
        <span className="pt-nav-count">
          {it.count}
          <span className="visually-hidden"> unread</span>
        </span>
      )}
    </NavLink>
  ));
}

// ---------- route guard ----------

// Route-level permission checks for company team seats
const TRADER_ROUTE_PERM = [
  ['/trader/storefront', 'storefront'],
  ['/trader/reviews', 'reviews'],
  ['/trader/billing', 'billing'],
  ['/trader/team', 'team'],
];

export function RequireRole({ role, children }) {
  const { currentUser, myTrader, rawState, canManageBusiness } = useMarketplace();
  const { pathname, search } = useLocation();
  if (!currentUser) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (currentUser.role !== role) return <Navigate to={portalPathFor(currentUser.role)} replace />;
  if (role === 'trader') {
    const req = TRADER_ROUTE_PERM.find(([prefix]) => pathname.startsWith(prefix));
    if (req && !hasTraderPermission(currentUser, req[1])) return <Navigate to="/trader" replace />;
    if (pathname.startsWith('/trader/onboarding') && !canManageBusiness) return <Navigate to="/trader" replace />;
  }
  if (role === 'trader' && canManageBusiness && myTrader && effectiveSubscription(myTrader, rawState.settings) === 'incomplete' && !pathname.startsWith('/trader/onboarding')) {
    return <Navigate to="/trader/onboarding" replace />;
  }
  return children;
}
