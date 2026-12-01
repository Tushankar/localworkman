import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BriefcaseIcon, PlusIcon, SearchIcon } from '../../components/Icons';
import { CLOSED_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { EmptyState, PageHead, Panel, SkeletonRows, StageBadge, StatRow, useLoad } from '../../portal/ui';
import { selectMyJobs } from '../../store';
import { formatGBP } from '../../utils/formatters';
import { timeAgo } from '../../utils/time';
import { agreedTotal, needsAction } from './customerData';

export default function CustomerOverview() {
  const { t } = useTranslation();
  const { currentUser } = useMarketplace();
  const jobs = useSelector(selectMyJobs);
  const navigate = useNavigate();
  const loading = useLoad('customer-overview');

  const { needs, active, stats } = useMemo(() => {
    const sorted = [...jobs].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    const n = sorted.map((j) => ({ job: j, need: needsAction(j) })).filter((x) => x.need);
    const a = sorted.filter((j) => !CLOSED_STAGES.includes(j.stage));
    const due = jobs.filter((j) => j.invoice?.status === 'DUE').reduce((s, j) => s + j.invoice.amount, 0);
    const done = jobs.filter((j) => j.stage === 'PAID & CLOSED').length;
    const paid = jobs.filter((j) => j.klarna?.status === 'PAID').reduce((s, j) => s + (j.invoice?.amount || 0), 0);
    return {
      needs: n,
      active: a,
      stats: [
        { label: t('customer.activeJobs'), value: a.length },
        { label: t('customer.invoicesDue'), value: formatGBP(due) },
        { label: t('customer.completed'), value: done },
        { label: t('customer.paidKlarna'), value: formatGBP(paid) },
      ],
    };
  }, [jobs, t]);

  const firstName = currentUser.name.split(' ')[0];

  if (!loading && jobs.length === 0) {
    return (
      <>
        <PageHead title={t('customer.hello', { name: firstName })} />
        <div className="pt-panel">
          <EmptyState
            icon={BriefcaseIcon}
            title="No jobs yet"
            text="Describe what needs doing and get a fixed written price from a verified local trader. It is free."
            action={
              <div className="pt-actions" style={{ justifyContent: 'center' }}>
                <Link to="/request-quote" className="lw-btn lw-btn-primary">
                  <PlusIcon size={16} /> {t('customer.requestQuote')}
                </Link>
                <Link to="/search" className="lw-btn lw-btn-outline">
                  <SearchIcon size={16} /> {t('customer.findTrader')}
                </Link>
              </div>
            }
          />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead
        title={t('customer.hello', { name: firstName })}
        description={needs.length ? `${needs.length} ${needs.length === 1 ? 'job needs' : 'jobs need'} your attention.` : 'Nothing is waiting on you right now.'}
        actions={
          <Link to="/search" className="lw-btn lw-btn-outline">
            <SearchIcon size={16} /> {t('customer.findTrader')}
          </Link>
        }
      />

      {loading ? (
        <div className="pt-panel" style={{ marginBottom: 'var(--space-md)' }}>
          <SkeletonRows rows={2} />
        </div>
      ) : (
        <StatRow items={stats} />
      )}

      <Panel title={t('customer.needsYou')} flush>
        {loading ? (
          <SkeletonRows rows={3} />
        ) : needs.length === 0 ? (
          <EmptyState title="You are all caught up" text="New quotes, invoices and review requests will show here first." />
        ) : (
          <ul className="cu-needs">
            {needs.map(({ job, need }) => (
              <li key={job.id}>
                <div className="cu-needs-text">
                  <Link to={`/customer/jobs/${job.id}`} className="pt-strong">
                    {job.title}
                  </Link>
                  <span>{need.text}</span>
                </div>
                <span className={`pt-badge pt-badge--${need.tone}`}>{job.id}</span>
                <Link to={need.to} className="lw-btn lw-btn-outline lw-btn-sm">
                  {need.action}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title={t('customer.activeJobs')}
        flush
        actions={
          <Link to="/customer/jobs" className="pt-link">
            {t('action.viewAll')}
          </Link>
        }
      >
        {loading ? (
          <SkeletonRows rows={3} />
        ) : active.length === 0 ? (
          <EmptyState title="No active jobs" text="Finished jobs live in My jobs, with invoices and dossiers to download." action={<Link to="/request-quote" className="lw-btn lw-btn-outline">{t('customer.requestQuote')}</Link>} />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">{t('customer.col.job')}</th>
                  <th scope="col">{t('customer.col.trader')}</th>
                  <th scope="col">{t('customer.col.stage')}</th>
                  <th scope="col" className="num">{t('customer.col.total')}</th>
                  <th scope="col">{t('customer.col.updated')}</th>
                </tr>
              </thead>
              <tbody>
                {active.map((j) => (
                  <tr key={j.id} className="is-clickable" onClick={() => navigate(`/customer/jobs/${j.id}`)}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/customer/jobs/${j.id}`} onClick={(e) => e.stopPropagation()}>
                          {j.title}
                        </Link>
                        <span>{j.id}</span>
                      </div>
                    </td>
                    <td data-label={t('customer.col.trader')}>{j.traderName}</td>
                    <td data-label={t('customer.col.stage')}>
                      <StageBadge stage={j.stage} />
                    </td>
                    <td data-label={t('customer.col.total')} className="num">
                      {agreedTotal(j) != null ? formatGBP(agreedTotal(j)) : j.proposal ? <span className="pt-muted">{formatGBP(j.proposal.total)} quoted</span> : <span className="pt-muted">Awaiting quote</span>}
                    </td>
                    <td data-label={t('customer.col.updated')} className="pt-muted">
                      {timeAgo(j.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
