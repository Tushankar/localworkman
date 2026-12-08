// Shared frame for public content pages (company, help, legal, guides):
// a compact header band with breadcrumbs, then content beside a sticky sidebar.

import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import PublicInnerLayout from '../../layouts/PublicInnerLayout';

export const COMPANY_LINKS = [
  { to: ROUTES.ABOUT, label: 'About us' },
  { to: ROUTES.TRUST_SAFETY, label: 'Trust & Safety' },
  { to: ROUTES.PRICING, label: 'Trader pricing' },
  { to: ROUTES.GUIDES, label: 'Guides and ideas' },
  { to: ROUTES.HELP, label: 'Help centre' },
  { to: ROUTES.ADVERTISE, label: 'Advertise' },
  { to: ROUTES.CAREERS, label: 'Careers' },
];

/** Sets the browser tab title. Scrolling on navigation is handled by routes/ScrollManager. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | Local Workman`;
  }, [title]);
}

export function PageBand({ title, lede, meta, crumbs = [] }) {
  return (
    <section className="ct-band">
      <div className="lw-container">
        <nav className="ct-crumbs" aria-label="Breadcrumb">
          <Link to={ROUTES.HOME}>Home</Link>
          {crumbs.map((c) => (
            <span key={c.to}>
              <span aria-hidden="true">›</span>
              <Link to={c.to}>{c.label}</Link>
            </span>
          ))}
          <span>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{title}</span>
          </span>
        </nav>
        <h1 className="ct-title">{title}</h1>
        {lede && <p className="ct-lede">{lede}</p>}
        {meta && <p className="ct-band-meta">{meta}</p>}
      </div>
    </section>
  );
}

/** The Pricing page hero (blue glow and grid lines), for content pages that want it */
export function HeroBand({ title, lede, crumbs = [] }) {
  return (
    <section className="lw-page-hero ct-page-hero">
      <div className="lw-hero-grid-lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="lw-container">
        <div className="lw-page-hero-inner">
          <nav className="ct-crumbs" aria-label="Breadcrumb">
            <Link to={ROUTES.HOME}>Home</Link>
            {crumbs.map((c) => (
              <span key={c.to}>
                <span aria-hidden="true">›</span>
                <Link to={c.to}>{c.label}</Link>
              </span>
            ))}
            <span>
              <span aria-hidden="true">›</span>
              <span aria-current="page">{title}</span>
            </span>
          </nav>
          <h1 className="lw-hero-h1">{title}</h1>
          {lede && <p className="lw-hero-lead">{lede}</p>}
        </div>
      </div>
    </section>
  );
}

export function SideCard({ title, children, tone }) {
  return (
    <section className={`ct-side-card ${tone ? `is-${tone}` : ''}`}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export function SideNav({ title, links }) {
  return (
    <nav className="ct-side-nav" aria-label={title}>
      <h2>{title}</h2>
      {links.map((l) => (
        <NavLink key={l.to} to={l.to} end className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
          {l.label}
        </NavLink>
      ))}
    </nav>
  );
}

/**
 * title/lede/meta/crumbs: header band.
 * aside: sidebar content. asidePosition 'left' suits document menus (legal).
 */
export default function ContentShell({ title, lede, meta, crumbs, aside, asidePosition = 'right', hero = false, children }) {
  usePageTitle(title);
  return (
    <PublicInnerLayout>
      {hero ? <HeroBand title={title} lede={lede} crumbs={crumbs} /> : <PageBand title={title} lede={lede} meta={meta} crumbs={crumbs} />}
      <main className={`lw-container ct-body ${aside ? `has-aside aside-${asidePosition}` : ''}`}>
        <div className="ct-main">{children}</div>
        {aside && <aside className="ct-side">{aside}</aside>}
      </main>
    </PublicInnerLayout>
  );
}
