/* ==========================================================================
   LeadCS 13.0 — content & asset config.
   Replace the [INSERT_...] placeholders with your real assets/links.
   ========================================================================== */

export const SITE = {
  name: 'LeadCS',
  edition: '13.0',
  org: 'AIESEC in CS',
  dates: 'Feb 13 & 14',
  tagline: 'Not one shall wear the crown alone',

  /** Attribution for the stock illustrations in /assets/art (Freepik free licence requires it). */
  artCredit: 'Illustrations designed by Freepik',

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
  /** Optional real product shots: [front, back]. */
  images?: [string, string];
};

export const MERCH: MerchItem[] = [
  { name: 'Prophecy Tee', kind: 'tee', price: 'LKR —', color: '#1e140d', altColor: '#1e140d', note: 'Hover to see the back print' },
  { name: 'Dune Hoodie', kind: 'hoodie', price: 'LKR —', color: '#1c4e63', altColor: '#1c4e63', note: 'Heavyweight, Nile lapis' },
  { name: 'Cartouche Tote', kind: 'tote', price: 'LKR —', color: '#d4b483', altColor: '#b63b24', note: 'Two colourways' },
  { name: 'Sun Disk Cap', kind: 'cap', price: 'LKR —', color: '#b63b24', altColor: '#1e140d', note: 'Embroidered emblem' },
];

/* ---------- Intro film (scroll-driven vector movie at the top of the page) ---------- */
export const FILM = {
  /** Shown over the sandstorm: "<presenter> presents". */
  presenter: 'AIESEC in University of Moratuwa',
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
    'LeadCS is the leadership seminar of AIESEC in CS — two days where a new generation discovers that leadership is not about occupying a throne. It is about earning trust, taking responsibility, and rising together.',
  facts: [
    { value: '02 DAYS', label: 'Duration' },
    { value: 'FEB 13 & 14', label: 'Dates' },
    { value: 'TBA', label: 'Venue' },
  ],
  playLabel: 'Watch the LeadCS 12.0 aftermovie',
};

/** 3D models in the intro walk (public/assets/hall, shrunk by scripts/optimize-hall.mjs). CC BY needs this credit in the footer. */
export const MODEL_CREDITS = [
  { title: 'Egypt Chamber for AR & VR Games', author: 'arloopa', url: 'https://sketchfab.com/3d-models/egypt-chamber-for-ar-vr-games-80f945448d7146edb32b78a14caa0910', license: 'Sketchfab Standard' },
  { title: 'Egyptian Door', author: 'unreal.guru', url: 'https://sketchfab.com/3d-models/egyptian-door-8117c32e4d9f4d70935dd197d89abf0f', license: 'CC BY 4.0' },
  { title: 'Egyptian temple torch', author: 'saltoc in training', url: 'https://sketchfab.com/3d-models/egyptian-temple-torch-083866f469a247a5947068a4392ec3de', license: 'CC BY 4.0' },
];
