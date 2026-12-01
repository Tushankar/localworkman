// Small date helpers — all stored timestamps are ISO strings.

export const nowIso = () => new Date().toISOString();

export const isoAgo = ({ days = 0, hours = 0, mins = 0 } = {}) =>
  new Date(Date.now() - ((days * 24 + hours) * 60 + mins) * 60000).toISOString();

export const isoAhead = ({ days = 0, hours = 0 } = {}) =>
  new Date(Date.now() + (days * 24 + hours) * 3600000).toISOString();

const isValid = (iso) => iso && !Number.isNaN(new Date(iso).getTime());

export const timeAgo = (iso) => {
  if (!isValid(iso)) return iso || '';
  const diff = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 45) return 'Just now';
  if (diff < 3600) return `${Math.round(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)} hr ago`;
  if (diff < 86400 * 2) return 'Yesterday';
  if (diff < 86400 * 7) return `${Math.round(diff / 86400)} days ago`;
  return fmtDate(iso);
};

export const fmtDate = (iso) => {
  if (!isValid(iso)) return iso || '';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const fmtDateTime = (iso) => {
  if (!isValid(iso)) return iso || '';
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const fmtTime = (iso) => {
  if (!isValid(iso)) return iso || '';
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
};

export const daysBetween = (fromIso, toIso = nowIso()) =>
  (new Date(toIso).getTime() - new Date(fromIso).getTime()) / 86400000;
