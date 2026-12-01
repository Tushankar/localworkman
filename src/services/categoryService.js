// Read helpers over the admin-managed taxonomy (state.categoryGroups + state.categories).
// Every screen that lists, picks or searches categories goes through these, so an
// admin change (rename, hide, regroup, reorder) shows up everywhere at once.

const bySort = (a, b) => (a.sort ?? 999) - (b.sort ?? 999) || a.name.localeCompare(b.name);

export const sortedGroups = (state, { activeOnly = false } = {}) =>
  [...(state.categoryGroups || [])].filter((g) => !activeOnly || g.active !== false).sort(bySort);

const groupActive = (state, groupId) => (state.categoryGroups || []).find((g) => g.id === groupId)?.active !== false;

/** A category customers can search and traders can pick: it and its group are both on. */
export const isCategoryLive = (state, cat) => cat.active !== false && groupActive(state, cat.groupId);

/** Live categories in admin order: group order first, then category order within the group. */
export const liveCategories = (state) => {
  const groupRank = new Map(sortedGroups(state).map((g, i) => [g.id, i]));
  return (state.categories || [])
    .filter((c) => isCategoryLive(state, c))
    .sort((a, b) => (groupRank.get(a.groupId) ?? 999) - (groupRank.get(b.groupId) ?? 999) || bySort(a, b));
};

/** [{ group, categories }] in admin sort order. Empty groups are dropped. */
export const groupCategories = (state, categories = liveCategories(state)) => {
  const groups = sortedGroups(state);
  const known = new Set(groups.map((g) => g.id));
  const out = groups.map((group) => ({ group, categories: categories.filter((c) => c.groupId === group.id).sort(bySort) }));
  const orphans = categories.filter((c) => !known.has(c.groupId));
  if (orphans.length) out.push({ group: { id: '_other', name: 'Other' }, categories: orphans.sort(bySort) });
  return out.filter((x) => x.categories.length);
};

export const findCategory = (state, id) => (state.categories || []).find((c) => c.id === id) || null;

export const traderCategories = (state, trader) =>
  (trader?.categoryIds || []).map((id) => findCategory(state, id)).filter(Boolean);

/** Primary category name for display; falls back to the stored label. */
export const traderCategoryLabel = (state, trader) => traderCategories(state, trader)[0]?.name || trader?.category || '';

/**
 * Everything a search term can match for a trader: business name, bio, its
 * categories, their sub-services and group names. Hidden categories do not count.
 */
export const traderSearchText = (state, trader) => {
  const cats = traderCategories(state, trader).filter((c) => isCategoryLive(state, c));
  const groupNames = cats.map((c) => (state.categoryGroups || []).find((g) => g.id === c.groupId)?.name || '');
  // The stored label only counts for older traders with no category ids
  const legacy = trader.categoryIds?.length ? [] : [trader.category];
  return [trader.name, trader.bio, trader.cert, ...legacy, ...cats.map((c) => c.name), ...cats.flatMap((c) => c.subServices || []), ...groupNames]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
};

// Words too common to decide a match on their own ("Gas Safe Plumbers" should match on "plumber")
const STOP = new Set(['and', 'the', 'for', 'near', 'me', 'in', 'of', 'a', 'uk', 'local', 'services', 'service']);
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '');

/** True when every meaningful word of the term appears (singular or plural) in the trader's text. */
export const traderMatchesTerm = (state, trader, term) => {
  const words = String(term || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return true;
  const text = traderSearchText(state, trader);
  return words.every((w) => text.includes(stem(w)));
};

/** Categories in the homepage icon grid: live, featured, in homepage order. */
export const homepageCategories = (state) =>
  liveCategories(state)
    .filter((c) => c.featured)
    .sort((a, b) => (a.homeSort ?? 9999) - (b.homeSort ?? 9999) || a.name.localeCompare(b.name));

/** Short label for tight spots (homepage grid); falls back to the category name. */
export const homeLabelOf = (cat) => cat.homeLabel?.trim() || cat.name;
