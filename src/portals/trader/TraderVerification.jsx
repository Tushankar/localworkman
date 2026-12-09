// /trader/verification: spec 4.3 two-stage verification for the signed-in
// provider. Status strip, Level 1 AI result, Level 2 manual-review notes, and the
// packet form (editable when flagged, rejected or asked for clarification).

import { Fragment, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { latestPacketFor, packetStage } from '../../services/enterpriseService';
import { isCompany } from '../../services/marketplaceService';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, EmptyState, ErrorState, PageHead, Panel, SkeletonRows, useLoad } from '../../portal/ui';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { GRADE_LEVELS, gradeLabel } from '../../constants/qualifications';
import VerificationForm, { agoText, AiResultBadge, CertStatusBadge, extractedRows, FIELD_LABELS, FileInput, PacketStageBadge } from './VerificationForm';

const BLANK_CERT = { title: '', issuingCollege: '', gradeLevel: '', awardedOn: '', fileName: '' };

/**
 * Credentials wallet for verified providers: every qualification on the account,
 * plus a form to add a new one. Each addition gets its own AI check and manual
 * review; the account stays verified meanwhile.
 */
function QualificationsWallet({ trader }) {
  const { rawState, addQualification, showToast } = useMarketplace();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(BLANK_CERT);
  const [size, setSize] = useState(0);
  const [error, setError] = useState('');
  const certs = trader.certifications || [];
  const packetFor = (c) => (rawState.verifications || []).find((v) => v.subject === 'qualification' && v.traderId === trader.id && v.certifications.some((x) => x.id === c.id));
  const set = (k) => (e) => setD((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    if (!d.gradeLevel) {
      setError('Choose the grade level.');
      return;
    }
    const res = addQualification.silent(d);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    setD(BLANK_CERT);
    setSize(0);
    setOpen(false);
    showToast(`Passed AI screening (${res.result.id}). A verification officer will approve it.`);
  };

  return (
    <Panel
      flush
      title="Qualifications"
      description="Approved qualifications show on your listing and in the customer certification filter."
      actions={
        !open && (
          <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setOpen(true)}>
            Add a qualification
          </button>
        )
      }
    >
      {certs.length === 0 ? (
        <EmptyState title="No qualifications yet" text="Add your NVQ, City & Guilds or trade registration so customers can filter by level." />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table">
            <thead>
              <tr>
                <th scope="col">Qualification</th>
                <th scope="col">Grade</th>
                <th scope="col">Status</th>
                <th scope="col">Packet</th>
              </tr>
            </thead>
            <tbody>
              {certs.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="tu-strong">{c.title}</span>
                    {c.issuingCollege && <span className="tu-small tu-muted"> · {c.issuingCollege}</span>}
                  </td>
                  <td>{gradeLabel(c.gradeLevel)}</td>
                  <td>
                    <CertStatusBadge status={c.status} />
                  </td>
                  <td className="tu-small tu-muted pt-num">{packetFor(c)?.id || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <form className="vf-sec" onSubmit={submit} noValidate style={{ borderTop: '1px solid var(--color-rule)' }}>
          <div className="vf-cert-grid">
            <div className="pt-field">
              <label htmlFor="aq-title">Title</label>
              <input id="aq-title" className="lw-input" value={d.title} onChange={set('title')} placeholder="NVQ Level 3 Plumbing" />
            </div>
            <div className="pt-field">
              <label htmlFor="aq-body">Issuing college or body</label>
              <input id="aq-body" className="lw-input" value={d.issuingCollege} onChange={set('issuingCollege')} placeholder="City & Guilds" />
            </div>
            <div className="pt-field">
              <label htmlFor="aq-grade">Grade level</label>
              <select id="aq-grade" className="lw-input" value={d.gradeLevel} onChange={set('gradeLevel')}>
                <option value="">Choose…</option>
                {GRADE_LEVELS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="pt-field">
              <label htmlFor="aq-date">
                Awarded<span className="pt-label-opt"> (optional)</span>
              </label>
              <input id="aq-date" className="lw-input" type="date" value={d.awardedOn} onChange={set('awardedOn')} />
            </div>
            <div className="pt-field">
              <span className="pt-label">Certificate</span>
              <FileInput id="aq-file" value={d.fileName} size={size} onChange={(name, sz) => { setD((p) => ({ ...p, fileName: name })); setSize(sz); }} />
            </div>
          </div>
          {error && (
            <p className="pt-help is-error" role="alert">
              {error}
            </p>
          )}
          <div className="tu-row" style={{ gap: 8, marginTop: 12 }}>
            <button type="submit" className="lw-btn lw-btn-primary lw-btn-sm">
              Send for verification
            </button>
            <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => { setOpen(false); setError(''); }}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </Panel>
  );
}

const REVIEW_LABEL = { VERIFIED: 'Approved', CLARIFICATION: 'Clarification requested', REJECTED: 'Rejected' };
const REVIEW_TONE = { VERIFIED: 'ok', CLARIFICATION: 'warn', REJECTED: 'danger' };

/** Submitted → AI screening (Level 1) → Manual review (Level 2) → Verified */
export function PipelineStrip({ packet }) {
  const stage = packetStage(packet);
  const ai = packet?.aiScreeningResult;
  const m = packet?.manualReview;
  const submitted = stage !== 'not_started' && stage !== 'draft';
  const steps = [
    {
      name: 'Submitted',
      state: submitted ? 'is-done' : 'is-now',
      sub: submitted ? `Attempt ${packet.attempts || 1}, ${fmtDate(packet.updatedAt || packet.submittedAt)}` : 'Not yet',
    },
    {
      name: 'AI screening (Level 1)',
      state: !submitted ? '' : stage === 'ai_flagged' ? 'is-warn' : 'is-done',
      sub: !ai ? 'Runs on submit' : ai.status === 'AI_PASSED' ? `Passed ${agoText(ai.screenedAt)}` : `${ai.flags.length} issue${ai.flags.length === 1 ? '' : 's'} to fix`,
    },
    {
      name: 'Manual review (Level 2)',
      state: { queued: 'is-now', clarification: 'is-warn', rejected: 'is-danger', verified: 'is-done' }[stage] || '',
      sub: { queued: 'With a verification officer', clarification: 'More information needed', rejected: 'Rejected', verified: m?.reviewedBy ? `Approved by ${m.reviewedBy}` : 'Approved' }[stage] || 'After AI screening passes',
    },
    {
      name: 'Verified',
      state: stage === 'verified' ? 'is-done' : '',
      sub: stage === 'verified' ? (m?.at ? fmtDate(m.at) : 'Badge live') : 'Badge and search listing',
    },
  ];
  return (
    <ol className="vf-pipe" aria-label="Verification progress">
      {steps.map((s) => (
        <li key={s.name} className={s.state || undefined} aria-current={s.state === 'is-now' || s.state === 'is-warn' || s.state === 'is-danger' ? 'step' : undefined}>
          <span className="vf-pipe-name">{s.name}</span>
          <span className="vf-pipe-sub">{s.sub}</span>
        </li>
      ))}
    </ol>
  );
}

export default function TraderVerification() {
  const { t } = useTranslation();
  const { rawState, myTrader, submitVerification, showToast } = useMarketplace();
  const loading = useLoad('trader-verification');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const splitRef = useRef(null);

  const packet = myTrader ? latestPacketFor(rawState, myTrader.id) : null;
  const stage = packetStage(packet);
  useStickyColumns(splitRef, `${loading}-${stage}-${formKey}`, '.pt-app--side .pt-topbar');

  if (!myTrader) {
    return (
      <div className="tp">
        <PageHead title={t('nav.verification')} />
        <Panel>
          <ErrorState title="We could not load your account." text="Sign out and back in, then try again." />
        </Panel>
      </div>
    );
  }

  if (myTrader.provisionedBy) {
    const sponsor = rawState.traders.find((x) => x.id === myTrader.provisionedBy);
    return (
      <div className="tp">
        <PageHead title={t('nav.verification')} />
        <Panel>
          <EmptyState icon={ShieldCheck} title="Verified through your company" text={`${sponsor?.name || 'Your company'} submitted your documents and our team approved them. There is nothing more to do here.`} />
        </Panel>
      </div>
    );
  }

  const ai = packet?.aiScreeningResult;
  const review = packet?.manualReview;
  const history = review?.history || [];
  const readOnly = stage === 'queued' || stage === 'verified';
  const flags = stage === 'ai_flagged' ? ai?.flags || [] : [];

  const submit = (fields) => {
    setSubmitting(true);
    setError('');
    // Short pause so the AI screening step reads as work being done
    setTimeout(() => {
      const res = submitVerification.silent(fields);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setLastResult(res.result);
      setFormKey((k) => k + 1);
      showToast(res.result.status === 'AI_PASSED' ? 'AI screening passed. Sent to a verification officer.' : `AI screening flagged ${res.result.flags.length} issue${res.result.flags.length === 1 ? '' : 's'}`);
      document.getElementById('pt-main')?.scrollTo?.({ top: 0, behavior: 'smooth' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 600);
  };

  return (
    <div className="tp">
      <PageHead
        title={t('nav.verification')}
        description="Two levels: AI screening reads your documents straight away, then a verification officer approves them. Only verified accounts appear in customer search."
        actions={<PacketStageBadge stage={stage} />}
      />

      {lastResult && (
        <Banner
          tone={lastResult.status === 'AI_PASSED' ? 'ok' : 'warn'}
          title={lastResult.status === 'AI_PASSED' ? `AI screening passed (${lastResult.id})` : `AI screening found ${lastResult.flags.length} issue${lastResult.flags.length === 1 ? '' : 's'} with ${lastResult.id}`}
        >
          {lastResult.status === 'AI_PASSED'
            ? 'Your documents are now with a verification officer, usually within 2 working days. We will notify you when they decide.'
            : `Fix the flagged items below and resubmit: ${lastResult.flags.map((f) => f.text).join('; ')}.`}
        </Banner>
      )}
      {!lastResult && stage === 'clarification' && (
        <Banner tone="warn" title="Our verification team needs more information">
          {review?.notes || 'Read the note below, update your documents and resubmit.'}
        </Banner>
      )}
      {!lastResult && stage === 'rejected' && (
        <Banner tone="danger" title="Verification was rejected">
          {review?.notes ? `${review.notes} ` : ''}You can correct your documents and submit again.
        </Banner>
      )}
      {!lastResult && stage === 'ai_flagged' && (
        <Banner tone="warn" title={`AI screening flagged ${flags.length} issue${flags.length === 1 ? '' : 's'}`}>
          Each one is marked next to its section below. Upload a corrected document and resubmit.
        </Banner>
      )}

      <Panel>
        {loading ? <SkeletonRows rows={1} /> : <PipelineStrip packet={packet} />}
      </Panel>

      {loading ? (
        <Panel flush>
          <SkeletonRows rows={5} />
        </Panel>
      ) : (
        <div className="vf-split vf-split--aside-first" ref={splitRef}>
          <div>
            {myTrader.kyc === 'verified' && <QualificationsWallet trader={myTrader} />}
            {/* Accounts verified before this pipeline have no packet: nothing to show or resubmit */}
            {!(myTrader.kyc === 'verified' && !packet) && <Panel
              flush
              title={readOnly ? 'Submitted documents' : packet ? 'Update and resubmit' : 'Your documents'}
              description={
                stage === 'queued'
                  ? 'Locked while a verification officer reviews them.'
                  : stage === 'verified'
                    ? 'Approved. Contact support if your details change.'
                    : isCompany(myTrader)
                      ? 'Know Your Customer for the account owner and Know Your Business for the company.'
                      : 'Know Your Customer checks for a sole trader.'
              }
            >
              <VerificationForm
                key={`${packet?.id || 'new'}-${formKey}`}
                accountType={myTrader.accountType}
                initial={packet}
                company={myTrader.company}
                flags={flags}
                readOnly={readOnly}
                onSubmit={submit}
                submitting={submitting}
                error={error}
                submitLabel={packet ? 'Resubmit for verification' : 'Submit for verification'}
              />
            </Panel>}
          </div>

          <div>
            <Panel title="AI screening" description="Level 1" actions={ai ? <AiResultBadge result={ai} /> : null}>
              {!ai ? (
                <EmptyState title="Not screened yet" text="Submit your documents and AI screening runs straight away." />
              ) : (
                <div className="tu-stack" style={{ gap: 12 }}>
                  {ai.flags.length > 0 ? (
                    <section className="vf-panel-sec" aria-label="Issues found">
                      <h3>Issues found</h3>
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
                  ) : (
                    <p className="vf-hint">No problems found. Names, dates and document types were consistent.</p>
                  )}
                  {extractedRows(ai.extractedData).length > 0 && (
                    <section className="vf-panel-sec" aria-label="Read from your documents">
                      <h3>Read from your documents</h3>
                      <dl className="tu-dl vf-dl">
                        {extractedRows(ai.extractedData).map(([k, v]) => (
                          <Fragment key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </Fragment>
                        ))}
                      </dl>
                    </section>
                  )}
                  <p className="vf-meta">
                    {ai.model}, screened {agoText(ai.screenedAt)}
                  </p>
                </div>
              )}
            </Panel>

            <Panel title="Manual review" description="Level 2, by a verification officer">
              {!packet ? (
                <EmptyState title="Nothing to review yet" text="Documents reach an officer once AI screening passes." />
              ) : (
                <div className="tu-stack" style={{ gap: 12 }}>
                  {stage === 'queued' && <p className="vf-hint">In the queue. Most reviews finish within 2 working days.</p>}
                  {stage === 'ai_flagged' && history.length === 0 && <p className="vf-hint">Waiting for you to fix the AI flags.</p>}
                  {history.length === 0 && stage !== 'queued' && stage !== 'ai_flagged' && <p className="vf-hint">No decisions yet.</p>}
                  {history.length > 0 && (
                    <ol className="vf-history" aria-label="Review history">
                      {[...history].reverse().map((h, i) => (
                        <li key={`${h.at}-${i}`}>
                          <div className="vf-history-head">
                            <Badge tone={REVIEW_TONE[h.status] || 'neutral'}>{REVIEW_LABEL[h.status] || h.status}</Badge>
                            <span className="tu-small tu-muted">{h.by}</span>
                            <time dateTime={h.at}>{fmtDate(h.at)}</time>
                          </div>
                          {h.notes && <p>{h.notes}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
