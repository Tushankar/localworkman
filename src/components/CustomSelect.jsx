import { useEffect, useRef, useState } from 'react';
import { useClickOutside } from '../hooks/useClickOutside';

export default function CustomSelect({
  id,
  name,
  value,
  onChange,
  options = [],
  ariaLabel,
  alignRight = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const hostRef = useRef(null);

  useClickOutside(hostRef, () => setOpen(false), open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const selected = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={hostRef} className={`lw-dd-host lw-cselect ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={id}
        type="button"
        className={`lw-cselect-trigger ${open ? 'is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="lw-cselect-value">{selected?.label ?? value}</span>
        <svg
          className={`lw-cselect-chevron ${open ? 'is-open' : ''}`}
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={id}
          className={`lw-cselect-menu ${alignRight ? 'is-right' : ''}`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`lw-cselect-opt ${isSelected ? 'is-selected' : ''}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span className="lw-cselect-opt-label">{opt.label}</span>
                {opt.tag && <span className="lw-dd-tag">{opt.tag}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
