import { useEffect, useRef, useState } from 'react';
import { useClickOutside } from '../hooks/useClickOutside';
import { CheckIcon } from './Icons';

export default function CustomSelect({
  id,
  name,
  value,
  onChange,
  options = [],
  ariaLabel,
  leadingIcon = null,
  alignRight = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const hostRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useClickOutside(hostRef, () => setOpen(false), open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const active =
      menuRef.current?.querySelector('[aria-selected="true"]') ||
      menuRef.current?.querySelector('[role="option"]');
    active?.focus();
  }, [open]);

  const selected = options.find((opt) => opt.value === value) || options[0];

  const handleMenuKeyDown = (e) => {
    const items = Array.from(menuRef.current?.querySelectorAll('[role="option"]') || []);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <div ref={hostRef} className={`lw-dd-host lw-cselect ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`lw-cselect-trigger ${open ? 'is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {leadingIcon && (
          <span className="lw-cselect-leading" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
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
          ref={menuRef}
          role="listbox"
          aria-labelledby={id}
          className={`lw-cselect-menu ${alignRight ? 'is-right' : ''}`}
          onKeyDown={handleMenuKeyDown}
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
                  triggerRef.current?.focus();
                }}
              >
                <span className="lw-cselect-opt-label">{opt.label}</span>
                {(opt.tag || isSelected) && (
                  <span className="lw-cselect-opt-meta">
                    {opt.tag && <span className="lw-dd-tag">{opt.tag}</span>}
                    {isSelected && <CheckIcon size={14} />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
