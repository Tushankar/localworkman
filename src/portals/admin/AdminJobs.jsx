import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BriefcaseIcon } from '../../components/Icons';
import { JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV, downloadTablePDF, JOB_CSV_COLUMNS } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { EmptyState, PageHead, Panel, SkeletonRows, useLoad, useUrlState } from '../../portal/ui';
import { ExportButtons, Pager, SearchBox, usePaged } from './adminKit';
import JobsTable, { jobValue } from './JobsTable';

const STAGES = [...JOB_STAGES, 'CANCELLED', 'DECLINED'];

export default function AdminJobs() {
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const [q, setQ] = useUrlState('q', '');
  const [stage, setStage] = useUrlState('stage', 'all');
  const loading = useLoad('admin-jobs');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return [...s.jobs]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .filter(
        (j) =>
          (stage === 'all' || (stage === 'disputed' ? j.dispute?.status === 'open' : j.stage === stage)) &&
          (!needle || [j.id, j.title, j.customer, j.traderName, j.postcode, j.invoice?.number, j.klarna?.ref].join(' ').toLowerCase().includes(needle))
      );
  }, [s.jobs, q, stage]);
  const paged = usePaged(list, 20);

  const pdf = () =>
    downloadTablePDF({
      title: 'Jobs ledger',
      columns: [
        { key: 'id', label: 'Job' },
        { key: 'title', label: 'Title' },
        { key: 'customer', label: 'Customer' },
        { key: 'traderName', label: 'Trader' },
        { key: 'stage', label: 'Stage' },
        { label: 'Value', value: (j) => (jobValue(j) != null ? formatGBP(jobValue(j)) : '') },
        { label: 'Klarna', value: (j) => j.klarna?.status || '' },
        { label: 'Updated', value: (j) => fmtDate(j.updatedAt) },
      ],
      rows: list,
      filename: 'jobs.pdf',
    });

  return (
    <>
      <PageHead
        title={t('admin.jobs')}
        description="Every job across the marketplace, from request to Klarna payout."
        actions={<ExportButtons onCsv={() => downloadCSV(list, JOB_CSV_COLUMNS, 'jobs.csv')} onPdf={pdf} />}
      />
      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search jobs" placeholder="Job ID, name, postcode, invoice or Klarna ref" value={q} onChange={setQ} />
          <div className="pt-spacer" />
          <label className="visually-hidden" htmlFor="job-stage">
            Stage
          </label>
          <select id="job-stage" className="lw-select" style={{ width: 'auto', minWidth: 200 }} value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="all">All stages ({s.jobs.length})</option>
            <option value="disputed">Open disputes ({s.jobs.filter((j) => j.dispute?.status === 'open').length})</option>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {t(`stage.${st}`)} ({s.jobs.filter((j) => j.stage === st).length})
              </option>
            ))}
          </select>
        </div>
        {loading ? (
          <SkeletonRows rows={6} />
        ) : list.length === 0 ? (
          <EmptyState icon={BriefcaseIcon} title="No jobs match" text="Change the stage or search to see more." action={<button type="button" className="lw-btn lw-btn-outline" onClick={() => { setQ(''); setStage('all'); }}>Clear filters</button>} />
        ) : (
          <JobsTable jobs={paged.rows} />
        )}
        <Pager {...paged} />
      </Panel>
    </>
  );
}
