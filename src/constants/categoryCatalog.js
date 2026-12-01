// Seed taxonomy: groups -> categories -> sub-services.
// Admin edits the live copy in state (Admin > Categories); this file only seeds a
// fresh install and fills in new defaults for saved data (see storageService).
// The eight original trade categories keep their ids because traders, jobs and
// saved quotes reference them.

// v3: homepage label and position (homeLabel, homeSort); featured = shown in the homepage grid
export const CATALOG_VERSION = 3;

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

// [name, 'sub-service|sub-service', { id, icon, homeSort, homeLabel }]
// homeSort puts the category in the homepage icon grid (featured) at that position.
const GROUPS = [
  {
    id: 'grp-home',
    name: 'Home Services',
    icon: 'home',
    items: [
      ['Plumbers & Heating', 'Leak repair|Boiler repair|Radiators|Bathroom fitting', { id: 'cat-plumb', icon: '🔧', homeSort: 50, homeLabel: 'Plumbers' }],
      ['NICEIC Electricians', 'Consumer unit|EICR inspection|Rewire|EV charger', { id: 'cat-elec', icon: '⚡' }],
      ['Boiler Servicing', 'Annual service|CP12 landlord cert|Smart thermostat', { id: 'cat-boiler', icon: '🔥' }],
      ['General Maintenance', 'Handyman|Flat-pack assembly|Painting|Gutters', { id: 'cat-maint', icon: '🛠️' }],
      ['HVAC Engineers', 'Air conditioning|Heat pumps|Ventilation', { id: 'cat-hvac', icon: '❄️' }],
      ['Interior Designers', 'Room design|Kitchen design|Colour consultation'],
      ['Garden Landscapers', 'Garden design|Patios|Turfing|Fencing', { homeSort: 40, homeLabel: 'Home & Garden' }],
      ['Domestic Cleaners', 'Regular cleaning|End of tenancy|Deep clean|Oven cleaning'],
      ['Pest Control', 'Rodents|Wasps nests|Bed bugs'],
    ],
  },
  {
    id: 'grp-build',
    name: 'Building & Trades',
    icon: 'build',
    items: [
      ['Loft Conversions & Trades', 'Loft conversion|Extensions|Sash windows|Joinery', { id: 'cat-build', icon: '🏗️' }],
      ['Carpenters', 'Fitted wardrobes|Doors|Flooring|Decking', { id: 'cat-carp', icon: '🪚' }],
      ['Builders', 'Extensions|Renovations|Structural work|Groundworks', { homeSort: 100, homeLabel: 'Builders' }],
      ['Chartered Architects', 'Planning drawings|Building regs|Design and build'],
      ['Roofers', 'Roof repair|Flat roofs|Chimney work|Guttering'],
      ['Plasterers', 'Skimming|Rendering|Coving'],
      ['Bricklayers', 'Brickwork|Repointing|Garden walls'],
      ['Scaffolding', 'Domestic scaffolding|Commercial scaffolding|Temporary roofs'],
      ['Painters & Decorators', 'Interior painting|Exterior painting|Wallpapering'],
      ['Kitchen Fitters', 'Kitchen fitting|Worktops|Appliance install'],
    ],
  },
  {
    id: 'grp-security',
    name: 'Security',
    icon: 'lock',
    items: [
      ['Emergency Security', 'Emergency locksmith|Lockout|Lock upgrade|Smart locks', { id: 'cat-lock', icon: '🔐' }],
      ['CCTV Installers', 'Home CCTV|Commercial CCTV|Doorbell cameras'],
      ['Intruder Alarms', 'Alarm install|Alarm servicing|Monitored alarms'],
    ],
  },
  {
    id: 'grp-removals',
    name: 'Removals & Logistics',
    icon: 'van',
    items: [
      ['Home Removals', 'House move|Packing service|Furniture storage', { homeSort: 190, homeLabel: 'Removals' }],
      ['Man with a Van', 'Single item|Small move|Waste collection'],
      ['Self Storage Units', 'Short term|Long term|Business storage'],
      ['Courier Services', 'Same day|Next day|Parcel collection'],
      ['Pallet Haulage', 'Single pallet|Full load|Tail lift'],
    ],
  },
  {
    id: 'grp-motoring',
    name: 'Motoring & Garages',
    icon: 'car',
    items: [
      ['MOT Testing Centres', 'MOT test|MOT retest|Pre-MOT check'],
      ['Car Garages & Servicing', 'Full service|Interim service|Diagnostics|Brakes'],
      ['Tyre Fitters', 'Tyre fitting|Mobile tyre fitting|Wheel alignment'],
      ['Motorbike Repair', 'Bike service|Bike MOT|Repairs'],
      ['Driving Schools', 'Manual lessons|Automatic lessons|Intensive courses', { homeSort: 180, homeLabel: 'Driving Schools' }],
      ['Bodywork & Paint', 'Dent repair|Respray|Scratch repair'],
      ['EV Charger Installers', 'Home charger|Workplace charger|OZEV grant'],
      ['Tool & Van Hire', 'Van hire|Tool hire|Plant hire', { homeSort: 80, homeLabel: 'Tool & Van Hire' }],
    ],
  },
  {
    id: 'grp-property',
    name: 'Property & Lettings',
    icon: 'key',
    items: [
      ['Estate Agents', 'Sales valuation|Selling|Buying', { homeSort: 130, homeLabel: 'Estate Agents' }],
      ['Letting Agents', 'Tenant find|Full management|Rent guarantee'],
      ['Chartered Surveyors', 'Homebuyer report|Building survey|Party wall'],
      ['Property Management', 'Block management|Maintenance|Inventory'],
      ['EPC Assessors', 'Domestic EPC|Commercial EPC'],
      ['Student Lets', 'Student houses|Halls|Studios', { homeSort: 120, homeLabel: 'Student Lets' }],
    ],
  },
  {
    id: 'grp-finance',
    name: 'Solicitors & Finance',
    icon: 'scale',
    items: [
      ['Solicitors', 'Family law|Wills and probate|Employment law'],
      ['Chartered Accountants', 'Self assessment|Year-end accounts|Bookkeeping'],
      ['Mortgage Brokers', 'First time buyer|Remortgage|Buy to let', { homeSort: 160, homeLabel: 'Mortgages' }],
      ['Conveyancing', 'Buying|Selling|Remortgage'],
      ['Tax Advisers', 'Personal tax|Business tax|VAT returns'],
      ['Business Insurance', 'Public liability|Professional indemnity|Van insurance'],
    ],
  },
  {
    id: 'grp-health',
    name: 'Health & Medical',
    icon: 'health',
    items: [
      ['Private GPs', 'Same day appointment|Health check|Video consultation', { homeSort: 90, homeLabel: 'GPs & Clinics' }],
      ['Dentists', 'Check-up|Hygienist|Emergency dentist|Invisalign', { homeSort: 140, homeLabel: 'Dentists' }],
      ['Physiotherapists', 'Sports injury|Back pain|Home visits'],
      ['Opticians', 'Eye test|Contact lenses|Glasses'],
      ['Pharmacies', 'Prescriptions|Travel vaccines|Flu jab'],
      ['Chiropodists', 'Nail care|Orthotics|Verruca treatment'],
    ],
  },
  {
    id: 'grp-beauty',
    name: 'Beauty, Fitness & Sports',
    icon: 'beauty',
    items: [
      ['Hair Salons', 'Cut and style|Colour|Blow dry'],
      ['Barbers', 'Haircut|Beard trim|Hot towel shave'],
      ['Spa & Massages', 'Massage|Facial|Spa day'],
      ['Beauty Salons', 'Nails|Lashes|Brows|Waxing', { homeSort: 30, homeLabel: 'Beauty & Salons' }],
      ['Gyms & Leisure Centres', 'Membership|Day pass|Swimming', { homeSort: 150, homeLabel: 'Gyms & Fitness' }],
      ['Personal Trainers', 'One to one|Online coaching|Group sessions'],
      ['Pilates Studios', 'Mat pilates|Reformer|Private sessions'],
    ],
  },
  {
    id: 'grp-education',
    name: 'Education & Tutors',
    icon: 'school',
    items: [
      ['Private Tutors', 'Maths|English|Science|11+ prep', { homeSort: 70, homeLabel: 'Tutors & Schools' }],
      ['Independent Schools', 'Prep school|Senior school|Sixth form'],
      ['Music Lessons', 'Piano|Guitar|Singing'],
      ['Language Schools', 'English|Spanish|French'],
      ['Nurseries', 'Full day|Half day|Funded hours'],
    ],
  },
  {
    id: 'grp-events',
    name: 'Events & Weddings',
    icon: 'event',
    items: [
      ['Wedding Venues', 'Country house|Barn|Hotel', { homeSort: 60, homeLabel: 'Wedding Venues' }],
      ['Event Planners', 'Weddings|Corporate events|Parties', { homeSort: 170, homeLabel: 'Event Planners' }],
      ['Bridal Florists', 'Bouquets|Venue flowers|Buttonholes'],
      ['Event Caterers', 'Wedding catering|Buffet|Hog roast'],
      ['Marquee Hire', 'Marquees|Furniture hire|Lighting'],
      ['Wedding Photographers', 'Full day|Half day|Videography'],
    ],
  },
  {
    id: 'grp-hospitality',
    name: 'Pubs, Dining & Stays',
    icon: 'food',
    items: [
      ['Pubs & Dining', 'Gastropub|Sunday roast|Private dining', { homeSort: 10, homeLabel: 'Pubs & Dining' }],
      ['Coffee Shops & Tearooms', 'Coffee|Afternoon tea|Brunch'],
      ['Farm Shops & Delis', 'Local produce|Hampers|Butchers'],
      ['Hotels & B&Bs', 'Boutique hotel|Bed and breakfast|Country inn', { homeSort: 20, homeLabel: 'Hotels & B&Bs' }],
      ['Holiday Lets', 'Cottages|Apartments|Coastal stays'],
      ['Serviced Apartments', 'Short stay|Corporate stay|Long stay'],
    ],
  },
  {
    id: 'grp-pets',
    name: 'Pets & Animals',
    icon: 'pet',
    items: [
      ['Vets & Pet Care', 'Vaccinations|Neutering|Emergency vet', { homeSort: 110, homeLabel: 'Vets & Pet Care' }],
      ['Dog Groomers', 'Full groom|Bath and brush|Nail clipping'],
      ['Dog Walkers & Sitters', 'Dog walking|Pet sitting|Boarding'],
    ],
  },
];

export const createCategoryGroups = () =>
  GROUPS.map((g, i) => ({ id: g.id, name: g.name, icon: g.icon, sort: (i + 1) * 10, active: true }));

export const createCategories = () =>
  GROUPS.flatMap((g) =>
    g.items.map(([name, subs, opts = {}], i) => ({
      id: opts.id || `cat-${slugify(name)}`,
      name,
      slug: slugify(name),
      groupId: g.id,
      icon: opts.icon || '',
      subServices: subs.split('|'),
      featured: opts.homeSort != null,
      homeSort: opts.homeSort ?? null,
      homeLabel: opts.homeLabel || '',
      sort: (i + 1) * 10,
      active: true,
    }))
  );
