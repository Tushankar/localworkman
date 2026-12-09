import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AlertIcon, ChevronRightIcon, ModerationIcon, ScaleIcon, StoreIcon } from '../../components/Icons';
import { JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, effectiveSubscription, isTraderListed, planPrice } from '../../services/marketplaceService';
import { formatGBP, formatNumberGB } from '../../utils/formatters';
import { daysBetween } from '../../utils/time';
import { EmptyState, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
import { SUB_TONE } from '../../constants/statusTones';
import { outwardCode } from '../../utils/validators';
import { sum, useSubLabel } from './adminKit';

// How far a job got through the five pipeline stages
const reached = (job) => {
  const idx = JOB_STAGES.indexOf(job.stage);
  if (idx >= 0) return idx;
  if (job.proposal?.status === 'LOCKED') return 2;
  if ((job.quoteHistory || []).length) return 1;
  return 0;
};

const FUNNEL_LABELS = ['Requests', 'Quoted', 'Scheduled', 'Completed', 'Paid'];

const niceCeil = (v) => {
  if (v <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(v)));
  const norm = v / step;
  const mul = norm <= 1.2 ? 1.2 : norm <= 2 ? 2 : norm <= 4 ? 4 : norm <= 5 ? 5 : norm <= 8 ? 8 : 10;
  return Math.ceil(mul * step);
};

const yTicks = (maxVal) => {
  const top = niceCeil(maxVal);
  const step = Math.max(1, Math.ceil(top / 4));
  const ceil = step * 4;
  return { ceil, ticks: [0, step, step * 2, step * 3, ceil] };
};

// Rounded-top bar path so the bottom sits flush on the axis baseline
const topRoundedBar = (x, y, w, h, r = 6) => {
  if (h <= 0) return '';
  const rad = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rad} Q${x},${y} ${x + rad},${y} H${x + w - rad} Q${x + w},${y} ${x + w},${y + rad} V${y + h} Z`;
};

function FunnelChart({ counts }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = Math.max(1, ...counts);
  const { ceil, ticks } = yTicks(maxVal);
  const L = 28;
  const R = 592;
  const T = 36;
  const B = 166;
  const H = B - T;
  const W = R - L;
  const slot = W / counts.length;
  const barW = Math.min(54, slot * 0.46);

  const pts = counts.map((n, i) => {
    const cx = L + slot * (i + 0.5);
    const h = n > 0 ? Math.max(4, (n / ceil) * H) : 0;
    return { cx, y: B - h, h, n };
  });

  // Smooth translucent area ribbon flowing across the top of all 5 stages
  const ribbonPath = pts.reduce((acc, p, i) => {
    if (i === 0) return `M${p.cx},${B} L${p.cx},${p.y}`;
    const prev = pts[i - 1];
    const midX = (prev.cx + p.cx) / 2;
    return `${acc} C${midX},${prev.y} ${midX},${p.y} ${p.cx},${p.y}`;
  }, '') + ` L${pts[pts.length - 1].cx},${B} Z`;

  return (
    <div className="ad-chart-wrap">
      <svg className="ad-chart" viewBox="0 0 600 198" role="img" aria-label="Conversion funnel chart across five job stages">
        <defs>
          <linearGradient id="adFunnelGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent-fill, #0060b8)" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--color-accent-fill, #0060b8)" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id="adFunnelRibbon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent-fill, #0060b8)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--color-accent-fill, #0060b8)" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = B - (t / ceil) * H;
          return (
            <g key={t}>
              <line x1={L} y1={y} x2={R} y2={y} className={t === 0 ? 'ad-axis-line' : 'ad-grid-line'} />
              <text x={L - 8} y={y + 3.5} textAnchor="end" className="ad-axis-text">
                {t}
              </text>
            </g>
          );
        })}
        <path d={ribbonPath} fill="url(#adFunnelRibbon)" />
        {pts.map((p, i) => {
          const prev = i ? counts[i - 1] : null;
          const pct = prev ? Math.round((p.n / Math.max(1, prev)) * 100) : null;
          const midX = L + slot * i;
          const active = hoverIdx === i;
          return (
            <g
              key={FUNNEL_LABELS[i]}
              className="ad-chart-group"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {active && (
                <rect x={p.cx - slot * 0.42} y={T - 12} width={slot * 0.84} height={H + 12} rx="8" className="ad-hover-band" />
              )}
              {i > 0 && (
                <text x={midX} y={15} textAnchor="middle" className="ad-step-pct">
                  {pct}%
                </text>
              )}
              {p.h > 0 && (
                <>
                  <path d={topRoundedBar(p.cx - barW / 2, p.y, barW, p.h, 6)} fill="url(#adFunnelGrad)" className="ad-bar-glass" />
                  <line x1={p.cx - barW / 2 + 4} y1={p.y + 0.75} x2={p.cx + barW / 2 - 4} y2={p.y + 0.75} className="ad-bar-glint" />
                </>
              )}
              <text x={p.cx} y={p.y - 7} textAnchor="middle" className="ad-val-label">
                {p.n}
              </text>
              <text x={p.cx} y={B + 19} textAnchor="middle" className={`ad-x-label ${active ? 'is-strong' : ''}`}>
                {FUNNEL_LABELS[i]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RegionalDemandChart({ rows }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = Math.max(1, ...rows.flatMap((r) => [r.jobs, r.traders]));
  const { ceil, ticks } = yTicks(maxVal);
  const L = 28;
  const R = 592;
  const T = 26;
  const B = 172;
  const H = B - T;
  const W = R - L;
  const slot = W / rows.length;
  const barW = Math.min(30, Math.max(12, slot * 0.2));
  const gap = 7;

  return (
    <div className="ad-chart-wrap">
      <div className="ad-stage-bar">
        <span className="ad-stage-note">Requests vs. covering traders</span>
        <div className="ad-chart-legend">
          <span>
            <i className="ad-legend-swatch is-primary" /> Job requests
          </span>
          <span>
            <i className="ad-legend-swatch is-supply" /> Traders covering
          </span>
        </div>
      </div>
      <svg className="ad-chart" viewBox="0 0 600 202" role="img" aria-label="Grouped column chart comparing job requests and traders covering per postcode district">
        <defs>
          <linearGradient id="adReqGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent-fill, #0060b8)" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--color-accent-fill, #0060b8)" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id="adSupGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-verified, #15803d)" stopOpacity="0.88" />
            <stop offset="100%" stopColor="var(--color-verified, #15803d)" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = B - (t / ceil) * H;
          return (
            <g key={t}>
              <line x1={L} y1={y} x2={R} y2={y} className={t === 0 ? 'ad-axis-line' : 'ad-grid-line'} />
              <text x={L - 8} y={y + 3.5} textAnchor="end" className="ad-axis-text">
                {t}
              </text>
            </g>
          );
        })}
        {rows.map((r, i) => {
          const cx = L + slot * (i + 0.5);
          const hJobs = r.jobs > 0 ? Math.max(4, (r.jobs / ceil) * H) : 0;
          const hTrad = r.traders > 0 ? Math.max(4, (r.traders / ceil) * H) : 0;
          const xJobs = cx - gap / 2 - barW;
          const xTrad = cx + gap / 2;
          const active = hoverIdx === i;
          return (
            <g
              key={r.area}
              className="ad-chart-group"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {active && (
                <rect x={cx - Math.min(slot * 0.4, 56)} y={T - 10} width={Math.min(slot * 0.8, 112)} height={H + 10} rx="8" className="ad-hover-band" />
              )}
              {hJobs > 0 && (
                <>
                  <path d={topRoundedBar(xJobs, B - hJobs, barW, hJobs, 6)} fill="url(#adReqGrad)" className="ad-bar-glass" />
                  <line x1={xJobs + 3} y1={B - hJobs + 0.75} x2={xJobs + barW - 3} y2={B - hJobs + 0.75} className="ad-bar-glint" />
                </>
              )}
              <text x={xJobs + barW / 2} y={B - hJobs - 6} textAnchor="middle" className="ad-val-label">
                {r.jobs}
              </text>
              {hTrad > 0 && (
                <>
                  <path d={topRoundedBar(xTrad, B - hTrad, barW, hTrad, 6)} fill="url(#adSupGrad)" className="ad-bar-glass" />
                  <line x1={xTrad + 3} y1={B - hTrad + 0.75} x2={xTrad + barW - 3} y2={B - hTrad + 0.75} className="ad-bar-glint" />
                </>
              )}
              <text
                x={xTrad + barW / 2}
                y={B - hTrad - 6}
                textAnchor="middle"
                className={r.traders === 0 ? 'ad-val-label is-warn' : 'ad-val-label is-muted'}
              >
                {r.traders}
              </text>
              <text x={cx} y={B + 18} textAnchor="middle" className="ad-x-label is-strong">
                {r.area}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { rawState: s } = useMarketplace();
  const loading = useLoad('admin-dashboard');
  const subLabel = useSubLabel();

  const m = useMemo(() => {
    const subs = s.traders.map((tr) => ({ tr, sub: effectiveSubscription(tr, s.settings) }));
    const billing = subs.filter((x) => ['active', 'past_due'].includes(x.sub));
    const subscribed = s.analytics.baseTraders + billing.length;
    // Each subscriber pays their own plan (Tier 1 individual / Tier 2 company); the synthetic base is priced at Tier 1
    const mrr = s.analytics.baseTraders * planPrice(s, null) + sum(billing, (x) => planPrice(s, x.tr));
    const customers = s.analytics.baseCustomers + s.users.filter((u) => u.role === 'customer' && u.status === 'active').length;
    const paid30 = s.jobs.filter((j) => j.klarna?.status === 'PAID' && j.klarna.paidAt && daysBetween(j.klarna.paidAt) <= 30);
    const gmv = s.analytics.baseKlarnaGMV + sum(paid30, (j) => j.invoice?.amount);
    const openFlags = s.moderationQueue.filter((f) => f.status === 'Open');
    const openDisputes = s.jobs.filter((j) => j.dispute?.status === 'open');

    const counts = JOB_STAGES.map((_, i) => s.jobs.filter((j) => reached(j) >= i).length);

    const areas = {};
    s.jobs.forEach((j) => {
      const a = outwardCode(j.postcode);
      areas[a] = areas[a] || { area: a, jobs: 0, traders: 0 };
      areas[a].jobs += 1;
    });
    s.traders
      .filter((tr) => isTraderListed(s, tr))
      .forEach((tr) =>
        (tr.postcodes || []).forEach((pc) => {
          const a = outwardCode(pc);
          if (areas[a]) areas[a].traders += 1;
        })
      );
    const regional = Object.values(areas).sort((a, b) => b.jobs - a.jobs).slice(0, 8);

    const health = ['active', 'past_due', 'paused', 'incomplete', 'canceled'].map((k) => ({ k, n: subs.filter((x) => x.sub === k).length }));

    const attention = [
      ...s.traders.filter((tr) => tr.kyc === 'pending').map((tr) => ({
        icon: StoreIcon,
        title: tr.name,
        meta: 'KYC review pending',
        to: `/admin/traders/${tr.id}`,
        tone: 'warn',
        tag: 'KYC',
      })),
      ...openFlags.map((f) => ({
        icon: ModerationIcon,
        title: f.category,
        meta: `${f.id} · ${f.user}`,
        to: '/admin/moderation',
        tone: 'danger',
        tag: 'Flag',
      })),
      ...openDisputes.map((j) => ({
        icon: ScaleIcon,
        title: j.id,
        meta: `${j.dispute.id} · Raised by ${j.dispute.raisedBy}`,
        to: '/admin/disputes',
        tone: 'danger',
        tag: 'Dispute',
      })),
      ...subs.filter((x) => x.sub === 'past_due' || x.sub === 'paused').map((x) => ({
        icon: AlertIcon,
        title: x.tr.name,
        meta: `Subscription ${subLabel(x.sub).toLowerCase()}`,
        to: `/admin/traders/${x.tr.id}`,
        tone: 'warn',
        tag: 'Billing',
      })),
    ];

    const byType = Object.keys(ACCOUNT_TYPES).map((k) => ({ k, n: s.traders.filter((tr) => (tr.accountType || 'sole_trader') === k).length }));
    const seats = s.users.filter((u) => u.role === 'trader' && u.status !== 'removed').length;

    return { byType, totalAccounts: s.traders.length, seats, subscribed, mrr, inGrace: subs.filter((x) => x.sub === 'past_due').length, customers, gmv, openFlags, openDisputes, counts, regional, health, attention };
  }, [s, subLabel]);

  return (
    <>
      <PageHead title={t('admin.dashboard')} description="Subscriptions, Klarna volume, demand and the queues that need a decision today." />
      <StatRow
        items={[
          { label: t('admin.subscribedTraders'), value: formatNumberGB(m.subscribed), sub: m.inGrace ? `${m.inGrace} in grace` : null },
          { label: t('admin.mrr'), value: formatGBP(m.mrr).replace('.00', '') },
          { label: t('admin.activeCustomers'), value: formatNumberGB(m.customers) },
          { label: t('admin.gmv'), value: formatGBP(m.gmv).replace('.00', '') },
          { label: t('admin.openFlags'), value: m.openFlags.length },
          { label: t('admin.openDisputes'), value: m.openDisputes.length },
        ]}
      />

      <div className="pt-grid pt-grid--main">
        <div className="pt-stack">
          <Panel
            title={t('admin.funnel')}
            actions={!loading && <span className="ad-head-count pt-num">{m.counts[m.counts.length - 1]}/{m.counts[0]} paid</span>}
          >
            {loading ? <SkeletonRows rows={4} /> : <FunnelChart counts={m.counts} />}
          </Panel>

          <Panel
            title={t('admin.regional')}
            actions={!loading && m.regional.length > 0 && <span className="ad-head-count pt-num">{m.regional.length} districts</span>}
          >
            {loading ? (
              <SkeletonRows rows={4} />
            ) : m.regional.length === 0 ? (
              <EmptyState title="No job requests yet" text="Demand by area appears once customers start requesting quotes." />
            ) : (
              <RegionalDemandChart rows={m.regional} />
            )}
          </Panel>
        </div>

        <div className="pt-stack">
          <Panel
            title={t('admin.attention')}
            className="ad-side-panel"
            flush
            actions={!loading && <span className="ad-head-count pt-num">{m.attention.length}</span>}
          >
            {loading ? (
              <SkeletonRows rows={3} />
            ) : m.attention.length === 0 ? (
              <EmptyState title="Nothing waiting" text="KYC reviews, AI flags, disputes and failed payments show up here." />
            ) : (
              <ul className="ad-queue">
                {m.attention.map((a, i) => (
                  <li key={i}>
                    <Link to={a.to} className="ad-queue-link">
                      <span className="ad-queue-icon" aria-hidden="true">
                        <a.icon size={15} strokeWidth={1.75} />
                      </span>
                      <span className="ad-queue-title">{a.title}</span>
                      <span className={`ad-queue-tag ad-queue-tag--${a.tone}`}>
                        <span className="ad-dot" aria-hidden="true" />
                        {a.tag}
                        <ChevronRightIcon size={14} strokeWidth={1.75} />
                      </span>
                      <span className="ad-queue-meta">{a.meta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title={t('admin.subHealth')}
            className="ad-side-panel"
            actions={!loading && <span className="ad-head-count pt-num">{m.totalAccounts} traders</span>}
          >
            {loading ? (
              <SkeletonRows rows={3} />
            ) : (
              <div className="ad-sub-health">
                {m.totalAccounts > 0 && (
                  <div className="ad-segbar" aria-hidden="true">
                    {m.health
                      .filter((h) => h.n > 0)
                      .map((h) => (
                        <span
                          key={h.k}
                          className={`ad-seg ad-seg--${SUB_TONE[h.k]}`}
                          style={{ flexGrow: h.n }}
                        />
                      ))}
                  </div>
                )}
                <ul className="ad-ledger">
                  {m.health.map((h) => (
                    <li key={h.k} className={h.n === 0 ? 'is-zero' : undefined}>
                      <span className={`ad-dot ad-dot--${SUB_TONE[h.k]}`} aria-hidden="true" />
                      <span className="ad-ledger-label">{subLabel(h.k)}</span>
                      <span className="ad-ledger-val pt-num">{h.n}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>

          <Panel
            title="Trader accounts"
            className="ad-side-panel"
            actions={<span className="ad-head-count pt-num">{m.totalAccounts} total</span>}
          >
            <ul className="ad-ledger ad-ledger--plain">
              {m.byType.map((x) => (
                <li key={x.k} className={x.n === 0 ? 'is-zero' : undefined}>
                  <span className="ad-ledger-label">{ACCOUNT_TYPES[x.k]}</span>
                  <span className="ad-ledger-val pt-num">{x.n}</span>
                </li>
              ))}
              <li className="ad-ledger-summary">
                <span className="ad-ledger-label">
                  Team seats
                  <small>Logins across teams</small>
                </span>
                <span className="ad-ledger-val pt-num">{m.seats}</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
