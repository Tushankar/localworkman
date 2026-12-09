import { useMemo } from 'react';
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

const FUNNEL_LABELS = ['Requests sent', 'Quoted', 'Scheduled', 'Completed', 'Paid (Klarna)'];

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

function FunnelChart({ counts }) {
  const maxVal = Math.max(1, ...counts);
  const { ceil, ticks } = yTicks(maxVal);
  const L = 34;
  const R = 588;
  const T = 26;
  const B = 166;
  const H = B - T;
  const W = R - L;
  const slot = W / counts.length;
  const barW = Math.min(54, slot * 0.48);

  return (
    <svg className="ad-chart" viewBox="0 0 600 202" role="img" aria-label="Conversion funnel bar chart across five job stages">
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
      {counts.map((n, i) => {
        const cx = L + slot * (i + 0.5);
        const h = n > 0 ? Math.max(3, (n / ceil) * H) : 0;
        const y = B - h;
        const prev = i ? counts[i - 1] : null;
        const pct = prev ? Math.round((n / Math.max(1, prev)) * 100) : null;
        return (
          <g key={FUNNEL_LABELS[i]}>
            {i > 0 && (
              <text x={L + slot * i} y={T + 6} textAnchor="middle" className="ad-step-pct">
                → {pct}%
              </text>
            )}
            {h > 0 && <rect x={cx - barW / 2} y={y} width={barW} height={h} rx="3" className="ad-bar-primary" />}
            <text x={cx} y={Math.max(T + 14, y - 6)} textAnchor="middle" className="ad-val-label">
              {n}
            </text>
            <text x={cx} y={B + 18} textAnchor="middle" className="ad-x-label">
              {FUNNEL_LABELS[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function RegionalDemandChart({ rows }) {
  const maxVal = Math.max(1, ...rows.flatMap((r) => [r.jobs, r.traders]));
  const { ceil, ticks } = yTicks(maxVal);
  const L = 34;
  const R = 588;
  const T = 26;
  const B = 176;
  const H = B - T;
  const W = R - L;
  const slot = W / rows.length;
  const barW = Math.min(28, Math.max(12, slot * 0.2));
  const gap = 6;

  return (
    <svg className="ad-chart" viewBox="0 0 600 210" role="img" aria-label="Grouped column chart comparing job requests and traders covering per postcode district">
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
        const hJobs = r.jobs > 0 ? Math.max(3, (r.jobs / ceil) * H) : 0;
        const hTrad = r.traders > 0 ? Math.max(3, (r.traders / ceil) * H) : 0;
        const xJobs = cx - gap / 2 - barW;
        const xTrad = cx + gap / 2;
        return (
          <g key={r.area}>
            {hJobs > 0 && <rect x={xJobs} y={B - hJobs} width={barW} height={hJobs} rx="3" className="ad-bar-primary" />}
            <text x={xJobs + barW / 2} y={B - hJobs - 6} textAnchor="middle" className="ad-val-label">
              {r.jobs}
            </text>
            {hTrad > 0 && <rect x={xTrad} y={B - hTrad} width={barW} height={hTrad} rx="3" className="ad-bar-supply" />}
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
            actions={!loading && <span className="ad-head-count pt-num">Stage conversion</span>}
          >
            {loading ? <SkeletonRows rows={4} /> : <FunnelChart counts={m.counts} />}
          </Panel>

          <Panel
            title={t('admin.regional')}
            actions={
              !loading && m.regional.length > 0 && (
                <div className="ad-chart-legend" aria-hidden="true">
                  <span>
                    <i className="ad-legend-swatch is-primary" /> Job requests
                  </span>
                  <span>
                    <i className="ad-legend-swatch is-supply" /> Traders covering
                  </span>
                </div>
              )
            }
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
