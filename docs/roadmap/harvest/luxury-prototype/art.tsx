import type { Relic, Trial } from './content';

/** Shared gold gradient for every line drawing (rendered once in App). */
export function GoldDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="lx-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8a6630" />
          <stop offset="35%" stopColor="#f3dc9e" />
          <stop offset="55%" stopColor="#c9a05a" />
          <stop offset="80%" stopColor="#fff0c4" />
          <stop offset="100%" stopColor="#8a6630" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const line = { fill: 'none', stroke: 'url(#lx-gold)', strokeWidth: 1.2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export function Emblem({ kind }: { kind: Trial['emblem'] }) {
  return (
    <svg viewBox="0 0 120 120" className="lx-emblem" aria-hidden="true">
      {kind === 'gate' && (
        <g {...line}>
          <path d="M14 104 H106" />
          <path d="M24 104 L33 22 H87 L96 104" />
          <path d="M29 36 H91" />
          <circle cx="60" cy="29" r="3.5" />
          <path d="M47 104 V60 H73 V104" />
          <path d="M53 60 V52 H67 V60" />
        </g>
      )}
      {kind === 'compass' && (
        <g {...line}>
          <circle cx="60" cy="60" r="42" />
          <circle cx="60" cy="60" r="30" />
          <path d="M60 12 L66 54 L108 60 L66 66 L60 108 L54 66 L12 60 L54 54 Z" />
          <circle cx="60" cy="60" r="3" />
        </g>
      )}
      {kind === 'pyramid' && (
        <g {...line}>
          <path d="M60 16 L104 100 H16 Z" />
          <path d="M45.4 44 H74.6 M30.7 72 H89.3 M60 44 V72 M45 72 V100 M75 72 V100" />
          <path d="M60 16 L67.3 30 H52.7 Z" fill="url(#lx-gold)" />
        </g>
      )}
    </svg>
  );
}

export function RelicArt({ kind }: { kind: Relic['kind'] }) {
  return (
    <svg viewBox="0 0 200 200" className="lx-relic-art" aria-hidden="true">
      <g {...line} strokeWidth={1}>
        {kind === 'tee' && (
          <>
            <path d="M70 40 L52 48 L30 74 L46 88 L58 76 V160 H142 V76 L154 88 L170 74 L148 48 L130 40 C124 52 112 58 100 58 C88 58 76 52 70 40 Z" />
            <path d="M88 96 L100 84 L112 96 L100 120 Z" />
          </>
        )}
        {kind === 'hoodie' && (
          <>
            <path d="M74 44 C78 26 122 26 126 44 L150 54 L172 132 L154 136 L140 92 V164 H60 V92 L46 136 L28 132 L50 54 Z" />
            <path d="M80 46 C86 62 114 62 120 46" />
            <path d="M76 130 H124 L118 150 H82 Z" />
          </>
        )}
        {kind === 'tote' && (
          <>
            <path d="M52 80 H148 L140 168 H60 Z" />
            <path d="M78 80 C78 40 122 40 122 80" />
            <circle cx="100" cy="120" r="12" />
            <path d="M80 120 H88 M112 120 H120" />
          </>
        )}
        {kind === 'cap' && (
          <>
            <path d="M48 122 C48 74 152 74 152 122 Z" />
            <path d="M48 122 C72 131 150 131 178 117 C170 110 158 111 152 116" />
            <circle cx="100" cy="79" r="3.5" />
            <path d="M100 82 V122" />
            <circle cx="100" cy="104" r="8" />
          </>
        )}
      </g>
    </svg>
  );
}
