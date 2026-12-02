// Public-site modal (homepage, footer). Portal screens use <Dialog> from portal/ui.
export default function Modal({ isOpen, onClose, title, subtitle, size = 'sm', dialogStyle, children }) {
  if (!isOpen) return null;

  const sizeClass = size === 'xl' ? 'is-xl' : size === 'wide' ? 'is-wide' : '';

  return (
    <div
      className="lw-modal-backdrop is-open"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : undefined}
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
