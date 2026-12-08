import { Link } from 'react-router-dom';
import { useMarketplace } from '../hooks/useMarketplace';
import { useSearchPath } from '../hooks/useSearchPath';
import { homeLabelOf, homepageCategories } from '../services/categoryService';
import pubsDining from '../assets/category-icons/pubs-dining.svg?raw';
import hotelsBnbs from '../assets/category-icons/hotels-bnbs.svg?raw';
import beautySalons from '../assets/category-icons/beauty-salons.svg?raw';
import homeGarden from '../assets/category-icons/home-garden.svg?raw';
import plumbers from '../assets/category-icons/plumbers.svg?raw';
import weddingVenues from '../assets/category-icons/wedding-venues.svg?raw';
import tutorsSchools from '../assets/category-icons/tutors-schools.svg?raw';
import toolVanHire from '../assets/category-icons/tool-van-hire.svg?raw';
import gpsClinics from '../assets/category-icons/gps-clinics.svg?raw';
import builders from '../assets/category-icons/builders.svg?raw';
import vetsPetCare from '../assets/category-icons/vets-pet-care.svg?raw';
import studentLets from '../assets/category-icons/student-lets.svg?raw';
import estateAgents from '../assets/category-icons/estate-agents.svg?raw';
import dentists from '../assets/category-icons/dentists.svg?raw';
import gymsFitness from '../assets/category-icons/gyms-fitness.svg?raw';
import mortgages from '../assets/category-icons/mortgages.svg?raw';
import eventPlanners from '../assets/category-icons/event-planners.svg?raw';
import drivingSchools from '../assets/category-icons/driving-schools.svg?raw';
import removals from '../assets/category-icons/removals.svg?raw';
import allCategories from '../assets/category-icons/all-categories.svg?raw';

// Illustrated icons for catalogue categories (by category id). Which categories
// show, their order and labels come from Admin > Categories ("Show on homepage").
// Each SVG in src/assets/category-icons is inlined so its named parts
// (.part-drop, .part-wheel, …) can be animated from homepage.css.
const ART = {
  'cat-pubs-and-dining': { svg: pubsDining },
  'cat-hotels-and-b-and-bs': { svg: hotelsBnbs },
  'cat-beauty-salons': { svg: beautySalons },
  'cat-garden-landscapers': { svg: homeGarden },
  'cat-plumb': { svg: plumbers, badge: '24/7' },
  'cat-wedding-venues': { svg: weddingVenues, badge: 'Wedding' },
  'cat-private-tutors': { svg: tutorsSchools },
  'cat-tool-and-van-hire': { svg: toolVanHire },
  'cat-private-gps': { svg: gpsClinics },
  'cat-builders': { svg: builders },
  'cat-vets-and-pet-care': { svg: vetsPetCare },
  'cat-student-lets': { svg: studentLets },
  'cat-estate-agents': { svg: estateAgents },
  'cat-dentists': { svg: dentists },
  'cat-gyms-and-leisure-centres': { svg: gymsFitness },
  'cat-mortgage-brokers': { svg: mortgages },
  'cat-event-planners': { svg: eventPlanners },
  'cat-driving-schools': { svg: drivingSchools },
  'cat-home-removals': { svg: removals },
};

// Icon for a category added by admin without a drawing: its emoji, or its initial
function FallbackArt({ cat }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="lw-ico" aria-hidden="true">
      <circle cx="32" cy="32" r="22" fill="#DCEBFB" stroke="#172033" strokeWidth="2" />
      {cat.icon && /\p{Extended_Pictographic}/u.test(cat.icon) ? (
        <text x="32" y="41" textAnchor="middle" fontSize="24">
          {cat.icon}
        </text>
      ) : (
        <text x="32" y="40" textAnchor="middle" fontSize="20" fontWeight="700" fill="#2A4F8F">
          {cat.name.slice(0, 1).toUpperCase()}
        </text>
      )}
    </svg>
  );
}

function Tile({ svg, fallback, label, badge, isMore }) {
  return (
    <>
      <span className={`lw-cat-box ${isMore ? 'is-more' : ''}`}>
        {svg ? (
          // Trusted, bundled SVG files (not user content)
          <span className="lw-cat-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <span className="lw-cat-art" aria-hidden="true">{fallback}</span>
        )}
        {badge && <span className="lw-cat-badge">{badge}</span>}
      </span>
      <span className="lw-cat-label">{label}</span>
    </>
  );
}

export default function CategoryIconsGrid({ onAllCategoriesClick }) {
  const toSearch = useSearchPath();
  const { rawState } = useMarketplace();
  const cats = homepageCategories(rawState);
  return (
    <section className="lw-cat-grid" aria-label="Popular UK Categories">
      {cats.map((cat) => {
        const art = ART[cat.id];
        return (
          <Link key={cat.id} to={toSearch(cat.name)} className="lw-cat-item">
            <Tile svg={art?.svg} fallback={<FallbackArt cat={cat} />} label={homeLabelOf(cat)} badge={art?.badge} />
          </Link>
        );
      })}
      <button type="button" className="lw-cat-item" onClick={onAllCategoriesClick}>
        <Tile svg={allCategories} label="All Categories" isMore />
      </button>
    </section>
  );
}
