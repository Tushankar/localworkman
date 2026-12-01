import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { findInvite, TEAM_ROLES } from '../../services/marketplaceService';
import { Field, Spinner } from '../../portal/ui';
import AuthLayout from './AuthLayout';

const ROLE_SCOPE = {
  admin: 'You can manage leads, quotes, the storefront, billing and the team.',
  engineer: 'You will see the jobs assigned to you, chat with those customers and send quotes.',
};

// Invite link from a company admin: /join?invite=<id>
export default function JoinTeamPage() {
  const { rawState, acceptInvite, currentUser } = useMarketplace();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const found = findInvite(rawState, params.get('invite') || '');
  const invite = found?.invite;

  const [name, setName] = useState(invite?.name || '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (!found || invite.status !== 'pending') {
    return (
      <AuthLayout audience="trader" heading="Join your team on Local Workman.">
        <h1>This invite can’t be used</h1>
        <p>It may have expired, been revoked, or already been accepted. Ask your company admin to send a new invite.</p>
        <Link to="/login" className="lw-btn lw-btn-outline">
          Sign in instead
        </Link>
      </AuthLayout>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!name.trim()) errs.name = 'Enter your full name.';
    if (password.length < 8) errs.password = 'Use at least 8 characters.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(errs.name ? 'join-name' : 'join-password')?.focus();
      return;
    }
    setBusy(true);
    const res = acceptInvite({ inviteId: invite.id, name, phone, password });
    setBusy(false);
    if (res.ok) navigate('/trader', { replace: true });
    else setErrors({ form: res.error });
  };

  return (
    <AuthLayout audience="trader" heading={`Join ${found.trader.name}.`}>
      <h1>Accept your invite</h1>
      <p>
        {invite.invitedBy} invited you to {found.trader.name} as <strong>{TEAM_ROLES[invite.teamRole]}</strong>. {ROLE_SCOPE[invite.teamRole]}
      </p>
      {currentUser && (
        <div className="pt-banner pt-banner--warn" role="status">
          <div className="pt-banner-body">
            <strong>You are signed in as {currentUser.name}.</strong>
            <p>Accepting creates a separate login for {invite.email}.</p>
          </div>
        </div>
      )}
      {errors.form && (
        <div className="pt-banner pt-banner--danger" role="alert">
          <div className="pt-banner-body">
            <strong>{errors.form}</strong>
          </div>
        </div>
      )}
      <form className="pt-form" onSubmit={submit} noValidate>
        <Field label="Email" help="Your login. Set by your company admin." htmlFor="join-email">
          {(a) => <input {...a} className="lw-input" type="email" value={invite.email} readOnly />}
        </Field>
        <Field label="Full name" error={errors.name} htmlFor="join-name">
          {(a) => <input {...a} className="lw-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-required="true" />}
        </Field>
        <Field label="Mobile number" optional htmlFor="join-phone" help="For job reminders by text.">
          {(a) => <input {...a} className="lw-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
        </Field>
        <Field label="Choose a password" error={errors.password} help="At least 8 characters." htmlFor="join-password">
          {(a) => <input {...a} className="lw-input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-required="true" />}
        </Field>
        <button type="submit" className="lw-btn lw-btn-primary pt-btn-block" aria-busy={busy || undefined}>
          {busy && <Spinner />} Join {found.trader.name}
        </button>
      </form>
    </AuthLayout>
  );
}
