// Company work (spec 4.4, the worker's side): roster invitations, the companies an
// individual provider works for, and the work orders those companies dispatch to them.

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useMarketplace } from '../../hooks/useMarketplace';
import { assignmentsForWorker, companiesForWorker, rosterInvitesFor } from '../../services/enterpriseService';
import { findTrader, isCompany } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import { Badge, ConfirmDialog, EmptyState, PageHead, Panel, SkeletonRows, StatRow, Tabs, useLoad, useUrlState } from '../../portal/ui';
import '../../styles/v2-workforce.css';

const OPEN = ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'];
const LABEL = { ASSIGNED: 'New', ACCEPTED: 'Accepted', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', DECLINED: 'Declined', CANCELLED: 'Cancelled', REASSIGNED: 'Reassigned' };
const TONE = { ASSIGNED: 'info', ACCEPTED: 'sch', IN_PROGRESS: 'neg', COMPLETED: 'ok', DECLINED: 'danger', CANCELLED: 'off', REASSIGNED: 'off' };
const byNewest = (a, b) => new Date(b.completedAt || b.assignedAt) - new Date(a.completedAt || a.assignedAt);

export default function TraderCompanyWork() {
  const { t } = useTranslation();
  const { rawState, currentUser, myTrader, respondRosterInvite, endRosterLink, updateAssignmentStatus, showToast } = useMarketplace();
  const [show, setShow] = useUrlState('show', 'open');
  const [declining, setDeclining] = useState(null);
  const [leaving, setLeaving] = useState(null);
  const [dialogError, setDialogError] = useState('');
  const [rowError, setRowError] = useState(null); // { id, text }
  const loading = useLoad('trader-company-work');

  const invites = useMemo(() => rosterInvitesFor(rawState, currentUser.id), [rawState, currentUser.id]);
  const companies = useMemo(() => companiesForWorker(rawState, currentUser.id), [rawState, currentUser.id]);
  const work = useMemo(() => assignmentsForWorker(rawState, currentUser.id).sort(byNewest), [rawState, currentUser.id]);
  const ownCompany = isCompany(myTrader);

  const open = work.filter((a) => OPEN.includes(a.status));
  const done = work.filter((a) => a.status === 'COMPLETED');
  const other = work.filter((a) => !OPEN.includes(a.status) && a.status !== 'COMPLETED');
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const doneThisMonth = done.filter((a) => a.completedAt && new Date(a.completedAt) >= monthStart);
  const sum = (list) => list.reduce((s, a) => s + (a.internalWorkerPrice || 0), 0);

  const tabs = [
    { value: 'open', label: 'Open', count: open.length },
    { value: 'done', label: 'Completed', count: done.length },
    ...(other.length ? [{ value: 'other', label: 'Declined or cancelled', count: other.length }] : []),
  ];
  const tab = tabs.some((x) => x.value === show) ? show : 'open';
  const visible = tab === 'open' ? open : tab === 'done' ? done : other;

  const move = (a, status, verb) => {
    setRowError(null);
    const res = updateAssignmentStatus.silent(a.id, status);
    if (res.ok) showToast(`${a.id} ${verb}`);
    else setRowError({ id: a.id, text: res.error });
  };

  const answer = (link, accept) => {
    const res = respondRosterInvite.silent(link.id, accept);
    const name = findTrader(rawState, link.companyId)?.name || 'the company';
    showToast(res.ok ? (accept ? `You joined ${name}’s roster` : `Invitation from ${name} declined`) : res.error);
  };

  const nothingYet = !loading && !invites.length && !companies.length && !work.length;

  return (
    <div className="tp">
      <PageHead
        title={t('nav.companyWork', 'Company work')}
        description={ownCompany ? `Work orders dispatched to you by ${myTrader.name}.` : 'Invitations and work orders from companies whose roster you are on. Each company sets the payout per job.'}
      />

      {nothingYet ? (
        <Panel>
          <EmptyState
            title={ownCompany ? 'No work orders yet' : 'You are not on a company roster yet'}
            text={
              ownCompany
                ? 'When a manager dispatches an internal work order to you, it shows up here.'
                : 'Companies on Local Workman invite verified individual providers to their roster and dispatch overflow work to them. A complete storefront and verified credentials help them find you.'
            }
            action={
              !ownCompany && (
                <Link to="/trader/storefront" className="lw-btn lw-btn-outline">
                  Improve your storefront
                </Link>
              )
            }
          />
        </Panel>
      ) : (
        <>
          {(loading || invites.length > 0) && (
            <Panel flush title="Roster invitations" description="Joining a roster lets the company send you work. You keep your own account and customers.">
              {loading ? (
                <SkeletonRows rows={1} />
              ) : (
                <div className="pt-table-wrap">
                  <table className="pt-table pt-table--stack">
                    <thead>
                      <tr>
                        <th scope="col">Company</th>
                        <th scope="col">Message</th>
                        <th scope="col" className="num">Rate</th>
                        <th scope="col" className="num">
                          <span className="tu-faint">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {invites.map((r) => {
                        const co = findTrader(rawState, r.companyId);
                        return (
                          <tr key={r.id}>
                            <td data-label="">
                              <div className="pt-cell-title">
                                <strong>{co?.company?.legalName || co?.name}</strong>
                                <span>
                                  {co?.area}
                                  {co?.verified ? ', verified company' : ''}
                                </span>
                                <span>
                                  Sent by {r.invitedBy} {timeAgo(r.invitedAt)}
                                </span>
                              </div>
                            </td>
                            <td data-label="Message">{r.message ? <span className="wf-quote" style={{ margin: 0, display: 'block' }}>{r.message}</span> : <span className="tu-faint">No message</span>}</td>
                            <td data-label="Rate" className="num wf-money">
                              {formatGBP(r.defaultRate)}/hr
                            </td>
                            <td data-label="" className="num">
                              <div className="wf-actions">
                                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => answer(r, true)}>
                                  Accept<span className="visually-hidden"> invitation from {co?.name}</span>
                                </button>
                                <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => answer(r, false)}>
                                  Decline<span className="visually-hidden"> invitation from {co?.name}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}

          {(loading || work.length > 0 || companies.length > 0) && (
            <Panel flush>
              <StatRow
                items={[
                  { label: 'Open work orders', value: loading ? '–' : open.length },
                  { label: 'Open payout', value: loading ? '–' : formatGBP(sum(open)) },
                  { label: 'Completed this month', value: loading ? '–' : formatGBP(sum(doneThisMonth)), sub: loading ? '' : `${doneThisMonth.length} job${doneThisMonth.length === 1 ? '' : 's'}` },
                  ...(ownCompany ? [] : [{ label: 'Companies', value: loading ? '–' : companies.length }]),
                ]}
              />
            </Panel>
          )}

          <Panel flush title="Work orders">
            <Tabs label="Work orders" tabs={tabs} value={tab} onChange={setShow} />
            {loading ? (
              <SkeletonRows rows={3} />
            ) : visible.length === 0 ? (
              <EmptyState
                title={tab === 'open' ? 'No open work orders' : tab === 'done' ? 'Nothing completed yet' : 'Nothing here'}
                text={tab === 'open' ? 'New work from your companies shows up here with the address, time window and payout.' : 'Completed work orders and their payouts are listed here.'}
              />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table pt-table--stack">
                  <thead>
                    <tr>
                      <th scope="col">Work order</th>
                      <th scope="col">Where and when</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="num">Payout</th>
                      <th scope="col" className="num">
                        <span className="tu-faint">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((a) => {
                      const co = findTrader(rawState, a.companyId);
                      return (
                        <tr key={a.id}>
                          <td data-label="">
                            <div className="pt-cell-title">
                              <strong>{a.title}</strong>
                              <span>
                                {a.id}, {co?.name}, from {a.assignedBy} {timeAgo(a.assignedAt)}
                              </span>
                              {a.note && <span className="wf-quote">{a.note}</span>}
                            </div>
                          </td>
                          <td data-label="Where and when">
                            <span className="pt-cell-title">
                              <span className="tu-strong" style={{ fontWeight: 500 }}>
                                {a.address}
                                {a.postcode ? `, ${a.postcode}` : ''}
                              </span>
                              <span>{a.window || 'Time to be agreed'}</span>
                            </span>
                          </td>
                          <td data-label="Status">
                            <span className="pt-cell-title">
                              <Badge tone={TONE[a.status] || 'neutral'}>{LABEL[a.status] || a.status}</Badge>
                              {a.completedAt && <span>{fmtDate(a.completedAt)}</span>}
                            </span>
                          </td>
                          <td data-label="Payout" className="num wf-money">
                            {formatGBP(a.internalWorkerPrice)}
                          </td>
                          <td data-label="" className="num">
                            <div className="wf-actions">
                              {a.status === 'ASSIGNED' && (
                                <>
                                  <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => move(a, 'ACCEPTED', 'accepted')}>
                                    Accept<span className="visually-hidden"> {a.id}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="lw-btn tu-btn-quiet lw-btn-sm"
                                    onClick={() => {
                                      setDialogError('');
                                      setDeclining(a);
                                    }}
                                  >
                                    Decline<span className="visually-hidden"> {a.id}</span>
                                  </button>
                                </>
                              )}
                              {a.status === 'ACCEPTED' && (
                                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => move(a, 'IN_PROGRESS', 'started')}>
                                  Start<span className="visually-hidden"> {a.id}</span>
                                </button>
                              )}
                              {['ACCEPTED', 'IN_PROGRESS'].includes(a.status) && (
                                <button type="button" className={`lw-btn lw-btn-sm ${a.status === 'IN_PROGRESS' ? 'lw-btn-outline' : 'tu-btn-quiet'}`} onClick={() => move(a, 'COMPLETED', 'marked complete')}>
                                  Mark complete<span className="visually-hidden"> {a.id}</span>
                                </button>
                              )}
                              {a.jobId && co?.id === myTrader?.id && (
                                <Link to={`/trader/jobs/${a.jobId}`} className="lw-btn tu-btn-quiet lw-btn-sm">
                                  Open job
                                </Link>
                              )}
                              {!OPEN.includes(a.status) && !a.jobId && <span className="tu-small tu-faint">No actions</span>}
                            </div>
                            {rowError?.id === a.id && (
                              <p className="pt-help is-error" role="alert" style={{ margin: '4px 0 0' }}>
                                {rowError.text}
                              </p>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {!ownCompany && (
            <Panel flush title="My companies" description="Companies you are on the roster of.">
              {loading ? (
                <SkeletonRows rows={1} />
              ) : companies.length === 0 ? (
                <EmptyState title="Not on a roster yet" text="Accept an invitation above to start receiving work orders." />
              ) : (
                <div className="pt-table-wrap">
                  <table className="pt-table pt-table--stack">
                    <thead>
                      <tr>
                        <th scope="col">Company</th>
                        <th scope="col">Since</th>
                        <th scope="col" className="num">Default rate</th>
                        <th scope="col" className="num">Open work</th>
                        <th scope="col" className="num">
                          <span className="tu-faint">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {companies.map((r) => {
                        const co = findTrader(rawState, r.companyId);
                        const n = open.filter((a) => a.companyId === r.companyId).length;
                        return (
                          <tr key={r.id}>
                            <td data-label="">
                              <div className="pt-cell-title">
                                <strong>{co?.company?.legalName || co?.name}</strong>
                                <span>
                                  {co?.area}, invited by {r.invitedBy}
                                </span>
                              </div>
                            </td>
                            <td data-label="Since">{fmtDate(r.respondedAt || r.invitedAt)}</td>
                            <td data-label="Default rate" className="num wf-money">
                              {formatGBP(r.defaultRate)}/hr
                            </td>
                            <td data-label="Open work" className="num tu-num">
                              {n}
                            </td>
                            <td data-label="" className="num">
                              <div className="wf-actions">
                                <Link to="/trader/community" className="lw-btn tu-btn-quiet lw-btn-sm">
                                  Community
                                </Link>
                                <button
                                  type="button"
                                  className="lw-btn tu-btn-quiet tu-danger lw-btn-sm"
                                  onClick={() => {
                                    setDialogError('');
                                    setLeaving(r);
                                  }}
                                >
                                  Leave roster<span className="visually-hidden"> of {co?.name}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!declining}
        onClose={() => setDeclining(null)}
        title={`Decline ${declining?.id}?`}
        description={`${findTrader(rawState, declining?.companyId)?.name || 'The company'} is told straight away so they can send it to someone else.`}
        confirmLabel="Decline work order"
        danger
        error={dialogError}
        onConfirm={() => {
          const res = updateAssignmentStatus.silent(declining.id, 'DECLINED');
          if (res.ok) {
            showToast(`${declining.id} declined`);
            setDeclining(null);
          } else setDialogError(res.error);
        }}
      />

      <ConfirmDialog
        open={!!leaving}
        onClose={() => setLeaving(null)}
        title={`Leave ${findTrader(rawState, leaving?.companyId)?.name || 'this company'}’s roster?`}
        description={(() => {
          const n = leaving ? open.filter((a) => a.companyId === leaving.companyId).length : 0;
          return n ? `Your ${n} open work order${n === 1 ? ' is' : 's are'} cancelled and the company is told. Your own account is not affected.` : 'The company is told. Your own account is not affected.';
        })()}
        confirmLabel="Leave roster"
        danger
        error={dialogError}
        onConfirm={() => {
          const name = findTrader(rawState, leaving.companyId)?.name;
          const res = endRosterLink.silent(leaving.id);
          if (res.ok) {
            showToast(`You left ${name}’s roster`);
            setLeaving(null);
          } else setDialogError(res.error);
        }}
      />
    </div>
  );
}
