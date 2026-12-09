import DuneGlider from './DuneGlider';
import SectionHeading from './SectionHeading';

export default function Play() {
  return (
    <section id="play" className="grain relative -mt-px bg-papyrus pb-32 pt-8 text-ink md:pb-44">
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading eyebrow="Chapter IV — A little trial" title="Ride the dunes" intro="Every leader starts with a single leap. Hold to dive, let go to fly — and see how far you travel before the sun sets." />
        <div className="mt-14 md:mt-16">
          <DuneGlider />
        </div>
        <p className="mt-4 font-nav text-[12px] uppercase tracking-[0.22em] text-ink-muted">Desktop: hold Space · Mobile: press and hold</p>
      </div>
    </section>
  );
}
