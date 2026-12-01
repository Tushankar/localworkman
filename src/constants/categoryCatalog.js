// Seed taxonomy: groups -> categories -> sub-services.
// Admin edits the live copy in state (Admin > Categories); this file only seeds a
// fresh install and fills in new defaults for saved data (see storageService).
// The eight original trade categories keep their ids because traders, jobs and
// saved quotes reference them.

export const CATALOG_VERSION = 2;

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

// [name, 'sub-service|sub-service', { id, icon, featured }]
const GROUPS = [
  {
    id: 'grp-home',
    name: 'Home Services',
    icon: 'home',
    items: [
      ['Plumbers & Heating', 'Leak repair|Boiler repair|Radiators|Bathroom fitting', { id: 'cat-plumb', icon: '🔧', featured: true }],
      ['NICEIC Electricians', 'Consumer unit|EICR inspection|Rewire|EV charger', { id: 'cat-elec', icon: '⚡', featured: true }],
      ['Boiler Servicing', 'Annual service|CP12 landlord cert|Smart thermostat', { id: 'cat-boiler', icon: '🔥', featured: true }],
      ['General Maintenance', 'Handyman|Flat-pack assembly|Painting|Gutters', { id: 'cat-maint', icon: '🛠️', featured: true }],
      ['HVAC Engineers', 'Air conditioning|Heat pumps|Ventilation', { id: 'cat-hvac', icon: '❄️' }],
      ['Interior Designers', 'Room design|Kitchen design|Colour consultation'],
      ['Garden Landscapers', 'Garden design|Patios|Turfing|Fencing', { featured: true }],
      ['Domestic Cleaners', 'Regular cleaning|End of tenancy|Deep clean|Oven cleaning'],
      ['Pest Control', 'Rodents|Wasps nests|Bed bugs'],
    ],
  },
  {
    id: 'grp-build',
    name: 'Building & Trades',
    icon: 'build',
    items: [
      ['Loft Conversions & Trades', 'Loft conversion|Extensions|Sash windows|Joinery', { id: 'cat-build', icon: '🏗️', featured: true }],
      ['Carpenters', 'Fitted wardrobes|Doors|Flooring|Decking', { id: 'cat-carp', icon: '🪚' }],
      ['Builders', 'Extensions|Renovations|Structural work|Groundworks', { featured: true }],
      ['Chartered Architects', 'Planning drawings|Building regs|Design and build'],
      ['Roofers', 'Roof repair|Flat roofs|Chimney work|Guttering', { featured: true }],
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
      ['Emergency Security', 'Emergency locksmith|Lockout|Lock upgrade|Smart locks', { id: 'cat-lock', icon: '🔐', featured: true }],
      ['CCTV Installers', 'Home CCTV|Commercial CCTV|Doorbell cameras'],
      ['Intruder Alarms', 'Alarm install|Alarm servicing|Monitored alarms'],
    ],
  },
  {
    id: 'grp-removals',
    name: 'Removals & Logistics',
    icon: 'van',
    items: [
      ['Home Removals', 'House move|Packing service|Furniture storage', { featured: true }],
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
      ['MOT Testing Centres', 'MOT test|MOT retest|Pre-MOT check', { featured: true }],
      ['Car Garages & Servicing', 'Full service|Interim service|Diagnostics|Brakes'],
      ['Tyre Fitters', 'Tyre fitting|Mobile tyre fitting|Wheel alignment'],
      ['Motorbike Repair', 'Bike service|Bike MOT|Repairs'],
      ['Driving Schools', 'Manual lessons|Automatic lessons|Intensive courses', { featured: true }],
      ['Bodywork & Paint', 'Dent repair|Respray|Scratch repair'],
      ['EV Charger Installers', 'Home charger|Workplace charger|OZEV grant'],
      ['Tool & Van Hire', 'Van hire|Tool hire|Plant hire', { featured: true }],
    ],
  },
  {
    id: 'grp-property',
    name: 'Property & Lettings',
    icon: 'key',
    items: [
      ['Estate Agents', 'Sales valuation|Selling|Buying', { featured: true }],
      ['Letting Agents', 'Tenant find|Full management|Rent guarantee'],
      ['Chartered Surveyors', 'Homebuyer report|Building survey|Party wall'],
      ['Property Management', 'Block management|Maintenance|Inventory'],
      ['EPC Assessors', 'Domestic EPC|Commercial EPC'],
      ['Student Lets', 'Student houses|Halls|Studios', { featured: true }],
    ],
  },
  {
    id: 'grp-finance',
    name: 'Solicitors & Finance',
    icon: 'scale',
    items: [
      ['Solicitors', 'Family law|Wills and probate|Employment law'],
      ['Chartered Accountants', 'Self assessment|Year-end accounts|Bookkeeping'],
      ['Mortgage Brokers', 'First time buyer|Remortgage|Buy to let', { featured: true }],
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
      ['Private GPs', 'Same day appointment|Health check|Video consultation', { featured: true }],
      ['Dentists', 'Check-up|Hygienist|Emergency dentist|Invisalign', { featured: true }],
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
      ['Hair Salons', 'Cut and style|Colour|Blow dry', { featured: true }],
      ['Barbers', 'Haircut|Beard trim|Hot towel shave'],
      ['Spa & Massages', 'Massage|Facial|Spa day'],
      ['Beauty Salons', 'Nails|Lashes|Brows|Waxing', { featured: true }],
      ['Gyms & Leisure Centres', 'Membership|Day pass|Swimming', { featured: true }],
      ['Personal Trainers', 'One to one|Online coaching|Group sessions'],
      ['Pilates Studios', 'Mat pilates|Reformer|Private sessions'],
    ],
  },
  {
    id: 'grp-education',
    name: 'Education & Tutors',
    icon: 'school',
    items: [
      ['Private Tutors', 'Maths|English|Science|11+ prep', { featured: true }],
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
      ['Wedding Venues', 'Country house|Barn|Hotel', { featured: true }],
      ['Event Planners', 'Weddings|Corporate events|Parties', { featured: true }],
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
      ['Pubs & Dining', 'Gastropub|Sunday roast|Private dining', { featured: true }],
      ['Coffee Shops & Tearooms', 'Coffee|Afternoon tea|Brunch'],
      ['Farm Shops & Delis', 'Local produce|Hampers|Butchers'],
      ['Hotels & B&Bs', 'Boutique hotel|Bed and breakfast|Country inn', { featured: true }],
      ['Holiday Lets', 'Cottages|Apartments|Coastal stays'],
      ['Serviced Apartments', 'Short stay|Corporate stay|Long stay'],
    ],
  },
  {
    id: 'grp-pets',
    name: 'Pets & Animals',
    icon: 'pet',
    items: [
      ['Vets & Pet Care', 'Vaccinations|Neutering|Emergency vet', { featured: true }],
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
      featured: !!opts.featured,
      sort: (i + 1) * 10,
      active: true,
    }))
  );
