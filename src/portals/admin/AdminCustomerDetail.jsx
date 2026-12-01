import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { BriefcaseIcon, FlagIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { fmtDate, timeAgo } from '../../utils/time';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
import { FLAG_TONE, NotFound, sum } from './adminKit';
import JobsTable, { jobValue } from './JobsTable';
import Strikes from './Strikes';
import UserActions from './UserActions';

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const loading = useLoad(`admin-customer-${id}`);
  const user = s.users.find((u) => u.id === id && u.role === 'customer');
  const jobs = useMemo(() => s.jobs.filter((j) => j.customerId === id), [s.jobs, id]);
  const flags = useMemo(() => s.moderationQueue.filter((f) => f.userId === id), [s.moderationQueue, id]);

  if (!user) return <NotFound title="Customer not found" backTo="/admin/customers" backLabel={t('admin.customers')} />;

  const spent = sum(jobs.filter((j) => j.klarna?.status === 'PAID'), (j) => jobValue(j));

  return (
    <>
      <PageHead
        crumbs={[{ label: t('admin.customers'), to: '/admin/customers' }, { label: user.name }]}
        title={user.name}
        description={`Customer since ${fmtDate(user.joined)}`}
        actions={<UserActions user={user} />}
      />
      {user.status === 'suspended' && (
        <div className="pt-banner pt-banner--danger" role="status">
          <div className="pt-banner-body">
            <strong>This account is suspended</strong>
            <p>The customer cannot sign in or message traders until reinstated.</p>
          </div>
        </div>
      )}
      <StatRow
        items={[
          { label: 'Jobs requested', value: jobs.length },
          { label: 'Paid through Klarna', value: `£${spent.toLocaleString('en-GB')}` },
          { label: 'Warnings', value: user.warnings || 0 },
          { label: 'AI flags', value: flags.length },
          { label: 'Moderation strikes', value: `${user.moderationStrikes || 0} of 3` },
        ]}
      />
      <div className="pt-grid pt-grid--main">
        <div className="pt-stack">
          <Panel title="Jobs" flush>
            {loading ? <SkeletonRows rows={3} /> : jobs.length === 0 ? <EmptyState icon={BriefcaseIcon} title="No jobs yet" text="Quote requests from this customer will be listed here." /> : <JobsTable jobs={jobs} show={{ customer: false, trader: true, payout: false }} />}
          </Panel>
          <Panel title="Moderation history" flush>
            {flags.length === 0 ? (
              <EmptyState icon={FlagIcon} title="No AI flags" text="Blocked messages and anomalies for this account would appear here." />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table pt-table--stack">
                  <thead>
                    <tr>
                      <th>Flag</th>
                      <th>Category</th>
                      <th>Snippet</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flags.map((f) => (
                      <tr key={f.id}>
                        <td data-label="Flag">
                          <div className="pt-cell-title">
                            <strong>{f.id}</strong>
                            <span>{timeAgo(f.at)}</span>
                          </div>
                        </td>
                        <td data-label="Category">
                          <Badge tone={FLAG_TONE[f.category]}>{f.category}</Badge>
                        </td>
                        <td data-label="Snippet">
                          <q className="ad-snippet-inline">{f.snippet}</q>
                        </td>
                        <td data-label="Status">{f.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
        <div className="pt-stack">
          <Panel title="Profile">
            <dl className="pt-dl">
              <dt>{t('admin.email')}</dt>
              <dd>{user.email}</dd>
              <dt>Phone</dt>
              <dd>{user.phone || 'Not given'}</dd>
              <dt>Strikes</dt>
              <dd>
                <Strikes user={user} />
              </dd>
              <dt>Language</dt>
              <dd>{user.lang || 'EN'}</dd>
              <dt>{t('admin.statusCol')}</dt>
              <dd>
                <Badge tone={user.status === 'active' ? 'ok' : 'danger'}>{t(`admin.status.${user.status}`)}</Badge>
              </dd>
              <dt>Alerts</dt>
              <dd>
                {Object.entries(user.notifyPrefs || {})
                  .filter(([, v]) => v)
                  .map(([k]) => (k === 'sms' ? 'SMS' : k[0].toUpperCase() + k.slice(1)))
                  .join(', ') || 'None'}
              </dd>
            </dl>
          </Panel>
          <Panel title="Saved addresses">
            {(user.addresses || []).length === 0 ? (
              <p className="pt-muted" style={{ margin: 0 }}>No addresses saved.</p>
            ) : (
              <ul className="ad-plain">
                {user.addresses.map((a) => (
                  <li key={a.id}>
                    <span className="pt-strong">{a.label}</span> {a.isDefault && <Badge tone="info">Default</Badge>}
                    <div className="pt-muted">
                      {a.line}, {a.postcode}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
