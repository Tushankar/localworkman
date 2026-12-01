import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logoImg from '../assets/localworkman-logo.png';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';

export default function LoginModal({ isOpen, onClose }) {
  const { login, loginWithPhone, showToast } = useMarketplace();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('customer');
  const [authMode, setAuthMode] = useState('sms');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [agree, setAgree] = useState(true);
  const [otpStep, setOtpStep] = useState(false);
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const enterPortal = (user) => {
    showToast(`Signed in as ${user.name}`);
    setError('');
    onClose();
    navigate(portalPathFor(user.role));
  };

  const handleEmailSubmit = () => {
    const trimmed = email.trim();
    if (!trimmed.includes('@')) {
      setError('Enter the email you signed up with, like name@example.co.uk.');
      return;
    }
    const res = login({ email: trimmed, password });
    if (res.ok) enterPortal(res.result);
    else setError(res.error);
  };

  const handleSmsSubmit = (e) => {
    e.preventDefault();
    if (authMode !== 'sms') return;
    const raw = mobile.replace(/\s+/g, '');
    if (!/^\d{9,11}$/.test(raw)) {
      setError('Enter a UK mobile number, 9 to 11 digits.');
      return;
    }
    if (!agree) {
      setError('Accept the terms and privacy policy to continue.');
      return;
    }
    setError('');
    setOtpTarget(`+44 ${raw}`);
    setOtpStep(true);
  };

  const handleVerifyOtp = () => {
    if (!/^\d{4,6}$/.test(otpCode.trim())) {
      setError('Enter the code from the text message.');
      return;
    }
    const res = loginWithPhone(mobile);
    if (res.ok) {
      setOtpStep(false);
      enterPortal(res.result);
    } else {
      setError(res.error);
    }
  };

  return (
    <div
      className="lw-modal-backdrop is-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loginModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lw-modal" style={{ width: '460px' }}>
        <button
          type="button"
          className="lw-modal-close"
          aria-label="Close"
          onClick={onClose}
        >
          &times;
        </button>

        <div style={{ marginBottom: '14px' }}>
          <img
            src={logoImg}
            alt="Local Workman"
            style={{
              height: '36px',
              width: 'auto',
              display: 'block',
              marginBottom: '10px',
            }}
          />
          <div
            id="loginModalTitle"
            style={{ fontSize: '17.5px', fontWeight: 700, color: '#061b31' }}
          >
            Sign In to Local Workman UK
          </div>
          <div style={{ fontSize: '12.5px', color: '#59697d' }}>
            Select your account type and verify via +44 SMS OTP or Email
          </div>
        </div>

        <div style={{ marginBottom: '12px' }}>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#59697d',
              marginBottom: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.4px',
            }}
          >
            Account Type
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2,1fr)',
              gap: '8px',
            }}
          >
            <button
              type="button"
              className={`lw-ws-tab ${selectedRole === 'customer' ? 'is-active' : ''}`}
              style={{
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                height: '38px',
              }}
              onClick={() => setSelectedRole('customer')}
            >
              Customer (Free)
            </button>
            <button
              type="button"
              className={`lw-ws-tab ${selectedRole === 'trader' ? 'is-active' : ''}`}
              style={{
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                height: '38px',
              }}
              onClick={() => setSelectedRole('trader')}
            >
              Trader (£50/mo)
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          <button
            type="button"
            className={`lw-ws-tab ${authMode === 'sms' ? 'is-active' : ''}`}
            style={{ flex: 1, justifyContent: 'center', height: '36px' }}
            onClick={() => {
              setAuthMode('sms');
              setOtpStep(false);
            }}
          >
            +44 SMS OTP
          </button>
          <button
            type="button"
            className={`lw-ws-tab ${authMode === 'email' ? 'is-active' : ''}`}
            style={{ flex: 1, justifyContent: 'center', height: '36px' }}
            onClick={() => {
              setAuthMode('email');
              setOtpStep(false);
            }}
          >
            Email &amp; Password
          </button>
        </div>

        <form onSubmit={handleSmsSubmit} autoComplete="off">
          {authMode === 'email' && (
            <div>
              <input
                id="login-email"
                name="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="UK Email Address"
                style={{
                  width: '100%',
                  height: '42px',
                  border: '1px solid #d4dee9',
                  borderRadius: '6px',
                  padding: '0 12px',
                  fontSize: '13.5px',
                  marginBottom: '10px',
                  outline: 'none',
                }}
              />
              <input
                id="login-password"
                name="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 8 chars)"
                style={{
                  width: '100%',
                  height: '42px',
                  border: '1px solid #d4dee9',
                  borderRadius: '6px',
                  padding: '0 12px',
                  fontSize: '13.5px',
                  marginBottom: '12px',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                className="lw-btn-crimson"
                style={{ width: '100%', height: '42px', fontSize: '14px' }}
                onClick={handleEmailSubmit}
              >
                Sign In
              </button>
            </div>
          )}

          {authMode === 'sms' && !otpStep && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1px solid #d4dee9',
                  borderRadius: '6px',
                  height: '44px',
                  padding: '0 12px',
                  marginBottom: '12px',
                }}
              >
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#1a2c44',
                    paddingRight: '10px',
                    borderRight: '1px solid #e3e8ee',
                    marginRight: '10px',
                  }}
                >
                  +44
                </span>
                <input
                  id="login-mobile"
                  name="login-mobile"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={11}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="7700 900123"
                  style={{
                    border: 0,
                    outline: 'none',
                    width: '100%',
                    fontSize: '14px',
                    background: 'transparent',
                  }}
                />
              </div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12px',
                  color: '#425466',
                  marginBottom: '14px',
                }}
              >
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  style={{ accentColor: '#533afd' }}
                />
                <span>
                  I agree to UK GDPR Terms of Use &amp;{' '}
                  <a href="#privacy" style={{ color: '#533afd', fontWeight: 600 }}>
                    Privacy Policy
                  </a>
                </span>
              </label>
              <button
                type="submit"
                className="lw-btn-crimson"
                style={{ width: '100%', height: '42px', fontSize: '14px' }}
              >
                Continue with SMS Code
              </button>
            </div>
          )}

          {authMode === 'sms' && otpStep && (
            <div>
              <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#1a2c44' }}>
                Enter the code sent to <strong>{otpTarget}</strong>
              </p>
              <input
                id="login-otp"
                name="login-otp"
                type="text"
                autoComplete="one-time-code"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                style={{
                  width: '100%',
                  height: '44px',
                  border: '1px solid #d4dee9',
                  borderRadius: '6px',
                  padding: '0 12px',
                  fontSize: '14px',
                  marginBottom: '14px',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                className="lw-btn-crimson"
                style={{ width: '100%', height: '42px', fontSize: '14px' }}
                onClick={handleVerifyOtp}
              >
                Verify &amp; Sign In
              </button>
            </div>
          )}
          <p className={`lw-form-help ${error ? 'is-error' : ''}`} role={error ? 'alert' : undefined} style={{ margin: 'var(--space-sm) 0 0', minHeight: '1lh' }}>
            {error}
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-sm)', flexWrap: 'wrap', fontSize: 'var(--text-xs)' }}>
            <Link to={`/signup${selectedRole === 'trader' ? '?role=trader' : ''}`} className="pt-link" onClick={onClose}>
              Create an account
            </Link>
            <Link to="/forgot-password" className="pt-link" onClick={onClose}>
              Forgot password?
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
