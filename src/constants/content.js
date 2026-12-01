// Editorial content for the Guides hub (/guides) and article pages (/guides/:slug).
// Guidance is general and factual; it avoids invented prices or statistics.
// When a CMS is added, this file becomes the seed for it.

const img = (id, w = 1200) => `https://images.unsplash.com/${id}?w=${w}&auto=format&fit=crop&q=70`;

export const CONTENT_KINDS = {
  guide: { label: 'Guides', single: 'Guide' },
  idea: { label: 'Local ideas', single: 'Local ideas' },
  update: { label: 'Local Workman updates', single: 'Update' },
};

export const ARTICLES = [
  // ---------------- Guides ----------------
  {
    slug: 'gas-safe-engineer-checklist',
    kind: 'guide',
    title: 'Your 8-step checklist before hiring a Gas Safe heating engineer',
    summary: 'How to check an engineer is registered for the work, what to ask before they start, and the paperwork you should get afterwards.',
    image: 'photo-1749532125405-70950966b0e5',
    alt: 'Heating engineer working on a boiler',
    trade: 'Gas Safe Plumbers',
    sections: [
      {
        body: [
          'Anyone who works on a gas appliance in your home must, by law, be on the Gas Safe Register. Registration covers specific types of work, so the right question is not only "are you Gas Safe?" but "are you registered for this job?".',
        ],
      },
      {
        heading: 'Before you book',
        steps: [
          ['Ask for their Gas Safe ID card', 'Every registered engineer carries one with their photo and licence number. Check it is in date.'],
          ['Check the back of the card', 'It lists the categories of work they are qualified for, such as boilers, cookers or fires. Make sure your job is listed.'],
          ['Verify the number online', 'Search the licence number on the Gas Safe Register website, or call the register, before the visit.'],
          ['Get a fixed, written quote', 'On Local Workman the quote arrives in the chat as a card you can accept, counter or decline, so the price is agreed before anyone arrives.'],
        ],
      },
      {
        heading: 'On the day',
        steps: [
          ['Agree the scope in writing', 'Parts, labour and arrival window should match the quote you locked. Any change should come as a revised quote, not a surprise on the day.'],
          ['Ask what will be tested', 'A good engineer explains the safety checks they will carry out and what they found.'],
        ],
      },
      {
        heading: 'After the work',
        steps: [
          ['Keep the paperwork', 'For a new boiler, the installer registers the work and you receive a Building Regulations compliance certificate. Landlords need an annual gas safety record for each property.'],
          ['Pay through the platform', 'Pay the invoice in Local Workman with Klarna once you are happy. Paying off-platform removes the protection of disputes and verified reviews.'],
        ],
      },
    ],
  },
  {
    slug: 'sole-traders-win-local-enquiries',
    kind: 'guide',
    title: 'How sole traders can win more local enquiries',
    summary: 'The parts of your profile customers read first, why reply speed matters, and how written quotes turn enquiries into bookings.',
    image: 'photo-1517048676732-d65bc937f952',
    alt: 'Tradesperson planning work at a table',
    trade: null,
    sections: [
      {
        body: [
          'Customers comparing traders read quickly. A complete profile, a fast first reply and a clear written price do more for your bookings than anything else you control.',
        ],
      },
      {
        heading: 'Make your storefront complete',
        steps: [
          ['Upload your credentials', 'Trade certificates and insurance earn the Verified badge once our team has checked them.'],
          ['Show real work', 'Add portfolio photos of finished jobs, with a one-line caption for each.'],
          ['Set a realistic service area', 'Choose the postcode districts and radius you can genuinely reach on time.'],
        ],
      },
      {
        heading: 'Reply fast, quote clearly',
        steps: [
          ['Answer within the hour', 'Response speed is one of the factors in how Local Workman ranks traders for a search.'],
          ['Ask for photos early', 'A photo of the problem lets you quote accurately without a wasted visit.'],
          ['Send a fixed written quote', 'Break it into labour and parts, give an arrival window and say what is included. Customers can lock it with one click.'],
        ],
      },
      {
        heading: 'Earn your reviews',
        body: ['Reviews open only after the customer has paid the invoice, so every one is from a real, completed job. Reply to each review, especially the critical ones.'],
      },
    ],
  },
  {
    slug: 'planning-a-kitchen-extension',
    kind: 'guide',
    title: 'Planning a kitchen extension: permissions, building regulations and quotes',
    summary: 'What usually needs planning permission, what always needs building control, and how to compare builders fairly.',
    image: 'photo-1618219908412-a29a1bb7b86e',
    alt: 'Bright modern kitchen extension',
    trade: 'Builders',
    sections: [
      {
        body: ['An extension is the biggest job most homeowners take on. Getting the permissions sorted first protects you when you come to sell, and comparable quotes protect your budget.'],
      },
      {
        heading: 'Planning permission',
        body: [
          'Many single-storey rear extensions fall under permitted development, which means they do not need a full planning application. The limits depend on the type of house, its location and what has been built before.',
          'Listed buildings, conservation areas and flats have stricter rules. Check with your local planning authority, or apply for a lawful development certificate for certainty.',
        ],
      },
      {
        heading: 'Building regulations',
        body: ['Even when planning permission is not needed, building regulations approval almost always is. It covers structure, fire safety, drainage, insulation and ventilation. Your builder or a building control body inspects the work at set stages.'],
      },
      {
        heading: 'Neighbours and party walls',
        body: ['If you build on or near a shared boundary, the Party Wall etc. Act 1996 may require you to give your neighbours formal notice before work starts.'],
      },
      {
        heading: 'Comparing quotes',
        steps: [
          ['Give every builder the same drawings', 'Quotes are only comparable when they price the same specification.'],
          ['Ask what is excluded', 'Kitchen units, flooring, decoration and skip hire are often priced separately.'],
          ['Agree stage payments', 'Pay against completed stages rather than large sums up front, and keep a contingency.'],
        ],
      },
    ],
  },
  {
    slug: 'before-your-mot',
    kind: 'guide',
    title: 'Before your MOT: 10 quick checks you can do at home',
    summary: 'Simple checks that catch the most common reasons cars fail, done in your driveway in about 15 minutes.',
    image: 'photo-1487754180451-c456f719a1fc',
    alt: 'Car in a garage being checked',
    trade: 'MOT Testing Centres',
    sections: [
      {
        body: ['Most cars in Great Britain need an MOT every year once they are three years old (four in Northern Ireland). Many failures are for small things you can spot and fix before the test.'],
      },
      {
        heading: 'The checks',
        steps: [
          ['Lights', 'Headlights, sidelights, brake lights, indicators, hazards and the number plate light all working, with no cracked lenses.'],
          ['Tyres', 'The legal minimum tread for cars is 1.6mm across the central three-quarters of the tyre. Look for cuts and bulges too.'],
          ['Wipers and washers', 'Blades should clear the screen without smearing, and the washer bottle should be full.'],
          ['Windscreen', 'Chips and cracks in the driver’s line of sight can mean a fail. Small chips can often be repaired.'],
          ['Horn', 'A quick press: it must work and sound continuous.'],
          ['Number plates', 'Clean, readable and in the correct format.'],
          ['Mirrors', 'Secure and not cracked.'],
          ['Seatbelts', 'Each one should pull out, lock with a sharp tug and retract.'],
          ['Warning lights', 'Engine, airbag, ABS and similar lights should go out once the engine is running.'],
          ['Brakes and fluids', 'Listen for grinding, and top up screen wash, oil and brake fluid to the marked levels.'],
        ],
      },
    ],
  },

  // ---------------- Local ideas ----------------
  {
    slug: 'independent-ice-cream-parlours-and-tearooms',
    kind: 'idea',
    title: 'How to find great independent ice cream parlours and tearooms near you',
    summary: 'What to look for in a local favourite, and how to check food hygiene ratings before you go.',
    image: 'photo-1567206563064-6f60f40a2b57',
    alt: 'Scoops of ice cream at a parlour counter',
    trade: 'Tearooms',
    sections: [
      { body: ['Independent parlours and tearooms often make everything on site, change flavours with the seasons and know their regulars by name. A little checking helps you find the good ones.'] },
      {
        heading: 'What to look for',
        steps: [
          ['Made on the premises', 'Look for a short, changing flavour list rather than dozens of tubs that never change.'],
          ['Check the hygiene rating', 'In England, Wales and Northern Ireland, businesses are rated 0 to 5 under the Food Hygiene Rating Scheme. Scotland uses the Food Hygiene Information Scheme.'],
          ['Read recent reviews', 'Sort by newest: ownership and quality can change.'],
        ],
      },
    ],
  },
  {
    slug: 'farm-shops-and-markets',
    kind: 'idea',
    title: 'Farm shops and weekend markets worth a visit',
    summary: 'Getting the best from local producers: seasons, opening days and what to bring.',
    image: 'photo-1550989460-0adf9ea622e2',
    alt: 'Fresh vegetables at a market stall',
    trade: 'Farm Shops & Delis',
    sections: [
      { body: ['Buying direct from growers and makers keeps money in your area and usually means fresher food. A few habits make the trip easier.'] },
      {
        heading: 'Plan the visit',
        steps: [
          ['Check opening days', 'Many farm shops and markets keep short or seasonal hours, and some only trade at weekends.'],
          ['Shop the season', 'Produce in its natural season is at its best and often better value.'],
          ['Bring bags and a cool box', 'Especially for meat, dairy and cheese on a warm day.'],
          ['Ask the producer', 'Stallholders are usually happy to explain how something was grown or made.'],
        ],
      },
    ],
  },
  {
    slug: 'restoring-sash-windows',
    kind: 'idea',
    title: 'Restoring Georgian and Victorian sash windows',
    summary: 'Repair or replace? What draught-proofing can do, and when you need consent for the work.',
    image: 'photo-1590739605350-da23691f9634',
    alt: 'Period townhouse with sash windows',
    trade: 'Joiners & Carpenters',
    sections: [
      { body: ['Original timber sashes can last for generations when they are maintained. Rattling, sticking and draughts are usually repairable without losing the original frames.'] },
      {
        heading: 'Repair before replacing',
        steps: [
          ['Overhaul the sashes', 'New sash cords, eased runners and fresh putty fix most sticking and rattling.'],
          ['Draught-proof', 'Brush-pile seals fitted into the staff and parting beads cut draughts and noise while keeping the sashes working.'],
          ['Consider secondary glazing', 'A slim internal panel improves warmth without changing the outside of the house.'],
        ],
      },
      {
        heading: 'Permissions',
        body: ['If your home is listed, changing windows usually needs listed building consent. Conservation areas may also restrict replacements. Check with your local planning authority before work starts.'],
      },
    ],
  },
  {
    slug: 'warming-up-your-home',
    kind: 'idea',
    title: 'Warming up your home: draught-proofing and cosy comforts',
    summary: 'Low-cost ways to keep heat in, and the jobs worth booking a professional for.',
    image: 'photo-1637819976869-928427bd7380',
    alt: 'Wool throw on a sofa',
    trade: 'Boiler Servicing',
    sections: [
      { body: ['Before turning the heating up, keep the heat you already pay for. Most of these jobs take an afternoon.'] },
      {
        heading: 'Do it yourself',
        steps: [
          ['Seal the gaps', 'Draught strips for doors and windows, a letterbox brush and a keyhole cover.'],
          ['Use your curtains', 'Close thick curtains at dusk, and keep them clear of radiators.'],
          ['Bleed the radiators', 'If the top of a radiator stays cold, trapped air is stopping it heating fully.'],
          ['Add layers', 'Rugs on bare floors and a wool throw make a room feel warmer at the same temperature.'],
        ],
      },
      {
        heading: 'Worth booking a professional',
        steps: [
          ['An annual boiler service', 'Keeps the boiler safe and running efficiently. Use a Gas Safe registered engineer.'],
          ['Loft insulation', 'If your loft has only a thin layer, topping it up is one of the most effective improvements you can make.'],
        ],
      },
    ],
  },

  // ---------------- Local Workman updates ----------------
  {
    slug: 'pay-with-klarna',
    kind: 'update',
    title: 'Pay for finished jobs with Klarna: now, in 30 days or in 3',
    summary: 'Invoices are issued in the platform once the work is done, and you choose how to pay.',
    image: 'photo-1504711434969-e33886168f5c',
    alt: 'Paying an invoice on a phone',
    trade: null,
    sections: [
      { body: ['When a trader marks a job complete, Local Workman issues an invoice that matches the quote you locked. You then pay in the platform with Klarna.'] },
      {
        heading: 'Your options',
        steps: [
          ['Pay now', 'Settle the invoice straight away.'],
          ['Pay in 30 days', 'Check the work has held up, then pay later.'],
          ['Pay in 3', 'Split the total into three interest-free payments.'],
        ],
      },
      { body: ['Paying in the platform keeps your job covered by disputes and lets you leave a verified review.'] },
    ],
  },
  {
    slug: 'moderated-chat',
    kind: 'update',
    title: 'Why contact details are shared only after booking',
    summary: 'How chat moderation protects customers and traders until a price is agreed.',
    image: 'photo-1758691737543-09a1b2b715fa',
    alt: 'Tradesperson messaging a customer',
    trade: null,
    sections: [
      { body: ['Every message, quote note, profile and review passes through automatic moderation before anyone sees it.'] },
      {
        heading: 'What gets blocked',
        steps: [
          ['Contact details before booking', 'Phone numbers, emails and links are held back, including numbers written out in words. They are shared automatically once a quote is accepted.'],
          ['Off-platform payment', 'Requests to pay cash or move to another app are blocked, because they remove your protection.'],
          ['Abuse', 'Threats, harassment and abusive language are stopped and reviewed.'],
        ],
      },
      { body: ['You see why a message was blocked as you type. Repeated attempts are passed to our safety team, and anyone can report a message.'] },
    ],
  },
  {
    slug: 'company-teams',
    kind: 'update',
    title: 'Limited companies can now add their team',
    summary: 'Invite admins and engineers, assign jobs, and keep every conversation in one account.',
    image: 'photo-1594800083755-8fe31b2c99df',
    alt: 'A team of tradespeople',
    trade: null,
    sections: [
      { body: ['Trader accounts are now either a sole trader or a limited company. Companies can invite colleagues to work in the same account at no extra cost.'] },
      {
        heading: 'Roles',
        steps: [
          ['Admin', 'Manages leads, quotes, the storefront, billing and the team.'],
          ['Engineer', 'Sees the jobs assigned to them, chats with those customers and sends quotes.'],
        ],
      },
      { body: ['Owners and admins assign each lead from the pipeline, and customers see which engineer is coming.'] },
    ],
  },
  {
    slug: 'written-quotes',
    kind: 'update',
    title: 'Fixed written quotes you can accept in one click',
    summary: 'Quotes arrive in the chat with the price, parts and arrival window, ready to accept, counter or decline.',
    image: 'photo-1623039405147-547794f92e9e',
    alt: 'Signing off a written quote',
    trade: null,
    sections: [
      { body: ['Traders send a formal proposal inside the conversation. It shows labour, parts, the fixed total including VAT and the arrival window.'] },
      {
        heading: 'What you can do',
        steps: [
          ['Accept and lock', 'Books the job at that price. The trader cannot change it afterwards without your agreement.'],
          ['Counter-offer', 'Suggest a lower total with a note. The trader can accept it or keep their price.'],
          ['Decline', 'The trader can send a revised version in the same chat.'],
        ],
      },
    ],
  },
];

export const articleImage = (a, w) => img(a.image, w);
export const findArticle = (slug) => ARTICLES.find((a) => a.slug === slug) || null;
export const readingMinutes = (a) => {
  const words = a.sections
    .flatMap((s) => [s.heading || '', ...(s.body || []), ...(s.steps || []).flat()])
    .join(' ')
    .split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
};
