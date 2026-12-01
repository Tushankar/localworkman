import { useState } from 'react';
import bannerCctv from '../../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../../assets/uk_banner_interiors.jpg';
import tileRepairs from '../../assets/uk_tile_repairs.jpg';
import CheckBadge from '../CheckBadge';
import { BriefcaseIcon, ClockIcon, ShieldIcon, StarFilledIcon, ThumbsUpIcon } from '../Icons';

const SAMPLE_REVIEWS = [
  {
    id: 'r1',
    initials: 'OB',
    author: 'Oliver Bennett, Camden NW1',
    badge: 'Verified Klarna Booking',
    text: 'Fixed-price proposal agreed upfront before work started. Settled via Klarna Pay in 3 Instalments with compliance paperwork provided.',
    baseCount: 14,
  },
  {
    id: 'r2',
    initials: 'CE',
    author: 'Charlotte Evans, Islington N1',
    badge: 'Verified Klarna Booking',
    text: 'Replied promptly and arrived within the scheduled morning window. Clear itemised GBP invoice with no surprises.',
    baseCount: 9,
  },
];

function getCategoryServices(category = '') {
  const c = category.toLowerCase();
  if (c.includes('electr')) {
    return [
      'EICR Landlord Safety Certificates',
      '18th Edition Consumer Unit Upgrades',
      'OZEV Home EV Charger Installations',
      'Full and Partial Domestic Rewiring',
    ];
  }
  if (c.includes('gas') || c.includes('plumb') || c.includes('boiler')) {
    return [
      'Combi Boiler Servicing and Installations',
      'CP12 Landlord Gas Safety Records',
      'Emergency Leak Detection and Pipe Repairs',
      'Unvented Cylinder and Radiator Upgrades',
    ];
  }
  if (c.includes('lock')) {
    return [
      'Non-Destructive 24/7 Emergency Entry',
      'BS3621 British Standard Lock Fitting',
      'uPVC Multi-Point Door Mechanisms',
      'Smart Lock and Security Upgrades',
    ];
  }
  return [
    'Fixed-Price Written UK Proposals',
    'Residential Diagnostics and Repairs',
    'Part-Certified Installations',
    'Insurance-Backed Workmanship Warranty',
  ];
}

export default function TraderDetailsSections({ trader }) {
  const [helpfulIds, setHelpfulIds] = useState({});
  const services = getCategoryServices(trader.category);

  const toggleHelpful = (revId) => {
    setHelpfulIds((prev) => ({ ...prev, [revId]: !prev[revId] }));
  };

  return (
    <>
      <nav className="jd-tabs-bar" aria-label="Profile sections">
        <a href="#overview" className="jd-tab-link is-active">Overview and services</a>
        <a href="#photos" className="jd-tab-link">Credentials and photos</a>
        <a href="#reviews" className="jd-tab-link">Reviews ({trader.reviews})</a>
      </nav>

      <section id="overview" className="lw-card">
        <div className="lw-card-head">
          <h2>About and services offered</h2>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)' }}>
            Mon to Sat, 08:00 to 19:00
          </span>
        </div>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.6, margin: 0 }}>
          {trader.bio}
        </p>
        <ul className="jd-services-list">
          {services.map((srv) => (
            <li key={srv} className="jd-service-item">
              <CheckBadge />
              <span>{srv}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="photos" className="lw-card">
        <div className="lw-card-head">
          <h2>Accreditations, insurance and photos</h2>
        </div>
        <dl className="jd-cred-dl">
          <div>
            <dt>
              <ShieldIcon size={16} />
              <span>Trade register</span>
            </dt>
            <dd>{trader.cert}</dd>
          </div>
          <div>
            <dt>
              <BriefcaseIcon size={16} />
              <span>Public liability</span>
            </dt>
            <dd>{trader.insurance || '£5M Public Liability UK'}</dd>
          </div>
          <div>
            <dt>
              <ClockIcon size={16} />
              <span>Attendance record</span>
            </dt>
            <dd>{trader.reliability}% completion rate</dd>
          </div>
        </dl>
        <div className="portfolio-grid">
          <img src={tileRepairs} width={400} height={280} loading="lazy" decoding="async" alt="Completed UK repair job" />
          <img src={bannerInteriors} width={400} height={280} loading="lazy" decoding="async" alt="Interior installation work" />
          <img src={bannerCctv} width={400} height={280} loading="lazy" decoding="async" alt="Electrical and security installation" />
        </div>
      </section>

      <section id="reviews" className="lw-card">
        <div className="lw-card-head">
          <h2>Verified customer reviews</h2>
          <span className="lw-badge paid">Verified paid jobs</span>
        </div>

        <div className="jd-review-summary">
          <div style={{ textAlign: 'center', minWidth: '110px' }}>
            <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--color-verified)', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
              {trader.rating.toFixed(2)}
            </div>
            <div style={{ display: 'inline-flex', gap: 'var(--space-3xs)', color: 'var(--color-verified)', margin: 'var(--space-2xs) 0' }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <StarFilledIcon key={n} size={14} />
              ))}
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
              {trader.reviews} ratings
            </div>
          </div>
          <div className="jd-review-bars">
            {[
              { label: '5 star', pct: '92%' },
              { label: '4 star', pct: '6%' },
              { label: '3 star', pct: '2%' },
            ].map((row) => (
              <div key={row.label} className="jd-review-bar-row">
                <span>{row.label}</span>
                <div className="jd-review-track">
                  <div className="jd-review-fill" style={{ width: row.pct }} />
                </div>
                <span>{row.pct}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          {SAMPLE_REVIEWS.map((rev) => {
            const isHelpful = Boolean(helpfulIds[rev.id]);
            return (
              <article key={rev.id} className="jd-review-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-xs)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                    <span className="jd-avatar">{rev.initials}</span>
                    <div>
                      <strong style={{ display: 'block', fontSize: 'var(--text-sm)', color: 'var(--color-ink)' }}>
                        {rev.author}
                      </strong>
                      <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                        {rev.badge}
                      </span>
                    </div>
                  </div>
                  <span className="jd-rating-pill" style={{ fontSize: 'var(--text-xs)' }}>
                    <span>5.0</span>
                    <StarFilledIcon size={12} />
                  </span>
                </div>
                <p style={{ margin: 'var(--space-xs) 0 0', fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                  {rev.text}
                </p>
                <button
                  type="button"
                  className={`lw-pill-ctrl ${isHelpful ? 'is-active' : ''}`}
                  style={{ marginTop: 'var(--space-xs)' }}
                  onClick={() => toggleHelpful(rev.id)}
                >
                  <ThumbsUpIcon size={14} />
                  <span>Helpful ({rev.baseCount + (isHelpful ? 1 : 0)})</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
