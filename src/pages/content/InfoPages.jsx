// Public information pages linked from the homepage and footer.
// Forms here have no backend yet: each submit is validated, then handed off
// (see the API handoff comments) and confirmed in place.

import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { CheckIcon, SearchIcon } from '../../components/Icons';
import { ROUTES } from '../../constants/routes';
import { useMarketplace } from '../../hooks/useMarketplace';
import { Field } from '../../portal/ui';
import { EMAIL_RE } from '../../utils/validators';
import ContentShell, { COMPANY_LINKS, SideCard, SideNav } from './ContentShell';

export { default as AdvertisePage } from '../AdvertisePage';


function Sent({ title, children }) {
  return (
    <div className="pt-banner pt-banner--ok" role="status">
      <CheckIcon size={18} />
      <div className="pt-banner-body">
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </div>
  );
}

function Steps({ items }) {
  return (
    <ol className="ct-steps">
      {items.map(([title, text]) => (
        <li key={title}>
          <strong>{title}</strong>
          <span>{text}</span>
        </li>
      ))}
    </ol>
  );
}

/** Sidebar block shown on most company pages: next actions for both audiences. */
function GetStartedCards() {
  const { currentUser } = useMarketplace();
  const isTrader = currentUser?.role === 'trader';
  return (
    <>
      <SideCard title="Need a tradesperson?">
        <p>Search verified local trades, agree a fixed price and pay when the work is done.</p>
        <Link to={ROUTES.SEARCH} className="lw-btn lw-btn-primary lw-btn-sm">
          Find a tradesperson
        </Link>
        <Link to={ROUTES.REQUEST_QUOTE} className="lw-btn lw-btn-outline lw-btn-sm">
          Request a quote
        </Link>
      </SideCard>
      <SideCard title="Run a trade business?">
        <p>Unlimited enquiries for a flat £50 a month. No lead fees or commission.</p>
        <Link to={isTrader ? '/trader' : ROUTES.SIGNUP_TRADER} className="lw-btn lw-btn-outline lw-btn-sm">
          {isTrader ? 'Open my dashboard' : 'Join as a trader'}
        </Link>
      </SideCard>
    </>
  );
}

// ---------------- About ----------------

const SAFETY_POINTS = [
  ['Checked credentials', 'Trade registrations and insurance are checked before a trader shows the Verified badge.'],
  ['Moderated chat', 'Contact details and payment stay on the platform until a booking is locked.'],
  ['Reviews from real jobs', 'Only customers who booked and paid through Local Workman can leave a review.'],
  ['Disputes handled in 48 hours', 'Either side can raise a dispute on a booked job and our team steps in.'],
];

export function AboutPage() {
  const { rawState } = useMarketplace();
  const email = rawState.settings.supportEmail;
  return (
    <ContentShell
      title="About Local Workman"
      lede="A UK marketplace where customers hire verified local trades, agree a fixed price in writing and pay when the work is done."
      aside={
        <>
          <GetStartedCards />
          <SideNav title="Company" links={COMPANY_LINKS} />
        </>
      }
    >
      <section className="ct-section">
        <h2 className="ct-h2">How Local Workman works</h2>
        <div className="ct-split">
          <div className="ct-panel">
            <h3>For customers <span className="ct-tag">Free</span></h3>
            <Steps
              items={[
                ['Search near you', 'Pick a town or postcode and a radius, then compare verified traders by rating, reply speed and distance.'],
                ['Chat and agree a price', 'Describe the job, share photos and receive a fixed written quote you can accept, counter or decline.'],
                ['Pay when it’s done', 'Pay with Klarna: now, in 30 days or in 3 interest-free payments. Then leave a verified review.'],
              ]}
            />
          </div>
          <div className="ct-panel">
            <h3>For traders <span className="ct-tag">£50 a month</span></h3>
            <Steps
              items={[
                ['Get verified', 'Upload your ID, trade registration and insurance. We check them before your badge goes live.'],
                ['Win local enquiries', 'Customers in the postcodes you cover message you directly. No lead fees or commission.'],
                ['Quote, book and get paid', 'Send fixed-price quotes, manage jobs in your pipeline and invoice through the platform.'],
              ]}
            />
          </div>
        </div>
      </section>

      <section className="ct-section">
        <div className="ct-section-head">
          <h2 className="ct-h2">How we keep it safe</h2>
          <Link to={ROUTES.TRUST_SAFETY} className="pt-link">
            Trust &amp; Safety
          </Link>
        </div>
        <ul className="ct-facts">
          {SAFETY_POINTS.map(([title, text]) => (
            <li key={title}>
              <CheckIcon size={16} />
              <div>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="ct-section ct-inline-card" id="investors">
        <div>
          <h2 className="ct-h2">Press and investors</h2>
          <p>Local Workman Ltd is registered in England &amp; Wales. For press, partnership or investor enquiries, contact our team.</p>
        </div>
        <a className="lw-btn lw-btn-outline lw-btn-sm" href={`mailto:${email}`}>
          Email {email}
        </a>
      </section>
    </ContentShell>
  );
}

// ---------------- Help centre ----------------

const FAQ = [
  { group: 'Customers', q: 'Is Local Workman free for customers?', a: 'Yes. Searching, chatting, getting quotes and booking are free. You pay the trader’s invoice for the work itself.' },
  { group: 'Customers', q: 'How do I get a quote?', a: 'Open a trader’s profile and choose Request a quote, or use Request a quote from your account. The trader replies in your Messages with a fixed written price.' },
  { group: 'Customers', q: 'Can I negotiate the price?', a: 'Yes. On any open quote choose Counter-offer and suggest a lower total. The trader can accept it or keep their price.' },
  { group: 'Customers', q: 'When do I pay?', a: 'After the trader marks the job complete. The invoice matches the quote you locked, and you pay with Klarna: now, in 30 days or in 3 interest-free payments.' },
  { group: 'Customers', q: 'Why can’t I share my phone number in chat?', a: 'Contact details are held back until a quote is accepted, so both sides stay protected. Once the job is booked they are shared automatically.' },
  { group: 'Customers', q: 'Something went wrong with my job. What do I do?', a: 'Open the job in My jobs and choose Raise a dispute. Our team reviews disputes within 48 hours and can issue a Klarna refund where appropriate.' },
  { group: 'Traders', q: 'How much does it cost to join?', a: 'A flat £50 a month by card, for sole traders and limited companies alike. There are no lead fees or commission.' },
  { group: 'Traders', q: 'How do I get the Verified badge?', a: 'Upload the documents for your account type in Storefront, then Credentials. Our team reviews them and the badge appears once they are approved.' },
  { group: 'Traders', q: 'Can my staff use the same account?', a: 'Limited companies can invite admins and engineers from Team. Engineers see only the jobs assigned to them.' },
  { group: 'Traders', q: 'What happens if a subscription payment fails?', a: 'You get a 7-day grace period to update your card. After that your profile is hidden from search until the payment goes through.' },
];

export function HelpPage() {
  const { rawState, currentUser } = useMarketplace();
  const email = rawState.settings.supportEmail;
  const [q, setQ] = useState('');
  const [f, setF] = useState({ name: currentUser?.name || '', email: currentUser?.email || '', topic: 'A job I booked', message: '' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

  const faqs = useMemo(() => {
    const s = q.trim().toLowerCase();
    return FAQ.filter((x) => !s || x.q.toLowerCase().includes(s) || x.a.toLowerCase().includes(s));
  }, [q]);

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.name.trim()) errs.name = 'Enter your name.';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter an email we can reply to.';
    if (f.message.trim().length < 10) errs.message = 'Tell us a little more, at least 10 characters.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`help-${first}`)?.focus();
      return;
    }
    // API handoff: POST /support/tickets { name, email, topic, message, userId }
    setSent(true);
  };

  const role = currentUser?.role;
  const jobs = {
    customer: { to: '/customer/jobs', label: 'Go to my jobs' },
    trader: { to: '/trader/leads', label: 'Go to my jobs' },
    admin: { to: '/admin/disputes', label: 'Open disputes' },
  }[role] || { to: `/login?next=${encodeURIComponent('/customer/jobs')}`, label: 'Sign in to my jobs' };

  return (
    <ContentShell
      title="Help centre"
      lede="Answers to common questions, and a way to reach our team."
      aside={
        <>
          <SideCard title="Problem with a booked job?" tone="accent">
            <p>Open the job and choose <strong>Raise a dispute</strong>. It keeps the chat, quote and invoice together, and our team replies within 48 hours.</p>
            <Link to={jobs.to} className="lw-btn lw-btn-primary lw-btn-sm">
              {jobs.label}
            </Link>
          </SideCard>
          <SideCard title="Email us">
            <p>We reply within one working day.</p>
            <a className="pt-link" href={`mailto:${email}`}>{email}</a>
          </SideCard>
          <SideNav
            title="Policies"
            links={[
              { to: ROUTES.TRUST_SAFETY, label: 'Trust & Safety' },
              { to: ROUTES.COMPLAINTS, label: 'Complaints' },
              { to: ROUTES.TERMS, label: 'Terms of use' },
              { to: ROUTES.PRIVACY, label: 'Privacy policy' },
            ]}
          />
        </>
      }
    >
      <div className="pt-search ct-search">
        <SearchIcon size={16} />
        <label htmlFor="faq-q" className="visually-hidden">
          Search help
        </label>
        <input id="faq-q" className="lw-input" type="search" placeholder="Search help, like refund or invoice" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="ct-faq-grid">
        {['Customers', 'Traders'].map((group) => {
          const items = faqs.filter((x) => x.group === group);
          if (!items.length) return null;
          return (
            <section key={group} className="ct-faq" aria-labelledby={`faq-${group}`}>
              <h2 id={`faq-${group}`} className="ct-h2">For {group.toLowerCase()}</h2>
              {items.map((x) => (
                <details key={x.q}>
                  <summary>{x.q}</summary>
                  <p>{x.a}</p>
                </details>
              ))}
            </section>
          );
        })}
      </div>
      {faqs.length === 0 && <p className="pt-muted">No answers match “{q}”. Send us a message below.</p>}

      <section className="ct-form-card" aria-labelledby="contact-h">
        <div className="ct-form-card-head">
          <h2 id="contact-h" className="ct-h2">Contact us</h2>
          <p>Can’t find what you need? Send us a message.</p>
        </div>
        {sent ? (
          <Sent title="Thanks, your message is with our team">We will reply to {f.email}.</Sent>
        ) : (
          <form className="pt-form" onSubmit={submit} noValidate>
            <div className="pt-form-row">
              <Field label="Name" error={errors.name} htmlFor="help-name">
                {(a) => <input {...a} className="lw-input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
              </Field>
              <Field label="Email" error={errors.email} htmlFor="help-email">
                {(a) => <input {...a} className="lw-input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}
              </Field>
            </div>
            <Field label="Topic" htmlFor="help-topic">
              {(a) => (
                <select {...a} className="lw-select" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
                  <option>A job I booked</option>
                  <option>Payments and Klarna</option>
                  <option>My trader account or subscription</option>
                  <option>Report a safety concern</option>
                  <option>Something else</option>
                </select>
              )}
            </Field>
            <Field label="Message" error={errors.message} htmlFor="help-message">
              {(a) => <textarea {...a} className="lw-textarea" rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />}
            </Field>
            <div>
              <button type="submit" className="lw-btn lw-btn-primary">
                Send message
              </button>
            </div>
          </form>
        )}
      </section>
    </ContentShell>
  );
}

// ---------------- Advertise ----------------
// Moved to src/pages/AdvertisePage.jsx and re-exported above.

// ---------------- Careers ----------------

const TEAMS = [
  ['Engineering', 'Build the marketplace, the trader tools and the systems behind payments and messaging.'],
  ['Design', 'Make hiring a trade and running a trade business simple on any device.'],
  ['Trade partnerships', 'Work with trade bodies, merchants and local businesses across the UK.'],
  ['Customer support', 'Help customers and traders, and resolve disputes fairly.'],
  ['Trust and safety', 'Verify traders, moderate content and keep the platform safe.'],
];

export function CareersPage() {
  const [f, setF] = useState({ name: '', email: '', area: 'Engineering' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.name.trim()) errs.name = 'Enter your name.';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(errs.name ? 'car-name' : 'car-email')?.focus();
      return;
    }
    // API handoff: POST /careers/interest
    setSent(true);
  };
  return (
    <ContentShell
      hero
      title="Careers"
      lede="We are building the most trusted way to hire local trades in the UK."
      aside={<SideNav title="Company" links={COMPANY_LINKS} />}
    >
      <section className="ct-section">
        <h2 className="ct-h2">Teams we hire for</h2>
        <ul className="ct-facts">
          {TEAMS.map(([title, text]) => (
            <li key={title}>
              <CheckIcon size={16} />
              <div>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="ct-form-card" aria-labelledby="careers-h">
        <div className="ct-form-card-head">
          <h2 id="careers-h" className="ct-h2">No open roles right now</h2>
          <p>Leave your details and we will email you when a role in your area opens.</p>
        </div>
        {sent ? (
          <Sent title="Thanks, you are on the list">We will email {f.email} when a {f.area.toLowerCase()} role opens.</Sent>
        ) : (
          <form className="pt-form" onSubmit={submit} noValidate>
            <div className="pt-form-row--3 pt-form-row">
              <Field label="Name" error={errors.name} htmlFor="car-name">
                {(a) => <input {...a} className="lw-input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
              </Field>
              <Field label="Email" error={errors.email} htmlFor="car-email">
                {(a) => <input {...a} className="lw-input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}
              </Field>
              <Field label="Area of interest" htmlFor="car-area">
                {(a) => (
                  <select {...a} className="lw-select" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>
                    {TEAMS.map(([t]) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
            <div>
              <button type="submit" className="lw-btn lw-btn-primary">
                Keep me posted
              </button>
            </div>
          </form>
        )}
      </section>
    </ContentShell>
  );
}

// ---------------- Legal ----------------

const LEGAL_UPDATED = '1 December 2026';

const LEGAL = {
  terms: {
    title: 'Terms of use',
    lede: 'The rules for using Local Workman as a customer or a trader.',
    sections: [
      ['Our role', 'Local Workman is a marketplace. The contract for work is between the customer and the trader; we provide the tools to find, agree, invoice and pay.'],
      ['Customers', 'Using the platform is free. Quotes accepted in the chat are binding on both sides for the agreed scope, price and arrival window.'],
      ['Traders', 'Trader accounts cost £50 a month by card. Traders must hold the certifications and insurance they declare. Accounts more than 7 days past due are hidden from search.'],
      ['Payment', 'Invoices for jobs booked on Local Workman must be paid in the platform. Arranging payment off-platform for a job found here breaches these terms.'],
      ['Conduct', 'No abuse, harassment, fake reviews or attempts to move contact or payment off the platform before booking. We may warn, suspend or close accounts that break these rules.'],
      ['Disputes', 'Either side can raise a dispute on a booked job. Our team reviews it and may issue refunds through Klarna where appropriate.'],
    ],
  },
  privacy: {
    title: 'Privacy policy',
    lede: 'What personal data we collect, why we use it and the choices you have.',
    sections: [
      ['Who we are', 'Local Workman Ltd runs the Local Workman marketplace and is the controller of the personal data described here.'],
      ['What we collect', 'Account details (name, email, phone, addresses), job requests, messages and photos you share, quotes, invoices and payment status, and technical data such as device and usage information.'],
      ['Why we use it', 'To run your account, match you with traders, deliver messages, moderate content for safety, process subscriptions and invoices, prevent fraud, and meet our legal obligations.'],
      ['Who we share it with', 'The other party in a job, once relevant; payment providers (Stripe for trader subscriptions, Klarna for customer payments); and service providers who host and support the platform under contract.'],
      ['Moderation', 'Messages, profiles and reviews are checked automatically, and flagged content may be reviewed by our safety team.'],
      ['Your rights', 'Under UK GDPR you can ask to access, correct, delete or move your data, and object to or restrict some uses. You can complain to the Information Commissioner’s Office.'],
      ['Retention', 'We keep job and payment records for as long as the law requires, and account data while your account is open.'],
    ],
  },
  cookies: {
    title: 'Cookie policy',
    lede: 'How we use cookies and browser storage.',
    sections: [
      ['What we store', 'Local Workman keeps a small amount of data in your browser so the site works: whether you are signed in, your chosen language, and your search location and radius. We do not use advertising or cross-site tracking cookies.'],
      ['Strictly necessary', 'Sign-in and account storage is needed for the service to work, so it cannot be switched off while you use Local Workman.'],
      ['Preferences', 'Language, location and radius are remembered so results stay local the next time you visit.'],
      ['Third parties', 'Maps are provided by OpenStreetMap and payments by Klarna and Stripe. They may set their own cookies when you use those features, under their own policies.'],
      ['Managing storage', 'You can clear cookies and site data in your browser settings at any time. You will be signed out and your preferences will reset.'],
    ],
  },
  complaints: {
    title: 'Complaints',
    lede: 'How to raise a complaint and what to expect from us.',
    sections: [
      ['About a job', 'Open the job in your account and choose Raise a dispute. This keeps the full conversation, quote and invoice together for our team.'],
      ['About Local Workman', 'Email our support team with what happened, when, and the outcome you would like.'],
      ['What happens next', 'We acknowledge every complaint, investigate it, and reply with our decision and the reasons for it.'],
      ['If you are not satisfied', 'Tell us, and a senior member of the team will review the decision.'],
    ],
  },
};

export function LegalPage() {
  const { doc } = useParams();
  const page = LEGAL[doc];
  if (!page) return <Navigate to={ROUTES.TERMS} replace />;
  return <LegalDocument doc={doc} page={page} />;
}

function LegalDocument({ doc, page }) {
  const { rawState } = useMarketplace();
  const email = rawState.settings.supportEmail;
  return (
    <ContentShell
      title={page.title}
      lede={page.lede}
      meta={`Last updated ${LEGAL_UPDATED} · Local Workman Ltd, registered in England & Wales`}
      asidePosition="left"
      aside={
        <>
          <SideNav
            title="Legal"
            links={Object.entries(LEGAL).map(([k, v]) => ({ to: `/legal/${k}`, label: v.title }))}
          />
          <SideCard title="Questions?">
            <a className="pt-link" href={`mailto:${email}`}>{email}</a>
          </SideCard>
        </>
      }
    >
      <div className="pt-banner pt-banner--warn ct-draft" role="note">
        <div className="pt-banner-body">
          <strong>Draft for legal review</strong>
          <p>Replace with your solicitor-approved version before launch.</p>
        </div>
      </div>
      <div className="ct-prose ct-legal" key={doc}>
        {page.sections.map(([h, p], i) => (
          <section key={h} id={h.toLowerCase().replace(/[^a-z]+/g, '-')}>
            <h2>
              <span className="ct-num">{i + 1}.</span> {h}
            </h2>
            <p>{p}</p>
          </section>
        ))}
        <p className="ct-note">
          See also our <Link to={ROUTES.TRUST_SAFETY}>Trust &amp; Safety</Link> page.
        </p>
      </div>
    </ContentShell>
  );
}
