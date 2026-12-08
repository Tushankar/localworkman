import { useState } from 'react';
import { COMPARISON_ROWS, pricingFaqs, TRADER_STORIES } from './pricingData';

export default function PricingDetailsSections({ individualPrice = '£50', companyPrice = '£120' }) {
  const [openFaq, setOpenFaq] = useState(0);
  const faqs = pricingFaqs({ individual: individualPrice, company: companyPrice });

  return (
    <>
      <section className="lw-section-block">
        <div className="lw-section-header">
          <h2>How Localworkman UK compares</h2>
          <p>A direct breakdown against pay-per-lead directories and commission platforms.</p>
        </div>
        <div className="lw-table-scroll">
          <table className="lw-table lw-compare-table">
            <thead>
              <tr>
                <th>Capability</th>
                <th className="is-lw">Local Workman</th>
                <th>Pay-per-lead sites</th>
                <th>Commission platforms</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td><strong>{row.feature}</strong></td>
                  <td className="is-lw">{row.lw}</td>
                  <td>{row.ppl}</td>
                  <td>{row.comm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="lw-section-block">
        <div className="lw-section-header">
          <h2>Feedback from UK trade members</h2>
          <p>Engineers, electricians, and builders operating on flat monthly membership.</p>
        </div>
        <div className="lw-stories-grid">
          {TRADER_STORIES.map((story) => (
            <div key={story.biz} className="lw-story-item">
              <p className="lw-story-quote">&ldquo;{story.quote}&rdquo;</p>
              <div className="lw-story-meta">
                <strong>{story.biz}</strong>
                <span>{story.loc}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="lw-section-block">
        <div className="lw-section-header">
          <h2>Billing and VAT questions</h2>
          <p>Clear answers for customers, individual providers and companies.</p>
        </div>
        <div className="lw-faq-list">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="lw-faq-item">
                <button
                  type="button"
                  className="lw-faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <span className="lw-faq-icon" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                {isOpen && <div className="lw-faq-body">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
