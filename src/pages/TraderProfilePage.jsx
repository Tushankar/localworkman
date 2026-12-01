import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import bannerCctv from '../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../assets/uk_banner_interiors.jpg';
import tileRepairs from '../assets/uk_tile_repairs.jpg';
import CheckBadge from '../components/CheckBadge';
import {
  BookmarkIcon,
  BriefcaseIcon,
  CameraIcon,
  ChatIcon,
  ClockIcon,
  PhoneIcon,
  PinIcon,
  SendIcon,
  ShareIcon,
  ShieldIcon,
  StarFilledIcon,
  ThumbsUpIcon,
  VerifiedSealIcon,
} from '../components/Icons';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import CustomSelect from '../components/CustomSelect';
import AccountTypeBadge, { isCompany, teamSize } from '../portals/customer/AccountTypeBadge';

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

export default function TraderProfilePage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const { state, rawState, showToast, currentUser, createJobRequest } = useMarketplace();
  const navigate = useNavigate();

  const tid = paramId || searchParams.get('id') || 't1';
  const trader =
    state.allTraders?.find((t) => t.id === tid) ||
    state.traders.find((t) => t.id === tid) ||
    state.traders[0];

  const [urgency, setUrgency] = useState('Standard (2 to 3 days)');
  const [postcode, setPostcode] = useState(state.city || 'London, NW1');
  const [arrivalWindow, setArrivalWindow] = useState('Tomorrow, 09:00 to 11:00');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [showPhone, setShowPhone] = useState(false);
  const [saved, setSaved] = useState(false);
  const [helpfulIds, setHelpfulIds] = useState({});
  const [quoteHelp, setQuoteHelp] = useState('');
  const [quoteInvalid, setQuoteInvalid] = useState(false);

  const services = getCategoryServices(trader.category);
  const displayPhone = '020 7946 0821';

  const handlePhotoChange = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!postcode.trim()) {
      setQuoteInvalid(true);
      setQuoteHelp('Enter your UK postcode before submitting.');
      document.getElementById('pqPostcode')?.focus();
      return;
    }
    if (!description.trim()) {
      setQuoteInvalid(true);
      setQuoteHelp('Describe the work needed before requesting a quote.');
      document.getElementById('pqDesc')?.focus();
      return;
    }
    setQuoteInvalid(false);
    const draft = {
      traderId: trader.id,
      category: trader.category,
      description: description.trim(),
      urgency,
      preferredWindow: arrivalWindow,
      postcode: postcode.trim(),
      photos: photoPreview ? [photoPreview] : [],
    };
    if (!currentUser) {
      try {
        sessionStorage.setItem('lw_quote_draft', JSON.stringify({ ...draft, step: 1 }));
      } catch {
        // Draft is a convenience; the wizard still opens without it
      }
      navigate(`/login?next=${encodeURIComponent(`/request-quote?trader=${trader.id}`)}`);
      return;
    }
    if (currentUser.role !== 'customer') {
      setQuoteInvalid(true);
      setQuoteHelp('Quote requests need a customer account. Sign out and sign in as a customer to send one.');
      return;
    }
    const res = createJobRequest.silent(draft);
    if (!res.ok) {
      setQuoteInvalid(true);
      setQuoteHelp(res.error);
      return;
    }
    navigate(`/customer/jobs/${res.result.id}`);
  };

  const handleTogglePhone = () => {
    setShowPhone((prev) => !prev);
  };

  const handleShare = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast(`Profile link copied for ${trader.name}`);
  };

  const toggleHelpful = (revId) => {
    setHelpfulIds((prev) => ({ ...prev, [revId]: !prev[revId] }));
  };

  return (
    <PublicInnerLayout
      backToSearch
      footerLinks={[
        { to: ROUTES.HOME, label: 'Home' },
        { to: ROUTES.SEARCH, label: 'Browse Trades' },
        { to: ROUTES.PRICING, label: 'Pricing' },
        { to: ROUTES.TRUST_SAFETY, label: 'Trust and Safety' },
      ]}
    >
      <main className="lw-container profile-page-wrap">
        <nav className="profile-breadcrumb" aria-label="Breadcrumb">
          <Link to={ROUTES.HOME}>Home</Link>
          <span aria-hidden="true">/</span>
          <Link to={ROUTES.SEARCH}>{trader.category}</Link>
          <span aria-hidden="true">/</span>
          <span style={{ color: 'var(--color-ink)', fontWeight: 600 }}>{trader.name}</span>
        </nav>

        <div className="profile-grid">
          <div>
            <section className="lw-card" aria-label="Business overview">
              <div className="jd-biz-title-row">
                <h1>{trader.name}</h1>
                {trader.verified && (
                  <span title="Verified UK Business" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <VerifiedSealIcon size={20} />
                  </span>
                )}
                <span className="lw-badge paid">{trader.cert}</span>
                <AccountTypeBadge trader={trader} />
              </div>

              <div className="jd-rating-row">
                <span className="jd-rating-pill">
                  <span>{trader.rating.toFixed(2)}</span>
                  <StarFilledIcon size={12} />
                </span>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
                  {trader.reviews} Verified Customer Reviews
                </span>
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)' }}>
                  {trader.category}
                </span>
              </div>

              <div className="jd-meta-row">
                <span className="jd-meta-item">
                  <PinIcon size={16} />
                  <span>{trader.area} ({trader.distance} miles away)</span>
                </span>
                <span className="jd-meta-item">
                  <ClockIcon size={16} />
                  <span>
                    <strong style={{ color: 'var(--color-verified)' }}>Available Today</strong>
                  </span>
                  <span>Replies in {trader.avgReplyMins} mins</span>
                </span>
              </div>

              {isCompany(trader) && trader.company && (
                <div className="jd-meta-row" aria-label="Business details">
                  <span className="jd-meta-item">
                    <BriefcaseIcon size={16} />
                    <span>{trader.company.legalName}</span>
                  </span>
                  <span className="jd-meta-item">
                    <span>Companies House no. {trader.company.companyNumber}</span>
                  </span>
                  <span className="jd-meta-item">
                    <span>VAT registered: {trader.company.vatNumber ? 'Yes' : 'No'}</span>
                  </span>
                  <span className="jd-meta-item">
                    <span>Team of {Math.max(1, teamSize(rawState, trader.id))}</span>
                  </span>
                </div>
              )}

              <div className="jd-actions-bar">
                <button type="button" className="lw-btn lw-btn-outline" onClick={handleTogglePhone}>
                  <PhoneIcon size={16} />
                  <span>{showPhone ? displayPhone : 'Show Phone Number'}</span>
                </button>
                <Link to={`/request-quote?trader=${trader.id}`} className="lw-btn lw-btn-outline">
                  <ChatIcon size={16} />
                  <span>Request Quote</span>
                </Link>
                <button
                  type="button"
                  className={`lw-pill-ctrl ${saved ? 'is-active' : ''}`}
                  style={{ minHeight: '44px', paddingInline: 'var(--space-md)' }}
                  onClick={() => {
                    setSaved((s) => !s);
                    showToast(saved ? 'Removed from saved listings' : `Saved ${trader.name}`);
                  }}
                >
                  <BookmarkIcon size={16} />
                  <span>{saved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  className="lw-btn lw-btn-outline"
                  onClick={handleShare}
                >
                  <ShareIcon size={16} />
                  <span>Share</span>
                </button>
              </div>

              <dl className="jd-facts-dl">
                <div className="jd-fact-item">
                  <dt>
                    <BriefcaseIcon size={16} />
                    <span>Standard call-out</span>
                  </dt>
                  <dd>{trader.callout} GBP</dd>
                </div>
                <div className="jd-fact-item">
                  <dt>
                    <ClockIcon size={16} />
                    <span>Avg reply time</span>
                  </dt>
                  <dd>{trader.avgReplyMins} mins</dd>
                </div>
                <div className="jd-fact-item">
                  <dt>
                    <PinIcon size={16} />
                    <span>Service radius</span>
                  </dt>
                  <dd>{trader.radius} miles</dd>
                </div>
                <div className="jd-fact-item">
                  <dt>
                    <ShieldIcon size={16} />
                    <span>On-time rate</span>
                  </dt>
                  <dd>{trader.reliability}%</dd>
                </div>
              </dl>
            </section>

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
                <img src={tileRepairs} width={400} height={280} alt="Completed UK repair job" />
                <img src={bannerInteriors} width={400} height={280} alt="Interior installation work" />
                <img src={bannerCctv} width={400} height={280} alt="Electrical and security installation" />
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
                  <div className="jd-review-bar-row">
                    <span>5 star</span>
                    <div className="jd-review-track">
                      <div className="jd-review-fill" style={{ width: '92%' }} />
                    </div>
                    <span>92%</span>
                  </div>
                  <div className="jd-review-bar-row">
                    <span>4 star</span>
                    <div className="jd-review-track">
                      <div className="jd-review-fill" style={{ width: '6%' }} />
                    </div>
                    <span>6%</span>
                  </div>
                  <div className="jd-review-bar-row">
                    <span>3 star</span>
                    <div className="jd-review-track">
                      <div className="jd-review-fill" style={{ width: '2%' }} />
                    </div>
                    <span>2%</span>
                  </div>
                </div>
              </div>

              <div>
                <article className="jd-review-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-xs)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                      <span className="jd-avatar">OB</span>
                      <div>
                        <strong style={{ display: 'block', fontSize: 'var(--text-sm)', color: 'var(--color-ink)' }}>
                          Oliver Bennett, Camden NW1
                        </strong>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                          Verified Klarna Booking
                        </span>
                      </div>
                    </div>
                    <span className="jd-rating-pill" style={{ fontSize: 'var(--text-xs)' }}>
                      <span>5.0</span>
                      <StarFilledIcon size={12} />
                    </span>
                  </div>
                  <p style={{ margin: 'var(--space-xs) 0 0', fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                    Fixed-price proposal agreed upfront before work started. Settled via Klarna Pay in 3 Instalments with compliance paperwork provided.
                  </p>
                  <button
                    type="button"
                    className={`lw-pill-ctrl ${helpfulIds.r1 ? 'is-active' : ''}`}
                    style={{ marginTop: 'var(--space-xs)' }}
                    onClick={() => toggleHelpful('r1')}
                  >
                    <ThumbsUpIcon size={14} />
                    <span>Helpful ({helpfulIds.r1 ? 15 : 14})</span>
                  </button>
                </article>

                <article className="jd-review-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-xs)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                      <span className="jd-avatar">CE</span>
                      <div>
                        <strong style={{ display: 'block', fontSize: 'var(--text-sm)', color: 'var(--color-ink)' }}>
                          Charlotte Evans, Islington N1
                        </strong>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                          Verified Klarna Booking
                        </span>
                      </div>
                    </div>
                    <span className="jd-rating-pill" style={{ fontSize: 'var(--text-xs)' }}>
                      <span>5.0</span>
                      <StarFilledIcon size={12} />
                    </span>
                  </div>
                  <p style={{ margin: 'var(--space-xs) 0 0', fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55 }}>
                    Replied promptly and arrived within the scheduled morning window. Clear itemised GBP invoice with no surprises.
                  </p>
                  <button
                    type="button"
                    className={`lw-pill-ctrl ${helpfulIds.r2 ? 'is-active' : ''}`}
                    style={{ marginTop: 'var(--space-xs)' }}
                    onClick={() => toggleHelpful('r2')}
                  >
                    <ThumbsUpIcon size={14} />
                    <span>Helpful ({helpfulIds.r2 ? 10 : 9})</span>
                  </button>
                </article>
              </div>
            </section>
          </div>

          <aside className="lw-card jd-quote-aside">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', marginBottom: 'var(--space-xs)' }}>
              <ShieldIcon size={20} />
              <h2 style={{ fontSize: 'var(--text-title)', margin: 0 }}>
                Request quote from {trader.name}
              </h2>
            </div>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', marginTop: 0, marginBottom: 'var(--space-md)' }}>
              Written fixed-price GBP quote with Klarna 0% APR checkout options.
            </p>
            <form
              data-endpoint=""
              onSubmit={handleSubmit}
              noValidate
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}
            >
              <div>
                <label htmlFor="pqUrgency" className="jd-field-label">
                  Urgency level
                </label>
                <CustomSelect
                  id="pqUrgency"
                  name="pqUrgency"
                  ariaLabel="Urgency level"
                  value={urgency}
                  onChange={setUrgency}
                  options={[
                    { value: 'Emergency (< 2 hrs)', label: 'Emergency (< 2 hrs)' },
                    { value: 'Standard (2 to 3 days)', label: 'Standard (2 to 3 days)' },
                    { value: 'Planned Project', label: 'Planned Project' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="pqPostcode" className="jd-field-label">
                  Your UK postcode (required)
                </label>
                <input
                  id="pqPostcode"
                  name="pqPostcode"
                  type="text"
                  autoComplete="postal-code"
                  aria-required="true"
                  aria-invalid={quoteInvalid && !postcode.trim()}
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  className="lw-input"
                />
              </div>
              <div>
                <label htmlFor="pqWindow" className="jd-field-label">
                  Preferred arrival window
                </label>
                <CustomSelect
                  id="pqWindow"
                  name="pqWindow"
                  ariaLabel="Preferred arrival window"
                  value={arrivalWindow}
                  onChange={setArrivalWindow}
                  options={[
                    { value: 'Tomorrow, 09:00 to 11:00', label: 'Tomorrow, 09:00 to 11:00' },
                    { value: 'Tomorrow, 13:00 to 16:00', label: 'Tomorrow, 13:00 to 16:00' },
                    { value: 'Weekend Flexible', label: 'Weekend Flexible' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="pqDesc" className="jd-field-label">
                  Job details (required)
                </label>
                <textarea
                  id="pqDesc"
                  name="pqDesc"
                  rows={3}
                  aria-required="true"
                  aria-invalid={quoteInvalid && !description.trim()}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="lw-textarea"
                  placeholder="Describe the scope of work needed"
                />
              </div>
              <div>
                <label htmlFor="pqPhoto" className="jd-upload-label">
                  <CameraIcon size={16} />
                  <span>{photoName ? `Attached: ${photoName}` : 'Attach a job photo (optional)'}</span>
                </label>
                <input
                  id="pqPhoto"
                  name="pqPhoto"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                {photoPreview && (
                  <div style={{ marginTop: 'var(--space-xs)' }}>
                    <img
                      src={photoPreview}
                      alt="Uploaded job preview"
                      width={120}
                      height={80}
                      style={{ maxHeight: '80px', borderRadius: 'var(--radius-sm)', border: 'var(--rule-hair) solid var(--color-rule)' }}
                    />
                  </div>
                )}
              </div>
              <button
                type="submit"
                className="lw-btn lw-btn-primary"
                style={{ width: '100%' }}
              >
                <SendIcon size={16} />
                <span>Send Quote Request</span>
              </button>
              <p
                className={`lw-form-help ${quoteInvalid ? 'is-error' : ''}`}
                aria-live="polite"
                style={{ margin: 0 }}
              >
                {quoteHelp}
              </p>
            </form>
          </aside>
        </div>
      </main>
    </PublicInnerLayout>
  );
}
