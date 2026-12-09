// v2.0 enterprise seed data (Kyptronix spec v2): certifications, verification
// packets, staff RBAC, company rosters, work assignments, community channels,
// review mediation rooms and versioned AI policies. Applied on top of the base
// seed by createDefaultState, and merged into older saved demo data by
// storageService (ENTERPRISE_SCHEMA).

import { isoAgo, isoAhead } from '../utils/time';
import { defaultNotificationPrefs } from './notificationChannels';
import { DEFAULT_STAFF_ROLES, SUPER_ADMIN_ROLE_ID } from './rbac';

export const ENTERPRISE_SCHEMA = 2;

const cert = (id, title, issuingCollege, gradeLevel, fileName, status = 'approved', awardedOn = '2019-07-01') => ({
  id,
  title,
  issuingCollege,
  gradeLevel,
  fileName,
  status,
  awardedOn,
});

/** Verified qualifications per seeded trader (spec 4.3 stage 2) */
export const TRADER_CERTS = {
  t1: [
    cert('c1', 'Gas Safe Register — domestic gas', 'Gas Safe Register', 'registration', 'gas-safe-594812.pdf'),
    cert('c2', 'NVQ Level 3 Plumbing & Heating', 'City of Westminster College', 'nvq3', 'nvq3-plumbing.pdf'),
    cert('c3', 'City & Guilds 6035 Plumbing', 'City & Guilds', 'cg-distinction', 'cg-6035.pdf'),
  ],
  t2: [
    cert('c1', 'NICEIC Approved Contractor', 'NICEIC', 'registration', 'niceic-e74920.pdf'),
    cert('c2', 'ECS Gold Card (JIB Approved Electrician)', 'JIB', 'registration', 'ecs-gold.pdf'),
    cert('c3', 'NVQ Level 3 Electrotechnical Services', 'Hackney Community College', 'nvq3', 'nvq3-electro.pdf'),
  ],
  t3: [
    cert('c1', 'Gas Safe Register — boilers', 'Gas Safe Register', 'registration', 'gas-safe-612044.pdf'),
    cert('c2', 'NVQ Level 2 Heating & Ventilating', 'Barnet & Southgate College', 'nvq2', 'nvq2-hvac.pdf'),
    cert('c3', 'City & Guilds 2079 F-Gas', 'City & Guilds', 'cg-merit', 'cg-2079.pdf'),
  ],
  t4: [
    cert('c1', 'FMB Master Builder membership', 'Federation of Master Builders', 'registration', 'fmb-3319.pdf'),
    cert('c2', 'NVQ Level 4 Construction Site Supervision', 'Building Crafts College', 'nvq4', 'nvq4-site.pdf'),
    cert('c3', 'Heritage Joinery Award 2024', 'Worshipful Company of Carpenters', 'award', 'joinery-award.pdf'),
  ],
  t5: [
    cert('c1', 'MLA Approved Locksmith', 'Master Locksmiths Association', 'registration', 'mla-cert.pdf', 'pending'),
    cert('c2', 'City & Guilds Locksmithing', 'City & Guilds', 'cg-pass', 'cg-locks.pdf', 'pending'),
  ],
  t6: [
    cert('c1', 'SafeContractor accreditation', 'Alcumus SafeContractor', 'registration', 'safecontractor.pdf'),
    cert('c2', 'NVQ Level 2 Multi-Trade Maintenance', 'Croydon College', 'nvq2', 'nvq2-maint.pdf'),
  ],
};

/** Admin-promoted placement (W5 boost) */
export const TRADER_BOOST = { t3: true };

const card = (last4, brand = 'Visa', exp = '08/28') => ({ brand, last4, exp });
const subInvoices = (count, amount) =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    d.setDate(1);
    return { id: `in_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}x`, date: d.toISOString(), amount, vat: Math.round((amount / 6) * 100) / 100, status: 'paid' };
  });

export const EXTRA_USERS = () => [
  // Platform staff (spec 4.8): department heads report to the Super Admin
  { id: 'u-a2', role: 'admin', adminRoleId: 'role-accountant', reportsTo: 'u-a1', departmentHead: true, name: 'Neha Patel', email: 'accounts@localworkman.co.uk', password: 'admin1234', phone: '', status: 'active', joined: isoAgo({ days: 380 }), warnings: 0 },
  { id: 'u-a3', role: 'admin', adminRoleId: 'role-operations', reportsTo: 'u-a1', departmentHead: true, name: 'Callum Reid', email: 'ops@localworkman.co.uk', password: 'admin1234', phone: '', status: 'active', joined: isoAgo({ days: 360 }), warnings: 0 },
  { id: 'u-a6', role: 'admin', adminRoleId: 'role-operations', reportsTo: 'u-a3', name: 'Zara Ahmed', email: 'verification@localworkman.co.uk', password: 'admin1234', phone: '', status: 'active', joined: isoAgo({ days: 90 }), warnings: 0 },
  { id: 'u-a4', role: 'admin', adminRoleId: 'role-sales', reportsTo: 'u-a1', departmentHead: true, name: 'Sophie Turner', email: 'sales@localworkman.co.uk', password: 'admin1234', phone: '', status: 'active', joined: isoAgo({ days: 300 }), warnings: 0 },
  { id: 'u-a5', role: 'admin', adminRoleId: 'role-marketing', reportsTo: 'u-a1', departmentHead: true, name: 'Daniel Moss', email: 'marketing@localworkman.co.uk', password: 'admin1234', phone: '', status: 'active', joined: isoAgo({ days: 260 }), warnings: 0 },
  // Individual provider hired onto the Thames & Co. roster (spec 4.4.1)
  { id: 'u-t7', role: 'trader', traderId: 't7', teamRole: 'owner', name: 'Marta Kowalczyk', email: 'marta@demo.co.uk', password: 'demo1234', phone: '+44 7700 900318', status: 'active', joined: isoAgo({ days: 170 }), warnings: 0 },
  // Company awaiting Level 2 manual review
  { id: 'u-t8', role: 'trader', traderId: 't8', teamRole: 'owner', name: 'Ben Carter', email: 'northside@demo.co.uk', password: 'demo1234', phone: '+44 7700 900944', status: 'active', joined: isoAgo({ days: 3 }), warnings: 0 },
];

export const EXTRA_TRADERS = () => [
  {
    id: 't7',
    ownerId: 'u-t7',
    accountType: 'sole_trader',
    company: null,
    invites: [],
    name: 'MK Plumbing & Heating',
    category: 'Plumbers & Heating',
    categoryIds: ['cat-plumb', 'cat-boiler'],
    area: 'Kilburn, NW6',
    postcodes: ['NW6', 'NW2', 'NW10'],
    cert: 'Gas Safe #701338',
    insurance: '£2M Public Liability (Simply Business)',
    rating: 4.88,
    reviews: 42,
    nlp: 88,
    avgReplyMins: 8,
    reliability: 99,
    distance: 1.1,
    callout: '£55',
    phone: '+44 7700 900318',
    verified: true,
    kyc: 'verified',
    suspended: false,
    radius: 12,
    x: 38,
    y: 30,
    bio: 'Gas Safe sole trader covering Kilburn and West Hampstead. Boiler repairs, power flushing and bathroom plumbing. Available for sub-contract work.',
    services: [
      { name: 'Boiler repair (first hour)', price: 70 },
      { name: 'Power flush (up to 10 radiators)', price: 380 },
    ],
    documents: [
      { id: 'd1', name: 'Polish passport.jpg', type: 'Photo ID', status: 'approved', uploaded: isoAgo({ days: 168 }) },
      { id: 'd2', name: 'eVisa share code check.pdf', type: 'Right to work', status: 'approved', uploaded: isoAgo({ days: 168 }) },
      { id: 'd3', name: 'Octopus Energy bill.pdf', type: 'Proof of address', status: 'approved', uploaded: isoAgo({ days: 168 }) },
      { id: 'd4', name: 'Gas Safe card.jpg', type: 'Trade certification', status: 'approved', uploaded: isoAgo({ days: 168 }) },
      { id: 'd5', name: 'Simply Business PL.pdf', type: 'Insurance', status: 'approved', uploaded: isoAgo({ days: 168 }) },
    ],
    certifications: [
      cert('c1', 'Gas Safe Register — domestic gas', 'Gas Safe Register', 'registration', 'gas-safe-701338.pdf'),
      cert('c2', 'NVQ Level 3 Plumbing & Domestic Heating', 'College of North West London', 'nvq3', 'nvq3-plumb.pdf'),
    ],
    boost: false,
    subscription: { status: 'active', startedOn: isoAgo({ days: 170 }), renewsOn: isoAhead({ days: 18 }), pastDueSince: null, cancelAtPeriodEnd: false, card: card('3184'), invoices: subInvoices(5, 50) },
    reviewReplies: {},
  },
  {
    id: 't8',
    ownerId: 'u-t8',
    accountType: 'company',
    company: { legalName: 'Northside Roofing Ltd', companyNumber: '13502277', vatNumber: 'GB391204417', registeredAddress: '9 Holloway Road, London N7 8JG' },
    invites: [],
    name: 'Northside Roofing',
    category: 'Roofing',
    categoryIds: ['cat-build'],
    area: 'Holloway, N7',
    postcodes: ['N7', 'N19', 'N5'],
    cert: 'NFRC member',
    insurance: '£5M Public Liability (QBE)',
    rating: 0,
    reviews: 0,
    nlp: 75,
    avgReplyMins: 25,
    reliability: 85,
    distance: 3.9,
    callout: '£80',
    phone: '+44 7700 900944',
    verified: false,
    kyc: 'pending',
    suspended: false,
    radius: 20,
    x: 58,
    y: 50,
    bio: 'Flat and pitched roofing, lead work and gutter repairs across North London.',
    services: [{ name: 'Roof inspection', price: 95 }],
    documents: [],
    certifications: [cert('c1', 'NVQ Level 3 Roof Slating & Tiling', 'CITB', 'nvq3', 'nvq3-roofing.pdf', 'pending')],
    boost: false,
    subscription: { status: 'active', startedOn: isoAgo({ days: 3 }), renewsOn: isoAhead({ days: 27 }), pastDueSince: null, cancelAtPeriodEnd: false, card: card('6611'), invoices: subInvoices(1, 120) },
    reviewReplies: {},
  },
];

const packet = (p) => ({
  certifications: [],
  companyDocs: null,
  ukVisaWorkPermit: null,
  attempts: 1,
  ...p,
});

export const SEED_VERIFICATIONS = () => [
  // AI flagged: Dan must re-upload (visa expiring + stale address proof)
  packet({
    id: 'VER-1003',
    subject: 'provider',
    traderId: 't5',
    userId: 'u-t5',
    companyId: null,
    accountType: 'sole_trader',
    person: { name: 'Dan Kowalski', email: 'locks@demo.co.uk', phone: '+44 7700 900511', trade: 'Locksmith' },
    nationality: 'Polish',
    idProof: { docType: 'Non-UK passport', fileName: 'Passport photo page.jpg', nameOnDoc: 'Daniel Kowalski', expiresOn: isoAhead({ days: 900 }).slice(0, 10) },
    ukVisaWorkPermit: { fileName: 'eVisa status.pdf', shareCode: 'W7KX2PQ4M', expiresOn: isoAhead({ days: 21 }).slice(0, 10), workRights: 'self-employed' },
    addressProof: { docType: 'Council tax statement', fileName: 'Council tax bill 2026.pdf', issuedOn: isoAgo({ days: 140 }).slice(0, 10), address: '12 Fortess Road, London NW5 2HB' },
    certifications: [
      { id: 'c1', title: 'MLA Approved Locksmith', issuingCollege: 'Master Locksmiths Association', gradeLevel: 'registration', fileName: 'mla-cert.pdf', status: 'pending', awardedOn: '2021-03-01' },
      { id: 'c2', title: 'City & Guilds Locksmithing', issuingCollege: 'City & Guilds', gradeLevel: 'cg-pass', fileName: 'cg-locks.pdf', status: 'pending', awardedOn: '2018-06-01' },
    ],
    aiScreeningResult: {
      status: 'AI_FLAGGED',
      model: 'GPT-4o Vision (simulated)',
      screenedAt: isoAgo({ days: 2 }),
      flags: [
        { code: 'visa_expiring', field: 'ukVisaWorkPermit', text: 'Visa expiry within 30 days' },
        { code: 'address_stale', field: 'addressProof', text: 'Address proof older than 90 days' },
      ],
      extractedData: { fullName: 'Daniel Kowalski', nationality: 'Polish', idExpiry: isoAhead({ days: 900 }).slice(0, 10), visaExpiry: isoAhead({ days: 21 }).slice(0, 10), workRights: 'Self-employed permitted', addressIssued: isoAgo({ days: 140 }).slice(0, 10), grades: ['MLA registration', 'City & Guilds Pass'] },
    },
    manualReview: { status: 'awaiting_reupload', reviewedBy: null, notes: '', at: null, history: [] },
    submittedAt: isoAgo({ days: 2 }),
    updatedAt: isoAgo({ days: 2 }),
  }),
  // AI passed: company KYB waiting for a verification officer
  packet({
    id: 'VER-1004',
    subject: 'company',
    traderId: 't8',
    userId: 'u-t8',
    companyId: null,
    accountType: 'company',
    person: { name: 'Ben Carter', email: 'northside@demo.co.uk', phone: '+44 7700 900944', trade: 'Roofer' },
    nationality: 'British',
    idProof: { docType: 'UK passport', fileName: 'ben-carter-passport.jpg', nameOnDoc: 'Benjamin Carter', expiresOn: isoAhead({ days: 2100 }).slice(0, 10) },
    addressProof: { docType: 'Bank statement', fileName: 'barclays-statement-nov.pdf', issuedOn: isoAgo({ days: 20 }).slice(0, 10), address: '9 Holloway Road, London N7 8JG' },
    certifications: [{ id: 'c1', title: 'NVQ Level 3 Roof Slating & Tiling', issuingCollege: 'CITB', gradeLevel: 'nvq3', fileName: 'nvq3-roofing.pdf', status: 'pending', awardedOn: '2016-09-01' }],
    companyDocs: {
      legalName: 'Northside Roofing Ltd',
      registrationNo: '13502277',
      vatNumber: 'GB391204417',
      registeredAddress: '9 Holloway Road, London N7 8JG',
      incorporationCert: 'certificate-of-incorporation.pdf',
      vatCert: 'vat-registration.pdf',
      insurance: 'qbe-public-liability.pdf',
      employmentProof: 'companies-house-officers.pdf',
      employmentProofType: 'Companies House officer listing',
    },
    aiScreeningResult: {
      status: 'AI_PASSED',
      model: 'GPT-4o Vision (simulated)',
      screenedAt: isoAgo({ days: 3 }),
      flags: [],
      extractedData: { fullName: 'Benjamin Carter', nationality: 'British', idExpiry: isoAhead({ days: 2100 }).slice(0, 10), addressIssued: isoAgo({ days: 20 }).slice(0, 10), companyName: 'NORTHSIDE ROOFING LTD', companyNumber: '13502277', directorListed: 'CARTER, Benjamin James (Director)', grades: ['NVQ Level 3'] },
    },
    manualReview: { status: 'queued', reviewedBy: null, notes: '', at: null, history: [] },
    submittedAt: isoAgo({ days: 3 }),
    updatedAt: isoAgo({ days: 3 }),
  }),
  // External worker onboarded by Thames & Co. (spec 4.4.2), AI passed
  packet({
    id: 'VER-1005',
    subject: 'external_worker',
    traderId: null,
    userId: null,
    companyId: 't1',
    accountType: 'sole_trader',
    person: { name: 'Kamil Nowak', email: 'kamil.nowak@demo.co.uk', phone: '+44 7700 900725', trade: 'Heating engineer' },
    nationality: 'Polish',
    idProof: { docType: 'Non-UK passport', fileName: 'kamil-passport.jpg', nameOnDoc: 'Kamil Nowak', expiresOn: isoAhead({ days: 1600 }).slice(0, 10) },
    ukVisaWorkPermit: { fileName: 'kamil-evisa.pdf', shareCode: 'R4N8T2LZQ', expiresOn: isoAhead({ days: 700 }).slice(0, 10), workRights: 'employed' },
    addressProof: { docType: 'Utility bill', fileName: 'thames-water-bill.pdf', issuedOn: isoAgo({ days: 35 }).slice(0, 10), address: '22 Kentish Town Road, London NW1 9NX' },
    certifications: [
      { id: 'c1', title: 'Gas Safe Register — domestic gas', issuingCollege: 'Gas Safe Register', gradeLevel: 'registration', fileName: 'kamil-gas-safe.jpg', status: 'pending', awardedOn: '2022-02-01' },
      { id: 'c2', title: 'NVQ Level 2 Plumbing', issuingCollege: 'Westminster Kingsway College', gradeLevel: 'nvq2', fileName: 'kamil-nvq2.pdf', status: 'pending', awardedOn: '2020-07-01' },
    ],
    aiScreeningResult: {
      status: 'AI_PASSED',
      model: 'GPT-4o Vision (simulated)',
      screenedAt: isoAgo({ hours: 20 }),
      flags: [],
      extractedData: { fullName: 'Kamil Nowak', nationality: 'Polish', idExpiry: isoAhead({ days: 1600 }).slice(0, 10), visaExpiry: isoAhead({ days: 700 }).slice(0, 10), workRights: 'Employment permitted', addressIssued: isoAgo({ days: 35 }).slice(0, 10), grades: ['Gas Safe registration', 'NVQ Level 2'] },
    },
    manualReview: { status: 'queued', reviewedBy: null, notes: '', at: null, history: [] },
    submittedAt: isoAgo({ hours: 20 }),
    updatedAt: isoAgo({ hours: 20 }),
  }),
];

export const SEED_ROSTER = () => [
  { id: 'rst-1', companyId: 't1', workerUserId: 'u-t7', workerTraderId: 't7', kind: 'platform', status: 'active', defaultRate: 45, message: 'Overflow boiler work in NW6 and NW2.', invitedBy: 'James Thornton', invitedAt: isoAgo({ days: 60 }), respondedAt: isoAgo({ days: 59 }) },
  { id: 'rst-2', companyId: 't1', workerUserId: 'u-t3', workerTraderId: 't3', kind: 'platform', status: 'invited', defaultRate: 50, message: 'We need a second Gas Safe engineer for landlord certificates in Marylebone.', invitedBy: 'Hannah Thornton', invitedAt: isoAgo({ hours: 6 }), respondedAt: null },
  { id: 'rst-3', companyId: 't1', workerUserId: null, workerTraderId: null, kind: 'external', status: 'pending_verification', verificationId: 'VER-1005', defaultRate: 40, name: 'Kamil Nowak', email: 'kamil.nowak@demo.co.uk', trade: 'Heating engineer', invitedBy: 'James Thornton', invitedAt: isoAgo({ hours: 20 }), respondedAt: null },
];

export const SEED_ASSIGNMENTS = () => [
  { id: 'WA-2001', jobId: 'JOB-4817', companyId: 't1', assignedWorkerId: 'u-t1e', kind: 'team', title: 'Annual boiler service & CP12', address: '41 Regent’s Park Road, Primrose Hill', postcode: 'NW1 8XD', window: 'Friday, 10:00 – 12:00', internalWorkerPrice: 95, status: 'ACCEPTED', note: 'Bring a spare CP12 pad.', assignedBy: 'Hannah Thornton', assignedAt: isoAgo({ days: 3 }), completedAt: null },
  { id: 'WA-2002', jobId: null, companyId: 't1', assignedWorkerId: 'u-t7', kind: 'roster', title: 'Internal work order: void flat radiator flush', address: 'Flat 2, 30 Belsize Road, Kilburn', postcode: 'NW6 4RD', window: 'Tomorrow, 13:00 – 16:00', internalWorkerPrice: 140, status: 'ASSIGNED', note: 'Landlord client. Keys in the key safe, code in the job sheet.', assignedBy: 'James Thornton', assignedAt: isoAgo({ hours: 4 }), completedAt: null },
  { id: 'WA-1998', jobId: null, companyId: 't1', assignedWorkerId: 'u-t7', kind: 'roster', title: 'Internal work order: combi diagnostic (warranty call)', address: '5 Mill Lane, West Hampstead', postcode: 'NW6 1NT', window: 'Last Tuesday', internalWorkerPrice: 85, status: 'COMPLETED', note: '', assignedBy: 'James Thornton', assignedAt: isoAgo({ days: 9 }), completedAt: isoAgo({ days: 7 }) },
];

const cmsg = (senderId, ago, text, files = []) => ({ id: `cm-${Math.random().toString(36).slice(2, 9)}`, senderId, text, files, timestamp: isoAgo(ago) });

export const SEED_CHANNELS = () => [
  {
    id: 'ch-t1-general',
    companyId: 't1',
    channelName: 'general-updates',
    kind: 'channel',
    topic: 'Announcements for everyone at Thames & Co.',
    members: [],
    createdBy: 'u-t1',
    createdAt: isoAgo({ days: 120 }),
    readBy: {},
    messages: [
      cmsg('u-t1', { days: 2 }, 'Welcome Marta to the roster. She covers NW6 and NW2 overflow work from this week.'),
      cmsg('u-t7', { days: 2, hours: -1 }, 'Thanks James, happy to help. I am free most afternoons.'),
      cmsg('u-t1a', { hours: 5 }, 'Reminder: van MOT is booked for Thursday, so please use the pool car that day.'),
    ],
  },
  {
    id: 'ch-t1-field',
    companyId: 't1',
    channelName: 'field-support',
    kind: 'channel',
    topic: 'Site photos, diagnostics and quick questions from the field.',
    members: [],
    createdBy: 'u-t1',
    createdAt: isoAgo({ days: 120 }),
    readBy: {},
    messages: [
      cmsg('u-t1e', { hours: 26 }, 'Worcester 30i at Primrose Hill throwing EA229. Flue looks clear. Anyone seen this on the 2019 model?', [{ name: 'boiler-display-ea229.jpg', size: 184000, type: 'image/jpeg' }]),
      cmsg('u-t1', { hours: 25 }, '@Ryan Cole check the condensate trap first, then the gas valve pressure. Wiring diagram attached.', [{ name: 'worcester-30i-wiring.pdf', size: 912000, type: 'application/pdf' }]),
      cmsg('u-t1e', { hours: 24 }, 'Condensate trap was blocked. Cleared and running fine now.'),
    ],
  },
  {
    id: 'ch-t1-safety',
    companyId: 't1',
    channelName: 'safety-compliance',
    kind: 'channel',
    topic: 'Gas Safe notices, RAMS and incident reports.',
    members: [],
    createdBy: 'u-t1',
    createdAt: isoAgo({ days: 120 }),
    readBy: {},
    messages: [cmsg('u-t1a', { days: 6 }, 'Updated RAMS template for loft work is attached. Please read before any job above ground floor.', [{ name: 'RAMS-loft-v3.pdf', size: 420000, type: 'application/pdf' }])],
  },
  {
    id: 'dm-t1-u-t1-u-t7',
    companyId: 't1',
    channelName: 'dm',
    kind: 'dm',
    topic: '',
    members: ['u-t1', 'u-t7'],
    createdBy: 'u-t1',
    createdAt: isoAgo({ hours: 4 }),
    readBy: {},
    messages: [cmsg('u-t1', { hours: 4 }, 'Marta, I have dispatched the Belsize Road radiator flush to you at £140. Keys are in the key safe.')],
  },
  {
    id: 'ch-t2-general',
    companyId: 't2',
    channelName: 'general-updates',
    kind: 'channel',
    topic: 'Announcements for everyone at SparkRight.',
    members: [],
    createdBy: 'u-t2',
    createdAt: isoAgo({ days: 90 }),
    readBy: {},
    messages: [cmsg('u-t2', { days: 1 }, 'New 18th Edition amendment 3 guidance is in the shared drive.')],
  },
];

export const SEED_MEDIATION_JOB = () => ({
  id: 'JOB-4803',
  assignedTo: null,
  title: 'Garden fence panel replacement',
  category: 'General Maintenance',
  description: 'Four storm-damaged fence panels and one concrete post need replacing.',
  customerId: 'u-c2',
  customer: 'Oliver Bennett',
  traderId: 't6',
  traderName: 'Britannia Home Trades Group',
  postcode: 'NW5 2QE',
  address: '7 Leighton Road, Kentish Town',
  urgency: 'Standard (2–3 days)',
  preferredWindow: 'This week, flexible',
  distance: '6.2 miles',
  stage: 'PAID & CLOSED',
  createdAt: isoAgo({ days: 14 }),
  updatedAt: isoAgo({ days: 1 }),
  reads: { customer: isoAgo({ days: 1 }), trader: isoAgo({ days: 1 }) },
  photos: [],
  proposal: { version: 1, base: 360, parts: 180, total: 540, arrival: 'Wednesday, 08:00', notes: 'Includes removal of old panels and one concrete post.', status: 'LOCKED', counter: null },
  quoteHistory: [
    { version: 1, by: 'trader', type: 'quote', total: 540, at: isoAgo({ days: 13 }) },
    { version: 1, by: 'customer', type: 'accepted', total: 540, at: isoAgo({ days: 13 }) },
  ],
  invoice: { number: 'INV-4803', amount: 540, issuedAt: isoAgo({ days: 4 }), dueAt: isoAhead({ days: 10 }), status: 'PAID' },
  klarna: { option: 'pay30', status: 'PAID', ref: 'KLR-UK-91877', paidAt: isoAgo({ days: 2 }), payoutStatus: 'processing' },
  review: {
    rating: 2,
    text: 'Fence looks fine but they left the old panels and rubble in the garden, and I had to chase twice. Not what was agreed.',
    photos: [],
    at: isoAgo({ days: 1 }),
    technician: null,
    status: 'PENDING_MEDIATION',
    disputeId: 'RVM-1',
  },
  dispute: null,
  messages: [
    { id: 'm-4803a', sender: 'customer', author: 'Oliver Bennett', at: isoAgo({ days: 14 }), text: 'Four storm-damaged fence panels and one concrete post need replacing.', kind: 'text' },
    { id: 'm-4803b', sender: 'trader', author: 'Britannia Home Trades Group', at: isoAgo({ days: 13 }), text: 'Formal proposal v1 sent: £540.00 inc. VAT — arrival Wednesday, 08:00.', kind: 'proposal' },
    { id: 'm-4803c', sender: 'system', author: 'Local Workman', at: isoAgo({ days: 13 }), text: 'Oliver Bennett accepted proposal v1 — £540.00 locked.', kind: 'system' },
    { id: 'm-4803d', sender: 'customer', author: 'Oliver Bennett', at: isoAgo({ days: 4 }), text: 'The old panels are still by the shed. Are you coming back for them?', kind: 'text' },
    { id: 'm-4803e', sender: 'system', author: 'Local Workman', at: isoAgo({ days: 4 }), text: 'Work marked complete. Klarna invoice INV-4803 issued for £540.00.', kind: 'system' },
  ],
  timeline: [
    { at: isoAgo({ days: 14 }), text: 'Job request submitted' },
    { at: isoAgo({ days: 13 }), text: 'Proposal locked — scheduled' },
    { at: isoAgo({ days: 4 }), text: 'Work completed — invoice INV-4803 issued' },
    { at: isoAgo({ days: 2 }), text: 'Paid via Klarna — KLR-UK-91877' },
    { at: isoAgo({ days: 1 }), text: 'Review held for mediation (RVM-1)' },
  ],
});

export const SEED_REVIEW_DISPUTES = () => [
  {
    id: 'RVM-1',
    reviewId: 'JOB-4803',
    jobId: 'JOB-4803',
    customerId: 'u-c2',
    providerId: 't6',
    mediatorId: null,
    aiFlagReason: '2★ rating is at or below the 3★ mediation threshold',
    originalReview: { rating: 2, text: 'Fence looks fine but they left the old panels and rubble in the garden, and I had to chase twice. Not what was agreed.', at: isoAgo({ days: 1 }) },
    status: 'open',
    openedAt: isoAgo({ days: 1 }),
    mediationTranscript: [
      { id: 'mm-1', party: 'system', author: 'AI Moderator', at: isoAgo({ days: 1 }), text: 'Review held before publication: 2★ rating is at or below the 3★ mediation threshold. A platform mediator will join this room. Evidence: chat history, the locked quote and the job timeline.' },
      { id: 'mm-2', party: 'provider', author: 'Grace Okafor', authorId: 'u-t6', at: isoAgo({ hours: 20 }), text: 'Sorry Oliver. Our skip was delayed. We can collect the old panels this Friday at no cost.' },
      { id: 'mm-3', party: 'customer', author: 'Oliver Bennett', authorId: 'u-c2', at: isoAgo({ hours: 18 }), text: 'Friday works if it actually happens this time.' },
    ],
    finalVerdict: null,
    verdictNote: '',
  },
];

const DEFAULT_GUIDELINES = `Local Workman moderation guidelines (v1)

1. Keep contact and payment on the platform until a booking is locked.
2. No abusive, discriminatory or threatening language.
3. Reviews must describe the customer's own job. No reviews for competitors.
4. Portfolio images must show the provider's own work and no faces without consent.

Blocked phrases: cash only, pay me directly, deposit to my account`;

export const SEED_POLICIES = () => [
  {
    id: 'pol-rec-1',
    policyType: 'ai_recommendation_logic',
    version: 1,
    status: 'archived',
    activeRules: { weights: { w1: 20, w2: 35, w3: 15, w4: 20, w5: 10 }, nlRules: '' },
    note: 'Launch weights',
    updatedBy: 'Platform Admin',
    updatedAt: isoAgo({ days: 60 }),
  },
  {
    id: 'pol-rec-2',
    policyType: 'ai_recommendation_logic',
    version: 2,
    status: 'active',
    activeRules: {
      weights: { w1: 25, w2: 30, w3: 15, w4: 20, w5: 10 },
      nlRules: 'Boost Gas Safe +4\nPrefer NVQ Level 3 by 3\n# Winter campaign: heating engineers first\nBoost boiler +2',
    },
    note: 'Certification grade weighted up for the winter heating campaign',
    updatedBy: 'Daniel Moss',
    updatedAt: isoAgo({ days: 6 }),
  },
  {
    id: 'pol-mod-1',
    policyType: 'ai_moderation_guidelines',
    version: 1,
    status: 'active',
    activeRules: { document: DEFAULT_GUIDELINES, fileName: 'moderation-guidelines-v1.md' },
    note: 'Initial guideline document',
    updatedBy: 'Platform Admin',
    updatedAt: isoAgo({ days: 30 }),
  },
];

/** Add every v2 collection and field to a state built from the base seed */
export const applyEnterpriseSeed = (s) => {
  const users = s.users.map((u) => {
    const extra = { notificationPrefs: u.notificationPrefs || defaultNotificationPrefs() };
    if (u.role === 'admin' && !u.adminRoleId) extra.adminRoleId = SUPER_ADMIN_ROLE_ID;
    return { ...u, ...extra };
  });
  const traders = s.traders.map((t) => ({
    ...t,
    certifications: t.certifications || TRADER_CERTS[t.id] || [],
    boost: t.boost ?? !!TRADER_BOOST[t.id],
  }));
  const extraUsers = EXTRA_USERS().map((u) => ({ ...u, notificationPrefs: defaultNotificationPrefs() }));
  return {
    ...s,
    enterpriseSchema: ENTERPRISE_SCHEMA,
    settings: { ...s.settings, plans: { individual: 50, company: 120 }, annualDiscountPct: s.settings?.annualDiscountPct ?? 16 },
    users: [...users, ...extraUsers.filter((u) => !users.some((x) => x.id === u.id))],
    traders: [...traders, ...EXTRA_TRADERS().filter((t) => !traders.some((x) => x.id === t.id))],
    jobs: s.jobs.some((j) => j.id === 'JOB-4803') ? s.jobs : [...s.jobs, SEED_MEDIATION_JOB()],
    staffRoles: s.staffRoles || DEFAULT_STAFF_ROLES,
    verifications: s.verifications || SEED_VERIFICATIONS(),
    rosterLinks: s.rosterLinks || SEED_ROSTER(),
    workAssignments: s.workAssignments || SEED_ASSIGNMENTS(),
    companyChannels: s.companyChannels || SEED_CHANNELS(),
    reviewDisputes: s.reviewDisputes || SEED_REVIEW_DISPUTES(),
    adminPolicies: s.adminPolicies || SEED_POLICIES(),
    counters: { ver: 1006, rdisp: 2, wa: 2003, rst: 4, ch: 10, ...(s.counters || {}) },
  };
};
