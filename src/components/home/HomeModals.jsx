import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FOOTER_CATEGORY_TABS } from '../../constants/homepageData';
import Modal from '../Modal';

const modalInputStyle = {
  height: '42px',
  border: '1px solid #cbd5e1',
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
        <div style={{ textAlign: 'center', fontSize: '13px', color: '#4B5563', marginBottom: '14px' }}>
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
        <p style={{ margin: 0, fontSize: '12px', color: '#4B5563' }}>
          Until then, everything works in your browser on any phone.
        </p>
      </Modal>
    );
  }

  if (activeModal.type === 'business') {
    const isAdv = activeModal.mode === 'Advertise';
    return (
      <Modal
        isOpen
        onClose={onClose}
        title={
          isAdv
            ? 'Advertise Your UK Business'
            : 'Join Trader Portal (£50/month Flat • 0% Commission)'
        }
        subtitle={
          isAdv
            ? 'Reach local UK homeowners searching by postcode every day'
            : 'No pay-per-lead fees. Unlimited quotes, CRM & Klarna invoicing included.'
        }
      >
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
            if (isAdv) {
              onShowToast('Thanks. Our advertising team will call you back within one working day.');
              return;
            }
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
            placeholder="Trading / Company Name (Ltd or Sole Trader)"
            style={modalInputStyle}
          />
          <input
            type="text"
            value={bizCity}
            onChange={(e) => setBizCity(e.target.value)}
            placeholder="Base postcode, like NW1 7HU"
            style={modalInputStyle}
          />
          <input
            type="tel"
            required
            maxLength={14}
            value={bizMobile}
            onChange={(e) => setBizMobile(e.target.value)}
            placeholder="UK Phone (+44)"
            style={modalInputStyle}
          />
          <button
            type="submit"
            className={isAdv ? 'lw-btn-crimson' : 'lw-btn-navy'}
            style={{ height: '42px', fontSize: '14px' }}
          >
            {isAdv ? 'Request UK Ad Callback' : 'Continue to trader sign-up'}
          </button>
        </form>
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
        {Object.entries(FOOTER_CATEGORY_TABS).map(([group, items]) => (
          <div key={group} style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F3C78', marginBottom: '6px' }}>
              {group}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {items.map((it) => (
                <button
                  key={it}
                  type="button"
                  className="lw-btn-outline-sm"
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                  onClick={() => onSearch(it)}
                >
                  {it}
                </button>
              ))}
            </div>
          </div>
        ))}
      </Modal>
    );
  }

  if (activeModal.type === 'article') {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title={activeModal.title}
        subtitle={activeModal.source}
        size="wide"
      >
        {activeModal.imgSrc && (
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
        <p style={{ margin: '0 0 14px', fontSize: '13.5px', lineHeight: 1.65, color: '#374151' }}>
          {activeModal.title}. Compare typical UK labour &amp; material rates in GBP (£), check accreditations (Gas Safe, NICEIC, FMB, BAR), and connect with vetted professionals near your postcode.
        </p>
        <button
          type="button"
          className="lw-btn-navy"
          onClick={() => onSearch('Plumbers & Builders')}
        >
          Find Local Professionals &rsaquo;
        </button>
      </Modal>
    );
  }

  if (activeModal.type === 'info') {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title={activeModal.title}
        subtitle={activeModal.subtitle}
      >
        <p style={{ fontSize: '13px', lineHeight: 1.6, color: '#374151' }}>
          {activeModal.body}
        </p>
        {activeModal.showCareersCta && (
          <button
            type="button"
            className="lw-btn-navy"
            onClick={() => {
              onClose();
              onShowToast('Careers alert saved');
            }}
          >
            Register Interest
          </button>
        )}
      </Modal>
    );
  }

  return null;
}
