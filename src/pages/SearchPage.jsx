import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import { ListIcon, PinIcon, SlidersIcon, XIcon } from '../components/Icons';
import SearchFiltersSidebar from '../components/search/SearchFiltersSidebar';
import SearchMapRail from '../components/search/SearchMapRail';
import SearchMapWorkspace from '../components/search/SearchMapWorkspace';
import SearchResultCard from '../components/search/SearchResultCard';
import {
  ACCREDITATIONS,
  DEFAULT_RADIUS,
  FAST_REPLY_MINS,
  RADIUS_MAX,
  SORT_NOTES,
  matchesAccreditation,
  nextRadiusPreset,
  parseCalloutNumber,
} from '../components/search/searchUtils';
import { ROUTES, searchPath } from '../constants/routes';
import { useMarketplace } from '../hooks/useMarketplace';
import PublicInnerLayout from '../layouts/PublicInnerLayout';
import { useStickyColumns } from '../portal/useStickyColumns';
import { computeAIScore } from '../services/aiMatchService';
import { traderMatchesTerm } from '../services/categoryService';
import { detectNearestUKHub } from '../utils/geolocation';

// The map column beside the list only fits when the page is wide enough
const RAIL_QUERY = '(min-width: 1320px)';

function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, setCity, setRadius, showToast, t } = useMarketplace();
  const typeParam = searchParams.get('type');
  const accountType =
    typeParam === 'sole_trader' || typeParam === 'company' ? typeParam : 'all';

  const setAccountType = useCallback(
    (value) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === 'all') next.delete('type');
          else next.set('type', value);
          return next;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  const [queryTerm, setQueryTerm] = useState(searchParams.get('q') || '');
  const [viewMode, setViewMode] = useState(
    searchParams.get('view') === 'map' ? 'map' : 'list'
  );
  const [sortMode, setSortMode] = useState('recommended');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [accreditations, setAccreditations] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [fastReply, setFastReply] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // null = no card open; undefined = default to the first result
  const [selectedPin, setSelectedPin] = useState(undefined);
  const wide = useMediaQuery(RAIL_QUERY);
  const layoutRef = useRef(null);

  useEffect(() => {
    const paramCity = searchParams.get('city');
    const paramRad = searchParams.get('radius');
    const paramQ = searchParams.get('q');
    if (paramCity) setCity(paramCity);
    if (paramRad) setRadius(Number(paramRad) || 10);
    if (paramQ !== null) setQueryTerm(paramQ);
  }, [searchParams, setCity, setRadius]);

  const rad = Number(state.radius) || 10;

  const locationOptions = useMemo(() => {
    const exists = state.ukLocations.some((l) => l.city === state.city);
    if (exists || !state.city) return state.ukLocations;
    const prefixMatch = state.ukLocations.find((l) =>
      l.city.toLowerCase().startsWith(String(state.city).trim().toLowerCase())
    );
    return [
      {
        city: state.city,
        tag: 'Selected hub',
        lat: prefixMatch?.lat,
        lng: prefixMatch?.lng,
      },
      ...state.ukLocations,
    ];
  }, [state.ukLocations, state.city]);

  const inRadius = useMemo(
    () => state.traders.filter((t) => t.distance <= rad),
    [state.traders, rad]
  );

  const accreditationCounts = useMemo(() => {
    const counts = {};
    ACCREDITATIONS.forEach((a) => {
      counts[a.id] = inRadius.filter((tr) => a.match.test(tr.cert || '')).length;
    });
    return counts;
  }, [inRadius]);

  const { list, usedFallback } = useMemo(() => {
    const kw = queryTerm.trim().toLowerCase();
    const filtered = inRadius
      .filter((tr) => !verifiedOnly || tr.verified)
      .filter((tr) => matchesAccreditation(tr, accreditations))
      .filter((tr) => !minRating || (tr.reviews > 0 && tr.rating >= minRating))
      .filter((tr) => !fastReply || tr.avgReplyMins <= FAST_REPLY_MINS)
      .filter((tr) => accountType === 'all' || tr.accountType === accountType);

    // Matches the trader's admin-managed categories, their sub-services and group
    // names, so homepage and footer links ("Gas Safe Plumbers") find real traders
    const exactList = filtered.filter((tr) => !kw || traderMatchesTerm(state, tr, kw));

    const fallback = Boolean(kw) && exactList.length === 0 && filtered.length > 0;
    const baseList = fallback ? filtered : exactList;

    const ranked = baseList.map((tr) => ({
      ...tr,
      rankScore: computeAIScore(tr, rad, queryTerm).pct,
    }));

    if (sortMode === 'recommended') ranked.sort((a, b) => b.rankScore - a.rankScore);
    else if (sortMode === 'distance') ranked.sort((a, b) => a.distance - b.distance);
    else if (sortMode === 'callout') {
      ranked.sort((a, b) => parseCalloutNumber(a.callout) - parseCalloutNumber(b.callout));
    } else {
      ranked.sort((a, b) => b.rating - a.rating);
    }

    return { list: ranked, usedFallback: fallback };
  }, [state, inRadius, rad, verifiedOnly, accreditations, minRating, fastReply, queryTerm, sortMode, accountType]);

  const selectedTrader =
    selectedPin === null ? null : list.find((tr) => tr.id === selectedPin) || list[0] || null;

  const openMap = useCallback((traderId) => {
    if (traderId) setSelectedPin(traderId);
    setViewMode('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showRail = wide && viewMode === 'list' && list.length > 0;
  useStickyColumns(layoutRef, `${viewMode}-${list.length}-${showRail}`, '.lw-header');

  const toggleAccreditation = useCallback(
    (id) =>
      setAccreditations((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      ),
    []
  );

  const activeFilters = useMemo(
    () =>
      [
        queryTerm.trim() && {
          key: 'q',
          label: `“${queryTerm.trim()}”`,
          clear: () => setQueryTerm(''),
        },
        ...accreditations.map((id) => ({
          key: `acc-${id}`,
          label: ACCREDITATIONS.find((a) => a.id === id)?.label || id,
          clear: () => toggleAccreditation(id),
        })),
        minRating > 0 && {
          key: 'rating',
          label: `${minRating}+ rating`,
          clear: () => setMinRating(0),
        },
        verifiedOnly && {
          key: 'verified',
          label: 'Verified only',
          clear: () => setVerifiedOnly(false),
        },
        accountType !== 'all' && {
          key: 'type',
          label: t(
            accountType === 'company'
              ? 'customer.filter.companies'
              : 'customer.filter.soleTraders'
          ),
          clear: () => setAccountType('all'),
        },
        fastReply && {
          key: 'reply',
          label: `Replies within ${FAST_REPLY_MINS} mins`,
          clear: () => setFastReply(false),
        },
      ].filter(Boolean),
    [queryTerm, accreditations, minRating, verifiedOnly, accountType, fastReply, t, toggleAccreditation, setAccountType]
  );

  const resetFilters = () => {
    setQueryTerm('');
    setAccreditations([]);
    setMinRating(0);
    setVerifiedOnly(false);
    setFastReply(false);
    setAccountType('all');
    setRadius(DEFAULT_RADIUS);
  };

  const canReset = activeFilters.length > 0 || rad !== DEFAULT_RADIUS;
  const resultNoun = list.length === 1 ? 'tradesperson' : 'tradespeople';

  const handleDetectGps = () => {
    detectNearestUKHub(
      state.ukLocations,
      (city) => {
        setCity(city);
        showToast(`GPS matched ${city}`);
      },
      (fallbackCity, msg) => {
        setCity(fallbackCity);
        showToast(msg);
      }
    );
  };

__RENDER__
