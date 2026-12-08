import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLogo } from '../utils/theme';
import { DEMO_ACCOUNTS } from '../constants/demoAccounts';
import { portalPathFor, useMarketplace } from '../hooks/useMarketplace';
import { detectPostcode } from '../utils/postcodeLookup';
import { UK_POSTCODE } from '../utils/validators';
import { PinIcon } from './Icons';
import { allChannelsPrefs } from '../constants/notificationChannels';
import { NotifyChoice } from '../portal/NotificationPrefsMatrix';

const fieldStyle = {
  width: '100%',
  height: '42px',
  border: '1px solid var(--color-rule-strong)',
  borderRadius: '6px',
  padding: '0 12px',
  fontSize: '13.5px',
  outline: 'none',
};
const labelStyle = {
  display: 'block',
  fontSize: '12.5px',
  fontWeight: 600,
  color: 'var(--color-ink-2)',
  marginBottom: '6px',
};

const LOCATION_HELP = {
  denied: 'Location is turned off. Enter your postcode instead.',
  outside_uk: 'Your location is outside the UK. Enter the UK postcode where you need work done.',
  unavailable: 'We could not find your location. Enter your postcode instead.',
};

// The only sign-in UI, and the only customer sign-up: a customer verifies their mobile by
// SMS code, and an unknown number becomes a new free account after one step (name, with
// the postcode detected from their location). Traders sign up on /signup?role=trader.
// /login and /signup (customers) redirect to the homepage with this modal open,
// passing ?next (where to go after sign-in) and ?method=sms|email.
export default function LoginModal({ isOpen, onClose, next, initialMethod }) {
  const logoImg = useLogo();
  const { login, loginWithPhone, register, quickLogin, resetDemo, showToast } =
    useMarketplace();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('customer');
  const [authMode, setAuthMode] = useState(initialMethod === 'email' ? 'email' : 'sms');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [agree, setAgree] = useState(true);
  const [otpStep, setOtpStep] = useState(false);
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  // 'login' or 'forgot': the reset form opens inside the modal, not on another page.
  const [view, setView] = useState('login');
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  // New customer, mobile verified: one last step for a name and a postcode
  const [joinStep, setJoinStep] = useState(false);
  const [name, setName] = useState('');
  const [postcode, setPostcode] = useState('');
  // Omnichannel preferences (spec 4.6): every channel unless they choose per category
  const [notificationPrefs, setNotificationPrefs] = useState(allChannelsPrefs);
  // status: 'detecting' | 'found' | 'manual'
  const [loc, setLoc] = useState({ status: 'detecting', area: '', help: '' });

  if (!isOpen) return null;

  const close = () => {
    setView('login');
    setResetSent(false);
    setJoinStep(false);
    setError('');
    onClose();
  };

  const findPostcode = () => {
    setLoc({ status: 'detecting', area: '', help: '' });
    detectPostcode()
      .then(({ postcode: pc, area }) => {
        setPostcode(pc);
        setLoc({ status: 'found', area, help: '' });
      })
      .catch((err) => {
        setLoc({ status: 'manual', area: '', help: LOCATION_HELP[err.message] || LOCATION_HELP.unavailable });
      });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter your name, so traders know who they are quoting.');
      document.getElementById('join-name')?.focus();
      return;
    }
    if (!UK_POSTCODE.test(postcode.trim())) {
      setError('Enter a full UK postcode, like NW1 7HU.');
      setLoc((l) => ({ ...l, status: 'manual' }));
      return;
    }
    const digits = mobile.replace(/\D/g, '').replace(/^44/, '').replace(/^0/, '');
    const res = register({
      role: 'customer',
      name: name.trim(),
      phone: `+44 ${digits}`,
      postcode: postcode.trim().toUpperCase(),
      notificationPrefs,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setJoinStep(false);
    enterPortal(res.result, `Welcome to Local Workman, ${name.trim().split(' ')[0]}`);
  };

  const openForgot = () => {
    setResetEmail(email);
    setResetSent(false);
    setError('');
    setView('forgot');
  };

  const backToLogin = (mode) => {
    setView('login');
    setError('');
    if (mode) {
      setAuthMode(mode);
      setOtpStep(false);
    }
  };

  // Frontend only: the API will email a signed reset link. The confirmation is
  // the same whether or not the address exists, so accounts can't be probed.
  const handleResetSubmit = (e) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(resetEmail.trim())) {
      setError('Enter the email you signed up with, like name@example.co.uk.');
      document.getElementById('reset-email')?.focus();
      return;
    }
    setError('');
    setResetSent(true);
  };

  const linkButton = {
    background: 'none',
    border: 0,
    padding: 0,
    cursor: 'pointer',
    font: 'inherit',
  };

  const enterPortal = (user, toast = `Signed in as ${user.name}`) => {
    showToast(toast);
    close();
    // Honour ?next only when it belongs to this user's portal, or is a public
    // page and the user is a customer; otherwise go to their own portal.
    const own = portalPathFor(user.role);
    const dest =
      next && next.startsWith(own)
        ? next
        : next &&
            user.role === 'customer' &&
            !/^\/(customer|trader|admin)/.test(next)
          ? next
          : own;
    navigate(dest, { replace: true });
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
    } else if (res.code === 'not_found' && selectedRole === 'customer') {
      // A verified number with no account: this is a sign-up, not a failed sign-in
      setError('');
      setOtpStep(false);
      setJoinStep(true);
      findPostcode();
    } else if (res.code === 'not_found') {
      setError('No trader account uses this number. Join as a trader below, or sign in as a customer.');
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
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="lw-modal" style={{ width: '460px' }}>
        <button
          type="button"
          className="lw-modal-close"
          aria-label="Close"
          onClick={close}
        >
          &times;
        </button>

        <div style={{ marginBottom: '14px' }}>
          <img
            src={logoImg}
            alt="Local Workman"
            width="172"
            height="36"
            style={{
              height: '36px',
              width: 'auto',
              display: 'block',
              marginBottom: '10px',
            }}
          />
          <div
            id="loginModalTitle"
            style={{ fontSize: '17.5px', fontWeight: 700, color: 'var(--color-ink)' }}
          >
            {view === 'forgot'
              ? 'Reset your password'
              : joinStep
                ? 'Create your free account'
                : 'Sign in or join Local Workman'}
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--color-muted)' }}>
            {view === 'forgot'
              ? 'Enter the email you signed up with and we will send you a reset link.'
              : joinStep
                ? `${otpTarget} is verified. One last step and you can request quotes.`
                : selectedRole === 'customer'
                  ? 'Customers join free with a text code. No password, no forms.'
                  : 'Sign in to your trader account with a text code or email.'}
          </div>
        </div>

        {view === 'forgot' && (
          <form onSubmit={handleResetSubmit} noValidate>
            {resetSent ? (
              <div
                role="status"
                style={{
                  padding: '12px 14px',
                  borderRadius: '6px',
                  background: 'var(--color-verified-bg)',
                  border: '1px solid var(--color-verified-rule)',
                  fontSize: '13px',
                  color: 'var(--color-ink-2)',
                  marginBottom: '14px',
                }}
              >
                <strong style={{ display: 'block', marginBottom: '2px' }}>
                  Check {resetEmail.trim()}
                </strong>
                If an account uses this address, a reset link is on its way. It
                expires in 30 minutes.
              </div>
            ) : (
              <>
                <label
                  htmlFor="reset-email"
                  style={{
                    display: 'block',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: 'var(--color-ink-2)',
                    marginBottom: '6px',
                  }}
                >
                  Email
                </label>
                <input
                  id="reset-email"
                  name="reset-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoFocus
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.co.uk"
                  aria-invalid={error ? 'true' : undefined}
                  aria-describedby="reset-email-error"
                  style={{
                    width: '100%',
                    height: '42px',
                    border: `1px solid ${error ? 'var(--color-error)' : 'var(--color-rule-strong)'}`,
                    borderRadius: '6px',
                    padding: '0 12px',
                    fontSize: '13.5px',
                    marginBottom: '12px',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  className="lw-btn-crimson"
                  style={{ width: '100%', height: '42px', fontSize: '14px' }}
                >
                  Send reset link
                </button>
              </>
            )}
            <p
              id="reset-email-error"
              className={`lw-form-help ${error ? 'is-error' : ''}`}
              role={error ? 'alert' : undefined}
              style={{ margin: 'var(--space-sm) 0 0', minHeight: '1lh' }}
            >
              {error}
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 'var(--space-sm)',
                flexWrap: 'wrap',
                fontSize: 'var(--text-xs)',
              }}
            >
              <button
                type="button"
                className="pt-link"
                style={linkButton}
                onClick={() => backToLogin('email')}
              >
                &larr; Back to sign in
              </button>
              <button
                type="button"
                className="pt-link"
                style={linkButton}
                onClick={() => backToLogin('sms')}
              >
                Sign in with a text code instead
              </button>
            </div>
          </form>
        )}

        {view === 'login' && joinStep && (
          <form onSubmit={handleJoin} noValidate>
            <label htmlFor="join-name" style={labelStyle}>
              Your name
            </label>
            <input
              id="join-name"
              name="name"
              type="text"
              autoComplete="name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya Shah"
              style={{ ...fieldStyle, marginBottom: '14px' }}
            />

            <div style={labelStyle}>Where you need work done</div>
            {loc.status === 'detecting' && (
              <p
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  height: '42px',
                  margin: '0 0 14px',
                  padding: '0 12px',
                  border: '1px dashed var(--color-rule-strong)',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: 'var(--color-muted)',
                }}
              >
                <PinIcon size={15} />
                Finding your postcode from your location…
              </p>
            )}
            {loc.status === 'found' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  minHeight: '42px',
                  margin: '0 0 14px',
                  padding: '6px 12px',
                  border: '1px solid var(--color-verified-rule)',
                  background: 'var(--color-verified-bg)',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: 'var(--color-ink-2)',
                }}
              >
                <PinIcon size={15} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ color: 'var(--color-ink)' }}>{postcode}</strong>
                  {loc.area && <span>, {loc.area}</span>}
                </span>
                <button
                  type="button"
                  className="pt-link"
                  style={linkButton}
                  onClick={() => setLoc((l) => ({ ...l, status: 'manual', help: '' }))}
                >
                  Change
                </button>
              </div>
            )}
            {loc.status === 'manual' && (
              <div style={{ marginBottom: '14px' }}>
                <input
                  id="join-postcode"
                  name="postcode"
                  type="text"
                  autoComplete="postal-code"
                  autoCapitalize="characters"
                  autoFocus={!!loc.help}
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  placeholder="Postcode, like NW1 7HU"
                  aria-label="Postcode"
                  style={fieldStyle}
                />
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginTop: '6px',
                    fontSize: '12px',
                    color: 'var(--color-muted)',
                  }}
                >
                  <span>{loc.help}</span>
                  <button type="button" className="pt-link" style={{ ...linkButton, flexShrink: 0 }} onClick={findPostcode}>
                    <PinIcon size={13} /> Use my location
                  </button>
                </div>
              </div>
            )}

            <NotifyChoice
              role="customer"
              value={notificationPrefs}
              onChange={setNotificationPrefs}
              name="join-notify"
              className="dv-nc--modal"
            />

            <button
              type="submit"
              className="lw-btn-crimson"
              style={{ width: '100%', height: '42px', fontSize: '14px' }}
            >
              Create my free account
            </button>
            <p
              className={`lw-form-help ${error ? 'is-error' : ''}`}
              role={error ? 'alert' : undefined}
              style={{ margin: 'var(--space-sm) 0 0', minHeight: '1lh' }}
            >
              {error}
            </p>
          </form>
        )}

        {view === 'login' && !joinStep && (
          <>
            <div style={{ marginBottom: '12px' }}>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: 'var(--color-muted)',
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
                      border: '1px solid var(--color-rule-strong)',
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
                      border: '1px solid var(--color-rule-strong)',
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
                      border: '1px solid var(--color-rule-strong)',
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
                        color: 'var(--color-ink-2)',
                        paddingRight: '10px',
                        borderRight: '1px solid var(--color-rule)',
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
                  {selectedRole === 'customer' && (
                    <p style={{ margin: '-4px 0 10px', fontSize: '12px', color: 'var(--color-muted)' }}>
                      New here? The same code creates your free account.
                    </p>
                  )}
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      color: 'var(--color-ink-2)',
                      marginBottom: '14px',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={agree}
                      onChange={(e) => setAgree(e.target.checked)}
                      style={{ accentColor: 'var(--color-accent)' }}
                    />
                    <span>
                      I agree to the{' '}
                      <Link
                        to="/legal/terms"
                        target="_blank"
                        rel="noopener"
                        style={{ color: 'var(--color-accent)', fontWeight: 600 }}
                      >
                        Terms of use
                      </Link>{' '}
                      and{' '}
                      <Link
                        to="/legal/privacy"
                        target="_blank"
                        rel="noopener"
                        style={{ color: 'var(--color-accent)', fontWeight: 600 }}
                      >
                        Privacy policy
                      </Link>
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
                  <p
                    style={{
                      margin: '0 0 10px',
                      fontSize: '13px',
                      color: 'var(--color-ink-2)',
                    }}
                  >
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
                      border: '1px solid var(--color-rule-strong)',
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
              <p
                className={`lw-form-help ${error ? 'is-error' : ''}`}
                role={error ? 'alert' : undefined}
                style={{ margin: 'var(--space-sm) 0 0', minHeight: '1lh' }}
              >
                {error}
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 'var(--space-sm)',
                  flexWrap: 'wrap',
                  fontSize: 'var(--text-xs)',
                }}
              >
                {selectedRole === 'trader' ? (
                  <Link to="/signup?role=trader" className="pt-link" onClick={close}>
                    Join as a trader
                  </Link>
                ) : authMode === 'email' ? (
                  <button
                    type="button"
                    className="pt-link"
                    style={linkButton}
                    onClick={() => {
                      setAuthMode('sms');
                      setError('');
                    }}
                  >
                    New here? Join with your mobile
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  className="pt-link"
                  style={linkButton}
                  onClick={openForgot}
                >
                  Forgot password?
                </button>
              </div>
            </form>

            {/* Demo mode only. Remove before launch. */}
            <details className="pt-demo" style={{ marginTop: '14px', paddingTop: '10px' }}>
              <summary style={{ fontSize: '13px' }}>Demo accounts</summary>
              <p style={{ margin: '4px 0 6px', fontSize: '12px', color: 'var(--color-muted)' }}>
                One click signs in. Passwords: demo1234 (admin1234 for the admin).
              </p>
              <div className="pt-demo-list" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                {DEMO_ACCOUNTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className="pt-pop-item"
                    onClick={() => {
                      const u = quickLogin(d.id);
                      if (u) enterPortal(u);
                    }}
                  >
                    <span className="pt-notif-text">
                      <span className="pt-strong">{d.name}</span>
                      <time>{d.note}</time>
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="pt-link"
                style={{ ...linkButton, marginTop: '8px', fontSize: '12px' }}
                onClick={() => {
                  resetDemo();
                  showToast('Demo data reset');
                }}
              >
                Reset demo data
              </button>
            </details>
          </>
        )}
      </div>
    </div>
  );
}
