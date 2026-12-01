import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { BriefcaseIcon, FileIcon, StoreIcon } from '../../components/Icons';
import { useMarketplace } from '../../hooks/useMarketplace';
import { effectiveSubscription, graceDaysLeft, isTraderListed } from '../../services/marketplaceService';
import { formatGBP } from '../../utils/formatters';
import { fmtDate } from '../../utils/time';
import { Badge, Banner, EmptyState, Field, PageHead, Panel, SkeletonRows, StatRow, useLoad } from '../../portal/ui';
import { ConfirmDialog, DOC_TONE, KYC_TONE, NotFound, SUB_TONE, useSubLabel } from './adminKit';
import JobsTable from './JobsTable';
import UserActions from './UserActions';

export default function AdminTraderDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { rawState: s, setKyc, reviewDocument, setSubscription, showToast } = useMarketplace();
  const subLabel = useSubLabel();
  const loading = useLoad(`admin-trader-${id}`);
  const [kycDialog, setKycDialog] = useState(null);
  const [subDraft, setSubDraft] = useState('');
  const [subOpen, setSubOpen] = useState(false);

  const tr = s.traders.find((x) => x.id === id);
  const owner = tr && s.users.find((u) => u.id === tr.ownerId);
  const jobs = useMemo(() => s.jobs.filter((j) => j.traderId === id), [s.jobs, id]);

  if (!tr) return <NotFound title="Trader not found" backTo="/admin/traders" backLabel={t('admin.traders')} />;

  const sub = effectiveSubscription(tr, s.settings);
  const grace = graceDaysLeft(tr, s.settings);
  const listed = isTraderListed(s, tr);
  const cats = s.categories.filter((c) => (tr.categoryIds || []).includes(c.id));
  const pendingDocs = tr.documents.filter((d) => d.status === 'pending');

  const doKyc = (k) => {
    const res = setKyc(tr.id, k);
    if (res.ok) showToast(`KYC set to ${t(`admin.kyc.${k}`).toLowerCase()} for ${tr.name}`);
    setKycDialog(null);
  };

  return (
    <>
      <PageHead
        crumbs={[{ label: t('admin.traders'), to: '/admin/traders' }, { label: tr.name }]}
        title={tr.name}
        description={`${tr.category}, ${tr.area}. Owner ${owner?.name || 'unknown'}, joined ${fmtDate(owner?.joined)}.`}
        actions={
          <>
            <Link to={`/trader-profile?id=${tr.id}`} className="lw-btn lw-btn-outline">
              <StoreIcon size={16} /> Public profile
            </Link>
            <UserActions user={owner} />
          </>
        }
      />

      {tr.kyc === 'pending' && (
        <Banner
          tone="warn"
          title={`Verification waiting: ${pendingDocs.length} document${pendingDocs.length === 1 ? '' : 's'} to check`}
          actions={
            <>
              <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setKycDialog('rejected')}>
                {t('admin.reject')}
              </button>
              <button type="button" className="lw-btn lw-btn-primary lw-btn-sm" onClick={() => setKycDialog('verified')}>
                {t('admin.verify')}
              </button>
            </>
          }
        >
          Verifying approves every pending document and shows the Verified badge on the storefront.
        </Banner>
      )}
      {!listed && <Banner tone="danger" title="Hidden from customer search">{tr.suspended || owner?.status === 'suspended' ? 'The account is suspended.' : `Subscription is ${subLabel(sub).toLowerCase()}.`}</Banner>}

      <StatRow
        items={[
          { label: 'Rating', value: tr.reviews ? tr.rating.toFixed(2) : 'New', sub: tr.reviews ? `${tr.reviews} reviews` : null },
          { label: 'Avg reply', value: `${tr.avgReplyMins} min` },
          { label: 'Completion ratio', value: `${tr.reliability}%` },
          { label: 'Jobs on platform', value: jobs.length },
        ]}
      />

      <div className="pt-grid pt-grid--main">
        <div className="pt-stack">
          <Panel
            title="Documents"
            description="Trade certifications and insurance uploaded for KYC."
            flush
            actions={
              tr.kyc !== 'pending' && (
                <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => setKycDialog('pending')}>
                  Set KYC to pending
                </button>
              )
            }
          >
            {loading ? (
              <SkeletonRows rows={2} />
            ) : tr.documents.length === 0 ? (
              <EmptyState icon={FileIcon} title="No documents uploaded" text="The trader has not uploaded certifications or insurance yet." />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table pt-table--stack">
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Type</th>
                      <th>Uploaded</th>
                      <th>Status</th>
                      <th>
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tr.documents.map((d) => (
                      <tr key={d.id}>
                        <td data-label="" className="pt-strong">
                          <span className="pt-row" style={{ flexWrap: 'nowrap' }}>
                            <FileIcon size={16} /> {d.name}
                          </span>
                        </td>
                        <td data-label="Type">{d.type}</td>
                        <td data-label="Uploaded">{fmtDate(d.uploaded)}</td>
                        <td data-label="Status">
                          <Badge tone={DOC_TONE[d.status]}>{d.status[0].toUpperCase() + d.status.slice(1)}</Badge>
                        </td>
                        <td data-label="">
                          <div className="pt-row" style={{ justifyContent: 'flex-end' }}>
                            {d.status !== 'approved' && (
                              <button type="button" className="lw-btn lw-btn-outline lw-btn-sm" onClick={() => reviewDocument(tr.id, d.id, 'approved')}>
                                {t('admin.approve')}
                              </button>
                            )}
                            {d.status !== 'rejected' && (
                              <button type="button" className="lw-btn pt-btn-danger lw-btn-sm" onClick={() => reviewDocument(tr.id, d.id, 'rejected')}>
                                {t('admin.reject')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Storefront">
            <dl className="pt-dl">
              <dt>KYC</dt>
              <dd>
                <Badge tone={KYC_TONE[tr.kyc]}>{t(`admin.kyc.${tr.kyc}`)}</Badge>
              </dd>
              <dt>Certification</dt>
              <dd>{tr.cert || 'Not given'}</dd>
              <dt>Insurance</dt>
              <dd>{tr.insurance || 'Not given'}</dd>
              <dt>Trades</dt>
              <dd>{cats.map((c) => c.name).join(', ') || tr.category}</dd>
              <dt>Service postcodes</dt>
              <dd>{(tr.postcodes || []).join(', ') || 'None set'}</dd>
              <dt>Service radius</dt>
              <dd>{tr.radius} miles</dd>
              <dt>Call-out</dt>
              <dd>{tr.callout}</dd>
              <dt>Bio</dt>
              <dd style={{ fontWeight: 400 }}>{tr.bio || 'No bio yet.'}</dd>
            </dl>
            {(tr.services || []).length > 0 && (
              <div className="pt-table-wrap" style={{ marginTop: 'var(--space-md)' }}>
                <table className="pt-table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th className="num">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tr.services.map((sv) => (
                      <tr key={sv.name}>
                        <td>{sv.name}</td>
                        <td className="num">{sv.price ? formatGBP(sv.price) : 'Free'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel title="Jobs" flush>
            {loading ? <SkeletonRows rows={3} /> : jobs.length === 0 ? <EmptyState icon={BriefcaseIcon} title="No jobs yet" text="Leads sent to this trader will appear here." /> : <JobsTable jobs={jobs} show={{ customer: true, trader: false, payout: true }} />}
          </Panel>
        </div>

        <div className="pt-stack">
          <Panel
            title="Subscription"
            description={`Stripe Billing, ${formatGBP(s.settings.subscriptionPrice)} a month`}
            footer={
              <button
                type="button"
                className="lw-btn lw-btn-outline lw-btn-sm"
                onClick={() => {
                  setSubDraft(tr.subscription?.status === 'past_due' ? 'active' : tr.subscription?.status || 'active');
                  setSubOpen(true);
                }}
              >
                Override status
              </button>
            }
          >
            <dl className="pt-dl">
              <dt>Status</dt>
              <dd>
                <Badge tone={SUB_TONE[sub]}>{subLabel(sub)}</Badge>
              </dd>
              {grace != null && sub === 'past_due' && (
                <>
                  <dt>Grace left</dt>
                  <dd>
                    {grace} day{grace === 1 ? '' : 's'}
                  </dd>
                </>
              )}
              <dt>Started</dt>
              <dd>{tr.subscription?.startedOn ? fmtDate(tr.subscription.startedOn) : 'Not started'}</dd>
              <dt>{sub === 'past_due' ? 'Was due' : 'Renews'}</dt>
              <dd>{tr.subscription?.renewsOn ? fmtDate(tr.subscription.renewsOn) : 'None'}</dd>
              <dt>Card</dt>
              <dd>{tr.subscription?.card ? `${tr.subscription.card.brand} ending ${tr.subscription.card.last4}` : 'None on file'}</dd>
              {tr.subscription?.cancelAtPeriodEnd && (
                <>
                  <dt>Cancelling</dt>
                  <dd>At period end</dd>
                </>
              )}
            </dl>
          </Panel>
          <Panel title="Subscription invoices" flush>
            {(tr.subscription?.invoices || []).length === 0 ? (
              <EmptyState title="No invoices" text="Stripe invoices appear after the first payment." />
            ) : (
              <div className="pt-table-wrap">
                <table className="pt-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th className="num">Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tr.subscription.invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td>{fmtDate(inv.date)}</td>
                        <td className="num">{formatGBP(inv.amount)}</td>
                        <td>
                          <Badge tone={inv.status === 'paid' ? 'ok' : inv.status === 'failed' ? 'danger' : 'off'}>{inv.status[0].toUpperCase() + inv.status.slice(1)}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={!!kycDialog}
        onClose={() => setKycDialog(null)}
        danger={kycDialog === 'rejected'}
        title={kycDialog === 'verified' ? `Verify ${tr.name}?` : kycDialog === 'rejected' ? `Reject verification for ${tr.name}?` : 'Set KYC back to pending?'}
        description={
          kycDialog === 'verified'
            ? 'All pending documents are approved and the Verified badge goes live.'
            : kycDialog === 'rejected'
              ? 'The trader is told to re-upload valid documents. The Verified badge is removed.'
              : 'The Verified badge is removed until you review again.'
        }
        confirmLabel={kycDialog === 'verified' ? t('admin.verify') : kycDialog === 'rejected' ? t('admin.reject') : t('action.confirm')}
        onConfirm={() => doKyc(kycDialog)}
      />

      <ConfirmDialog
        open={subOpen}
        onClose={() => setSubOpen(false)}
        title="Override subscription status"
        description="This bypasses Stripe. Use it for goodwill extensions or to correct a webhook that failed. The trader is notified and the change is audited."
        confirmLabel="Apply override"
        onConfirm={() => {
          const res = setSubscription(tr.id, subDraft);
          if (res.ok) showToast(`Subscription set to ${subLabel(subDraft).toLowerCase()}`);
          setSubOpen(false);
        }}
      >
        <Field label="New status" htmlFor="sub-status">
          {(a) => (
            <select {...a} className="lw-select" value={subDraft} onChange={(e) => setSubDraft(e.target.value)}>
              <option value="active">{subLabel('active')}</option>
              <option value="past_due">{subLabel('past_due')} (starts grace period)</option>
              <option value="canceled">{subLabel('canceled')}</option>
            </select>
          )}
        </Field>
      </ConfirmDialog>
    </>
  );
}
