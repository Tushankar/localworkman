import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { BriefcaseIcon, DownloadIcon, SearchIcon } from '../../components/Icons';
import { EmptyState, PageHead, Panel, SkeletonRows, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { selectMyJobs } from '../../store';
import { downloadCSV, downloadTablePDF, JOB_CSV_COLUMNS } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { agreedTotal, JOB_FILTERS } from './customerData';
import { JobAmount, JobTrack, NextStep } from './JobProgress';

const TAB_KEYS = ['all', 'open', 'scheduled', 'toPay', 'closed'];

export default function CustomerJobs() {
  const { t } = useTranslation();
  const jobs = useSelector(selectMyJobs);
  const navigate = useNavigate();
  const [tab, setTab] = useUrlState('stage', 'all');
  const [q, setQ] = useUrlState('q', '');
  const loading = useLoad('customer-jobs');
  const filter = JOB_FILTERS[tab] || JOB_FILTERS.all;

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return jobs
      .filter(filter)
      .filter((j) => !s || [j.title, j.id, j.traderName, j.category, j.postcode].some((v) => String(v || '').toLowerCase().includes(s)))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [jobs, filter, q]);

  const exportCsv = () => downloadCSV(rows, JOB_CSV_COLUMNS, `local-workman-jobs-${tab}.csv`);
  const exportPdf = () =>
    downloadTablePDF({
      title: 'My jobs',
      columns: [
        { key: 'id', label: 'Job' },
        { key: 'title', label: 'Title' },
        { key: 'traderName', label: 'Trader' },
        { key: 'stage', label: 'Stage' },
        { label: 'Agreed total', value: (j) => (agreedTotal(j) != null ? formatGBP(agreedTotal(j)) : '') },
        { label: 'Requested', value: (j) => fmtDate(j.createdAt) },
      ],
      rows,
      filename: `local-workman-jobs-${tab}.pdf`,
    });

  return (
    <>
      <PageHead
        title={t('customer.jobsTitle')}
        description="Every request, quote, booking and payment, with the full chat history."
        actions={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={exportCsv} disabled={!rows.length}>
              <DownloadIcon size={16} /> {t('action.exportCsv')}
            </button>
            <button type="button" className="lw-btn lw-btn-outline" onClick={exportPdf} disabled={!rows.length}>
              <DownloadIcon size={16} /> {t('action.exportPdf')}
            </button>
          </>
        }
      />
      <Tabs
        label="Filter by stage"
        value={TAB_KEYS.includes(tab) ? tab : 'all'}
        onChange={setTab}
        tabs={TAB_KEYS.map((k) => ({ value: k, label: t(`customer.tab.${k}`), count: jobs.filter(JOB_FILTERS[k]).length }))}
      />
      <Panel flush>
        <div className="pt-toolbar">
          <div className="pt-search">
            <SearchIcon size={16} />
            <label htmlFor="cu-jobs-q" className="visually-hidden">
              {t('customer.searchJobs')}
            </label>
            <input id="cu-jobs-q" className="lw-input" type="search" placeholder={t('customer.searchJobs')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <span className="pt-spacer" />
          <span className="pt-muted pt-small" aria-live="polite">
            {rows.length} {rows.length === 1 ? 'job' : 'jobs'}
          </span>
        </div>
        {loading ? (
          <SkeletonRows rows={5} />
        ) : rows.length === 0 ? (
          jobs.length === 0 ? (
            <EmptyState icon={BriefcaseIcon} title="No jobs yet" text="Your quote requests and bookings will appear here." action={<Link to="/request-quote" className="lw-btn lw-btn-primary">{t('customer.requestQuote')}</Link>} />
          ) : (
            <EmptyState
              icon={SearchIcon}
              title="No jobs match"
              text={q ? `Nothing matches “${q}” in this view.` : 'No jobs at this stage right now.'}
              action={
                <button
                  type="button"
                  className="lw-btn lw-btn-outline"
                  onClick={() => {
                    setQ('');
                    setTab('all');
                  }}
                >
                  Show all jobs
                </button>
              }
            />
          )
        ) : (
          <div className="pt-table-wrap">
            <table className="cu-ledger cu-ledger--full">
              <thead>
                <tr>
                  <th scope="col">{t('customer.col.job')}</th>
                  <th scope="col">{t('customer.col.trader')}</th>
                  <th scope="col">Progress</th>
                  <th scope="col">{t('customer.col.requested')}</th>
                  <th scope="col" className="num">Amount</th>
                  <th scope="col" className="num">{t('customer.col.updated')}</th>
                  <th scope="col" className="num">Next step</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((j) => (
                  <tr key={j.id} className="is-clickable" onClick={() => navigate(`/customer/jobs/${j.id}`)}>
                    <td>
                      <Link to={`/customer/jobs/${j.id}`} className="cu-ledger-title" onClick={(e) => e.stopPropagation()}>
                        {j.title}
                      </Link>
                      <span className="cu-ledger-sub">
                        {j.id}, {j.category}
                      </span>
                      {j.urgency?.startsWith('Emergency') && !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage) && <span className="cu-ledger-flag">Emergency</span>}
                    </td>
                    <td>
                      {j.traderName}
                      {j.distance && <span className="cu-ledger-sub">{j.distance}</span>}
                    </td>
                    <td>
                      <JobTrack job={j} />
                    </td>
                    <td className="cu-nowrap">{fmtDate(j.createdAt)}</td>
                    <td className="num">
                      <span className="cu-amount">
                        <JobAmount job={j} />
                      </span>
                    </td>
                    <td className="num pt-muted cu-nowrap">{timeAgo(j.updatedAt)}</td>
                    <td className="num">
                      <NextStep job={j} />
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
