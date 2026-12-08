import { useEffect } from 'react';

// Public-site modal (homepage, footer). Portal screens use <Dialog> from portal/ui.
// ariaLabel names the dialog when it draws its own header instead of passing `title`.
export default function Modal({ isOpen, onClose, title, subtitle, ariaLabel, size = 'sm', dialogStyle, children }) {
  // While open, the page behind must not scroll: wheel/touch that reaches the end of a
  // scrolling pane inside the dialog would otherwise carry on and scroll the page.
  // The scrollbar's width is padded back so the page does not shift sideways.
  useEffect(() => {
    if (!isOpen) return undefined;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const prev = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    root.style.overflow = 'hidden';
    if (gap > 0) root.style.paddingRight = `${gap}px`;
    return () => {
      root.style.overflow = prev.overflow;
      root.style.paddingRight = prev.paddingRight;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClass = size === 'xl' ? 'is-xl' : size === 'wide' ? 'is-wide' : '';

  return (
    <div
      className="lw-modal-backdrop is-open"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || (typeof title === 'string' ? title : undefined)}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`lw-modal ${sizeClass}`} style={dialogStyle}>
        <button type="button" className="lw-modal-close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        {title && <h2 className="lw-modal-title">{title}</h2>}
        {subtitle && <div className="lw-modal-subtitle">{subtitle}</div>}
        {children}
      </div>
    </div>
  );
}
