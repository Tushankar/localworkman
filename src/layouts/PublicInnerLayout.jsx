import { Link, NavLink, useLocation } from 'react-router-dom';
import logoImg from '../assets/localworkman-logo.png';
import LanguageDropdown from '../components/LanguageDropdown';
import { ChevronLeftIcon } from '../components/Icons';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';

export default function PublicInnerLayout({
  children,
  showStrip = false,
  stripText,
  stripLinkText,
  stripLinkTo,
  showLanguageSwitcher = false,
  backToSearch = false,
  showFooter = true,
  footerLinks = [],
}) {
  const { dict } = useMarketplace();
  const location = useLocation();
  const isSearchPage = location.pathname === ROUTES.SEARCH;

  return (
    <>
      {showStrip && (
        <div className="lw-strip-banner">
          <span>{stripText}</span>
          {stripLinkTo && stripLinkText && (
            <Link to={stripLinkTo}>{stripLinkText}</Link>
          )}
        </div>
      )}

      <header className="lw-site-header">
        <div className="lw-container lw-topbar-row">
          <Link
            to={ROUTES.HOME}
            className="lw-brand-link"
            aria-label="Localworkman UK Home"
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
          <nav className="lw-pub-nav" aria-label="Primary Navigation">
            <LanguageDropdown variant="inner" />
            {backToSearch ? (
              <Link to={ROUTES.SEARCH} className="lw-pub-link">
                <ChevronLeftIcon size={16} strokeWidth={2} />
                <span>Back to Search</span>
              </Link>
            ) : (
              <>
                <Link to={ROUTES.HOME} className="lw-pub-link">
                  Directory Home
                </Link>
                <NavLink
                  to={ROUTES.SEARCH}
                  className={({ isActive }) =>
                    `lw-pub-link ${isActive ? 'is-current' : ''}`
                  }
                >
                  {dict.navSearch}
                </NavLink>
              </>
            )}
            <NavLink
              to={ROUTES.PRICING}
              className={({ isActive }) =>
                `lw-pub-link ${isActive ? 'is-current' : ''}`
              }
            >
              {dict.navPricing}
            </NavLink>
            <NavLink
              to={ROUTES.TRUST_SAFETY}
              className={({ isActive }) =>
                `lw-pub-link ${isActive ? 'is-current' : ''}`
              }
            >
              {dict.navTrust}
            </NavLink>
            {!isSearchPage && (
              <Link
                to={ROUTES.SEARCH}
                className="lw-btn lw-btn-outline lw-btn-sm"
                style={{ height: '32px', minHeight: '32px', padding: '0 14px', fontSize: '13px' }}
              >
                Browse Trades
              </Link>
            )}
          </nav>
        </div>
      </header>

      {children}

      {showFooter && (
        <footer className="lw-inner-footer">
          <div className="lw-container lw-inner-footer-row">
            <span>2026 Localworkman Ltd. Registered in England &amp; Wales.</span>
            <div className="lw-inner-footer-links">
              {footerLinks.map((lnk) => (
                <Link key={lnk.to + lnk.label} to={lnk.to}>
                  {lnk.label}
                </Link>
              ))}
            </div>
          </div>
        </footer>
      )}
    </>
  );
}
