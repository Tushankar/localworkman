import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  GlobeIcon,
  LanguageIcon,
  LogoutIcon,
  PinIcon,
  PortalBellIcon,
  PortalMoonIcon,
  PortalSunIcon,
  SettingsIcon,
  StoreIcon,
  UserIcon,
} from '../../components/Icons';
import { LANGUAGE_OPTIONS } from '../../constants/i18n';
import { useClickOutside } from '../../hooks/useClickOutside';
import { portalLinkFor, portalPathFor, useMarketplace } from '../../hooks/useMarketplace';
import { detectNearestUKHub } from '../../utils/geolocation';
import { applyTheme, useTheme } from '../../utils/theme';
import { timeAgo } from '../../utils/time';
import { Avatar } from '../ui';

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);
  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
  };
  return { open, setOpen, ref, onKeyDown };
}

/** Spec §4.1 multi-location switcher: city list, postcode filter, HTML5 detect */
export function LocationSwitcher() {
  const { t } = useTranslation();
  const { state, setCity, showToast } = useMarketplace();
  const pop = usePopover();
  const [q, setQ] = useState('');
  const [detecting, setDetecting] = useState(false);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.ukLocations.filter((l) => !s || l.city.toLowerCase().includes(s) || l.tag.toLowerCase().includes(s));
  }, [q, state.ukLocations]);

  const choose = (city) => {
    setCity(city);
    pop.setOpen(false);
    setQ('');
    showToast(`Location set to ${city}`);
  };

  return (
    <div className="pt-pop-host" ref={pop.ref} onKeyDown={pop.onKeyDown}>
      <button type="button" className="pt-chipbtn" aria-expanded={pop.open} aria-haspopup="dialog" onClick={() => pop.setOpen((o) => !o)}>
        <PinIcon size={16} />
        <span className="visually-hidden">{t('shell.location')}: </span>
        <span>{state.city}</span>
      </button>
      {pop.open && (
        <div className="pt-pop" role="dialog" aria-label={t('shell.location')}>
          <div style={{ padding: 'var(--space-xs)' }}>
            <label htmlFor="loc-q" className="visually-hidden">
              {t('shell.postcode')}
            </label>
            <input
              id="loc-q"
              className="lw-input"
              placeholder="NW1, Leeds"
              value={q}
              autoFocus
              autoComplete="postal-code"
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && list[0]) choose(list[0].city);
              }}
            />
          </div>
          <button
            type="button"
            className="pt-pop-item"
            aria-busy={detecting || undefined}
            onClick={() => {
              setDetecting(true);
              detectNearestUKHub(
                state.ukLocations,
                (city) => {
                  setDetecting(false);
                  choose(city);
                },
                (city, msg) => {
                  setDetecting(false);
                  setCity(city);
                  pop.setOpen(false);
                  showToast(msg);
                }
              );
            }}
          >
            <PinIcon size={16} strokeWidth={1.65} /> {detecting ? 'Detecting…' : t('shell.detectLocation')}
          </button>
          <div className="pt-pop-sep" />
          {list.length === 0 && <p className="pt-muted" style={{ padding: 'var(--space-xs) var(--space-sm)', margin: 0 }}>No city matches “{q}”. Try a postcode area such as NW1.</p>}
          {list.map((l) => (
            <button key={l.city} type="button" className="pt-pop-item" aria-selected={l.city === state.city} onClick={() => choose(l.city)}>
              {l.city}
              <small>{l.tag}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Spec §4.1 multi-language switcher, filtered by languages enabled in Admin */
export function LanguageSwitcher({ compact = false }) {
  const { t } = useTranslation();
  const { rawState, langCode, setLanguage } = useMarketplace();
  const pop = usePopover();
  const enabled = rawState.settings?.enabledLanguages || {};
  const options = LANGUAGE_OPTIONS.filter((o) => enabled[o.code] !== false || o.code === 'EN');
  const current = LANGUAGE_OPTIONS.find((o) => o.code === langCode);

  return (
    <div className="pt-pop-host" ref={pop.ref} onKeyDown={pop.onKeyDown}>
      <button
        type="button"
        className="pt-lang-btn"
        aria-expanded={pop.open}
        aria-haspopup="menu"
        aria-label={`${t('shell.language')}: ${current?.label}`}
        onClick={() => pop.setOpen((o) => !o)}
      >
        <LanguageIcon size={18} />
        {!compact && <span>{langCode}</span>}
        <ChevronDownIcon size={13} strokeWidth={2} />
      </button>
      {pop.open && (
        <div className="pt-pop" role="menu" style={{ width: 240 }}>
          {options.map((o) => (
            <button
              key={o.code}
              type="button"
              role="menuitemradio"
              aria-checked={o.code === langCode}
              className="pt-pop-item"
              onClick={() => {
                setLanguage(o.code);
                pop.setOpen(false);
              }}
            >
              {o.label}
              {o.code === langCode ? <CheckIcon size={14} strokeWidth={2} /> : <small>{o.tag}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}


export function PortalThemeToggle() {
  const { t } = useTranslation();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const label = t(dark ? 'shell.themeLight' : 'shell.themeDark');
  return (
    <button type="button" className="pt-iconbtn" aria-label={label} title={label} onClick={toggle}>
      {dark ? <PortalSunIcon size={18} strokeWidth={1.65} /> : <PortalMoonIcon size={18} strokeWidth={1.65} />}
    </button>
  );
}

export function NotificationsBell() {
  const { t } = useTranslation();
  const { currentUser, myNotifications, markNotificationsRead } = useMarketplace();
  const navigate = useNavigate();
  const pop = usePopover();
  const unread = myNotifications.filter((n) => !n.read).length;
  const latest = myNotifications.slice(0, 8);

  return (
    <div className="pt-pop-host" ref={pop.ref} onKeyDown={pop.onKeyDown}>
      <button
        type="button"
        className="pt-iconbtn"
        aria-expanded={pop.open}
        aria-haspopup="dialog"
        aria-label={`${t('shell.notifications')}${unread ? `, ${unread} unread` : ''}`}
        onClick={() => pop.setOpen((o) => !o)}
      >
        <PortalBellIcon size={18} strokeWidth={1.65} />
        {unread > 0 && <span className="pt-dot-count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {pop.open && (
        <div className="pt-pop pt-pop--notif" role="dialog" aria-label={t('shell.notifications')}>
          <div className="pt-pop-head">
            <span className="pt-pop-title">
              {t('shell.notifications')}
              {unread > 0 && <span className="pt-pop-badge">{unread}</span>}
            </span>
            {unread > 0 && (
              <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => markNotificationsRead()}>
                {t('shell.markAllRead')}
              </button>
            )}
          </div>
          {latest.length === 0 && <p className="pt-muted pt-pop-empty">{t('shell.noNotifications')}</p>}
          {latest.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`pt-pop-item pt-notif ${n.read ? '' : 'is-unread'}`}
              onClick={() => {
                if (!n.read) markNotificationsRead([n.id]);
                pop.setOpen(false);
                navigate(portalLinkFor(n.link, currentUser.role));
              }}
            >
              <span className="pt-unread-mark" aria-hidden="true" />
              <span className="pt-notif-text">
                <span>{n.text}</span>
                <time dateTime={n.at}>{timeAgo(n.at)}</time>
              </span>
            </button>
          ))}
          <div className="pt-pop-sep" />
          <Link to={`${portalPathFor(currentUser.role)}/notifications`} className="pt-pop-item" onClick={() => pop.setOpen(false)}>
            {t('action.viewAll')} <ChevronRightIcon size={14} strokeWidth={1.75} />
          </Link>
        </div>
      )}
    </div>
  );
}

export function AccountMenu() {
  const { t } = useTranslation();
  const { currentUser, myTrader, logout } = useMarketplace();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const pop = usePopover();
  const base = portalPathFor(currentUser.role);
  const roleLabel = t(currentUser.role === 'customer' ? 'shell.portalCustomer' : currentUser.role === 'trader' ? 'shell.portalTrader' : 'shell.portalAdmin');

  return (
    <div className="pt-pop-host" ref={pop.ref} onKeyDown={pop.onKeyDown}>
      <button
        type="button"
        className="pt-iconbtn pt-avatar-btn"
        aria-expanded={pop.open}
        aria-haspopup="menu"
        aria-label={`Account: ${currentUser.name}`}
        onClick={() => pop.setOpen((o) => !o)}
      >
        <Avatar name={currentUser.name} />
        <span className="pt-avatar-chev pt-hide-sm" aria-hidden="true">
          <ChevronDownIcon size={14} strokeWidth={2} />
        </span>
      </button>
      {pop.open && (
        <div className="pt-pop pt-pop--acct" role="menu">
          <div className="pt-pop-acct">
            <Avatar name={currentUser.name} />
            <div className="pt-pop-acct-info">
              <div className="pt-strong">{currentUser.name}</div>
              <div className="pt-muted pt-small">{currentUser.email}</div>
              <div className="pt-pop-acct-sub">{myTrader ? myTrader.name : roleLabel}</div>
            </div>
          </div>
          <div className="pt-pop-sep" />
          {currentUser.role !== 'admin' && (
            <Link role="menuitem" to={`${base}/settings`} className="pt-pop-item" onClick={() => pop.setOpen(false)}>
              <UserIcon size={17} strokeWidth={1.65} /> {t('nav.settings')}
            </Link>
          )}
          {currentUser.role === 'admin' && (
            <Link role="menuitem" to="/admin/settings" className="pt-pop-item" onClick={() => pop.setOpen(false)}>
              <SettingsIcon size={17} strokeWidth={1.65} /> {t('nav.platformSettings')}
            </Link>
          )}
          {myTrader && (
            <Link role="menuitem" to={`/trader-profile?id=${myTrader.id}`} className="pt-pop-item" onClick={() => pop.setOpen(false)}>
              <StoreIcon size={17} strokeWidth={1.65} /> View public profile
            </Link>
          )}
          <Link role="menuitem" to="/" className="pt-pop-item" onClick={() => pop.setOpen(false)}>
            <GlobeIcon size={17} strokeWidth={1.65} />
            <span>{t('nav.viewSite')}</span>
            <small className="pt-pop-trail" aria-hidden="true">
              <ExternalLinkIcon size={14} strokeWidth={1.65} />
            </small>
          </Link>
          <div className="pt-pop-sep" />
          <div className="pt-pop-theme">
            <span className="pt-pop-theme-lbl">Theme</span>
            <div className="pt-theme-seg" role="group" aria-label="Color theme">
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => applyTheme('light')}
              >
                Light
              </button>
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => applyTheme('dark')}
              >
                Dark
              </button>
            </div>
          </div>
          <div className="pt-pop-sep" />
          <button
            type="button"
            role="menuitem"
            className="pt-pop-item is-danger"
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            <LogoutIcon size={17} strokeWidth={1.65} /> {t('nav.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
