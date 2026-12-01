export default function CheckBadge({ blurple = false }) {
  return (
    <span
      className={`lw-check-icon ${blurple ? 'is-blurple' : ''}`}
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path
          d="M3 8.5l3.2 3.2L13 4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
