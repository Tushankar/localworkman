import { useCallback } from 'react';
import { searchPath } from '../constants/routes';
import { useMarketplace } from './useMarketplace';

/**
 * Builds /search URLs scoped to the visitor's current location and radius, so
 * category and directory links are real hrefs (open in a new tab, shareable).
 *   const toSearch = useSearchPath();
 *   <Link to={toSearch('Plumbers')} />          // term in current city
 *   <Link to={toSearch('', { city: 'Leeds' })} /> // everything in Leeds
 */
export function useSearchPath() {
  const { state } = useMarketplace();
  const { city, radius } = state;
  return useCallback(
    (q, overrides = {}) => searchPath({ q, city, radius, ...overrides }),
    [city, radius]
  );
}
