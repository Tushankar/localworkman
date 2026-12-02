// Shared portal primitives. Every data region gets four states: loading
// (Skeleton), empty (EmptyState), error (ErrorState) and full.

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { CLOSED_STAGES, JOB_STAGES } from '../constants/defaultState';
import { STAGE_TONE } from '../constants/statusTones';
import { AlertIcon, CheckIcon, StarFilledIcon, XIcon } from '../components/Icons';
import { initials } from '../utils/formatters';

// ---------- layout ----------

export function PageHead({ title, description, actions, crumbs }) {
  return (
    <>
      {crumbs && (
        <nav className="pt-crumbs" aria-label="Breadcrumb">
          {crumbs.map((c, i) =>
            c.to ? (
              <span key={c.label} className="pt-row">
                <Link to={c.to}>{c.label}</Link>
                <span aria-hidden="true">/</span>
              </span>
            ) : (
              <span key={c.label + i} aria-current="page">{c.label}</span>
            )
          )}
        </nav>
      )}
      <header className="pt-pagehead">
        <div style={{ minWidth: 0 }}>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="pt-actions">{actions}</div>}
      </header>
    </>
  );
}

export function Panel({ title, description, actions, children, flush = false, footer, as: Tag = 'section', id, className = '' }) {
  const headingId = useId();
  return (
    <Tag className={`pt-panel ${className}`} aria-labelledby={title ? headingId : undefined} id={id}>
      {(title || actions) && (
        <div className="pt-panel-head">
          <div style={{ minWidth: 0 }}>
            {title && <h2 id={headingId}>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {actions && <div className="pt-actions">{actions}</div>}
        </div>
      )}
      <div className={flush ? 'pt-panel-body--flush' : 'pt-panel-body'}>{children}</div>
      {footer && <div className="pt-panel-foot">{footer}</div>}
    </Tag>
  );
}

/** items: [{ label, value, sub }] rendered as a <dl> of figures */
export function StatRow({ items }) {
  return (
    <dl className="pt-stats">
      {items.map((it) => (
        <div className="pt-stat" key={it.label}>
          <dt>{it.label}</dt>
          <dd>
            {it.value}
            {it.sub && <small> {it.sub}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ---------- badges ----------

export function StageBadge({ stage }) {
  const { t } = useTranslation();
  return <span className={`pt-badge pt-badge--${STAGE_TONE[stage] || 'new'}`}>{t(`stage.${stage}`, stage)}</span>;
}

export function Badge({ tone = 'neutral', className = '', children }) {
  return <span className={`pt-badge pt-badge--${tone}${className ? ` ${className}` : ''}`}>{children}</span>;
}

export function StageProgress({ stage }) {
  const { t } = useTranslation();
  const idx = JOB_STAGES.indexOf(stage);
  if (CLOSED_STAGES.includes(stage) && stage !== 'PAID & CLOSED') {
    return <StageBadge stage={stage} />;
  }
  return (
    <ol className="pt-progress" aria-label="Job progress">
      {JOB_STAGES.map((s, i) => (
        <li
          key={s}
          className={`pt-progress-step ${i < idx ? 'is-done' : ''} ${i === idx ? 'is-current' : ''}`}
          aria-current={i === idx ? 'step' : undefined}
        >
          <i />
          <span>{t(`stage.${s}`, s)}</span>
        </li>
      ))}
    </ol>
  );
}

// ---------- banners and states ----------

export function Banner({ tone = 'info', title, children, icon, actions }) {
  const Icon = icon || (tone === 'ok' ? CheckIcon : AlertIcon);
  return (
    <div className={`pt-banner pt-banner--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div className="pt-banner-body">
        {title && <strong>{title}</strong>}
        {children && <p>{children}</p>}
      </div>
      {actions && <div className="pt-actions">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="pt-empty">
      {Icon && <Icon size={28} />}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong loading this.', text, onRetry, action }) {
  const { t } = useTranslation();
  return (
    <div className="pt-empty" role="alert">
      <AlertIcon size={28} />
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
      {onRetry && (
        <button type="button" className="lw-btn lw-btn-outline" onClick={onRetry}>
          {t('action.retry')}
        </button>
      )}
    </div>
  );
}

export function Skeleton({ width = '100%', height = 14, style }) {
  return <span className="pt-skel" style={{ width, height, ...style }} aria-hidden="true" />;
}

export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="pt-skel-rows" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div className="pt-skel-row" key={i}>
          <Skeleton width={32} height={32} style={{ borderRadius: '50%' }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Skeleton width={`${60 - (i % 3) * 12}%`} />
            <Skeleton width="30%" height={10} />
          </div>
          <Skeleton width={72} height={22} style={{ borderRadius: 999 }} />
        </div>
      ))}
    </div>
  );
}

/**
 * Simulates the network round-trip the real API will have, so every data
 * region renders its loading state first. Re-runs when `key` changes.
 */
export function useLoad(key, ms = 380) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return loading;
}

// ---------- form ----------

export function Field({ label, help, error, optional, children, htmlFor }) {
  const autoId = useId();
  const id = htmlFor || autoId;
  const helpId = `${id}-help`;
  const child = typeof children === 'function' ? children({ id, 'aria-describedby': helpId, 'aria-invalid': error ? 'true' : undefined }) : children;
  return (
    <div className="pt-field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="pt-label-opt"> (optional)</span>}
      </label>
      {child}
      <div id={helpId} className={`pt-help ${error ? 'is-error' : ''}`}>
        {error || help || ''}
      </div>
    </div>
  );
}

export function MoneyInput({ value, onChange, id, ...rest }) {
  return (
    <div className="pt-input-prefix">
      <span aria-hidden="true">£</span>
      <input
        id={id}
        className="lw-input"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className="pt-switch">
      <input type="checkbox" role="switch" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

// ---------- dialog (native <dialog>, focus trap and Escape for free) ----------

export function Dialog({ open, onClose, title, description, children, footer, wide = false }) {
  const ref = useRef(null);
  const { t } = useTranslation();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`pt-dialog ${wide ? 'pt-dialog--wide' : ''}`}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={title ? 'pt-dialog-title' : undefined}
    >
      {open && (
        <>
          <div className="pt-dialog-head">
            <div>
              <h2 id="pt-dialog-title">{title}</h2>
              {description && <p>{description}</p>}
            </div>
            <button type="button" className="pt-iconbtn" aria-label={t('action.close')} onClick={onClose}>
              <XIcon size={18} />
            </button>
          </div>
          <div className="pt-dialog-body">{children}</div>
          {footer && <div className="pt-dialog-foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

/** Standard confirm / cancel dialog. `error` shows a server or validation message under the body. */
export function ConfirmDialog({ open, onClose, title, description, confirmLabel, danger = false, onConfirm, children, confirmDisabled, error }) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={onClose}>
            {t('action.cancel')}
          </button>
          <button
            type="button"
            className={`lw-btn ${danger ? 'pt-btn-danger' : 'lw-btn-primary'}`}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel || t('action.confirm')}
          </button>
        </>
      }
    >
      {children}
      {error && (
        <p className="pt-help is-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}

// ---------- URL state (filters, tabs, views live in the URL) ----------

export function useUrlState(key, fallback) {
  const [params, setParams] = useSearchParams();
  const value = params.get(key) ?? fallback;
  const set = useCallback(
    (next) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next == null || next === '' || next === fallback) p.delete(key);
          else p.set(key, next);
          return p;
        },
        { replace: true }
      );
    },
    [key, fallback, setParams]
  );
  return [value, set];
}

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div className="pt-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          className="pt-tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {tab.count != null && <span className="pt-seg-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="pt-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count != null && <span className="pt-seg-count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- misc ----------

export function Stars({ value = 0, size = 14 }) {
  const full = Math.round(value);
  return (
    <span className="pt-stars" aria-label={`${Number(value).toFixed(1)} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < full ? '' : 'is-off'}>
          <StarFilledIcon size={size} />
        </span>
      ))}
    </span>
  );
}

export function Timeline({ items }) {
  return (
    <ol className="pt-timeline">
      {items.map((it, i) => (
        <li key={i}>
          <span className="pt-timeline-mark" aria-hidden="true" />
          <div className="pt-timeline-text">
            <span>{it.text}</span>
            <time dateTime={it.at}>{it.when}</time>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Spinner() {
  return <span className="pt-spinner" aria-hidden="true" />;
}

/** Initials avatar. `label` overrides the initials (e.g. 'LW' for platform staff). */
export function Avatar({ name, label, size, className = '' }) {
  const cls = ['pt-avatar', size && `pt-avatar--${size}`, className].filter(Boolean).join(' ');
  return (
    <span className={cls} aria-hidden="true">
      {label || initials(name)}
    </span>
  );
}
