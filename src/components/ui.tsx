import { useEffect, useMemo, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { sfx } from '../lib/audio';

export const go = (path: string) => {
  if (location.hash !== '#' + path) location.hash = path;
};

export function useRoute(): string {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const h = () => setHash(location.hash.slice(1) || '/');
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return hash;
}

const P: Record<string, ReactNode> = {
  home: <path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" />,
  map: <path d="M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z M9 4 V18 M15 6 V20" fill="none" />,
  gift: <path d="M4 10 H20 V20 H4 Z M3 7 H21 V10 H3 Z M12 7 V20 M12 7 C9 2 5 4 8 7 M12 7 C15 2 19 4 16 7" fill="none" />,
  back: <path d="M15 5 L8 12 L15 19" fill="none" />,
  close: <path d="M6 6 L18 18 M18 6 L6 18" fill="none" />,
  pause: <path d="M8 5 V19 M16 5 V19" fill="none" />,
  play: <path d="M8 5 L19 12 L8 19 Z" />,
  bulb: <path d="M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 1 16 13.5 V16 H8 V13.5 A6 6 0 0 1 12 3 Z" fill="none" />,
  speaker: <path d="M4 9 H8 L13 5 V19 L8 15 H4 Z M16 9 A4 4 0 0 1 16 15 M18.5 6.5 A8 8 0 0 1 18.5 17.5" fill="none" />,
  mute: <path d="M4 9 H8 L13 5 V19 L8 15 H4 Z M16 9 L21 15 M21 9 L16 15" fill="none" />,
  check: <path d="M5 12 L10 17 L19 7" fill="none" />,
  lock: <path d="M7 11 V8 A5 5 0 0 1 17 8 V11 M5 11 H19 V20 H5 Z" fill="none" />,
  gear: <path d="M12 8.5 A3.5 3.5 0 1 1 12 15.5 A3.5 3.5 0 1 1 12 8.5 M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M4.9 4.9 L7 7 M17 17 L19.1 19.1 M4.9 19.1 L7 17 M17 7 L19.1 4.9" fill="none" />,
  parent: <path d="M9 7 A3 3 0 1 1 9 7.01 M16.5 9 A2.2 2.2 0 1 1 16.5 9.01 M3 20 C3 14 15 14 15 20 M14 15.5 C17 13.5 21 15 21 19" fill="none" />,
  plus: <path d="M12 5 V19 M5 12 H19" fill="none" />,
  undo: <path d="M9 7 L4 12 L9 17 M4 12 H14 A6 6 0 0 1 14 24" fill="none" />,
  backspace: <path d="M9 5 H20 V19 H9 L3 12 Z M12 9 L17 15 M17 9 L12 15" fill="none" />,
  restart: <path d="M4 12 A8 8 0 1 0 7 5.8 M4 4 V9 H9" fill="none" />,
  trash: <path d="M4 7 H20 M9 7 V4 H15 V7 M6 7 L7 20 H17 L18 7" fill="none" />,
  download: <path d="M12 4 V15 M7 10 L12 15 L17 10 M5 20 H19" fill="none" />,
};

export function Icon({ name, size = 24 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="currentColor" aria-hidden>
      {P[name]}
    </svg>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'sun' | 'danger'; size?: 'md' | 'lg' | 'xl'; quiet?: boolean };

export function Btn({ variant = 'primary', size = 'md', className = '', quiet, onClick, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`btn btn-${variant} btn-${size} ${className}`}
      onClick={(e) => {
        if (!quiet) sfx('tap');
        onClick?.(e);
      }}
    />
  );
}

export function IconBtn({ icon, label, onClick, className = '', size = 'md', disabled }: { icon: string; label: string; onClick: () => void; className?: string; size?: 'md' | 'lg'; disabled?: boolean }) {
  return (
    <button
      type="button"
      className={`icon-btn icon-btn-${size} ${className}`}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => {
        sfx('tap');
        onClick();
      }}
    >
      <Icon name={icon} size={size === 'lg' ? 30 : 24} />
    </button>
  );
}

export function StarIcon({ filled = true, size = 28 }: { filled?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z" fill={filled ? '#ffd23f' : '#e6e0f2'} stroke={filled ? '#f0a500' : '#cfc7e2'} strokeWidth={7} strokeLinejoin="round" />
    </svg>
  );
}

export function CoinIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <circle cx={50} cy={50} r={42} fill="#ffcf3a" stroke="#e0a000" strokeWidth={8} />
      <text x={50} y={66} textAnchor="middle" fontSize={46} fontWeight={800} fill="#b97f00" fontFamily="inherit">₹</text>
    </svg>
  );
}

export function StarRow({ n, of = 3, size = 28, animate = false }: { n: number; of?: number; size?: number; animate?: boolean }) {
  return (
    <span className="star-row" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={animate && i < n ? 'pop-in' : ''} style={{ animationDelay: `${0.25 + i * 0.3}s` }}>
          <StarIcon filled={i < n} size={size} />
        </span>
      ))}
    </span>
  );
}

/** Big round number answers. Wrong picks wiggle and fade so the child never repeats them. */
export function NumberChoices({ options, onPick, disabled, correct }: { options: number[]; onPick: (n: number) => boolean; disabled?: boolean; correct?: number | null }) {
  const [wrong, setWrong] = useState<number[]>([]);
  return (
    <div className="choices" role="group" aria-label="Answers">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          className={`choice ${wrong.includes(o) ? 'is-wrong' : ''} ${correct === o ? 'is-right' : ''}`}
          disabled={disabled || wrong.includes(o)}
          onClick={() => {
            sfx('tap');
            if (!onPick(o)) setWrong((w) => [...w, o]);
          }}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function NumberPad({ onSubmit, disabled, max = 3 }: { onSubmit: (n: number) => boolean; disabled?: boolean; max?: number }) {
  const [v, setV] = useState('');
  const [shake, setShake] = useState(0);
  const press = (d: string) => {
    sfx('tap');
    setV((x) => (x.length < max ? (x === '0' ? d : x + d) : x));
  };
  return (
    <div className="pad">
      <div className={`pad-display ${shake ? 'wiggle' : ''}`} key={shake} aria-live="polite">{v || '?'}</div>
      <div className="pad-keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button type="button" key={d} disabled={disabled} onClick={() => press(d)}>{d}</button>
        ))}
        <button type="button" aria-label="Delete" disabled={disabled} onClick={() => setV((x) => x.slice(0, -1))}><Icon name="backspace" /></button>
        <button type="button" disabled={disabled} onClick={() => press('0')}>0</button>
        <button
          type="button"
          className="pad-ok"
          aria-label="Check answer"
          disabled={disabled || !v}
          onClick={() => {
            if (!onSubmit(Number(v))) {
              setShake((s) => s + 1);
              setV('');
            }
          }}
        >
          <Icon name="check" />
        </button>
      </div>
    </div>
  );
}

const CONFETTI = ['#ff6b8b', '#ffd23f', '#6fd06b', '#5bb8ff', '#b68cff', '#ff8a4c'];

export function Confetti({ count = 28 }: { count?: number }) {
  const bits = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.3, rot: Math.random() * 360, color: CONFETTI[i % CONFETTI.length], dx: (Math.random() - 0.5) * 120 })),
    [count],
  );
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, ['--dx' as string]: `${b.dx}px`, ['--rot' as string]: `${b.rot}deg` }} />
      ))}
    </div>
  );
}

export function Sheet({ children, onClose, title }: { children: ReactNode; onClose?: () => void; title?: string }) {
  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal aria-label={title}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="sheet-title">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
