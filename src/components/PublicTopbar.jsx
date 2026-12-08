import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLogo } from '../utils/theme';
import { ROUTES } from '../constants/routes';
import { useClickOutside } from '../hooks/useClickOutside';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';
import { timeAgo } from '../utils/time';
import LanguageDropdown from './LanguageDropdown';
import LoginModal from './LoginModal';
import ThemeToggle from './ThemeToggle';

const ROLE_LABEL = {
  customer: 'Customer account',
  trader: 'Trader account',
  admin: 'Super Admin',
};

// Shortcuts from the public navigation into each portal
const PORTAL_LINKS = {
  customer: [
    { to: '/customer', label: 'My dashboard' },
    { to: '/customer/jobs', label: 'My jobs and quotes' },
    { to: '/request-quote', label: 'Request a quote' },
    { to: '/customer/payments', label: 'Payments and invoices' },
    { to: '/customer/settings', label: 'Account settings' },
  ],
  trader: [
    { to: '/trader', label: 'Trader dashboard' },
    { to: '/trader/leads', label: 'CRM pipeline and leads' },
    { to: '/leads', label: 'Buy new leads' },
    { to: '/trader/schedule', label: 'Schedule' },
    { to: '/trader/storefront', label: 'Storefront', managerOnly: true },
    { to: '/trader/team', label: 'Team', managerOnly: true },
    { to: '/trader/billing', label: 'Billing', managerOnly: true },
  ],
  admin: [
    { to: '/admin', label: 'Admin dashboard' },
    { to: '/admin/moderation', label: 'Moderation queue' },
    { to: '/admin/disputes', label: 'Disputes' },
    { to: '/admin/traders', label: 'Traders and KYC' },
    { to: '/admin/reports', label: 'Reports' },
  ],
};

const navLinkClass = ({ isActive }) =>
  `lw-nav-link ${isActive ? 'is-active' : ''}`;

/**
 * Shared public top navigation bar used across the homepage and public inner pages
 * (Browse Trades, Pricing, Trust & Safety, and Trader Profiles).
 */
export default function PublicTopbar({ onOpenLogin }) {
  const logoImg = useLogo();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [location.pathname, location.search]);
  const navigate = useNavigate();
  const {
    dict,
    showToast,
    currentUser,
    myNotifications,
    markNotificationsRead,
    logout,
    canManageBusiness,
    rawState,
  } = useMarketplace();
  const openLeads = (rawState.leads || []).filter((l) => l.status === 'open').length;

  const home = currentUser ? portalPathFor(currentUser.role) : '/';
  const unread = myNotifications.filter((n) => !n.read).length;
  const latest = myNotifications.slice(0, 5);
  // Notifications may carry another role's path; keep the reader in their own portal
  const linkForRole = (link) =>
    (link || '/').replace(/^\/(customer|trader|admin)(?=\/|$)/, home);
  const portalLinks =
    PORTAL_LINKS[currentUser?.role]?.filter(
      (l) => !l.managerOnly || canManageBusiness
    ) || [];

  const [accountOpen, setAccountOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [localLoginOpen, setLocalLoginOpen] = useState(false);

  const accountRef = useRef(null);
  const notifyRef = useRef(null);

  useClickOutside(accountRef, () => setAccountOpen(false), accountOpen);
  useClickOutside(notifyRef, () => setNotifyOpen(false), notifyOpen);

  const openLogin = () => {
    if (onOpenLogin) onOpenLogin();
    else setLocalLoginOpen(true);
  };

  return (
    <>
      <div className="lw-topbar">
        <Link
          to={ROUTES.HOME}
          className="lw-logo"
          aria-label="Local Workman UK Home"
          onClick={(e) => {
            if (location.pathname === ROUTES.HOME) {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <img
            src={logoImg}
            alt="Local Workman"
            width="164"
            height="40"
            style={{
              height: '40px',
              width: 'auto',
              display: 'block',
              objectFit: 'contain',
            }}
          />
        </Link>

        <nav className="lw-nav" aria-label="Main Navigation">
          <button
            type="button"
            className="lw-nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="lw-nav-links"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
            </svg>
          </button>
          <div id="lw-nav-links" className={`lw-nav-links ${menuOpen ? 'is-open' : ''}`}>
          <LanguageDropdown variant="homepage" />

          <NavLink to={ROUTES.SEARCH} className={navLinkClass}>
            {dict.navSearch}
          </NavLink>
          <NavLink
            to={ROUTES.LEADS}
            className={(s) => `${navLinkClass(s)} lw-nav-leads`}
            aria-label={`${dict.navLeads || 'Leads'}${openLeads ? `, ${openLeads} open` : ''}`}
          >
            <span className="lw-nav-leads-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path className="lw-magnet" d="M6 4v7a6 6 0 0 0 12 0V4h-4v7a2 2 0 0 1-4 0V4z" />
                <path d="M6 8h4M14 8h4" />
                <path className="lw-spark lw-spark-1" d="M3 18l1.5-1" />
                <path className="lw-spark lw-spark-2" d="M21 18l-1.5-1" />
                <path className="lw-spark lw-spark-3" d="M12 22v-1.5" />
              </svg>
            </span>
            {dict.navLeads || 'Leads'}
            {openLeads > 0 && <span className="lw-nav-leads-count">{openLeads}</span>}
          </NavLink>
          <NavLink to={ROUTES.PRICING} className={navLinkClass}>
            {dict.navPricing}
          </NavLink>
          <NavLink to={ROUTES.TRUST_SAFETY} className={navLinkClass}>
            {dict.navTrust}
          </NavLink>
          <NavLink
            to={
              currentUser?.role === 'trader'
                ? '/trader/leads'
                : '/signup?role=trader'
            }
            className={navLinkClass}
          >
            {currentUser?.role === 'trader' ? 'My CRM' : 'For traders'}
          </NavLink>
          </div>

          <ThemeToggle className="lw-notify-btn" size={19} />

          <div className="lw-dropdown-host" ref={notifyRef}>
            <button
              type="button"
              className="lw-notify-btn"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
              aria-expanded={notifyOpen}
              onClick={(e) => {
                e.stopPropagation();
                setNotifyOpen((o) => !o);
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" />
              </svg>
              {unread > 0 && <span className="lw-notify-pip" />}
            </button>
            <div
              className={`lw-dropdown-menu is-right ${
                notifyOpen ? 'is-open' : ''
              }`}
              style={{ width: '330px' }}
            >
              <div className="lw-dd-head">
                {currentUser ? 'Notifications' : 'Quotes and bookings'}
              </div>
              {!currentUser && (
                <>
                  <p className="lw-dd-note">
                    Sign in to see quotes, booking updates and invoices from your
                    traders.
                  </p>
                  <button
                    type="button"
                    className="lw-dd-item"
                    onClick={() => {
                      setNotifyOpen(false);
                      openLogin();
                    }}
                  >
                    <span>Sign in</span>
                  </button>
                  <Link
                    to="/signup"
                    className="lw-dd-item"
                    onClick={() => setNotifyOpen(false)}
                  >
                    <span>Create a free account</span>
                  </Link>
                </>
              )}
              {currentUser && latest.length === 0 && (
                <p className="lw-dd-note">You are all caught up.</p>
              )}
              {currentUser &&
                latest.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className="lw-dd-item"
                    onClick={() => {
                      setNotifyOpen(false);
                      if (!n.read) markNotificationsRead([n.id]);
                      navigate(linkForRole(n.link));
                    }}
                  >
                    <span style={{ fontWeight: n.read ? 400 : 600 }}>
                      {n.text}
                    </span>
                    <span className="lw-dd-tag">{timeAgo(n.at)}</span>
                  </button>
                ))}
              {currentUser && (
                <Link
                  to={`${home}/notifications`}
                  className="lw-dd-item"
                  onClick={() => setNotifyOpen(false)}
                >
                  <span>See all notifications</span>
                </Link>
              )}
            </div>
          </div>

          {currentUser ? (
            <div className="lw-dropdown-host" ref={accountRef}>
              <button
                type="button"
                className="lw-login-btn"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setAccountOpen((o) => !o);
                }}
              >
                <span>{currentUser.name.split(' ')[0]}</span>
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M2.5 4.5L6 8l3.5-3.5" />
                </svg>
              </button>
              <div
                className={`lw-dropdown-menu is-right ${
                  accountOpen ? 'is-open' : ''
                }`}
                role="menu"
                style={{ width: '260px' }}
              >
                <div className="lw-dd-head">
                  {currentUser.name}
                  <span className="lw-dd-sub">
                    {ROLE_LABEL[currentUser.role]}
                  </span>
                </div>
                {portalLinks.map((l) => (
                  <Link
                    key={l.to}
                    role="menuitem"
                    to={l.to}
                    className="lw-dd-item"
                    onClick={() => setAccountOpen(false)}
                  >
                    <span>{l.label}</span>
                  </Link>
                ))}
                <button
                  type="button"
                  role="menuitem"
                  className="lw-dd-item"
                  onClick={() => {
                    setAccountOpen(false);
                    logout();
                    showToast('Signed out');
                  }}
                >
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="lw-login-btn" onClick={openLogin}>
              {dict.btnLogin}
            </button>
          )}
        </nav>
      </div>

      {!onOpenLogin && (
        <LoginModal
          isOpen={localLoginOpen}
          onClose={() => setLocalLoginOpen(false)}
        />
      )}
    </>
  );
}
