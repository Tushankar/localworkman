export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'sm',
  dialogStyle,
  children,
}) {
  if (!isOpen) return null;

  const sizeClass =
    size === 'xl' ? 'is-xl' : size === 'wide' ? 'is-wide' : '';

  return (
    <div
      className="lw-modal-backdrop is-open"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`lw-modal ${sizeClass}`} style={dialogStyle}>
        <button
          type="button"
          className="lw-modal-close"
          aria-label="Close"
          onClick={onClose}
        >
          &times;
        </button>
        {title && (
          <h2
            style={{
              margin: '0 0 6px',
              fontSize: '20px',
              fontWeight: 600,
              color: '#111827',
              paddingRight: '28px',
            }}
          >
            {title}
          </h2>
        )}
        {subtitle && (
          <div style={{ fontSize: '13px', color: '#4B5563', marginBottom: '14px' }}>
            {subtitle}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
