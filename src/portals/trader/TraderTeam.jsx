import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckIcon, PlusIcon, UsersIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { accessSummary, hasTraderPermission, isCompany, TEAM_ROLES, teamMembers, teamRoleOf } from '../../services/marketplaceService';
import { fmtDate } from '../../utils/time';
import { OPEN_STAGES } from '../../constants/defaultState';
import PermissionsDialog from '../../portal/PermissionsDialog';
import { Avatar, Badge, Dialog, EmptyState, Field, PageHead, Panel, SkeletonRows, useLoad } from '../../portal/ui';
import { useTraderJobs } from './common';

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
    jobs.filter((j) => j.assignedTo && OPEN_STAGES.includes(j.stage)).forEach((j) => {
      m[j.assignedTo] = (m[j.assignedTo] || 0) + 1;
    });
    return m;
  }, [jobs]);

  if (!isCompany(myTrader)) {
    return (
      <div className="tp">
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
      </div>
    );
  }

  const invites = (myTrader.invites || []).filter((i) => i.status === 'pending');

  return (
    <div className="tp">
      <PageHead
        title={t('nav.team')}
        description={`People who can see and work on jobs for ${myTrader.company?.legalName || myTrader.name}. Roster hires and external workers are managed in the Workforce console.`}
        actions={
          <>
            {hasTraderPermission(currentUser, 'assign') && (
              <Link to="/trader/workforce?tab=roster" className="lw-btn lw-btn-outline">
                Workforce console
              </Link>
            )}
            <button type="button" className="lw-btn lw-btn-primary" onClick={() => setInviteOpen(true)}>
              <PlusIcon size={16} /> {t('trader.invite')}
            </button>
          </>
        }
      />

      <Panel flush title="Members" actions={<span className="tu-small tu-faint">{team.length} {team.length === 1 ? 'person' : 'people'}</span>}>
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
                  <th scope="col" className="num">
                    Open jobs
                  </th>
                  <th scope="col" className="num">
                    <span className="tu-faint">Actions</span>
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
                        <div className="tu-row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                          <Avatar name={m.name} />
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
                      <td data-label="Role" className="tu-mid">
                        {canEditSeat ? (
                          <>
                            <label htmlFor={`role-${m.id}`} className="visually-hidden">
                              Role for {m.name}
                            </label>
                            <select
                              id={`role-${m.id}`}
                              className="lw-select tu-select-sm"
                              style={{ width: 'auto', paddingInline: '8px 28px' }}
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
                        ) : (
                          TEAM_ROLES[role] || role
                        )}
                      </td>
                      <td data-label="Access" className="tu-mid tu-muted">
                        {accessSummary(m)}
                      </td>
                      <td data-label="Status" className="tu-mid">
                        <Badge tone={m.status === 'active' ? 'ok' : 'danger'}>{m.status === 'active' ? 'Active' : 'Suspended'}</Badge>
                      </td>
                      <td data-label="Open jobs" className="num tu-mid tu-num">
                        {openCount[m.id] || 0}
                      </td>
                      <td data-label="" className="num tu-mid">
                        {canEditSeat ? (
                          <div className="tu-row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                            <button type="button" className="lw-btn tu-btn-quiet lw-btn-sm" onClick={() => setAccessTarget(m)}>
                              Access<span className="visually-hidden"> for {m.name}</span>
                            </button>
                            <button type="button" className="lw-btn tu-btn-quiet tu-danger lw-btn-sm" onClick={() => setRemoving(m)}>
                              Remove<span className="visually-hidden"> {m.name}</span>
                            </button>
                          </div>
                        ) : (
                          isOwner && <span className="tu-small tu-faint">Account owner</span>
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

      <div className="tu-g2e">
        <Panel flush title="Pending invites" actions={<span className="tu-small tu-faint">Valid until they join or you revoke</span>}>
          {loading ? (
            <SkeletonRows rows={1} />
          ) : invites.length === 0 ? (
            <EmptyState title="No invites waiting" text="Invite an admin to share the running of the business, or an engineer to take assigned jobs." />
          ) : (
            <ul className="tu-list">
              {invites.map((i) => (
                <li key={i.id} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <div className="pt-cell-title tu-grow">
                    <strong>{i.name}</strong>
                    <span>{i.email}</span>
                    <span>
                      {TEAM_ROLES[i.teamRole] || i.teamRole}, sent {fmtDate(i.at)} by {i.invitedBy}
                    </span>
                  </div>
                  <div className="tu-row" style={{ gap: 4 }}>
                    <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => copy(inviteLink(i.id), () => showToast('Invite link copied'))}>
                      Copy invite link<span className="visually-hidden"> for {i.name}</span>
                    </button>
                    <button
                      type="button"
                      className="lw-btn tu-btn-quiet lw-btn-sm"
                      onClick={() => {
                        revokeInvite(i.id);
                        showToast(`Invite for ${i.name} revoked`);
                      }}
                    >
                      Revoke<span className="visually-hidden"> invite for {i.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          flush
          title="Roles and access"
          footer={
            <span className="tu-small tu-faint" style={{ marginInlineEnd: 'auto' }}>
              Only the account owner can promote, restrict or remove company admins.
            </span>
          }
        >
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Can do</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="tu-strong tu-nowrap">{TEAM_ROLES.owner}</td>
                  <td className="tu-muted">Full control over billing, storefront, all leads, job assignments and admin seats.</td>
                </tr>
                <tr>
                  <td className="tu-strong tu-nowrap">{TEAM_ROLES.admin}</td>
                  <td className="tu-muted">Company leads, job assignments, storefront and engineer seats. Access can be tailored per seat.</td>
                </tr>
                <tr>
                  <td className="tu-strong tu-nowrap">{TEAM_ROLES.engineer}</td>
                  <td className="tu-muted">Only assigned jobs, their customer messages and quotes, unless granted extra permissions.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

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
    </div>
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
          <div className="tu-row" style={{ flexWrap: 'nowrap' }}>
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
      <div className="tu-form">
        <div className="tu-form-2">
          <Field label={t('auth.fullName')} error={errors.name} htmlFor="inv-name">
            {(a) => <input {...a} className="lw-input" autoComplete="off" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
          </Field>
          <Field label={t('auth.email')} error={errors.email} htmlFor="inv-email">
            {(a) => <input {...a} className="lw-input" type="email" autoComplete="off" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}
          </Field>
        </div>
        <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: 'grid', gap: 6 }}>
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
