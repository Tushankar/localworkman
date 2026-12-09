// Admin → AI rules (spec 4.7A recommendation logic, 4.7B.1 moderation guidelines).
// Both documents are versioned policies: publishing hot-swaps the live engine
// with no deploy, and any older version can be rolled back.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, RotateCcw, SlidersHorizontal, Upload } from 'lucide-react';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, isTraderListed } from '../../services/marketplaceService';
import {
  activeRecommendationPolicy,
  activeWeights,
  computeAIScore,
  parseNlRules,
  scoreWithPolicy,
  WEIGHT_FACTORS,
} from '../../services/aiMatchService';
import { activeGuidelines, guidelinePhrases, moderateText } from '../../services/moderationService';
import { policyVersions } from '../../services/enterpriseService';
import { topGradeLabel } from '../../constants/qualifications';
import { fmtDateTime, timeAgo } from '../../utils/time';
import { useStickyColumns } from '../../portal/useStickyColumns';
import { Badge, Banner, ConfirmDialog, EmptyState, ErrorState, Field, PageHead, Panel, SkeletonRows, Switch, Tabs, useLoad, useUrlState } from '../../portal/ui';
import { SearchBox } from './adminKit';
import '../../styles/v2-governance.css';

const REC = 'ai_recommendation_logic';
const MOD = 'ai_moderation_guidelines';
const PREVIEW_SIZE = 8;
const MAX_FILE_BYTES = 256 * 1024;

const sumWeights = (w) => WEIGHT_FACTORS.reduce((a, f) => a + (Number(w[f.key]) || 0), 0);
const sameWeights = (a, b) => WEIGHT_FACTORS.every((f) => Number(a[f.key]) === Number(b[f.key]));

/** Read a small text file chosen in an <input type="file"> */
const readTextFile = (file) =>
  new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('the file is larger than 256 KB'));
      return;
    }
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('the browser could not read it'));
    r.readAsText(file);
  });

const downloadJson = (obj, filename) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

function ReadOnlyNote({ children }) {
  return (
    <div className="gv-readonly">
      <Banner tone="info" title="Read-only">
        {children}
      </Banner>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Version history shared by both policies
// ---------------------------------------------------------------------------

function PolicyHistory({ policyType, canApprove, loading, showFile }) {
  const { rawState: s, rollbackPolicy, showToast } = useMarketplace();
  const versions = policyVersions(s, policyType);
  const [target, setTarget] = useState(null);
  const [error, setError] = useState('');
  const next = (versions[0]?.version || 0) + 1;

  const confirm = () => {
    const res = rollbackPolicy.silent(target.id);
    if (!res.ok) {
      setError(res.error || 'Rollback failed.');
      return;
    }
    showToast(`v${target.version} is live again as v${res.result.version}`);
    setTarget(null);
  };

  return (
    <Panel title="Version history" description="Every publish is kept. Rolling back republishes an older version as the newest one, so the history stays in order." flush>
      {loading ? (
        <SkeletonRows rows={3} />
      ) : versions.length === 0 ? (
        <EmptyState title="Nothing published yet" text="The first version you publish appears here." />
      ) : (
        <div className="pt-table-wrap">
          <table className="pt-table pt-table--stack">
            <thead>
              <tr>
                <th className="num">Version</th>
                <th>Status</th>
                <th>Change note</th>
                <th>By</th>
                <th>When</th>
                <th className="num">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {versions.map((p) => (
                <tr key={p.id}>
                  <td data-label="Version" className="num pt-strong">
                    v{p.version}
                  </td>
                  <td data-label="Status">{p.status === 'active' ? <Badge tone="ok">Active</Badge> : <Badge tone="off">Archived</Badge>}</td>
                  <td data-label="Note">
                    <div className="pt-cell-title">
                      <strong>{p.note || '—'}</strong>
                      {showFile && p.activeRules?.fileName && <span>{p.activeRules.fileName}</span>}
                    </div>
                  </td>
                  <td data-label="By">{p.updatedBy}</td>
                  <td data-label="When">
                    <time dateTime={p.updatedAt} title={fmtDateTime(p.updatedAt)}>
                      {timeAgo(p.updatedAt)}
                    </time>
                  </td>
                  <td data-label="" className="num">
                    {p.status !== 'active' && (
                      <button
                        type="button"
                        className="lw-btn lw-btn-outline lw-btn-sm"
                        disabled={!canApprove}
                        title={canApprove ? undefined : 'Needs approve access'}
                        onClick={() => {
                          setError('');
                          setTarget(p);
                        }}
                      >
                        <RotateCcw size={14} strokeWidth={1.75} /> Roll back
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        title={target ? `Roll back to v${target.version}?` : ''}
        description={target ? `v${target.version}'s rules are republished as v${next} and go live straight away. The current version is archived.` : ''}
        confirmLabel="Roll back"
        onConfirm={confirm}
        error={error}
      />
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 4.7A Recommendation logic
// ---------------------------------------------------------------------------

function RecommendationTab() {
  const { rawState: s, can, publishPolicy, showToast } = useMarketplace();
  const canApprove = can('ai_rules', 'approve');
  const loading = useLoad('ai-rules-logic');
  const active = activeRecommendationPolicy(s);
  const liveWeights = useMemo(() => activeWeights(s), [s]);
  const liveNl = active?.activeRules?.nlRules || '';
  const versions = policyVersions(s, REC);
  const nextVersion = (versions[0]?.version || 0) + 1;

  const [weights, setWeights] = useState(() => ({ ...liveWeights }));
  const [nl, setNl] = useState(liveNl);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [fileMsg, setFileMsg] = useState(null);
  const fileRef = useRef(null);
  const splitRef = useRef(null);
  useStickyColumns(splitRef, loading);

  // A new live version (here or in another tab) resets the draft
  useEffect(() => {
    setWeights({ ...activeWeights(s) });
    setNl(activeRecommendationPolicy(s)?.activeRules?.nlRules || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  const parsed = useMemo(() => parseNlRules(nl), [nl]);
  const wsum = sumWeights(weights);
  const pct = (k) => (wsum > 0 ? Math.round(((Number(weights[k]) || 0) / wsum) * 100) : 0);
  const dirty = !sameWeights(weights, liveWeights) || nl !== liveNl;

  const preview = useMemo(() => {
    try {
      const rows = s.traders
        .filter((tr) => isTraderListed(s, tr))
        .map((tr) => ({ tr, now: scoreWithPolicy(s, tr, s.radius, ''), next: computeAIScore(tr, s.radius, '', weights, parsed) }));
      const nowOrder = [...rows].sort((a, b) => b.now.pct - a.now.pct).map((r) => r.tr.id);
      const ranked = [...rows].sort((a, b) => b.next.pct - a.next.pct).map((r, i) => ({ ...r, rank: i + 1, was: nowOrder.indexOf(r.tr.id) + 1 }));
      return { rows: ranked.slice(0, PREVIEW_SIZE), total: rows.length, error: null };
    } catch (e) {
      return { rows: [], total: 0, error: e.message };
    }
  }, [s, weights, parsed]);

  const setW = (k, v) => setWeights((p) => ({ ...p, [k]: Number(v) }));

  const onJson = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const obj = JSON.parse(await readTextFile(f));
      const w = obj?.weights || {};
      const next = { ...weights };
      let n = 0;
      WEIGHT_FACTORS.forEach(({ key }) => {
        if (w[key] == null) return;
        const v = Number(w[key]);
        if (!(v >= 0 && v <= 100)) throw new Error(`${key} must be a number from 0 to 100`);
        next[key] = Math.round(v);
        n += 1;
      });
      const rules = Array.isArray(obj?.nlRules) ? obj.nlRules.join('\n') : typeof obj?.nlRules === 'string' ? obj.nlRules : null;
      if (!n && rules == null) throw new Error('expected { "weights": { "w1": 25, … }, "nlRules": "…" }');
      if (n && sumWeights(next) <= 0) throw new Error('at least one weight must be above 0');
      setWeights(next);
      if (rules != null) setNl(rules);
      setFileMsg({ ok: true, text: `Loaded ${f.name}: ${n} weight${n === 1 ? '' : 's'}${rules != null ? ` and ${parseNlRules(rules).length} rule line${parseNlRules(rules).length === 1 ? '' : 's'}` : ''}. Check the preview, then publish.` });
    } catch (err) {
      setFileMsg({ ok: false, text: `Could not load ${f.name}: ${err instanceof SyntaxError ? 'it is not valid JSON' : err.message}.` });
    }
  };

  const discard = () => {
    setWeights({ ...liveWeights });
    setNl(liveNl);
    setError('');
    setFileMsg(null);
  };

  const publish = () => {
    setError('');
    if (wsum <= 0) {
      setError('At least one weight must be above 0.');
      return;
    }
    if (!note.trim()) {
      setError('Add a change note so the version history explains this change.');
      document.getElementById('rec-note')?.focus();
      return;
    }
    const res = publishPolicy.silent(REC, { weights, nlRules: nl }, note.trim());
    if (!res.ok) {
      setError(res.error || 'Could not publish.');
      return;
    }
    setNote('');
    setFileMsg(null);
    showToast(`Recommendation logic v${res.result.version} is live`);
  };

  return (
    <>
      {!canApprove && <ReadOnlyNote>Your role can view the ranking logic and preview changes. Publishing and rollback need approve access to AI recommendation rules.</ReadOnlyNote>}

      <div className="gv-split" ref={splitRef}>
        <div className="pt-stack">
          <Panel
            title="Ranking weights"
            description={active ? `Live v${active.version} · ${active.updatedBy}, ${timeAgo(active.updatedAt)}` : 'Using default weights (unpublished)'}
            actions={<span className="ad-head-count pt-num">{wsum === 100 ? '100%' : `${wsum} pts`}</span>}
          >
            <div className="gv-weight-bar" aria-hidden="true">
              {WEIGHT_FACTORS.map((f, i) => {
                const share = pct(f.key);
                return share > 0 ? <span key={f.key} className={`gv-weight-seg gv-weight-seg--${i + 1}`} style={{ flexGrow: share }} /> : null;
              })}
            </div>
            {WEIGHT_FACTORS.map((f, i) => (
              <div className="gv-weight" key={f.key}>
                <label htmlFor={`rec-${f.key}`}>
                  <span className={`gv-weight-swatch gv-weight-seg--${i + 1}`} aria-hidden="true" />
                  <span className="gv-weight-code">W{i + 1}</span>
                  {f.label}
                </label>
                <span className="gv-weight-val">
                  {pct(f.key)}%
                  {wsum !== 100 && <small>({weights[f.key]})</small>}
                </span>
                <input
                  id={`rec-${f.key}`}
                  className="ad-range"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={weights[f.key]}
                  disabled={!canApprove}
                  onChange={(e) => setW(f.key, e.target.value)}
                  aria-describedby={`rec-${f.key}-help`}
                  aria-valuetext={`${weights[f.key]}, ${pct(f.key)} percent of the score`}
                />
                <span className="gv-weight-help" id={`rec-${f.key}-help`}>
                  {f.help}
                </span>
              </div>
            ))}
            {wsum <= 0 && <p className="gv-err">At least one weight must be above 0.</p>}
          </Panel>

          <Panel
            title="Natural-language rules"
            description="One rule per line, e.g. “Boost Gas Safe +8”, “Prefer NVQ Level 3 by 5”, “Demote sole trader -4”. Lines starting with # are comments."
            actions={
              <>
                <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={onJson} />
                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" disabled={!canApprove} onClick={() => fileRef.current?.click()}>
                  <Upload size={14} strokeWidth={1.75} /> Load JSON
                </button>
                <button type="button" className="lw-btn pt-btn-ghost lw-btn-sm" onClick={() => downloadJson({ weights, nlRules: nl }, `ai-recommendation-v${nextVersion}-draft.json`)}>
                  <Download size={14} strokeWidth={1.75} /> Download
                </button>
              </>
            }
          >
            <div className="pt-form">
              {fileMsg && (
                <p className={`pt-help ${fileMsg.ok ? '' : 'is-error'}`} role={fileMsg.ok ? 'status' : 'alert'} style={{ margin: 0 }}>
                  {fileMsg.text}
                </p>
              )}
              <Field label="Rules" help='JSON files use { "weights": { "w1": 25, … "w5": 10 }, "nlRules": "Boost Gas Safe +4" }.' htmlFor="rec-nl">
                {(a) => <textarea {...a} id="rec-nl" className="lw-textarea gv-textarea gv-mono" spellCheck={false} value={nl} readOnly={!canApprove} onChange={(e) => setNl(e.target.value)} />}
              </Field>
            </div>
          </Panel>
          {parsed.length > 0 && (
            <Panel title="How the rules are read" flush>
              <div className="pt-table-wrap">
                <table className="pt-table gv-parse">
                  <thead>
                    <tr>
                      <th>Rule</th>
                      <th>Matches providers with</th>
                      <th className="num">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.map((r, i) => (
                      <tr key={`${i}-${r.line}`}>
                        <td className="gv-line gv-mono">{r.line}</td>
                        {r.parsed ? (
                          <>
                            <td>
                              <span className="gv-tag">{r.term}</span>
                            </td>
                            <td className={`num ${r.points >= 0 ? 'gv-pos' : 'gv-neg'}`}>
                              {r.points > 0 ? '+' : ''}
                              {r.points}
                            </td>
                          </>
                        ) : (
                          <td colSpan={2} className="pt-muted pt-small">
                            Kept as a note for the AI model
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          <Panel title="Publish">
            <div className="pt-form">
              <div className="gv-actions-row">
                <Field label="Change note" htmlFor="rec-note">
                  {(a) => <input {...a} id="rec-note" className="lw-input" maxLength={140} placeholder="e.g. Response speed up for the winter campaign" value={note} disabled={!canApprove} onChange={(e) => setNote(e.target.value)} />}
                </Field>
              </div>
              {error && (
                <p className="gv-err" role="alert">
                  {error}
                </p>
              )}
              <div className="pt-row pt-row--actions">
                {dirty && (
                  <button type="button" className="lw-btn lw-btn-outline" onClick={discard}>
                    Discard changes
                  </button>
                )}
                <button type="button" className="lw-btn lw-btn-primary" disabled={!canApprove || !dirty} onClick={publish}>
                  Publish as v{nextVersion}
                </button>
              </div>
              <p className="pt-muted pt-small" style={{ margin: 0 }}>
                {dirty ? 'Goes live for every search the moment you publish. No deploy needed.' : 'Change a weight or a rule to publish a new version.'}
              </p>
            </div>
          </Panel>
        </div>

        <Panel
          title="Ranking preview"
          description={
            preview.total > preview.rows.length
              ? `Top ${preview.rows.length} of ${preview.total} listed in ${s.city} (${s.radius} mi)`
              : `${preview.total} listed in ${s.city} (${s.radius} mi)`
          }
          flush
        >
          {loading ? (
            <SkeletonRows rows={6} />
          ) : preview.error ? (
            <ErrorState title="The preview could not be scored." text={preview.error} />
          ) : preview.rows.length === 0 ? (
            <EmptyState icon={SlidersHorizontal} title="No listed providers" text="Providers appear here once they are verified and subscribed." />
          ) : (
            <div className="pt-table-wrap">
              <table className="pt-table gv-preview">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Provider</th>
                    <th className="num">Live</th>
                    <th className="num">Draft</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((r) => {
                    const moved = r.was - r.rank;
                    const grade = topGradeLabel(r.tr) || (r.tr.cert ? r.tr.cert.replace(/\s*#.*$/, '') : null);
                    const facts = [grade, r.tr.reliability ? `${r.tr.reliability}% on-time` : null, r.tr.distance != null ? `${r.tr.distance} mi` : null].filter(Boolean);
                    return (
                      <tr key={r.tr.id}>
                        <td className="pt-strong ad-nowrap">
                          #{r.rank}
                          {moved !== 0 && (
                            <span className={`gv-move ${moved > 0 ? 'gv-move--up' : 'gv-move--down'}`} aria-label={moved > 0 ? `up ${moved}` : `down ${-moved}`}>
                              {moved > 0 ? `▲${moved}` : `▼${-moved}`}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="gv-name">{r.tr.name}</span>
                          {facts.length > 0 && <span className="gv-headline">{facts.join(' · ')}</span>}
                          {r.next.applied.length > 0 && (
                            <span className="gv-rule-chips">
                              {r.next.applied.map((rule) => (
                                <span key={rule} className="gv-rule-chip">
                                  {rule}
                                </span>
                              ))}
                            </span>
                          )}
                        </td>
                        <td className="num pt-muted">
                          #{r.was} · {r.now.pct}
                        </td>
                        <td className="num pt-strong">{r.next.pct}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <PolicyHistory policyType={REC} canApprove={canApprove} loading={loading} />
    </>
  );
}

// ---------------------------------------------------------------------------
// 4.7B.1 Moderation guidelines
// ---------------------------------------------------------------------------

const phrasesOf = (document) => guidelinePhrases({ adminPolicies: [{ policyType: MOD, status: 'active', activeRules: { document } }] });

function GuidelinesTab() {
  const { rawState: s, can, publishPolicy, showToast } = useMarketplace();
  const canApprove = can('moderation', 'approve');
  const loading = useLoad('ai-rules-guidelines');
  const active = activeGuidelines(s);
  const liveDoc = active?.activeRules?.document || '';
  const liveFile = active?.activeRules?.fileName || 'moderation-guidelines.md';
  const nextVersion = (policyVersions(s, MOD)[0]?.version || 0) + 1;

  const [doc, setDoc] = useState(liveDoc);
  const [fileName, setFileName] = useState(liveFile);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [fileMsg, setFileMsg] = useState(null);
  const [sample, setSample] = useState('Happy to start Monday, cash only though.');
  const [booked, setBooked] = useState(false);
  const fileRef = useRef(null);
  const splitRef = useRef(null);
  useStickyColumns(splitRef, loading);

  useEffect(() => {
    const p = activeGuidelines(s);
    setDoc(p?.activeRules?.document || '');
    setFileName(p?.activeRules?.fileName || 'moderation-guidelines.md');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  const phrases = useMemo(() => phrasesOf(doc), [doc]);
  const livePhrases = useMemo(() => guidelinePhrases(s), [s]);
  const dirty = doc !== liveDoc || fileName !== liveFile;
  const rules = s.settings.moderation || {};
  const contactAllowed = booked && !!rules.allowContactAfterBooking;
  const draftResult = sample.trim() ? moderateText(sample, { rules, contactAllowed, blockedPhrases: phrases }) : null;
  const liveResult = sample.trim() ? moderateText(sample, { rules, contactAllowed, blockedPhrases: livePhrases }) : null;

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/\.(md|markdown|txt)$/i.test(f.name)) {
      setFileMsg({ ok: false, text: `${f.name} is not a .md or .txt file.` });
      return;
    }
    try {
      const text = await readTextFile(f);
      setDoc(text);
      setFileName(f.name);
      setFileMsg({ ok: true, text: `Loaded ${f.name} (${phrasesOf(text).length} blocked phrases found). Review it, then publish.` });
    } catch (err) {
      setFileMsg({ ok: false, text: `Could not load ${f.name}: ${err.message}.` });
    }
  };

  const discard = () => {
    setDoc(liveDoc);
    setFileName(liveFile);
    setError('');
    setFileMsg(null);
  };

  const publish = () => {
    setError('');
    if (doc.trim().length < 20) {
      setError('The guideline document looks empty.');
      return;
    }
    if (!note.trim()) {
      setError('Add a change note so the version history explains this change.');
      document.getElementById('mod-note')?.focus();
      return;
    }
    const res = publishPolicy.silent(MOD, { document: doc, fileName: fileName.trim() || 'moderation-guidelines.md' }, note.trim());
    if (!res.ok) {
      setError(res.error || 'Could not publish.');
      return;
    }
    setNote('');
    setFileMsg(null);
    showToast(`Moderation guidelines v${res.result.version} are live`);
  };

  const verdict = (r) =>
    r.allowed ? (
      <Badge tone="ok">Allowed</Badge>
    ) : (
      <Badge tone="danger">Blocked</Badge>
    );

  return (
    <>
      {!canApprove && <ReadOnlyNote>Your role can read the guidelines and test messages. Publishing and rollback need approve access to AI moderation.</ReadOnlyNote>}

      <div className="gv-split gv-split--side" ref={splitRef}>
        <Panel
          title="Guideline document"
          description="The moderation model reads this document when it screens chats, community posts, bios, portfolio images and reviews. Lines like “Blocked phrases: a, b” are also enforced word for word."
          actions={
            <>
              <input ref={fileRef} type="file" accept=".md,.markdown,.txt,text/plain,text/markdown" hidden onChange={onFile} />
              <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" disabled={!canApprove} onClick={() => fileRef.current?.click()}>
                <Upload size={14} strokeWidth={1.75} /> Upload .md / .txt
              </button>
            </>
          }
        >
          {loading ? (
            <SkeletonRows rows={4} />
          ) : (
            <div className="pt-form">
              {fileMsg && (
                <p className={`pt-help ${fileMsg.ok ? '' : 'is-error'}`} role={fileMsg.ok ? 'status' : 'alert'} style={{ margin: 0 }}>
                  {fileMsg.text}
                </p>
              )}
              <Field label="Document" htmlFor="mod-doc">
                {(a) => <textarea {...a} id="mod-doc" className="lw-textarea gv-textarea gv-textarea--doc gv-mono" value={doc} readOnly={!canApprove} onChange={(e) => setDoc(e.target.value)} />}
              </Field>
              <div className="pt-form-row">
                <Field label="File name" htmlFor="mod-file">
                  {(a) => <input {...a} id="mod-file" className="lw-input" value={fileName} disabled={!canApprove} onChange={(e) => setFileName(e.target.value)} />}
                </Field>
                <Field label="Change note" htmlFor="mod-note">
                  {(a) => <input {...a} id="mod-note" className="lw-input" maxLength={140} placeholder="e.g. Added deposit scam phrases" value={note} disabled={!canApprove} onChange={(e) => setNote(e.target.value)} />}
                </Field>
              </div>
              {error && (
                <p className="gv-err" role="alert">
                  {error}
                </p>
              )}
              <div className="pt-row pt-row--actions">
                {dirty && (
                  <button type="button" className="lw-btn lw-btn-outline" onClick={discard}>
                    Discard changes
                  </button>
                )}
                <button type="button" className="lw-btn lw-btn-primary" disabled={!canApprove || !dirty} onClick={publish}>
                  Publish as v{nextVersion}
                </button>
              </div>
            </div>
          )}
        </Panel>

        <div className="pt-stack">
          <Panel title="Live version">
            {loading ? (
              <SkeletonRows rows={2} />
            ) : !active ? (
              <EmptyState icon={FileText} title="No guidelines published" text="Only the built-in safety filter runs until you publish a document." />
            ) : (
              <dl className="pt-dl pt-dl--ledger">
                <dt>Version</dt>
                <dd>v{active.version}</dd>
                <dt>File</dt>
                <dd style={{ overflowWrap: 'anywhere', whiteSpace: 'normal' }}>{active.activeRules?.fileName || '—'}</dd>
                <dt>Updated by</dt>
                <dd>{active.updatedBy}</dd>
                <dt>Updated</dt>
                <dd title={fmtDateTime(active.updatedAt)}>{timeAgo(active.updatedAt)}</dd>
              </dl>
            )}
          </Panel>

          <Panel title="Blocked phrases" description={dirty ? 'From your draft.' : 'From the live document.'}>
            {phrases.length === 0 ? (
              <p className="pt-muted pt-small" style={{ margin: 0 }}>
                None. Add a line such as “Blocked phrases: cash only, pay me directly”.
              </p>
            ) : (
              <div className="gv-tags">
                {phrases.map((p) => (
                  <span key={p} className="gv-tag">
                    {p}
                  </span>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Test a message" description="Runs the draft guidelines with the current moderation rules from Settings.">
            <div className="pt-form">
              <Field label="Message" htmlFor="mod-test">
                {(a) => <textarea {...a} id="mod-test" className="lw-textarea" rows={3} value={sample} onChange={(e) => setSample(e.target.value)} />}
              </Field>
              <label className="pt-check">
                <input type="checkbox" checked={booked} onChange={(e) => setBooked(e.target.checked)} />
                <span className="pt-small">Booking already locked</span>
              </label>
              {draftResult && (
                <div className="gv-test-result" aria-live="polite">
                  {verdict(draftResult)}
                  {!draftResult.allowed && (
                    <span>
                      <b>{draftResult.category}</b>: {draftResult.trigger}
                    </span>
                  )}
                  {dirty && liveResult && liveResult.allowed !== draftResult.allowed && (
                    <span className="pt-muted">Live v{active?.version} would {liveResult.allowed ? 'allow' : 'block'} this message.</span>
                  )}
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <PolicyHistory policyType={MOD} canApprove={canApprove} loading={loading} showFile />
    </>
  );
}

// ---------------------------------------------------------------------------
// Promoted placement (W5 boost)
// ---------------------------------------------------------------------------

function PromotedTab() {
  const { rawState: s, can, setTraderBoost, showToast } = useMarketplace();
  const canWrite = can('ai_rules', 'write');
  const loading = useLoad('ai-rules-promoted');
  const [q, setQ] = useUrlState('q', '');
  const [error, setError] = useState('');

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return s.traders
      .filter((tr) => isTraderListed(s, tr))
      .filter((tr) => !needle || tr.name.toLowerCase().includes(needle) || (tr.category || '').toLowerCase().includes(needle) || (tr.area || '').toLowerCase().includes(needle))
      .map((tr) => ({ tr, score: scoreWithPolicy(s, tr, s.radius, '').pct }))
      .sort((a, b) => b.score - a.score);
  }, [s, q]);
  const promoted = s.traders.filter((tr) => tr.boost && isTraderListed(s, tr)).length;

  const toggle = (tr, v) => {
    setError('');
    const res = setTraderBoost.silent(tr.id, v);
    if (!res.ok) setError(res.error || 'Could not change promoted placement.');
    else showToast(`${tr.name}: promoted placement ${v ? 'on' : 'off'}`);
  };

  return (
    <>
      {!canWrite && <ReadOnlyNote>Your role can see promoted placement. Turning it on or off needs write access to AI recommendation rules.</ReadOnlyNote>}
      <Panel flush>
        <div className="pt-toolbar">
          <SearchBox label="Search providers" placeholder="Name, trade or area" value={q} onChange={setQ} />
          <span className="pt-spacer" />
          <span className="pt-muted pt-small pt-num">
            {promoted} promoted · Boost feeds W5 and labels the card “Promoted”
          </span>
        </div>
        {error && (
          <p className="gv-err" role="alert" style={{ padding: '8px var(--space-lg) 0' }}>
            {error}
          </p>
        )}
        {loading ? (
          <SkeletonRows rows={5} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title={q ? 'No providers match' : 'No listed providers'}
            text={q ? 'Nothing fits this search.' : 'Only verified, subscribed providers can be promoted.'}
            action={
              q ? (
                <button type="button" className="lw-btn lw-btn-outline" onClick={() => setQ('')}>
                  Clear search
                </button>
              ) : null
            }
          />
        ) : (
          <div className="pt-table-wrap">
            <table className="pt-table pt-table--stack">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Type</th>
                  <th>Top grade</th>
                  <th className="num">Rating</th>
                  <th className="num">Score</th>
                  <th>Promoted</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ tr, score }) => (
                  <tr key={tr.id}>
                    <td data-label="">
                      <div className="pt-cell-title">
                        <strong>{tr.name}</strong>
                        <span>
                          {tr.category}, {tr.area}
                        </span>
                      </div>
                    </td>
                    <td data-label="Type">{ACCOUNT_TYPES[tr.accountType] || ACCOUNT_TYPES.sole_trader}</td>
                    <td data-label="Top grade">{topGradeLabel(tr) || <span className="pt-muted">—</span>}</td>
                    <td data-label="Rating" className="num">
                      {tr.reviews ? `${Number(tr.rating).toFixed(2)} (${tr.reviews})` : <span className="pt-muted">New</span>}
                    </td>
                    <td data-label="Score" className="num pt-strong">
                      {score}
                    </td>
                    <td data-label="Promoted">
                      <Switch checked={!!tr.boost} disabled={!canWrite} onChange={(v) => toggle(tr, v)} label={<span className="visually-hidden">Promote {tr.name}</span>} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

// ---------------------------------------------------------------------------

export default function AdminAiRules() {
  const [tab, setTab] = useUrlState('tab', 'logic');
  const current = ['logic', 'guidelines', 'promoted'].includes(tab) ? tab : 'logic';

  return (
    <>
      <PageHead title="AI rules" description="Ranking logic, moderation guidelines and promoted placement. Published versions go live straight away, with no deploy." />
      <div className="gv-page-tabs">
        <Tabs
          label="AI rules"
          value={current}
          onChange={setTab}
          tabs={[
            { value: 'logic', label: 'Recommendation logic' },
            { value: 'guidelines', label: 'Moderation guidelines' },
            { value: 'promoted', label: 'Promoted placement' },
          ]}
        />
      </div>
      {current === 'logic' && <RecommendationTab />}
      {current === 'guidelines' && <GuidelinesTab />}
      {current === 'promoted' && <PromotedTab />}
    </>
  );
}
