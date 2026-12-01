import { Link } from 'react-router-dom';
import CheckBadge from '../components/CheckBadge';
import { ShieldIcon } from '../components/Icons';
import { ROUTES } from '../constants/routes';
import PublicInnerLayout from '../layouts/PublicInnerLayout';

const VETTING_CHECKS = [
  {
    title: 'Photo ID and company check',
    text: 'Sole traders and company directors complete government ID checks alongside Companies House verification.',
  },
  {
    title: 'UK trading address proof',
    text: 'Business premises and residential trading postcodes are matched against UK records before listing.',
  },
  {
    title: 'Official trade register lookup',
    text: 'Gas Safe, NICEIC, Federation of Master Builders, and MLA licences are verified against active registers.',
  },
  {
    title: 'Public liability insurance',
    text: 'UK public liability certificates between £2M and £10M cover are inspected and tracked for expiry.',
  },
  {
    title: 'Financial and standing screening',
    text: 'Routine monitoring checks county court judgements, insolvency notices, and dissolved companies.',
  },
  {
    title: 'Verified paid-job reviews',
    text: 'Only confirmed, settled bookings can publish ratings, preventing anonymous or unverified submissions.',
  },
];

const ACCREDITATION_STANDARDS = [
  {
    badge: 'Gas Safe Register',
    scope: 'Heating and boilers',
    detail:
      'Gas installation and boiler servicing engineers hold active UK Gas Safe registration verified against the public register.',
  },
  {
    badge: 'NICEIC and NAPIT',
    scope: 'Electrical and EV',
    detail:
      'Certified domestic installers qualified for Part P notifications, landlord EICR certificates, and EV home chargers.',
  },
  {
    badge: 'FMB and TrustMark',
    scope: 'Building and roofing',
    detail:
      'Trade body checks paired with £2M to £10M liability insurance keep structural and roofing work covered.',
  },
];

export default function TrustSafetyPage() {
  return (
    <PublicInnerLayout
      showStrip
      stripText="Every Trade Pro member passes a six-point verification check before receiving enquiries."
      stripLinkText="Membership pricing"
      stripLinkTo={ROUTES.PRICING}
      footerLinks={[
        { to: ROUTES.HOME, label: 'Directory Home' },
        { to: ROUTES.SEARCH, label: 'Browse Trades' },
        { to: ROUTES.PRICING, label: 'Pricing' },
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
              Checked tradespeople. Verified reviews.
            </h1>
            <p className="lw-hero-lead">
              Pro businesses pass identity, register, and insurance checks before listing.
            </p>
            <nav className="lw-anchor-nav" aria-label="Trust sections">
              <a href="#vetting">Six-point vetting</a>
              <a href="#accreditations">UK trade registers</a>
              <a href="#safeguards">Buyer and trader safeguards</a>
              <a href="#compliance">Disputes and UK regulation</a>
            </nav>
          </div>
        </div>
      </section>

      <main className="lw-container lw-main-body">
        <section id="vetting">
          <div className="lw-section-header">
            <h2>Our six-point vetting standard</h2>
            <p>Checks completed before a UK trade business displays verified status.</p>
          </div>
          <ol className="lw-vetting-list">
            {VETTING_CHECKS.map((chk) => (
              <li key={chk.title} className="lw-vetting-item">
                <h3>{chk.title}</h3>
                <p>{chk.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="accreditations" className="lw-band-well">
          <div className="lw-container">
            <div className="lw-section-header">
              <h2>Recognised UK trade accreditations</h2>
              <p>Profiles display register-checked licence numbers and active public liability policies.</p>
            </div>
            <div className="lw-ledger-grid">
              {ACCREDITATION_STANDARDS.map((item) => (
                <div key={item.badge} className="lw-ledger-col">
                  <div className="lw-ledger-head">
                    <span className="lw-badge paid">{item.badge}</span>
                    <span className="lw-tier-label">{item.scope}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="safeguards" className="lw-section-block">
          <div className="lw-section-header">
            <h2>Homeowner and tradesperson safeguards</h2>
            <p>Clear written records and payment protections keep both parties covered.</p>
          </div>
          <div className="lw-safeguards-split">
            <div className="lw-safeguard-col">
              <h3>For UK homeowners</h3>
              <ul className="lw-check-list" style={{ borderTop: 0, paddingTop: 0, marginBottom: 0 }}>
                <li>
                  <CheckBadge />
                  <span>Written labour and materials breakdown agreed in GBP before work begins</span>
                </li>
                <li>
                  <CheckBadge />
                  <span>Klarna Pay in 30 Days lets you inspect completed work before funds leave</span>
                </li>
                <li>
                  <CheckBadge />
                  <span>Off-platform cash solicitation is screened out before a booking is locked</span>
                </li>
                <li>
                  <CheckBadge />
                  <span>Complete quote history preserved for clear dispute resolution</span>
                </li>
              </ul>
            </div>

            <div className="lw-safeguard-col">
              <h3>For accredited trades</h3>
              <ul className="lw-check-list" style={{ borderTop: 0, paddingTop: 0, marginBottom: 0 }}>
                <li>
                  <CheckBadge blurple />
                  <span>Only confirmed, settled jobs can publish a profile rating</span>
                </li>
                <li>
                  <CheckBadge blurple />
                  <span>Written job scope and arrival windows reduce on-site disagreements</span>
                </li>
                <li>
                  <CheckBadge blurple />
                  <span>Upfront GBP payout when customers select Klarna instalments</span>
                </li>
                <li>
                  <CheckBadge blurple />
                  <span>Dedicated UK support team to review rating appeals and compliance queries</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section id="compliance" className="lw-section-block">
          <div className="lw-section-header">
            <h2>Dispute resolution and UK regulation</h2>
            <p>Escalation steps if completed work differs from your written quote.</p>
          </div>
          <div className="lw-ledger-grid">
            <div className="lw-dispute-card">
              <ShieldIcon size={20} />
              <h3 style={{ margin: 0, fontSize: 'var(--text-title)', color: 'var(--color-ink)' }}>
                Written quote audit
              </h3>
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                Accepted quotes, job photos, and messages remain timestamped for straightforward verification.
              </p>
            </div>
            <div className="lw-dispute-card">
              <ShieldIcon size={20} />
              <h3 style={{ margin: 0, fontSize: 'var(--text-title)', color: 'var(--color-ink)' }}>
                UK mediation within 24 hours
              </h3>
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                Our UK team reviews disputed invoices alongside accreditation records before final settlement.
              </p>
            </div>
            <div className="lw-dispute-card">
              <ShieldIcon size={20} />
              <h3 style={{ margin: 0, fontSize: 'var(--text-title)', color: 'var(--color-ink)' }}>
                UK GDPR and FCA alignment
              </h3>
              <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                Personal records follow the UK Data Protection Act 2018; Klarna financing is regulated by the FCA.
              </p>
            </div>
          </div>

          <div className="lw-cta-band">
            <div className="lw-join-grid">
              <div>
                <h2 className="lw-join-title" style={{ margin: '0 0 var(--space-2xs)' }}>
                  Find a vetted UK specialist near your postcode
                </h2>
                <span className="lw-join-sub">
                  Compare verified Gas Safe, NICEIC, and FMB tradespeople free of charge.
                </span>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
                <Link to={ROUTES.SEARCH} className="lw-btn lw-btn-primary">
                  Browse Vetted Trades
                </Link>
                <Link to={ROUTES.PRICING} className="lw-btn lw-btn-outline">
                  View Pricing
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicInnerLayout>
  );
}
