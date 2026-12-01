// react-i18next setup (spec §4.1). Flat keys ('nav.jobs'); EN is the fallback.
// Resources = legacy public-site dictionary + shared chrome + one file per portal.
// Admin overrides from settings.i18nOverrides are layered on at runtime (I18nSync).

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18N_DICT, LANGUAGE_OPTIONS } from '../constants/i18n';
import { ADMIN } from './locales/admin';
import { COMMON } from './locales/common';
import { CUSTOMER } from './locales/customer';
import { TRADER } from './locales/trader';

export const LANG_CODES = LANGUAGE_OPTIONS.map((l) => l.code);
export const RTL_CODES = LANG_CODES.filter((c) => I18N_DICT[c]?.rtl);

const baseBundle = (code) => {
  const { rtl: _rtl, label: _label, ...legacy } = I18N_DICT[code] || {};
  return {
    ...legacy,
    ...(COMMON[code] || {}),
    ...(CUSTOMER[code] || {}),
    ...(TRADER[code] || {}),
    ...(ADMIN[code] || {}),
  };
};

export const BASE_RESOURCES = Object.fromEntries(
  LANG_CODES.map((code) => [code, { translation: baseBundle(code) }])
);

i18n.use(initReactI18next).init({
  resources: BASE_RESOURCES,
  lng: 'EN',
  fallbackLng: 'EN',
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnEmptyString: false,
});

// Re-apply admin overrides on top of the shipped dictionaries
export const applyOverrides = (overrides = {}) => {
  LANG_CODES.forEach((code) => {
    i18n.addResourceBundle(code, 'translation', { ...baseBundle(code), ...(overrides[code] || {}) }, true, true);
  });
};

export default i18n;
