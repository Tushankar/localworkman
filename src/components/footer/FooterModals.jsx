import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../Modal';

const inputStyle = {
  height: '42px',
  border: '1px solid #cbd5e1',
  borderRadius: '6px',
  padding: '0 12px',
  fontSize: '13px',
};

export default function FooterModals({ footerModal, onClose, defaultCity, onNotify }) {
  const navigate = useNavigate();
  const [appSmsPhone, setAppSmsPhone] = useState('');
  const [bizName, setBizName] = useState('');
  const [bizCity, setBizCity] = useState(defaultCity || 'London, NW1');
  const [bizMobile, setBizMobile] = useState('');

  if (!footerModal) return null;

  if (footerModal.type === 'download') {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title="Get the Localworkman UK App"
        subtitle="Compare local trades, track quotes & message businesses across the UK"
      >
        <form
          style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}
          onSubmit={(e) => {
            e.preventDefault();
            setAppSmsPhone('');
            onClose();
            // API handoff: POST /app/notify-me
            onNotify('Thanks. We will text you when the app launches.');
          }}
        >
          <input
            type="tel"
            required
            maxLength={14}
            value={appSmsPhone}
            onChange={(e) => setAppSmsPhone(e.target.value)}
            placeholder="Enter +44 Mobile Number"
            style={{ ...inputStyle, flex: 1 }}
          />
          <button type="submit" className="lw-btn-navy" style={{ height: '42px' }}>
            Notify me
          </button>
        </form>
        <p style={{ margin: 0, fontSize: '12px', color: '#4B5563' }}>
          Available free for iOS and Android across the United Kingdom.
        </p>
      </Modal>
    );
  }

  if (footerModal.type === 'business') {
    const isAdv = footerModal.mode === 'Advertise';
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
              onNotify('Thanks. Our advertising team will call you back within one working day.');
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
            style={inputStyle}
          />
          <input
            type="text"
            value={bizCity}
            onChange={(e) => setBizCity(e.target.value)}
            placeholder="Base postcode, like NW1 7HU"
            style={inputStyle}
          />
          <input
            type="tel"
            required
            maxLength={14}
            value={bizMobile}
            onChange={(e) => setBizMobile(e.target.value)}
            placeholder="UK Phone (+44)"
            style={inputStyle}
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

  if (footerModal.type === 'info') {
    return (
      <Modal
        isOpen
        onClose={onClose}
        title={footerModal.title}
        subtitle={footerModal.subtitle}
      >
        <p style={{ fontSize: '13px', lineHeight: 1.6, color: '#374151', margin: 0 }}>
          {footerModal.body}
        </p>
      </Modal>
    );
  }

  return null;
}
