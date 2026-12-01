import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ARTICLES, articleImage, CONTENT_KINDS, readingMinutes } from '../../constants/content';
import PublicInnerLayout from '../../layouts/PublicInnerLayout';
import { useUrlState } from '../../portal/ui';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'guide', label: CONTENT_KINDS.guide.label },
  { value: 'idea', label: CONTENT_KINDS.idea.label },
  { value: 'update', label: CONTENT_KINDS.update.label },
];

export function ArticleCard({ a, large = false }) {
  return (
    <Link to={`/guides/${a.slug}`} className={`ct-card ${large ? 'is-large' : ''}`}>
      <span className="ct-card-media" data-slot>
        <img src={articleImage(a, large ? 1200 : 640)} alt="" width={large ? 1200 : 640} height={large ? 675 : 360} loading={large ? 'eager' : 'lazy'} />
      </span>
      <span className="ct-card-body">
        <span className="ct-kind">{CONTENT_KINDS[a.kind].single}</span>
        <span className="ct-card-title">{a.title}</span>
        {large && <span className="ct-card-summary">{a.summary}</span>}
        <span className="ct-meta">{readingMinutes(a)} min read</span>
      </span>
    </Link>
  );
}

export default function GuidesPage() {
  const [tab, setTab] = useUrlState('tab', 'all');
  const list = ARTICLES.filter((a) => tab === 'all' || a.kind === tab);
  const [featured, ...rest] = list;

  useEffect(() => {
    document.title = 'Guides and ideas | Local Workman';
  }, []);

  return (
    <PublicInnerLayout>
      <main className="ct-page">
        <div className="lw-container">
          <header className="ct-head">
            <h1>Guides and ideas</h1>
            <p>Practical advice for hiring trades, looking after your home and getting the most from Local Workman.</p>
          </header>

          <div className="pt-tabs" role="tablist" aria-label="Filter articles">
            {TABS.map((t) => (
              <button key={t.value} type="button" role="tab" className="pt-tab" aria-selected={tab === t.value} onClick={() => setTab(t.value)}>
                {t.label}
              </button>
            ))}
          </div>

          {featured && (
            <section aria-label="Featured" className="ct-featured">
              <ArticleCard a={featured} large />
            </section>
          )}

          <section aria-label="More articles" className="ct-grid">
            {rest.map((a) => (
              <ArticleCard key={a.slug} a={a} />
            ))}
          </section>
        </div>
      </main>
    </PublicInnerLayout>
  );
}
