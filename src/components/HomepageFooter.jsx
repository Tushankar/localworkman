import { Fragment, useState } from 'react';
import {
  CITY_TEXT_LINKS,
  COLLECTION_TEXT_LINKS,
  FOOTER_CATEGORY_TABS,
  GUIDE_TEXT_LINKS,
  QUICK_LINKS,
  TRENDING_TEXT_LINKS,
  VERTICAL_LINKS,
} from '../constants/homepageData';

const TAB_NAMES = Object.keys(FOOTER_CATEGORY_TABS);

export default function HomepageFooter({
  onSearchCategory,
  onSelectCity,
  onOpenDownloadApp,
  onOpenBusinessModal,
  onOpenInfoModal,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState('Accommodation');

  const handleQuickLink = (e, link) => {
    e.preventDefault();
    if (link.href === '#advertise') return onOpenBusinessModal('Advertise');
    if (link.href === '#free-listing') return onOpenBusinessModal('Free Listing');
    if (link.href === '#hiring') {
      return onOpenInfoModal(
        'Careers at Localworkman UK',
        'Join our product, engineering & trade partnerships teams',
        'We are hiring across London, Manchester, and remote UK hubs. Roles open in TypeScript Engineering, Local SEO, and Trade Partnerships.'
      );
    }
    if (link.href === '#investors') {
      return onOpenInfoModal(
        'Investor Relations',
        'Localworkman Ltd — UK Launch & Corporate Updates',
        'Review UK market rollout milestones, £50/mo SaaS unit economics, Klarna GMV telemetry, and governance statements for Localworkman Ltd.'
      );
    }
    onSearchCategory(link.label);
  };

  return (
    <footer className="lw-footer-wrap">
      <div className="lw-container">
        <div className="lw-social-bar" id="download-app">
          <div className="lw-social-left">
            <span>Follow us on</span>
            <div className="lw-social-icons">
              <a
                href="#social-facebook"
                className="lw-social-icon"
                aria-label="Facebook"
                style={{ background: '#1877F2' }}
                onClick={(e) => {
                  e.preventDefault();
                  onShowToast('Opening Localworkman UK Facebook');
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                </svg>
              </a>
              <a
                href="#social-youtube"
                className="lw-social-icon"
                aria-label="YouTube"
                style={{ background: '#C8102E' }}
                onClick={(e) => {
                  e.preventDefault();
                  onShowToast('Opening Localworkman UK YouTube');
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15V9l5.2 3-5.2 3z" />
                </svg>
              </a>
              <a
                href="#social-instagram"
                className="lw-social-icon"
                aria-label="Instagram"
                style={{ background: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)' }}
                onClick={(e) => {
                  e.preventDefault();
                  onShowToast('Opening Localworkman UK Instagram');
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
              </a>
              <a
                href="#social-linkedin"
                className="lw-social-icon"
                aria-label="LinkedIn"
                style={{ background: '#0A66C2' }}
                onClick={(e) => {
                  e.preventDefault();
                  onShowToast('Opening Localworkman UK LinkedIn');
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
                </svg>
              </a>
              <a
                href="#social-x"
                className="lw-social-icon"
                aria-label="X"
                style={{ background: '#111827' }}
                onClick={(e) => {
                  e.preventDefault();
                  onShowToast('Opening Localworkman UK X');
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.5 22H3.4l7.2-8.3L1 2h6.3l4.4 5.8L18.9 2z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="lw-app-badges">
            <a
              href="#google-play"
              className="lw-store-badge"
              onClick={(e) => {
                e.preventDefault();
                onOpenDownloadApp();
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3.6 2.3a1 1 0 0 0-.6.9v17.6a1 1 0 0 0 .6.9l9.7-9.7L3.6 2.3zm11 11L5.8 22l12-6.8-3.2-1.9zm4.4-2.5l-3.1 1.8 3.2 1.9 2.4-1.4a1.2 1.2 0 0 0 0-2.1l-2.5-1.2zm-4.4-.1l3.2-1.9-12-6.8 8.8 8.7z" />
              </svg>
              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                <span style={{ fontSize: '9px', opacity: 0.8 }}>GET IT ON</span>
                <strong style={{ fontSize: '13px' }}>Google Play</strong>
              </span>
            </a>
            <a
              href="#app-store"
              className="lw-store-badge"
              onClick={(e) => {
                e.preventDefault();
                onOpenDownloadApp();
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16.4 12.8c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-2-.9-3.2-.8-1.6 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8 2.2-1.2 3-2.4c.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.7-1-2.7-3.9zm-2.4-7.3c.7-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.5-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.4z" />
              </svg>
              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                <span style={{ fontSize: '9px', opacity: 0.8 }}>Download on the</span>
                <strong style={{ fontSize: '13px' }}>App Store</strong>
              </span>
            </a>
          </div>
        </div>

        <div className="lw-seo-copy">
          <h2>Localworkman — Trusted Local Tradespeople, Services &amp; Independent Businesses Across the UK</h2>
          <p>Welcome to Localworkman, Britain&apos;s comprehensive local search and trades directory connecting households and businesses across England, Scotland, Wales, and Northern Ireland. Need urgent assistance? Speak with our UK support team on 0800 123 4567 or compare instant quotes online in GBP (£).</p>
          <p>From Gas Safe heating engineers, NICEIC electricians, chartered surveyors, and independent MOT garages to neighbourhood gastropubs, boutique hotels, dentists, and family solicitors, Localworkman lists verified details across London, Manchester, Birmingham, Edinburgh, Glasgow, Bristol, Leeds, York, Bath, and towns nationwide.</p>
          <p>Our &lsquo;Free Listing&rsquo; portal helps sole traders and SMEs showcase accreditations, postcodes covered, and customer reviews. Homeowners can browse verified ratings, message tradespeople directly, and request tailored quotes with clear UK pricing.</p>
        </div>

        <h2 className="lw-ftr-services-title">Useful UK services at your fingertips every day:</h2>
        <div className="lw-ftr-services">
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 14l4-4 5 2 4-4 6 4 3-2v7l-5 4-4-2-4 3-5-2-4-6z" />
                <path d="M11 15l3 3M14 13l3 3" />
              </svg>
              Trade &amp; B2B
            </h3>
            <p>Source reliable UK wholesalers, builders&apos; merchants, trade suppliers, and commercial contractors with direct enquiry tools.</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3l3 4-1 4 3 3-2 5 2 3-5 2-6 1 2-4-2-3 4-4-2-4 4-3V3z" />
                <path d="M7 9l3 1-1 4H6l1-5z" />
              </svg>
              UK Nationwide
            </h3>
            <p>Search by town, county, or UK postcode from Central London (SW1A) and Manchester (M1) to Edinburgh (EH1) and Cardiff (CF10).</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 4l9 4.5v11L14 24l-9-4.5v-11L14 4z" />
                <path d="M5 8.5L14 13l9-4.5M14 13v11M9.5 6.3l9 4.4" />
              </svg>
              Home Removals
            </h3>
            <p>Moving house across the UK? Compare BAR-accredited removal firms and local man-with-a-van services with upfront quotes.</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="14" cy="14" r="6" />
                <circle cx="14" cy="14" r="3" />
                <path d="M5 5v6a2 2 0 0 0 4 0V5M7 5v18M23 5c-2 2-2 6 0 8v10" />
              </svg>
              Pubs &amp; Dining
            </h3>
            <p>Discover neighbourhood gastropubs, Sunday roast favourites, tearooms, and independent restaurants near your postcode.</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="16" height="20" rx="2" />
                <circle cx="12" cy="11" r="2.5" />
                <path d="M8.5 18a4 4 0 0 1 7 0" />
                <circle cx="20" cy="20" r="3.5" />
                <path d="M22.5 22.5L25 25" />
              </svg>
              Local Jobs
            </h3>
            <p>Connect skilled tradespeople, apprentices, and hospitality staff with hiring businesses across every UK county.</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <ellipse cx="14" cy="19" rx="7" ry="3.5" />
                <ellipse cx="14" cy="14" rx="5.5" ry="3" />
                <ellipse cx="14" cy="9.5" rx="4" ry="2.2" />
                <path d="M8 6c2 1 3 3 2 5M20 6c-2 1-3 3-2 5" />
              </svg>
              Hair &amp; Beauty
            </h3>
            <p>Browse barbers, hair salons, and day spas with real customer photos, transparent £ price lists, and quick booking.</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 5a5 5 0 0 0-5 7l-7 7 3 3 7-7a5 5 0 0 0 7-7l-3 3-3-1-1-3z" />
                <path d="M6 6l16 16" />
              </svg>
              Home Repairs
            </h3>
            <p>Find vetted Gas Safe plumbers, NICEIC electricians, roofers, and locksmiths for routine upkeep or emergency call-outs.</p>
          </div>
          <div className="lw-ftr-srv">
            <h3>
              <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 4v6a5 5 0 0 0 10 0V4" />
                <path d="M12 15v4a4 4 0 0 0 8 0v-3" />
                <circle cx="20" cy="13" r="2.2" />
              </svg>
              GP &amp; Dental Bookings
            </h3>
            <p>Locate private GPs, NHS &amp; private dentists, physiotherapists, and opticians offering convenient local appointments.</p>
          </div>
        </div>

        <div className="lw-tabs-section">
          <h3>Popular UK Categories</h3>
          <div className="lw-tab-buttons">
            {TAB_NAMES.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`lw-tab-btn ${activeTab === tab ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="lw-tab-panel">
            {(FOOTER_CATEGORY_TABS[activeTab] || []).map((item, idx) => (
              <Fragment key={item}>
                {idx > 0 && <span className="lw-pipe">|</span>}
                <a
                  href="#cat"
                  onClick={(e) => {
                    e.preventDefault();
                    onSearchCategory(item);
                  }}
                >
                  {item}
                </a>
              </Fragment>
            ))}
          </div>
        </div>

        <div className="lw-link-block">
          <h3>Trending UK Searches</h3>
          <div className="lw-inline-links">
            {TRENDING_TEXT_LINKS.map((item, idx) => (
              <Fragment key={item}>
                {idx > 0 && <span className="lw-pipe">|</span>}
                <a
                  href={`#t${idx + 1}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSearchCategory(item);
                  }}
                >
                  {item}
                </a>
              </Fragment>
            ))}
          </div>
        </div>

        <div className="lw-link-block">
          <h3>Explore Localworkman Guides</h3>
          <div className="lw-inline-links">
            {GUIDE_TEXT_LINKS.map((item, idx) => (
              <Fragment key={item}>
                {idx > 0 && <span className="lw-pipe">|</span>}
                <a
                  href={`#g${idx + 1}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSearchCategory(item);
                  }}
                >
                  {item}
                </a>
              </Fragment>
            ))}
          </div>
        </div>

        <div className="lw-link-block">
          <h3>Explore UK Collections</h3>
          <div className="lw-inline-links">
            {COLLECTION_TEXT_LINKS.map((item, idx) => (
              <Fragment key={item}>
                {idx > 0 && <span className="lw-pipe">|</span>}
                <a
                  href={`#c${idx + 1}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSearchCategory(item);
                  }}
                >
                  {item}
                </a>
              </Fragment>
            ))}
          </div>
        </div>

        <div className="lw-link-block">
          <h3>Popular UK Towns &amp; Cities</h3>
          <div className="lw-inline-links">
            {CITY_TEXT_LINKS.map((city, idx) => (
              <Fragment key={city}>
                {idx > 0 && <span className="lw-pipe">|</span>}
                <a
                  href="#city"
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectCity(city);
                  }}
                >
                  {city}
                </a>
              </Fragment>
            ))}
          </div>
        </div>

        <div className="lw-ftr-bottom-cols">
          <div>
            <h3>Quick Links</h3>
            <div className="lw-quick-cols">
              {QUICK_LINKS.map((lnk) => (
                <a
                  key={lnk.label}
                  href={lnk.href}
                  onClick={(e) => handleQuickLink(e, lnk)}
                >
                  {lnk.label}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3>Localworkman Verticals</h3>
            <div className="lw-vertical-cols">
              {VERTICAL_LINKS.map((v) => (
                <a
                  key={v}
                  href="#v"
                  onClick={(e) => {
                    e.preventDefault();
                    onSearchCategory(v);
                  }}
                >
                  {v}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="lw-copyright">
          &copy; 2026 Localworkman Ltd. Registered in England &amp; Wales.{' '}
          <a
            href="#privacy"
            onClick={(e) => {
              e.preventDefault();
              onOpenInfoModal(
                'Privacy Policy',
                'Localworkman Ltd Legal & UK GDPR Compliance',
                'Localworkman Ltd operates in full compliance with UK GDPR and the Data Protection Act 2018. Contact our London DPO desk for enquiries regarding Privacy Policy.'
              );
            }}
          >
            Privacy Policy
          </a>{' '}
          |{' '}
          <a
            href="#terms"
            onClick={(e) => {
              e.preventDefault();
              onOpenInfoModal(
                'Terms of Use',
                'Localworkman Ltd Legal & UK GDPR Compliance',
                'Localworkman Ltd operates in full compliance with UK GDPR and the Data Protection Act 2018. Contact our London DPO desk for enquiries regarding Terms of Use.'
              );
            }}
          >
            Terms of Use
          </a>{' '}
          |{' '}
          <a
            href="#complaints"
            onClick={(e) => {
              e.preventDefault();
              onOpenInfoModal(
                'Complaints',
                'Localworkman Ltd Legal & UK GDPR Compliance',
                'Localworkman Ltd operates in full compliance with UK GDPR and the Data Protection Act 2018. Contact our London DPO desk for enquiries regarding Complaints.'
              );
            }}
          >
            Complaints
          </a>
        </div>
      </div>
    </footer>
  );
}
