import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ListIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV } from '../../utils/exporters';
import { fmtDateTime, timeAgo } from '../../utils/time';
import { EmptyState, PageHead, Panel, SkeletonRows, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, Pager, SearchBox, usePaged } from './adminKit';

export default function AdminAudit() {
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const [q, setQ] = useUrlState('q', '');
  const loading = useLoad('admin-audit');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return s.auditLog.filter((a) => !needle || [a.actor, a.action, a.target, a.id].join(' ').toLowerCase().includes(needle));
  }, [s.auditLog, q]);
  const paged = usePaged(list, 25);

  return (
    <>
      <PageHead
        title={t('admin.audit')}
        description="Every admin decision, who made it and when. Entries cannot be edited."
        actions={
          <ExportButtons
            onCsv={() =>
              downloadCSV(
                list,
                [
                  { key: 'id', label: 'Entry' },
                  { key: 'at', label: 'When' },
                  { key: 'actor', label: 'Actor' },
                  { key: 'action', label: 'Action' },
                  { key: 'target', label: 'Target' },
                ],
                'audit-log.csv'
              )
            }
          />
        }
      />
      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search audit log" placeholder="Actor, action or target" value={q} onChange={setQ} />
          <span className="pt-spacer" />
          <span className="pt-muted pt-small pt-num">{list.length} entries</span>
        </div>
        {loading ? (
          <SkeletonRows rows={6} />
        ) : list.length === 0 ? (
          <EmptyState icon={ListIcon} title={q ? 'No entries match' : 'No admin actions yet'} text="Verifications, suspensions, refunds and settings changes are recorded here." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Target</th>
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((a) => (
                  <tr key={a.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <strong>{fmtDateTime(a.at)}</strong>
                        <span>
                          {a.id}, {timeAgo(a.at)}
                        </span>
                      </div>
                    </td>
                    <td data-label="Actor">{a.actor}</td>
                    <td data-label="Action" className="pt-strong">
                      {a.action}
                    </td>
                    <td data-label="Target">{String(a.target).replace(/ — /g, ', ').replace(/→/g, 'to')}</td>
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
