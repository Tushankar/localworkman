import { useEffect } from 'react';

export function useClickOutside(ref, onClose, isActive = true) {
  useEffect(() => {
    if (!isActive) return;
    const handleClick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [ref, onClose, isActive]);
}
