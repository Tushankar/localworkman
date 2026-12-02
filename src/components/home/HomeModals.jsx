import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { useSearchPath } from '../../hooks/useSearchPath';
import { groupCategories } from '../../services/categoryService';
import Modal from '../Modal';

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
              className="lw-btn-outline-sm"
              onClick={() => {
                onSelectVoiceTerm(q);
                onSearch(q);
              }}
            >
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
      <Modal
        isOpen
        onClose={onClose}
        title="All UK Categories"
        subtitle={`Browse trusted trades & services in ${cityInput || 'London'}`}
        size="wide"
      >
        <AllCategoriesList onPick={onClose} />
      </Modal>
    );
  }

  return null;
}

// Every live category from Admin > Categories, grouped, as real search links
function AllCategoriesList({ onPick }) {
  const { rawState } = useMarketplace();
  const toSearch = useSearchPath();
  return groupCategories(rawState).map(({ group, categories }) => (
    <div key={group.id} style={{ marginBottom: '14px' }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--lw-navy)', margin: '0 0 6px' }}>{group.name}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {categories.map((cat) => (
          <Link key={cat.id} to={toSearch(cat.name)} className="lw-btn-outline-sm" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={onPick}>
            {cat.name}
          </Link>
        ))}
      </div>
    </div>
  ));
}
