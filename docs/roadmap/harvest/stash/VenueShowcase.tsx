import { MapPin, Calendar, ArrowUpRight } from 'lucide-react';
import { VENUE } from '../data';
import { scrollToTarget } from '../lib/motion';

export default function VenueShowcase() {
  return (
    <section id="venue" className="relative -mt-px bg-papyrus py-24 text-ink md:py-36">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Architectural / Venue Visual */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[28px] bg-papyrus-deep shadow-[0_24px_60px_-20px_rgba(30,20,13,0.22)]">
              <img
                src={VENUE.imageSrc}
                alt={VENUE.name}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/65 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 p-6 text-papyrus md:p-8">
                <span className="inline-flex items-center gap-2 rounded-full bg-night/75 px-4 py-1.5 font-nav text-[11px] uppercase tracking-[0.18em] backdrop-blur">
                  <MapPin size={14} className="text-gold" />
                  {VENUE.location}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-night/75 px-4 py-1.5 font-nav text-[11px] uppercase tracking-[0.18em] backdrop-blur">
                  <Calendar size={14} className="text-gold" />
                  {VENUE.dates}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Editorial Details & Spaces */}
          <div className="lg:col-span-5">
            <p className="font-nav text-[12px] font-semibold uppercase tracking-[0.26em] text-terracotta">
              {VENUE.eyebrow}
            </p>
            <h2 className="mt-4 font-monument text-[clamp(2rem,3.8vw,3.1rem)] font-bold leading-[1.08] text-ink">
              {VENUE.name}
            </h2>
            <p className="mt-5 text-[16px] leading-relaxed text-ink-muted md:text-[17px]">
              {VENUE.summary}
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-ink/12 py-6">
              {VENUE.highlights.map((h) => (
                <div key={h.label}>
                  <dt className="font-nav text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                    {h.label}
                  </dt>
                  <dd className="mt-1 font-monument text-[15px] font-semibold text-ink">
                    {h.value}
                  </dd>
                </div>
              ))}
            </dl>

            <a
              href={VENUE.mapsUrl}
              onClick={(e) => {
                if (VENUE.mapsUrl.startsWith('#')) {
                  e.preventDefault();
                  scrollToTarget(VENUE.mapsUrl);
                }
              }}
              className="mt-8 inline-flex h-12 items-center gap-2.5 rounded-full bg-night px-7 font-nav text-[12px] font-semibold uppercase tracking-[0.18em] text-gold transition-transform duration-300 hover:-translate-y-0.5"
            >
              <span>Get Venue Updates</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
