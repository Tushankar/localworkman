import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { searchPath } from '../../constants/routes';
import CustomSelect from '../../components/CustomSelect';
import { LocateFixedIcon } from '../../components/Icons';
import { useClickOutside } from '../../hooks/useClickOutside';
import logoDark from '../../assets/localworkman-logo-dark.svg';
import { FadingOutlet } from '../../routes/RouteTransition';
import {
  BriefcaseIcon,
  CalendarIcon,
  CardIcon,
  ChartIcon,
  ChatIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileIcon,
  FlagIcon,
  GlobeIcon,
  GridIcon,
  HomeIcon,
  InboxIcon,
  ListIcon,
  LogoutIcon,
  MenuIcon,
  PanelLeftIcon,
  PinIcon,
  PlusIcon,
  ScaleIcon,
  SearchIcon,
  SettingsIcon,
  SlidersIcon,
  StarIcon,
  StoreIcon,
  TagIcon,
  UsersIcon,
  XIcon,
} from '../../components/Icons';
import { useMarketplace, portalPathFor } from '../../hooks/useMarketplace';
import { effectiveSubscription, hasTraderPermission, unreadCountFor } from '../../services/marketplaceService';
import { AccountMenu, LanguageSwitcher, NotificationsBell } from './TopbarControls';
import ThemeToggle from '../../components/ThemeToggle';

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
        { to: '/trader/leads', key: canLeads ? 'nav.leads' : 'nav.myJobs', icon: InboxIcon, count: newLeads, hot: true, match: ['/trader/jobs'] },
        { to: '/trader/messages', key: 'nav.messages', icon: ChatIcon, count: unreadMsgs },
        { to: '/trader/schedule', key: 'nav.schedule', icon: CalendarIcon },
        ...(businessLinks.length > 0 ? [{ group: 'Business' }, ...businessLinks] : []),
        { group: 'Account' },
        { to: '/trader/settings', key: 'nav.settings', icon: SlidersIcon },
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
      { to: '/admin/disputes', key: 'nav.disputes', icon: ScaleIcon, count: openDisputes, hot: true },
      { group: 'Configuration' },
      { to: '/admin/categories', key: 'nav.categories', icon: TagIcon },
      { to: '/admin/locations', key: 'nav.locations', icon: PinIcon },
      { to: '/admin/languages', key: 'nav.languages', icon: GlobeIcon },
      { to: '/admin/settings', key: 'nav.platformSettings', icon: SlidersIcon },
      { to: '/admin/audit', key: 'nav.audit', icon: ListIcon },
    ];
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
          <ChevronDownIcon size={13} strokeWidth={1.9} />
        </button>
      );
    }
    if (!rail && !forceOpen && currentGroup && collapsedGroups[currentGroup]) {
      return null;
    }
    return (
      <NavLink key={it.to} to={it.to} end={it.end} className="pt-nav-link" title={rail ? t(it.key) : undefined}>
        <span className="pt-nav-ico">
          <it.icon size={18} />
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
      <ChevronRightIcon size={16} strokeWidth={2} />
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

  if (role === 'customer') {
    return (
      <div className="pt-app pt-app--top">
        <a href="#pt-main" className="visually-hidden">Skip to content</a>
        <header className="pt-topbar">
          <div className="pt-topbar-glow" aria-hidden="true" />
          <div className="pt-container">
            <div className="pt-topbar-row">
              <Link to="/" className="pt-brand cu-brand" aria-label="Local Workman home">
                <img src={logoDark} alt="" width="191" height="40" />
              </Link>
              <CustomerSearch />
              <div className="pt-topbar-end">
                <Link to="/request-quote" className="pt-topbar-cta pt-topbar-cta--primary pt-hide-sm">
                  <PlusIcon size={15} />
                  <span>Request a quote</span>
                </Link>
                <LanguageSwitcher />
                <ThemeToggle />
                <NotificationsBell />
                <AccountMenu />
              </div>
            </div>
          </div>
          <div className="pt-tabs-bar-wrap">
            <div className="pt-tabs-bar">
              <div className="pt-container">
                <nav className="pt-tabs-nav" aria-label={`${roleLabel} navigation`}>
                  <TabLinks items={items} />
                </nav>
              </div>
            </div>
          </div>
        </header>
        <main id="pt-main" className="pt-main">
          <div className="pt-container">
            <FadingOutlet />
          </div>
        </main>
      </div>
    );
  }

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
              {drawer ? <XIcon size={20} /> : <MenuIcon size={20} />}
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
            <Link to="/" className="pt-topbar-cta pt-hide-sm">
              <ExternalLinkIcon size={15} />
              <span>{t('nav.viewSite')}</span>
            </Link>
            <LanguageSwitcher />
            <ThemeToggle />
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
              <SearchIcon size={16} />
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
                <ExternalLinkIcon size={18} />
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
                <PanelLeftIcon size={18} open={!rail} />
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
                  <LogoutIcon size={16} />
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

// Customer top bar: the same search as the homepage (town, radius, trade),
// sized for the bar.
const RADIUS_OPTIONS = [
  { value: 1, label: 'Within 1 mile', tag: 'Immediate' },
  { value: 3, label: 'Within 3 miles', tag: 'Local' },
  { value: 5, label: 'Within 5 miles', tag: 'Town' },
  { value: 10, label: 'Within 10 miles', tag: 'Standard' },
  { value: 25, label: 'Within 25 miles', tag: 'County' },
  { value: 50, label: 'Within 50 miles', tag: 'Regional' },
];
const SpeechRec = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

function MicIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" />
    </svg>
  );
}

function CustomerSearch() {
  const { rawState, setCity, setRadius } = useMarketplace();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [city, setCityInput] = useState(rawState.city || '');
  const [cityOpen, setCityOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const cityRef = useRef(null);
  useClickOutside(cityRef, () => setCityOpen(false), cityOpen);

  const towns = rawState.ukLocations
    .filter((l) => l.active !== false)
    .filter((l) => {
      const s = city.trim().toLowerCase();
      return !s || l.city.toLowerCase().includes(s) || String(l.tag || '').toLowerCase().includes(s);
    })
    .slice(0, 8);

  const go = (term) => navigate(searchPath({ q: term.trim(), city: city.trim(), radius: rawState.radius }));
  const pickTown = (name) => {
    setCityInput(name);
    setCity(name);
    setCityOpen(false);
  };
  const listen = () => {
    try {
      const rec = new SpeechRec();
      rec.lang = 'en-GB';
      rec.onresult = (ev) => {
        const text = ev.results[0][0].transcript;
        setQ(text);
        go(text);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <form
      role="search"
      className="lw-search-form cu-topsearch"
      onSubmit={(e) => {
        e.preventDefault();
        go(q);
      }}
    >
      <div className="lw-loc-wrap lw-dropdown-host" ref={cityRef}>
        <span className="lw-loc-pin" aria-hidden="true">
          <PinIcon size={17} />
        </span>
        <input
          className="lw-loc-input"
          type="text"
          value={city}
          autoComplete="off"
          aria-label="Town, city or postcode"
          onFocus={() => setCityOpen(true)}
          onChange={(e) => {
            setCityInput(e.target.value);
            setCityOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && cityOpen && towns[0]) {
              e.preventDefault();
              pickTown(towns[0].city);
            }
            if (e.key === 'Escape') setCityOpen(false);
          }}
        />
        <div className={`lw-dropdown-menu ${cityOpen ? 'is-open' : ''}`}>
          {towns.length ? (
            towns.map((l) => (
              <button key={l.city} type="button" className="lw-dd-item" onClick={() => pickTown(l.city)}>
                {l.city}
                {l.tag && <span className="lw-dd-tag">{l.tag}</span>}
              </button>
            ))
          ) : (
            <p className="cu-topsearch-none">No matching UK town or postcode</p>
          )}
        </div>
      </div>
      <div className="lw-radius-wrap">
        <CustomSelect
          id="cu-top-radius"
          name="radius"
          ariaLabel="Search radius"
          leadingIcon={<LocateFixedIcon size={17} />}
          value={rawState.radius}
          onChange={(val) => setRadius(Number(val) || 10)}
          options={RADIUS_OPTIONS}
        />
      </div>
      <div className={`lw-query-wrap${SpeechRec ? '' : ' cu-no-voice'}`}>
        <input
          className="lw-query-input"
          type="search"
          value={q}
          placeholder="Plumbers, electricians, locksmiths"
          autoComplete="off"
          aria-label="Search trades and services"
          onChange={(e) => setQ(e.target.value)}
        />
        {SpeechRec && (
          <button type="button" className="lw-voice-btn" aria-label={listening ? 'Listening' : 'Search by voice'} aria-pressed={listening} onClick={listen}>
            <MicIcon size={19} />
          </button>
        )}
        <button type="submit" className="lw-search-btn" aria-label="Search">
          <SearchIcon size={17} />
        </button>
      </div>
    </form>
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
