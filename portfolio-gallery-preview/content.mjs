// Text and image keys for the build. Client work and self-directed experiments stay separate.
export const email = 'aviyansah@gmail.com';
export const profiles = [
  ['Dribbble', 'https://dribbble.com/aviyansah'],
  ['Fiverr', 'https://www.fiverr.com/aviyansah'],
  ['GitHub', 'https://github.com/aviyansah-kly']
];

// Public Fiverr seller metrics checked January 1, 2027. Order count is as displayed.
export const fiverrStats = {
  rating: '5.0/5',
  reviews: '651',
  orders: '1,000',
  ordersSource: 'https://www.fiverr.com/aviyansah/help-convert-sketch-file-to-psd-file-on-otherwise'
};

// Verbatim excerpts of public seller reviews. The handle and date identify
// each review in Avi's Fiverr account. No order or buyer contact data is stored.
export const reviews = [
  {
    user: 'trustxone', country: 'United States', date: '2025-07-01', rating: 5,
    quote: "I've worked with many freelancers over the years, but very few took the time to deeply understand my project like Avi did."
  },
  {
    user: 'carlbresnahan', country: 'United Kingdom', date: '2024-08-05', rating: 5,
    quote: "Avi did an INCREDIBLE job designing my landing page. The attention to detail and visual appeal truly exceeded my expectations."
  },
  {
    user: 'jbunny26', country: 'United States', date: '2026-04-09', rating: 5,
    quote: "He was able to recreate some designs pixel perfect in Figma for us, which was exactly what we were looking for."
  },
  {
    user: 'steveclaypool', country: 'United States', date: '2021-02-06', rating: 5,
    quote: "I had a custom project that was a large web app with many screenshots. It needed only 1 revision."
  },
  {
    user: 'bdzbadiuz', country: 'United Kingdom', date: '2026-04-22', rating: 5,
    quote: "The final design is sleek, highly professional, and perfectly represents our brand identity."
  },
  {
    user: 'mlwilliams888', country: 'United States', date: '2026-06-23', rating: 5,
    quote: "I work with Avi often and enjoy his quick service, creative skill, and attention to detail."
  },
  {
    user: 'benloyer75', country: 'Canada', date: '2026-02-14', rating: 5,
    quote: "I have completed more than a dozen projects with his team. That is not by chance."
  }
];

export const projects = [
  {
    slug: 'selectcom', title: 'Selectcom Telecom', category: 'Website migration & QA',
    summary: 'Moving a bilingual telecom website to Cloudflare Pages.',
    role: 'Migration and QA', type: 'Client website', year: '2026',
    intro: 'Selectcom’s website connects businesses with internet, phone and network services across Canada.',
    credit: 'The client’s team supplied the design and front-end files. I prepared the migration, fixed responsive issues and tested the English and French pages.',
    problem: 'A visitor could land on an individual service page, switch languages and then ask for a call. Checking the homepage alone would miss most of that journey.',
    decision: 'Testing the full path',
    rationale: 'I used a separate preview to check both languages on desktop and mobile. I followed service links from the navigation, checked the layouts at narrow widths and tested the paths into the enquiry forms. The client team handled confirmation on their side.',
    result: 'I moved the site to Cloudflare Pages. These screens show the review build. Selectcom has since updated the live homepage.',
    figures: [
      ['selectcom', 'The original desktop homepage in the review build'],
      ['selectcom-services', 'The services introduction in the desktop layout'],
      ['selectcom-mobile', 'Selectcom’s compact mobile navigation and homepage']
    ],
    links: [['Visit Selectcom', 'https://selectcomtelecom.ca/'], ['View review build', 'https://selectcom-staging.selectcom-telecom-main-account.workers.dev/']]
  },
  {
    slug: 'panorama', title: 'Panorama Advisory', category: 'Website design & development',
    summary: 'A bilingual website for a Canadian commercial real estate firm.',
    role: 'Design and development', type: 'Client website', year: '2026',
    intro: 'Panorama helps clients buy, sell and manage real estate. Its two divisions needed distinct ways into the same website.',
    credit: 'I designed and built the responsive site in French and English. My work covered the information architecture, page layouts and front-end implementation.',
    problem: 'Someone looking for a property and someone planning a development need different kinds of help. Both have to understand which division to contact before they know the firm’s terminology.',
    decision: 'Two ways in',
    rationale: 'I placed brokerage and advisory next to short descriptions of what each team does. Both choices sit near the top of the page, with the same order and visual hierarchy in each language. On small screens, the two links stack.',
    result: 'The French and English homepages are live. Each gives visitors a direct route to either division, alongside separate links for public sector work and contact.',
    figures: [
      ['panorama', 'Architectural model from the Panorama Advisory project'],
      ['panorama-en', 'Panorama homepage showing both divisions in English'],
      ['panorama-fr', 'The same service choices on the French homepage']
    ],
    links: [['English site', 'https://panoramaadvisory.ca/en/'], ['French site', 'https://panoramaadvisory.ca/'], ['Original project', 'https://portfolio.avi-yansah.workers.dev/work/panorama.html']]
  },
  {
    slug: 'quran', title: 'Liputan6 Quran', category: 'Product design & UX',
    summary: 'Finding a passage and picking up where you left off.',
    role: 'Product design and UX', type: 'KLY digital product', year: '2026',
    intro: 'People come to the Quran reader with different starting points. Some know a verse number. Others just want to carry on reading.',
    credit: 'I worked on the reading flows, responsive layouts and interactive prototypes. The Liputan6 product and engineering teams took the design into production.',
    problem: 'A long list of chapters is useful for browsing. It gives someone looking for a particular verse, or returning to yesterday’s reading, a much longer route.',
    decision: 'Search and resume',
    rationale: 'I put a single search field above the chapter list. Its example shows two ways to search, by name or by a reference such as 2:255. The next row offers a return to the last passage. Inside the reader, audio and commentary are available at the verse.',
    result: 'The live reader supports search, a shortcut back to the last passage, and audio controls for individual verses. These screens show the published product.',
    figures: [
      ['quran', 'Liputan6 Quran search and Continue Reading shortcut'],
      ['quran-search', 'Search and the chapter directory'],
      ['quran-reader', 'Al-Fatihah reader with audio, translation and verse controls']
    ],
    links: [['Open the reader', 'https://www.liputan6.com/quran'], ['Original project', 'https://portfolio.avi-yansah.workers.dev/work/quran.html']]
  }
];

export const experiments = [
  { title:'Tiga Lereng', key:'tiga', other:'tiga-flavor', url:'https://tiga-lereng.avi-yansah.workers.dev/', alt:'A strawberry and basil soda with floating botanical ingredients', second:'The flavor introduction' },
  { title:'Maison Veyra', key:'maison-home', other:'maison-plan', url:'https://quiet-courtyard.avi-yansah.workers.dev/', alt:'The finished house at dusk', second:'Floor plan and front elevation' },
  { title:'District Lens', key:'district', other:'district-bridge', url:'https://district-lens.avi-yansah.workers.dev/', alt:'Blue three-dimensional model of two districts', second:'A bridge between two highlighted blocks' }
];

export const notes = [
  {
    id: 'verse', title: 'A verse in one search',
    summary: 'A reader might remember a chapter name or just a number. Both belong in the same search box.',
    paragraphs: [
      'Try looking for the same passage in two ways. One person might type “Al-Baqarah” and look through the chapter. Another might come straight from a message containing “2:255”.',
      'For Liputan6 Quran, I used the example inside the field to show that either input works. That leaves one less decision to make before typing. A separate shortcut takes returning readers back to their last verse.'
    ],
    link: ['/work/quran/', 'Liputan6 Quran']
  },
  {
    id: 'languages', title: 'One layout, two languages',
    summary: 'Panorama’s service names change length in translation. Here’s a quick way to check both versions on a phone.',
    paragraphs: [
      '“Conseil et gestion” becomes “Advisory and management” in English. The longer label needs more room, and the description underneath can change the height of the whole panel. A neatly aligned pair of links on a desktop tells you very little about the same pair on a phone.',
      'My check is to put both language versions side by side at the narrowest width. Can I still see where each service leads? Does the second option look just as important? Those questions are more useful than trying to match every line break.'
    ],
    link: ['/work/panorama/', 'Panorama Advisory']
  },
  {
    id: 'flavor', title: 'What does a flavor feel like?',
    summary: 'For Tiga Lereng, I split each drink into a first taste and a finish so the three flavors are easy to compare.',
    paragraphs: [
      'A spinning bottle can show you the label. It can’t tell you what stays with you after the first sip. In the Tiga Lereng concept, I tried describing that moment in two short lines.',
      'Strawberry comes first, then basil. The citrus drink starts sharp and finishes with a little salt. Repeating that rhythm across all three drinks makes it possible to compare them at a glance, even if you skip the animation.'
    ],
    link: [experiments[0].url, 'Tiga Lereng']
  }
];
