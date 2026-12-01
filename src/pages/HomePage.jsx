import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CategoryIconsGrid from '../components/CategoryIconsGrid';
import HeroCarousel from '../components/HeroCarousel';
import HomepageFooter from '../components/HomepageFooter';
import HomepageHeader from '../components/HomepageHeader';
import LoginModal from '../components/LoginModal';
import Modal from '../components/Modal';
import SliderSection from '../components/SliderSection';
import {
  ARTICLES_CARDS,
  EXTRA_REVIEWS,
  GUIDES_CARDS,
  INITIAL_REVIEWS,
  NEWS_CARDS,
  POPULAR_SEARCHES,
  SHOWCASE_PANELS,
  TOP_UK_CITIES,
  TRENDING_SEARCHES,
  WINTER_ESSENTIALS,
} from '../constants/homepageData';
import { FOOTER_CATEGORY_TABS } from '../constants/homepageData';
import { ROUTES } from '../constants/routes';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';
import { useScrollState } from '../hooks/useScrollState';
import { computeAIScore } from '../services/aiMatchService';

export default function HomePage() {
  const navigate = useNavigate();
  const { state, dict, setCity, setRadius, showToast, currentUser } = useMarketplace();
  const { isScrolled, showBackTop } = useScrollState(90, 360);

  const [cityInput, setCityInput] = useState(state.city || 'London, NW1');
  const [searchTerm, setSearchTerm] = useState('');
  const [extraReviewsLoaded, setExtraReviewsLoaded] = useState(false);

  // Modals state
  const [loginOpen, setLoginOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  // activeModal: { type: 'voice' | 'download' | 'business' | 'allCategories' | 'article' | 'info' | 'directory' | 'profile', ... }

  // Directory modal sub-state
  const [dirTerm, setDirTerm] = useState('Gas Safe Plumbers');
  const [dirView, setDirView] = useState('list');
  const [dirSort, setDirSort] = useState('ai');
  const [dirPin, setDirPin] = useState('t1');
  const [revealedPhones, setRevealedPhones] = useState({});

  // Business modal & Download SMS form state
  const [bizName, setBizName] = useState('');
  const [bizCity, setBizCity] = useState(state.city || 'London, NW1');
  const [bizMobile, setBizMobile] = useState('');
  const [appSmsPhone, setAppSmsPhone] = useState('');
  const [voiceStatus, setVoiceStatus] = useState('Listening... or tap a UK search:');

  useEffect(() => {
    setCityInput(state.city || 'London, NW1');
  }, [state.city]);

  const goToSearchPage = (term) => {
    const chosenCity = cityInput.trim() || 'London, NW1';
    const rad = state.radius || 10;
    setCity(chosenCity);
    setRadius(rad);
    navigate(
      `${ROUTES.SEARCH}?q=${encodeURIComponent(term || '')}&city=${encodeURIComponent(
        chosenCity
      )}&radius=${encodeURIComponent(rad)}`
    );
  };

  const openDirectoryModal = (term) => {
    setDirTerm((term || 'Gas Safe Plumbers').trim());
    setActiveModal({ type: 'directory' });
  };

  const openVoiceSearch = () => {
    setVoiceStatus('Listening... or tap a UK search:');
    setActiveModal({ type: 'voice' });
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-GB';
        rec.onresult = (ev) => {
          const text = ev.results[0][0].transcript;
          setSearchTerm(text);
          openDirectoryModal(text);
        };
        rec.onerror = () => {
          setVoiceStatus('Microphone unavailable — tap a quick UK search below:');
        };
        rec.start();
      } catch {
        // Speech recognition unavailable
      }
    }
  };

  const openBusinessModal = (mode) => {
    setBizCity(cityInput || 'London, NW1');
    setBizName('');
    setBizMobile('');
    setActiveModal({ type: 'business', mode });
  };

  const openDownloadAppModal = () => {
    setAppSmsPhone('');
    setActiveModal({ type: 'download' });
  };

  const openArticleModal = (title, imgSrc, source) => {
    setActiveModal({
      type: 'article',
      title,
      imgSrc,
      source: source || 'Localworkman UK Guide',
    });
  };

  const openInfoModal = (title, subtitle, body, showCareersCta = false) => {
    setActiveModal({ type: 'info', title, subtitle, body, showCareersCta });
  };

  const handleCitySelectFromFooter = (chosenCity) => {
    setCityInput(chosenCity);
    setCity(chosenCity);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Location updated to ${chosenCity}`);
  };

  const reviewsToDisplay = extraReviewsLoaded
    ? [...INITIAL_REVIEWS, ...EXTRA_REVIEWS]
    : INITIAL_REVIEWS;

  // Scored traders for directory modal
  const scoredDirectoryTraders = state.traders
    .filter((t) => t.distance <= (state.radius || 10))
    .map((t) => ({ ...t, ai: computeAIScore(t, state.radius || 10, dirTerm) }))
    .sort((a, b) => {
      if (dirSort === 'ai') return b.ai.pct - a.ai.pct;
      if (dirSort === 'distance') return a.distance - b.distance;
      return b.rating - a.rating;
    });

  const activePinTrader =
    scoredDirectoryTraders.find((t) => t.id === dirPin) ||
    scoredDirectoryTraders[0];
  const radiusScalePct = Math.min(86, 26 + ((state.radius || 10) / 50) * 60);

  return (
    <div className="lw-home-page">
      <div id="top" />

      <div className="lw-strip-banner">
        <span>
          Localworkman UK — Geospatial AI Matching, Live Quote Negotiation &amp; Klarna 0% APR Invoicing.
        </span>
        <Link to={ROUTES.PRICING} style={{ color: '#c4b5fd', fontWeight: 600 }}>
          UK Trades: £50/mo Flat Subscription (0% Commission) &rsaquo;
        </Link>
      </div>

      <HomepageHeader
        isScrolled={isScrolled}
        cityInputVal={cityInput}
        onCityInputChange={setCityInput}
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        onSearchSubmit={goToSearchPage}
        onOpenVoiceSearch={openVoiceSearch}
        onOpenDownloadApp={openDownloadAppModal}
        onOpenLogin={() => (currentUser ? navigate(portalPathFor(currentUser.role)) : setLoginOpen(true))}
        onOpenDirectoryModal={openDirectoryModal}
      />

      {/* FLOATING SIDE TABS & BACK TO TOP */}
      <div className="lw-float-box" aria-label="Quick Business Actions">
        <a
          href="#advertise"
          className="lw-float-tab lw-float-advertise"
          onClick={(e) => {
            e.preventDefault();
            openBusinessModal('Advertise');
          }}
        >
          Advertise
        </a>
        <a
          href="#free-listing"
          className="lw-float-tab lw-float-listing"
          onClick={(e) => {
            e.preventDefault();
            openBusinessModal('Free Listing');
          }}
        >
          Free Listing
        </a>
      </div>

      <button
        type="button"
        className={`lw-backtop ${showBackTop ? 'is-visible' : ''}`}
        aria-label="Go to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path d="M18 15l-6-6-6 6" />
        </svg>
      </button>

      <main className="lw-container">
        <h1
          style={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
            clip: 'rect(0,0,0,0)',
          }}
        >
          Localworkman UK — Trusted Local Tradespeople, Services &amp; Independent Businesses Across the United Kingdom
        </h1>

        <HeroCarousel onCategorySearch={goToSearchPage} />

        <CategoryIconsGrid
          onCategoryClick={goToSearchPage}
          onAllCategoriesClick={() => setActiveModal({ type: 'allCategories' })}
        />

        {/* 4 UK SERVICE SHOWCASE PANELS */}
        <section className="lw-showcase-grid" aria-label="Curated UK Services">
          {SHOWCASE_PANELS.map((panel) => (
            <div key={panel.title} className="lw-showcase-panel">
              <h2>{panel.title}</h2>
              <div className="lw-showcase-cards">
                {panel.cards.map((card) => (
                  <a
                    key={card.label}
                    href={`#${card.label.toLowerCase().replace(/\s+/g, '-')}`}
                    className="lw-showcase-card"
                    onClick={(e) => {
                      e.preventDefault();
                      goToSearchPage(card.label);
                    }}
                  >
                    <div className="lw-showcase-thumb">
                      <img src={card.img} alt={card.alt} />
                    </div>
                    <span>{card.label}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* TRENDING SEARCHES NEAR YOU */}
        <SliderSection
          title="Trending Searches Near You"
          badge="NEW"
          subtitle="Stay updated with the most requested UK trades and local services."
          ariaLabel="Trending Searches Near You"
        >
          {TRENDING_SEARCHES.map((item) => (
            <a
              key={item.title}
              href={`#${item.title.toLowerCase().replace(/\s+/g, '-')}`}
              className="lw-mini-card"
              onClick={(e) => {
                e.preventDefault();
                goToSearchPage(item.title);
              }}
            >
              <img src={item.img} alt={item.title} />
              <div className="lw-mini-body">
                <h3 className="lw-mini-title">{item.title}</h3>
                <span className="lw-mini-explore">Explore &rsaquo;</span>
              </div>
            </a>
          ))}
        </SliderSection>

        {/* EXPLORE TOP UK CITIES */}
        <SliderSection title="Explore Top UK Cities" badge="NEW" ariaLabel="Explore Top UK Cities">
          {TOP_UK_CITIES.map((city) => (
            <a
              key={city.title}
              href="#city"
              className="lw-mini-card"
              onClick={(e) => {
                e.preventDefault();
                handleCitySelectFromFooter(city.title);
              }}
            >
              <img src={city.img} alt={city.title} />
              <div className="lw-mini-body">
                <h3 className="lw-mini-title">{city.title}</h3>
                <span className="lw-mini-explore">Explore &rsaquo;</span>
              </div>
            </a>
          ))}
        </SliderSection>

        {/* POPULAR SEARCHES */}
        <SliderSection
          title="Popular Searches"
          boxed={false}
          ariaLabel="Popular Searches"
        >
          {POPULAR_SEARCHES.map((item) => (
            <div key={item.title} className="lw-pop-card">
              <img src={item.img} alt={item.title} />
              <div className="lw-pop-body">
                <h3>{item.title}</h3>
                <a
                  href="#enquire"
                  className="lw-enquire-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    goToSearchPage(item.title);
                  }}
                >
                  {item.cta}
                </a>
              </div>
            </div>
          ))}
        </SliderSection>

        {/* WINTER ESSENTIALS */}
        <SliderSection
          title="Winter Essentials"
          badge="SEASONAL"
          subtitle="Browse local British suppliers for cold-weather comfort and outdoor kit."
          ariaLabel="Winter Essentials"
        >
          {WINTER_ESSENTIALS.map((item) => (
            <a
              key={item.title}
              href={`#${item.title.toLowerCase().replace(/\s+/g, '-')}`}
              className="lw-mini-card"
              onClick={(e) => {
                e.preventDefault();
                goToSearchPage(item.title);
              }}
            >
              <img src={item.img} alt={item.title} />
              <div className="lw-mini-body">
                <h3 className="lw-mini-title">{item.title}</h3>
                <span className="lw-mini-explore">Explore &rsaquo;</span>
              </div>
            </a>
          ))}
        </SliderSection>

        {/* RECENT ACTIVITY */}
        <section className="lw-section-plain" aria-label="Recent UK Reviews">
          <div className="lw-sec-head">
            <h2 className="lw-sec-title">Recent Activity</h2>
          </div>
          <div className="lw-activity-grid">
            {reviewsToDisplay.map((rev) => (
              <article key={`${rev.biz}-${rev.user}`} className="lw-activity-card">
                <div className="lw-act-head">
                  <div className="lw-act-biz">
                    <h3>{rev.biz}</h3>
                    <p>{rev.loc}</p>
                  </div>
                  <a
                    href="#message"
                    className="lw-wa-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      openDirectoryModal(rev.biz);
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0B6E4F"
                      strokeWidth="2"
                    >
                      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.3A8.5 8.5 0 1 1 21 11.5z" />
                    </svg>
                    Message
                  </a>
                </div>
                <img className="lw-act-photo" src={rev.photo} alt={rev.biz} />
                <div className="lw-act-review">
                  <div className="lw-reviewer">
                    <img src={rev.avatar} alt={rev.user} />
                    <div>
                      <strong>{rev.user}</strong>
                      <span>Wrote a review</span>
                    </div>
                  </div>
                  <div className="lw-stars" aria-label="5 out of 5 stars">
                    &#9733;&#9733;&#9733;&#9733;&#9733;
                  </div>
                  <p className="lw-act-text">{rev.text}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="lw-loadmore-wrap">
            <button
              type="button"
              className="lw-loadmore-btn"
              onClick={() => {
                if (!extraReviewsLoaded) {
                  setExtraReviewsLoaded(true);
                  showToast('Loaded 3 more UK customer reviews');
                } else {
                  setExtraReviewsLoaded(false);
                }
              }}
            >
              {extraReviewsLoaded ? 'Show fewer reviews' : 'Load more reviews'}
            </button>
          </div>
        </section>

        {/* LOCALWORKMAN GUIDES */}
        <SliderSection
          title="Localworkman Guides"
          exploreLabel="Explore more"
          onExploreClick={() => goToSearchPage('Localworkman Guides')}
          boxed={false}
          ariaLabel="Localworkman Guides"
        >
          {GUIDES_CARDS.map((card) => (
            <a
              key={card.title}
              href="#guide"
              className="lw-editorial-card"
              onClick={(e) => {
                e.preventDefault();
                openArticleModal(card.title, card.img, 'Localworkman UK Guide');
              }}
            >
              <img src={card.img} alt={card.alt} />
              <div className="lw-editorial-body">
                <h3 className="lw-editorial-title">{card.title}</h3>
                <span className="lw-mini-explore">Explore</span>
              </div>
            </a>
          ))}
        </SliderSection>

        {/* RELATED ARTICLES */}
        <SliderSection
          title="Related Articles"
          exploreLabel="Explore more"
          onExploreClick={() => goToSearchPage('Related Articles')}
          boxed={false}
          ariaLabel="Related Articles"
        >
          {ARTICLES_CARDS.map((card) => (
            <a
              key={card.title}
              href="#article"
              className="lw-editorial-card"
              onClick={(e) => {
                e.preventDefault();
                openArticleModal(card.title, card.img, 'Localworkman UK Guide');
              }}
            >
              <img src={card.img} alt={card.alt} />
              <div className="lw-editorial-body">
                <h3 className="lw-editorial-title">{card.title}</h3>
                <span className="lw-mini-explore">Explore</span>
              </div>
            </a>
          ))}
        </SliderSection>

        {/* UK NEWS & INSIGHTS */}
        <SliderSection
          title="UK News & Insights"
          exploreLabel="Explore more"
          onExploreClick={() => goToSearchPage('UK News & Insights')}
          boxed={false}
          ariaLabel="UK Local Business News"
        >
          {NEWS_CARDS.map((card) => (
            <a
              key={card.title}
              href="#news"
              className="lw-editorial-card"
              onClick={(e) => {
                e.preventDefault();
                openArticleModal(card.title, card.img, card.source);
              }}
            >
              <img src={card.img} alt={card.alt} />
              <div className="lw-editorial-body">
                <h3 className="lw-editorial-title">{card.title}</h3>
                <div className="lw-news-foot">
                  <span>{card.source}</span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0F3C78"
                    strokeWidth="2"
                  >
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <path d="M8 9h8M8 13h8M8 17h5" />
                  </svg>
                </div>
              </div>
            </a>
          ))}
        </SliderSection>

        {/* DUAL-SIDED UK MARKETPLACE OVERVIEW & PORTALS */}
        <section
          className="lw-mkt-band"
          aria-label="Localworkman UK Portals and Pricing"
        >
          <div className="lw-mkt-head">
            <div>
              <h2>{dict.mktTitle}</h2>
              <p>{dict.mktSub}</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link
                to={ROUTES.SEARCH}
                className="lw-btn-navy"
                style={{ display: 'inline-flex', alignItems: 'center' }}
              >
                Try AI Map &amp; Quote Search
              </Link>
              <Link
                to={ROUTES.TRUST_SAFETY}
                className="lw-btn-outline-sm"
                style={{ display: 'inline-flex', alignItems: 'center' }}
              >
                Explore Trust &amp; Safety
              </Link>
            </div>
          </div>
          <div className="lw-mkt-grid">
            <div className="lw-mkt-card">
              <div>
                <span className="lw-mkt-badge free">{dict.custBadge}</span>
                <h3>{dict.custTitle}</h3>
                <div className="lw-mkt-price">
                  £0 <span>Free Access Forever</span>
                </div>
                <ul className="lw-mkt-list">
                  <li>GPS Postcode &amp; 1–50 Mile Radius AI Search</li>
                  <li>Transparent AI Match Score &amp; Interactive Map</li>
                  <li>Live Quote Negotiation Chat + Formal Price Lock</li>
                  <li>Klarna: Pay Now, Pay in 30 Days or Split in 3</li>
                  <li>Verified Review Gate + PDF/CSV Job Exports</li>
                </ul>
              </div>
              <Link
                to={ROUTES.SEARCH}
                className="lw-btn-navy"
                style={{
                  width: '100%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                Browse Vetted UK Trades
              </Link>
            </div>

            <div className="lw-mkt-card">
              <div>
                <span className="lw-mkt-badge trader">{dict.tradBadge}</span>
                <h3>{dict.tradTitle}</h3>
                <div className="lw-mkt-price">
                  £50<span>/month via Stripe</span>
                </div>
                <ul className="lw-mkt-list">
                  <li>0% Per-Lead Commission • Unlimited Homeowner Leads</li>
                  <li>5-Stage CRM Pipeline (Inquiry to Paid &amp; Closed)</li>
                  <li>Gas Safe, NICEIC &amp; FMB Digital Storefront + Radius</li>
                  <li>In-Chat Binding Quote Builder &amp; 1-Click Klarna Invoices</li>
                  <li>Automated Stripe VAT Receipts &amp; HMRC CSV/PDF Export</li>
                </ul>
              </div>
              <Link
                to={ROUTES.PRICING}
                className="lw-btn-crimson"
                style={{
                  width: '100%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                View £50/mo Flat Pricing
              </Link>
            </div>
          </div>
        </section>
      </main>

      <HomepageFooter
        onSearchCategory={goToSearchPage}
        onSelectCity={handleCitySelectFromFooter}
        onOpenDownloadApp={openDownloadAppModal}
        onOpenBusinessModal={openBusinessModal}
        onOpenInfoModal={(t, s, b) => openInfoModal(t, s, b, t.includes('Careers'))}
        onShowToast={showToast}
      />

      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />

      {/* Voice Search Modal */}
      <Modal
        isOpen={activeModal?.type === 'voice'}
        onClose={() => setActiveModal(null)}
        title="Voice Search"
        subtitle="Speak or select a popular UK search below"
      >
        <div className="lw-voice-ring">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </div>
        <div
          style={{
            textAlign: 'center',
            fontSize: '13px',
            color: '#4B5563',
            marginBottom: '14px',
          }}
        >
          {voiceStatus}
        </div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            justifyContent: 'center',
          }}
        >
          {[
            'Gas Safe Plumbers',
            'NICEIC Electricians',
            'MOT Garages near me',
            'Traditional Pubs',
          ].map((q) => (
            <button
              key={q}
              type="button"
              className="lw-btn-outline-sm"
              onClick={() => {
                setSearchTerm(q);
                openDirectoryModal(q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
      </Modal>

      {/* Download App Modal */}
      <Modal
        isOpen={activeModal?.type === 'download'}
        onClose={() => setActiveModal(null)}
        title="Get the Localworkman UK App"
        subtitle="Compare local trades, track quotes & message businesses across the UK"
      >
        <form
          style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}
          onSubmit={(e) => {
            e.preventDefault();
            setActiveModal(null);
            showToast('App download link sent via UK SMS!');
          }}
        >
          <input
            type="tel"
            required
            maxLength={14}
            value={appSmsPhone}
            onChange={(e) => setAppSmsPhone(e.target.value)}
            placeholder="Enter +44 Mobile Number"
            style={{
              flex: 1,
              height: '42px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '0 12px',
              fontSize: '13px',
            }}
          />
          <button
            type="submit"
            className="lw-btn-navy"
            style={{ height: '42px' }}
          >
            Send SMS Link
          </button>
        </form>
        <p style={{ margin: 0, fontSize: '12px', color: '#4B5563' }}>
          Available free for iOS and Android across the United Kingdom.
        </p>
      </Modal>

      {/* Advertise / Free Listing Modal */}
      <Modal
        isOpen={activeModal?.type === 'business'}
        onClose={() => setActiveModal(null)}
        title={
          activeModal?.mode === 'Advertise'
            ? 'Advertise Your UK Business'
            : 'Join Trader Portal (£50/month Flat • 0% Commission)'
        }
        subtitle={
          activeModal?.mode === 'Advertise'
            ? 'Reach local UK homeowners searching by postcode every day'
            : 'No pay-per-lead fees. Unlimited quotes, CRM & Klarna invoicing included.'
        }
      >
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          onSubmit={(e) => {
            e.preventDefault();
            const isAdv = activeModal?.mode === 'Advertise';
            showToast(
              isAdv
                ? 'Our UK advertising team will call you back!'
                : 'Listing request received — our UK team will verify your trade profile!'
            );
            setActiveModal(null);
          }}
        >
          <input
            type="text"
            required
            value={bizName}
            onChange={(e) => setBizName(e.target.value)}
            placeholder="Trading / Company Name (Ltd or Sole Trader)"
            style={{
              height: '42px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '0 12px',
              fontSize: '13px',
            }}
          />
          <input
            type="text"
            value={bizCity}
            onChange={(e) => setBizCity(e.target.value)}
            placeholder="UK Town / Postcode Coverage"
            style={{
              height: '42px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '0 12px',
              fontSize: '13px',
            }}
          />
          <input
            type="tel"
            required
            maxLength={14}
            value={bizMobile}
            onChange={(e) => setBizMobile(e.target.value)}
            placeholder="UK Phone (+44)"
            style={{
              height: '42px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              padding: '0 12px',
              fontSize: '13px',
            }}
          />
          <button
            type="submit"
            className={
              activeModal?.mode === 'Advertise' ? 'lw-btn-crimson' : 'lw-btn-navy'
            }
            style={{ height: '42px', fontSize: '14px' }}
          >
            {activeModal?.mode === 'Advertise'
              ? 'Request UK Ad Callback'
              : 'Continue to Trader CRM Portal (£50/mo)'}
          </button>
        </form>
      </Modal>

      {/* All Categories Modal */}
      <Modal
        isOpen={activeModal?.type === 'allCategories'}
        onClose={() => setActiveModal(null)}
        title="All UK Categories"
        subtitle={`Browse trusted trades & services in ${cityInput || 'London'}`}
        size="wide"
      >
        {Object.entries(FOOTER_CATEGORY_TABS).map(([group, items]) => (
          <div key={group} style={{ marginBottom: '14px' }}>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: '#0F3C78',
                marginBottom: '6px',
              }}
            >
              {group}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {items.map((it) => (
                <button
                  key={it}
                  type="button"
                  className="lw-btn-outline-sm"
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                  onClick={() => openDirectoryModal(it)}
                >
                  {it}
                </button>
              ))}
            </div>
          </div>
        ))}
      </Modal>

      {/* Editorial Article Modal */}
      <Modal
        isOpen={activeModal?.type === 'article'}
        onClose={() => setActiveModal(null)}
        title={activeModal?.title}
        subtitle={activeModal?.source}
        size="wide"
      >
        {activeModal?.imgSrc && (
          <img
            src={activeModal.imgSrc}
            alt={activeModal.title}
            style={{
              width: '100%',
              maxHeight: '240px',
              objectFit: 'cover',
              borderRadius: '10px',
              marginBottom: '14px',
            }}
          />
        )}
        <p
          style={{
            margin: '0 0 14px',
            fontSize: '13.5px',
            lineHeight: 1.65,
            color: '#374151',
          }}
        >
          {activeModal?.title}. Compare typical UK labour &amp; material rates in GBP (£), check accreditations (Gas Safe, NICEIC, FMB, BAR), and connect with vetted professionals near your postcode.
        </p>
        <button
          type="button"
          className="lw-btn-navy"
          onClick={() => openDirectoryModal('Plumbers & Builders')}
        >
          Find Local Professionals &rsaquo;
        </button>
      </Modal>

      {/* Legal / Info Modal */}
      <Modal
        isOpen={activeModal?.type === 'info'}
        onClose={() => setActiveModal(null)}
        title={activeModal?.title}
        subtitle={activeModal?.subtitle}
      >
        <p style={{ fontSize: '13px', lineHeight: 1.6, color: '#374151' }}>
          {activeModal?.body}
        </p>
        {activeModal?.showCareersCta && (
          <button
            type="button"
            className="lw-btn-navy"
            onClick={() => {
              setActiveModal(null);
              showToast('Careers alert saved');
            }}
          >
            Register Interest
          </button>
        )}
      </Modal>

      {/* Quick AI-Ranked Directory Modal */}
      <Modal
        isOpen={activeModal?.type === 'directory'}
        onClose={() => setActiveModal(null)}
        title={`${dirTerm} near ${cityInput || 'London, NW1'}`}
        subtitle={`AI-Ranked UK Trades within ${state.radius} mile${
          state.radius > 1 ? 's' : ''
        } • Geospatial List & Interactive Postcode Map`}
        size="xl"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            paddingBottom: '12px',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <div
            style={{
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className={`lw-ws-tab ${dirView === 'list' ? 'is-active' : ''}`}
              onClick={() => setDirView('list')}
            >
              List View ({scoredDirectoryTraders.length})
            </button>
            <button
              type="button"
              className={`lw-ws-tab ${dirView === 'map' ? 'is-active' : ''}`}
              onClick={() => setDirView('map')}
            >
              Interactive Map View
            </button>
            <select
              value={state.radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              style={{
                height: '34px',
                border: '1px solid #cbd5e1',
                borderRadius: '7px',
                padding: '0 10px',
                fontSize: '12.5px',
                color: '#0F3C78',
                fontWeight: 600,
                background: '#ffffff',
              }}
            >
              {[1, 3, 5, 10, 25, 50].map((r) => (
                <option key={r} value={r}>
                  Radius: {r} mile{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>
            <select
              value={dirSort}
              onChange={(e) => setDirSort(e.target.value)}
              style={{
                height: '34px',
                border: '1px solid #cbd5e1',
                borderRadius: '7px',
                padding: '0 10px',
                fontSize: '12.5px',
                background: '#ffffff',
              }}
            >
              <option value="ai">Sort: AI Match Score %</option>
              <option value="distance">Sort: Nearest Distance</option>
              <option value="rating">Sort: Highest Rating</option>
            </select>
          </div>
          <span style={{ fontSize: '12px', color: '#0B6E4F', fontWeight: 600 }}>
            &#10003; 100% Free Customer Search • GBP (£)
          </span>
        </div>

        {!scoredDirectoryTraders.length ? (
          <div style={{ padding: '26px', textAlign: 'center', color: '#475569' }}>
            No vetted traders within {state.radius} mile(s). Expand the radius filter to 10–50 miles to include regional UK specialists.
          </div>
        ) : dirView === 'list' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
            {scoredDirectoryTraders.map((b, idx) => (
              <div
                key={b.id}
                style={{
                  border: idx === 0 && dirSort === 'ai' ? '2px solid #533afd' : '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '14px',
                  flexWrap: 'wrap',
                  background: idx === 0 && dirSort === 'ai' ? 'linear-gradient(180deg, #faf9ff 0%, #ffffff 100%)' : '#ffffff',
                }}
              >
                <div style={{ flex: 1, minWidth: '250px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    {idx === 0 && dirSort === 'ai' ? (
                      <span className="lw-badge sch" style={{ background: '#0F3C78', color: '#ffffff' }}>
                        AI RECOMMENDED MATCH &bull; {b.ai.pct}% Match
                      </span>
                    ) : (
                      <span className="lw-badge sch">{b.ai.pct}% AI Match</span>
                    )}
                    <strong style={{ fontSize: '15.5px', color: '#111827' }}>{b.name}</strong>
                    <span className="lw-badge paid">{b.cert}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap', fontSize: '12.5px' }}>
                    <span style={{ background: '#0e6245', color: '#ffffff', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                      {b.rating.toFixed(2)} &#9733;
                    </span>
                    <span style={{ color: '#4B5563' }}>({b.reviews} verified reviews)</span>
                    <span style={{ color: '#0F3C78', fontWeight: 600 }}>| {b.distance} miles away</span>
                    <span style={{ color: '#b45309', fontWeight: 600 }}>| &#9889; Avg Reply: {b.avgReplyMins} mins</span>
                    <span style={{ color: '#0B6E4F', fontWeight: 700 }}>| Call-out: {b.callout}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                    <span className="lw-badge new">Rating R<sub>B</sub> (30%): {b.ai.rb}%</span>
                    <span className="lw-badge new">Semantic S<sub>NLP</sub> (25%): {b.ai.snlp}%</span>
                    <span className="lw-badge new">Speed C (20%): {b.ai.cspeed}%</span>
                    <span className="lw-badge new">Reliability J (15%): {b.ai.jrel}%</span>
                    <span className="lw-badge new">Proximity P (10%): {b.ai.pgeo}%</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', minWidth: '165px' }}>
                  <button
                    type="button"
                    className="lw-btn-crimson"
                    onClick={() => {
                      setActiveModal(null);
                      navigate(`${ROUTES.TRADER_PROFILE}?id=${b.id}`);
                    }}
                  >
                    Request Live Quote
                  </button>
                  <button
                    type="button"
                    className="lw-btn-navy"
                    onClick={() => {
                      setActiveModal(null);
                      navigate(`${ROUTES.TRADER_PROFILE}?id=${b.id}`);
                    }}
                  >
                    View Full Profile
                  </button>
                  <button
                    type="button"
                    className="lw-btn-outline-sm"
                    onClick={() => {
                      setRevealedPhones((prev) => ({ ...prev, [b.id]: true }));
                      showToast(`UK Phone revealed: ${b.phone}`);
                    }}
                  >
                    {revealedPhones[b.id] ? b.phone : 'Show UK Phone'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="map-split" style={{ marginTop: '14px' }}>
            <div className="uk-map" style={{ minHeight: '380px' }} aria-label="UK Geospatial Postcode Map">
              <svg
                viewBox="0 0 600 360"
                width="100%"
                height="100%"
                style={{ display: 'block', position: 'absolute', inset: 0 }}
                aria-hidden="true"
              >
                <defs>
                  <pattern id="ukGridModal" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#d5e3f0" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="600" height="360" fill="#e8f1f8" />
                <rect width="600" height="360" fill="url(#ukGridModal)" />
                <path d="M0 245 Q 160 205, 310 232 T 600 212" fill="none" stroke="#93c5fd" strokeWidth="18" strokeLinecap="round" />
                <circle cx="300" cy="180" r={radiusScalePct * 1.9} fill="rgba(15,60,120,0.09)" stroke="#0F3C78" strokeWidth="2" strokeDasharray="6 5" />
                <circle cx="300" cy="180" r="8" fill="#0F3C78" stroke="#ffffff" strokeWidth="3" />
                <text x="312" y="184" fontSize="12" fontWeight="700" fill="#0F3C78">
                  You ({cityInput || 'London, NW1'})
                </text>
              </svg>
              {scoredDirectoryTraders.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className={`map-pin ${i === 0 ? 'is-best' : ''} ${
                    activePinTrader?.id === t.id ? 'is-selected' : ''
                  }`}
                  style={{ left: `${t.x}%`, top: `${t.y}%` }}
                  onClick={() => setDirPin(t.id)}
                >
                  {i === 0 ? 'AI #1 ' : ''}
                  {t.callout}
                </button>
              ))}
            </div>
            {activePinTrader && (
              <div className="lw-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <span className="lw-badge sch" style={{ marginBottom: '8px' }}>{activePinTrader.ai.pct}% AI Match Score</span>
                  <h3 style={{ margin: '0 0 4px', fontSize: '17px' }}>{activePinTrader.name}</h3>
                  <div style={{ fontSize: '12.5px', color: '#475569', marginBottom: '10px' }}>
                    {activePinTrader.area} &bull; {activePinTrader.distance} miles away
                  </div>
                  <p style={{ margin: 0, fontSize: '12.5px', color: '#334155', lineHeight: 1.5 }}>
                    Verified badge: <strong>{activePinTrader.cert}</strong>. Instant fixed-price quote proposals supported with Klarna Pay in 30 Days or 3 interest-free monthly splits.
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="button"
                    className="lw-btn-crimson"
                    onClick={() => {
                      setActiveModal(null);
                      navigate(`${ROUTES.TRADER_PROFILE}?id=${activePinTrader.id}`);
                    }}
                  >
                    Request Live Quote
                  </button>
                  <button
                    type="button"
                    className="lw-btn-outline-sm"
                    onClick={() => {
                      setActiveModal(null);
                      navigate(`${ROUTES.TRADER_PROFILE}?id=${activePinTrader.id}`);
                    }}
                  >
                    Inspect Accreditations
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
