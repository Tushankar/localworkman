import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import CheckBadge from '../CheckBadge';

// Three tiers (spec 2.2): customers free, Individual Service Provider, Company Account.
// Prices arrive formatted from PricingPage, which reads them from settings.plans.
export default function PricingTiersGrid({ individualPrice, companyPrice, subnote, billing }) {
  // The annual choice travels through sign-up to the onboarding payment step
  const billingQs = billing === 'annual' ? '&billing=annual' : '';
  return (
    <div className="lw-tiers-grid">
      <div className="lw-tier-card">
        <div>
          <div className="lw-tier-top">
            <span className="lw-tier-label">For UK households</span>
          </div>
          <h2 className="lw-tier-name">Customer</h2>
          <p className="lw-tier-desc">
            Find verified local tradespeople and compare written GBP quotes.
          </p>
          <div className="lw-tier-price">
            £0 <span>free forever</span>
          </div>
          <div className="lw-tier-subnote">No sign-up fee, no booking fee</div>
          <ul className="lw-check-list">
            <li><CheckBadge /><span>Postcode search within 1 to 50 miles</span></li>
            <li><CheckBadge /><span>Filter by NVQ and City &amp; Guilds grade, Gas Safe, NICEIC and more</span></li>
            <li><CheckBadge /><span>Every provider ID-checked and verified</span></li>
            <li><CheckBadge /><span>Fixed-price written quotes before work starts</span></li>
            <li><CheckBadge /><span>Klarna Pay Now, Pay in 30 days or Pay in 3 (0% APR)</span></li>
          </ul>
        </div>
        <Link to={ROUTES.SEARCH} className="lw-btn lw-btn-outline" style={{ width: '100%' }}>
          Find a tradesperson
        </Link>
      </div>

      <div className="lw-tier-card is-featured">
        <div>
          <div className="lw-tier-top">
            <span className="lw-tier-label">Sole traders</span>
            <span className="lw-badge paid">0% commission</span>
          </div>
          <h2 className="lw-tier-name">Individual Service Provider</h2>
          <p className="lw-tier-desc">
            Your verified storefront, local leads and invoicing in one place.
          </p>
          <div className="lw-tier-price">
            {individualPrice} <span>per month</span>
          </div>
          <div className="lw-tier-subnote">{subnote}</div>
          <ul className="lw-check-list">
            <li><CheckBadge blurple /><span>Digital storefront with photos, services and reviews</span></li>
            <li><CheckBadge blurple /><span>Verified trade and college grade badges</span></li>
            <li><CheckBadge blurple /><span>Geospatial lead visibility in your postcode radius</span></li>
            <li><CheckBadge blurple /><span>CRM pipeline from enquiry to paid invoice</span></li>
            <li><CheckBadge blurple /><span>Klarna invoicing, paid in full in GBP</span></li>
            <li><CheckBadge blurple /><span>Eligible to be hired by companies on the platform</span></li>
            <li><CheckBadge blurple /><span>1-click upgrade to Company, history kept</span></li>
          </ul>
        </div>
        <Link to={`${ROUTES.SIGNUP_TRADER}${billingQs}`} className="lw-btn lw-btn-primary" style={{ width: '100%' }}>
          Start as an individual
        </Link>
      </div>

      <div className="lw-tier-card">
        <div>
          <div className="lw-tier-top">
            <span className="lw-tier-label">Limited companies and teams</span>
          </div>
          <h2 className="lw-tier-name">Company Account</h2>
          <p className="lw-tier-desc">
            Everything in Individual, plus the tools to run a workforce.
          </p>
          <div className="lw-tier-price">
            {companyPrice} <span>per month</span>
          </div>
          <div className="lw-tier-subnote">{subnote}</div>
          <ul className="lw-check-list">
            <li><CheckBadge /><span>Everything in Individual</span></li>
            <li><CheckBadge /><span>Multi-worker job dispatch</span></li>
            <li><CheckBadge /><span>Hire verified traders already on the platform</span></li>
            <li><CheckBadge /><span>Onboard external staff, accounts created for them</span></li>
            <li><CheckBadge /><span>Internal work pricing per worker</span></li>
            <li><CheckBadge /><span>Private company community chat</span></li>
            <li><CheckBadge /><span>Corporate analytics</span></li>
            <li><CheckBadge /><span>HMRC VAT reporting</span></li>
          </ul>
        </div>
        <Link to={`${ROUTES.SIGNUP_TRADER}&type=company${billingQs}`} className="lw-btn lw-btn-outline" style={{ width: '100%' }}>
          Register a company
        </Link>
      </div>
    </div>
  );
}
