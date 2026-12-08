import { useSyncExternalStore } from 'react';
import logoLight from '../assets/localworkman-logo.svg';
import logoDark from '../assets/localworkman-logo-dark.svg';

/*
 * Colour theme, modelled on the EU Jobs app: until the visitor picks one, the system's light/dark
 * setting (read by the script in index.html before the first paint, so dark pages never flash white).
 * The pick is kept on this device in localStorage and painted as <html data-theme="light|dark">.
 */
const KEY = 'lw-pref-theme';
const listeners = new Set();
let current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

function paint(theme) {
  if (theme === current) return;
  current = theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#0a2540');
  listeners.forEach((listener) => listener());
}

/** Paints the page in `theme` and remembers it on this device. Unknown values are ignored. */
export function applyTheme(theme) {
  if (theme !== 'light' && theme !== 'dark') return;
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // storage unavailable: the theme lasts for this page only
  }
  paint(theme);
}

// Follow the system setting live until the visitor has picked a theme themselves
try {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let picked = null;
    try { picked = window.localStorage.getItem(KEY); } catch { /* storage unavailable */ }
    if (picked !== 'light' && picked !== 'dark') paint(e.matches ? 'dark' : 'light');
  });
} catch {
  // matchMedia unavailable
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current theme and `toggle`, which flips it and saves the choice. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => current);
  const toggle = () => applyTheme(theme === 'dark' ? 'light' : 'dark');
  return { theme, toggle };
}

/** The brand logo drawn for the current theme (navy artwork on light, light artwork on dark). */
export function useLogo() {
  return useTheme().theme === 'dark' ? logoDark : logoLight;
}
