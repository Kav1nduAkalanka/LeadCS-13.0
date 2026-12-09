import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PHOTOS, type Photo } from '../data';
import { getLenis, prefersReducedMotion } from '../lib/motion';
import InfiniteLayersShowcase from './InfiniteLayersShowcase';

// 2-column 3D scroll grid (16 items) + 7-column staggered full grid (28 items)
const SCROLL_GRID_PHOTOS = Array.from({ length: 16 }, (_, i) => PHOTOS[i % PHOTOS.length]);
const FULL_GRID_PHOTOS = Array.from({ length: 28 }, (_, i) => PHOTOS[i % PHOTOS.length]);
const HEADLINE_TEXT = 'LEADCS 12.0';

export default function PhotoSlideshow() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const fullGridRef = useRef<HTMLDivElement>(null);

  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    const isOpen = showcaseOpen || selectedPhoto !== null;
    if (isOpen) getLenis()?.stop();
    else getLenis()?.start();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPhoto) setSelectedPhoto(null);
        else if (showcaseOpen) setShowcaseOpen(false);
      }
    };
    if (isOpen) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showcaseOpen, selectedPhoto]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;
    const marqueeInner = marqueeRef.current;
    const textEl = textRef.current;
    const gridFull = fullGridRef.current;
    if (!section || !grid || !PHOTOS.length || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // 1. 3D staggered scroll grid items
      const imageWraps = Array.from(grid.querySelectorAll<HTMLElement>('.s3d-grid__imgwrap'));
      imageWraps.forEach((imageWrap, index) => {
        const imgEl = imageWrap.querySelector<HTMLElement>('.s3d-grid__img');
        const leftSide = index % 2 === 0;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: imageWrap,
            start: 'top bottom+=10%',
            end: 'bottom top-=25%',
            scrub: true,
          },
        });

        tl.from(imageWrap, {
          startAt: { autoAlpha: 1, filter: 'blur(0px) brightness(100%)' },
          z: 300,
          rotateX: 70,
          rotateZ: leftSide ? 5 : -5,
          xPercent: leftSide ? -40 : 40,
          skewX: leftSide ? -20 : 20,
          yPercent: 100,
          autoAlpha: 0,
          filter: 'blur(6px) brightness(115%)',
          ease: 'sine',
        }).to(imageWrap, {
          z: 300,
          rotateX: -50,
          rotateZ: leftSide ? -1 : 1,
          xPercent: leftSide ? -20 : 20,
          skewX: leftSide ? 10 : -10,
          autoAlpha: 0,
          filter: 'blur(4px) brightness(115%)',
          ease: 'sine.in',
        });

        if (imgEl) {
          tl.from(imgEl, { scaleY: 1.8, ease: 'sine' }, 0).to(imgEl, { scaleY: 1.8, ease: 'sine.in' }, '>');
        }
      });

      // 2. Horizontal marquee synced to the 3D scroll grid (visible only after header scrolls past)
      if (marqueeInner) {
        const markEl = marqueeInner.parentElement;
        if (markEl) gsap.set(markEl, { autoAlpha: 0 });
        gsap
          .timeline({
            scrollTrigger: {
              trigger: grid,
              start: 'top 22%',
              end: 'bottom 55%',
              scrub: true,
              onEnter: () => markEl && gsap.to(markEl, { autoAlpha: 1, duration: 0.25, overwrite: 'auto' }),
              onLeave: () => markEl && gsap.to(markEl, { autoAlpha: 0, duration: 0.25, overwrite: 'auto' }),
              onEnterBack: () => markEl && gsap.to(markEl, { autoAlpha: 1, duration: 0.25, overwrite: 'auto' }),
              onLeaveBack: () => markEl && gsap.to(markEl, { autoAlpha: 0, duration: 0.25, overwrite: 'auto' }),
            },
          })
          .fromTo(marqueeInner, { x: '100vw' }, { x: '-100%', ease: 'sine' });
      }

      // 3. Center-outward split-character reveal
      if (textEl) {
        const chars = Array.from(textEl.querySelectorAll<HTMLElement>('.s3d-char'));
        gsap
          .timeline({
            scrollTrigger: {
              trigger: textEl,
              start: 'top bottom',
              end: 'center center-=25%',
              scrub: true,
            },
          })
          .from(chars, {
            ease: 'sine',
            yPercent: 300,
            autoAlpha: 0,
            stagger: {
              each: 0.04,
              from: 'center',
            },
          });
      }

      // 4. Full 7-column mosaic with center-outward column stagger
      if (gridFull) {
        const gridFullItems = Array.from(gridFull.querySelectorAll<HTMLElement>('.s3d-full__item'));
        const colsRaw = getComputedStyle(gridFull).getPropertyValue('grid-template-columns').trim();
        const numColumns = colsRaw ? colsRaw.split(/\s+/).length : 7;
        const middleColumnIndex = Math.floor(numColumns / 2);

        const columns: HTMLElement[][] = Array.from({ length: numColumns }, () => []);
        gridFullItems.forEach((item, index) => {
          columns[index % numColumns].push(item);
        });

        columns.forEach((columnItems, columnIndex) => {
          const delayFactor = Math.abs(columnIndex - middleColumnIndex) * 0.2;
          gsap
            .timeline({
              scrollTrigger: {
                trigger: gridFull,
                start: 'top bottom',
                end: 'center center',
                scrub: true,
              },
            })
            .from(columnItems, {
              yPercent: 450,
              autoAlpha: 0,
              delay: delayFactor,
              ease: 'sine',
            })
            .from(
              columnItems.map((item) => item.querySelector('.s3d-grid__img')).filter(Boolean),
              {
                transformOrigin: '50% 0%',
                ease: 'sine',
              },
              0,
            );
        });
      }
    }, section);

    return () => ctx.revert();
  }, []);

  if (!PHOTOS.length) return null;

  return (
    <>
      <section ref={sectionRef} id="showcase" aria-label="LeadCS photo showcase" className="s3d-section">
        <div className="s3d-header">
          <p className="font-nav text-[12px] uppercase tracking-[0.3em] text-gold-deep">LeadCS 12.0 · Last Year</p>
          <h2 className="mt-3 font-monument text-[clamp(1.75rem,4vw,3.2rem)] font-bold leading-tight text-ink">
            Last Year&apos;s Showcase
          </h2>
        </div>

        {/* Horizontal marquee passing across the center of the 3D grid with edge fade */}
        <div className="s3d-mark s3d-shadow" aria-hidden="true">
          <div ref={marqueeRef} className="s3d-mark__inner font-nav text-ink">
            <span>LeadCS 12.0</span>
            <span>Opening Ceremony</span>
            <span>Outbound Trials</span>
            <span>Keynote Session</span>
            <span>Cultural Night</span>
            <span>Closing Circle</span>
          </div>
        </div>

        {/* 2-Column 3D Staggered Scroll Grid (narrow centered spine, no inline captions) */}
        <div ref={gridRef} className="s3d-grid">
          {SCROLL_GRID_PHOTOS.map((photo, i) => (
            <figure key={i} className="s3d-grid__item">
              <button
                type="button"
                onClick={() => setSelectedPhoto(photo)}
                className="s3d-grid__imgwrap"
                aria-label={`View ${photo.caption}`}
              >
                <div
                  className="s3d-grid__img"
                  style={{ backgroundImage: `url(${photo.src || '/assets/prophecy-crowd.jpg'})` }}
                />
              </button>
            </figure>
          ))}
        </div>

        {/* Split-character scroll reveal headline */}
        <div ref={textRef} className="s3d-text font-monument text-ink" aria-label={HEADLINE_TEXT}>
          {HEADLINE_TEXT.split('').map((ch, idx) => (
            <span key={idx} className="s3d-char" aria-hidden="true">
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          ))}
        </div>

        {/* 7-Column Staggered Full Grid */}
        <div ref={fullGridRef} className="s3d-full">
          {FULL_GRID_PHOTOS.map((photo, i) => (
            <figure key={i} className="s3d-full__item">
              <button
                type="button"
                onClick={() => setSelectedPhoto(photo)}
                className="s3d-full__btn"
                aria-label={`View ${photo.caption}`}
              >
                <div
                  className="s3d-grid__img"
                  style={{ backgroundImage: `url(${photo.src || '/assets/prophecy-crowd.jpg'})` }}
                />
              </button>
            </figure>
          ))}
        </div>

        <div className="s3d-cta">
          <button type="button" onClick={() => setShowcaseOpen(true)} className="sticky-showcase__button">
            <span>View Full Showcase</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      {showcaseOpen && (
        <InfiniteLayersShowcase
          photos={PHOTOS}
          onClose={() => setShowcaseOpen(false)}
          onSelectPhoto={(photo) => setSelectedPhoto(photo)}
        />
      )}

      {selectedPhoto && (
        <div
          className="showcase-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.caption}
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            className="showcase-lightbox__close"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPhoto(null);
            }}
            aria-label="Close photo"
          >
            Close · Esc
          </button>
          <figure className="showcase-lightbox__figure" onClick={(e) => e.stopPropagation()}>
            <img
              src={selectedPhoto.src || '/assets/prophecy-crowd.jpg'}
              alt={selectedPhoto.caption}
              className="showcase-lightbox__img"
            />
            <figcaption className="showcase-lightbox__caption">
              <strong className="font-monument text-xl text-papyrus md:text-2xl">{selectedPhoto.caption}</strong>
              <span className="font-nav text-xs uppercase tracking-[0.2em] text-gold">{selectedPhoto.detail}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
