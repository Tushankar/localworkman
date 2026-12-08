import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import CheckBadge from '../components/CheckBadge';
import { CheckIcon } from '../components/Icons';
import { ROUTES } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import { Field, useUrlState } from '../portal/ui';
import { EMAIL_RE } from '../utils/validators';
import { COMPANY_LINKS, usePageTitle } from './content/ContentShell';


const AD_OPTIONS = [
  {
    id: 'membership',
    title: 'Trader membership',
    price: '£50 a month',
    text: 'A full profile, unlimited enquiries, a job pipeline and invoicing. No lead fees or commission.',
    points: ['Listed in search for your trade and postcodes', 'Verified badge once checks pass', 'Cancel any time'],
  },
  {
    id: 'featured',
    title: 'Featured placement',
    price: 'Priced by area',
    text: 'Appear at the top of results for your trade in the towns and postcodes you choose.',
    points: ['Marked as Featured in results', 'Choose towns, postcodes and trades', 'Monthly performance report'],
  },
  {
    id: 'suppliers',
    title: 'Suppliers and brands',
    price: 'Tailored campaigns',
    text: 'For merchants, tool hire, insurers and other businesses that serve trades and homeowners.',
    points: ['Homepage and category placements', 'Guides and seasonal campaigns', 'Dedicated account manager'],
  },
];

const AD_CALLBACK_OPTIONS = AD_OPTIONS.filter((o) => o.id !== 'membership');
const AD_BUDGETS = ['Not sure yet', 'Under £100 a month', '£100 to £500 a month', '£500 to £2,000 a month', 'Over £2,000 a month'];

const NEXT_STEPS = [
  ['We call you back', 'Within one working day of your request.'],
  ['We plan it together', 'Areas, trades and budget that suit your business.'],
  ['You approve before it starts', 'We confirm price and dates in writing. Nothing goes live until you agree.'],
];

export default function AdvertisePage() {
  usePageTitle('Advertise with Local Workman');

  const { rawState, currentUser, myTrader } = useMarketplace();
  const email = rawState.settings.supportEmail;
  const isTrader = currentUser?.role === 'trader';
  const [interest, setInterest] = useUrlState('interest', 'featured');
  const chosen = AD_CALLBACK_OPTIONS.some((o) => o.id === interest) ? interest : 'featured';

  // Signed-in traders: pre-fill from their business so the form takes seconds
  const [f, setF] = useState(() => ({
    business: (isTrader && myTrader?.name) || '',
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    trade: (isTrader && myTrader?.category) || '',
    area: (isTrader && myTrader?.postcodes?.join(', ')) || '',
    budget: AD_BUDGETS[0],
    message: '',
  }));
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.business.trim()) errs.business = 'Enter your business name.';
    if (!f.trade.trim()) errs.trade = 'Tell us what your business does.';
    if (!f.name.trim()) errs.name = 'Enter a contact name.';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email.';
    if (f.phone.replace(/\D/g, '').length < 10) errs.phone = 'Enter a UK phone number for the callback.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`adv-${first}`)?.focus();
      return;
    }
    // API handoff: POST /leads/advertising { interest, ...f, userId } -> { reference }
    const reference = `ADV-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    setSent({ reference, option: AD_OPTIONS.find((o) => o.id === chosen).title });
    document.getElementById('callback')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chooseOption = (id) => {
    setInterest(id);
    document.getElementById('callback')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('adv-business')?.focus({ preventScroll: true }), 350);
  };

  return (
    <PublicInnerLayout
      showStrip
      stripText="Trader membership is £50 a month with unlimited enquiries and no lead fees or commission."
      stripLinkText="See pricing"
      stripLinkTo={ROUTES.PRICING}
    >
      <section className="lw-page-hero lw-adv-hero">
        <div className="lw-hero-grid-lines" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="lw-container">
          <div className="lw-page-hero-inner">
            <h1 className="lw-hero-h1">Advertise with Local Workman</h1>
            <p className="lw-hero-lead">
              Put your business in front of people searching for local services in your area.
            </p>
            <nav className="lw-anchor-nav" aria-label="Advertise sections">
              <a href="#options">Ways to grow</a>
              <a href="#callback">Request a callback</a>
              <a href="#next">What happens next</a>
              <a href="#company">More pages</a>
            </nav>
          </div>
        </div>
      </section>

      <main className="lw-container lw-adv-main">
        <section id="options" aria-labelledby="options-h">
          <div className="lw-adv-section-head">
            <h2 id="options-h">Ways to grow with Local Workman</h2>
            <p>Directory profiles, area-based Featured results, and supplier placements across the UK.</p>
          </div>
          <div className="lw-adv-options">
            {AD_OPTIONS.map((o) => {
              const selected = o.id === chosen && !sent;
              return (
                <article
                  key={o.id}
                  className={`lw-adv-option ${selected ? 'is-selected' : ''} ${o.id === 'membership' ? 'is-primary' : ''}`}
                >
                  <div className="lw-adv-option-top">
                    <h3>{o.title}</h3>
                    <span className="lw-adv-price">{o.price}</span>
                  </div>
                  <p className="lw-adv-option-desc">{o.text}</p>
                  <ul className="lw-check-list">
                    {o.points.map((pt) => (
                      <li key={pt}>
                        <CheckBadge blurple={selected} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="lw-adv-option-actions">
                    {o.id === 'membership' ? (
                      isTrader ? (
                        <>
                          <span className="lw-badge paid">You are a member</span>
                          <Link to="/trader/billing" className="lw-adv-inline-link">
                            Manage billing
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link to={ROUTES.SIGNUP_TRADER} className="lw-btn lw-btn-outline">
                            Join as a trader
                          </Link>
                          <Link to={ROUTES.PRICING} className="lw-adv-inline-link">
                            See pricing
                          </Link>
                        </>
                      )
                    ) : (
                      <button
                        type="button"
                        className={`lw-btn ${selected ? 'lw-btn-selected' : 'lw-btn-outline'}`}
                        aria-pressed={selected}
                        onClick={() => chooseOption(o.id)}
                      >
                        {selected ? 'Selected' : 'Request a callback'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="lw-adv-workspace" id="callback" aria-labelledby="callback-h">
          <div className="lw-adv-form-pane">
            {sent ? (
              <div className="lw-adv-confirm" role="status">
                <div className="lw-adv-confirm-head">
                  <span className="lw-adv-confirm-icon" aria-hidden="true">
                    <CheckIcon size={24} />
                  </span>
                  <div>
                    <h2 id="callback-h">Request summary ready</h2>
                    <p>
                      Reference <strong>{sent.reference}</strong> prepared for {f.email}. Nothing was sent yet because this form is not connected to a live endpoint.
                    </p>
                  </div>
                </div>
                <dl className="lw-adv-summary">
                  <div><dt>Interested in</dt><dd>{sent.option}</dd></div>
                  <div><dt>Business</dt><dd>{f.business}</dd></div>
                  <div><dt>Trade or business type</dt><dd>{f.trade}</dd></div>
                  <div><dt>Area</dt><dd>{f.area || 'Not specified'}</dd></div>
                  <div><dt>Budget</dt><dd>{f.budget}</dd></div>
                  <div><dt>We will call</dt><dd>{f.phone}, within one working day</dd></div>
                </dl>
                <div className="lw-adv-option-actions">
                  <Link to={ROUTES.HOME} className="lw-btn lw-btn-outline">
                    Back to homepage
                  </Link>
                  {!isTrader && (
                    <Link to={ROUTES.SIGNUP_TRADER} className="lw-adv-inline-link">
                      Not listed yet? Join as a trader
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="lw-adv-section-head">
                  <h2 id="callback-h">Request a callback</h2>
                  <p>Tell us about your business and our partnerships team will call you. No obligation.</p>
                </div>
                <form className="pt-form" data-endpoint="" onSubmit={submit} noValidate>
                  <div className="pt-form-row">
                    <Field label="Interested in" htmlFor="adv-interest">
                      {(a) => (
                        <select {...a} name="interest" className="lw-select" value={chosen} onChange={(e) => setInterest(e.target.value)}>
                          {AD_CALLBACK_OPTIONS.map((o) => (
                            <option key={o.id} value={o.id}>{o.title}</option>
                          ))}
                        </select>
                      )}
                    </Field>
                    <Field label="Monthly budget" htmlFor="adv-budget">
                      {(a) => (
                        <select {...a} name="budget" className="lw-select" value={f.budget} onChange={set('budget')}>
                          {AD_BUDGETS.map((b) => (
                            <option key={b}>{b}</option>
                          ))}
                        </select>
                      )}
                    </Field>
                  </div>
                  <div className="pt-form-row">
                    <Field label="Business name" error={errors.business} htmlFor="adv-business">
                      {(a) => <input {...a} name="business" className="lw-input" autoComplete="organization" value={f.business} onChange={set('business')} />}
                    </Field>
                    <Field label="Trade or business type" error={errors.trade} htmlFor="adv-trade">
                      {(a) => <input {...a} name="trade" className="lw-input" placeholder="Plumbing, builders’ merchant, insurer" value={f.trade} onChange={set('trade')} />}
                    </Field>
                  </div>
                  <div className="pt-form-row pt-form-row--3">
                    <Field label="Contact name" error={errors.name} htmlFor="adv-name">
                      {(a) => <input {...a} name="name" className="lw-input" autoComplete="name" value={f.name} onChange={set('name')} />}
                    </Field>
                    <Field label="Email" error={errors.email} htmlFor="adv-email">
                      {(a) => <input {...a} name="email" className="lw-input" type="email" autoComplete="email" value={f.email} onChange={set('email')} />}
                    </Field>
                    <Field label="Phone" error={errors.phone} htmlFor="adv-phone">
                      {(a) => <input {...a} name="phone" className="lw-input" type="tel" autoComplete="tel" inputMode="tel" placeholder="07700 900123" value={f.phone} onChange={set('phone')} />}
                    </Field>
                  </div>
                  <Field label="Towns or postcodes you want to reach" optional htmlFor="adv-area">
                    {(a) => <input {...a} name="area" className="lw-input" placeholder="Leeds, LS6, Harrogate" value={f.area} onChange={set('area')} />}
                  </Field>
                  <Field label="Anything else we should know?" optional htmlFor="adv-message">
                    {(a) => <textarea {...a} name="message" className="lw-textarea" rows={3} value={f.message} onChange={set('message')} />}
                  </Field>
                  <div className="lw-adv-form-foot">
                    <button type="submit" className="lw-btn lw-btn-primary">
                      Request a callback
                    </button>
                    <span>
                      By sending this you agree to our{' '}
                      <Link to={ROUTES.PRIVACY} className="lw-adv-inline-link">privacy policy</Link>.
                    </span>
                  </div>
                </form>
              </>
            )}
          </div>

          <aside className="lw-adv-dossier" id="next" aria-labelledby="next-h">
            <h3 id="next-h">What happens next</h3>
            <ol className="lw-adv-steps">
              {NEXT_STEPS.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
            <div className="lw-adv-email-block">
              <h4>Prefer email?</h4>
              <p>Send us your business name and the areas you want to reach.</p>
              <a className="lw-adv-inline-link" href={`mailto:${email}?subject=${encodeURIComponent('Advertising enquiry')}`}>
                {email}
              </a>
            </div>
          </aside>
        </section>

        <section id="company" className="lw-adv-company" aria-labelledby="company-h">
          <div className="lw-adv-section-head">
            <h2 id="company-h">More from Local Workman</h2>
            <p>Vetting standards, trader pricing, homeowner guides, and direct support.</p>
          </div>
          <nav className="lw-adv-company-nav" aria-label="Company">
            {COMPANY_LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
                {l.label}
              </NavLink>
            ))}
          </nav>
        </section>
      </main>
    </PublicInnerLayout>
  );
}
