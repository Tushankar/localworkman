import { useState } from 'react';
import { Link } from 'react-router-dom';
import CheckBadge from '../components/CheckBadge';
import { ROUTES } from '../constants/routes';
import PublicInnerLayout from '../layouts/PublicInnerLayout';

const TRADER_STORIES = [
  {
    biz: 'Thames & Co. Plumbing',
    loc: 'Camden Town, London NW1',
    quote:
      'Switching from pay-per-lead directories saved us over £600 a month. Every homeowner enquiry comes straight through with zero lead bidding.',
  },
  {
    biz: 'SparkRight Electrical Ltd',
    loc: 'Islington, London N1',
    quote:
      'Customers appreciate agreeing a fixed EICR or EV charger price in writing and settling via Klarna Split in 3 while we receive full payout.',
  },
  {
    biz: 'Clifton Heritage Builders',
    loc: 'Clifton, Bristol BS8',
    quote:
      'Showing verified FMB membership and £10M public liability upfront brings genuine extension surveys rather than tyre-kickers.',
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Per-lead and enquiry fee',
    lw: '£0 (unlimited enquiries)',
    ppl: '£12 to £45 per shared lead',
    comm: '£0 upfront',
  },
  {
    feature: 'Commission on completed jobs',
    lw: '0% (keep 100% of quote)',
    ppl: '0%',
    comm: '12% to 18% of job total',
  },
  {
    feature: 'Homeowner search and quotes',
    lw: 'Free forever',
    ppl: 'Free',
    comm: 'Service fees added at checkout',
  },
  {
    feature: 'Written fixed-price quote lock',
    lw: 'Included',
    ppl: 'Not included',
    comm: 'Limited',
  },
  {
    feature: 'Klarna 0% APR customer options',
    lw: 'Pay Now, 30 Days, Split in 3',
    ppl: 'Not supported',
    comm: 'Card only',
  },
  {
    feature: 'Monthly VAT statements and CSV',
    lw: 'Automated PDF and CSV',
    ppl: 'Manual receipts',
    comm: 'Basic payout log',
  },
  {
    feature: 'Verified review protection',
    lw: 'Verified paid jobs only',
    ppl: 'Unverified submissions',
    comm: 'Post-job only',
  },
  {
    feature: 'Minimum contract term',
    lw: '30-day rolling (cancel anytime)',
    ppl: 'Credit bundle lock-in',
    comm: 'Platform exclusivity terms',
  },
];

const PRICING_FAQS = [
  {
    q: 'Can I list my UK trade business for free before upgrading?',
    a: 'Yes. Verified sole traders and limited companies can claim a Free Basic Profile with trading hours, postcode coverage, and reviews, and upgrade to Trade Pro anytime.',
  },
  {
    q: 'Are there per-lead charges or hidden commission fees?',
    a: 'No. Homeowners search free of charge, and Trade Pro members pay one flat monthly subscription (£50/month rolling or £42/month billed annually) with 0% commission.',
  },
  {
    q: 'Do I receive HMRC-compliant VAT invoices?',
    a: 'Every Stripe billing cycle generates an itemised GBP VAT statement showing net cost and 20% UK VAT for your accounts.',
  },
  {
    q: 'How does Klarna settle customer invoices?',
    a: 'When a homeowner accepts a fixed-price quote, they can pay via Klarna Pay Now, Pay in 30 Days, or Pay in 3 interest-free instalments while you are paid in full in GBP.',
  },
];

export default function PricingPage() {
  const [billing, setBilling] = useState('monthly');
  const [mobileInput, setMobileInput] = useState('');
  const [formHelp, setFormHelp] = useState('');
  const [formInvalid, setFormInvalid] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const proPrice = billing === 'annual' ? '£42.00' : '£50.00';
  const proSubnote =
    billing === 'annual'
      ? '£504.00 billed annually via Stripe (VAT invoice included)'
      : 'Billed monthly via Stripe, cancel anytime (VAT invoice included)';

  const handleQuickStart = (e) => {
    e.preventDefault();
    const digits = mobileInput.replace(/\D/g, '');
    if (digits.length < 9) {
      setFormInvalid(true);
      setFormHelp('Enter a valid UK mobile number such as 7700 900123.');
      document.getElementById('jdQuickMobile')?.focus();
      return;
    }
    setFormInvalid(false);
    setFormHelp('Number format checked (+44 ' + digits + '). SMS onboarding is disabled in this static preview.');
    setMobileInput('');
  };

  return (
    <PublicInnerLayout
      showStrip
      stripText="Households search free forever; Trade Pro is £50 per month with 0% commission."
      stripLinkText="Trust and Safety standards"
      stripLinkTo={ROUTES.TRUST_SAFETY}
      footerLinks={[
        { to: ROUTES.HOME, label: 'Directory Home' },
        { to: ROUTES.SEARCH, label: 'Browse Trades' },
        { to: ROUTES.TRUST_SAFETY, label: 'Trust and Safety' },
      ]}
    >
      <section className="lw-page-hero">
        <div className="lw-hero-grid-lines" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="lw-container">
          <div className="lw-page-hero-inner">
            <h1 className="lw-hero-h1">
              Flat monthly pricing for UK trades.
            </h1>
            <p className="lw-hero-lead">
              Homeowners search free. Trade Pro is one flat monthly fee.
            </p>

            <div className="lw-billing-toggle" role="group" aria-label="Billing frequency">
              <button
                type="button"
                className={`lw-billing-btn ${billing === 'monthly' ? 'is-active' : ''}`}
                onClick={() => setBilling('monthly')}
              >
                Monthly billing
              </button>
              <button
                type="button"
                className={`lw-billing-btn ${billing === 'annual' ? 'is-active' : ''}`}
                onClick={() => setBilling('annual')}
              >
                Annual billing
                <span className="lw-billing-save">Save 16%</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="lw-container lw-main-body has-hero-overlap">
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
              <div className="lw-tier-subnote">
                For sole traders and UK limited companies
              </div>
              <ul className="lw-check-list">
                <li>
                  <CheckBadge />
                  <span>Company profile page with trading hours and bio</span>
                </li>
                <li>
                  <CheckBadge />
                  <span>UK postcode coverage and listed trade services</span>
                </li>
                <li>
                  <CheckBadge />
                  <span>Verified customer ratings from settled jobs</span>
                </li>
                <li>
                  <CheckBadge />
                  <span>Upgrade to priority ranking anytime</span>
                </li>
              </ul>
            </div>
            <a
              href="#jdQuickMobile"
              className="lw-btn lw-btn-outline"
              style={{ width: '100%' }}
              onClick={() => document.getElementById('jdQuickMobile')?.focus()}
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
                <li>
                  <CheckBadge blurple />
                  <span>Priority placement in local UK postcode searches</span>
                </li>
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
            <a
              href="#jdQuickMobile"
              className="lw-btn lw-btn-primary"
              style={{ width: '100%' }}
              onClick={() => document.getElementById('jdQuickMobile')?.focus()}
            >
              Start Trade Pro
            </a>
          </div>
        </div>

        <section className="lw-band-well" aria-labelledby="claimHeading">
          <div className="lw-container lw-join-grid">
            <div>
              <h2 id="claimHeading" className="lw-join-title">
                Claim your UK trade business profile
              </h2>
              <span className="lw-join-sub">
                Enter your trading mobile to check eligibility and onboarding steps.
              </span>
            </div>
            <form
              id="tradeJoinForm"
              className="lw-join-form-col"
              data-endpoint=""
              onSubmit={handleQuickStart}
              noValidate
            >
              <div className="lw-join-form">
                <label htmlFor="jdQuickMobile" className="visually-hidden">
                  UK mobile number
                </label>
                <div className="lw-phone-field">
                  <span className="lw-phone-prefix">+44</span>
                  <input
                    id="jdQuickMobile"
                    name="jdQuickMobile"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    maxLength={12}
                    aria-invalid={formInvalid}
                    aria-describedby="quickMobileHelp"
                    value={mobileInput}
                    onChange={(e) => setMobileInput(e.target.value)}
                    placeholder="7700 900123"
                  />
                </div>
                <button type="submit" className="lw-btn lw-btn-outline">
                  Check Mobile Eligibility
                </button>
              </div>
              <p
                id="quickMobileHelp"
                className={`lw-form-help ${formInvalid ? 'is-error' : ''}`}
                aria-live="polite"
              >
                {formHelp}
              </p>
            </form>
          </div>
        </section>

        <section className="lw-section-block">
          <div className="lw-section-header">
            <h2>How Localworkman UK compares</h2>
            <p>A direct breakdown against pay-per-lead directories and commission platforms.</p>
          </div>
          <div className="lw-table-scroll">
            <table className="lw-table lw-compare-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th className="is-lw">Localworkman Pro</th>
                  <th>Pay-per-lead sites</th>
                  <th>Commission platforms</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td><strong>{row.feature}</strong></td>
                    <td className="is-lw">{row.lw}</td>
                    <td>{row.ppl}</td>
                    <td>{row.comm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lw-section-block">
          <div className="lw-section-header">
            <h2>Feedback from UK trade members</h2>
            <p>Engineers, electricians, and builders operating on flat monthly membership.</p>
          </div>
          <div className="lw-stories-grid">
            {TRADER_STORIES.map((story) => (
              <div key={story.biz} className="lw-story-item">
                <p className="lw-story-quote">
                  &ldquo;{story.quote}&rdquo;
                </p>
                <div className="lw-story-meta">
                  <strong>{story.biz}</strong>
                  <span>{story.loc}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lw-section-block">
          <div className="lw-section-header">
            <h2>Billing and VAT questions</h2>
            <p>Clear answers for UK homeowners, sole traders, and limited companies.</p>
          </div>
          <div className="lw-faq-list">
            {PRICING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="lw-faq-item">
                  <button
                    type="button"
                    className="lw-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span className="lw-faq-icon" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && <div className="lw-faq-body">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </PublicInnerLayout>
  );
}
