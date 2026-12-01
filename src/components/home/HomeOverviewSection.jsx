import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import CheckBadge from '../CheckBadge';

export default function HomeOverviewSection({ dict, currentUser }) {
  return (
    <section
      className="lw-mkt-band"
      aria-label="Localworkman UK Portals and Pricing"
    >
      <div className="lw-mkt-head">
        <div>
          <h2>{dict.mktTitle}</h2>
          <p>{dict.mktSub}</p>
        </div>
        <div className="lw-mkt-head-actions">
          <Link to={ROUTES.PRICING} className="lw-btn lw-btn-outline lw-btn-sm">
            Compare plans
          </Link>
          <Link to={ROUTES.TRUST_SAFETY} className="lw-btn lw-btn-outline lw-btn-sm">
            Trust &amp; Safety
          </Link>
        </div>
      </div>

      <div className="lw-mkt-grid">
        <div className="lw-tier-card">
          <div>
            <div className="lw-tier-top">
              <span className="lw-tier-label">{dict.custBadge}</span>
              <span className="lw-badge new">Free forever</span>
            </div>
            <h3 className="lw-tier-name">{dict.custTitle}</h3>
            <p className="lw-tier-desc">
              Find checked local tradespeople and agree fixed GBP prices in writing.
            </p>
            <div className="lw-tier-price">
              £0 <span>per search</span>
            </div>
            <div className="lw-tier-subnote">
              Free directory access across the UK
            </div>
            <ul className="lw-check-list">
              <li>
                <CheckBadge />
                <span>Postcode search within 1 to 50 miles</span>
              </li>
              <li>
                <CheckBadge />
                <span>Verified Gas Safe, NICEIC, FMB, and MLA credentials</span>
              </li>
              <li>
                <CheckBadge />
                <span>Fixed-price written GBP quotes before work starts</span>
              </li>
              <li>
                <CheckBadge />
                <span>Klarna Pay Now, 30 Days, or 3 instalments (0% APR)</span>
              </li>
            </ul>
          </div>
          <div className="lw-mkt-actions">
            <Link
              to={currentUser?.role === 'customer' ? '/request-quote' : ROUTES.SEARCH}
              className="lw-btn lw-btn-outline"
            >
              {currentUser?.role === 'customer' ? 'Request a quote' : 'Browse Local Trades'}
            </Link>
            <Link
              to={currentUser?.role === 'customer' ? '/customer' : '/signup'}
              className="lw-btn lw-btn-outline"
            >
              {currentUser?.role === 'customer' ? 'My dashboard' : 'Create free account'}
            </Link>
          </div>
        </div>

        <div className="lw-tier-card is-featured">
          <div>
            <div className="lw-tier-top">
              <span className="lw-tier-label">{dict.tradBadge}</span>
              <span className="lw-badge paid">0% Commission</span>
            </div>
            <h3 className="lw-tier-name">{dict.tradTitle}</h3>
            <p className="lw-tier-desc">
              Priority search ranking, unlimited direct enquiries, and Klarna invoicing.
            </p>
            <div className="lw-tier-price">
              £50.00 <span>per month</span>
            </div>
            <div className="lw-tier-subnote">
              Billed monthly via Stripe, cancel anytime (VAT invoice included)
            </div>
            <ul className="lw-check-list">
              <li>
                <CheckBadge blurple />
                <span>Unlimited direct enquiries with £0 per-lead fees</span>
              </li>
              <li>
                <CheckBadge blurple />
                <span>Register badges and £2M to £10M insurance proof</span>
              </li>
              <li>
                <CheckBadge blurple />
                <span>Fixed-price GBP quotes and Klarna settlement</span>
              </li>
              <li>
                <CheckBadge blurple />
                <span>Monthly HMRC-ready VAT statements and CSV export</span>
              </li>
            </ul>
          </div>
          <div className="lw-mkt-actions">
            <Link
              to={currentUser?.role === 'trader' ? '/trader/leads' : '/signup?role=trader'}
              className="lw-btn lw-btn-primary"
            >
              {currentUser?.role === 'trader' ? 'Open my CRM' : 'Start Trade Pro'}
            </Link>
            <Link to={ROUTES.PRICING} className="lw-btn lw-btn-outline">
              See full pricing
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
