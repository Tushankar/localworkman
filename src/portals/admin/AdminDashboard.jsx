import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AlertIcon, ChevronRightIcon, ModerationIcon, ScaleIcon, StoreIcon } from '../../components/Icons';
import { JOB_STAGES } from '../../constants/defaultState';
import { useMarketplace } from '../../hooks/useMarketplace';
import { ACCOUNT_TYPES, effectiveSubscription, isTraderListed, planPrice } from '../../services/marketplaceService';
import { formatGBP, formatNumberGB } from '../../utils/formatters';
import { daysBetween } from '../../utils/time';
import { Badge, EmptyState, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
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

const FUNNEL_LABELS = ['Requests sent', 'Quoted and negotiated', 'Scheduled', 'Work completed', 'Paid via Klarna'];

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
      ...s.traders.filter((tr) => tr.kyc === 'pending').map((tr) => ({ icon: StoreIcon, text: `${tr.name} is waiting for KYC review`, to: `/admin/traders/${tr.id}`, tone: 'warn', tag: 'KYC' })),
      ...openFlags.map((f) => ({ icon: ModerationIcon, text: `${f.id}: ${f.category} by ${f.user}`, to: '/admin/moderation', tone: 'danger', tag: 'Flag' })),
      ...openDisputes.map((j) => ({ icon: ScaleIcon, text: `${j.dispute.id} on ${j.id}, raised by the ${j.dispute.raisedBy}`, to: '/admin/disputes', tone: 'danger', tag: 'Dispute' })),
      ...subs.filter((x) => x.sub === 'past_due' || x.sub === 'paused').map((x) => ({ icon: AlertIcon, text: `${x.tr.name} subscription is ${subLabel(x.sub).toLowerCase()}`, to: `/admin/traders/${x.tr.id}`, tone: 'warn', tag: 'Billing' })),
    ];

    const byType = Object.keys(ACCOUNT_TYPES).map((k) => ({ k, n: s.traders.filter((tr) => (tr.accountType || 'sole_trader') === k).length }));
    const seats = s.users.filter((u) => u.role === 'trader' && u.status !== 'removed').length;

    return { byType, seats, subscribed, mrr, inGrace: subs.filter((x) => x.sub === 'past_due').length, customers, gmv, openFlags, openDisputes, counts, regional, health, attention };
  }, [s, subLabel]);

  const maxArea = Math.max(1, ...m.regional.map((r) => r.jobs));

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
          <Panel title={t('admin.funnel')} description="Jobs that reached each stage, with the conversion from the step before.">
            {loading ? (
              <SkeletonRows rows={4} />
            ) : (
              <div className="pt-bars">
                {m.counts.map((n, i) => {
                  const prev = i ? m.counts[i - 1] : null;
                  const pct = prev ? Math.round((n / Math.max(1, prev)) * 100) : 100;
                  return (
                    <div className="pt-bar" key={FUNNEL_LABELS[i]}>
                      <span>{FUNNEL_LABELS[i]}</span>
                      <span className="pt-bar-track">
                        <span className="pt-bar-fill" style={{ display: 'block', transform: `scaleX(${n / Math.max(1, m.counts[0])})` }} />
                      </span>
                      <b>
                        <span>{n}</span>
                        <span className="pt-muted" aria-hidden={!i || undefined}>
                          {i ? `${pct}%` : ''}
                        </span>
                      </b>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel title={t('admin.regional')} description="Job requests by postcode district, against listed traders covering it." flush>
            {loading ? (
              <SkeletonRows rows={4} />
            ) : m.regional.length === 0 ? (
              <EmptyState title="No job requests yet" text="Demand by area appears once customers start requesting quotes." />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table pt-table--stack">
                  <thead>
                    <tr>
                      <th>Postcode district</th>
                      <th style={{ width: '45%' }}>Job requests</th>
                      <th className="num">Traders covering</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.regional.map((r) => (
                      <tr key={r.area}>
                        <td data-label="District" className="pt-strong">
                          {r.area}
                        </td>
                        <td data-label="Jobs">
                          <span className="pt-bar" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                            <span className="pt-bar-track">
                              <span className="pt-bar-fill" style={{ display: 'block', transform: `scaleX(${r.jobs / maxArea})` }} />
                            </span>
                            <b>{r.jobs}</b>
                          </span>
                        </td>
                        <td data-label="Traders" className="num">
                          {r.traders === 0 ? <Badge tone="warn">None</Badge> : r.traders}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className="pt-stack">
          <Panel title={t('admin.attention')} flush description={loading ? null : `${m.attention.length} items`}>
            {loading ? (
              <SkeletonRows rows={3} />
            ) : m.attention.length === 0 ? (
              <EmptyState title="Nothing waiting" text="KYC reviews, AI flags, disputes and failed payments show up here." />
            ) : (
              <ul className="ad-list">
                {m.attention.map((a, i) => (
                  <li key={i}>
                    <Link to={a.to} className="ad-list-link">
                      <a.icon size={16} strokeWidth={1.65} />
                      <span className="ad-list-text">{a.text}</span>
                      <Badge tone={a.tone}>{a.tag}</Badge>
                      <ChevronRightIcon size={14} strokeWidth={1.75} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={t('admin.subHealth')} description="Trader accounts on the platform by Stripe status.">
            {loading ? (
              <SkeletonRows rows={3} />
            ) : (
              <dl className="pt-dl pt-dl--ledger">
                {m.health.map((h) => (
                  <div key={h.k} style={{ display: 'contents' }}>
                    <dt>
                      <Badge tone={SUB_TONE[h.k]}>{subLabel(h.k)}</Badge>
                    </dt>
                    <dd className="pt-num">{h.n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Panel>

          <Panel title="Trader accounts" description="Business type, and every login across trader teams.">
            <dl className="pt-dl pt-dl--ledger">
              {m.byType.map((x) => (
                <div key={x.k} style={{ display: 'contents' }}>
                  <dt>{ACCOUNT_TYPES[x.k]}</dt>
                  <dd className="pt-num">{x.n}</dd>
                </div>
              ))}
              <dt>Team seats</dt>
              <dd className="pt-num">{m.seats}</dd>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
