// Typing indicator. Stands in for the Socket.io `typing` event: other tabs
// (the other party in a demo) receive it through the storage event.

import { useEffect, useState } from 'react';

const KEY = 'lw_typing_v1';
const FRESH_MS = 4000;

let lastSent = 0;
export const broadcastTyping = (jobId, party) => {
  const now = Date.now();
  if (now - lastSent < 1500) return;
  lastSent = now;
  try {
    localStorage.setItem(KEY, JSON.stringify({ jobId, party, at: now }));
  } catch {
    // storage unavailable: no indicator, chat still works
  }
};

/** true while `party` is typing in `jobId` (as seen from another tab) */
export function useTyping(jobId, party) {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    let timer = null;
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const v = JSON.parse(e.newValue);
        if (v.jobId === jobId && v.party === party && Date.now() - v.at < FRESH_MS) {
          setTyping(true);
          clearTimeout(timer);
          timer = setTimeout(() => setTyping(false), FRESH_MS);
        }
      } catch {
        // ignore malformed payloads
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      clearTimeout(timer);
    };
  }, [jobId, party]);
  return typing;
}

/** Downscale an image file to a JPEG data URL (keeps localStorage small) */
export const fileToAttachment = (file, maxPx = 960) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    if (!file.type.startsWith('image/')) {
      if (file.size > 900 * 1024) {
        reject(new Error(`${file.name} is over 900 KB. Share a smaller PDF.`));
        return;
      }
      reader.onload = () => resolve({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, dataUrl: reader.result });
      reader.readAsDataURL(file);
      return;
    }
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.78);
        resolve({ name: file.name, type: 'image/jpeg', size: Math.round((dataUrl.length * 3) / 4), dataUrl, width: c.width, height: c.height });
      };
      img.onerror = () => reject(new Error(`${file.name} is not a readable image.`));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
