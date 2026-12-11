import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { NAV, SITE } from '../data';
import { isMusicOn, pauseMusic, toggleMusic } from '../lib/audio';
import { scrollToTarget } from '../lib/motion';
import Logo from './Logo';

/** Four quiet bars: still when muted, gently moving while the music plays. */
function SoundBars({ active }: { active: boolean }) {
  return (
    <span aria-hidden="true" className={`sound-bars${active ? ' is-on' : ''}`}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * Lusion-inspired fixed-position floating header:
 * - Left: AIESEC in CS logo (adapts contrast on light papyrus vs dark night)
 * - Right: Fixed [ Sound ] + [ REGISTER ] + [ MENU •• ] pills
 * - Dropdown: Floating rounded menu card with sliding hover pill, right arrow reveal, and active dot.
 */
export default function Navbar({ currentPage = 'home' }: { currentPage?: 'home' | 'team' }) {
  const [active, setActive] = useState<string>(currentPage === 'team' ? 'team' : 'home');
  const [onLight, setOnLight] = useState(currentPage === 'team');
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(false);

  const clusterRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let triggers: ScrollTrigger[] = [];
    const raf = requestAnimationFrame(() => {
      if (currentPage === 'team') {
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          triggers = [
            ScrollTrigger.create({
              trigger: contactEl,
              start: 'top 70%',
              end: 'bottom bottom',
              refreshPriority: -1,
              onToggle: (self) => setActive(self.isActive ? 'contact' : 'team'),
            }),
          ];
        }
        ScrollTrigger.refresh();
        return;
      }
      triggers = NAV.filter(({ id }) => id !== 'team').map(({ id }) => {
        const el = document.getElementById(id);
        const target = el?.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
        return ScrollTrigger.create({
          trigger: target ?? `#${id}`,
          start: id === 'contact' ? 'top 70%' : 'top 45%',
          end: id === 'contact' ? 'bottom bottom' : 'bottom 45%',
          refreshPriority: -1,
          onToggle: (self) => self.isActive && setActive(id),
        });
      });
      ScrollTrigger.refresh();
    });

    const checkSurface = () => {
      const contactEl = document.getElementById('contact');
      const y = 48;
      const contactTop = contactEl ? contactEl.getBoundingClientRect().top : Infinity;
      if (currentPage === 'team') {
        setOnLight(contactTop > y);
        return;
      }
      const lightEl = document.getElementById('showcase') ?? document.getElementById('merch');
      const lightTop = lightEl ? lightEl.getBoundingClientRect().top : Infinity;
      setOnLight(lightTop <= y && contactTop > y);
    };
    checkSurface();
    window.addEventListener('scroll', checkSurface, { passive: true });
    window.addEventListener('resize', checkSurface, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      triggers.forEach((t) => t.kill());
      window.removeEventListener('scroll', checkSurface);
      window.removeEventListener('resize', checkSurface);
    };
  }, [currentPage]);

  useEffect(() => {
    if (!open) {
      setHovered(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (clusterRef.current && !clusterRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    setMusicOn(isMusicOn());
    const onAudio = (e: Event) => setMusicOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('leadcs:audio', onAudio);
    return () => {
      window.removeEventListener('leadcs:audio', onAudio);
      pauseMusic();
    };
  }, []);

  const hrefFor = (id: string) => {
    if (id === 'team') return '/team.html';
    if (currentPage === 'team') return id === 'home' ? '/' : `/#${id}`;
    return `#${id}`;
  };

  const go = (id: string) => (e: React.MouseEvent) => {
    if (id === 'team' && currentPage !== 'team') {
      setOpen(false);
      return; // normal navigation to /team.html
    }
    if (currentPage === 'team' && id !== 'team' && id !== 'contact') {
      setOpen(false);
      return; // normal navigation back to /leadcs.html#id
    }
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollToTarget(`#${id}`));
  };

  return (
    <header data-site-nav className="pointer-events-none fixed inset-x-0 top-0 z-50 transition-opacity duration-700">
      <nav aria-label="Primary" className="flex h-20 w-full items-center justify-between px-5 md:h-24 md:px-10 lg:px-12">
        {/* Brand Logo */}
        <a
          href={hrefFor('home')}
          onClick={go('home')}
          className={`pointer-events-auto transition-colors duration-300 ${onLight ? 'text-ink' : 'text-white [text-shadow:0_1px_14px_rgba(18,12,8,0.6)]'}`}
        >
          <Logo onLight={onLight} />
        </a>

        {/* Fixed-position Lusion Pill Cluster + Floating Menu Card */}
        <div ref={clusterRef} className="pointer-events-auto relative flex items-center gap-2 md:gap-3.5">
          {/* Sound toggle */}
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={musicOn}
            aria-label={musicOn ? 'Mute ambient music' : 'Play ambient music'}
            title={musicOn ? 'Mute ambient music' : 'Play ambient music'}
            className="grid h-12 w-12 place-items-center rounded-full border border-ink/10 bg-[#FAF4E8] text-ink shadow-[0_8px_24px_-10px_rgba(18,12,8,0.35)] transition-[background-color,transform] duration-300 ease-[var(--ease-expo)] hover:bg-white active:scale-95 md:h-[52px] md:w-[52px]"
          >
            <SoundBars active={musicOn} />
          </button>

          {/* REGISTER — the one gold element in the header */}
          <a
            href={SITE.registerUrl}
            onClick={SITE.registerUrl.startsWith('#') ? go(SITE.registerUrl.slice(1)) : undefined}
            className="btn-gold inline-flex h-12 items-center rounded-full px-5 font-nav text-[12px] font-semibold uppercase tracking-[0.18em] md:h-[52px] md:px-8 md:tracking-[0.26em]"
          >
            Register
          </a>

          {/* MENU / CLOSE Pill with vertical text roll & rotating 2-dot glyph */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="lusion-nav-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="group relative inline-flex h-12 items-center gap-2.5 rounded-full border border-ink/10 bg-[#FAF4E8] px-5 font-nav text-[12px] font-semibold uppercase tracking-[0.18em] md:gap-3.5 md:tracking-[0.26em] text-ink shadow-[0_8px_24px_-10px_rgba(18,12,8,0.35)] transition-[background-color,transform] duration-300 ease-[var(--ease-expo)] hover:bg-white active:scale-95 md:h-[52px] md:px-7"
          >
            <span className="relative block h-[1.15em] w-[4.2em] overflow-hidden text-left leading-[1.15]">
              <span
                className={`block transition-transform duration-500 ease-[var(--ease-expo)] ${
                  open ? '-translate-y-full' : 'translate-y-0'
                }`}
              >
                Menu
              </span>
              <span
                className={`absolute inset-x-0 top-full block transition-transform duration-500 ease-[var(--ease-expo)] ${
                  open ? '-translate-y-full' : 'translate-y-0'
                }`}
              >
                Close
              </span>
            </span>

            <span
              aria-hidden="true"
              className={`relative flex h-4 w-4 items-center justify-between transition-transform duration-500 ease-[var(--ease-expo)] ${
                open ? 'rotate-90' : 'rotate-0 group-hover:rotate-[55deg]'
              }`}
            >
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-ink" />
              <span className="h-[4.5px] w-[4.5px] rounded-full bg-ink" />
            </span>
          </button>

          {/* Floating Lusion Dropdown Menu Card */}
          <AnimatePresence>
            {open && (
              <motion.div
                id="lusion-nav-menu"
                role="dialog"
                aria-label="Site navigation"
                initial={{ opacity: 0, y: -12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                onPointerLeave={() => setHovered(null)}
                className="absolute right-0 top-[calc(100%+12px)] w-[min(88vw,330px)] origin-top-right overflow-hidden rounded-[28px] border border-ink/10 bg-[#FAF4E8] p-2.5 text-ink shadow-[0_28px_70px_-12px_rgba(18,12,8,0.5)]"
              >
                <ul className="flex flex-col gap-0.5">
                  {NAV.map(({ id, label }, idx) => {
                    const isActive = active === id;
                    const isHovered = hovered === id;
                    return (
                      <motion.li
                        key={id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.04 + idx * 0.035, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <a
                          href={hrefFor(id)}
                          onClick={go(id)}
                          aria-current={isActive ? 'true' : undefined}
                          onPointerEnter={() => setHovered(id)}
                          onFocus={() => setHovered(id)}
                          className="group/item relative flex h-12 items-center justify-between rounded-full px-5 font-nav text-[13px] font-semibold uppercase tracking-[0.2em] text-ink"
                        >
                          {isHovered && (
                            <motion.span
                              layoutId="lusion-menu-pill"
                              className="absolute inset-0 rounded-full bg-[#EAD9B5]"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}

                          <span
                            className={`relative z-10 transition-transform duration-300 ease-[var(--ease-expo)] ${
                              isHovered ? 'translate-x-1' : 'translate-x-0'
                            }`}
                          >
                            {label}
                          </span>

                          <span className="relative z-10 flex h-5 w-5 items-center justify-center">
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full bg-ink transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isActive && !isHovered ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                              }`}
                            />
                            <ArrowRight
                              size={17}
                              strokeWidth={2}
                              aria-hidden="true"
                              className={`absolute text-ink transition-[transform,opacity] duration-300 ease-[var(--ease-expo)] ${
                                isHovered ? 'translate-x-0 opacity-100' : '-translate-x-2.5 opacity-0'
                              }`}
                            />
                          </span>
                        </a>
                      </motion.li>
                    );
                  })}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </header>
  );
}
