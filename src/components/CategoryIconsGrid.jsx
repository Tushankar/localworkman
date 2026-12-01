import { Link } from 'react-router-dom';
import { useMarketplace } from '../hooks/useMarketplace';
import { useSearchPath } from '../hooks/useSearchPath';
import { homeLabelOf, homepageCategories } from '../services/categoryService';

// Hand-drawn icons for catalogue categories (by category id). Which categories
// show, their order and labels come from Admin > Categories ("Show on homepage").
const ART_LIST = [
  {
    catId: 'cat-pubs-and-dining',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="22" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
        <circle cx="32" cy="32" r="16" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
        <path d="M19 15v10a4 4 0 0 0 8 0V15M23 15v34" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M23 29v19" stroke="#C8102E" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M39 15c-4 3-4 13 0 17v17" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M39 16c2 2 2 11 0 15h-2.5V16h2.5z" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    catId: 'cat-hotels-and-b-and-bs',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M17 12l1.2 2.5 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4zM24.5 10l1.2 2.5 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4zM32 9l1.2 2.5 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4zM39.5 10l1.2 2.5 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4zM47 12l1.2 2.5 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4z" fill="#FBBF24" />
        <rect x="13" y="21" width="38" height="32" rx="3" fill="#E2E8F0" stroke="#1E293B" strokeWidth="2" />
        <rect x="11" y="20" width="42" height="6" rx="1.5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="18" y="30" width="6" height="5" rx="1" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="29" y="30" width="6" height="5" rx="1" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="40" y="30" width="6" height="5" rx="1" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="18" y="38" width="6" height="5" rx="1" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="40" y="38" width="6" height="5" rx="1" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M27 53V41h10v12" fill="#C8102E" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M9 53h46" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-beauty-salons',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="14" r="7" fill="#4A3F8C" stroke="#1E293B" strokeWidth="2" />
        <path d="M18 32c0-10 6-15 14-15s14 5 14 15v5c0 9-6 15-14 15s-14-6-14-15v-5z" fill="#FFEDD5" stroke="#1E293B" strokeWidth="2" />
        <path d="M18 31c2-8 9-11 14-11s12 3 14 11c-4-4-9-6-14-6s-10 2-14 6z" fill="#4A3F8C" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="23" cy="17" r="2.5" fill="#F472B6" stroke="#1E293B" strokeWidth="1.3" />
        <circle cx="27.5" cy="14.5" r="2.2" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.3" />
        <path d="M24 35c1.5 1.5 3.5 1.5 5 0M35 35c1.5 1.5 3.5 1.5 5 0" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M28 43c2.5 2 5.5 2 8 0" stroke="#C8102E" strokeWidth="2" strokeLinecap="round" />
        <circle cx="23" cy="39" r="2.2" fill="#FDA4AF" opacity="0.7" />
        <circle cx="41" cy="39" r="2.2" fill="#FDA4AF" opacity="0.7" />
      </svg>
    ),
  },
  {
    catId: 'cat-garden-landscapers',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M46 16h10l-2-8h-6l-2 8z" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M51 16v34M46 50h10" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        <rect x="13" y="21" width="26" height="17" rx="4" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" />
        <rect x="10" y="33" width="32" height="12" rx="3" fill="#0F3C78" stroke="#1E293B" strokeWidth="2" />
        <rect x="9" y="31" width="7" height="14" rx="3" fill="#3B82F6" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="36" y="31" width="7" height="14" rx="3" fill="#3B82F6" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M15 45v5M37 45v5" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="21" cy="29" r="1.5" fill="#0F3C78" />
        <circle cx="31" cy="29" r="1.5" fill="#0F3C78" />
      </svg>
    ),
  },
  {
    catId: 'cat-plumb',
    urgent: '24/7',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="21" fill="#EFF6FF" />
        <path d="M13 38h20a6 6 0 0 0 6-6V18h-8v12H13v8z" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <rect x="10" y="29" width="5" height="11" rx="1.5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.8" />
        <rect x="29" y="14" width="12" height="5" rx="1.5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M35 14V9M27 9h16" stroke="#C8102E" strokeWidth="3" strokeLinecap="round" />
        <path d="M47 36c0 4.5-4.5 7.5-4.5 11.5a4.5 4.5 0 0 0 9 0c0-4-4.5-7-4.5-11.5z" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    catId: 'cat-wedding-venues',
    isWedding: true,
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="26" cy="30" r="10" fill="#FEF3C7" fillOpacity="0.6" stroke="#0F3C78" strokeWidth="3" />
        <circle cx="38" cy="30" r="10" fill="#FFE4E6" fillOpacity="0.6" stroke="#C8102E" strokeWidth="3" />
        <path d="M26 14l4 5-4 4-4-4 4-5z" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M17 17l2-3M35 17l-2-3M26 10v2" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-private-tutors',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M18 30v12c4 4 24 4 28 0V30" fill="#34D399" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M8 25l24-11 24 11-24 11L8 25z" fill="#6EE7B7" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="32" cy="25" r="2.2" fill="#0F3C78" />
        <path d="M51 28v13" stroke="#C8102E" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="51" cy="43" r="3" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    catId: 'cat-tool-and-van-hire',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="36" cy="18" r="8" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" />
        <circle cx="36" cy="18" r="2.8" fill="#ffffff" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M36 26v13h5v4h-5v3h-4V26" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M13 42h14l6 3h15a3 3 0 0 1 0 6H29l-9-3h-7v-6z" fill="#FFEDD5" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <rect x="9" y="39" width="7" height="13" rx="2" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    catId: 'cat-private-gps',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <rect x="11" y="21" width="42" height="32" rx="2" fill="#F1F5F9" stroke="#1E293B" strokeWidth="2" />
        <rect x="21" y="11" width="22" height="42" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <rect x="29" y="15" width="6" height="12" rx="1" fill="#C8102E" />
        <rect x="26" y="18" width="12" height="6" rx="1" fill="#C8102E" />
        <rect x="14" y="27" width="4" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.3" />
        <rect x="14" y="36" width="4" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.3" />
        <rect x="46" y="27" width="4" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.3" />
        <rect x="46" y="36" width="4" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.3" />
        <rect x="26" y="31" width="5" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.3" />
        <rect x="33" y="31" width="5" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.3" />
        <path d="M27 53V41h10v12" fill="#0B6E4F" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M8 53h48" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-builders',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M14 53c0-9 5-14 14-14s14 5 14 14" fill="#0F3C78" stroke="#1E293B" strokeWidth="2" />
        <path d="M22 39l6 10 6-10" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.6" />
        <circle cx="28" cy="27" r="9" fill="#FFEDD5" stroke="#1E293B" strokeWidth="2" />
        <path d="M18 24a10 10 0 0 1 20 0H18z" fill="#FBBF24" stroke="#1E293B" strokeWidth="2" />
        <path d="M15 24h26" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="37" y="25" width="16" height="22" rx="2" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M41 31h8M41 36h8M41 41h5" stroke="#C8102E" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-vets-and-pet-care',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M14 28l18-14 18 14v24H14V28z" fill="#DBEAFE" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M9 30L32 11l23 19" stroke="#0F3C78" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24 52V37a8 8 0 0 1 16 0v15" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="32" cy="43" r="3.2" fill="#C8102E" />
        <circle cx="27" cy="39" r="1.7" fill="#C8102E" />
        <circle cx="32" cy="37" r="1.7" fill="#C8102E" />
        <circle cx="37" cy="39" r="1.7" fill="#C8102E" />
      </svg>
    ),
  },
  {
    catId: 'cat-student-lets',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M14 14v39M50 14v39M14 30h36M14 47h36" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="17" y="23" width="30" height="7" rx="1.5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.7" />
        <rect x="17" y="40" width="30" height="7" rx="1.5" fill="#FCA5A5" stroke="#1E293B" strokeWidth="1.7" />
        <rect x="18" y="18" width="9" height="5" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
        <rect x="18" y="35" width="9" height="5" rx="2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M40 20v32M46 20v32M40 27h6M40 35h6M40 43h6" stroke="#0F3C78" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-estate-agents',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M11 53c0-8 4-13 12-13s12 5 12 13" fill="#0F3C78" stroke="#1E293B" strokeWidth="2" />
        <path d="M20 40l3 8 3-8" fill="#FFFFFF" />
        <path d="M22 40l1 9 1-9" fill="#C8102E" />
        <circle cx="23" cy="28" r="8" fill="#FFEDD5" stroke="#1E293B" strokeWidth="2" />
        <path d="M16 25c2-5 12-5 14 0" fill="#475569" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M35 31l11-9 11 9v22H35V31z" fill="#FEE2E2" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M33 32l13-11 13 11" stroke="#C8102E" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="43" y="40" width="6" height="13" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.6" />
        <rect x="40" y="32" width="5" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.4" />
        <rect x="47" y="32" width="5" height="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    catId: 'cat-dentists',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M22 14c-6 0-11 5-11 12 0 8 4 13 5 22 1 4 5 5 7 1l4-9c2-3 8-3 10 0l4 9c2 4 6 3 7-1 1-9 5-14 5-22 0-7-5-12-11-12-4 0-7 2-10 2s-6-2-10-2z" fill="#F0F9FF" stroke="#1E293B" strokeWidth="2" />
        <path d="M18 22c0-3 2-5 5-5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        <circle cx="46" cy="24" r="10" fill="#0F3C78" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M46 19v10M41 24h10" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-gyms-and-leisure-centres',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M11 21h42" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="11" y="14" width="5" height="14" rx="1.5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.6" />
        <rect x="48" y="14" width="5" height="14" rx="1.5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.6" />
        <rect x="17" y="16" width="3" height="10" rx="1" fill="#C8102E" stroke="#1E293B" strokeWidth="1.4" />
        <rect x="44" y="16" width="3" height="10" rx="1" fill="#C8102E" stroke="#1E293B" strokeWidth="1.4" />
        <circle cx="32" cy="29" r="5" fill="#FFEDD5" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M22 21l4 14h12l4-14" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="26" y="35" width="12" height="11" rx="2" fill="#10B981" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M28 46v7M36 46v7" stroke="#0F3C78" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    catId: 'cat-mortgage-brokers',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M24 14h14l-3 8H27l-3-8z" fill="#34D399" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M26 22c-8 4-12 13-12 22 0 6 5 9 17 9s17-3 17-9c0-9-4-18-12-22H26z" fill="#34D399" stroke="#1E293B" strokeWidth="2" />
        <rect x="24" y="20" width="14" height="4" rx="2" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.6" />
        <circle cx="31" cy="38" r="10" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M35 33a4 4 0 0 0-7 2v8m-2-4h7m-7 4h9" stroke="#0F3C78" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="47" cy="49" rx="7" ry="3.5" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.6" />
        <ellipse cx="47" cy="44" rx="7" ry="3.5" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.6" />
        <ellipse cx="47" cy="39" rx="7" ry="3.5" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    catId: 'cat-event-planners',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <path d="M13 13v39M51 13v39" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M13 17c12 5 26 5 38 0" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M13 33c12 5 26 5 38 0" stroke="#1E293B" strokeWidth="1.8" />
        <polygon points="15,18 22,19 18,28" fill="#C8102E" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="24,19 31,20 27,29" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="33,20 40,19 37,29" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="42,19 49,18 46,28" fill="#10B981" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="15,34 22,35 18,44" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="24,35 31,36 27,45" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="33,36 40,35 37,45" fill="#C8102E" stroke="#1E293B" strokeWidth="1.4" />
        <polygon points="42,35 49,34 46,44" fill="#60A5FA" stroke="#1E293B" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    catId: 'cat-driving-schools',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <rect x="20" y="10" width="26" height="17" rx="2.5" fill="#EFF6FF" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="27" cy="18" r="3" fill="#0F3C78" />
        <path d="M33 16h9M33 21h6" stroke="#C8102E" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M13 36l5-8h28l5 8v10H13V36z" fill="#3B82F6" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M20 35l3-5h18l3 5H20z" fill="#DBEAFE" stroke="#1E293B" strokeWidth="1.5" />
        <circle cx="19" cy="42" r="2" fill="#FBBF24" />
        <circle cx="45" cy="42" r="2" fill="#FBBF24" />
        <circle cx="20" cy="48" r="4.5" fill="#1E293B" />
        <circle cx="20" cy="48" r="2" fill="#CBD5E1" />
        <circle cx="44" cy="48" r="4.5" fill="#1E293B" />
        <circle cx="44" cy="48" r="2" fill="#CBD5E1" />
      </svg>
    ),
  },
  {
    catId: 'cat-home-removals',
    svg: (
      <svg viewBox="0 0 64 64" fill="none">
        <rect x="9" y="19" width="29" height="24" rx="2.5" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
        <rect x="14" y="25" width="10" height="10" fill="#F59E0B" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M19 25v4" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M38 25h10l7 7v11H38V25z" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path d="M41 28h6l4 5H41v-5z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
        <circle cx="19" cy="44" r="5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="19" cy="44" r="2" fill="#FFFFFF" />
        <circle cx="47" cy="44" r="5" fill="#0F3C78" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="47" cy="44" r="2" fill="#FFFFFF" />
      </svg>
    ),
  },
];

const ART = Object.fromEntries(ART_LIST.map((a) => [a.catId, a]));

const MORE_ART = (
  <svg viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="22" fill="#0F3C78" />
    <path d="M22 24h20M22 32h20M22 40h20" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

// Icon for a category added by admin without a drawing: its emoji, or a tag
function FallbackArt({ cat }) {
  return (
    <svg viewBox="0 0 64 64" fill="none">
      <circle cx="32" cy="32" r="22" fill="#E0E7FF" stroke="#1E293B" strokeWidth="2" />
      {cat.icon && /\p{Extended_Pictographic}/u.test(cat.icon) ? (
        <text x="32" y="41" textAnchor="middle" fontSize="24">
          {cat.icon}
        </text>
      ) : (
        <text x="32" y="40" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0F3C78">
          {cat.name.slice(0, 1).toUpperCase()}
        </text>
      )}
    </svg>
  );
}

function Tile({ art, label, urgent, isWedding, isMore }) {
  return (
    <>
      <span className={`lw-cat-box ${isWedding ? 'is-wedding' : ''} ${isMore ? 'is-more' : ''}`} aria-hidden={isMore ? 'true' : undefined}>
        {art}
        {isWedding && <span className="lw-wedding-ribbon">WEDDING</span>}
      </span>
      <span className="lw-cat-label">
        {label}
        {urgent && (
          <>
            <br />
            <span className="lw-urgent-pill">{urgent}</span>
          </>
        )}
      </span>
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
            <Tile art={art?.svg || <FallbackArt cat={cat} />} label={homeLabelOf(cat)} urgent={art?.urgent} isWedding={art?.isWedding} />
          </Link>
        );
      })}
      <button type="button" className="lw-cat-item" onClick={onAllCategoriesClick}>
        <Tile art={MORE_ART} label="All Categories" isMore />
      </button>
    </section>
  );
}
