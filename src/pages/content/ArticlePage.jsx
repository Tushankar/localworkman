import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ARTICLES, articleImage, CONTENT_KINDS, findArticle, readingMinutes } from '../../constants/content';
import { ROUTES } from '../../constants/routes';
import { useMarketplace } from '../../hooks/useMarketplace';
import PublicInnerLayout from '../../layouts/PublicInnerLayout';
import { ArticleCard } from './GuidesPage';

function Sidebar({ a }) {
  const { state, currentUser } = useMarketplace();
  const city = state.city || 'London, NW1';
  if (a.trade) {
    const q = new URLSearchParams({ q: a.trade, city, radius: String(state.radius || 10) });
    return (
      <aside className="ct-aside" aria-label="Find a trader">
        <h2>Need a hand with this?</h2>
        <p>Compare verified {a.trade.toLowerCase()} near {city}, chat in the platform and get a fixed written price.</p>
        <Link to={`${ROUTES.SEARCH}?${q}`} className="lw-btn lw-btn-primary">
          Find {a.trade.toLowerCase()}
        </Link>
        <Link to={ROUTES.REQUEST_QUOTE} className="lw-btn lw-btn-outline">
          Request a quote
        </Link>
      </aside>
    );
  }
  if (a.slug === 'sole-traders-win-local-enquiries' || a.slug === 'company-teams') {
    return (
      <aside className="ct-aside" aria-label="For traders">
        <h2>Trade on Local Workman</h2>
        <p>Unlimited leads for a flat £50 a month, with no lead fees or commission.</p>
        <Link to={currentUser?.role === 'trader' ? '/trader/storefront' : '/signup?role=trader'} className="lw-btn lw-btn-primary">
          {currentUser?.role === 'trader' ? 'Open my storefront' : 'Join as a trader'}
        </Link>
        <Link to={ROUTES.PRICING} className="lw-btn lw-btn-outline">
          See pricing
        </Link>
      </aside>
    );
  }
  return (
    <aside className="ct-aside" aria-label="Get started">
      <h2>Try it on your next job</h2>
      <p>Free for customers. Search, chat, lock a fixed price and pay when the work is done.</p>
      <Link to={currentUser ? ROUTES.REQUEST_QUOTE : '/signup'} className="lw-btn lw-btn-primary">
        {currentUser ? 'Request a quote' : 'Create a free account'}
      </Link>
      <Link to={ROUTES.TRUST_SAFETY} className="lw-btn lw-btn-outline">
        How we keep you safe
      </Link>
    </aside>
  );
}

export default function ArticlePage() {
  const { slug } = useParams();
  const a = findArticle(slug);

  useEffect(() => {
    document.title = a ? `${a.title} | Local Workman` : 'Article not found | Local Workman';
    window.scrollTo(0, 0);
  }, [a]);

  if (!a) {
    return (
      <PublicInnerLayout>
        <main className="ct-page">
          <div className="lw-container ct-missing">
            <h1>We couldn’t find that article</h1>
            <p>It may have moved. Browse all guides and ideas instead.</p>
            <Link to="/guides" className="lw-btn lw-btn-primary">
              All guides
            </Link>
          </div>
        </main>
      </PublicInnerLayout>
    );
  }

  const related = ARTICLES.filter((x) => x.slug !== a.slug && x.kind === a.kind).slice(0, 3);
  let stepNo = 0;

  return (
    <PublicInnerLayout>
      <main className="ct-page">
        <article className="lw-container">
          <nav className="pt-crumbs ct-crumbs" aria-label="Breadcrumb">
            <Link to="/guides">Guides and ideas</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/guides?tab=${a.kind}`}>{CONTENT_KINDS[a.kind].label}</Link>
          </nav>
          <header className="ct-article-head">
            <h1>{a.title}</h1>
            <p className="ct-lede">{a.summary}</p>
            <p className="ct-meta">{readingMinutes(a)} min read, from the Local Workman team</p>
          </header>
          <figure className="ct-hero" data-slot>
            <img src={articleImage(a, 1600)} alt={a.alt} width="1600" height="700" fetchpriority="high" />
          </figure>

          <div className="ct-layout">
            <div className="ct-prose">
              {a.sections.map((s, i) => {
                const start = stepNo + 1;
                if (s.steps) stepNo += s.steps.length;
                return (
                  <section key={i}>
                    {s.heading && <h2>{s.heading}</h2>}
                    {(s.body || []).map((p, j) => (
                      <p key={j}>{p}</p>
                    ))}
                    {s.steps && (
                      <ol className="ct-steps" start={start} style={{ counterReset: `ct-step ${start - 1}` }}>
                        {s.steps.map(([title, text]) => (
                          <li key={title}>
                            <strong>{title}</strong>
                            <span>{text}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                );
              })}
              <p className="ct-note">General guidance only. For your own project, check with the relevant authority or a qualified professional.</p>
            </div>
            <Sidebar a={a} />
          </div>
        </article>

        {related.length > 0 && (
          <section className="lw-container ct-related" aria-labelledby="related-h">
            <div className="ct-related-head">
              <h2 id="related-h">More {CONTENT_KINDS[a.kind].label.toLowerCase()}</h2>
              <Link to={`/guides?tab=${a.kind}`} className="pt-link">
                View all
              </Link>
            </div>
            <div className="ct-grid">
              {related.map((r) => (
                <ArticleCard key={r.slug} a={r} />
              ))}
            </div>
          </section>
        )}
      </main>
    </PublicInnerLayout>
  );
}
