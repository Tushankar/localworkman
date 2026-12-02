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
          className="lw-nav-link"
          aria-label="Language Switcher"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0060b8"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
          <span>{state.lang || 'EN'}</span>
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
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
