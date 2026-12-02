import { useLogo } from '../utils/theme';
import { useMarketplace } from '../hooks/useMarketplace';

// Admin > Platform settings > Maintenance mode. Everyone except signed-in admins
// sees this notice. "?signin=1" still opens the site so staff can reach the
// sign-in modal; a non-admin who signs in that way is gated again straight after.
const staffSigningIn = () => {
  try {
    return new URLSearchParams(window.location.search).has('signin');
  } catch {
    return false;
  }
};

export default function MaintenanceGate({ children }) {
  const logoImg = useLogo();
  const { rawState, currentUser } = useMarketplace();
  const on = !!rawState.settings?.maintenanceMode;
  if (!on || currentUser?.role === 'admin' || (!currentUser && staffSigningIn())) return children;

  const { platformName = 'Local Workman', supportEmail } = rawState.settings;
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px 16px',
        background: 'var(--color-paper-2, #f6f7f9)',
        color: 'var(--color-ink, #0a2540)',
      }}
    >
      <div
        role="status"
        style={{
          maxWidth: 460,
          width: '100%',
          background: 'var(--color-paper, #fff)',
          border: '1px solid var(--color-rule, #e3e8ee)',
          borderRadius: 'var(--radius-md, 10px)',
          padding: '28px 24px',
          textAlign: 'center',
        }}
      >
        <img src={logoImg} alt={platformName} width="180" height="44" style={{ height: 'auto', marginBottom: 16 }} />
        <h1 style={{ fontSize: '1.25rem', margin: '0 0 8px' }}>We are making some improvements</h1>
        <p style={{ margin: '0 0 16px', color: 'var(--color-muted, #425466)', lineHeight: 1.5 }}>
          {platformName} is briefly down for maintenance. Your jobs, messages and payments are safe. Please check back shortly.
        </p>
        {supportEmail && (
          <p style={{ margin: '0 0 16px', fontSize: '0.875rem' }}>
            Urgent? Email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
          </p>
        )}
        {currentUser ? (
          <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--color-muted, #425466)' }}>Signed in as {currentUser.name}.</p>
        ) : (
          <a href="/?signin=1&next=%2Fadmin" style={{ fontSize: '0.8125rem', color: 'var(--color-muted, #425466)' }}>
            Staff sign in
          </a>
        )}
      </div>
    </main>
  );
}
