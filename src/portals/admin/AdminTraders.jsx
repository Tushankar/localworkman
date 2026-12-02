import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { StoreIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, effectiveSubscription, isTraderListed, teamMembers } from '../../services/marketplaceService';
import { downloadCSV } from '../../utils/exporters';
import { Badge, EmptyState, PageHead, Panel, Segmented, SkeletonRows, useLoad, useUrlState } from '../../portal/ui';
import { KYC_TONE, SUB_TONE } from '../../constants/statusTones';
import { ExportButtons, Pager, SearchBox, usePaged, useSubLabel } from './adminKit';

export default function AdminTraders() {
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const navigate = useNavigate();
  const subLabel = useSubLabel();
  const [q, setQ] = useUrlState('q', '');
  const [filter, setFilter] = useUrlState('filter', 'all');
  const [type, setType] = useUrlState('type', 'all');
  const loading = useLoad('admin-traders');

  const all = useMemo(
    () =>
      s.traders.map((tr) => ({
        ...tr,
        owner: s.users.find((u) => u.id === tr.ownerId),
        sub: effectiveSubscription(tr, s.settings),
        listed: isTraderListed(s, tr),
        team: teamMembers(s, tr.id).filter((u) => u.status !== 'removed').length,
      })),
    [s]
  );

  const tests = {
    all: () => true,
    kyc: (tr) => tr.kyc === 'pending',
    pastdue: (tr) => tr.sub === 'past_due' || tr.sub === 'paused',
    suspended: (tr) => tr.suspended || tr.owner?.status === 'suspended',
  };

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter(
      (tr) =>
        (tests[filter] || tests.all)(tr) &&
        (type === 'all' || (tr.accountType || 'sole_trader') === type) &&
        (!needle || tr.name.toLowerCase().includes(needle) || (tr.owner?.name || '').toLowerCase().includes(needle) || tr.category.toLowerCase().includes(needle) || (tr.postcodes || []).join(' ').toLowerCase().includes(needle) || (tr.company?.companyNumber || '').toLowerCase().includes(needle) || (tr.company?.legalName || '').toLowerCase().includes(needle))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, q, filter, type]);
  const paged = usePaged(list, 20);

  const exportCsv = () =>
    downloadCSV(
      list,
      [
        { key: 'id', label: 'Trader ID' },
        { key: 'name', label: 'Business' },
        { label: 'Owner', value: (r) => r.owner?.name },
        { label: 'Owner email', value: (r) => r.owner?.email },
        { label: 'Account type', value: (r) => ACCOUNT_TYPES[r.accountType] || 'Sole trader' },
        { label: 'Company number', value: (r) => r.company?.companyNumber || '' },
        { label: 'VAT number', value: (r) => r.company?.vatNumber || '' },
        { key: 'team', label: 'Team seats' },
        { key: 'category', label: 'Main trade' },
        { label: 'Postcodes', value: (r) => (r.postcodes || []).join(' ') },
        { key: 'kyc', label: 'KYC' },
        { key: 'sub', label: 'Subscription' },
        { key: 'rating', label: 'Rating' },
        { key: 'reviews', label: 'Reviews' },
        { label: 'Listed', value: (r) => (r.listed ? 'yes' : 'no') },
      ],
      'traders.csv'
    );

  return (
    <>
      <PageHead title={t('admin.traders')} description="Verification, subscriptions and visibility for every trader account." actions={<ExportButtons onCsv={exportCsv} />} />
      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search traders" placeholder="Business, owner, company or postcode" value={q} onChange={setQ} />
          <label className="visually-hidden" htmlFor="tr-type">
            Account type
          </label>
          <select id="tr-type" className="lw-select pt-select-compact" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All account types</option>
            <option value="sole_trader">{ACCOUNT_TYPES.sole_trader} ({all.filter((x) => (x.accountType || 'sole_trader') === 'sole_trader').length})</option>
            <option value="company">{ACCOUNT_TYPES.company} ({all.filter((x) => x.accountType === 'company').length})</option>
          </select>
          <div className="pt-spacer" />
          <Segmented
            label="Filter traders"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: all.length },
              { value: 'kyc', label: 'KYC pending', count: all.filter(tests.kyc).length },
              { value: 'pastdue', label: 'Past due', count: all.filter(tests.pastdue).length },
              { value: 'suspended', label: t('admin.status.suspended'), count: all.filter(tests.suspended).length },
            ]}
          />
        </div>
        {loading ? (
          <SkeletonRows rows={5} />
        ) : list.length === 0 ? (
          <EmptyState icon={StoreIcon} title="No traders match" text="Nothing fits this search and filter." action={<button type="button" className="lw-btn lw-btn-outline" onClick={() => { setQ(''); setFilter('all'); setType('all'); }}>Clear filters</button>} />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Account</th>
                  <th className="num">Team</th>
                  <th>Main trade</th>
                  <th>KYC</th>
                  <th>Subscription</th>
                  <th className="num">Rating</th>
                  <th>In search</th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((tr) => (
                  <tr key={tr.id} className="is-clickable" onClick={() => navigate(`/admin/traders/${tr.id}`)}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/admin/traders/${tr.id}`} onClick={(e) => e.stopPropagation()}>
                          {tr.name}
                        </Link>
                        <span>
                          {tr.accountType === 'company' && tr.company?.companyNumber ? `Co. no. ${tr.company.companyNumber}, ` : ''}
                          {tr.owner?.name}, {tr.area}
                        </span>
                      </div>
                    </td>
                    <td data-label="Account">{ACCOUNT_TYPES[tr.accountType] || 'Sole trader'}</td>
                    <td data-label="Team" className="num">{tr.team}</td>
                    <td data-label="Trade">{tr.category}</td>
                    <td data-label="KYC">
                      <Badge tone={KYC_TONE[tr.kyc]}>{t(`admin.kyc.${tr.kyc}`)}</Badge>
                    </td>
                    <td data-label="Subscription">
                      <Badge tone={SUB_TONE[tr.sub]}>{subLabel(tr.sub)}</Badge>
                    </td>
                    <td data-label="Rating" className="num">
                      {tr.reviews ? `${tr.rating.toFixed(2)} (${tr.reviews})` : <span className="pt-muted">New</span>}
                    </td>
                    <td data-label="In search">{tr.listed ? <Badge tone="ok">Listed</Badge> : <Badge tone="off">Hidden</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...paged} />
      </Panel>
    </>
  );
}
