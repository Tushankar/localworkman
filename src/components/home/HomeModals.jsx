import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { SearchIcon } from '../Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { useSearchPath } from '../../hooks/useSearchPath';
import { groupCategories } from '../../services/categoryService';
import Modal from '../Modal';
import CategoryGlyph, { GroupGlyph } from '../CategoryGlyph';

const modalInputStyle = {
  height: '42px',
  border: '1px solid var(--color-rule-strong)',
  borderRadius: '6px',
  padding: '0 12px',
  fontSize: '13px',
};

export default function HomeModals({
  activeModal,
  onClose,
  voiceStatus,
  cityInput,
  onSelectVoiceTerm,
  onSearch,
  onShowToast,
}) {
  const navigate = useNavigate();
  const [bizName, setBizName] = useState('');
  const [bizCity, setBizCity] = useState(cityInput || 'London, NW1');
  const [bizMobile, setBizMobile] = useState('');
  const [appSmsPhone, setAppSmsPhone] = useState('');

  if (!activeModal) return null;

  if (activeModal.type === 'voice') {
    return (
      <Modal
        isOpen
        onClose={onClose}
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
            aria-hidden="true"
          >
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
        </div>
        <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--color-ink-2)', marginBottom: '14px' }}>
          {voiceStatus}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
          {[
            'Gas Safe Plumbers',
            'NICEIC Electricians',
            'MOT Garages near me',
            'Traditional Pubs',
          ].map((q) => (
            <button
              key={q}
              type="button"
              className="lw-btn-outline-sm lw-has-glyph"
              onClick={() => {
                onSelectVoiceTerm(q);
                onSearch(q);
              }}
            >
              <CategoryGlyph name={q} size={15} />
              {q}
            </button>
          ))}
        </div>
      </Modal>
    );
  }

  if (activeModal.type === 'download') {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="The Local Workman app is coming"
        subtitle="Leave your mobile number and we will text you a download link when it launches."
      >
        <form
          style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}
          onSubmit={(e) => {
            e.preventDefault();
            setAppSmsPhone('');
            onClose();
            // API handoff: POST /app/notify-me
            onShowToast('Thanks. We will text you when the app launches.');
          }}
        >
          <input
            type="tel"
            required
            maxLength={14}
            value={appSmsPhone}
            onChange={(e) => setAppSmsPhone(e.target.value)}
            placeholder="Enter +44 Mobile Number"
            style={{ ...modalInputStyle, flex: 1 }}
          />
          <button type="submit" className="lw-btn-navy" style={{ height: '42px' }}>
            Notify me
          </button>
        </form>
        <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-ink-2)' }}>
          Until then, everything works in your browser on any phone.
        </p>
      </Modal>
    );
  }

  // Homepage "Free Listing" tab: quick start for trader sign-up (details carry over)
  if (activeModal.type === 'business') {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="List your business on Local Workman"
        subtitle="Flat £50 a month for unlimited enquiries. No lead fees or commission."
      >
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
            const q = new URLSearchParams({
              role: 'trader',
              businessName: bizName,
              postcode: bizCity,
              phone: bizMobile,
            });
            navigate(`/signup?${q.toString()}`);
          }}
        >
          <input
            type="text"
            required
            value={bizName}
            onChange={(e) => setBizName(e.target.value)}
            placeholder="Trading or company name"
            aria-label="Trading or company name"
            style={modalInputStyle}
          />
          <input
            type="text"
            value={bizCity}
            onChange={(e) => setBizCity(e.target.value)}
            placeholder="Base postcode, like NW1 7HU"
            aria-label="Base postcode"
            style={modalInputStyle}
          />
          <input
            type="tel"
            required
            maxLength={14}
            value={bizMobile}
            onChange={(e) => setBizMobile(e.target.value)}
            placeholder="UK phone number"
            aria-label="UK phone number"
            style={modalInputStyle}
          />
          <button type="submit" className="lw-btn-navy" style={{ height: '42px', fontSize: '14px' }}>
            Continue to trader sign-up
          </button>
        </form>
        <p style={{ margin: '12px 0 0', fontSize: '12px', color: 'var(--color-ink-2)' }}>
          Looking for featured placement or a brand campaign?{' '}
          <Link to="/advertise" onClick={onClose} style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
            See advertising options
          </Link>
        </p>
      </Modal>
    );
  }

  if (activeModal.type === 'allCategories') {
    return (
      <Modal isOpen onClose={onClose} ariaLabel="All UK Categories" dialogStyle={ALLCATS_DIALOG}>
        <AllCategoriesBrowser city={cityInput || 'London'} onPick={onClose} />
      </Modal>
    );
  }

  return null;
}

// The dialog draws its own header (title + search), so it drops the default padding
// and lets the rail and panel scroll on their own.
const ALLCATS_DIALOG = {
  width: '1040px',
  height: 'min(780px, calc(100vh - 76px))',
  padding: 0,
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
};

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Every live category from Admin > Categories: groups down the left, the chosen
// group's categories on the right, and a search across names and sub-services.
function AllCategoriesBrowser({ city, onPick }) {
  const { rawState } = useMarketplace();
  const toSearch = useSearchPath();
  const groups = useMemo(() => groupCategories(rawState), [rawState]);
  const total = groups.reduce((n, g) => n + g.categories.length, 0);
  const [activeId, setActiveId] = useState(null);
  const [q, setQ] = useState('');

  const term = q.trim().toLowerCase();
  const active = groups.find((g) => g.group.id === activeId) || groups[0];
  const results = useMemo(() => {
    if (!term) return [];
    return groups.flatMap(({ group, categories }) => {
      const groupHit = group.name.toLowerCase().includes(term);
      return categories
        .filter((c) => groupHit || [c.name, ...(c.subServices || [])].some((s) => s.toLowerCase().includes(term)))
        .map((cat) => ({ cat, group }));
    });
  }, [groups, term]);
  const groupsHit = new Set(results.map((r) => r.group.id)).size;

  if (!active) return null;

  return (
    <div className="lw-allcats">
      <div className="lw-allcats-top">
        <div className="lw-allcats-titles">
          <h2 className="lw-allcats-title">All UK Categories</h2>
          <p className="lw-allcats-sub">
            Browse {total} trusted trades &amp; services in {city}
          </p>
        </div>
        <label className="lw-allcats-search">
          <SearchIcon size={17} />
          <span className="visually-hidden">Search categories</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search all ${total} categories`}
            autoComplete="off"
          />
          {q && (
            <button type="button" className="lw-allcats-clear" onClick={() => setQ('')}>
              Clear
            </button>
          )}
        </label>
      </div>

      <div className="lw-allcats-body">
        <nav className="lw-allcats-rail" aria-label="Category groups">
          {groups.map(({ group, categories }) => {
            const on = !term && group.id === active.group.id;
            return (
              <button
                key={group.id}
                type="button"
                className={`lw-allcats-railbtn ${on ? 'is-active' : ''}`}
                aria-current={on ? 'true' : undefined}
                onClick={() => {
                  setActiveId(group.id);
                  setQ('');
                }}
              >
                <GroupGlyph group={group} size={16} />
                <span className="lw-allcats-railname">{group.name}</span>
                <span className="lw-allcats-count">{categories.length}</span>
              </button>
            );
          })}
        </nav>

        <div className="lw-allcats-panel">
          {term ? (
            <>
              <div className="lw-allcats-panelhead">
                <div>
                  <h3>Results for “{q.trim()}”</h3>
                  <p aria-live="polite">
                    {plural(results.length, 'match', 'matches')} across {plural(groupsHit, 'group', 'groups')}
                  </p>
                </div>
              </div>
              {results.length > 0 ? (
                <ul className="lw-allcats-grid">
                  {results.map(({ cat, group }) => (
                    <li key={cat.id}>
                      <Link to={toSearch(cat.name)} className="lw-allcats-item has-meta" title={cat.name} onClick={onPick}>
                        <CategoryGlyph name={cat.name} groupIcon={group.icon} size={16} />
                        <span className="lw-allcats-itemtext">
                          <span>{cat.name}</span>
                          <span className="lw-allcats-itemmeta">{group.name}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="lw-allcats-empty">
                  <strong>No categories match “{q.trim()}”</strong>
                  <p>Try a shorter word, like “plumb” or “garden”.</p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="lw-allcats-panelhead">
                <span className="lw-allcats-mark">
                  <GroupGlyph group={active.group} size={20} />
                </span>
                <div>
                  <h3>{active.group.name}</h3>
                  <p>
                    {plural(active.categories.length, 'category', 'categories')} near {city}
                  </p>
                </div>
              </div>
              <ul className="lw-allcats-grid">
                {active.categories.map((cat) => (
                  <li key={cat.id}>
                    <Link to={toSearch(cat.name)} className="lw-allcats-item" title={cat.name} onClick={onPick}>
                      <CategoryGlyph name={cat.name} groupIcon={active.group.icon} size={16} />
                      <span className="lw-allcats-itemtext">
                        <span>{cat.name}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="lw-allcats-foot">
            <p>Can’t find your trade? Describe the job and we’ll match you with local pros.</p>
            <Link to={ROUTES.REQUEST_QUOTE} className="lw-allcats-cta" onClick={onPick}>
              Request a quote
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
