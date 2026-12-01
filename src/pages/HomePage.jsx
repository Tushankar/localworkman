import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import CategoryIconsGrid from '../components/CategoryIconsGrid';
import HeroCarousel from '../components/HeroCarousel';
import HomepageFooter from '../components/HomepageFooter';
import HomepageHeader from '../components/HomepageHeader';
import LoginModal from '../components/LoginModal';
import {
  HomeEditorialSliders,
  HomeMidSliders,
} from '../components/home/HomeDiscoverySliders';
import HomeModals from '../components/home/HomeModals';
import HomeOverviewSection from '../components/home/HomeOverviewSection';
import HomeShowcaseGrid from '../components/home/HomeShowcaseGrid';
import RecentActivitySection from '../components/home/RecentActivitySection';
import { ROUTES } from '../constants/routes';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';
import { useScrollState } from '../hooks/useScrollState';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    state,
    dict,
    setCity,
    setRadius,
    showToast,
    currentUser,
    myNotifications,
    myJobs,
  } = useMarketplace();
  const home = currentUser ? portalPathFor(currentUser.role) : null;
  const unreadCount = myNotifications.filter((n) => !n.read).length;
  const openJobs = myJobs.filter(
    (j) => !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage)
  ).length;
  const { isScrolled, showBackTop } = useScrollState(90, 360);

  const [cityInput, setCityInput] = useState(state.city || 'London, NW1');
  const [searchTerm, setSearchTerm] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);
  // /login redirects here with ?signin=1 (plus optional next and method).
  const [params, setParams] = useSearchParams();
  const signinRequested = params.get('signin') === '1';
  useEffect(() => {
    if (signinRequested) setLoginOpen(true);
  }, [signinRequested]);
  const closeLogin = () => {
    setLoginOpen(false);
    if (params.has('signin')) {
      const rest = new URLSearchParams(params);
      ['signin', 'next', 'method'].forEach((k) => rest.delete(k));
      setParams(rest, { replace: true });
    }
  };
  const [activeModal, setActiveModal] = useState(null);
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
          setActiveModal(null);
          goToSearchPage(text);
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

  const handleCitySelect = (chosenCity) => {
    setCityInput(chosenCity);
    setCity(chosenCity);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Location updated to ${chosenCity}`);
  };

  return (
    <div className="lw-home-page">
      <div id="top" />

      <div className="lw-strip-banner">
        {currentUser ? (
          <>
            <span>
              Welcome back, {currentUser.name.split(' ')[0]}.{' '}
              {currentUser.role === 'admin'
                ? `${unreadCount} admin update${unreadCount === 1 ? '' : 's'} waiting.`
                : `${openJobs} open job${openJobs === 1 ? '' : 's'}, ${unreadCount} unread update${unreadCount === 1 ? '' : 's'}.`}
            </span>
            <Link to={currentUser.role === 'trader' ? '/trader/leads' : home}>
              {currentUser.role === 'trader'
                ? 'Open my CRM'
                : currentUser.role === 'admin'
                  ? 'Open admin panel'
                  : 'Go to my jobs'}
            </Link>
          </>
        ) : (
          <>
            <span>Free for customers. Traders pay a flat £50 a month with no lead fees.</span>
            <Link to="/signup?role=trader">Join as a trader</Link>
          </>
        )}
      </div>

      <HomepageHeader
        isScrolled={isScrolled}
        cityInputVal={cityInput}
        onCityInputChange={setCityInput}
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        onSearchSubmit={goToSearchPage}
        onOpenVoiceSearch={openVoiceSearch}
        onOpenDownloadApp={() => setActiveModal({ type: 'download' })}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <div className="lw-float-box" aria-label="Quick Business Actions">
        <a
          href="#advertise"
          className="lw-float-tab lw-float-advertise"
          onClick={(e) => {
            e.preventDefault();
            navigate('/advertise');
          }}
        >
          Advertise
        </a>
        <a
          href="#free-listing"
          className="lw-float-tab lw-float-listing"
          onClick={(e) => {
            e.preventDefault();
            setActiveModal({ type: 'business', mode: 'Free Listing' });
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M18 15l-6-6-6 6" />
        </svg>
      </button>

      <main className="lw-container">
        <h1 className="visually-hidden">
          Localworkman UK — Trusted Local Tradespeople, Services &amp; Independent Businesses Across the United Kingdom
        </h1>

        <HeroCarousel onCategorySearch={goToSearchPage} />

        <CategoryIconsGrid
          onCategoryClick={goToSearchPage}
          onAllCategoriesClick={() => setActiveModal({ type: 'allCategories' })}
        />

        <HomeShowcaseGrid onSearch={goToSearchPage} />

        <HomeMidSliders onSearch={goToSearchPage} onSelectCity={handleCitySelect} />

        <RecentActivitySection
          onMessageTrader={goToSearchPage}
          onShowToast={showToast}
        />

        <HomeEditorialSliders />

        <HomeOverviewSection dict={dict} currentUser={currentUser} />
      </main>

      <HomepageFooter
        onSearchCategory={goToSearchPage}
        onSelectCity={handleCitySelect}
        onOpenDownloadApp={() => setActiveModal({ type: 'download' })}
        onOpenBusinessModal={(mode) => setActiveModal({ type: 'business', mode })}
        onOpenInfoModal={(title, subtitle, body) =>
          setActiveModal({
            type: 'info',
            title,
            subtitle,
            body,
            showCareersCta: title.includes('Careers'),
          })
        }
        onShowToast={showToast}
      />

      {loginOpen && (
        <LoginModal
          isOpen={loginOpen}
          onClose={closeLogin}
          next={params.get('next')}
          initialMethod={params.get('method')}
        />
      )}

      <HomeModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        voiceStatus={voiceStatus}
        cityInput={cityInput}
        onSelectVoiceTerm={setSearchTerm}
        onSearch={(term) => {
          setActiveModal(null);
          goToSearchPage(term);
        }}
        onShowToast={showToast}
      />
    </div>
  );
}
