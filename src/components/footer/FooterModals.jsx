import { useState } from 'react';
import Modal from '../Modal';

const inputStyle = {
  height: '42px',
  border: '1px solid var(--color-rule-strong)',
  borderRadius: '6px',
  padding: '0 12px',
  fontSize: '13px',
};

/** Footer pop-ups for pages other than the homepage (which has its own). */
export default function FooterModals({ footerModal, onClose, onNotify }) {
  const [appSmsPhone, setAppSmsPhone] = useState('');

  if (footerModal?.type !== 'download') return null;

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
          aria-label="UK mobile number"
          style={{ ...inputStyle, flex: 1 }}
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
