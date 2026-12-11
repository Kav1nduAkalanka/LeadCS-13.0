import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SITE } from '../data';
import { getLenis } from '../lib/motion';
import { isMusicOn, pauseMusic, playMusic } from '../lib/audio';

type Props = { open: boolean; onClose: () => void };

/**
 * Fullscreen modal playing the LeadCS 12.0 Aftermovie (YouTube or MP4) with audio & controls.
 * The site music pauses while it's open and resumes on close if it was playing.
 * Tab stays inside the dialog; focus returns to the button that opened it.
 */
export default function AftermovieModal({ open, onClose }: Props) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const ytId = SITE.aftermovieYoutubeId;

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement;
    getLenis()?.stop();
    const musicWasOn = isMusicOn();
    if (musicWasOn) pauseMusic();
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !dialog.current) return;
      // keep focus inside the dialog: wrap from the last focusable to the first and back
      const items = Array.from(
        dialog.current.querySelectorAll<HTMLElement>('button, iframe, video, [href], [tabindex]:not([tabindex="-1"])')
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = dialog.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      getLenis()?.start();
      if (musicWasOn) void playMusic();
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label="LeadCS 12.0 Aftermovie"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10"
          onClick={onClose}
        >
          <motion.div
            aria-hidden="true"
            className="fixed inset-0 bg-night/95"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />

          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close aftermovie player"
            className="fixed right-5 top-5 z-20 grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-night/80 text-white transition-colors hover:border-gold hover:bg-gold hover:text-night md:right-8 md:top-8"
          >
            <X size={22} />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 aspect-video w-full max-w-[1280px] overflow-hidden rounded-[16px] bg-black shadow-[0_32px_100px_-20px_rgba(0,0,0,0.85)]"
          >
            {ytId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                title="LeadCS 12.0 Aftermovie"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="block h-full w-full border-0"
              />
            ) : (
              <video src={SITE.aftermovieSrc} controls autoPlay playsInline className="h-full w-full object-cover" />
            )}
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
