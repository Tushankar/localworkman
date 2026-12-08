import {
  BriefcaseIcon,
  CalendarIcon,
  CardIcon,
  ChartIcon,
  ChatIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CommunityIcon,
  ExternalLinkIcon,
  GlobeIcon,
  GridIcon,
  HierarchyIconSvg,
  HomeIcon,
  InboxIcon,
  ListIcon,
  LogoutIcon,
  MediationIcon,
  MenuIcon,
  ModerationIcon,
  PackageIcon,
  PanelLeftIcon,
  PinIcon,
  PlusCircleIcon,
  ScaleIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIconSvg,
  StarIcon,
  StoreIcon,
  TagIcon,
  TaskDoneIcon,
  UserCogIconSvg,
  UsersIcon,
  VerificationIcon,
  WorkforceIcon,
  XIcon,
} from '../../components/Icons';
import { moduleForAdminPath } from '../../constants/rbac';
import { channelUnread, companiesForWorker, packetStage, reviewDisputesFor, rosterInvitesFor, workspacesFor } from '../../services/enterpriseService';
import { adminCan } from '../../services/rbacService';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import logoDark from '../../assets/localworkman-logo-dark.svg';
import { FadingOutlet } from '../../routes/RouteTransition';
import { useMarketplace, portalPathFor } from '../../hooks/useMarketplace';
import { effectiveSubscription, hasTraderPermission, unreadCountFor } from '../../services/marketplaceService';
import { AccountMenu, LanguageSwitcher, NotificationsBell, PortalThemeToggle } from './TopbarControls';

// ---------- navigation per role ----------

function useNav(role) {
  const { rawState, currentUser, myTrader, myJobs } = useMarketplace();
  return useMemo(() => {
    const party = role === 'trader' ? 'trader' : 'customer';
    const unreadMsgs = myJobs.reduce((n, j) => n + unreadCountFor(j, party), 0);
    if (role === 'customer') {
      return [
        { group: 'Workspace' },
        { to: '/customer', key: 'nav.overview', icon: HomeIcon, end: true },
        { to: '/customer/jobs', key: 'nav.jobs', icon: BriefcaseIcon },
        { to: '/customer/messages', key: 'nav.messages', icon: ChatIcon, count: unreadMsgs, hot: unreadMsgs > 0 },
        { to: '/customer/payments', key: 'nav.payments', icon: CardIcon },
        { group: 'Services' },
        { to: '/search', key: 'nav.findTrader', icon: SearchIcon },
        { to: '/request-quote', key: 'customer.requestQuote', icon: PlusCircleIcon },
        ...(reviewDisputesFor(rawState, currentUser).length
          ? [{ to: `/customer/mediation/${reviewDisputesFor(rawState, currentUser)[0].id}`, key: 'nav.mediation', icon: MediationIcon, match: ['/customer/mediation'], count: reviewDisputesFor(rawState, currentUser).filter((d) => d.status !== 'closed').length }]
          : []),
        { group: 'Account' },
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
        ...(canStorefront && !myTrader?.provisionedBy ? [{ to: '/trader/verification', key: 'nav.verification', icon: VerificationIcon, count: myTrader?.kyc === 'verified' ? 0 : 1 }] : []),
      ];
      // v2.0 workforce: company dispatch console, an individual's company work, the community workspace
      const isCo = myTrader?.accountType === 'company';
      const canAssign = isCo && hasTraderPermission(currentUser, 'assign');
      const rosterInvites = rosterInvitesFor(rawState, currentUser?.id).length;
      const onRoster = companiesForWorker(rawState, currentUser?.id).length > 0;
      const spaces = workspacesFor(rawState, currentUser);
      const communityUnread = spaces.reduce(
        (n, co) => n + (rawState.companyChannels || []).filter((c) => c.companyId === co.id && (c.kind === 'channel' || c.members.includes(currentUser.id))).reduce((m, c) => m + channelUnread(c, currentUser.id), 0),
        0
      );
      const openMediation = reviewDisputesFor(rawState, currentUser).filter((d) => d.status !== 'closed');
      const workforceLinks = [
        ...(canAssign ? [{ to: '/trader/workforce', key: 'nav.workforce', icon: WorkforceIcon }] : []),
        ...(!isCo && (onRoster || rosterInvites) ? [{ to: '/trader/company-work', key: 'nav.companyWork', icon: TaskDoneIcon, count: rosterInvites, hot: rosterInvites > 0 }] : []),
        ...(spaces.length ? [{ to: '/trader/community', key: 'nav.community', icon: CommunityIcon, count: communityUnread }] : []),
        ...(openMediation.length ? [{ to: `/trader/mediation/${openMediation[0].id}`, key: 'nav.mediation', icon: MediationIcon, match: ['/trader/mediation'], count: openMediation.length, hot: true }] : []),
      ];
      return [
        { group: 'Workspace' },
        { to: '/trader', key: 'nav.dashboard', icon: GridIcon, end: true },
        { to: '/trader/leads', key: canLeads ? 'nav.leads' : 'nav.myJobs', icon: InboxIcon, count: newLeads, hot: true, match: ['/trader/jobs'] },
        { to: '/trader/messages', key: 'nav.messages', icon: ChatIcon, count: unreadMsgs },
        { to: '/trader/schedule', key: 'nav.schedule', icon: CalendarIcon },
        ...(workforceLinks.length > 0 ? [{ group: 'Workforce' }, ...workforceLinks] : []),
        ...(businessLinks.length > 0 ? [{ group: 'Business' }, ...businessLinks] : []),
        { group: 'Account' },
        { to: '/trader/settings', key: 'nav.settings', icon: SettingsIcon },
      ];
    }
    const openFlags = rawState.moderationQueue.filter((m) => m.status === 'Open').length;
    const openDisputes = rawState.jobs.filter((j) => j.dispute?.status === 'open').length;
    const pendingKyc = rawState.traders.filter((t) => t.kyc === 'pending').length;
    const queuedPackets = (rawState.verifications || []).filter((v) => packetStage(v) === 'queued').length;
    const openMediation = (rawState.reviewDisputes || []).filter((d) => d.status === 'open').length;
    // Staff RBAC: each link shows only when the role can read its module
    const allowed = (it) => it.group || !moduleForAdminPath(it.to) || adminCan(rawState, currentUser, moduleForAdminPath(it.to), 'read');
    const adminItems = [
      { group: 'Overview' },
      { to: '/admin', key: 'nav.dashboard', icon: GridIcon, end: true },
      { to: '/admin/reports', key: 'nav.reports', icon: ChartIcon },
      { group: 'People' },
      { to: '/admin/customers', key: 'nav.customers', icon: UsersIcon },
      { to: '/admin/traders', key: 'nav.traders', icon: StoreIcon, count: pendingKyc },
      { to: '/admin/verification', key: 'nav.verificationQueue', icon: VerificationIcon, count: queuedPackets, hot: queuedPackets > 0 },
      { group: 'Operations' },
      { to: '/admin/jobs', key: 'nav.allJobs', icon: PackageIcon },
      { to: '/admin/moderation', key: 'nav.moderation', icon: ModerationIcon, count: openFlags },
      { to: '/admin/disputes', key: 'nav.disputes', icon: ScaleIcon, count: openDisputes, hot: true },
      { to: '/admin/mediation', key: 'nav.mediation', icon: MediationIcon, count: openMediation, hot: openMediation > 0 },
      { group: 'Configuration' },
      { to: '/admin/ai-rules', key: 'nav.aiRules', icon: SparklesIconSvg },
      { to: '/admin/categories', key: 'nav.categories', icon: TagIcon },
      { to: '/admin/locations', key: 'nav.locations', icon: PinIcon },
      { to: '/admin/languages', key: 'nav.languages', icon: GlobeIcon },
      { to: '/admin/settings', key: 'nav.platformSettings', icon: SettingsIcon },
      { group: 'Governance' },
      { to: '/admin/staff', key: 'nav.staff', icon: UserCogIconSvg },
      { to: '/admin/hierarchy', key: 'nav.hierarchy', icon: HierarchyIconSvg },
      { to: '/admin/audit', key: 'nav.audit', icon: ListIcon },
    ].filter(allowed);
    // Drop group headings left with no links
    return adminItems.filter((it, i) => !it.group || (adminItems[i + 1] && !adminItems[i + 1].group));
  }, [role, rawState, currentUser, myTrader, myJobs]);
}

// In the collapsed rail the label stays in the DOM (visually hidden) so each
// link keeps its accessible name; `title` gives sighted users a tooltip.
function NavItems({ items, rail, collapsedGroups, onToggleGroup, forceOpen }) {
  const { t } = useTranslation();
  let currentGroup = null;
  return items.map((it) => {
    if (it.group) {
      currentGroup = it.group;
      const open = forceOpen || !collapsedGroups[it.group];
      if (rail) {
        return (
          <div key={it.group} className="pt-nav-group" aria-hidden="true">
            {it.group}
          </div>
        );
      }
      return (
        <button
          key={it.group}
          type="button"
          className="pt-nav-group"
          aria-expanded={open}
          onClick={() => onToggleGroup(it.group)}
        >
          <span>{it.group}</span>
          <ChevronDownIcon size={14} strokeWidth={1.85} />
        </button>
      );
    }
    if (!rail && !forceOpen && currentGroup && collapsedGroups[currentGroup]) {
      return null;
    }
    return (
      <NavLink key={it.to} to={it.to} end={it.end} className="pt-nav-link" title={rail ? t(it.key) : undefined}>
        <span className="pt-nav-ico">
          <it.icon size={18} strokeWidth={1.65} />
        </span>
        <span className="pt-nav-label">{t(it.key)}</span>
        {it.count > 0 && (
          <span className={`pt-nav-count${it.hot ? ' is-hot' : ''}`}>
            {it.count}
            <span className="visually-hidden"> open</span>
          </span>
        )}
      </NavLink>
    );
  });
}

// Keep a group heading only when at least one of its links matches
function filterNav(items, query, t) {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const out = [];
  let group = null;
  items.forEach((it) => {
    if (it.group) {
      group = it;
      return;
    }
    if (!t(it.key).toLowerCase().includes(q)) return;
    if (group) {
      out.push(group);
      group = null;
    }
    out.push(it);
  });
  return out;
}

const RAIL_KEY = 'lw.sidebar.rail';
function readRail() {
  try {
    return window.localStorage.getItem(RAIL_KEY) === '1';
  } catch {
    return false;
  }
}

const GROUPS_KEY = 'lw.sidebar.groups';
function readCollapsedGroups() {
  try {
    const raw = window.localStorage.getItem(GROUPS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function initialsOf(name = '') {
  const words = String(name).replace(/&/g, ' ').trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase() || '?';
}

// Trader: business name and subscription state, linking to Billing when allowed
const SUB_LABEL = { active: 'shell.subActive', past_due: 'shell.subPastDue', paused: 'shell.subPaused' };
function TraderAccount() {
  const { t } = useTranslation();
  const { rawState, currentUser, myTrader } = useMarketplace();
  if (!myTrader) return null;
  const status = effectiveSubscription(myTrader, rawState.settings);
  const subKey = SUB_LABEL[status];
  const body = (
    <>
      <span className="pt-side-mark" aria-hidden="true">
        {initialsOf(myTrader.name)}
      </span>
      <span className="pt-side-acct-text">
        <span className="pt-side-acct-name">{myTrader.name}</span>
        {subKey && <span className={`pt-side-acct-sub${status === 'active' ? ' is-ok' : ' is-warn'}`}>{t(subKey)}</span>}
      </span>
    </>
  );
  if (!hasTraderPermission(currentUser, 'billing')) return <div className="pt-side-acct">{body}</div>;
  return (
    <Link to="/trader/billing" className="pt-side-acct">
      {body}
      <ChevronRightIcon size={16} strokeWidth={1.75} />
    </Link>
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
  const { logout, currentUser } = useMarketplace();
  const items = useNav(role);
  const jumpRef = useRef(null);
  const [drawer, setDrawer] = useState(false);
  const [rail, setRail] = useState(readRail);
  const [collapsedGroups, setCollapsedGroups] = useState(readCollapsedGroups);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const active = useActiveLabel(items);
  const shown = useMemo(() => (rail ? items : filterNav(items, query, t)), [rail, items, query, t]);
  const toggleGroup = (name) =>
    setCollapsedGroups((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      try {
        window.localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
      } catch {
        /* ignore storage restrictions */
      }
      return next;
    });
  const toggleRail = () =>
    setRail((r) => {
      try {
        window.localStorage.setItem(RAIL_KEY, r ? '0' : '1');
      } catch {
        /* storage blocked: the choice lasts for this visit only */
      }
      return !r;
    });

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 60.0625rem)');
    const onChange = (e) => {
      if (e.matches) setDrawer(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);
  // Admin: "/" focuses the jump box unless the user is already typing somewhere
  useEffect(() => {
    if (role !== 'admin' || rail) return undefined;
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      jumpRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [role, rail]);

  const roleLabel = t(role === 'customer' ? 'shell.portalCustomer' : role === 'trader' ? 'shell.portalTrader' : 'shell.portalAdmin');

  return (
    <div className={`pt-app pt-app--side${rail ? ' pt-app--rail' : ''}${drawer ? ' is-drawer-open' : ''}`}>
      <a href="#pt-main" className="visually-hidden">Skip to content</a>
      <header className="pt-topbar">
        <div className="pt-topbar-glow" aria-hidden="true" />
        <div className="pt-topbar-inner">
          <div className="pt-topbar-start">
            <button
              type="button"
              className="pt-iconbtn pt-menu-btn"
              aria-label={t('nav.menu')}
              aria-expanded={drawer}
              onClick={() => setDrawer((d) => !d)}
            >
              {drawer ? <XIcon size={20} strokeWidth={1.75} /> : <MenuIcon size={20} strokeWidth={1.75} />}
            </button>
            <Link to={portalPathFor(role)} className="pt-brand" aria-label="Local Workman dashboard">
              <img src={logoDark} alt="" width="172" height="36" />
            </Link>
            <span className="pt-topbar-sep pt-hide-sm" aria-hidden="true" />
            <div className="pt-crumbs" aria-label="Current page">
              <span className="pt-hide-sm">{roleLabel}</span>
              {active && <span className="pt-crumbs-sep pt-hide-sm" aria-hidden="true">/</span>}
              {active && <span aria-current="page">{active}</span>}
            </div>
          </div>
          <div className="pt-topbar-end">
            <LanguageSwitcher />
            <PortalThemeToggle />
            <NotificationsBell />
            <AccountMenu />
          </div>
        </div>
      </header>
      <div className="pt-shell-frame">
        <div className="pt-shell">
          <aside className="pt-side" aria-label={`${roleLabel} navigation`}>
          {role === 'trader' && <TraderAccount />}
          {role === 'admin' && (
            <form
              role="search"
              className="pt-side-search"
              onSubmit={(e) => {
                e.preventDefault();
                const first = shown.find((i) => i.to);
                if (first) {
                  navigate(first.to);
                  setQuery('');
                }
              }}
            >
              <SearchIcon size={16} strokeWidth={1.65} />
              <label htmlFor="pt-side-jump" className="visually-hidden">
                {t('nav.jumpTo')}
              </label>
              <input
                ref={jumpRef}
                id="pt-side-jump"
                type="search"
                value={query}
                placeholder={t('nav.jumpTo')}
                autoComplete="off"
                aria-keyshortcuts="/"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') return;
                  setQuery('');
                  e.currentTarget.blur();
                }}
              />
              {!query && (
                <kbd className="pt-side-kbd" aria-hidden="true">
                  /
                </kbd>
              )}
            </form>
          )}
          <nav className="pt-nav">
            <NavItems
              items={shown}
              rail={rail}
              collapsedGroups={collapsedGroups}
              onToggleGroup={toggleGroup}
              forceOpen={Boolean(query.trim())}
            />
            {shown.length === 0 && <p className="pt-nav-empty">{t('nav.noMatch')}</p>}
          </nav>
          <div className="pt-side-foot">
            <Link to="/" className="pt-nav-link pt-side-site" title={rail ? t('nav.viewSite') : undefined}>
              <span className="pt-nav-ico">
                <ExternalLinkIcon size={18} strokeWidth={1.65} />
              </span>
              <span className="pt-nav-label">{t('nav.viewSite')}</span>
            </Link>
            <button
              type="button"
              className="pt-nav-link pt-rail-toggle"
              title={rail ? t('nav.expand') : undefined}
              aria-expanded={!rail}
              onClick={toggleRail}
            >
              <span className="pt-nav-ico">
                <PanelLeftIcon size={18} strokeWidth={1.65} open={!rail} />
              </span>
              <span className="pt-nav-label">{rail ? t('nav.expand') : t('nav.collapse')}</span>
            </button>
            {currentUser && (
              <div className="pt-side-user">
                <span className="pt-side-avatar" aria-hidden="true" title={rail ? currentUser.name : undefined}>
                  {initialsOf(currentUser.name)}
                </span>
                <span className="pt-side-user-text">
                  <span className="pt-side-user-name">{currentUser.name}</span>
                  <span className="pt-side-user-role">{roleLabel}</span>
                </span>
                <button type="button" className="pt-side-signout" aria-label={t('nav.signOut')} title={t('nav.signOut')} onClick={logout}>
                  <LogoutIcon size={16} strokeWidth={1.65} />
                </button>
              </div>
            )}
          </div>
        </aside>
        <button type="button" className="pt-drawer-backdrop" aria-label={t('action.close')} tabIndex={-1} onClick={() => setDrawer(false)} />
        <div className="pt-body">
          <main id="pt-main" className="pt-main">
            <div className="pt-container">
              <FadingOutlet />
            </div>
          </main>
        </div>
        </div>
      </div>
    </div>
  );
}

// ---------- route guard ----------

// Route-level permission checks for company team seats
const TRADER_ROUTE_PERM = [
  ['/trader/storefront', 'storefront'],
  ['/trader/reviews', 'reviews'],
  ['/trader/billing', 'billing'],
  ['/trader/team', 'team'],
  ['/trader/verification', 'storefront'],
  ['/trader/workforce', 'assign'],
  ['/trader/mediation', 'reviews'],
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
  // Staff RBAC: a role without read access to the page's module goes back to the dashboard
  const adminModule = role === 'admin' ? moduleForAdminPath(pathname) : null;
  if (adminModule && pathname !== '/admin' && !adminCan(rawState, currentUser, adminModule, 'read')) {
    return <Navigate to={adminCan(rawState, currentUser, 'dashboard', 'read') ? '/admin' : '/admin/notifications'} replace />;
  }
  if (role === 'trader' && canManageBusiness && myTrader && effectiveSubscription(myTrader, rawState.settings) === 'incomplete' && !pathname.startsWith('/trader/onboarding')) {
    return <Navigate to="/trader/onboarding" replace />;
  }
  return children;
}
