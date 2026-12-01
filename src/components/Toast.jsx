import { useMarketplace } from '../hooks/useMarketplace';

export default function Toast() {
  const { toastMsg, toastVisible } = useMarketplace();

  return (
    <div
      id="lwToast"
      className={`lw-toast ${toastVisible ? 'is-visible' : ''}`}
      role="status"
      aria-live="polite"
    >
      {toastMsg}
    </div>
  );
}
