// Business details, KYC checklist and team panels for the admin trader page.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, FileIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, accessSummary, REQUIRED_DOCS, TEAM_ROLES, teamMembers, teamRoleOf } from '../../services/marketplaceService';
import { fmtDate, timeAgo } from '../../utils/time';
import { DOC_TONE, KYC_TONE } from '../../constants/statusTones';
import { AccountTypeBadge, RoleBadge } from '../../portal/badges';
import PermissionsDialog from '../../portal/PermissionsDialog';
import { Badge, ConfirmDialog, EmptyState, Panel, Switch } from '../../portal/ui';
import { Link } from 'react-router-dom';
import { latestPacketFor, packetStage, VERIFICATION_SUBJECTS } from '../../services/enterpriseService';
import { gradeLabel } from '../../constants/qualifications';
import { agoText, AiResultBadge, CertStatusBadge, PacketStageBadge } from '../trader/VerificationForm';
import Strikes from './Strikes';

const COMPANIES_HOUSE = 'https://find-and-update.company-information.service.gov.uk/company/';
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** For each required document type: the best upload and its status */
export function kycChecklist(trader) {
  const required = REQUIRED_DOCS[trader.accountType || 'sole_trader'] || [];
  const rank = { approved: 3, pending: 2, rejected: 1 };
  return required.map((type) => {
    const docs = (trader.documents || []).filter((d) => d.type === type);
    const best = docs.sort((a, b) => (rank[b.status] || 0) - (rank[a.status] || 0))[0];
    return { type, doc: best || null, status: best ? best.status : 'missing' };
  });
}

export function BusinessPanel({ trader }) {
  const c = trader.company;
  const isCo = trader.accountType === 'company';
  return (
    <Panel title="Business details" description={ACCOUNT_TYPES[trader.accountType] || 'Sole trader'}>
      <dl className="pt-dl">
        <dt>Account type</dt>
        <dd>
          <AccountTypeBadge trader={{ accountType: trader.accountType || 'sole_trader' }} />
        </dd>
        {isCo && c ? (
          <>
            <dt>Legal name</dt>
            <dd>{c.legalName || 'Not given'}</dd>
            <dt>Companies House</dt>
            <dd>
              {c.companyNumber ? (
                <a className="pt-link" href={`${COMPANIES_HOUSE}${encodeURIComponent(c.companyNumber)}`} target="_blank" rel="noopener noreferrer">
                  {c.companyNumber}
                  <span className="visually-hidden"> (opens Companies House in a new tab)</span>
                </a>
              ) : (
                'Not given'
              )}
            </dd>
            <dt>VAT number</dt>
            <dd>{c.vatNumber || 'Not VAT registered'}</dd>
            <dt>Registered address</dt>
            <dd>{c.registeredAddress || 'Not given'}</dd>
          </>
        ) : (
          <>
            <dt>Trading as</dt>
            <dd>{trader.name}</dd>
            <dt>Base area</dt>
            <dd>{trader.area}</dd>
          </>
        )}
      </dl>
    </Panel>
  );
}

export function KycPanel({ trader }) {
  const { t } = useTranslation();
  const { setKyc, reviewDocument, adminUpdate, showToast } = useMarketplace();
  const [dialog, setDialog] = useState(null);
  const [override, setOverride] = useState(false);
  const list = kycChecklist(trader);
  const blockers = list.filter((x) => x.status !== 'approved');
  const canVerify = blockers.length === 0;
  const extra = (trader.documents || []).filter((d) => !list.some((x) => x.type === d.type));

  const close = () => {
    setDialog(null);
    setOverride(false);
  };
  const confirm = () => {
    const res = setKyc(trader.id, dialog);
    if (res.ok && dialog === 'verified' && !canVerify) {
      adminUpdate({}, 'KYC verified with override', `${trader.name}, outstanding: ${blockers.map((b) => `${b.type} (${b.status})`).join(', ')}`);
    }
    if (res.ok) showToast(`KYC set to ${t(`admin.kyc.${dialog}`).toLowerCase()} for ${trader.name}`);
    close();
  };

  const docRow = (d, label) => (
    <tr key={d ? d.id : label}>
      <td data-label="">
        <div className="pt-cell-title">
          <strong>{label}</strong>
          <span>{d ? `${d.name}, uploaded ${fmtDate(d.uploaded)}` : 'Not uploaded'}</span>
        </div>
      </td>
      <td data-label="Status">
        <Badge tone={d ? DOC_TONE[d.status] : 'off'}>{d ? cap(d.status) : 'Missing'}</Badge>
      </td>
      <td data-label="">
        {d && (
          <div className="pt-row" style={{ justifyContent: 'flex-end' }}>
            {d.status !== 'approved' && (
              <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => reviewDocument(trader.id, d.id, 'approved')}>
                {t('admin.approve')}
              </button>
            )}
            {d.status !== 'rejected' && (
              <button type="button" className="lw-btn pt-btn-danger lw-btn-sm" onClick={() => reviewDocument(trader.id, d.id, 'rejected')}>
                {t('admin.reject')}
              </button>
            )}
          </div>
        )}
      </td>
    </tr>
  );

  return (
    <Panel
      title="Verification"
      description={`${ACCOUNT_TYPES[trader.accountType] || 'Sole trader'} checklist: ${list.length - blockers.length} of ${list.length} required documents approved.`}
      flush
      actions={<Badge tone={KYC_TONE[trader.kyc]}>KYC {t(`admin.kyc.${trader.kyc}`).toLowerCase()}</Badge>}
      footer={
        <>
          {trader.kyc === 'verified' ? (
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setDialog('pending')}>
              Set back to pending
            </button>
          ) : (
            <>
              {!canVerify && (
                <span className="pt-muted pt-small" style={{ marginInlineEnd: 'auto' }}>
                  Verify unlocks when every required document is approved.
                </span>
              )}
              <button type="button" className="lw-btn pt-btn-danger lw-btn-sm" onClick={() => setDialog('rejected')}>
                {t('admin.reject')}
              </button>
              <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => setDialog('verified')}>
                {canVerify ? t('admin.verify') : `${t('admin.verify')}…`}
              </button>
            </>
          )}
        </>
      }
    >
      {list.length === 0 && extra.length === 0 ? (
        <EmptyState icon={FileIcon} title="No documents required or uploaded" />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack">
            <thead>
              <tr>
                <th>Required document</th>
                <th>Status</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((x) => docRow(x.doc, x.type))}
              {extra.map((d) => docRow(d, `${d.type} (extra)`))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!dialog}
        onClose={close}
        danger={dialog === 'rejected'}
        confirmDisabled={dialog === 'verified' && !canVerify && !override}
        title={dialog === 'verified' ? `Verify ${trader.name}?` : dialog === 'rejected' ? `Reject verification for ${trader.name}?` : 'Set KYC back to pending?'}
        description={
          dialog === 'verified'
            ? 'Pending documents are approved and the Verified badge goes live on the storefront.'
            : dialog === 'rejected'
              ? 'The business is told to re-upload valid documents and the Verified badge is removed.'
              : 'The Verified badge is removed until you review again.'
        }
        confirmLabel={dialog === 'verified' ? t('admin.verify') : dialog === 'rejected' ? t('admin.reject') : t('action.confirm')}
        onConfirm={confirm}
      >
        {dialog === 'verified' && !canVerify && (
          <div className="pt-form">
            <div className="pt-banner pt-banner--warn" role="status" style={{ margin: 0 }}>
              <div className="pt-banner-body">
                <strong>Not every required document is approved</strong>
                <p>{blockers.map((b) => `${b.type}: ${b.status}`).join('. ')}.</p>
              </div>
            </div>
            <label className="pt-check">
              <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
              <span>Verify anyway. The override and the missing items are written to the audit log.</span>
            </label>
          </div>
        )}
      </ConfirmDialog>
    </Panel>
  );
}

export function TeamPanel({ trader }) {
  const { rawState: s, setUserStatus, adminUpdate, adminSetTeamRole, adminSetMemberPermissions, showToast } = useMarketplace();
  const [target, setTarget] = useState(null);
  const [accessTarget, setAccessTarget] = useState(null);
  const members = teamMembers(s, trader.id)
    .filter((u) => u.status !== 'removed')
    .sort((a, b) => (a.id === trader.ownerId ? -1 : b.id === trader.ownerId ? 1 : 0));
  const invites = (trader.invites || []).filter((i) => i.status === 'pending');

  const apply = () => {
    const { user, next } = target;
    if (user.id === trader.ownerId) {
      // Owner status gates the whole business listing
      setUserStatus(user.id, next);
    } else {
      // Team member only: the business stays listed
      adminUpdate({ users: s.users.map((u) => (u.id === user.id ? { ...u, status: next } : u)) }, next === 'suspended' ? 'Suspended team member' : 'Reinstated team member', `${user.name} (${trader.name})`);
    }
    showToast(`${user.name} ${next === 'suspended' ? 'suspended' : 'reinstated'}`);
    setTarget(null);
  };

  return (
    <Panel title="Team & access" description={`${members.length} active seat${members.length === 1 ? '' : 's'}${invites.length ? `, ${invites.length} invite pending` : ''}`} flush>
      <div className="pt-table-wrap">
        <table className="pt-table pt-table--stack">
          <thead>
            <tr>
              <th>Member</th>
              <th>Role</th>
              <th>Access</th>
              <th>Status</th>
              <th>Strikes</th>
              <th className="num">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const role = m.id === trader.ownerId ? 'owner' : teamRoleOf(m);
              const isOwner = role === 'owner';
              return (
                <tr key={m.id}>
                  <td data-label="">
                    <div className="pt-cell-title">
                      <strong>{m.name}</strong>
                      <span>
                        {m.email}, joined {fmtDate(m.joined)}
                      </span>
                    </div>
                  </td>
                  <td data-label="Role">
                    {isOwner ? (
                      <RoleBadge role="owner" />
                    ) : (
                      <>
                        <label htmlFor={`adm-role-${m.id}`} className="visually-hidden">
                          Role for {m.name}
                        </label>
                        <select
                          id={`adm-role-${m.id}`}
                          className="lw-select tr-assign"
                          value={role}
                          onChange={(e) => {
                            const res = adminSetTeamRole(trader.id, m.id, e.target.value);
                            if (res.ok) showToast(`${m.name} set to ${TEAM_ROLES[e.target.value]}`);
                          }}
                        >
                          <option value="admin">{TEAM_ROLES.admin}</option>
                          <option value="engineer">{TEAM_ROLES.engineer}</option>
                        </select>
                      </>
                    )}
                  </td>
                  <td data-label="Access">
                    <span className="pt-small pt-muted">{accessSummary(m)}</span>
                  </td>
                  <td data-label="Status">
                    <Badge tone={m.status === 'active' ? 'ok' : m.status === 'suspended' ? 'danger' : 'off'}>{cap(m.status)}</Badge>
                  </td>
                  <td data-label="Strikes">
                    <Strikes user={m} compact />
                  </td>
                  <td data-label="" className="num">
                    <div className="pt-row pt-row--actions">
                      {!isOwner && (
                        <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setAccessTarget(m)}>
                          Manage access
                        </button>
                      )}
                      {m.status !== 'removed' && (
                        <button
                          type="button"
                          className={`lw-btn lw-btn-sm ${m.status === 'suspended' ? 'lw-btn-outline' : 'pt-btn-danger'}`}
                          onClick={() => setTarget({ user: m, next: m.status === 'suspended' ? 'active' : 'suspended' })}
                        >
                          {m.status === 'suspended' ? 'Reinstate' : 'Suspend'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {invites.map((i) => (
              <tr key={i.id}>
                <td data-label="">
                  <div className="pt-cell-title">
                    <strong>{i.name}</strong>
                    <span>
                      {i.email}, invited by {i.invitedBy} {timeAgo(i.at).toLowerCase()}
                    </span>
                  </div>
                </td>
                <td data-label="Role">
                  <RoleBadge role={i.teamRole} />
                </td>
                <td data-label="Access">
                  <span className="pt-small pt-muted">{i.teamRole === 'admin' ? 'Full business access' : 'Assigned jobs only'}</span>
                </td>
                <td data-label="Status">
                  <Badge tone="warn">Invite pending</Badge>
                </td>
                <td data-label="" />
                <td data-label="" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {members.length === 1 && invites.length === 0 && (
        <p className="pt-inline-note pt-muted pt-small" style={{ padding: 'var(--space-sm) var(--space-lg)' }}>
          <CheckIcon size={12} /> Works alone. No engineers or admins on this account.
        </p>
      )}

      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        danger={target?.next === 'suspended'}
        title={target ? `${target.next === 'suspended' ? 'Suspend' : 'Reinstate'} ${target.user.name}?` : ''}
        description={
          target?.user.id === trader.ownerId
            ? target?.next === 'suspended'
              ? 'This is the account owner. Suspending them also hides the whole business from search.'
              : 'The owner can sign in again and the business returns to search if its subscription is current.'
            : target?.next === 'suspended'
              ? `Only this person loses access. ${trader.name} stays listed and the rest of the team keeps working.`
              : 'Sign-in is restored straight away.'
        }
        confirmLabel={target?.next === 'suspended' ? 'Suspend' : 'Reinstate'}
        onConfirm={apply}
      />

      <PermissionsDialog
        open={!!accessTarget}
        member={accessTarget}
        onClose={() => setAccessTarget(null)}
        onSave={(member, draft) => {
          const res = adminSetMemberPermissions(trader.id, member.id, draft);
          if (res.ok) showToast(`Updated permissions for ${member.name}`);
          setAccessTarget(null);
        }}
      />
    </Panel>
  );
}

/** Spec 4.3: the trader's latest verification packet and their graded certifications */
export function VerificationPacketPanel({ trader }) {
  const { rawState: s } = useMarketplace();
  const packet = latestPacketFor(s, trader.id, ['provider', 'company', 'company_upgrade', 'external_worker']);
  const stage = packetStage(packet);
  const certs = trader.certifications || [];
  return (
    <Panel
      title="Verification packet"
      description={packet ? `${VERIFICATION_SUBJECTS[packet.subject] || packet.subject}, updated ${agoText(packet.updatedAt)}` : 'Two-stage check: AI screening, then manual review.'}
      actions={<PacketStageBadge stage={stage} />}
      flush
      footer={
        packet ? (
          <Link to={`/admin/verification/${packet.id}`} className="lw-btn lw-btn-outline lw-btn-sm">
            Open {packet.id}
          </Link>
        ) : null
      }
    >
      {packet && (
        <div className="pt-panel-body">
          <dl className="pt-dl">
            <dt>AI screening</dt>
            <dd>
              <AiResultBadge result={packet.aiScreeningResult} />
            </dd>
            <dt>Attempts</dt>
            <dd className="pt-num">{packet.attempts || 1}</dd>
            {packet.manualReview?.reviewedBy && (
              <>
                <dt>Reviewed by</dt>
                <dd>{packet.manualReview.reviewedBy}</dd>
              </>
            )}
          </dl>
        </div>
      )}
      {!packet && certs.length === 0 ? (
        <EmptyState icon={FileIcon} title="Nothing submitted yet" text="The provider has not sent verification documents or qualifications." />
      ) : certs.length === 0 ? (
        <p className="pt-muted pt-small" style={{ margin: 0, padding: '0 var(--space-lg) var(--space-md)' }}>
          No certifications on the account.
        </p>
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack">
            <thead>
              <tr>
                <th scope="col">Certification</th>
                <th scope="col">Grade</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {certs.map((c) => (
                <tr key={c.id}>
                  <td data-label="">
                    <div className="pt-cell-title">
                      <strong>{c.title}</strong>
                      {c.issuingCollege && <span>{c.issuingCollege}</span>}
                    </div>
                  </td>
                  <td data-label="Grade">{gradeLabel(c.gradeLevel) || 'Not set'}</td>
                  <td data-label="Status">
                    <CertStatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/** Admin-promoted placement: feeds the W5 boost in the AI recommendation score */
export function PromotedPlacementPanel({ trader }) {
  const { setTraderBoost, can, showToast } = useMarketplace();
  const [error, setError] = useState('');
  const allowed = can('ai_rules', 'write');
  return (
    <Panel title="Promoted placement">
      <div className="pt-stack" style={{ gap: 8 }}>
        <Switch
          checked={!!trader.boost}
          disabled={!allowed}
          label={trader.boost ? 'Promoted in Recommended' : 'Not promoted'}
          onChange={(on) => {
            const res = setTraderBoost.silent(trader.id, on);
            if (res.ok) {
              setError('');
              showToast(on ? `${trader.name} promoted` : `Promotion removed from ${trader.name}`);
            } else setError(res.error);
          }}
        />
        <p className="pt-muted pt-small" style={{ margin: 0 }}>
          Adds the W5 boost to this provider's AI recommendation score, so they rank higher in the Recommended slot. Ratings, distance and grades still count.
          {!allowed && ' Only roles that can edit AI rules can change this.'}
        </p>
        {error && (
          <p className="pt-help is-error" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    </Panel>
  );
}
