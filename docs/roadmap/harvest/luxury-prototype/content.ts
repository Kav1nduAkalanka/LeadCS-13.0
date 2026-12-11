/* ==========================================================================
   LeadCS 13.0 — luxury prototype content.
   Self-contained so the prototype doesn't depend on the main site's data.ts.
   Items marked TBD are placeholders to confirm with the OC.
   ========================================================================== */

export const EVENT = {
  name: 'LeadCS',
  edition: '13.0',
  numeral: 'XIII',
  org: 'AIESEC in CS',
  dates: 'February 13 · 14',
  /** TBD: confirm the year and the opening time. Drives the countdown. */
  start: '2027-02-13T08:00:00+05:30',
  /** TBD */
  venue: 'Venue to be announced',
  /** TBD: the registration form link. */
  registerUrl: '#claim',
  aftermovieId: '57OhlDfq90Q',
  /** TBD */
  email: 'hello@leadcs.example',
  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'LinkedIn', href: '#' },
    { label: 'TikTok', href: '#' },
  ],
};

/** The prologue, over the turning gold capstone. */
export const PROLOGUE = {
  intro: 'Thousands of years ago, a Pharaoh carved one last prophecy.',
  prophecy: ['When the sands shift and the old kingdom awakens,', 'a new generation shall rise.'],
};

/** The reveal, while the capstone splits into many blocks. */
export const REVEAL = {
  crown: 'Not one shall wear the crown alone.',
  together: 'For the future belongs to those who lead together.',
};

export const ABOUT = {
  heading: ['Leadership isn’t about', 'occupying a throne.'],
  body: [
    'It’s about earning the trust of others, taking responsibility, and empowering people to move forward together.',
    'LeadCS is the leadership development seminar of AIESEC in CS. Over two days, delegates are tested, taught and challenged to lead not alone, but as one.',
  ],
  facts: [
    { label: 'Dates', value: 'February 13 · 14' },
    { label: 'Format', value: 'Seminar & outbound trials' },
    { label: 'Edition', value: 'The thirteenth' },
    { label: 'Venue', value: 'To be announced' },
  ],
};

export type Trial = { numeral: string; name: string; text: string; emblem: 'gate' | 'compass' | 'pyramid' };

export const TRIALS: Trial[] = [
  {
    numeral: 'I',
    name: 'The Obstacle Course',
    text: 'Cross the tomb’s challenges side by side. No one reaches the treasure alone.',
    emblem: 'gate',
  },
  {
    numeral: 'II',
    name: 'Pharaoh’s Treasure Hunt',
    text: 'Read the map, weigh the clues, divide the kingdom. Strategy over speed.',
    emblem: 'compass',
  },
  {
    numeral: 'III',
    name: 'Rebuild the Pyramid',
    text: 'One structure, many hands, a closing clock. Built only by those who trust each other.',
    emblem: 'pyramid',
  },
];

/** Placeholder photos (Unsplash). Replace with real LeadCS 12.0 photos in /public/assets. */
export const PHOTOS = [
  { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80', caption: 'Opening ceremony' },
  { src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80', caption: 'The obstacle course' },
  { src: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=900&q=80', caption: 'Keynote session' },
  { src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80', caption: 'Team huddle' },
  { src: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80', caption: 'Cultural night' },
  { src: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=900&q=80', caption: 'Rebuild the pyramid' },
  { src: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80', caption: 'Closing circle' },
];

export type Relic = { name: string; kind: 'tee' | 'hoodie' | 'tote' | 'cap'; note: string; price: string };

/** TBD: names, prices and product photos. */
export const RELICS: Relic[] = [
  { name: 'The Prophecy Tee', kind: 'tee', note: 'Heavy cotton, gold-foil back print', price: 'LKR —' },
  { name: 'The Dune Hoodie', kind: 'hoodie', note: 'Brushed fleece, embroidered crest', price: 'LKR —' },
  { name: 'The Cartouche Tote', kind: 'tote', note: 'Natural canvas, two colourways', price: 'LKR —' },
  { name: 'The Sun Disk Cap', kind: 'cap', note: 'Structured, embroidered emblem', price: 'LKR —' },
];

/** TBD: names and portraits. */
export const KEEPERS = [
  { name: 'To be revealed', role: 'Organising Committee President', glyph: '𓋹' },
  { name: 'To be revealed', role: 'Delegate Experience', glyph: '𓂀' },
  { name: 'To be revealed', role: 'Marketing', glyph: '𓆣' },
  { name: 'To be revealed', role: 'Programme', glyph: '𓇳' },
  { name: 'To be revealed', role: 'Logistics', glyph: '𓊽' },
  { name: 'To be revealed', role: 'Finance & Partnerships', glyph: '𓋴' },
  { name: 'To be revealed', role: 'Talent', glyph: '𓅃' },
  { name: 'To be revealed', role: 'Digital', glyph: '𓏏' },
];
