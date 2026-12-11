/* ==========================================================================
   LeadCS 13.0 — content & asset config.
   Replace the [INSERT_...] placeholders with your real assets/links.
   Every placeholder value is marked TBD: `git grep TBD` lists what's left.
   ========================================================================== */

export const SITE = {
  name: 'LeadCS',
  edition: '13.0',
  org: 'AIESEC in University of Moratuwa',
  /** The short form after "aiesec" in the built-in wordmark (the full name doesn't fit a phone navbar). */
  orgShort: 'in UoM',
  /** TBD: confirm with the OC. */
  dates: 'Feb 13 & 14',
  tagline: 'Not one shall wear the crown alone',

  /** Attribution for the stock illustrations in /assets/art (Freepik free licence requires it). */
  artCredit: 'Illustrations designed by Freepik',

  /** [INSERT_LOGO_PATH] — e.g. '/assets/aiesec-uom-logo.svg'. Empty = built-in wordmark. */
  logoSrc: '',

  /** Where every Register CTA points. Swap for your Tally / Google Form link. */
  registerUrl: '#contact',
  /** TBD [INSERT_REGISTRATION_FORM_URL] — final "Register now" button in the footer. */
  registerFormUrl: '#',

  /** Hero vector pyramid artwork (leave empty to use procedural SVG layers). */
  heroBgSrc: '/assets/hero-egypt.png',

  /** Ambient music track for the Lusion-style navbar audio toggle. */
  ambientAudioSrc: '/assets/anticipation-theme.mp3',
  /** Egypt-themed music that takes over once the door's golden light has blinded the visitor.
      Drop an MP3 in public/assets/ and put its path here; empty = the anticipation track keeps playing. */
  themeAudioSrc: '',

  /** Subtle duotone backdrop behind Chapter I — The Prophecy (leave empty to disable). */
  prophecyBgSrc: '/assets/prophecy-crowd.jpg',

  /** YouTube ID for last year's LeadCS 12.0 Aftermovie (https://youtu.be/57OhlDfq90Q). */
  aftermovieYoutubeId: '57OhlDfq90Q',

  /** Optional muted MP4 loop for the Aftermovie preview card (leave empty to use the YouTube cover without flashing). */
  aftermoviePreviewSrc: '',

  /** Fallback MP4 if no YouTube ID is configured. */
  aftermovieSrc: '/assets/prophecy-intro-10s.mp4',
  aftermoviePoster: '',

  /** TBD */
  email: 'hello@leadcs.example',
  /** TBD: real profile links. */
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
  { id: 'team', label: 'Conference Team' },
  { id: 'merch', label: 'Merch' },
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

/** TBD: replace the Unsplash placeholders with LeadCS 12.0 photos in /public/assets/photos. */
export const PHOTOS: Photo[] = [
  { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80', caption: 'Opening Ceremony', detail: 'Day 01 · The gates open', shape: 'landscape', palette: ['#2a140c', '#b63b24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80', caption: 'The Obstacle Course', detail: 'Day 01 · Outbound trials', shape: 'portrait', palette: ['#421b0d', '#c85a24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=900&q=80', caption: 'Keynote Session', detail: 'Day 01 · Voices of leadership', shape: 'landscape', palette: ['#120c08', '#8c5214', '#e8b243'] },
  { src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80', caption: 'Team Huddle', detail: 'Day 01 · Collective strategy', shape: 'portrait', palette: ['#1c4e63', '#8c5214', '#f2e6cc'] },
  { src: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80', caption: 'Cultural Night', detail: 'Day 01 · Under the stars', shape: 'landscape', palette: ['#120c08', '#6b2a14', '#e8b243'] },
  { src: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80', caption: 'Rebuild the Pyramid', detail: 'Day 02 · Built together', shape: 'portrait', palette: ['#3d1a0e', '#b63b24', '#f3b75e'] },
  { src: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80', caption: 'Closing Circle', detail: 'Day 02 · The prophecy fulfilled', shape: 'landscape', palette: ['#5c2412', '#c85a24', '#fff3cf'] },
  { src: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=900&q=80', caption: 'The 12.0 Family', detail: 'Day 02 · Until next time', shape: 'portrait', palette: ['#1c4e63', '#b63b24', '#f3b75e'] },
];

export type Member = { name: string; role: string; photo: string; linkedin: string };

/** TBD: names, photos and LinkedIn links. */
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
  /** One line about the material, cut and print (quick-look overlay). */
  spec: string;
  /** Sizes on offer; leave out for one-size items. */
  sizes?: string[];
  /** Optional real product shots: [front, back]. */
  images?: [string, string];
};

/** TBD: names, prices, sizes, product photos and how to order. */
export const MERCH: MerchItem[] = [
  {
    name: 'Prophecy Tee', kind: 'tee', price: 'LKR —', color: '#1e140d', altColor: '#1e140d', note: 'Hover to see the back print',
    spec: 'Relaxed drop-shoulder fit, 240gsm combed cotton, screen-printed LeadCS 13.0 back graphic and chest emblem.',
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    name: 'Dune Hoodie', kind: 'hoodie', price: 'LKR —', color: '#1c4e63', altColor: '#1c4e63', note: 'Heavyweight, Nile lapis',
    spec: 'Heavyweight 380gsm brushed fleece with woven drawcords and an embroidered chest crest.',
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    name: 'Cartouche Tote', kind: 'tote', price: 'LKR —', color: '#d4b483', altColor: '#b63b24', note: 'Two colourways',
    spec: 'Reinforced 12oz canvas carryall, sized for notebooks, water bottles and conference gear.',
  },
  {
    name: 'Sun Disk Cap', kind: 'cap', price: 'LKR —', color: '#b63b24', altColor: '#1e140d', note: 'Embroidered emblem',
    spec: 'Six-panel washed cotton twill with an adjustable strap, front emblem and 13.0 back stitch.',
  },
];

/* ---------- Intro film (scroll-driven vector movie at the top of the page) ---------- */
export const FILM = {
  /** Shown over the sandstorm: "<presenter> presents". */
  presenter: SITE.org,
  /** Narration, one line per scene: [0] the kingdom by day, [1] dusk, [2] the prophecy chamber,
      [3] the ruins at night, [4] the torches are lit, [5] the door opens. */
  narration: [
    'Thousands of years ago, Egypt flourished under a mighty Pharaoh.',
    'But he knew no kingdom could survive on the strength of one ruler.',
    'Before he died, he carved a prophecy into the temple wall.',
    'Centuries passed. The kingdom fell, and the prophecy became legend.',
    'Until a new generation found the forgotten chamber.',
    'For the future belongs to those who lead together.',
  ],
  /** The prophecy carved in the chamber (two lines). */
  prophecy: ['Not one shall wear', 'the crown alone'],

};

/* ---------- Intro ("Into the pyramid": the 3D walk that opens the site) ---------- */
export const INTRO = {
  /** Subtitles shown one after another while the camera walks through the chamber. */
  subtitles: [
    'Thousands of years ago, Egypt flourished under a mighty Pharaoh.',
    'But he knew no kingdom could survive on the strength of one ruler.',
    'Before he died, he carved a prophecy into these walls:',
    '“Not one shall wear the crown alone.”',
    'Centuries passed. The kingdom fell, and the chamber was forgotten.',
    'Until a new generation found the door.',
  ],
  /** Read out by screen readers instead of the animation. */
  label: 'Into the pyramid: the story of LeadCS',
};

/* ---------- About (after the hero) ---------- */
export const ABOUT = {
  chapter: 'Chapter I · The Prophecy',
  title: ['One Kingdom,', 'Rising Together'],
  statement:
    'LeadCS is the leadership seminar of AIESEC in University of Moratuwa — two days where a new generation discovers that leadership is not about occupying a throne. It is about earning trust, taking responsibility, and rising together.',
  facts: [
    { value: '02 DAYS', label: 'Duration' },
    /** TBD */
    { value: 'FEB 13 & 14', label: 'Dates' },
    /** TBD */
    { value: 'TBA', label: 'Venue' },
  ],
  playLabel: 'Watch the LeadCS 12.0 aftermovie',
};

/* ---------- Throne Chamber: the prophecy, line by line ---------- */
export const PROPHECY = {
  crown: 'Not one shall wear the crown alone.',
  you: 'You.',
  together: 'Together.',
  /** The hero's last line, before the painted door opens. */
  empty: 'The throne is empty.',
};

/* ---------- The Three Trials ---------- */
export type Trial = { numeral: string; name: string; text: string; emblem: 'gate' | 'compass' | 'pyramid' };

/** TBD: confirm the wording with the OC. */
export const TRIALS: Trial[] = [
  { numeral: 'I', name: 'The Obstacle Course', text: 'Cross the tomb’s challenges side by side. No one reaches the treasure alone.', emblem: 'gate' },
  { numeral: 'II', name: 'Pharaoh’s Treasure Hunt', text: 'Read the map, weigh the clues, divide the kingdom. Strategy over speed.', emblem: 'compass' },
  { numeral: 'III', name: 'Rebuild the Pyramid', text: 'One structure, many hands, a closing clock. Built only by those who trust each other.', emblem: 'pyramid' },
];

/* ---------- Keepers: the OC teaser (full team on team.html) ---------- */
export type Keeper = { name: string; role: string; glyph: string };

/** TBD: names are revealed later; roles match TEAM. */
export const KEEPERS: Keeper[] = [
  { name: 'To be revealed', role: 'Organising Committee President', glyph: '𓋹' },
  { name: 'To be revealed', role: 'Delegate Experience', glyph: '𓂀' },
  { name: 'To be revealed', role: 'Marketing', glyph: '𓆣' },
  { name: 'To be revealed', role: 'Programme', glyph: '𓇳' },
  { name: 'To be revealed', role: 'Logistics', glyph: '𓊽' },
  { name: 'To be revealed', role: 'Finance & Partnerships', glyph: '𓋴' },
  { name: 'To be revealed', role: 'Talent', glyph: '𓅃' },
  { name: 'To be revealed', role: 'Digital', glyph: '𓏏' },
];

/* ---------- Countdown (Ascent) ---------- */
export const COUNTDOWN = {
  /** TBD: confirm the year, date and opening time with the OC. ISO time with the Sri Lanka offset. */
  start: '2027-02-13T08:00:00+05:30',
};

/* ---------- Venue (Ascent) ---------- */
/** TBD: name, location, map link and photo once the venue is confirmed. */
export const VENUE = {
  eyebrow: 'Conference Venue',
  name: 'Venue Announcement Soon',
  location: 'Sri Lanka',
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

/* ---------- Partners ---------- */
/** TBD: the presenting partner and the partner list, once announced. */
export const PARTNERS = {
  presenting: { name: 'To be announced', text: 'Our presenting partner walks beside LeadCS 13.0 from the first day to the last. Their name will be revealed soon.' },
  /** Logos: { name, logoSrc, url }. Empty = "announcements coming soon". */
  current: [] as { name: string; logoSrc: string; url: string }[],
  pitch: 'Want your name on these walls? Build LeadCS 13.0 with us.',
  cta: 'Become a partner',
};

/* ---------- FAQ (Apex) ---------- */
export type FaqItem = { q: string; a: string };

/** TBD: check every answer with the OC. */
export const FAQS: FaqItem[] = [
  {
    q: 'Who can attend LeadCS 13.0?',
    a: 'LeadCS 13.0 is open to AIESEC in University of Moratuwa members, new recruits, and university delegates looking to build practical leadership and teamwork experience over two intensive days.',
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
    a: 'Use the email or social channels in the footer below, or reach out directly to your VP/OC contact in AIESEC in University of Moratuwa.',
  },
];

/** 3D models (public/assets/hall and public/assets/world, shrunk by scripts/optimize-hall.mjs). CC BY needs this credit in the footer. */
export const MODEL_CREDITS = [
  { title: 'Egypt Chamber for AR & VR Games', author: 'arloopa', url: 'https://sketchfab.com/3d-models/egypt-chamber-for-ar-vr-games-80f945448d7146edb32b78a14caa0910', license: 'Sketchfab Standard' },
  { title: 'Egyptian Door', author: 'unreal.guru', url: 'https://sketchfab.com/3d-models/egyptian-door-8117c32e4d9f4d70935dd197d89abf0f', license: 'CC BY 4.0' },
  { title: 'Egyptian temple torch', author: 'saltoc in training', url: 'https://sketchfab.com/3d-models/egyptian-temple-torch-083866f469a247a5947068a4392ec3de', license: 'CC BY 4.0' },
  { title: 'Egyptian Temple', author: 'CG BANG!', url: 'https://sketchfab.com/3d-models/egyptian-temple-c46e7c4460ab4bea9628823a037068ed', license: 'CC BY 4.0' },
];
