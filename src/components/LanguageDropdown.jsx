import { useRef, useState } from 'react';
import { LANGUAGE_OPTIONS } from '../constants/i18n';
import { useMarketplace } from '../hooks/useMarketplace';
import { useClickOutside } from '../hooks/useClickOutside';

export default function LanguageDropdown({ variant = 'inner' }) {
  const { state, setLanguage, showToast } = useMarketplace();
  const [open, setOpen] = useState(false);
  const hostRef = useRef(null);

  useClickOutside(hostRef, () => setOpen(false), open);

  const handleSelect = (code) => {
    setLanguage(code, variant === 'homepage');
    if (variant !== 'homepage') {
      showToast(`Language updated to ${code}`);
    }
    setOpen(false);
  };

  if (variant === 'homepage') {
    return (
      <div className="lw-dropdown-host" ref={hostRef}>
        <button
          type="button"
          className="lw-nav-link lw-lang-btn"
          aria-label="Language Switcher"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="lw-lang-icon"
          >
            {/* Top-right speech bubble */}
            <path d="M10.5 3.5h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1.2v2.4l-2.6-2.4H10.5" />
            {/* Bottom-left speech bubble */}
            <path d="M3.5 9.5h8.5a1.8 1.8 0 0 1 1.8 1.8v5.9a1.8 1.8 0 0 1-1.8 1.8H7.3L4.7 21.5V19H3.5a1.8 1.8 0 0 1-1.8-1.8v-5.9a1.8 1.8 0 0 1 1.8-1.8Z" fill="var(--color-paper)" />
            {/* 'A' in bottom-left bubble */}
            <path d="M5.7 16.7 7.75 11.7 9.8 16.7M6.35 15.1h2.8" strokeWidth="1.45" />
            {/* 'अ' glyph in top-right bubble */}
            <path d="M14.2 6.4c1.1-.4 2.1.2 1.7 1.1-.3.6-.9.8-1.4.8.8.1 1.4.7 1.3 1.5-.1.9-.9 1.4-1.9 1.2-.5-.1-.9-.3-1.1-.6M16 8.3h2.1M18.1 5.8v5.1M13.5 5.8h5.3" strokeWidth="1.3" />
          </svg>
          <span>{state.lang || 'EN'}</span>
          <svg
            width="11"
            height="11"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M2.5 4.5L6 8l3.5-3.5" />
          </svg>
        </button>
        <div
          className={`lw-dropdown-menu ${open ? 'is-open' : ''}`}
          role="menu"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              className="lw-dd-item"
              onClick={() => handleSelect(opt.code)}
            >
              {opt.label} <span className="lw-dd-tag">{opt.tag}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="lw-dd-host" ref={hostRef}>
      <button
        type="button"
        className="lw-pub-link"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        <span>{state.lang || 'EN'}</span> &#9662;
      </button>
      <div className={`lw-dd-menu ${open ? 'is-open' : ''}`}>
        {LANGUAGE_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            className="lw-dd-opt"
            onClick={() => handleSelect(opt.code)}
          >
            {opt.label} <span className="lw-dd-tag">{opt.tag}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
