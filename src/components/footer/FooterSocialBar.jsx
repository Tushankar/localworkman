import { APP_STORE_LINKS, SOCIAL_LINKS } from '../../constants/site';

const SOCIAL_STYLE = {
  facebook: { background: '#1877F2' },
  youtube: { background: '#C8102E' },
  instagram: { background: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)' },
  linkedin: { background: '#0A66C2' },
  x: { background: '#111827' },
};

const SOCIAL_ICON = {
  facebook: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  ),
  youtube: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15V9l5.2 3-5.2 3z" />
    </svg>
  ),
  instagram: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  ),
  linkedin: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
    </svg>
  ),
  x: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.5 22H3.4l7.2-8.3L1 2h6.3l4.4 5.8L18.9 2z" />
    </svg>
  ),
};

function StoreBadge({ url, onOpenDownloadApp, icon, kicker, name }) {
  const inner = (
    <>
      {icon}
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
        <span style={{ fontSize: '9px', opacity: 0.8 }}>{kicker}</span>
        <strong style={{ fontSize: '13px' }}>{name}</strong>
      </span>
    </>
  );
  // Live store listing when configured; otherwise the "app is coming" sign-up
  return url ? (
    <a href={url} className="lw-store-badge" target="_blank" rel="noopener noreferrer">
      {inner}
    </a>
  ) : (
    <button type="button" className="lw-store-badge" onClick={onOpenDownloadApp}>
      {inner}
    </button>
  );
}

export default function FooterSocialBar({ onOpenDownloadApp }) {
  const socials = SOCIAL_LINKS.filter((s) => s.url);

  return (
    <div className="lw-social-bar" id="download-app">
      {socials.length > 0 ? (
        <div className="lw-social-left">
          <span>Follow us on</span>
          <div className="lw-social-icons">
            {socials.map((s) => (
              <a
                key={s.id}
                href={s.url}
                className="lw-social-icon"
                aria-label={`Local Workman on ${s.label}`}
                style={SOCIAL_STYLE[s.id]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {SOCIAL_ICON[s.id]}
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div className="lw-social-left">
          <span>Get the Local Workman app</span>
        </div>
      )}

      <div className="lw-app-badges">
        <StoreBadge
          url={APP_STORE_LINKS.googlePlay}
          onOpenDownloadApp={onOpenDownloadApp}
          kicker="GET IT ON"
          name="Google Play"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3.6 2.3a1 1 0 0 0-.6.9v17.6a1 1 0 0 0 .6.9l9.7-9.7L3.6 2.3zm11 11L5.8 22l12-6.8-3.2-1.9zm4.4-2.5l-3.1 1.8 3.2 1.9 2.4-1.4a1.2 1.2 0 0 0 0-2.1l-2.5-1.2zm-4.4-.1l3.2-1.9-12-6.8 8.8 8.7z" />
            </svg>
          }
        />
        <StoreBadge
          url={APP_STORE_LINKS.appStore}
          onOpenDownloadApp={onOpenDownloadApp}
          kicker="Download on the"
          name="App Store"
          icon={
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M16.4 12.8c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-2-.9-3.2-.8-1.6 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8 2.2-1.2 3-2.4c.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.7-1-2.7-3.9zm-2.4-7.3c.7-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.5-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.4z" />
            </svg>
          }
        />
      </div>
    </div>
  );
}
