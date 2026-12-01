import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, PlusIcon, UsersIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { accessSummary, TEAM_ROLES, teamMembers, teamRoleOf } from '../../services/marketplaceService';
import { fmtDate } from '../../utils/time';
import { Badge, Dialog, EmptyState, Field, PageHead, Panel, PermissionsDialog, SkeletonRows, useLoad } from '../../portal/ui';
import { isCompany, useTraderJobs } from './common';

const ROLE_TONE = { owner: 'info', admin: 'sch', engineer: 'neutral' };
const OPEN = ['NEW INQUIRY', 'IN NEGOTIATION', 'SCHEDULED', 'WORK COMPLETED'];
const inviteLink = (id) => `${window.location.origin}/join?invite=${id}`;

function copy(text, onDone) {
  const done = () => onDone?.();
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, done);
  else done();
}

export default function TraderTeam() {
  const { t } = useTranslation();
  const { rawState, myTrader, currentUser, setTeamRole, setMemberPermissions, removeTeamMember, revokeInvite, showToast } = useMarketplace();
  const team = useMemo(
    () =>
      (myTrader ? teamMembers(rawState, myTrader.id).filter((m) => m.status !== 'removed') : []).sort((a, b) =>
        a.id === myTrader?.ownerId ? -1 : b.id === myTrader?.ownerId ? 1 : 0
      ),
    [rawState, myTrader]
  );
  const myRole = teamRoleOf(currentUser);
  const jobs = useTraderJobs();
  const loading = useLoad('trader-team');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [accessTarget, setAccessTarget] = useState(null);

  const openCount = useMemo(() => {
    const m = {};
    jobs.filter((j) => j.assignedTo && OPEN.includes(j.stage)).forEach((j) => {
      m[j.assignedTo] = (m[j.assignedTo] || 0) + 1;
    });
    return m;
  }, [jobs]);

  if (!isCompany(myTrader)) {
    return (
      <>
        <PageHead title={t('nav.team')} />
        <Panel>
          <EmptyState
            icon={UsersIcon}
            title="Teams come with a limited company account"
            text="Sole trader accounts have one login. If you trade as a limited company, switch your account type to invite admins and engineers and assign jobs to them."
            action={
              <Link to="/trader/storefront?tab=business" className="lw-btn lw-btn-outline">
                Business details
              </Link>
            }
          />
        </Panel>
      </>
    );
  }

  const invites = (myTrader.invites || []).filter((i) => i.status === 'pending');

  return (
    <>
      <PageHead
        title={t('nav.team')}
        description={`People who work for ${myTrader.company?.legalName || myTrader.name}. Admins run the business with you; engineers see only the jobs you assign them.`}
        actions={
          <button type="button" className="lw-btn lw-btn-primary" onClick={() => setInviteOpen(true)}>
            <PlusIcon size={16} /> {t('trader.invite')}
          </button>
        }
      />

      <Panel flush title={`${team.length} member${team.length === 1 ? '' : 's'}`}>
        {loading ? (
          <SkeletonRows rows={3} />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Role</th>
                  <th scope="col">Access</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">Open jobs</th>
                  <th scope="col" className="num">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {team.map((m) => {
                  const role = teamRoleOf(m);
                  const isOwner = role === 'owner';
                  const isMe = m.id === currentUser.id;
                  const canEditSeat = !isOwner && !isMe && (myRole === 'owner' || role === 'engineer');
                  return (
                    <tr key={m.id}>
                      <td data-label="">
                        <div className="pt-row" style={{ flexWrap: 'nowrap', gap: 'var(--space-sm)' }}>
                          <span className="pt-avatar" aria-hidden="true">
                            {m.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                          </span>
                          <div className="pt-cell-title">
                            <strong>
                              {m.name}
                              {isMe ? ' (you)' : ''}
                            </strong>
                            <span>
                              {m.email}, joined {fmtDate(m.joined)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td data-label="Role">
                        {isOwner || isMe || !canEditSeat ? (
                          <Badge tone={ROLE_TONE[role]}>{TEAM_ROLES[role]}</Badge>
                        ) : (
                          <>
                            <label htmlFor={`role-${m.id}`} className="visually-hidden">
                              Role for {m.name}
                            </label>
                            <select
                              id={`role-${m.id}`}
                              className="lw-select tr-assign"
                              value={role}
                              onChange={(e) => {
                                const res = setTeamRole(m.id, e.target.value);
                                if (res.ok) showToast(`${m.name} is now ${TEAM_ROLES[e.target.value]}`);
                              }}
                            >
                              {myRole === 'owner' && <option value="admin">{TEAM_ROLES.admin}</option>}
                              <option value="engineer">{TEAM_ROLES.engineer}</option>
                            </select>
                          </>
                        )}
                      </td>
                      <td data-label="Access">
                        <span className="pt-small pt-muted">{accessSummary(m)}</span>
                      </td>
                      <td data-label="Status">
                        <Badge tone={m.status === 'active' ? 'ok' : 'danger'}>{m.status === 'active' ? 'Active' : 'Suspended'}</Badge>
                      </td>
                      <td data-label="Open jobs" className="num">
                        {openCount[m.id] || 0}
                      </td>
                      <td data-label="" className="num">
                        {canEditSeat && (
                          <div className="pt-row" style={{ justifyContent: 'flex-end' }}>
                            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setAccessTarget(m)}>
                              Access
                            </button>
                            <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => setRemoving(m)}>
                              Remove
                            </button>
                          </div>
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

      <Panel flush title="Pending invites" description="Invite links stay valid until the person joins or you revoke them.">
        {loading ? (
          <SkeletonRows rows={1} />
        ) : invites.length === 0 ? (
          <EmptyState title="No invites waiting" text="Invite an admin to share the running of the business, or an engineer to take assigned jobs." />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th scope="col">Invited</th>
                  <th scope="col">Role</th>
                  <th scope="col">Sent</th>
                  <th scope="col" className="num">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invites.map((i) => (
                  <tr key={i.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <strong>{i.name}</strong>
                        <span>{i.email}</span>
                      </div>
                    </td>
                    <td data-label="Role">
                      <Badge tone={ROLE_TONE[i.teamRole]}>{TEAM_ROLES[i.teamRole]}</Badge>
                    </td>
                    <td data-label="Sent">
                      {fmtDate(i.at)} by {i.invitedBy}
                    </td>
                    <td data-label="" className="num">
                      <div className="pt-row" style={{ justifyContent: 'flex-end' }}>
                        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => copy(inviteLink(i.id), () => showToast('Invite link copied'))}>
                          Copy invite link
                        </button>
                        <button
                          type="button"
                          className="lw-btn pt-btn-ghost lw-btn-sm"
                          onClick={() => {
                            revokeInvite(i.id);
                            showToast(`Invite for ${i.name} revoked`);
                          }}
                        >
                          Revoke
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Role & access levels" description="Only the account owner can promote, restrict or remove company admins.">
        <dl className="pt-dl">
          <dt>
            <Badge tone="info">Owner</Badge>
          </dt>
          <dd>Full control over billing, storefront, all leads, job assignments, and admin seats.</dd>
          <dt>
            <Badge tone="sch">Admin</Badge>
          </dt>
          <dd>Manages company leads, job assignments, storefront and engineer seats; per-seat access can be tailored.</dd>
          <dt>
            <Badge>Engineer</Badge>
          </dt>
          <dd>Sees only assigned jobs, customer messages and quotes unless granted extra workspace permissions.</dd>
        </dl>
      </Panel>

      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} canInviteAdmin={myRole === 'owner'} />

      <PermissionsDialog
        open={!!accessTarget}
        member={accessTarget}
        onClose={() => setAccessTarget(null)}
        onSave={(member, draft) => {
          const res = setMemberPermissions(member.id, draft);
          if (res.ok) showToast(`Updated permissions for ${member.name}`);
          setAccessTarget(null);
        }}
      />

      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        description="Their access ends straight away. You can invite them again later."
        footer={
          <>
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => setRemoving(null)}>
              {t('action.cancel')}
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              onClick={() => {
                const res = removeTeamMember(removing.id);
                if (res.ok) showToast(`${removing.name} removed`);
                setRemoving(null);
              }}
            >
              Remove from team
            </button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          {openCount[removing?.id]
            ? `Their ${openCount[removing?.id]} open job${openCount[removing?.id] === 1 ? '' : 's'} will return to Unassigned so you can hand them to someone else.`
            : 'They have no open jobs assigned.'}
        </p>
      </Dialog>
    </>
  );
}

function InviteDialog({ open, onClose, canInviteAdmin }) {
  const { t } = useTranslation();
  const { inviteTeamMember } = useMarketplace();
  const [f, setF] = useState({ name: '', email: '', teamRole: 'engineer' });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(null);
  const [copied, setCopied] = useState(false);

  const close = () => {
    onClose();
    setTimeout(() => {
      setF({ name: '', email: '', teamRole: 'engineer' });
      setErrors({});
      setSent(null);
      setCopied(false);
    }, 0);
  };

  const submit = () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Enter their name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Enter a valid email, like name@example.co.uk.';
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(e.name ? 'inv-name' : 'inv-email')?.focus();
      return;
    }
    const res = inviteTeamMember.silent(f);
    if (res.ok) setSent(res.result);
    else setErrors({ email: res.error });
  };

  if (sent) {
    const link = inviteLink(sent.id);
    return (
      <Dialog
        open={open}
        onClose={close}
        title={`Invite ready for ${sent.name}`}
        description="When the API is connected we email this link automatically. For now, send it yourself."
        footer={
          <button type="button" className="lw-btn lw-btn-primary" onClick={close}>
            Done
          </button>
        }
      >
        <div className="pt-field">
          <label htmlFor="inv-link">Invite link</label>
          <div className="pt-row" style={{ flexWrap: 'nowrap' }}>
            <input id="inv-link" className="lw-input" readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" className="lw-btn lw-btn-outline" onClick={() => copy(link, () => setCopied(true))}>
              {copied ? <CheckIcon size={16} /> : null} {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="pt-help">
            {sent.email} joins as {TEAM_ROLES[sent.teamRole]}.
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t('trader.invite')}
      description="They set their own password from the invite link."
      footer={
        <>
          <button type="button" className="lw-btn lw-btn-outline" onClick={close}>
            {t('action.cancel')}
          </button>
          <button type="button" className="lw-btn lw-btn-primary" onClick={submit}>
            Create invite
          </button>
        </>
      }
    >
      <div className="pt-form">
        <div className="pt-form-row">
          <Field label={t('auth.fullName')} error={errors.name} htmlFor="inv-name">
            {(a) => <input {...a} className="lw-input" autoComplete="off" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
          </Field>
          <Field label={t('auth.email')} error={errors.email} htmlFor="inv-email">
            {(a) => <input {...a} className="lw-input" type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}
          </Field>
        </div>
        <fieldset className="tr-fieldset">
          <legend className="pt-label">Role</legend>
          <div className="pt-choices">
            {[
              ...(canInviteAdmin ? [{ v: 'admin', title: TEAM_ROLES.admin, sub: 'Runs the business with you: leads, quotes, storefront, billing and engineer seats.' }] : []),
              { v: 'engineer', title: TEAM_ROLES.engineer, sub: 'Only the jobs assigned to them: the chat, quotes and marking work complete.' },
            ].map((o) => (
              <label key={o.v} className="pt-choice">
                <input type="radio" name="inv-role" checked={f.teamRole === o.v} onChange={() => setF({ ...f, teamRole: o.v })} />
                <span className="pt-choice-body">
                  <strong>{o.title}</strong>
                  <span>{o.sub}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Dialog>
  );
}
