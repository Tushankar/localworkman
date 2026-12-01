import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import CheckBadge from '../CheckBadge';

export default function PricingTiersGrid({ proPrice, proSubnote }) {
  const focusMobile = () => document.getElementById('jdQuickMobile')?.focus();

  return (
    <div className="lw-tiers-grid">
      <div className="lw-tier-card">
        <div>
          <div className="lw-tier-top">
            <span className="lw-tier-label">For UK households</span>
          </div>
          <h2 className="lw-tier-name">Homeowners</h2>
          <p className="lw-tier-desc">
            Find local checked tradespeople and compare written GBP quotes.
          </p>
          <div className="lw-tier-price">
            £0 <span>per search</span>
          </div>
          <div className="lw-tier-subnote">Free directory access across the UK</div>
          <ul className="lw-check-list">
            <li><CheckBadge /><span>Postcode search within 1 to 50 miles</span></li>
            <li><CheckBadge /><span>Verified Gas Safe, NICEIC, FMB, and MLA credentials</span></li>
            <li><CheckBadge /><span>Fixed-price written GBP quotes before work starts</span></li>
            <li><CheckBadge /><span>Klarna Pay Now, 30 Days, or 3 instalments (0% APR)</span></li>
          </ul>
        </div>
        <Link to={ROUTES.SEARCH} className="lw-btn lw-btn-outline" style={{ width: '100%' }}>
          Browse Local Trades
        </Link>
      </div>

      <div className="lw-tier-card">
        <div>
          <div className="lw-tier-top">
            <span className="lw-tier-label">Starter listing</span>
          </div>
          <h2 className="lw-tier-name">Basic Business Profile</h2>
          <p className="lw-tier-desc">
            Claim your directory listing and verify your company details.
          </p>
          <div className="lw-tier-price">
            £0 <span>per month</span>
          </div>
          <div className="lw-tier-subnote">For sole traders and UK limited companies</div>
          <ul className="lw-check-list">
            <li><CheckBadge /><span>Company profile page with trading hours and bio</span></li>
            <li><CheckBadge /><span>UK postcode coverage and listed trade services</span></li>
            <li><CheckBadge /><span>Verified customer ratings from settled jobs</span></li>
            <li><CheckBadge /><span>Upgrade to priority ranking anytime</span></li>
          </ul>
        </div>
        <a
          href="#jdQuickMobile"
          className="lw-btn lw-btn-outline"
          style={{ width: '100%' }}
          onClick={focusMobile}
        >
          Claim Free Profile
        </a>
      </div>

      <div className="lw-tier-card is-featured">
        <div>
          <div className="lw-tier-top">
            <span className="lw-tier-label">Recommended for active trades</span>
            <span className="lw-badge paid">0% Commission</span>
          </div>
          <h2 className="lw-tier-name">Trade Pro Membership</h2>
          <p className="lw-tier-desc">
            Priority search ranking, unlimited enquiries, and Klarna invoicing.
          </p>
          <div className="lw-tier-price">
            {proPrice} <span>per month</span>
          </div>
          <div className="lw-tier-subnote">{proSubnote}</div>
          <ul className="lw-check-list">
            <li><CheckBadge blurple /><span>Priority placement in local UK postcode searches</span></li>
            <li><CheckBadge blurple /><span>Unlimited direct enquiries with £0 per-lead fees</span></li>
            <li><CheckBadge blurple /><span>Register badges and £2M to £10M insurance proof</span></li>
            <li><CheckBadge blurple /><span>Fixed-price GBP quotes and Klarna settlement</span></li>
            <li><CheckBadge blurple /><span>Monthly HMRC-ready VAT statements and CSV export</span></li>
          </ul>
        </div>
        <a
          href="#jdQuickMobile"
          className="lw-btn lw-btn-primary"
          style={{ width: '100%' }}
          onClick={focusMobile}
        >
          Start Trade Pro
        </a>
      </div>
    </div>
  );
}
