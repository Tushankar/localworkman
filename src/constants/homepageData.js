import bannerHotels from '../assets/uk_banner_hotels.jpg';
import bannerRemovals from '../assets/uk_banner_removals.jpg';
import bannerCctv from '../assets/uk_banner_cctv.jpg';
import bannerInteriors from '../assets/uk_banner_interiors.jpg';
import tileB2b from '../assets/uk_tile_b2b.jpg';
import tileRepairs from '../assets/uk_tile_repairs.jpg';
import tileRealestate from '../assets/uk_tile_realestate.jpg';
import tileDoctors from '../assets/uk_tile_doctors.jpg';

export const HERO_HEADLINES = [
  { prefix: 'Search across ‘ 4.8 Million+’ ', span: 'UK Trades & Services' },
  { prefix: 'Search across ‘ 3.2 Million+’ ', span: 'Local Businesses' },
];

export const SEARCH_PLACEHOLDERS = [
  'Search for Plumbers, Electricians, Pubs...',
  'Search for MOT Garages & Servicing',
  'Search for Loft Conversion Builders',
  'Search for Hair & Beauty Salons',
  'Search for Home Removals & Storage',
];

export const HERO_SLIDES = [
  {
    id: 'hotels-stays',
    category: 'Hotels & Country Stays',
    img: bannerHotels,
    alt: 'Boutique UK Hotels and Country Stays',
    kicker: 'UK Hospitality',
    title: 'Boutique Hotels & Country Inns',
    sub: 'Compare independent stays from London to the Cotswolds.',
    cta: 'Explore Stays',
  },
  {
    id: 'home-removals',
    category: 'Home Removals',
    img: bannerRemovals,
    alt: 'UK Home Removals and Man with a Van',
    kicker: 'Vetted Crews',
    title: 'Home Removals & Man with a Van',
    sub: 'Insured UK movers with transparent fixed quotes in £.',
    cta: 'Get Free Quotes',
  },
  {
    id: 'smart-cctv',
    category: 'CCTV Installers',
    img: bannerCctv,
    alt: 'Smart CCTV and Home Security Installers',
    kicker: 'Home Protection',
    title: 'Smart CCTV & Intruder Alarms',
    sub: 'Book NSI-approved local security engineers near your postcode.',
    cta: 'Find Installers',
  },
  {
    id: 'kitchen-renovations',
    category: 'Kitchen & Home Renovations',
    img: bannerInteriors,
    alt: 'UK Kitchen and Interior Renovations',
    kicker: 'Master Trades',
    title: 'Kitchen & Home Renovations',
    sub: 'Connect with FMB-checked builders, joiners and designers.',
    cta: 'Book Survey',
  },
];

export const HOTKEY_TILES = [
  {
    id: 'trade-b2b',
    className: 'tile-b2b',
    title: 'TRADE & B2B',
    sub: 'Quick Quotes',
    img: tileB2b,
    alt: 'UK Trade and B2B Suppliers',
  },
  {
    id: 'repairs',
    className: 'tile-repairs',
    title: 'REPAIRS & TRADES',
    sub: 'Vetted Local Pros',
    img: tileRepairs,
    alt: 'UK Electrician and Repairs Specialist',
  },
  {
    id: 'estate-agents',
    className: 'tile-realestate',
    title: 'ESTATE AGENTS',
    sub: 'Sales & Lettings',
    img: tileRealestate,
    alt: 'UK Brick Townhouses and Estate Agents',
  },
  {
    id: 'gp-clinics',
    className: 'tile-doctors',
    title: 'GP & CLINICS',
    sub: 'Book Today',
    img: tileDoctors,
    alt: 'UK Private GP and Medical Clinics',
  },
];

export const SHOWCASE_PANELS = [
  {
    title: 'Wedding Requisites',
    cards: [
      {
        label: 'Wedding Venues',
        img: 'https://images.unsplash.com/photo-1665607437981-973dcd6a22bb?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'UK Wedding Venues',
      },
      {
        label: 'Bridal Florists',
        img: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Bridal Florists',
      },
      {
        label: 'Event Caterers',
        img: 'https://images.unsplash.com/photo-1555244162-803834f70033?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Event Caterers',
      },
    ],
  },
  {
    title: 'Beauty & Wellness',
    cards: [
      {
        label: 'Hair Salons',
        img: 'https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Hair Salons',
      },
      {
        label: 'Spa & Massages',
        img: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Spa and Massages',
      },
      {
        label: 'Blow Dry Bars',
        img: 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Blow Dry Bars',
      },
    ],
  },
  {
    title: 'Repairs & Services',
    cards: [
      {
        label: 'Boiler & Plumbing',
        img: 'https://images.unsplash.com/photo-1676210134188-4c05dd172f89?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Boiler and Plumbing',
      },
      {
        label: 'MOT & Car Service',
        img: 'https://images.unsplash.com/photo-1615906655593-ad0386982a0f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Car MOT and Servicing',
      },
      {
        label: 'Motorbike Repair',
        img: 'https://images.unsplash.com/photo-1636761358757-0a616eb9e17e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Motorbike Garages',
      },
    ],
  },
  {
    title: 'Everyday Essentials',
    cards: [
      {
        label: 'Gastropubs',
        img: 'https://images.unsplash.com/photo-1783520574723-ac5148cdeef9?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Traditional British Pubs',
      },
      {
        label: 'Farm Shops',
        img: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'Farm Shops and Grocers',
      },
      {
        label: 'Electricians',
        img: 'https://images.unsplash.com/photo-1758101755915-462eddc23f57?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
        alt: 'NICEIC Electricians',
      },
    ],
  },
];

export const TRENDING_SEARCHES = [
  {
    title: 'Gas Safe Plumbers',
    img: 'https://images.unsplash.com/photo-1749532125405-70950966b0e5?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'NICEIC Electricians',
    img: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Loft & Extension Builders',
    img: 'https://images.unsplash.com/photo-1768926968986-a88590ce5025?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Event Caterers',
    img: 'https://images.unsplash.com/photo-1576842546422-60562b9242ae?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Interior Designers',
    img: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'MOT Testing Centres',
    img: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'CCTV Installers',
    img: 'https://images.unsplash.com/photo-1589935447067-5531094415d1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
];

export const TOP_UK_CITIES = [
  {
    title: 'London',
    img: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Edinburgh',
    img: 'https://images.unsplash.com/photo-1506377585622-bedcbb027afc?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Bath',
    img: 'https://images.unsplash.com/photo-1653231905678-1371a378f3f3?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'York',
    img: 'https://images.unsplash.com/photo-1784976558404-c731c9234bf0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Manchester',
    img: 'https://images.unsplash.com/photo-1515586838455-8f8f940d6853?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
];

export const POPULAR_SEARCHES = [
  {
    title: 'Interior Designers',
    cta: 'Enquire Now',
    img: 'https://images.unsplash.com/photo-1774199496664-a9690967be5a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Car Garages & MOT',
    cta: 'Enquire Now',
    img: 'https://images.unsplash.com/photo-1625047509248-ec889cbff17f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Chartered Architects',
    cta: 'Enquire Now',
    img: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'CCTV Installers',
    cta: 'Enquire Now',
    img: 'https://images.unsplash.com/photo-1496368077930-c1e31b4e5b44?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Event Caterers',
    cta: 'Enquire Now',
    img: 'https://images.unsplash.com/photo-1769638913840-2ca96d90e8a9?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Security Systems',
    cta: 'Enquire Now',
    img: 'https://images.unsplash.com/photo-1618482914248-29272d021005?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Emergency Plumbers',
    cta: 'Explore',
    img: 'https://images.unsplash.com/photo-1676210133055-eab6ef033ce3?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Rewiring & Fuse Boxes',
    cta: 'Explore',
    img: 'https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Hair & Beauty Studios',
    cta: 'Explore',
    img: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
];

export const WINTER_ESSENTIALS = [
  {
    title: 'Scottish Wool Blankets',
    img: 'https://images.unsplash.com/photo-1730705123286-fc037477e7dd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Winter Coats & Parkas',
    img: 'https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Outdoor & Camping Kit',
    img: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Indoor Sports & Courts',
    img: 'https://images.unsplash.com/photo-1775720724581-6e6ba7eb395f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
  {
    title: 'Artisan Coffee Roasters',
    img: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
  },
];

export const INITIAL_REVIEWS = [
  {
    biz: 'Thames & Co. Plumbing',
    loc: 'Camden Town, London NW1',
    photo: 'https://images.unsplash.com/photo-1676210134188-4c05dd172f89?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Oliver Bennett',
    text: 'Prompt boiler check in Camden before the cold snap. Clear £85 call-out rate and Gas Safe certificate emailed the same afternoon.',
  },
  {
    biz: 'The Copper Kettle Kitchen',
    loc: 'Deansgate, Manchester M3',
    photo: 'https://images.unsplash.com/photo-1783520574723-ac5148cdeef9?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Charlotte Evans',
    text: 'Fantastic Sunday roast off Deansgate with local cask ales and attentive service. Easy table booking for our family get-together.',
  },
  {
    biz: 'Caledonia Hair & Spa',
    loc: 'New Town, Edinburgh EH2',
    photo: 'https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1662850886700-4ec19bd30d11?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Amara Okafor',
    text: 'Best cut and deep-conditioning treatment in Edinburgh. Transparent £65 pricing and a calm Georgian townhouse studio.',
  },
  {
    biz: 'Clifton Heritage Builders',
    loc: 'Clifton, Bristol BS8',
    photo: 'https://images.unsplash.com/photo-1768926968986-a88590ce5025?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1670110531916-41045e83cb0a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Rohan Patel',
    text: 'Completed our Victorian terrace rear extension on schedule and within our £38,000 budget. Neat site clean-up every evening.',
  },
  {
    biz: 'Headingley MOT & Auto',
    loc: 'Headingley, Leeds LS6',
    photo: 'https://images.unsplash.com/photo-1615906655593-ad0386982a0f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1589525231707-f2de2428f59c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Mei-Ling Chen',
    text: 'Honest independent garage. £50 MOT and full annual service completed in one morning with zero unexpected add-ons.',
  },
  {
    biz: 'Shambles Coffee Roasters',
    loc: 'The Shambles, York YO1',
    photo: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1533101585792-27f81a845550?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Arthur Davies',
    text: 'Warm welcome, fresh Yorkshire pastries, and one of the finest flat whites in central York.',
  },
];

export const EXTRA_REVIEWS = [
  {
    biz: 'Midlands Spark Electrical',
    loc: 'Jewellery Quarter, Birmingham B18',
    photo: 'https://images.unsplash.com/photo-1758101755915-462eddc23f57?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Jack Harrison',
    text: 'Installed our new 18th Edition consumer unit and EV wallbox cleanly for £690.',
  },
  {
    biz: 'Brighton Smart Security',
    loc: 'North Laine, Brighton BN1',
    photo: 'https://images.unsplash.com/photo-1496368077930-c1e31b4e5b44?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Hannah Taylor',
    text: 'Neat CCTV installation along the side return and clear mobile app walk-through.',
  },
  {
    biz: 'Bath Stone Interiors',
    loc: 'Royal Crescent, Bath BA1',
    photo: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    avatar: 'https://images.unsplash.com/photo-1662850886700-4ec19bd30d11?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    user: 'Sophie Clarke',
    text: 'Bespoke shaker cabinetry and lime plaster finish that respected our Grade II listed townhouse.',
  },
];

export const GUIDES_CARDS = [
  {
    title: 'Your 8-Step Checklist Before Hiring a Gas Safe Heating Engineer',
    img: 'https://images.unsplash.com/photo-1749532125405-70950966b0e5?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Gas Safe Guide',
  },
  {
    title: 'How UK Sole Traders Can List & Win Local Enquiries Free',
    img: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'UK Trades Growth Guide',
  },
  {
    title: 'Planning a UK Kitchen Extension: Typical Costs in £ & Building Regs',
    img: 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Terrace Renovation Costs',
  },
  {
    title: 'Before Your Annual MOT: 10 Quick Checks That Save £150+',
    img: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'MOT Preparation Guide',
  },
];

export const ARTICLES_CARDS = [
  {
    title: "Britain's Top Independent Ice Cream Parlours & Tearooms",
    img: 'https://images.unsplash.com/photo-1567206563064-6f60f40a2b57?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'UK Gelato and Parlours',
  },
  {
    title: 'Weekend Farm Shops & Borough Markets Worth Visiting',
    img: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Farm Shops UK',
  },
  {
    title: 'Restoring Georgian Sash Windows & Stonework in Bath and York',
    img: 'https://images.unsplash.com/photo-1590739605350-da23691f9634?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Georgian Sash Windows',
  },
  {
    title: 'Warming Up Your Home: British Wool Mill Throws & Draught-Proofing',
    img: 'https://images.unsplash.com/photo-1637819976869-928427bd7380?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'British Wool Throws',
  },
];

export const NEWS_CARDS = [
  {
    title: 'UK Independent High Streets See Strong Autumn Footfall Across Regions',
    source: 'UK Retail Briefing',
    img: 'https://images.unsplash.com/photo-1594800083755-8fe31b2c99df?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'High Street Footfall',
  },
  {
    title: 'Winter Energy Report: How Boiler Servicing Cuts Bills by £240/Year',
    source: 'Home & Energy UK',
    img: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Boiler Energy Tips',
  },
  {
    title: 'British Tradespeople Adopt Instant Digital Quotes in London & Leeds',
    source: 'Small Business Today',
    img: 'https://images.unsplash.com/photo-1758691737543-09a1b2b715fa?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Small Trades Digital Growth',
  },
  {
    title: 'Artisan Makers & Craft Guilds Draw Weekend Crowds in York & Bath',
    source: 'Northern Chronicle',
    img: 'https://images.unsplash.com/photo-1623039405147-547794f92e9e?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Local Markets Surge',
  },
];

export const FOOTER_CATEGORY_TABS = {
  Accommodation: ['Boutique Hotels', 'Country Inns', 'Bed & Breakfasts', 'Serviced Apartments', 'Coastal Cottages', 'Student Accommodation', 'Holiday Lets', 'Coach Houses'],
  'Building & Trades': ['Builders', 'Chartered Architects', 'Loft Conversions', 'Roofers', 'Plasterers', 'Joiners & Carpenters', 'Bricklayers', 'Scaffolding'],
  'Motoring & Garages': ['MOT Testing Centres', 'Car Garages & Servicing', 'Tyre Fitters', 'Motorbike Repair', 'Driving Schools', 'Bodywork & Paint', 'EV Charger Installers'],
  'Beauty Fitness & Sports': ['Hair Salons', 'Barbers', 'Spa & Massages', 'Blow Dry Bars', 'Gyms & Leisure Centres', 'Pilates Studios', 'Badminton Courts'],
  'Solicitors & Finance': ['Solicitors', 'Chartered Accountants', 'Mortgage Brokers', 'Conveyancing', 'Tax Advisers', 'Business Insurance'],
  'Education & Tutors': ['Private Tutors', 'Independent Schools', 'Music Lessons', 'Language Schools', 'Apprenticeship Centres', 'Nurseries'],
  'Events & Weddings': ['Wedding Venues', 'Bridal Florists', 'Event Caterers', 'Marquee Hire', 'Wedding Photographers', 'Toastmasters'],
  'Pubs & Restaurants': ['Gastropubs', 'Traditional Pubs', 'Sunday Roast Dining', 'Coffee Roasters', 'Tearooms', 'Farm Shops & Delis'],
  'Health & Medical': ['Private GPs', 'NHS & Private Dentists', 'Physiotherapists', 'Opticians', 'Pharmacies', 'Chiropodists'],
  'Home Services': ['Gas Safe Plumbers', 'NICEIC Electricians', 'Boiler Servicing', 'Locksmiths', 'Interior Designers', 'Garden Landscapers'],
  'Removals & Logistics': ['Home Removals', 'Man with a Van', 'Self Storage Units', 'Courier Services', 'Pallet Haulage'],
  'Property & Lettings': ['Estate Agents', 'Letting Agents', 'Chartered Surveyors', 'Property Management', 'EPC Assessors'],
  'Security & Others': ['CCTV Installers', 'Intruder Alarms', 'Vets & Pet Care', 'Dog Groomers', 'Commercial Cleaners'],
};

export const TRENDING_TEXT_LINKS = [
  'Gas Safe Plumbers', 'NICEIC Electricians', 'MOT Testing Centres', 'Loft Conversion Builders',
  'Independent Schools', 'EV Charger Installers', 'Student Accommodation', 'Emergency Locksmiths',
  'Country House Venues', 'Chartered Surveyors', 'Chartered Architects', 'Interior Designers',
  'CCTV Installers', 'Roofers & Guttering', 'Private Dentists',
];

export const GUIDE_TEXT_LINKS = [
  'Boiler & Heating', 'Home Extensions', 'MOT & Car Care', 'Hair & Beauty',
  'Removals Checklist', 'UK Wedding Planning', 'Small Business Marketing', 'Energy Efficiency',
];

export const COLLECTION_TEXT_LINKS = [
  'Trusted Tradespeople', 'Independent Pubs', 'Health & Fitness', 'Farm Shops & Delis',
  'Mortgages & Brokers', '24/7 Emergency Call-Outs', 'Home & Garden', 'Tutors & Training',
  'Boutique Country Stays', 'Local High Streets',
];

export const CITY_TEXT_LINKS = [
  'London', 'Manchester', 'Birmingham', 'Edinburgh', 'Glasgow', 'Bristol',
  'Leeds', 'Liverpool', 'Oxford', 'Cambridge', 'Cardiff', 'Belfast',
  'Brighton', 'York', 'Bath', 'Newcastle', 'Sheffield', 'Nottingham',
  'Reading', 'Southampton', 'Leicester', 'Aberdeen', 'Exeter', 'Norwich',
];

export const QUICK_LINKS = [
  { label: 'About Localworkman', href: '#ql' },
  { label: 'Advertise', href: '#advertise' },
  { label: 'Investor Relations', href: '#investors' },
  { label: 'Press & Media', href: '#ql' },
  { label: "We're Hiring", href: '#hiring' },
  { label: 'Trade Testimonials', href: '#ql' },
  { label: 'UK Customer Care', href: '#ql' },
  { label: 'Feedback', href: '#ql' },
  { label: 'Free Listing', href: '#free-listing' },
  { label: 'Verified Trade Badge', href: '#ql' },
  { label: "What's New", href: '#ql' },
  { label: 'UK Collections', href: '#ql' },
  { label: 'Report an Issue', href: '#ql' },
  { label: 'Tradesperson Stories', href: '#ql' },
  { label: 'UK Trades Directory', href: '#ql' },
  { label: 'Postcode Finder', href: '#ql' },
  { label: 'Sitemap', href: '#ql' },
  { label: 'VAT Invoice Generator', href: '#ql' },
  { label: 'EPC & Heat Pump Guide', href: '#ql' },
  { label: 'Companies House Info', href: '#ql' },
];

export const VERTICAL_LINKS = [
  'Trade & B2B', 'UK Nationwide', 'Pubs & Dining', 'Private GPs', 'Clinics',
  'Builders Merchants', 'Property & Lettings', 'Tutors & Schools', 'Electrical Wholesale', 'Smart Home',
  'Solar & Heat Pumps', 'Civil Engineering', 'Events & Weddings', 'Caterers', 'Farm Shops',
  'Joinery & Furniture', 'Health & Dental', 'Garden Landscaping', 'Commercial Cleaning', 'Plant & Tool Hire',
  'IT Support', 'Jewellers', 'Lighting & Wiring', 'Removals & Storage', 'Office Supplies',
  'Print & Signage', 'Vets & Pet Care', 'Recruitment', 'Council Services', 'Tearooms',
  'Glazing & Windows', 'CCTV & Alarms', 'Sports & Gyms', 'Tailors & Textiles', 'Toy Shops',
  'Couriers & Haulage', 'MOT & Garages', 'Mortgages & Brokers', 'Solicitors', 'Accountants',
];
