/* ==========================================================================
   LeadCS 13.0 — content & asset config.
   Replace the [INSERT_...] placeholders with your real assets/links.
   ========================================================================== */

export const SITE = {
  name: 'LeadCS',
  edition: '13.0',
  org: 'AIESEC in CS',
  dates: 'Feb 13 & 14',
  tagline: 'Two days of leadership, trials, and community',

  /** [INSERT_LOGO_PATH] — e.g. '/assets/aiesec-in-cs-logo.svg'. Empty = built-in wordmark. */
  logoSrc: '',

  /** Where every Register CTA points. Swap for your Tally / Google Form link. */
  registerUrl: '#contact',
  /** [INSERT_REGISTRATION_FORM_URL] — final "Register now" button in the footer. */
  registerFormUrl: '#',

  /** Hero vector pyramid artwork (leave empty to use procedural SVG layers). */
  heroBgSrc: '/assets/hero-egypt.png',

  /** Ambient music track for the Lusion-style navbar audio toggle. */
  ambientAudioSrc: '/assets/anticipation-theme.mp3',

  /** Subtle duotone backdrop behind Chapter I — The Prophecy (leave empty to disable). */
  prophecyBgSrc: '/assets/prophecy-crowd.jpg',

  /** YouTube ID for last year's LeadCS 12.0 Aftermovie (https://youtu.be/57OhlDfq90Q). */
  aftermovieYoutubeId: '57OhlDfq90Q',

  /** Optional muted MP4 loop for the Aftermovie preview card (leave empty to use the YouTube cover without flashing). */
  aftermoviePreviewSrc: '',

  /** Fallback MP4 if no YouTube ID is configured. */
  aftermovieSrc: '/assets/prophecy-intro-10s.mp4',
  aftermoviePoster: '',

  email: 'hello@leadcs.example',
  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'LinkedIn', href: '#' },
    { label: 'TikTok', href: '#' },
  ],
};

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'venue', label: 'Venue' },
  { id: 'merch', label: 'Merch' },
  { id: 'faq', label: 'FAQ' },
  { id: 'team', label: 'Conference Team' },
  { id: 'contact', label: 'Contact' },
] as const;

export type Photo = {
  /** [INSERT_PHOTO_URLS] — leave empty to show a vector placeholder. */
  src: string;
  caption: string;
  detail: string;
  shape: 'landscape' | 'portrait';
  palette: [string, string, string];
};

export const PHOTOS: Photo[] = [
  { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80', caption: 'Opening Ceremony', detail: 'Day 01 · The gates open', shape: 'landscape', palette: ['#2a140c', '#b63b24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80', caption: 'The Obstacle Course', detail: 'Day 01 · Outbound trials', shape: 'portrait', palette: ['#421b0d', '#c85a24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=900&q=80', caption: 'Keynote Session', detail: 'Day 01 · Voices of leadership', shape: 'landscape', palette: ['#120c08', '#8c5214', '#e8b243'] },
  { src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80', caption: 'Team Huddle', detail: 'Day 01 · Collective strategy', shape: 'portrait', palette: ['#1c4e63', '#8c5214', '#f2e6cc'] },
  { src: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80', caption: 'Cultural Night', detail: 'Day 01 · Under the stars', shape: 'landscape', palette: ['#120c08', '#6b2a14', '#e8b243'] },
  { src: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80', caption: 'Rebuild the Pyramid', detail: 'Day 02 · Built together', shape: 'portrait', palette: ['#3d1a0e', '#b63b24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80', caption: 'Closing Circle', detail: 'Day 02 · Final reflection', shape: 'landscape', palette: ['#5c2412', '#c85a24', '#fff3cf'] },
  { src: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=900&q=80', caption: 'The 12.0 Family', detail: 'Day 02 · Until next time', shape: 'portrait', palette: ['#1c4e63', '#b63b24', '#f3b75e'] },
];

export type Member = { name: string; role: string; photo: string; linkedin: string };

export const TEAM: Member[] = [
  { name: 'Member Name', role: 'Organizing Committee President', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Delegate Experience', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Marketing', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Programme', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Logistics', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Finance & Partnerships', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Talent', photo: '', linkedin: '#' },
  { name: 'Member Name', role: 'OCVP — Digital', photo: '', linkedin: '#' },
];

export type MerchKind = 'tee' | 'hoodie' | 'tote' | 'cap';
export type MerchItem = {
  name: string;
  kind: MerchKind;
  price: string;
  color: string;
  altColor: string;
  note: string;
  spec: string;
  sizes?: string[];
  /** Optional real product shots: [front, back]. */
  images?: [string, string];
};

export const MERCH: MerchItem[] = [
  {
    name: 'LeadCS 13.0 Oversized Tee',
    kind: 'tee',
    price: 'LKR —',
    color: '#1e140d',
    altColor: '#1e140d',
    note: '240gsm combed cotton · Back print',
    spec: 'Relaxed drop-shoulder fit with screen-printed LeadCS 13.0 back graphic and chest emblem.',
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    name: 'Nile Lapis Hoodie',
    kind: 'hoodie',
    price: 'LKR —',
    color: '#1c4e63',
    altColor: '#1c4e63',
    note: '380gsm fleece · Deep lapis',
    spec: 'Heavyweight brushed fleece hoodie with woven drawcords and embroidered chest crest.',
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    name: 'Canvas Conference Tote',
    kind: 'tote',
    price: 'LKR —',
    color: '#d4b483',
    altColor: '#b63b24',
    note: '12oz canvas · Sand & terracotta',
    spec: 'Reinforced everyday carryall sized for notebooks, water bottles, and conference gear.',
  },
  {
    name: 'Embroidered Sun Cap',
    kind: 'cap',
    price: 'LKR —',
    color: '#b63b24',
    altColor: '#1e140d',
    note: 'Washed twill · Adjustable strap',
    spec: '6-panel unstructured cotton twill cap with front emblem and 13.0 back stitch.',
  },
];

export const VENUE = {
  eyebrow: 'Conference Venue',
  name: 'Venue Announcement Soon',
  location: 'Colombo, Sri Lanka',
  dates: 'February 13 & 14 · 8:00 AM Check-in',
  summary:
    'Two days of indoor keynotes, breakout spaces, and open-air outbound grounds — set up for team challenges by day and cultural night under the open sky.',
  imageSrc: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=80',
  mapsUrl: '#contact',
  highlights: [
    { label: 'Main Plenary', value: 'Keynotes & Opening' },
    { label: 'Outbound Grounds', value: 'Day 01 Team Trials' },
    { label: 'Breakout Halls', value: 'Workshops & Case Rooms' },
    { label: 'Open Courtyard', value: 'Cultural Night & Dinner' },
  ],
};

export type FaqItem = { q: string; a: string };

export const FAQS: FaqItem[] = [
  {
    q: 'Who can attend LeadCS 13.0?',
    a: 'LeadCS 13.0 is open to AIESEC in CS members, new recruits, and university delegates looking to build practical leadership and teamwork experience over two intensive days.',
  },
  {
    q: 'What is included in the delegate registration?',
    a: 'Your pass covers full access to both days of sessions, outbound team activities, cultural night, conference meals/refreshments, and your official delegate kit.',
  },
  {
    q: 'What should I bring or wear?',
    a: 'Wear comfortable, breathable clothing and closed-toe shoes for Day 1 outbound trials, plus an outfit for Cultural Night. Bring a reusable water bottle and a notebook.',
  },
  {
    q: 'How do merch pre-orders work?',
    a: 'Reserve your size and pieces through the registration or pre-order form. Payments and pickup details are confirmed by the Organizing Committee before the conference.',
  },
  {
    q: 'Is accommodation or transport provided?',
    a: 'Details on transport routes and overnight arrangements (where applicable) will be shared with confirmed delegates once the venue is finalized.',
  },
  {
    q: 'How can I reach the Organizing Committee?',
    a: 'Use the email or social channels in the footer below, or reach out directly to your VP/OC contact in AIESEC in CS.',
  },
];
