import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLogo } from '../../utils/theme';
import { CardIcon, FileIcon, LockIcon, ReceiptIcon, ShieldIcon, StoreIcon, TagIcon } from '../../components/Icons';
import PublicTopbar from '../../components/PublicTopbar';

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

export default function AuthLayout({ audience = 'customer', heading, size = 'default', children }) {
  const logoImg = useLogo();
  const isTrader = audience === 'trader';
  // Arriving from a scrolled public page must not leave the header scrolled off.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const points = isTrader ? TRADER_POINTS : CUSTOMER_POINTS;
  return (
    <div className="pt-auth">
      {/* Same navbar as every other public page; its Sign in button opens the sign-in modal. */}
      <header className="lw-header is-compact">
        <div className="lw-container">
          <PublicTopbar />
        </div>
      </header>

      <main className="pt-auth-body">
        <div className={`pt-auth-card${size === 'tall' ? ' pt-auth-card--tall' : ''}`}>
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
