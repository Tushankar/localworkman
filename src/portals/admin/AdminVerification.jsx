// /admin/verification and /admin/verification/:id: spec 4.3 Level 2 manual
// review. Queue by packet stage, then a two-column review: AI evidence on the
// left, the decision panel (sticky) on the right.

import { Fragment, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Eye, FileText, ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { findPacket, packetStage, VERIFICATION_SUBJECTS } from '../../services/enterpriseService';
import { findTrader } from '../../services/marketplaceService';
import { gradeLabel } from '../../constants/qualifications';
import { downloadCSV } from '../../utils/exporters';
import { fmtDate, fmtDateTime, timeAgo } from '../../utils/time';
import { Badge, Banner, ConfirmDialog, Dialog, EmptyState, ErrorState, Field, PageHead, Panel, SkeletonRows, Spinner, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { ExportButtons, NotFound, Pager, SearchBox, usePaged } from './adminKit';
import { agoText, AiResultBadge, CertStatusBadge, extractedRows, FIELD_LABELS, packetDocuments, PacketStageBadge, WORK_RIGHTS } from '../trader/VerificationForm';
import '../../styles/v2-verification.css';

const TABS = [
  { value: 'queued', label: 'Ready for review' },
  { value: 'ai_flagged', label: 'AI flagged' },
  { value: 'clarification', label: 'Clarification' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

const REVIEW_LABEL = { VERIFIED: 'Approved', CLARIFICATION: 'Clarification requested', REJECTED: 'Rejected', WITHDRAWN: 'Withdrawn' };
const REVIEW_TONE = { VERIFIED: 'ok', CLARIFICATION: 'warn', REJECTED: 'danger', WITHDRAWN: 'off' };

/** Business column: the provider's trading name, the company, or the company that submitted an external worker */
function businessOf(s, p) {
  if (p.subject === 'external_worker') {
    const co = findTrader(s, p.companyId);
    return { name: co?.name || 'Unknown company', sub: 'Submitted by company', to: co ? `/admin/traders/${co.id}` : null };
  }
  const t = findTrader(s, p.traderId);
  if (p.subject === 'company' || p.subject === 'company_upgrade') return { name: p.companyDocs?.legalName || t?.name || '', sub: p.companyDocs?.registrationNo || '', to: t ? `/admin/traders/${t.id}` : null };
  return { name: t?.name || '', sub: 'Sole trader', to: t ? `/admin/traders/${t.id}` : null };
}

export default function AdminVerification() {
  const { id } = useParams();
  return id ? <PacketReview id={id} /> : <Queue />;
}

// =====================================================================
// Queue
// =====================================================================

function Queue() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { rawState: s } = useMarketplace();
  const [tab, setTab] = useUrlState('tab', 'queued');
  const [q, setQ] = useUrlState('q', '');
  const loading = useLoad(`admin-verification-${tab}`);

  const all = useMemo(() => (Array.isArray(s.verifications) ? s.verifications : null), [s.verifications]);
  const counts = useMemo(() => {
    const c = {};
    (all || []).forEach((p) => {
      const st = packetStage(p);
      c[st] = (c[st] || 0) + 1;
    });
    return c;
  }, [all]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (all || [])
      .filter((p) => packetStage(p) === tab)
      .filter((p) => !term || [p.id, p.person?.name, p.person?.email, businessOf(s, p).name].join(' ').toLowerCase().includes(term))
      .sort((a, b) =>
        // Ready for review is first in, first out; everything else newest first
        tab === 'queued' ? new Date(a.updatedAt) - new Date(b.updatedAt) : new Date(b.updatedAt) - new Date(a.updatedAt)
      );
  }, [all, tab, q, s]);
  const paged = usePaged(list, 20);

  return (
    <>
      <PageHead
        title={t('nav.verificationQueue')}
        description="Level 2 manual review. Packets arrive here after AI screening (Level 1) passes; flagged packets go back to the applicant first."
        actions={
          <ExportButtons
            onCsv={() =>
              downloadCSV(
                all || [],
                [
                  { key: 'id', label: 'Packet' },
                  { label: 'Applicant', value: (p) => p.person?.name },
                  { label: 'Subject', value: (p) => VERIFICATION_SUBJECTS[p.subject] || p.subject },
                  { label: 'Business', value: (p) => businessOf(s, p).name },
                  { label: 'Stage', value: (p) => packetStage(p) },
                  { label: 'AI result', value: (p) => p.aiScreeningResult?.status || '' },
                  { label: 'AI flags', value: (p) => (p.aiScreeningResult?.flags || []).map((f) => f.text).join('; ') },
                  { key: 'attempts', label: 'Attempts' },
                  { key: 'submittedAt', label: 'First submitted' },
                  { key: 'updatedAt', label: 'Updated' },
                  { label: 'Reviewed by', value: (p) => p.manualReview?.reviewedBy || '' },
                ],
                'verification-queue.csv'
              )
            }
          />
        }
      />
      <Panel flush>
        <Tabs label="Verification stage" value={tab} onChange={setTab} tabs={TABS.map((x) => ({ ...x, count: counts[x.value] || 0 }))} />
        <div className="pt-toolbar">
          <SearchBox value={q} onChange={setQ} label="Search packets" placeholder="Search name, email or VER number" />
        </div>
        {!all ? (
          <ErrorState title="The verification queue could not be loaded." text="Reload the page. If it keeps happening, reset the demo data." />
        ) : loading ? (
          <SkeletonRows rows={4} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={q ? `No packets match “${q}”` : { queued: 'Nothing waiting for review', ai_flagged: 'No AI-flagged packets', clarification: 'No packets waiting on applicants', verified: 'No verified packets yet', rejected: 'No rejected packets', withdrawn: 'No withdrawn packets' }[tab]}
            text={tab === 'queued' && !q ? 'Packets appear here as soon as they pass AI screening.' : undefined}
          />
        ) : (
          <>
            <div className="pt-table-wrap">
              <table className="pt-table pt-table--stack vf-queue">
                <thead>
                  <tr>
                    <th scope="col">Packet</th>
                    <th scope="col">Applicant</th>
                    <th scope="col">Subject</th>
                    <th scope="col">Business</th>
                    <th scope="col">AI result</th>
                    <th scope="col">Submitted</th>
                    <th scope="col" className="num">
                      Attempts
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paged.rows.map((p) => {
                    const b = businessOf(s, p);
                    return (
                      <tr key={p.id} onClick={(e) => !e.target.closest('a') && navigate(`/admin/verification/${p.id}`)}>
                        <td data-label="">
                          <Link to={`/admin/verification/${p.id}`} className="pt-link vf-id">
                            {p.id}
                          </Link>
                        </td>
                        <td data-label="Applicant">
                          <div className="pt-cell-title">
                            <strong>{p.person?.name}</strong>
                            <span>{p.person?.email || p.person?.phone}</span>
                          </div>
                        </td>
                        <td data-label="Subject">{VERIFICATION_SUBJECTS[p.subject] || p.subject}</td>
                        <td data-label="Business">
                          <div className="pt-cell-title">
                            <strong>{b.name || 'None'}</strong>
                            {b.sub && <span>{b.sub}</span>}
                          </div>
                        </td>
                        <td data-label="AI result">
                          <AiResultBadge result={p.aiScreeningResult} />
                        </td>
                        <td data-label="Submitted">
                          <time dateTime={p.updatedAt} title={fmtDateTime(p.updatedAt)}>
                            {timeAgo(p.updatedAt)}
                          </time>
                        </td>
                        <td data-label="Attempts" className="num pt-num">
                          {p.attempts || 1}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager {...paged} />
          </>
        )}
      </Panel>
    </>
  );
}

// =====================================================================
// Packet review
// =====================================================================

function approvalEffect(s, p) {
  if (p.subject === 'external_worker') {
    const co = findTrader(s, p.companyId);
    return (
      <>
        Approving <strong>auto-provisions {p.person.name}'s individual account</strong> (temporary password by SMS) and <strong>activates their roster link</strong> with {co?.name || 'the company'}. Certifications are approved with it.
      </>
    );
  }
  if (p.subject === 'qualification') {
    const t = findTrader(s, p.traderId);
    return (
      <>
        Approving adds <strong>{p.certifications[0]?.title || 'this qualification'}</strong> to {t?.name || 'the provider'}'s verified credentials. It shows on the listing and counts in the customer certification filter. The account is already verified.
      </>
    );
  }
  if (p.subject === 'company_upgrade') {
    const t = findTrader(s, p.traderId);
    return (
      <>
        Approving <strong>converts {t?.name || 'the account'} to a Company account</strong> under {p.companyDocs?.legalName || 'the registered name'}. Ratings, reviews, job history and credentials stay on the same record.
      </>
    );
  }
  return (
    <>
      Approving marks the account <strong>Verified</strong>: the badge goes live, certifications are approved and the listing <strong>can appear in customer search</strong>.
    </>
  );
}

function PacketReview({ id }) {
  const { t } = useTranslation();
  const { rawState: s, reviewVerification, can, showToast } = useMarketplace();
  const loading = useLoad(`admin-ver-${id}`);
  const splitRef = useRef(null);
  const p = findPacket(s, id);
  const stage = packetStage(p);
  useStickyColumns(splitRef, `${loading}-${id}-${stage}`, '.pt-app--side .pt-topbar');

  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null); // 'approve' | 'reject'
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  if (!p) return <NotFound title="Verification packet not found" backTo="/admin/verification" backLabel={t('nav.verificationQueue')} />;

  const canApprove = can('verification', 'approve');
  const ai = p.aiScreeningResult;
  const history = p.manualReview?.history || [];
  const decidable = ['queued', 'ai_flagged', 'clarification'].includes(stage);
  const flagged = stage === 'ai_flagged';
  const docs = packetDocuments(p);
  const certs = p.certifications || [];
  const business = businessOf(s, p);
  const extracted = extractedRows(ai?.extractedData);

  const decide = (decision) => {
    const n = notes.trim();
    if ((decision !== 'approve' || flagged) && n.length < 5) {
      setError(decision === 'approve' ? 'Approving over AI flags needs an override note (at least 5 characters).' : 'Write a note the applicant will see (at least 5 characters).');
      setConfirm(null);
      document.getElementById('vf-notes')?.focus();
      return;
    }
    setBusy(true);
    const res = reviewVerification.silent(p.id, decision, n);
    setBusy(false);
    setConfirm(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    setNotes('');
    showToast({ approve: `${p.id} approved`, clarify: `Clarification requested on ${p.id}`, reject: `${p.id} rejected` }[decision]);
  };

  const events = [
    { key: 'sub', tone: 'off', label: 'Submitted', by: p.subject === 'external_worker' ? business.name : p.person?.name, at: p.submittedAt },
    // Each resubmission re-runs screening at the same moment, so the latest attempt is dated by it
    ...(p.attempts > 1 && ai ? [{ key: 'resub', tone: 'off', label: `Resubmitted (attempt ${p.attempts})`, by: p.subject === 'external_worker' ? business.name : p.person?.name, at: ai.screenedAt }] : []),
    ...(ai ? [{ key: 'ai', tone: ai.status === 'AI_PASSED' ? 'ok' : 'warn', label: ai.status === 'AI_PASSED' ? 'AI screening passed' : `AI flagged ${ai.flags.length}`, by: ai.model, at: ai.screenedAt }] : []),
    ...history.map((h, i) => ({ key: `h${i}`, tone: REVIEW_TONE[h.status], label: REVIEW_LABEL[h.status] || h.status, by: h.by, at: h.at, notes: h.notes })),
    // Withdrawal is not written to history by the service, so show it from the review state
    ...(stage === 'withdrawn' && !history.some((h) => h.status === 'WITHDRAWN') ? [{ key: 'wd', tone: 'off', label: 'Withdrawn', by: p.manualReview?.notes || '', at: p.manualReview?.at || p.updatedAt }] : []),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));

  return (
    <>
      <PageHead
        crumbs={[{ label: t('nav.verificationQueue'), to: '/admin/verification' }, { label: p.id }]}
        title={p.person?.name || p.id}
        description={`${VERIFICATION_SUBJECTS[p.subject] || p.subject}, ${p.id}, first submitted ${agoText(p.submittedAt)}${p.attempts > 1 ? `, attempt ${p.attempts}` : ''}.`}
        actions={
          <>
            <PacketStageBadge stage={stage} />
            {business.to && (
              <Link to={business.to} className="lw-btn lw-btn-outline lw-btn-sm">
                {p.subject === 'external_worker' ? 'Submitting company' : 'Provider account'}
              </Link>
            )}
          </>
        }
      />

      {!canApprove && (
        <Banner tone="info" title="Read only">
          Your role can view verification packets but not decide them. Ask an Operations lead or the Super Admin.
        </Banner>
      )}
      {flagged && (
        <Banner tone="warn" title="AI screening flagged this packet">
          The applicant has been asked to re-upload. You can still reject it, ask for clarification, or approve with an override note.
        </Banner>
      )}

      {loading ? (
        <Panel flush>
          <SkeletonRows rows={5} />
        </Panel>
      ) : (
        <div className="vf-split" ref={splitRef}>
          <div>
            <Panel title="AI screening" description="Level 1" actions={<AiResultBadge result={ai} />}>
              {!ai ? (
                <EmptyState title="Not screened" text="This packet has not been through AI screening." />
              ) : (
                <div className="pt-stack" style={{ gap: 12 }}>
                  {ai.flags.length > 0 && (
                    <section className="vf-panel-sec" aria-label="Flags">
                      <h3>Flags</h3>
                      <ul className="vf-flags">
                        {ai.flags.map((f) => (
                          <li key={f.code}>
                            <span>
                              <b>{FIELD_LABELS[f.field] || f.field}:</b> {f.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                  <section className="vf-panel-sec" aria-label="Extracted data">
                    <h3>Extracted by OCR</h3>
                    {extracted.length === 0 ? (
                      <p className="vf-hint">Nothing could be read.</p>
                    ) : (
                      <dl className="pt-dl vf-dl">
                        {extracted.map(([k, v]) => (
                          <Fragment key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </Fragment>
                        ))}
                      </dl>
                    )}
                  </section>
                  <p className="vf-meta">
                    {ai.model}, screened {agoText(ai.screenedAt)}
                  </p>
                </div>
              )}
            </Panel>

            <Panel title="Applicant">
              <dl className="pt-dl vf-dl">
                <dt>Name on account</dt>
                <dd>{p.person?.name || 'Not given'}</dd>
                <dt>Contact</dt>
                <dd>{[p.person?.email, p.person?.phone].filter(Boolean).join(', ') || 'Not given'}</dd>
                <dt>Trade</dt>
                <dd>{p.person?.trade || 'Not given'}</dd>
                {p.nationality && (
                  <>
                    <dt>Nationality</dt>
                    <dd>{p.nationality}</dd>
                  </>
                )}
                {p.ukVisaWorkPermit && (
                  <>
                    <dt>Right to work</dt>
                    <dd>{[WORK_RIGHTS[p.ukVisaWorkPermit.workRights], p.ukVisaWorkPermit.expiresOn && `until ${fmtDate(p.ukVisaWorkPermit.expiresOn)}`].filter(Boolean).join(', ') || 'Not given'}</dd>
                  </>
                )}
                <dt>Business</dt>
                <dd>
                  {business.name || 'None'}
                  {business.sub ? `, ${business.sub}` : ''}
                </dd>
                {p.companyDocs?.registeredAddress && (
                  <>
                    <dt>Registered office</dt>
                    <dd>{p.companyDocs.registeredAddress}</dd>
                  </>
                )}
              </dl>
            </Panel>

            <Panel title="Documents" description={`${docs.length} file${docs.length === 1 ? '' : 's'}. Originals open from secure storage.`} flush>
              {docs.length === 0 ? (
                <EmptyState icon={FileText} title="No documents attached" />
              ) : (
                <div className="pt-table-wrap">
                  <table className="pt-table pt-table--stack">
                    <thead>
                      <tr>
                        <th scope="col">Document</th>
                        <th scope="col">Details</th>
                        <th scope="col" className="num">
                          <span className="visually-hidden">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {docs.map((d) => {
                        const hasFlag = (ai?.flags || []).some((f) => f.field === d.field) && stage === 'ai_flagged';
                        return (
                          <tr key={d.key}>
                            <td data-label="">
                              <div className="pt-cell-title">
                                <strong>
                                  {d.label} {hasFlag && <Badge tone="warn">Flagged</Badge>}
                                </strong>
                                <span>{d.fileName || 'Share code only'}</span>
                              </div>
                            </td>
                            <td data-label="Details" className="pt-small">
                              {d.detail || <span className="pt-muted">None</span>}
                            </td>
                            <td data-label="" className="num">
                              {d.fileName && (
                                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setPreview(d)}>
                                  <Eye size={14} aria-hidden="true" /> View original<span className="visually-hidden"> {d.label}</span>
                                </button>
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

            <Panel title="Certifications" description="Grade levels feed the customer “Minimum certification” filter once approved." flush>
              {certs.length === 0 ? (
                <EmptyState title="No certifications submitted" />
              ) : (
                <div className="pt-table-wrap">
                  <table className="pt-table pt-table--stack">
                    <thead>
                      <tr>
                        <th scope="col">Qualification</th>
                        <th scope="col">Grade</th>
                        <th scope="col">Awarded</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {certs.map((c) => (
                        <tr key={c.id}>
                          <td data-label="">
                            <div className="pt-cell-title">
                              <strong>{c.title}</strong>
                              <span>{[c.issuingCollege, c.fileName].filter(Boolean).join(', ') || 'No file'}</span>
                            </div>
                          </td>
                          <td data-label="Grade">{gradeLabel(c.gradeLevel) || <Badge tone="warn">Not read</Badge>}</td>
                          <td data-label="Awarded">{c.awardedOn ? fmtDate(c.awardedOn) : 'Not given'}</td>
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
          </div>

          <div>
            <Panel title="Decision" description="Level 2 manual review">
              {stage === 'withdrawn' ? (
                <div className="vf-decision">
                  <p className="vf-effect">
                    <PacketStageBadge stage={stage} /> {p.manualReview?.at ? agoText(p.manualReview.at) : ''}. The submitting company removed this worker before review, so no decision can be made.
                  </p>
                  {p.manualReview?.notes && <p className="vf-note">{p.manualReview.notes}</p>}
                </div>
              ) : stage === 'verified' || stage === 'rejected' ? (
                <div className="vf-decision">
                  <p className="vf-effect">
                    <PacketStageBadge stage={stage} /> by <strong>{p.manualReview?.reviewedBy || 'a reviewer'}</strong> {p.manualReview?.at ? agoText(p.manualReview.at) : ''}.
                  </p>
                  {p.manualReview?.notes && <p className="vf-note">{p.manualReview.notes}</p>}
                  {stage === 'rejected' && <p className="vf-hint">The applicant can correct and resubmit. It returns to this queue if AI screening passes.</p>}
                </div>
              ) : (
                <div className="vf-decision">
                  <p className="vf-effect">{approvalEffect(s, p)}</p>
                  {stage === 'clarification' && <p className="vf-hint">Waiting on the applicant. Their resubmission goes through AI screening again.</p>}
                  <Field
                    label="Audit note"
                    help={flagged ? 'Required for every decision on a flagged packet. The applicant sees it.' : 'Required to request clarification or reject. The applicant sees it.'}
                    error={error}
                    htmlFor="vf-notes"
                  >
                    {(a) => (
                      <textarea
                        {...a}
                        className="lw-textarea"
                        rows={4}
                        value={notes}
                        disabled={!canApprove || !decidable}
                        placeholder="Address proof is dated March. Please upload a statement from the last 90 days."
                        onChange={(e) => {
                          setNotes(e.target.value);
                          if (error) setError('');
                        }}
                      />
                    )}
                  </Field>
                  <div className="vf-decision-btns">
                    <button type="button" className="lw-btn lw-btn-primary vf-wide" disabled={!canApprove || !decidable || busy} onClick={() => setConfirm('approve')}>
                      {busy && <Spinner />} Approve
                    </button>
                    <button type="button" className="lw-btn lw-btn-outline" disabled={!canApprove || !decidable || busy} onClick={() => decide('clarify')}>
                      Request clarification
                    </button>
                    <button
                      type="button"
                      className="lw-btn pt-btn-danger"
                      disabled={!canApprove || !decidable || busy}
                      onClick={() => {
                        if (notes.trim().length < 5) decide('reject');
                        else setConfirm('reject');
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </Panel>

            <Panel title="Review history">
              {events.length === 0 ? (
                <EmptyState title="No activity yet" />
              ) : (
                <ol className="vf-history">
                  {events.map((e) => (
                    <li key={e.key}>
                      <div className="vf-history-head">
                        <Badge tone={e.tone || 'neutral'}>{e.label}</Badge>
                        <time dateTime={e.at} title={fmtDateTime(e.at)}>
                          {timeAgo(e.at)}
                        </time>
                      </div>
                      {e.by && <span className="pt-muted pt-small">{e.by}</span>}
                      {e.notes && <p>{e.notes}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        danger={confirm === 'reject'}
        title={confirm === 'approve' ? `Approve ${p.id}?` : `Reject ${p.id}?`}
        description={
          confirm === 'approve'
            ? undefined
            : p.subject === 'qualification'
              ? 'The qualification is marked rejected; the rest of the account stays verified. The applicant sees your note.'
              : p.subject === 'company_upgrade'
              ? 'The upgrade is cancelled and the prorated charge refunded. The applicant sees your note.'
              : p.subject === 'external_worker'
                ? 'The roster link is marked rejected and the company sees your note.'
                : 'The account is marked rejected and stays out of search. The applicant sees your note and can resubmit.'
        }
        confirmLabel={confirm === 'approve' ? 'Approve' : 'Reject'}
        onConfirm={() => decide(confirm)}
      >
        {confirm === 'approve' && <p className="vf-effect">{approvalEffect(s, p)}</p>}
      </ConfirmDialog>

      <Dialog open={!!preview} onClose={() => setPreview(null)} title={preview?.label || ''} description={p.id} wide>
        {preview && (
          <div className="pt-stack" style={{ gap: 12 }}>
            <div className="vf-doc-preview" role="img" aria-label={`Preview placeholder for ${preview.fileName}`}>
              <FileText size={32} aria-hidden="true" />
              <strong>{preview.fileName}</strong>
              <p>Originals are mocked in this demo. In production this streams the uploaded file from encrypted storage, with every view written to the audit log.</p>
            </div>
            {preview.detail && <p className="vf-hint">{preview.detail}</p>}
          </div>
        )}
      </Dialog>
    </>
  );
}
