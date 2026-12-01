import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { UsersIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV } from '../../utils/exporters';
import { fmtDate } from '../../utils/time';
import { Badge, EmptyState, PageHead, Panel, Segmented, SkeletonRows, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, Pager, SearchBox, usePaged } from './adminKit';

export default function AdminCustomers() {
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const navigate = useNavigate();
  const [q, setQ] = useUrlState('q', '');
  const [status, setStatus] = useUrlState('status', 'all');
  const loading = useLoad('admin-customers');

  const all = useMemo(
    () =>
      s.users
        .filter((u) => u.role === 'customer')
        .map((u) => ({ ...u, jobCount: s.jobs.filter((j) => j.customerId === u.id).length })),
    [s.users, s.jobs]
  );
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter(
      (u) =>
        (status === 'all' || u.status === status) &&
        (!needle || u.name.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle) || (u.phone || '').includes(needle))
    );
  }, [all, q, status]);
  const paged = usePaged(list, 20);

  const exportCsv = () =>
    downloadCSV(
      list,
      [
        { key: 'id', label: 'User ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'joined', label: 'Joined' },
        { key: 'jobCount', label: 'Jobs' },
        { key: 'warnings', label: 'Warnings' },
        { key: 'status', label: 'Status' },
      ],
      'customers.csv'
    );

  return (
    <>
      <PageHead title={t('admin.customers')} description="Every customer account, with job activity and safety history." actions={<ExportButtons onCsv={exportCsv} />} />
      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search customers" placeholder="Name, email or phone" value={q} onChange={setQ} />
          <div className="pt-spacer" />
          <Segmented
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All', count: all.length },
              { value: 'active', label: t('admin.status.active'), count: all.filter((u) => u.status === 'active').length },
              { value: 'suspended', label: t('admin.status.suspended'), count: all.filter((u) => u.status === 'suspended').length },
            ]}
          />
        </div>
        {loading ? (
          <SkeletonRows rows={5} />
        ) : list.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No customers match" text="Try a different name or email, or clear the status filter." action={<button type="button" className="lw-btn lw-btn-outline" onClick={() => { setQ(''); setStatus('all'); }}>Clear filters</button>} />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>{t('admin.name')}</th>
                  <th>{t('admin.joined')}</th>
                  <th className="num">Jobs</th>
                  <th className="num">Warnings</th>
                  <th>{t('admin.statusCol')}</th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((u) => (
                  <tr key={u.id} className="is-clickable" onClick={() => navigate(`/admin/customers/${u.id}`)}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/admin/customers/${u.id}`} onClick={(e) => e.stopPropagation()}>
                          {u.name}
                        </Link>
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td data-label={t('admin.joined')}>{fmtDate(u.joined)}</td>
                    <td data-label="Jobs" className="num">{u.jobCount}</td>
                    <td data-label="Warnings" className="num">
                      {u.warnings ? <Badge tone="warn">{u.warnings}</Badge> : 0}
                    </td>
                    <td data-label={t('admin.statusCol')}>
                      <Badge tone={u.status === 'active' ? 'ok' : 'danger'}>{t(`admin.status.${u.status}`)}</Badge>
                    </td>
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
