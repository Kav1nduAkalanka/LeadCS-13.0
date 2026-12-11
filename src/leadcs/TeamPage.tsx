import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowLeft } from 'lucide-react';
import { prefersReducedMotion, setLenis } from './lib/motion';
import ScrollProgress from './components/ScrollProgress';
import Navbar from './components/Navbar';
import Team from './components/Team';
import Contact from './components/Contact';

gsap.registerPlugin(ScrollTrigger);

export default function TeamPage() {
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    setLenis(lenis);
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  // measure again once images and web fonts have changed the layout
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    return () => window.removeEventListener('load', refresh);
  }, []);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[300] rounded-full bg-gold px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <Navbar currentPage="team" />
      <main id="main" className="bg-papyrus pt-20 md:pt-24">
        <div className="mx-auto max-w-[1440px] px-5 pt-4 md:px-10">
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-papyrus-deep/50 px-4 py-2 font-nav text-[12px] font-semibold uppercase tracking-[0.18em] text-ink transition-colors hover:border-gold hover:bg-gold hover:text-night"
          >
            <ArrowLeft size={15} />
            Back to LeadCS 13.0
          </a>
        </div>
        <Team />
      </main>
      <Contact />
    </>
  );
}
