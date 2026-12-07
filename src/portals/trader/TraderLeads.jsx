import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { ColumnsIcon, DownloadIcon, InboxIcon, ListIcon, SearchIcon } from '../../components/Icons';
import { JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV, downloadTablePDF, JOB_CSV_COLUMNS } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { EmptyState, PageHead, Segmented, Skeleton, SkeletonRows, StageBadge, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { hasTraderPermission, isCompany, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { useTeam, useTraderJobs } from './common';

const PAGE_SIZE = 25;
const DONE = ['PAID & CLOSED', 'CANCELLED', 'DECLINED'];
const isEmergency = (urgency) => /^emergency/i.test(urgency || '');
const isUrgentToday = (urgency) => /^urgent/i.test(urgency || '');
const value = (j) => (j.proposal ? formatGBP(j.proposal.total) : null);
const invoiceText = (inv) => {
  if (!inv) return null;
  if (inv.status === 'PAID') return `${inv.number}, paid`;
  if (inv.status === 'DUE' && inv.dueAt) return `${inv.number}, due ${fmtDate(inv.dueAt)}`;
  return `${inv.number}, ${String(inv.status || '').toLowerCase()}`;
};
// A small control inside a table row: 30px like the design's compact select
const rowSelect = { height: 30, minHeight: 30, fontSize: 13, paddingBlock: 0 };

export default function TraderLeads() {
  const { t } = useTranslation();
  const { myTrader, currentUser, assignJob, canManageBusiness } = useMarketplace();
  const jobs = useTraderJobs();
  const team = useTeam();
  const canLeads = hasTraderPermission(currentUser, 'leads');
  const showAssign = hasTraderPermission(currentUser, 'assign') && isCompany(myTrader);
  const [who, setWho] = useUrlState('who', 'all');
  const nameOf = (id) => team.find((m) => m.id === id)?.name;
  const [view, setView] = useUrlState('view', 'table');
  const [stage, setStage] = useUrlState('stage', 'all');
  const [q, setQ] = useUrlState('q', '');
  const [sort, setSort] = useUrlState('sort', 'updated');
  const loading = useLoad(`leads-${view}`);
  const navigate = useNavigate();

  // Search and assignee narrow everything; the stage tabs count what is left
  const scoped = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = jobs.filter((j) => !s || [j.id, j.title, j.customer, j.postcode, j.category].some((x) => String(x || '').toLowerCase().includes(s)));
    if (showAssign && who === 'unassigned') list = list.filter((j) => !j.assignedTo && !DONE.includes(j.stage));
    if (showAssign && who === 'mine') list = list.filter((j) => j.assignedTo === currentUser.id);
    if (sort === 'value') list = [...list].sort((a, b) => (b.proposal?.total || 0) - (a.proposal?.total || 0));
    if (sort === 'created') list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  }, [jobs, q, sort, who, showAssign, currentUser.id]);

  const filtered = useMemo(() => (view === 'table' && stage !== 'all' ? scoped.filter((j) => j.stage === stage) : scoped), [scoped, view, stage]);

  const countBy = (s) => scoped.filter((j) => j.stage === s).length;
  const unassignedCount = jobs.filter((j) => !j.assignedTo && !DONE.includes(j.stage)).length;
  const exportName = `${myTrader.name.replace(/\W+/g, '-').toLowerCase()}-jobs`;

  // Stage tabs: the five pipeline stages, plus declined and cancelled once there is something in them
  const stageTabs = [
    { value: 'all', label: 'All', count: scoped.length },
    ...JOB_STAGES.map((s) => ({ value: s, label: t(`stage.${s}`), count: countBy(s) })),
    ...['DECLINED', 'CANCELLED'].filter((s) => stage === s || countBy(s) > 0).map((s) => ({ value: s, label: t(`stage.${s}`), count: countBy(s) })),
  ];

  // Pages reset to the first whenever a filter changes
  const filterKey = `${q}|${stage}|${who}|${sort}`;
  const [pager, setPager] = useState({ key: filterKey, page: 0 });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = pager.key === filterKey ? Math.min(pager.page, pages - 1) : 0;
  const goPage = (p) => setPager({ key: filterKey, page: p });
  const start = page * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const countLine =
    pages > 1 ? `Showing ${start + 1} to ${start + pageRows.length} of ${filtered.length} leads` : `Showing ${filtered.length} of ${jobs.length} leads`;

  const clearFilters = () => {
    setQ('');
    setStage('all');
    setWho('all');
  };

  const whoLabel = (j) => {
    if (!j.assignedTo) return 'Unassigned';
    const name = nameOf(j.assignedTo);
    return name ? name.split(' ')[0] : 'Former member';
  };

  const flags = (j) => (
    <>
      {j.proposal?.status === 'COUNTERED' && <span className="pt-badge pt-badge--warn">Counter-offer to answer</span>}
      {j.dispute?.status === 'open' && <span className="pt-badge pt-badge--danger">Dispute open</span>}
    </>
  );

  return (
    <div className="tp">
      <PageHead
        title={canLeads ? t('nav.leads') : t('nav.myJobs')}
        description={canLeads ? 'Every inquiry, from first message to paid.' : 'Jobs assigned to you. Chat with the customer, send quotes and mark work complete.'}
        actions={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => downloadCSV(filtered, JOB_CSV_COLUMNS, `${exportName}.csv`)}>
              <DownloadIcon size={16} /> {t('action.exportCsv')}
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-outline"
              onClick={() =>
                downloadTablePDF({
                  title: `${myTrader.name}: jobs ledger`,
                  columns: JOB_CSV_COLUMNS.filter((c) => !['Created', 'Updated', 'Klarna ref', 'Category'].includes(c.label)),
                  rows: filtered,
                  filename: `${exportName}.pdf`,
                })
              }
            >
              {t('action.exportPdf')}
            </button>
          </>
        }
      />

      <section className="pt-panel" aria-label="Lead pipeline">
        <div className="pt-toolbar">
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'table', label: <><ListIcon size={15} /> {t('trader.table')}</> },
              { value: 'board', label: <><ColumnsIcon size={15} /> {t('trader.board')}</> },
            ]}
          />
          <div className="pt-search">
            <SearchIcon size={16} />
            <label htmlFor="lead-q" className="visually-hidden">
              Search leads
            </label>
            <input id="lead-q" className="lw-input" type="search" placeholder="Customer, postcode or job" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {showAssign && (
            <Segmented
              label="Assigned to"
              value={who}
              onChange={setWho}
              options={[
                { value: 'all', label: 'Everyone' },
                { value: 'unassigned', label: 'Unassigned', count: unassignedCount },
                { value: 'mine', label: 'Mine' },
              ]}
            />
          )}
          <div style={{ marginInlineStart: 'auto', width: 180, maxWidth: '100%' }}>
            <label htmlFor="lead-sort" className="visually-hidden">
              Sort by
            </label>
            <select id="lead-sort" className="lw-select" style={{ height: 36 }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="updated">Last activity</option>
              <option value="created">Newest request</option>
              <option value="value">Highest value</option>
            </select>
          </div>
        </div>

        {view === 'table' ? (
          <>
            <Tabs label="Stage" value={stage} onChange={setStage} tabs={stageTabs} />
            {loading ? (
              <SkeletonRows rows={5} />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={InboxIcon}
                title={jobs.length ? 'No leads match these filters' : 'No leads yet'}
                text={
                  jobs.length
                    ? showAssign
                      ? 'Try another stage or show everyone’s leads.'
                      : 'Clear the search or choose another stage.'
                    : canManageBusiness
                      ? 'Customers who request a quote from your storefront appear here.'
                      : 'Jobs your manager assigns to you appear here, with a notification.'
                }
                action={
                  jobs.length ? (
                    <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={clearFilters}>
                      Clear filters
                    </button>
                  ) : (
                    canManageBusiness && (
                      <Link className="lw-btn lw-btn-outline lw-btn-sm" to="/trader/storefront">
                        Improve your storefront
                      </Link>
                    )
                  )
                }
              />
            ) : (
              <>
                <div className="pt-table-wrap">
                  <table className="pt-table pt-table--stack">
                    <thead>
                      <tr>
                        <th scope="col">Job</th>
                        <th scope="col">Customer</th>
                        <th scope="col">Stage</th>
                        <th scope="col" className="num">
                          Value
                        </th>
                        {showAssign && <th scope="col">Assigned to</th>}
                        <th scope="col">Invoice</th>
                        <th scope="col" className="num">
                          Last activity
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((j) => {
                        const inv = invoiceText(j.invoice);
                        const urgent = isEmergency(j.urgency) || isUrgentToday(j.urgency);
                        return (
                          <tr key={j.id} className="is-clickable" onClick={(e) => !['A', 'SELECT', 'OPTION'].includes(e.target.tagName) && navigate(`/trader/jobs/${j.id}`)}>
                            <td data-label="" style={{ minWidth: 280 }}>
                              <div className="pt-cell-title">
                                <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                                <span className="tu-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                                  <span>{j.id}</span>
                                  {urgent && <span className={`pt-badge ${isEmergency(j.urgency) ? 'pt-badge--danger' : 'pt-badge--warn'}`}>{j.urgency}</span>}
                                  {flags(j)}
                                </span>
                              </div>
                            </td>
                            <td data-label="Customer">
                              <div className="pt-cell-title">
                                <span className="tu-strong" style={{ fontWeight: 400, fontSize: 14 }}>
                                  {j.customer}
                                </span>
                                <span>{j.postcode}</span>
                              </div>
                            </td>
                            <td data-label="Stage">
                              <StageBadge stage={j.stage} />
                            </td>
                            <td data-label="Value" className="num tu-num">
                              <div className="pt-cell-title" style={{ alignItems: 'flex-end' }}>
                                {value(j) ? <span className="tu-strong" style={{ fontSize: 14 }}>{value(j)}</span> : <span className="tu-faint" style={{ fontSize: 14 }}>No quote yet</span>}
                                {j.proposal?.status === 'COUNTERED' && j.proposal.counter?.amount != null && <span>Offer {formatGBP(j.proposal.counter.amount)}</span>}
                              </div>
                            </td>
                            {showAssign && (
                              <td data-label="Assigned to" className="tu-mid" style={{ minWidth: 168 }} onClick={(e) => e.stopPropagation()}>
                                <label htmlFor={`as-${j.id}`} className="visually-hidden">
                                  Assign {j.id}
                                </label>
                                <select id={`as-${j.id}`} className="lw-select" style={rowSelect} value={j.assignedTo || ''} onChange={(e) => assignJob(j.id, e.target.value || null)}>
                                  <option value="">Unassigned</option>
                                  {team.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name} ({TEAM_ROLES[teamRoleOf(m)]})
                                    </option>
                                  ))}
                                </select>
                              </td>
                            )}
                            <td data-label="Invoice" className="tu-nowrap">
                              {inv || <span className="tu-faint">None</span>}
                            </td>
                            <td data-label="Last activity" className="num tu-faint">
                              {timeAgo(j.updatedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="pt-panel-foot" style={{ justifyContent: 'space-between' }}>
                  <span className="tu-small tu-faint" aria-live="polite">
                    {countLine}
                  </span>
                  <div className="tu-row">
                    <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" disabled={page === 0} onClick={() => goPage(page - 1)}>
                      Previous
                    </button>
                    <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" disabled={page >= pages - 1} onClick={() => goPage(page + 1)}>
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        ) : loading ? (
          <div className="tu-board" aria-busy="true">
            {JOB_STAGES.map((s) => (
              <div className="tu-col" key={s}>
                <Skeleton width="60%" />
                <Skeleton height={86} />
                <Skeleton height={86} />
              </div>
            ))}
          </div>
        ) : (
          <div className="tu-board" aria-label="Pipeline board">
            {JOB_STAGES.map((s) => {
              const col = filtered.filter((j) => j.stage === s);
              return (
                <section className="tu-col" key={s} aria-label={`${t(`stage.${s}`)}, ${col.length}`}>
                  <div className="tu-col-head">
                    {t(`stage.${s}`)}
                    <span>{col.length}</span>
                  </div>
                  {col.length === 0 && <span className="tu-small tu-faint" style={{ padding: '0 2px' }}>{q ? 'No matches' : 'Nothing here'}</span>}
                  {col.map((j) => (
                    <Link key={j.id} to={`/trader/jobs/${j.id}`} className="tu-card">
                      <span className="tu-strong" style={{ lineHeight: 1.35 }}>
                        {j.title}
                      </span>
                      <span className="tu-small tu-muted">
                        {j.customer}, {j.postcode}
                      </span>
                      {(j.proposal?.status === 'COUNTERED' || j.dispute?.status === 'open') && (
                        <span className="tu-row" style={{ flexWrap: 'wrap', gap: 6 }}>
                          {flags(j)}
                        </span>
                      )}
                      <span className="tu-card-foot">
                        <span className={`tu-num ${value(j) ? 'tu-strong' : 'tu-faint'}`}>{value(j) || 'No quote yet'}</span>
                        <span>{showAssign ? `${whoLabel(j)}, ${timeAgo(j.updatedAt)}` : timeAgo(j.updatedAt)}</span>
                      </span>
                    </Link>
                  ))}
                </section>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
