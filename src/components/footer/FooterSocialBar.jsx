export default function FooterSocialBar({ onShowToast, onOpenDownloadApp }) {
  return (
    <div className="lw-social-bar" id="download-app">
      <div className="lw-social-left">
        <span>Follow us on</span>
        <div className="lw-social-icons">
          <a
            href="#social-facebook"
            className="lw-social-icon"
            aria-label="Facebook"
            style={{ background: '#1877F2' }}
            onClick={(e) => {
              e.preventDefault();
              onShowToast('Opening Localworkman UK Facebook');
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
            </svg>
          </a>
          <a
            href="#social-youtube"
            className="lw-social-icon"
            aria-label="YouTube"
            style={{ background: '#C8102E' }}
            onClick={(e) => {
              e.preventDefault();
              onShowToast('Opening Localworkman UK YouTube');
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15V9l5.2 3-5.2 3z" />
            </svg>
          </a>
          <a
            href="#social-instagram"
            className="lw-social-icon"
            aria-label="Instagram"
            style={{ background: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)' }}
            onClick={(e) => {
              e.preventDefault();
              onShowToast('Opening Localworkman UK Instagram');
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
            </svg>
          </a>
          <a
            href="#social-linkedin"
            className="lw-social-icon"
            aria-label="LinkedIn"
            style={{ background: '#0A66C2' }}
            onClick={(e) => {
              e.preventDefault();
              onShowToast('Opening Localworkman UK LinkedIn');
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
            </svg>
          </a>
          <a
            href="#social-x"
            className="lw-social-icon"
            aria-label="X"
            style={{ background: '#111827' }}
            onClick={(e) => {
              e.preventDefault();
              onShowToast('Opening Localworkman UK X');
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.5 22H3.4l7.2-8.3L1 2h6.3l4.4 5.8L18.9 2z" />
            </svg>
          </a>
        </div>
      </div>

      <div className="lw-app-badges">
        <a
          href="#google-play"
          className="lw-store-badge"
          onClick={(e) => {
            e.preventDefault();
            onOpenDownloadApp();
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3.6 2.3a1 1 0 0 0-.6.9v17.6a1 1 0 0 0 .6.9l9.7-9.7L3.6 2.3zm11 11L5.8 22l12-6.8-3.2-1.9zm4.4-2.5l-3.1 1.8 3.2 1.9 2.4-1.4a1.2 1.2 0 0 0 0-2.1l-2.5-1.2zm-4.4-.1l3.2-1.9-12-6.8 8.8 8.7z" />
          </svg>
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <span style={{ fontSize: '9px', opacity: 0.8 }}>GET IT ON</span>
            <strong style={{ fontSize: '13px' }}>Google Play</strong>
          </span>
        </a>
        <a
          href="#app-store"
          className="lw-store-badge"
          onClick={(e) => {
            e.preventDefault();
            onOpenDownloadApp();
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M16.4 12.8c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-2-.9-3.2-.8-1.6 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8 2.2-1.2 3-2.4c.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.7-1-2.7-3.9zm-2.4-7.3c.7-.8 1.1-1.9 1-3-.9 0-2.1.6-2.8 1.5-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.4z" />
          </svg>
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <span style={{ fontSize: '9px', opacity: 0.8 }}>Download on the</span>
            <strong style={{ fontSize: '13px' }}>App Store</strong>
          </span>
        </a>
      </div>
    </div>
  );
}
