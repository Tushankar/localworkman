// Sole trader or limited company: shown on public profiles, search results,
// the request-a-quote trader step and the customer job room.

import { useTranslation } from 'react-i18next';
import { teamMembers } from '../../services/marketplaceService';

export const isCompany = (trader) => trader?.accountType === 'company';

/** Active people on the trader account (owner plus team) */
export const teamSize = (state, traderId) => teamMembers(state, traderId).filter((u) => u.status === 'active').length;

export default function AccountTypeBadge({ trader, className = '' }) {
  const { t } = useTranslation();
  if (!trader?.accountType) return null;
  const company = isCompany(trader);
  return (
    <span className={`pt-badge ${company ? 'pt-badge--info' : 'pt-badge--off'} ${className}`}>
      {t(company ? 'customer.type.company' : 'customer.type.sole_trader')}
    </span>
  );
}
