// Admin-only helpers built on the shared portal primitives.
// Status tones live in constants/statusTones; ConfirmDialog lives in portal/ui.

import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AlertIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, SearchIcon } from '../../components/Icons';
import { EmptyState, useUrlState } from '../../portal/ui';

export const FLAG_TONE = {
  'Contact Leakage': 'warn',
  'Anti-Circumvention': 'warn',
  'Profanity / Harassment': 'danger',
  'Price Anomaly': 'info',
  'Fraud / Anomaly': 'danger',
  'Repeat offender': 'danger',
  'User report': 'info',
};

export function useSubLabel() {
  const { t } = useTranslation();
  return (s) => t(`admin.status.${s}`, String(s || '').replace('_', ' '));
}

export function ExportButtons({ onCsv, onPdf }) {
  const { t } = useTranslation();
  return (
    <>
      {onCsv && (
        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={onCsv}>
          <DownloadIcon size={14} /> {t('action.exportCsv')}
        </button>
      )}
      {onPdf && (
        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={onPdf}>
          <DownloadIcon size={14} /> {t('action.exportPdf')}
        </button>
      )}
    </>
  );
}

export function SearchBox({ value, onChange, label, placeholder }) {
  const id = useId();
  return (
    <div className="pt-search">
      <SearchIcon size={16} />
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="lw-input"
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
    </div>
  );
}

/** Paginate a list with the page number in the URL */
export function usePaged(list, pageSize = 20) {
  const [pageStr, setPage] = useUrlState('page', '1');
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const page = Math.min(pages, Math.max(1, Number(pageStr) || 1));
  const rows = useMemo(() => list.slice((page - 1) * pageSize, page * pageSize), [list, page, pageSize]);
  return { rows, page, pages, total: list.length, setPage: (p) => setPage(String(p)), pageSize };
}

export function Pager({ page, pages, total, pageSize, setPage }) {
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="pt-panel-foot" style={{ justifyContent: 'space-between' }}>
      <span className="pt-muted pt-small pt-num">
        {from} to {to} of {total}
      </span>
      <div className="pt-row">
        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
          <ChevronLeftIcon size={14} />
        </button>
        <span className="pt-small pt-num">
          Page {page} of {pages}
        </span>
        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">
          <ChevronRightIcon size={14} />
        </button>
      </div>
    </div>
  );
}

export function NotFound({ title, backTo, backLabel }) {
  return (
    <div className="pt-panel">
      <EmptyState
        icon={AlertIcon}
        title={title}
        text="It may have been removed, or the link is out of date."
        action={
          <Link to={backTo} className="lw-btn lw-btn-outline">
            {backLabel}
          </Link>
        }
      />
    </div>
  );
}

export const sum = (arr, fn) => arr.reduce((a, x) => a + (Number(fn(x)) || 0), 0);
