// Domain badges shared by public pages and all three portals. Tones come from
// constants/statusTones so a status reads the same wherever it appears.

import { useTranslation } from 'react-i18next';
import { KLARNA_TONE, PAYOUT_TONE, ROLE_TONE, SUB_TONE } from '../constants/statusTones';
import { isCompany, TEAM_ROLES } from '../services/marketplaceService';
import { formatGBP, KLARNA_LABELS } from '../utils/formatters';
import { Badge } from './ui';

/** Sole trader or limited company: public profiles, search, quote flow, job rooms */
export function AccountTypeBadge({ trader, className = '' }) {
  const { t } = useTranslation();
  if (!trader?.accountType) return null;
  const company = isCompany(trader);
  return (
    <Badge tone={company ? 'info' : 'off'} className={className}>
      {t(company ? 'customer.type.company' : 'customer.type.sole_trader')}
    </Badge>
  );
}

/** Trader subscription status */
export function SubBadge({ status }) {
  const { t } = useTranslation();
  return <Badge tone={SUB_TONE[status] || 'neutral'}>{t(`trader.sub.${status}`, String(status || '').replace('_', ' '))}</Badge>;
}

/** Klarna payout to the trader; renders `empty` when no payout exists yet */
export function PayoutBadge({ status, empty = <span className="pt-muted">None</span> }) {
  const { t } = useTranslation();
  if (!status) return empty;
  return <Badge tone={PAYOUT_TONE[status] || 'neutral'}>{t(`trader.payout.${status}`, status)}</Badge>;
}

/** Klarna payment state of a job, including partial refunds */
export function KlarnaBadge({ job }) {
  const st = job.klarna?.status || 'UNPAID';
  let label;
  if (st === 'PAID') {
    label = `${KLARNA_LABELS[job.klarna.option] || 'Paid'}${job.klarna.refundedAmount ? `, ${formatGBP(job.klarna.refundedAmount)} refunded` : ''}`;
  } else if (st === 'REFUNDED') label = 'Refunded';
  else label = job.invoice ? 'Invoice due' : 'Not invoiced';
  return <Badge tone={KLARNA_TONE[st] || 'off'}>{label}</Badge>;
}

/** Seat role on a trader team */
export function RoleBadge({ role }) {
  return <Badge tone={ROLE_TONE[role] || 'neutral'}>{TEAM_ROLES[role] || role}</Badge>;
}
