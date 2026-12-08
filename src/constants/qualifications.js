// Qualification grades and trade registrations (spec 4.1 / 4.3 stage 2).
// A certification's `gradeLevel` is one of GRADE_LEVELS' ids; `rank` orders
// them so search can ask for "this level or higher".

export const GRADE_LEVELS = [
  { id: 'nvq1', label: 'NVQ Level 1', rank: 1, family: 'nvq' },
  { id: 'nvq2', label: 'NVQ Level 2', rank: 2, family: 'nvq' },
  { id: 'nvq3', label: 'NVQ Level 3', rank: 3, family: 'nvq' },
  { id: 'nvq4', label: 'NVQ Level 4', rank: 4, family: 'nvq' },
  { id: 'cg-pass', label: 'City & Guilds Pass', rank: 2, family: 'college' },
  { id: 'cg-merit', label: 'City & Guilds Merit', rank: 3, family: 'college' },
  { id: 'cg-distinction', label: 'City & Guilds Distinction', rank: 4, family: 'college' },
  { id: 'registration', label: 'Registration / licence', rank: 0, family: 'registration' },
  { id: 'award', label: 'Industry award', rank: 0, family: 'award' },
];

export const gradeById = (id) => GRADE_LEVELS.find((g) => g.id === id) || null;
export const gradeLabel = (id) => gradeById(id)?.label || id || '';

/** Options for the customer "Minimum certification" filter. `test` gets the trader's verified certifications. */
export const MIN_CERT_OPTIONS = [
  { value: 'any', label: 'Any', test: () => true },
  { value: 'nvq2', label: 'NVQ Level 2 or higher', test: (certs) => certs.some((c) => gradeById(c.gradeLevel)?.family === 'nvq' && gradeById(c.gradeLevel).rank >= 2) },
  { value: 'nvq3', label: 'NVQ Level 3 or higher', test: (certs) => certs.some((c) => gradeById(c.gradeLevel)?.family === 'nvq' && gradeById(c.gradeLevel).rank >= 3) },
  { value: 'nvq4', label: 'NVQ Level 4', test: (certs) => certs.some((c) => c.gradeLevel === 'nvq4') },
  { value: 'cg-merit', label: 'City & Guilds Merit or higher', test: (certs) => certs.some((c) => ['cg-merit', 'cg-distinction'].includes(c.gradeLevel)) },
  { value: 'cg-distinction', label: 'City & Guilds Distinction', test: (certs) => certs.some((c) => c.gradeLevel === 'cg-distinction') },
];

/** Registrations customers can require. `match` runs against the certification title and the legacy `cert` field. */
export const REGISTRATIONS = [
  { id: 'gas-safe', label: 'Gas Safe Registered', match: /gas\s*safe/i },
  { id: 'niceic', label: 'NICEIC Approved', match: /niceic/i },
  { id: 'ecs-jib', label: 'ECS / JIB card', match: /\b(ecs|jib)\b/i },
  { id: 'fmb', label: 'Federation of Master Builders', match: /\bfmb\b|master builders/i },
  { id: 'mla', label: 'Master Locksmiths (MLA)', match: /\bmla\b|master locksmith/i },
  { id: 'safecontractor', label: 'SafeContractor', match: /safecontractor/i },
];

/** Only certifications our team has approved count in search and ranking */
export const verifiedCerts = (trader) => (trader?.certifications || []).filter((c) => c.status === 'approved');

/** Highest verified grade rank (0 when none), used by the recommendation score */
export const topGradeRank = (trader) => verifiedCerts(trader).reduce((m, c) => Math.max(m, gradeById(c.gradeLevel)?.rank || 0), 0);

/** Short label of the best verified grade, e.g. "Level 3 Certified" */
export const topGradeLabel = (trader) => {
  const best = verifiedCerts(trader)
    .map((c) => gradeById(c.gradeLevel))
    .filter((g) => g && g.rank > 0)
    .sort((a, b) => b.rank - a.rank)[0];
  if (!best) return '';
  return best.family === 'nvq' ? `Level ${best.rank} Certified` : best.label;
};

export const hasRegistration = (trader, id) => {
  const reg = REGISTRATIONS.find((r) => r.id === id);
  if (!reg) return false;
  return verifiedCerts(trader).some((c) => reg.match.test(c.title)) || reg.match.test(trader?.cert || '');
};

/** Nationalities that need no visa or eVisa share code to work in the UK */
export const NO_VISA_NATIONALITIES = ['British', 'Irish'];
export const needsRightToWork = (nationality) => !!nationality && !NO_VISA_NATIONALITIES.includes(nationality);
export const NATIONALITY_OPTIONS = ['British', 'Irish', 'Polish', 'Romanian', 'Spanish', 'Indian', 'Pakistani', 'Bangladeshi', 'Nigerian', 'Other'];

export const ID_DOC_TYPES = ['UK passport', 'Driving licence', 'National ID card', 'Non-UK passport'];
export const ADDRESS_DOC_TYPES = ['Utility bill', 'Council tax statement', 'Bank statement'];
export const ADDRESS_MAX_AGE_DAYS = 90;
export const VISA_WARN_DAYS = 30;
