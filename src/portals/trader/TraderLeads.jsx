import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { ColumnsIcon, DownloadIcon, InboxIcon, ListIcon, SearchIcon } from '../../components/Icons';
import { JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { downloadCSV, downloadTablePDF, JOB_CSV_COLUMNS } from '../../utils/exporters';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { EmptyState, PageHead, Panel, Segmented, Skeleton, SkeletonRows, StageBadge, useLoad, useUrlState } from '../../portal/ui';
import { hasTraderPermission, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { isCompany } from '../../services/marketplaceService';
import { useTeam, useTraderJobs } from './common';

const value = (j) => (j.proposal ? formatGBP(j.proposal.total) : null);

export default function TraderLeads() {
  const { t } = useTranslation();
  const { myTrader, currentUser, assignJob } = useMarketplace();
  const jobs = useTraderJobs();
  const team = useTeam();
  const canLeads = hasTraderPermission(currentUser, 'leads');
  const showAssign = hasTraderPermission(currentUser, 'assign') && isCompany(myTrader);
  const [who, setWho] = useUrlState('who', 'all');
  const nameOf = (id) => team.find((m) => m.id === id)?.name;
  const [view, setView] = useUrlState('view', 'board');
  const [stage, setStage] = useUrlState('stage', 'all');
  const [q, setQ] = useUrlState('q', '');
  const [sort, setSort] = useUrlState('sort', 'updated');
  const loading = useLoad(`leads-${view}`);
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = jobs.filter((j) => !s || [j.id, j.title, j.customer, j.postcode, j.category].some((x) => String(x || '').toLowerCase().includes(s)));
    if (view === 'table' && stage !== 'all') list = list.filter((j) => j.stage === stage);
    if (showAssign && who === 'unassigned') list = list.filter((j) => !j.assignedTo && !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage));
    if (showAssign && who === 'mine') list = list.filter((j) => j.assignedTo === currentUser.id);
    if (sort === 'value') list = [...list].sort((a, b) => (b.proposal?.total || 0) - (a.proposal?.total || 0));
    if (sort === 'created') list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  }, [jobs, q, stage, sort, view, who, showAssign, currentUser.id]);

  const countBy = (s) => jobs.filter((j) => j.stage === s).length;
  const exportName = `${myTrader.name.replace(/\W+/g, '-').toLowerCase()}-jobs`;

  return (
    <>
      <PageHead
        title={canLeads ? t('nav.leads') : t('nav.myJobs')}
        description={canLeads ? 'Every enquiry from first message to payment. Stages move as you quote, the customer locks, you invoice and Klarna pays.' : 'Jobs assigned to you. Chat with the customer, send quotes and mark work complete.'}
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
              <DownloadIcon size={16} /> {t('action.exportPdf')}
            </button>
          </>
        }
      />

      <div className="tr-leadbar">
        <Segmented
          label="Pipeline view"
          value={view}
          onChange={setView}
          options={[
            { value: 'board', label: <><ColumnsIcon size={14} /> {t('trader.board')}</> },
            { value: 'table', label: <><ListIcon size={14} /> {t('trader.table')}</> },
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
            label="Filter by assignee"
            value={who}
            onChange={setWho}
            options={[
              { value: 'all', label: 'Everyone' },
              { value: 'unassigned', label: 'Unassigned', count: jobs.filter((j) => !j.assignedTo && !['PAID & CLOSED', 'CANCELLED', 'DECLINED'].includes(j.stage)).length },
              { value: 'mine', label: 'Mine' },
            ]}
          />
        )}
        <span className="pt-muted pt-small tr-hint">Open a job to quote, lock, invoice or decline. The stage follows.</span>
      </div>

      {view === 'board' ? (
        loading ? (
          <div className="pt-board" aria-busy="true">
            {JOB_STAGES.map((s) => (
              <div className="pt-col" key={s}>
                <Skeleton width="60%" />
                <Skeleton height={86} />
                <Skeleton height={86} />
              </div>
            ))}
          </div>
        ) : (
          <div className="pt-board" aria-label="Pipeline board">
            {JOB_STAGES.map((s) => {
              const col = filtered.filter((j) => j.stage === s);
              return (
                <section className="pt-col" key={s} aria-label={`${t(`stage.${s}`)}, ${col.length}`}>
                  <div className="pt-col-head">
                    {t(`stage.${s}`)} <span>{col.length}</span>
                  </div>
                  {col.length === 0 && <div className="pt-col-empty">{q ? 'No matches' : 'Nothing here'}</div>}
                  {col.map((j) => (
                    <Link key={j.id} to={`/trader/jobs/${j.id}`} className="pt-lead">
                      <strong>{j.title}</strong>
                      <span className="pt-muted pt-small">
                        {j.customer}, {j.postcode}
                      </span>
                      <span className="pt-lead-meta">
                        <b>{value(j) || 'No quote yet'}</b>
                        <span>{timeAgo(j.updatedAt)}</span>
                      </span>
                      {showAssign && <span className="pt-small tr-assignee">{j.assignedTo ? `Assigned to ${nameOf(j.assignedTo) || 'former member'}` : 'Unassigned'}</span>}
                      {j.proposal?.status === 'COUNTERED' && <span className="pt-badge pt-badge--warn">Counter-offer to answer</span>}
                      {j.dispute?.status === 'open' && <span className="pt-badge pt-badge--danger">Dispute open</span>}
                    </Link>
                  ))}
                </section>
              );
            })}
          </div>
        )
      ) : (
        <Panel flush>
          <div className="pt-toolbar">
            <div className="pt-row">
              <label htmlFor="lead-stage" className="visually-hidden">
                Filter by stage
              </label>
              <select id="lead-stage" className="lw-select pt-select-compact" value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="all">All stages ({jobs.length})</option>
                {JOB_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {t(`stage.${s}`)} ({countBy(s)})
                  </option>
                ))}
                <option value="DECLINED">
                  {t('stage.DECLINED')} ({countBy('DECLINED')})
                </option>
                <option value="CANCELLED">
                  {t('stage.CANCELLED')} ({countBy('CANCELLED')})
                </option>
              </select>
            </div>
            <span className="pt-spacer" />
            <div className="pt-row">
              <label htmlFor="lead-sort" className="pt-muted pt-small">
                Sort
              </label>
              <select id="lead-sort" className="lw-select pt-select-compact" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="updated">Last activity</option>
                <option value="created">Newest request</option>
                <option value="value">Highest value</option>
              </select>
            </div>
          </div>
          {loading ? (
            <SkeletonRows rows={5} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={InboxIcon}
              title={jobs.length ? 'No jobs match these filters' : 'No leads yet'}
              text={jobs.length ? 'Clear the search or choose another stage.' : canManageBusiness ? 'Customers who request a quote from your storefront appear here.' : 'Jobs your manager assigns to you appear here, with a notification.'}
              action={
                jobs.length ? (
                  <button
                    type="button"
                    className="lw-btn lw-btn-outline"
                    onClick={() => {
                      setQ('');
                      setStage('all');
                      setWho('all');
                    }}
                  >
                    Clear filters
                  </button>
                ) : canManageBusiness && (
                  <Link className="lw-btn lw-btn-outline" to="/trader/storefront">
                    Improve your storefront
                  </Link>
                )
              }
            />
          ) : (
            <div className="pt-table-wrap">
              <table className="pt-table pt-table--stack">
                <thead>
                  <tr>
                    <th scope="col">Job</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Stage</th>
                    <th scope="col" className="num">Value</th>
                    {showAssign && <th scope="col">Assigned to</th>}
                    <th scope="col">Invoice</th>
                    <th scope="col" className="num">Last activity</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((j) => (
                    <tr key={j.id} className="is-clickable" onClick={(e) => !['A', 'SELECT', 'OPTION'].includes(e.target.tagName) && navigate(`/trader/jobs/${j.id}`)}>
                      <td data-label="">
                        <div className="pt-cell-title">
                          <Link to={`/trader/jobs/${j.id}`}>{j.title}</Link>
                          <span>
                            {j.id}, requested {fmtDate(j.createdAt)}
                          </span>
                        </div>
                      </td>
                      <td data-label="Customer">
                        <div className="pt-cell-title">
                          <span>{j.customer}</span>
                          <span>{j.postcode}</span>
                        </div>
                      </td>
                      <td data-label="Stage">
                        <StageBadge stage={j.stage} />
                      </td>
                      <td data-label="Value" className="num">
                        {value(j) || <span className="pt-muted">None</span>}
                      </td>
                      {showAssign && (
                        <td data-label="Assigned to" onClick={(e) => e.stopPropagation()}>
                          <label htmlFor={`as-${j.id}`} className="visually-hidden">Assign {j.id}</label>
                          <select id={`as-${j.id}`} className="lw-select tr-assign" value={j.assignedTo || ''} onChange={(e) => assignJob(j.id, e.target.value || null)}>
                            <option value="">Unassigned</option>
                            {team.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({TEAM_ROLES[teamRoleOf(m)]})
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td data-label="Invoice">{j.invoice ? `${j.invoice.number}, ${j.invoice.status.toLowerCase()}` : <span className="pt-muted">None</span>}</td>
                      <td data-label="Last activity" className="num">
                        {timeAgo(j.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}
