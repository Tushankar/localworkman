// Public information pages linked from the homepage and footer.
// Forms here have no backend yet: each submit is validated, then handed off
// (see the API handoff comments) and confirmed in place.

import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { CheckIcon, SearchIcon } from '../../components/Icons';
import { ROUTES } from '../../constants/routes';
import { useMarketplace } from '../../hooks/useMarketplace';
import PublicInnerLayout from '../../layouts/PublicInnerLayout';
import { Field } from '../../portal/ui';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function useTitle(t) {
  const { hash } = useLocation();
  useEffect(() => {
    document.title = `${t} | Local Workman`;
    // Honour #section links (e.g. /about#investors); otherwise start at the top
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [t, hash]);
}

function InfoShell({ title, lede, children, wide = false }) {
  useTitle(title);
  return (
    <PublicInnerLayout>
      <main className="ct-page">
        <div className={`lw-container ${wide ? '' : 'ct-narrow'}`}>
          <header className="ct-head">
            <h1>{title}</h1>
            {lede && <p>{lede}</p>}
          </header>
          {children}
        </div>
      </main>
    </PublicInnerLayout>
  );
}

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

// ---------------- About ----------------

export function AboutPage() {
  const { rawState } = useMarketplace();
  const email = rawState.settings.supportEmail;
  return (
    <InfoShell title="About Local Workman" lede="A UK marketplace where customers hire verified local trades, agree a fixed price in writing and pay when the work is done.">
      <div className="ct-prose">
        <h2>For customers</h2>
        <ol className="ct-steps">
          <li>
            <strong>Search near you</strong>
            <span>Pick a town or postcode and a radius, then compare verified traders ranked by rating, reply speed, reliability and distance.</span>
          </li>
          <li>
            <strong>Chat and agree a price</strong>
            <span>Describe the job, share photos and receive a fixed written quote you can accept, counter or decline.</span>
          </li>
          <li>
            <strong>Pay when it’s done</strong>
            <span>Pay the invoice with Klarna: now, in 30 days or in 3 interest-free payments. Then leave a verified review.</span>
          </li>
        </ol>
        <p>Using Local Workman is free for customers.</p>

        <h2>For traders</h2>
        <p>Sole traders and limited companies pay a flat £50 a month. There are no pay-per-lead fees and no commission. Every account gets a storefront, a lead pipeline from first message to payment, and in-platform invoicing.</p>

        <h2>How we keep it safe</h2>
        <p>Trade certificates and insurance are checked before a trader is verified. Messages are moderated so contact details and payment stay on the platform until a booking is locked, and reviews open only after payment.</p>

        <h2 id="investors">Press and investors</h2>
        <p>
          Local Workman Ltd is registered in England &amp; Wales. For press, partnership or investor enquiries, email <a className="pt-link" href={`mailto:${email}`}>{email}</a>.
        </p>
      </div>
    </InfoShell>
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

  return (
    <InfoShell title="Help centre" lede="Answers to common questions, and a way to reach our team.">
      <div className="pt-search ct-search">
        <SearchIcon size={16} />
        <label htmlFor="faq-q" className="visually-hidden">
          Search help
        </label>
        <input id="faq-q" className="lw-input" type="search" placeholder="Search help, like refund or invoice" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {['Customers', 'Traders'].map((group) => {
        const items = faqs.filter((x) => x.group === group);
        if (!items.length) return null;
        return (
          <section key={group} className="ct-faq" aria-labelledby={`faq-${group}`}>
            <h2 id={`faq-${group}`}>For {group.toLowerCase()}</h2>
            {items.map((x) => (
              <details key={x.q}>
                <summary>{x.q}</summary>
                <p>{x.a}</p>
              </details>
            ))}
          </section>
        );
      })}
      {faqs.length === 0 && <p className="pt-muted">No answers match “{q}”. Send us a message below.</p>}

      <section className="ct-contact" aria-labelledby="contact-h">
        <h2 id="contact-h">Contact us</h2>
        <p className="pt-muted">
          We reply within one working day. You can also email <a className="pt-link" href={`mailto:${email}`}>{email}</a>.
        </p>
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
    </InfoShell>
  );
}

// ---------------- Advertise ----------------

export function AdvertisePage() {
  const [f, setF] = useState({ business: '', name: '', email: '', phone: '', area: '', message: '' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.business.trim()) errs.business = 'Enter your business name.';
    if (!f.name.trim()) errs.name = 'Enter a contact name.';
    if (!EMAIL_RE.test(f.email.trim())) errs.email = 'Enter a valid email.';
    if (f.phone.replace(/\D/g, '').length < 10) errs.phone = 'Enter a UK phone number for the callback.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`adv-${first}`)?.focus();
      return;
    }
    // API handoff: POST /leads/advertising
    setSent(true);
  };

  return (
    <InfoShell title="Advertise with Local Workman" lede="Put your business in front of people searching for local services in your area.">
      <div className="ct-prose">
        <p>
          If you are a trade, listing on Local Workman is the fastest way to win work: a flat £50 a month with unlimited leads. <Link className="pt-link" to="/signup?role=trader">Join as a trader</Link>.
        </p>
        <p>For featured placements, local campaigns and partnerships, request a callback and our team will talk you through the options.</p>
      </div>
      {sent ? (
        <Sent title="Thanks, we will call you back">Our team will call {f.phone} within one working day.</Sent>
      ) : (
        <form className="pt-form ct-form" onSubmit={submit} noValidate>
          <div className="pt-form-row">
            <Field label="Business name" error={errors.business} htmlFor="adv-business">
              {(a) => <input {...a} className="lw-input" autoComplete="organization" value={f.business} onChange={set('business')} />}
            </Field>
            <Field label="Contact name" error={errors.name} htmlFor="adv-name">
              {(a) => <input {...a} className="lw-input" autoComplete="name" value={f.name} onChange={set('name')} />}
            </Field>
          </div>
          <div className="pt-form-row">
            <Field label="Email" error={errors.email} htmlFor="adv-email">
              {(a) => <input {...a} className="lw-input" type="email" autoComplete="email" value={f.email} onChange={set('email')} />}
            </Field>
            <Field label="Phone" error={errors.phone} htmlFor="adv-phone">
              {(a) => <input {...a} className="lw-input" type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={set('phone')} />}
            </Field>
          </div>
          <Field label="Area you want to reach" optional htmlFor="adv-area">
            {(a) => <input {...a} className="lw-input" placeholder="Leeds, LS6" value={f.area} onChange={set('area')} />}
          </Field>
          <Field label="What would you like to promote?" optional htmlFor="adv-message">
            {(a) => <textarea {...a} className="lw-textarea" rows={4} value={f.message} onChange={set('message')} />}
          </Field>
          <div>
            <button type="submit" className="lw-btn lw-btn-primary">
              Request a callback
            </button>
          </div>
        </form>
      )}
    </InfoShell>
  );
}

// ---------------- Careers ----------------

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
    <InfoShell title="Careers" lede="We are building the most trusted way to hire local trades in the UK.">
      <div className="ct-prose">
        <p>There are no open roles listed right now. Leave your details and we will email you when a role in your area opens.</p>
      </div>
      {sent ? (
        <Sent title="Thanks, you are on the list">We will email {f.email} when a {f.area.toLowerCase()} role opens.</Sent>
      ) : (
        <form className="pt-form ct-form" onSubmit={submit} noValidate>
          <div className="pt-form-row">
            <Field label="Name" error={errors.name} htmlFor="car-name">
              {(a) => <input {...a} className="lw-input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
            </Field>
            <Field label="Email" error={errors.email} htmlFor="car-email">
              {(a) => <input {...a} className="lw-input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}
            </Field>
          </div>
          <Field label="Area of interest" htmlFor="car-area">
            {(a) => (
              <select {...a} className="lw-select" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>
                <option>Engineering</option>
                <option>Design</option>
                <option>Trade partnerships</option>
                <option>Customer support</option>
                <option>Trust and safety</option>
              </select>
            )}
          </Field>
          <div>
            <button type="submit" className="lw-btn lw-btn-primary">
              Keep me posted
            </button>
          </div>
        </form>
      )}
    </InfoShell>
  );
}

// ---------------- Legal ----------------

const LEGAL = {
  privacy: {
    title: 'Privacy policy',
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
    sections: [
      ['What we store', 'Local Workman keeps a small amount of data in your browser so the site works: whether you are signed in, your chosen language, and your search location and radius. We do not use advertising or cross-site tracking cookies.'],
      ['Strictly necessary', 'Sign-in and account storage is needed for the service to work, so it cannot be switched off while you use Local Workman.'],
      ['Preferences', 'Language, location and radius are remembered so results stay local the next time you visit.'],
      ['Third parties', 'Maps are provided by OpenStreetMap and payments by Klarna and Stripe. They may set their own cookies when you use those features, under their own policies.'],
      ['Managing storage', 'You can clear cookies and site data in your browser settings at any time. You will be signed out and your preferences will reset.'],
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      ['Our role', 'Local Workman is a marketplace. The contract for work is between the customer and the trader; we provide the tools to find, agree, invoice and pay.'],
      ['Customers', 'Using the platform is free. Quotes accepted in the chat are binding on both sides for the agreed scope, price and arrival window.'],
      ['Traders', 'Trader accounts cost £50 a month by card. Traders must hold the certifications and insurance they declare. Accounts more than 7 days past due are hidden from search.'],
      ['Payment', 'Invoices for jobs booked on Local Workman must be paid in the platform. Arranging payment off-platform for a job found here breaches these terms.'],
      ['Conduct', 'No abuse, harassment, fake reviews or attempts to move contact or payment off the platform before booking. We may warn, suspend or close accounts that break these rules.'],
      ['Disputes', 'Either side can raise a dispute on a booked job. Our team reviews it and may issue refunds through Klarna where appropriate.'],
    ],
  },
  complaints: {
    title: 'Complaints',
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
  const { rawState } = useMarketplace();
  const page = LEGAL[doc];
  useTitle(page?.title || 'Legal');
  if (!page) return <Navigate to="/legal/terms" replace />;
  return (
    <PublicInnerLayout>
      <main className="ct-page">
        <div className="lw-container ct-narrow">
          <header className="ct-head">
            <h1>{page.title}</h1>
            <p>Local Workman Ltd, registered in England &amp; Wales.</p>
          </header>
          <div className="pt-banner pt-banner--warn" role="note">
            <div className="pt-banner-body">
              <strong>Draft for legal review</strong>
              <p>This text explains how the platform works. Replace it with your solicitor-approved version before launch.</p>
            </div>
          </div>
          <nav className="ct-legal-nav" aria-label="Legal documents">
            {Object.entries(LEGAL).map(([k, v]) => (
              <Link key={k} to={`/legal/${k}`} aria-current={k === doc ? 'page' : undefined}>
                {v.title}
              </Link>
            ))}
          </nav>
          <div className="ct-prose">
            {page.sections.map(([h, p]) => (
              <section key={h}>
                <h2>{h}</h2>
                <p>{p}</p>
              </section>
            ))}
            <p>
              Questions: <a className="pt-link" href={`mailto:${rawState.settings.supportEmail}`}>{rawState.settings.supportEmail}</a>. See also our <Link className="pt-link" to={ROUTES.TRUST_SAFETY}>Trust &amp; Safety</Link> page.
            </p>
          </div>
        </div>
      </main>
    </PublicInnerLayout>
  );
}
