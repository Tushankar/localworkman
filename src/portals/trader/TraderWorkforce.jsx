// Workforce console (spec 4.4): dispatch customer jobs and internal work orders to the
// in-house team, roster providers and external workers at an internal payout; manage the
// roster, hire verified individuals from the platform and onboard external technicians.

import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CircleAlert, CircleCheck, Plus, Search, Star } from 'lucide-react';
import { OPEN_STAGES } from '../../constants/defaultState';
import {
  ADDRESS_DOC_TYPES,
  GRADE_LEVELS,
  ID_DOC_TYPES,
  MIN_CERT_OPTIONS,
  NATIONALITY_OPTIONS,
  needsRightToWork,
  topGradeLabel,
  verifiedCerts,
} from '../../constants/qualifications';
import { useMarketplace } from '../../hooks/useMarketplace';
import {
  assignmentsForCompany,
  dispatchablePeople,
  findPacket,
  packetStage,
  rosterFor,
} from '../../services/enterpriseService';
import { findTrader, findUser, hasTraderPermission, isCompany, TEAM_ROLES, teamRoleOf } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate, timeAgo } from '../../utils/time';
import {
  Avatar,
  Badge,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  MoneyInput,
  PageHead,
  Panel,
  Segmented,
  SkeletonRows,
  StageBadge,
  StatRow,
  Tabs,
  useLoad,
  useUrlState,
} from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { useTeam } from './common';
import '../../styles/v2-workforce.css';

// ---------- shared helpers ----------

const OPEN_ASSIGNMENT = ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'];
const ASSIGN_LABEL = { ASSIGNED: 'Assigned', ACCEPTED: 'Accepted', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', DECLINED: 'Declined', CANCELLED: 'Cancelled', REASSIGNED: 'Reassigned' };
const ASSIGN_TONE = { ASSIGNED: 'info', ACCEPTED: 'sch', IN_PROGRESS: 'neg', COMPLETED: 'ok', DECLINED: 'danger', CANCELLED: 'off', REASSIGNED: 'off' };
const ROSTER_LABEL = { invited: 'Invited', active: 'Active', pending_verification: 'Pending verification', rejected: 'Rejected' };
const ROSTER_TONE = { invited: 'info', active: 'ok', pending_verification: 'warn', rejected: 'danger' };
const STAGE_LABEL = {
  queued: ['With verification team', 'warn'],
  ai_flagged: ['AI flagged', 'danger'],
  clarification: ['More information needed', 'warn'],
  rejected: ['Rejected', 'danger'],
  verified: ['Verified', 'ok'],
  draft: ['Not submitted', 'off'],
  not_started: ['Not submitted', 'off'],
};
const KIND_LABEL = { team: 'In-house team', platform: 'Platform providers', external: 'External workers' };
const WORK_RIGHTS = [
  { value: 'self-employed', label: 'Self-employed work permitted' },
  { value: 'employed', label: 'Employment permitted' },
  { value: 'none', label: 'No work rights' },
];

const byNewest = (a, b) => new Date(b.assignedAt) - new Date(a.assignedAt);
const rate = (r) => (Number(r) > 0 ? `${formatGBP(r)}/hr` : 'No set rate');

function AssignmentBadge({ status }) {
  return <Badge tone={ASSIGN_TONE[status] || 'neutral'}>{ASSIGN_LABEL[status] || status}</Badge>;
}

/** Verification state of a roster entry: external packets or the provider's own KYC */
function rosterVerification(state, link) {
  if (link.kind === 'external') {
    const packet = link.verificationId ? findPacket(state, link.verificationId) : null;
    const stage = link.status === 'active' ? 'verified' : packetStage(packet);
    const [label, tone] = STAGE_LABEL[stage] || STAGE_LABEL.draft;
    return { stage, label, tone, packet };
  }
  const trader = findTrader(state, link.workerTraderId);
  return trader?.kyc === 'verified' ? { stage: 'verified', label: 'Verified', tone: 'ok' } : { stage: 'pending', label: 'Pending', tone: 'warn' };
}

const rosterName = (state, link) => link.name || findUser(state, link.workerUserId)?.name || findTrader(state, link.workerTraderId)?.name || 'Unknown';

// ---------- page ----------

export default function TraderWorkforce() {
  const { t } = useTranslation();
  const { rawState, myTrader, currentUser } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'dispatch');
  const [dispatchFor, setDispatchFor] = useState(null); // { job } | { job: null } for an internal work order
  const loading = useLoad('trader-workforce');

  if (!isCompany(myTrader)) {
    return (
      <div className="tp">
        <PageHead title={t('nav.workforce', 'Workforce')} />
        <Panel>
          <EmptyState
            title="Workforce dispatch is part of the Company plan"
            text="Company accounts can hire verified providers onto a roster, onboard external technicians and dispatch jobs at an internal payout."
            action={
              <Link to="/trader/billing" className="lw-btn lw-btn-outline">
                See the Company plan
              </Link>
            }
          />
        </Panel>
      </div>
    );
  }
  if (!hasTraderPermission(currentUser, 'assign')) {
    return (
      <div className="tp">
        <PageHead title={t('nav.workforce', 'Workforce')} />
        <Panel>
          <EmptyState title="You do not have access to the workforce console" text="Ask your account owner for the “Assign team members” permission." />
        </Panel>
      </div>
    );
  }

  const canTeam = hasTraderPermission(currentUser, 'team');
  const roster = rosterFor(rawState, myTrader.id);
  const tabs = [
    { value: 'dispatch', label: 'Dispatch' },
    { value: 'roster', label: 'Roster', count: roster.length },
    ...(canTeam ? [{ value: 'hire', label: 'Hire from the platform' }, { value: 'external', label: 'Add external worker' }] : []),
  ];
  const active = tabs.some((x) => x.value === tab) ? tab : 'dispatch';

  return (
    <div className="tp">
      <PageHead
        title={t('nav.workforce', 'Workforce')}
        description="Dispatch work to your team, roster providers and external workers at an internal payout."
        actions={
          active === 'dispatch' && (
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => setDispatchFor({ job: null })}>
              <Plus size={16} /> New internal work order
            </button>
          )
        }
      />
      <Tabs label="Workforce sections" tabs={tabs} value={active} onChange={setTab} />

      {active === 'dispatch' && <DispatchTab loading={loading} onDispatch={(job) => setDispatchFor({ job })} />}
      {active === 'roster' && <RosterTab loading={loading} canTeam={canTeam} onHire={() => setTab('hire')} />}
      {active === 'hire' && canTeam && <HireTab loading={loading} />}
      {active === 'external' && canTeam && <ExternalTab onShowRoster={() => setTab('roster')} />}

      <DispatchDialog open={!!dispatchFor} job={dispatchFor?.job || null} onClose={() => setDispatchFor(null)} />
    </div>
  );
}

// ---------- Dispatch ----------

function DispatchTab({ loading, onDispatch }) {
  const { rawState, myTrader, myJobs, updateAssignmentStatus, showToast } = useMarketplace();
  const [show, setShow] = useUrlState('wo', 'open');
  const [cancelling, setCancelling] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const assignments = useMemo(() => assignmentsForCompany(rawState, myTrader.id).sort(byNewest), [rawState, myTrader.id]);
  const jobs = useMemo(() => {
    const open = myJobs.filter((j) => j.traderId === myTrader.id && OPEN_STAGES.includes(j.stage));
    return open
      .map((job) => ({ job, latest: assignments.find((a) => a.jobId === job.id) || null }))
      .sort((a, b) => Number(!!a.job.assignedTo) - Number(!!b.job.assignedTo) || new Date(b.job.updatedAt) - new Date(a.job.updatedAt));
  }, [myJobs, myTrader.id, assignments]);

  const openWo = assignments.filter((a) => OPEN_ASSIGNMENT.includes(a.status));
  const notDispatched = jobs.filter((r) => !r.job.assignedTo).length;
  const visible = assignments.filter((a) => (show === 'open' ? OPEN_ASSIGNMENT.includes(a.status) : show === 'done' ? !OPEN_ASSIGNMENT.includes(a.status) : true));

  const complete = (a) => {
    const res = updateAssignmentStatus.silent(a.id, 'COMPLETED');
    showToast(res.ok ? `${a.id} marked complete` : res.error);
  };

  return (
    <>
      <Panel flush>
        <StatRow
          items={[
            { label: 'Open customer jobs', value: jobs.length },
            { label: 'Waiting for dispatch', value: notDispatched },
            { label: 'Open work orders', value: openWo.length },
            { label: 'Open payout', value: formatGBP(openWo.reduce((s, a) => s + a.internalWorkerPrice, 0)) },
          ]}
        />
      </Panel>

      <Panel flush title="Open customer jobs" description="Assign each booked or quoted job to one person. Reassigning replaces the open work order.">
        {loading ? (
          <SkeletonRows rows={3} />
        ) : jobs.length === 0 ? (
          <EmptyState title="No open customer jobs" text="Jobs you win from leads appear here to dispatch. You can still send internal work orders." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">Stage</th>
                  <th scope="col" className="num">Customer price</th>
                  <th scope="col">Assigned to</th>
                  <th scope="col">Latest dispatch</th>
                  <th scope="col" className="num">Payout</th>
                  <th scope="col" className="num">Margin</th>
                  <th scope="col" className="num">
                    <span className="tu-faint">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {jobs.map(({ job, latest }) => {
                  const total = job.proposal?.total || 0;
                  const assignee = job.assignedTo ? findUser(rawState, job.assignedTo) : null;
                  const live = latest && ['REASSIGNED', 'CANCELLED', 'DECLINED'].includes(latest.status) ? null : latest;
                  const margin = total && live ? total - live.internalWorkerPrice : null;
                  return (
                    <tr key={job.id}>
                      <td data-label="">
                        <div className="pt-cell-title">
                          <Link to={`/trader/jobs/${job.id}`}>{job.title}</Link>
                          <span>
                            {job.id}, {job.customer}, {job.postcode}
                          </span>
                        </div>
                      </td>
                      <td data-label="Stage">
                        <StageBadge stage={job.stage} />
                      </td>
                      <td data-label="Customer price" className="num wf-money">
                        {total ? formatGBP(total) : <span className="tu-faint">Not quoted</span>}
                      </td>
                      <td data-label="Assigned to">
                        {assignee ? (
                          <span className="pt-cell-title">
                            <strong>{assignee.name}</strong>
                            <span>{assignee.traderId === myTrader.id ? TEAM_ROLES[teamRoleOf(assignee)] : 'Roster'}</span>
                          </span>
                        ) : (
                          <span className="tu-faint">Unassigned</span>
                        )}
                      </td>
                      <td data-label="Latest dispatch">
                        {latest ? (
                          <span className="pt-cell-title">
                            <AssignmentBadge status={latest.status} />
                            <span>
                              {latest.id}, {timeAgo(latest.assignedAt)}
                            </span>
                          </span>
                        ) : (
                          <span className="tu-faint">Not dispatched</span>
                        )}
                      </td>
                      <td data-label="Payout" className="num wf-money">
                        {live ? formatGBP(live.internalWorkerPrice) : <span className="tu-faint">None</span>}
                      </td>
                      <td data-label="Margin" className={`num wf-money${margin != null && margin < 0 ? ' tu-danger' : ''}`}>
                        {margin != null ? formatGBP(margin) : <span className="tu-faint">None</span>}
                      </td>
                      <td data-label="" className="num">
                        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => onDispatch(job)}>
                          {live && OPEN_ASSIGNMENT.includes(live.status) ? 'Reassign' : 'Dispatch'}
                          <span className="visually-hidden"> {job.title}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        flush
        title="Work orders"
        actions={
          <Segmented
            label="Show work orders"
            value={show}
            onChange={setShow}
            options={[
              { value: 'open', label: 'Open', count: openWo.length },
              { value: 'done', label: 'Closed', count: assignments.length - openWo.length },
              { value: 'all', label: 'All' },
            ]}
          />
        }
      >
        {loading ? (
          <SkeletonRows rows={3} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={assignments.length === 0 ? 'No work orders yet' : show === 'open' ? 'No open work orders' : 'Nothing here yet'}
            text={assignments.length === 0 ? 'Dispatch a customer job or create an internal work order to start.' : 'Switch the filter to see the others.'}
          />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Work order</th>
                  <th scope="col">Person</th>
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
                  const who = findUser(rawState, a.assignedWorkerId);
                  const open = OPEN_ASSIGNMENT.includes(a.status);
                  return (
                    <tr key={a.id}>
                      <td data-label="">
                        <div className="pt-cell-title">
                          <strong>{a.title}</strong>
                          <span>
                            {a.id}
                            {a.jobId ? (
                              <>
                                , <Link to={`/trader/jobs/${a.jobId}`}>{a.jobId}</Link>
                              </>
                            ) : (
                              ', internal'
                            )}
                            , by {a.assignedBy} {timeAgo(a.assignedAt)}
                          </span>
                          {a.note && <span className="wf-quote">{a.note}</span>}
                        </div>
                      </td>
                      <td data-label="Person">
                        <span className="pt-cell-title">
                          <strong>{who?.name || 'Former member'}</strong>
                          <span>{a.kind === 'team' ? 'In-house' : 'Roster'}</span>
                        </span>
                      </td>
                      <td data-label="Where and when">
                        <span className="pt-cell-title">
                          <span>
                            {a.address}
                            {a.postcode ? `, ${a.postcode}` : ''}
                          </span>
                          <span>{a.window || 'No window set'}</span>
                        </span>
                      </td>
                      <td data-label="Status">
                        <span className="pt-cell-title">
                          <AssignmentBadge status={a.status} />
                          {a.completedAt && <span>{fmtDate(a.completedAt)}</span>}
                        </span>
                      </td>
                      <td data-label="Payout" className="num wf-money">
                        {formatGBP(a.internalWorkerPrice)}
                      </td>
                      <td data-label="" className="num">
                        {open ? (
                          <div className="wf-actions">
                            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => complete(a)}>
                              Mark complete<span className="visually-hidden"> {a.id}</span>
                            </button>
                            <button
                              type="button"
                              className="lw-btn tu-btn-quiet tu-danger lw-btn-sm"
                              onClick={() => {
                                setCancelError('');
                                setCancelling(a);
                              }}
                            >
                              Cancel<span className="visually-hidden"> {a.id}</span>
                            </button>
                          </div>
                        ) : (
                          <span className="tu-small tu-faint">No actions</span>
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

      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={`Cancel ${cancelling?.id}?`}
        description={`${findUser(rawState, cancelling?.assignedWorkerId)?.name || 'The worker'} is told straight away.${cancelling?.jobId ? ' The customer job goes back to unassigned.' : ''}`}
        confirmLabel="Cancel work order"
        danger
        error={cancelError}
        onConfirm={() => {
          const res = updateAssignmentStatus.silent(cancelling.id, 'CANCELLED');
          if (res.ok) {
            showToast(`${cancelling.id} cancelled`);
            setCancelling(null);
          } else setCancelError(res.error);
        }}
      />
    </>
  );
}

const blankOrder = () => ({ workerUserId: '', price: '', note: '', title: '', address: '', postcode: '', window: '' });

function DispatchDialog({ open, job, onClose }) {
  const { rawState, myTrader, dispatchWork, showToast } = useMarketplace();
  const [f, setF] = useState(blankOrder);
  const [errors, setErrors] = useState({});
  const set = (k) => (v) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k] || errors.form) setErrors({});
  };

  const people = useMemo(() => (myTrader ? dispatchablePeople(rawState, myTrader.id) : []), [rawState, myTrader]);
  const openCount = useMemo(() => {
    const m = {};
    assignmentsForCompany(rawState, myTrader?.id)
      .filter((a) => OPEN_ASSIGNMENT.includes(a.status))
      .forEach((a) => {
        m[a.assignedWorkerId] = (m[a.assignedWorkerId] || 0) + 1;
      });
    return m;
  }, [rawState, myTrader]);
  const current = job ? assignmentsForCompany(rawState, myTrader?.id).find((a) => a.jobId === job.id && OPEN_ASSIGNMENT.includes(a.status)) : null;

  const close = () => {
    onClose();
    setTimeout(() => {
      setF(blankOrder());
      setErrors({});
    }, 0);
  };

  const total = job?.proposal?.total || 0;
  const price = Number(f.price) || 0;
  const margin = total - price;
  const chosen = people.find((p) => p.user.id === f.workerUserId);

  const submit = () => {
    const e = {};
    if (!job) {
      if (!f.title.trim()) e.title = 'Give the work order a title.';
      if (!f.address.trim()) e.address = 'Enter the site address.';
    }
    if (!f.workerUserId) e.workerUserId = 'Choose who does the work.';
    if (!(price > 0)) e.price = 'Set the internal payout (above £0).';
    else if (total && price > total) e.price = `The payout cannot be more than the ${formatGBP(total)} customer price.`;
    setErrors(e);
    if (Object.keys(e).length) return;
    const payload = job
      ? { jobId: job.id, workerUserId: f.workerUserId, internalWorkerPrice: price, note: f.note }
      : { title: f.title, address: f.address, postcode: f.postcode, window: f.window, workerUserId: f.workerUserId, internalWorkerPrice: price, note: f.note };
    const res = dispatchWork.silent(payload);
    if (res.ok) {
      showToast(`${res.result.id} dispatched to ${chosen?.user.name || 'the worker'}`);
      close();
    } else setErrors({ form: res.error });
  };

  const groups = ['team', 'platform', 'external'].map((kind) => ({ kind, list: people.filter((p) => p.kind === kind) })).filter((g) => g.list.length);

  return (
    <Dialog
      open={open}
      onClose={close}
      wide
      title={job ? `Dispatch ${job.id}` : 'New internal work order'}
      description={job ? 'The person gets the work order in their portal and can accept or decline it.' : 'For work that did not come through a customer lead, such as landlord contracts or warranty calls.'}
      footer={
        <>
          {errors.form && (
            <p className="pt-help is-error" role="alert" style={{ margin: 0, marginInlineEnd: 'auto' }}>
              {errors.form}
            </p>
          )}
          <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Dispatch
          </button>
        </>
      }
    >
      <div className="tu-form">
        {job ? (
          <div className="wf-jobline">
            <strong>{job.title}</strong>
            <span>
              {job.address}, {job.postcode}. {job.proposal?.arrival || job.preferredWindow}
            </span>
            {current && (
              <span>
                Replaces {current.id} ({ASSIGN_LABEL[current.status].toLowerCase()}, {findUser(rawState, current.assignedWorkerId)?.name}).
              </span>
            )}
          </div>
        ) : (
          <div className="tu-form-2">
            <Field label="Title" error={errors.title} htmlFor="wo-title">
              {(a) => <input {...a} className="lw-input" value={f.title} onChange={(e) => set('title')(e.target.value)} placeholder="Void flat radiator flush" />}
            </Field>
            <Field label="Window" optional htmlFor="wo-window">
              {(a) => <input {...a} className="lw-input" value={f.window} onChange={(e) => set('window')(e.target.value)} placeholder="Tomorrow, 13:00 – 16:00" />}
            </Field>
            <Field label="Site address" error={errors.address} htmlFor="wo-address">
              {(a) => <input {...a} className="lw-input" autoComplete="off" value={f.address} onChange={(e) => set('address')(e.target.value)} placeholder="Flat 2, 30 Belsize Road" />}
            </Field>
            <Field label="Postcode" optional htmlFor="wo-postcode">
              {(a) => <input {...a} className="lw-input" autoComplete="off" value={f.postcode} onChange={(e) => set('postcode')(e.target.value)} placeholder="NW6 4RD" />}
            </Field>
          </div>
        )}

        <div className="wf-pick" role="radiogroup" aria-label="Who does the work" aria-describedby="wo-who-help">
          {groups.length === 0 ? (
            <p className="wf-note">Nobody to dispatch to yet. Invite team members or add people to your roster.</p>
          ) : (
            groups.map((g) => (
              <fieldset key={g.kind}>
                <legend>{KIND_LABEL[g.kind]}</legend>
                <div className="wf-pick-list">
                  {g.list.map((p) => {
                    const tr = p.kind === 'team' ? null : findTrader(rawState, p.user.traderId);
                    const grade = tr ? topGradeLabel(tr) : '';
                    return (
                      <label key={p.user.id} className="wf-pick-row">
                        <input type="radio" name="wo-worker" checked={f.workerUserId === p.user.id} onChange={() => set('workerUserId')(p.user.id)} />
                        <span className="wf-pick-main">
                          <strong>{p.user.name}</strong>
                          <span>
                            {p.kind === 'team' ? TEAM_ROLES[teamRoleOf(p.user)] : tr?.category || 'Provider'}
                            {grade ? `, ${grade}` : ''}
                            {openCount[p.user.id] ? `, ${openCount[p.user.id]} open` : ''}
                          </span>
                        </span>
                        <span className="wf-pick-end">
                          {p.kind !== 'team' && (tr?.kyc === 'verified' ? <Badge tone="ok">Verified</Badge> : <Badge tone="warn">Unverified</Badge>)}
                          <span className="tu-num">{p.kind === 'team' ? 'In-house' : rate(p.rate)}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))
          )}
          <div id="wo-who-help" className={`pt-help ${errors.workerUserId ? 'is-error' : ''}`}>
            {errors.workerUserId || ''}
          </div>
        </div>

        <div className="tu-form-2">
          <Field
            label="Internal payout"
            error={errors.price}
            help={chosen?.rate ? `${chosen.user.name}’s default rate is ${rate(chosen.rate)}.` : 'What you pay the worker for this job. Customers never see it.'}
            htmlFor="wo-price"
          >
            {(a) => <MoneyInput {...a} id="wo-price" value={f.price} onChange={set('price')} />}
          </Field>
          <Field label="Note to the worker" optional htmlFor="wo-note">
            {(a) => <input {...a} className="lw-input" value={f.note} onChange={(e) => set('note')(e.target.value)} placeholder="Keys in the key safe" />}
          </Field>
        </div>

        {job && (
          <dl className="wf-sum" aria-label="Price and margin">
            <div>
              <dt>Customer price</dt>
              <dd>{total ? formatGBP(total) : 'Not quoted yet'}</dd>
            </div>
            <div>
              <dt>Internal payout</dt>
              <dd>{price ? formatGBP(price) : '£0.00'}</dd>
            </div>
            <div>
              <dt>Margin</dt>
              <dd className={total && margin < 0 ? 'is-neg' : ''}>{total ? `${formatGBP(margin)}${price ? ` (${Math.round((margin / total) * 100)}%)` : ''}` : 'Set when quoted'}</dd>
            </div>
          </dl>
        )}
      </div>
    </Dialog>
  );
}

// ---------- Roster ----------

function RosterTab({ loading, canTeam, onHire }) {
  const { rawState, myTrader, endRosterLink, showToast } = useMarketplace();
  const team = useTeam();
  const [removing, setRemoving] = useState(null);
  const [removeError, setRemoveError] = useState('');
  const [fixing, setFixing] = useState(null);

  const roster = useMemo(() => rosterFor(rawState, myTrader.id).sort((a, b) => new Date(b.invitedAt) - new Date(a.invitedAt)), [rawState, myTrader.id]);
  const openFor = useMemo(() => {
    const m = {};
    assignmentsForCompany(rawState, myTrader.id)
      .filter((a) => OPEN_ASSIGNMENT.includes(a.status))
      .forEach((a) => {
        m[a.assignedWorkerId] = (m[a.assignedWorkerId] || 0) + 1;
      });
    return m;
  }, [rawState, myTrader.id]);

  const removingOpen = removing?.workerUserId ? openFor[removing.workerUserId] || 0 : 0;

  return (
    <>
      <Panel
        flush
        title="Roster"
        description="Individual providers and external workers you can dispatch to. They keep their own accounts."
        actions={
          canTeam && (
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={onHire}>
              Hire from the platform
            </button>
          )
        }
      >
        {loading ? (
          <SkeletonRows rows={3} />
        ) : roster.length === 0 ? (
          <EmptyState title="Nobody on your roster yet" text="Invite verified individual providers from the platform, or add an external technician for verification." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">Verification</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">Rate</th>
                  <th scope="col" className="num">Open work</th>
                  <th scope="col" className="num">
                    <span className="tu-faint">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {roster.map((r) => {
                  const name = rosterName(rawState, r);
                  const v = rosterVerification(rawState, r);
                  const user = r.workerUserId ? findUser(rawState, r.workerUserId) : null;
                  const trader = r.workerTraderId ? findTrader(rawState, r.workerTraderId) : null;
                  const fixable = r.kind === 'external' && ['ai_flagged', 'clarification'].includes(v.stage);
                  const flags = v.stage === 'ai_flagged' ? v.packet?.aiScreeningResult?.flags || [] : [];
                  const reviewNote = ['clarification', 'rejected'].includes(v.stage) ? v.packet?.manualReview?.notes : '';
                  return (
                    <tr key={r.id}>
                      <td data-label="">
                        <div className="tu-row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                          <Avatar name={name} />
                          <div className="pt-cell-title">
                            <strong>{name}</strong>
                            <span>
                              {[r.trade || trader?.category, user?.email || r.email].filter(Boolean).join(', ')}
                            </span>
                            <span>
                              {r.status === 'invited' ? 'Invited' : 'Added'} {fmtDate(r.invitedAt)} by {r.invitedBy}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td data-label="Type">{r.kind === 'external' ? 'External' : 'Platform hire'}</td>
                      <td data-label="Verification">
                        <Badge tone={v.tone}>{v.label}</Badge>
                        {flags.length > 0 && (
                          <ul className="wf-flags">
                            {flags.map((fl) => (
                              <li key={fl.code}>
                                <CircleAlert size={13} aria-hidden="true" />
                                {fl.text}
                              </li>
                            ))}
                          </ul>
                        )}
                        {reviewNote && <p className="wf-quote">{reviewNote}</p>}
                      </td>
                      <td data-label="Status">
                        <Badge tone={ROSTER_TONE[r.status] || 'neutral'}>{ROSTER_LABEL[r.status] || r.status}</Badge>
                      </td>
                      <td data-label="Rate" className="num wf-money">
                        {rate(r.defaultRate)}
                      </td>
                      <td data-label="Open work" className="num tu-num">
                        {r.workerUserId ? openFor[r.workerUserId] || 0 : <span className="tu-faint">None</span>}
                      </td>
                      <td data-label="" className="num">
                        <div className="wf-actions">
                          {fixable && canTeam && (
                            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setFixing(r)}>
                              Fix documents<span className="visually-hidden"> for {name}</span>
                            </button>
                          )}
                          {canTeam && (
                            <button
                              type="button"
                              className="lw-btn tu-btn-quiet tu-danger lw-btn-sm"
                              onClick={() => {
                                setRemoveError('');
                                setRemoving(r);
                              }}
                            >
                              {r.status === 'invited' ? 'Withdraw' : 'Remove'}
                              <span className="visually-hidden"> {name}</span>
                            </button>
                          )}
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

      <Panel
        flush
        title="In-house team"
        description="Employees on your company account are always available to dispatch."
        actions={
          <Link to="/trader/team" className="pt-link">
            Manage team
          </Link>
        }
      >
        {loading ? (
          <SkeletonRows rows={1} />
        ) : (
          <ul className="wf-team">
            {team.map((m) => (
              <li key={m.id}>
                <Avatar name={m.name} />
                <span>
                  <strong className="tu-strong">{m.name}</strong> <span className="tu-faint">{TEAM_ROLES[teamRoleOf(m)]}</span>
                  {openFor[m.id] ? <span className="tu-faint">, {openFor[m.id]} open</span> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={removing?.status === 'invited' ? `Withdraw the invitation to ${removing && rosterName(rawState, removing)}?` : `Remove ${removing && rosterName(rawState, removing)} from your roster?`}
        description={
          removing?.status === 'invited'
            ? 'They will no longer see the invitation.'
            : removing?.status === 'active'
              ? removingOpen
                ? `Their ${removingOpen} open work order${removingOpen === 1 ? ' is' : 's are'} cancelled and customer jobs go back to unassigned.`
                : 'They have no open work orders. Their own Local Workman account stays active.'
              : 'You will stop their onboarding. You can add them again later.'
        }
        confirmLabel={removing?.status === 'invited' ? 'Withdraw invitation' : 'Remove from roster'}
        danger
        error={removeError}
        onConfirm={() => {
          const res = endRosterLink.silent(removing.id);
          if (res.ok) {
            showToast(`${rosterName(rawState, removing)} removed from your roster`);
            setRemoving(null);
          } else setRemoveError(res.error);
        }}
      />

      <FixDocsDialog link={fixing} onClose={() => setFixing(null)} />
    </>
  );
}

// ---------- documents form (external onboarding and fixes) ----------

/** Mock file picker: keeps the chosen file's name only */
function FilePick({ id, value, onChange, accept = '.pdf,image/*', label = 'Choose file', describedBy, invalid }) {
  return (
    <div className="wf-file">
      <label className="lw-btn lw-btn-outline lw-btn-sm">
        {value ? 'Replace' : label}
        <input
          id={id}
          type="file"
          accept={accept}
          className="visually-hidden"
          aria-describedby={describedBy}
          aria-invalid={invalid ? 'true' : undefined}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) onChange(file.name);
          }}
        />
      </label>
      <span className={`wf-file-name${value ? '' : ' is-empty'}`}>{value || 'No file chosen'}</span>
    </div>
  );
}

const blankCert = () => ({ title: '', issuingCollege: '', gradeLevel: '', awardedOn: '', fileName: '' });
const blankDocs = () => ({
  nationality: '',
  idProof: { docType: ID_DOC_TYPES[0], fileName: '', nameOnDoc: '', expiresOn: '' },
  ukVisaWorkPermit: { fileName: '', shareCode: '', expiresOn: '', workRights: 'self-employed' },
  addressProof: { docType: ADDRESS_DOC_TYPES[0], fileName: '', issuedOn: '', address: '' },
  certifications: [blankCert()],
});
const docsFromPacket = (p) => ({
  nationality: p?.nationality || '',
  idProof: { ...blankDocs().idProof, ...(p?.idProof || {}) },
  ukVisaWorkPermit: { ...blankDocs().ukVisaWorkPermit, ...(p?.ukVisaWorkPermit || {}) },
  addressProof: { ...blankDocs().addressProof, ...(p?.addressProof || {}) },
  certifications: p?.certifications?.length ? p.certifications.map((c) => ({ ...blankCert(), ...c })) : [blankCert()],
});

function SectionFlags({ flags, field }) {
  const list = (flags || []).filter((f) => f.field === field);
  if (!list.length) return null;
  return (
    <ul className="wf-flags" role="list">
      {list.map((f) => (
        <li key={f.code}>
          <CircleAlert size={13} aria-hidden="true" />
          {f.text}
        </li>
      ))}
    </ul>
  );
}

/** Nationality, photo ID, right to work (when needed), proof of address and certifications */
function WorkerDocsFields({ value, onChange, prefix, errors = {}, flags }) {
  const setPart = (part, k) => (v) => onChange({ ...value, [part]: { ...value[part], [k]: v } });
  const ev = (fn) => (e) => fn(e.target.value);
  const setCert = (i, k, v) => onChange({ ...value, certifications: value.certifications.map((c, j) => (j === i ? { ...c, [k]: v } : c)) });
  const rtw = needsRightToWork(value.nationality);
  return (
    <>
      <div className="wf-section">
        <h3>Identity</h3>
        <SectionFlags flags={flags} field="idProof" />
        <div className="wf-grid">
          <Field label="Nationality" error={errors.nationality} htmlFor={`${prefix}-nat`}>
            {(a) => (
              <select {...a} className="lw-select" value={value.nationality} onChange={(e) => onChange({ ...value, nationality: e.target.value })}>
                <option value="">Choose</option>
                {NATIONALITY_OPTIONS.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Photo ID type" htmlFor={`${prefix}-idtype`}>
            {(a) => (
              <select {...a} className="lw-select" value={value.idProof.docType} onChange={ev(setPart('idProof', 'docType'))}>
                {ID_DOC_TYPES.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Name on the ID" htmlFor={`${prefix}-idname`}>
            {(a) => <input {...a} className="lw-input" autoComplete="off" value={value.idProof.nameOnDoc} onChange={ev(setPart('idProof', 'nameOnDoc'))} />}
          </Field>
          <Field label="ID expiry" htmlFor={`${prefix}-idexp`}>
            {(a) => <input {...a} type="date" className="lw-input" value={value.idProof.expiresOn} onChange={ev(setPart('idProof', 'expiresOn'))} />}
          </Field>
        </div>
        <Field label="Photo ID file" help="A clear photo or scan of the photo page." htmlFor={`${prefix}-idfile`}>
          {(a) => <FilePick id={a.id} describedBy={a['aria-describedby']} value={value.idProof.fileName} onChange={setPart('idProof', 'fileName')} />}
        </Field>
      </div>

      {rtw && (
        <div className="wf-section">
          <h3>Right to work</h3>
          <p>Needed for nationals outside the UK and Ireland: an eVisa share code or a visa or permit document.</p>
          <SectionFlags flags={flags} field="ukVisaWorkPermit" />
          <div className="wf-grid">
            <Field label="eVisa share code" optional htmlFor={`${prefix}-share`}>
              {(a) => <input {...a} className="lw-input tu-num" autoComplete="off" placeholder="W7KX2PQ4M" value={value.ukVisaWorkPermit.shareCode} onChange={ev(setPart('ukVisaWorkPermit', 'shareCode'))} />}
            </Field>
            <Field label="Visa or permit expiry" htmlFor={`${prefix}-visaexp`}>
              {(a) => <input {...a} type="date" className="lw-input" value={value.ukVisaWorkPermit.expiresOn} onChange={ev(setPart('ukVisaWorkPermit', 'expiresOn'))} />}
            </Field>
            <Field label="Work rights" htmlFor={`${prefix}-rights`}>
              {(a) => (
                <select {...a} className="lw-select" value={value.ukVisaWorkPermit.workRights} onChange={ev(setPart('ukVisaWorkPermit', 'workRights'))}>
                  {WORK_RIGHTS.map((w) => (
                    <option key={w.value} value={w.value}>
                      {w.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
          <Field label="Visa or permit file" optional htmlFor={`${prefix}-visafile`}>
            {(a) => <FilePick id={a.id} describedBy={a['aria-describedby']} value={value.ukVisaWorkPermit.fileName} onChange={setPart('ukVisaWorkPermit', 'fileName')} />}
          </Field>
        </div>
      )}

      <div className="wf-section">
        <h3>Proof of address</h3>
        <p>Issued in the last 90 days.</p>
        <SectionFlags flags={flags} field="addressProof" />
        <div className="wf-grid">
          <Field label="Document type" htmlFor={`${prefix}-addrtype`}>
            {(a) => (
              <select {...a} className="lw-select" value={value.addressProof.docType} onChange={ev(setPart('addressProof', 'docType'))}>
                {ADDRESS_DOC_TYPES.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Issued on" htmlFor={`${prefix}-addrdate`}>
            {(a) => <input {...a} type="date" className="lw-input" value={value.addressProof.issuedOn} onChange={ev(setPart('addressProof', 'issuedOn'))} />}
          </Field>
        </div>
        <Field label="Address on the document" htmlFor={`${prefix}-addr`}>
          {(a) => <input {...a} className="lw-input" autoComplete="off" value={value.addressProof.address} onChange={ev(setPart('addressProof', 'address'))} />}
        </Field>
        <Field label="Proof of address file" htmlFor={`${prefix}-addrfile`}>
          {(a) => <FilePick id={a.id} describedBy={a['aria-describedby']} value={value.addressProof.fileName} onChange={setPart('addressProof', 'fileName')} />}
        </Field>
      </div>

      <div className="wf-section">
        <h3>Certifications</h3>
        <p>Trade cards, NVQs and college certificates. Grade levels count in search once approved.</p>
        <SectionFlags flags={flags} field="certifications" />
        {value.certifications.map((c, i) => (
          <div key={i} className="wf-cert">
            <div className="wf-cert-head">
              <span>Certification {i + 1}</span>
              {value.certifications.length > 1 && (
                <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => onChange({ ...value, certifications: value.certifications.filter((_, j) => j !== i) })}>
                  Remove<span className="visually-hidden"> certification {i + 1}</span>
                </button>
              )}
            </div>
            <div className="wf-grid">
              <Field label="Title" htmlFor={`${prefix}-ct-${i}`}>
                {(a) => <input {...a} className="lw-input" placeholder="NVQ Level 3 Plumbing" value={c.title} onChange={(e) => setCert(i, 'title', e.target.value)} />}
              </Field>
              <Field label="Issuing college or body" htmlFor={`${prefix}-cc-${i}`}>
                {(a) => <input {...a} className="lw-input" placeholder="City & Guilds" value={c.issuingCollege} onChange={(e) => setCert(i, 'issuingCollege', e.target.value)} />}
              </Field>
              <Field label="Grade level" htmlFor={`${prefix}-cg-${i}`}>
                {(a) => (
                  <select {...a} className="lw-select" value={c.gradeLevel} onChange={(e) => setCert(i, 'gradeLevel', e.target.value)}>
                    <option value="">Choose</option>
                    {GRADE_LEVELS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Awarded on" optional htmlFor={`${prefix}-ca-${i}`}>
                {(a) => <input {...a} type="date" className="lw-input" value={c.awardedOn} onChange={(e) => setCert(i, 'awardedOn', e.target.value)} />}
              </Field>
            </div>
            <Field label="Certificate file" htmlFor={`${prefix}-cf-${i}`}>
              {(a) => <FilePick id={a.id} describedBy={a['aria-describedby']} value={c.fileName} onChange={(v) => setCert(i, 'fileName', v)} />}
            </Field>
          </div>
        ))}
        <div>
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => onChange({ ...value, certifications: [...value.certifications, blankCert()] })}>
            <Plus size={14} /> Add another certification
          </button>
        </div>
      </div>
    </>
  );
}

function FixDocsDialog({ link, onClose }) {
  const { rawState, resubmitExternalWorker, showToast } = useMarketplace();
  const packet = link?.verificationId ? findPacket(rawState, link.verificationId) : null;
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState('');
  const value = docs || docsFromPacket(packet);
  const stage = packetStage(packet);
  const flags = stage === 'ai_flagged' ? packet?.aiScreeningResult?.flags || [] : [];

  const close = () => {
    onClose();
    setTimeout(() => {
      setDocs(null);
      setError('');
    }, 0);
  };

  const submit = () => {
    if (!value.nationality) {
      setError('Choose the worker’s nationality.');
      return;
    }
    const res = resubmitExternalWorker.silent(packet.id, value);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.result.status === 'AI_PASSED') {
      showToast(`${packet.person.name}’s documents passed AI screening and are with our verification team`);
      close();
    } else {
      setDocs(value);
      setError(`AI screening still found ${res.result.flags.length} issue${res.result.flags.length === 1 ? '' : 's'}. Fix the items marked below.`);
    }
  };

  return (
    <Dialog
      open={!!link && !!packet}
      onClose={close}
      wide
      title={`Fix documents for ${packet?.person?.name || ''}`}
      description={
        stage === 'clarification'
          ? `Our verification team asked: “${packet?.manualReview?.notes}”`
          : `${packet?.id}: AI screening flagged ${flags.length} issue${flags.length === 1 ? '' : 's'}. Correct them and resubmit.`
      }
      footer={
        <>
          {error && (
            <p className="pt-help is-error" role="alert" style={{ margin: 0, marginInlineEnd: 'auto' }}>
              {error}
            </p>
          )}
          <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Resubmit for screening
          </button>
        </>
      }
    >
      {packet && (
        <div className="wf-fix">
          <WorkerDocsFields prefix="fix" value={value} onChange={(v) => { setDocs(v); setError(''); }} flags={flags} />
        </div>
      )}
    </Dialog>
  );
}

// ---------- Hire from the platform ----------

function HireTab({ loading }) {
  const { rawState, myTrader } = useMarketplace();
  const [q, setQ] = useUrlState('q', '');
  const [grade, setGrade] = useUrlState('grade', 'any');
  const [sort, setSort] = useUrlState('sort', 'distance');
  const [inviting, setInviting] = useState(null);

  const taken = useMemo(
    () => new Set(rosterFor(rawState, myTrader.id).filter((r) => ['invited', 'active', 'pending_verification'].includes(r.status)).map((r) => r.workerTraderId)),
    [rawState, myTrader.id]
  );
  const pool = useMemo(
    () =>
      rawState.traders.filter((tr) => {
        if (isCompany(tr) || tr.accountType !== 'sole_trader' || tr.kyc !== 'verified' || tr.provisionedBy || tr.suspended || tr.id === myTrader.id) return false;
        const owner = findUser(rawState, tr.ownerId);
        return owner?.status === 'active';
      }),
    [rawState, myTrader.id]
  );
  const onRosterCount = pool.filter((tr) => taken.has(tr.id)).length;
  const test = (MIN_CERT_OPTIONS.find((o) => o.value === grade) || MIN_CERT_OPTIONS[0]).test;
  const term = q.trim().toLowerCase();
  const rows = pool
    .filter((tr) => !taken.has(tr.id))
    .filter((tr) => !term || [tr.name, tr.category, tr.area, ...(tr.postcodes || [])].join(' ').toLowerCase().includes(term))
    .filter((tr) => test(verifiedCerts(tr)))
    .sort((a, b) => (sort === 'rating' ? b.rating - a.rating || b.reviews - a.reviews : (a.distance ?? 99) - (b.distance ?? 99)));

  return (
    <>
      <Panel flush>
        <div className="pt-toolbar">
          <div className="pt-search">
            <Search size={16} aria-hidden="true" />
            <label htmlFor="hire-q" className="visually-hidden">
              Search providers
            </label>
            <input id="hire-q" className="lw-input" type="search" placeholder="Name, trade, area or postcode" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <label htmlFor="hire-grade" className="visually-hidden">
            Minimum qualification
          </label>
          <select id="hire-grade" className="lw-select tu-select-sm" style={{ width: 'auto' }} value={grade} onChange={(e) => setGrade(e.target.value)}>
            {MIN_CERT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.value === 'any' ? 'Any qualification' : o.label}
              </option>
            ))}
          </select>
          <Segmented
            label="Sort by"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'distance', label: 'Nearest' },
              { value: 'rating', label: 'Top rated' },
            ]}
          />
        </div>
        {loading ? (
          <SkeletonRows rows={4} />
        ) : pool.length === 0 ? (
          <EmptyState title="No verified individual providers yet" text="Only providers who passed verification can join a company roster." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No providers match"
            text={onRosterCount && !term && grade === 'any' ? 'Every verified provider is already on your roster or invited.' : 'Try another name or trade, or lower the qualification filter.'}
          />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Provider</th>
                  <th scope="col">Rating</th>
                  <th scope="col">Top grade</th>
                  <th scope="col">Area</th>
                  <th scope="col" className="num">Distance</th>
                  <th scope="col" className="num">
                    <span className="tu-faint">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((tr) => (
                  <tr key={tr.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <Link to={`/trader-profile?id=${tr.id}`}>{tr.name}</Link>
                        <span>{tr.category}</span>
                      </div>
                    </td>
                    <td data-label="Rating">
                      {tr.reviews > 0 ? (
                        <span className="wf-stars">
                          <Star size={13} fill="currentColor" aria-hidden="true" />
                          {Number(tr.rating).toFixed(2)} <span className="tu-faint">({tr.reviews})</span>
                        </span>
                      ) : (
                        <span className="tu-faint">No reviews yet</span>
                      )}
                    </td>
                    <td data-label="Top grade">{topGradeLabel(tr) || <span className="tu-faint">None verified</span>}</td>
                    <td data-label="Area">{tr.area}</td>
                    <td data-label="Distance" className="num tu-num tu-nowrap">
                      {tr.distance != null ? `${tr.distance} mi` : ''}
                    </td>
                    <td data-label="" className="num">
                      <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setInviting(tr)}>
                        Invite to roster<span className="visually-hidden"> {tr.name}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {!loading && onRosterCount > 0 && <p className="wf-note">{onRosterCount} verified provider{onRosterCount === 1 ? ' is' : 's are'} already on your roster or invited, so not listed here.</p>}
      <InviteDialog trader={inviting} onClose={() => setInviting(null)} />
    </>
  );
}

function InviteDialog({ trader, onClose }) {
  const { inviteToRoster, showToast } = useMarketplace();
  const [f, setF] = useState({ rate: '', message: '' });
  const [error, setError] = useState('');
  const close = () => {
    onClose();
    setTimeout(() => {
      setF({ rate: '', message: '' });
      setError('');
    }, 0);
  };
  const submit = () => {
    if (!(Number(f.rate) > 0)) {
      setError('Enter an hourly rate above £0.');
      return;
    }
    const res = inviteToRoster.silent({ traderId: trader.id, defaultRate: f.rate, message: f.message });
    if (res.ok) {
      showToast(`Roster invitation sent to ${trader.name}`);
      close();
    } else setError(res.error);
  };
  return (
    <Dialog
      open={!!trader}
      onClose={close}
      title={`Invite ${trader?.name || ''} to your roster`}
      description="They keep their own account and storefront. Once they accept, you can dispatch work to them."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
            Cancel
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Send invitation
          </button>
        </>
      }
    >
      <div className="tu-form">
        <Field label="Default hourly rate" error={error} help="A starting point. You set the payout on each job you dispatch." htmlFor="inv-rate">
          {(a) => <MoneyInput {...a} id="inv-rate" value={f.rate} onChange={(v) => { setF({ ...f, rate: v }); setError(''); }} />}
        </Field>
        <Field label="Message" optional htmlFor="inv-msg">
          {(a) => <textarea {...a} className="lw-textarea" rows={3} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Overflow boiler work in NW6 and NW2." />}
        </Field>
      </div>
    </Dialog>
  );
}

// ---------- Add external worker ----------

const blankPerson = () => ({ name: '', email: '', phone: '', trade: '', defaultRate: '' });

function ExternalTab({ onShowRoster }) {
  const { rawState, myTrader, onboardExternalWorker, showToast } = useMarketplace();
  const [person, setPerson] = useState(blankPerson);
  const [docs, setDocs] = useState(blankDocs);
  const [errors, setErrors] = useState({});
  const [outcome, setOutcome] = useState(null);
  const [fixing, setFixing] = useState(null);
  const splitRef = useRef(null);
  useStickyColumns(splitRef, outcome);

  const setP = (k) => (e) => {
    setPerson({ ...person, [k]: e.target.value });
    if (errors[k] || errors.form) setErrors({});
  };

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!person.name.trim()) er.name = 'Enter the worker’s full name.';
    if (person.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(person.email.trim())) er.email = 'Enter a valid email, like name@example.co.uk.';
    if (!person.email.trim() && !person.phone.trim()) er.email = 'Enter an email address or mobile number.';
    if (!person.trade.trim()) er.trade = 'Enter their trade role.';
    if (!(Number(person.defaultRate) > 0)) er.defaultRate = 'Enter an hourly rate above £0.';
    if (!docs.nationality) er.nationality = 'Choose the worker’s nationality.';
    setErrors(er);
    if (Object.keys(er).length) {
      const first = { name: 'ext-name', email: 'ext-email', trade: 'ext-trade', defaultRate: 'ext-rate', nationality: 'ext-nat' }[Object.keys(er)[0]];
      document.getElementById(first)?.focus();
      return;
    }
    const res = onboardExternalWorker.silent({
      person: { name: person.name, email: person.email, phone: person.phone, trade: person.trade },
      defaultRate: person.defaultRate,
      ...docs,
    });
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    setOutcome({ ...res.result, name: person.name.trim() });
    showToast(res.result.status === 'AI_PASSED' ? `${person.name.trim()} is with our verification team` : `AI screening flagged ${res.result.flags.length} issue(s)`);
    setPerson(blankPerson());
    setDocs(blankDocs());
    document.querySelector('.pt-body')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const outcomeLink = outcome ? rosterFor(rawState, myTrader.id).find((r) => r.verificationId === outcome.id) : null;

  return (
    <>
    <div className="wf-split" ref={splitRef}>
      <div className="tu-stack">
        {outcome &&
          (outcome.status === 'AI_PASSED' ? (
            <div className="pt-banner pt-banner--ok" role="status">
              <CircleCheck size={18} aria-hidden="true" />
              <div className="pt-banner-body">
                <strong>
                  {outcome.name} passed AI screening ({outcome.id})
                </strong>
                <p>Their documents are with our verification team, usually within 2 working days. You will get a notification when they are approved.</p>
              </div>
            </div>
          ) : (
            <div className="pt-banner pt-banner--warn" role="status">
              <CircleAlert size={18} aria-hidden="true" />
              <div className="pt-banner-body">
                <strong>
                  AI screening flagged {outcome.flags.length} issue{outcome.flags.length === 1 ? '' : 's'} for {outcome.name} ({outcome.id})
                </strong>
                <ul className="wf-flags">
                  {outcome.flags.map((f) => (
                    <li key={f.code}>{f.text}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-actions">
                {outcomeLink && (
                  <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setFixing(outcomeLink)}>
                    Fix documents
                  </button>
                )}
                <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={onShowRoster}>
                  View roster
                </button>
              </div>
            </div>
          ))}

        <form className="pt-panel" onSubmit={submit} noValidate aria-labelledby="ext-h">
          <div className="pt-panel-head">
            <div>
              <h2 id="ext-h">Add an external worker</h2>
              <p>For technicians who are not on Local Workman yet. They go through the same checks as any individual provider.</p>
            </div>
          </div>
          <div className="wf-section">
            <h3>Worker</h3>
            <div className="wf-grid">
              <Field label="Full name" error={errors.name} htmlFor="ext-name">
                {(a) => <input {...a} className="lw-input" autoComplete="off" value={person.name} onChange={setP('name')} />}
              </Field>
              <Field label="Trade role" error={errors.trade} htmlFor="ext-trade">
                {(a) => <input {...a} className="lw-input" placeholder="Heating engineer" value={person.trade} onChange={setP('trade')} />}
              </Field>
              <Field label="Email" error={errors.email} htmlFor="ext-email">
                {(a) => <input {...a} type="email" className="lw-input" autoComplete="off" value={person.email} onChange={setP('email')} />}
              </Field>
              <Field label="Mobile" optional htmlFor="ext-phone">
                {(a) => <input {...a} type="tel" className="lw-input" autoComplete="off" placeholder="+44 7700 900000" value={person.phone} onChange={setP('phone')} />}
              </Field>
              <Field label="Default hourly rate" error={errors.defaultRate} htmlFor="ext-rate">
                {(a) => (
                  <MoneyInput
                    {...a}
                    id="ext-rate"
                    value={person.defaultRate}
                    onChange={(v) => {
                      setPerson({ ...person, defaultRate: v });
                      if (errors.defaultRate) setErrors({});
                    }}
                  />
                )}
              </Field>
            </div>
          </div>
          <WorkerDocsFields
            prefix="ext"
            value={docs}
            errors={errors}
            onChange={(v) => {
              setDocs(v);
              if (errors.nationality || errors.form) setErrors({});
            }}
          />
          <div className="wf-foot">
            {errors.form ? (
              <p className="wf-note tu-danger" role="alert">
                {errors.form}
              </p>
            ) : (
              <p className="wf-note">Files are checked by AI first, then by a person.</p>
            )}
            <button type="submit" className="lw-btn lw-btn-primary">
              Submit for verification
            </button>
          </div>
        </form>
      </div>

      <Panel title="What happens next">
        <ol className="wf-steps">
          <li>
            <strong>AI screening</strong> checks the files are legible, names match, and the ID, visa and address proof are in date.
          </li>
          <li>
            <strong>Our verification team</strong> reviews anything that passes, usually within 2 working days. Flagged items come back to you to fix from the Roster tab.
          </li>
          <li>
            <strong>On approval</strong> Local Workman creates their individual account automatically and adds them to your roster. They get sign-in details by email or SMS.
          </li>
        </ol>
      </Panel>
    </div>
    <FixDocsDialog link={fixing} onClose={() => setFixing(null)} />
    </>
  );
}
