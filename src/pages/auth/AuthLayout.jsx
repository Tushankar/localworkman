import { Link } from 'react-router-dom';
import logoImg from '../../assets/localworkman-logo.png';
import { CheckIcon } from '../../components/Icons';
import { LanguageSwitcher } from '../../portal/shell/TopbarControls';

const CUSTOMER_POINTS = [
  { title: 'Free for customers', text: 'Search, chat and book without a platform fee.' },
  { title: 'A fixed price, in writing', text: 'Traders send a binding quote in the chat. One click locks it.' },
  { title: 'Pay with Klarna when it is done', text: 'Pay now, in 30 days, or in 3 interest-free parts.' },
];

const TRADER_POINTS = [
  { title: '£50 a month, flat', text: 'Unlimited leads. No pay-per-lead fees, no commission.' },
  { title: 'Your own storefront', text: 'Credentials, insurance, portfolio and service areas in one profile.' },
  { title: 'Paid through the platform', text: 'Issue a Klarna invoice the moment the job is done.' },
];

export default function AuthLayout({ audience = 'customer', heading, children }) {
  const points = audience === 'trader' ? TRADER_POINTS : CUSTOMER_POINTS;
  return (
    <div className="pt-auth">
      <aside className="pt-auth-aside">
        <Link to="/" className="pt-brand" aria-label="Local Workman home">
          <img src={logoImg} alt="" width="147" height="36" style={{ height: 36 }} />
        </Link>
        <div>
          <h2>{heading || (audience === 'trader' ? 'Win local work without paying per lead.' : 'Trusted local trades, agreed in writing.')}</h2>
          <ul className="pt-auth-steps" style={{ marginTop: 'var(--space-xl)' }}>
            {points.map((p) => (
              <li key={p.title}>
                <CheckIcon size={18} />
                <span>
                  <b>{p.title}</b>
                  {p.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="pt-small" style={{ margin: 0 }}>Local Workman Ltd, registered in England &amp; Wales.</p>
      </aside>
      <main className="pt-auth-main">
        <div className="pt-auth-top">
          <Link to="/" className="pt-link">
            Back to Local Workman
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="pt-auth-form">{children}</div>
      </main>
    </div>
  );
}
