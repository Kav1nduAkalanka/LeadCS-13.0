import { ArrowUpRight, Mail } from 'lucide-react';
import { MODEL_CREDITS, NAV, SITE } from '../data';
import { scrollToTarget } from '../lib/motion';
import Logo from './Logo';
import SectionHeading from './SectionHeading';
import { palm, pyramid, ridge } from './hero/shapes';

export default function Contact() {
  const [gs, gl] = pyramid(800, 392, 360, 175, 'left');
  const [ls, ll] = pyramid(560, 396, 230, 110, 'right');
  const [rs, rl] = pyramid(1040, 394, 260, 125, 'left');

  return (
    <footer id="contact" className="relative -mt-px overflow-hidden bg-night text-papyrus">
      {/* Papyrus → dusk dune edge */}
      <svg viewBox="0 0 1600 140" preserveAspectRatio="none" aria-hidden="true" className="block h-[70px] w-full bg-papyrus md:h-[120px]">
        <path d={ridge([[-100, 120], [260, 60], [620, 100], [980, 40], [1340, 90], [1700, 50]], 160)} fill="#120c08" />
      </svg>

      <div className="relative mx-auto max-w-[1440px] px-5 pb-14 pt-20 md:px-10 md:pt-32">
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <SectionHeading tone="light" eyebrow="The journey continues" title="Claim your place in the kingdom" />
          <a
            href={SITE.registerFormUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-gold group inline-flex h-16 w-fit shrink-0 items-center gap-3 rounded-full px-10 font-nav text-[13px] font-semibold uppercase tracking-[0.26em]"
          >
            Register now
            <ArrowUpRight size={18} strokeWidth={1.6} className="transition-transform duration-700 ease-[var(--ease-expo)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>

        <div className="mt-24 grid gap-12 border-t border-gold/20 pt-12 md:grid-cols-3">
          <div>
            <p className="eyebrow text-papyrus/50">Write to us</p>
            <a href={`mailto:${SITE.email}`} className="mt-4 inline-flex items-center gap-2.5 font-monument text-lg font-medium tracking-[0.02em] transition-colors duration-500 hover:text-gold md:text-xl">
              <Mail size={18} strokeWidth={1.6} /> {SITE.email}
            </a>
          </div>
          <div>
            <p className="eyebrow text-papyrus/50">Follow the journey</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {SITE.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-full border border-papyrus/20 px-5 text-[13px] font-medium tracking-[0.04em] transition-colors duration-500 hover:border-gold hover:text-gold">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="Footer">
            <p className="eyebrow text-papyrus/50">Explore</p>
            <ul className="mt-4 grid grid-cols-2 gap-y-2.5">
              {NAV.map((n) => {
                const isTeamPage = typeof window !== 'undefined' && window.location.pathname.includes('team');
                const href = n.id === 'team' ? '/team.html' : isTeamPage ? (n.id === 'home' ? '/' : `/#${n.id}`) : `#${n.id}`;
                return (
                  <li key={n.id}>
                    <a
                      href={href}
                      onClick={(e) => {
                        if (n.id === 'team' || (isTeamPage && n.id !== 'contact')) return;
                        e.preventDefault();
                        scrollToTarget(`#${n.id}`);
                      }}
                      className="font-nav text-[13px] font-medium uppercase tracking-[0.2em] text-papyrus/80 transition-colors duration-500 hover:text-gold"
                    >
                      {n.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      {/* Closing sunset — mirrors the hero */}
      <div aria-hidden="true" className="relative h-[36vh] min-h-[260px]">
        <svg viewBox="0 0 1600 480" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#120c08" />
              <stop offset="0.45" stopColor="#4a1d0e" />
              <stop offset="0.78" stopColor="#a8421b" />
              <stop offset="1" stopColor="#e5873b" />
            </linearGradient>
            <radialGradient id="f-glow" cx="800" cy="350" r="340" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff7df" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff7df" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="480" fill="url(#f-sky)" />
          <circle cx="800" cy="350" r="340" fill="url(#f-glow)" />
          <circle cx="800" cy="340" r="76" fill="#fff7df" />
          <g fill="#4a1f10">
            <path d={ls} /><path d={rs} /><path d={gs} />
          </g>
          <g fill="#7a3519">
            <path d={ll} /><path d={rl} /><path d={gl} />
          </g>
          <g fill="#120c08">
            {palm(170, 445, 165, -12).map((d, i) => <path key={i} d={d} />)}
            {palm(1440, 445, 180, 14).map((d, i) => <path key={`r${i}`} d={d} />)}
            <path d={ridge([[-100, 412], [300, 402], [800, 442], [1300, 398], [1700, 412]], 560)} />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-5 pb-6 text-[13px] text-papyrus/60 md:flex-row md:px-10">
          <Logo className="text-papyrus" />
          <p>© {new Date().getFullYear()} {SITE.org} · {SITE.name} {SITE.edition}</p>
          <p className="text-[11px] text-papyrus/40">{SITE.artCredit}</p>
        </div>
      </div>
      <p className="mx-auto max-w-[1440px] px-5 pb-6 text-center text-[10.5px] leading-relaxed text-papyrus/40 md:px-10">
        3D models via Sketchfab, adapted:{' '}
        {MODEL_CREDITS.map((m, i) => (
          <span key={m.url}>
            {i > 0 && ' · '}
            <a href={m.url} target="_blank" rel="noreferrer" className="underline decoration-papyrus/20 underline-offset-2 hover:text-papyrus/70">
              {m.title}
            </a>{' '}
            by {m.author} ({m.license})
          </span>
        ))}
      </p>
    </footer>
  );
}
