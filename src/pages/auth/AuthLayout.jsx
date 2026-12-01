import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import logoImg from '../../assets/localworkman-logo.png';
import { ROUTES } from '../../constants/routes';
import { useMarketplace } from '../../hooks/useMarketplace';
import { CardIcon, FileIcon, LockIcon, ReceiptIcon, ShieldIcon, StoreIcon, TagIcon } from '../../components/Icons';
import { LanguageSwitcher } from '../../portal/shell/TopbarControls';

const CUSTOMER_POINTS = [
  { Icon: TagIcon, title: 'Free for customers', text: 'Search, chat and book with no platform fee.' },
  { Icon: FileIcon, title: 'A fixed price, in writing', text: 'Traders send a binding quote. One click locks it.' },
  { Icon: CardIcon, title: 'Pay with Klarna when done', text: 'Now, in 30 days, or in 3 interest-free parts.' },
];

const TRADER_POINTS = [
  { Icon: TagIcon, title: '£50 a month, flat', text: 'Unlimited leads. No per-lead fees, no commission.' },
  { Icon: StoreIcon, title: 'Your own storefront', text: 'Credentials, insurance, portfolio and areas in one profile.' },
  { Icon: ReceiptIcon, title: 'Paid through the platform', text: 'Send a Klarna invoice the moment the job is done.' },
];

export default function AuthLayout({ audience = 'customer', heading, children }) {
  const { t } = useTranslation();
  const { dict } = useMarketplace();
  const { pathname, search } = useLocation();
  const isTrader = audience === 'trader';
  // Offer the other auth page in the header, carrying ?next through.
  const next = new URLSearchParams(search).get('next');
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';
  const switchTo =
    pathname === ROUTES.SIGNUP
      ? { to: `${ROUTES.LOGIN}${keepNext}`, label: t('auth.signIn') }
      : pathname === ROUTES.JOIN
        ? null
        : { to: `${ROUTES.SIGNUP}${keepNext}`, label: t('auth.signUp') };
  const points = isTrader ? TRADER_POINTS : CUSTOMER_POINTS;
  return (
    <div className="pt-auth">
      <header className="pt-auth-header">
        <div className="pt-auth-header-in">
          <Link to={ROUTES.HOME} className="pt-brand" aria-label="Local Workman home">
            <img src={logoImg} alt="" width="123" height="41" />
          </Link>
          <nav className="pt-auth-nav" aria-label="Main navigation">
            <NavLink to={ROUTES.SEARCH}>{dict.navSearch}</NavLink>
            <NavLink to={ROUTES.PRICING}>{dict.navPricing}</NavLink>
            <NavLink to={ROUTES.TRUST_SAFETY}>{dict.navTrust}</NavLink>
          </nav>
          <div className="pt-auth-header-end">
            <LanguageSwitcher />
            {switchTo && (
              <Link to={switchTo.to} className="lw-btn lw-btn-outline lw-btn-sm pt-auth-switch">
                {switchTo.label}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="pt-auth-body">
        <div className="pt-auth-card">
          <aside className="pt-auth-aside" aria-label={isTrader ? 'Why traders join' : 'Why customers use Local Workman'}>
            <Link to="/" className="pt-auth-aside-logo" aria-label="Local Workman home">
              <img src={logoImg} alt="" width="300" height="100" />
            </Link>
            <h2>{heading || (isTrader ? 'Win local work without paying per lead.' : 'Trusted local trades, agreed in writing.')}</h2>
            <ul className="pt-auth-steps">
              {points.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className="pt-auth-step-icon">
                    <Icon size={16} />
                  </span>
                  <span>
                    <b>{title}</b>
                    {text}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-auth-trust">
              <span>
                <ShieldIcon size={14} /> ID-checked traders
              </span>
              <span>
                <LockIcon size={14} /> Encrypted sign-in
              </span>
            </div>
            <p className="pt-auth-legal">Local Workman Ltd, registered in England &amp; Wales.</p>
          </aside>
          {/* Scrolls on its own on desktop so the side panel stays put. */}
          <section className="pt-auth-form">
            <div className="pt-auth-form-in">{children}</div>
          </section>
        </div>
      </main>

      <footer className="pt-auth-foot">Local Workman Ltd, registered in England &amp; Wales.</footer>
    </div>
  );
}
