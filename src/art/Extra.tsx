import { useRef, type PointerEvent as RPE } from 'react';
import type { ShapeKind } from '../games/gen2';

const INK = '#3a2f5c';

/** Flat geometric shape that fills its box (used by Shape City and Pattern Painter). */
export function shapePath(kind: ShapeKind | string, w = 100, h = 100): string {
  const cx = w / 2, cy = h / 2;
  const poly = (n: number, rot = -Math.PI / 2) =>
    Array.from({ length: n }, (_, i) => {
      const a = rot + (i * 2 * Math.PI) / n;
      return `${cx + (w / 2) * Math.cos(a)},${cy + (h / 2) * Math.sin(a)}`;
    }).join(' ');
  switch (kind) {
    case 'circle': return `M${cx} 0 A${cx} ${cy} 0 1 1 ${cx - 0.01} 0 Z`;
    case 'oval': return `M${cx} ${h * 0.1} A${cx} ${h * 0.4} 0 1 1 ${cx - 0.01} ${h * 0.1} Z`;
    case 'square': return `M0 0 H${w} V${h} H0 Z`;
    case 'rectangle': return `M0 ${h * 0.2} H${w} V${h * 0.8} H0 Z`;
    case 'triangle': return `M${cx} 0 L${w} ${h} L0 ${h} Z`;
    case 'semicircle': return `M0 ${h} A${cx} ${h} 0 0 1 ${w} ${h} Z`;
    case 'diamond': return `M${cx} 0 L${w} ${cy} L${cx} ${h} L0 ${cy} Z`;
    case 'pentagon': return `M${poly(5)} Z`.replace(/^M/, 'M');
    case 'hexagon': return `M${poly(6, 0)} Z`;
    case 'star': return `M${Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.42 : 1;
      return `${cx + (w / 2) * r * Math.cos(a)},${cy + (h / 2) * r * Math.sin(a)}`;
    }).join(' L')} Z`;
    default: return `M0 0 H${w} V${h} H0 Z`;
  }
}

export function ShapeSvg({ kind, color = '#5bb8ff', size = 56, outline = false }: { kind: string; color?: string; size?: number; outline?: boolean }) {
  // square-ish shapes are drawn inside a padded 100 box; rectangle keeps its own proportion
  return (
    <svg viewBox="-6 -6 112 112" width={size} height={size} aria-hidden>
      <path d={shapePath(kind)} fill={outline ? 'none' : color} stroke={outline ? '#8a84a6' : '#00000022'} strokeWidth={outline ? 4 : 3} strokeDasharray={outline ? '8 6' : undefined} strokeLinejoin="round" />
    </svg>
  );
}

/* ─── Play money (stylised, not replicas of real currency) ─── */
const NOTE_COLORS: Record<number, string> = { 20: '#ffb36b', 50: '#6fd0c4', 100: '#b68cff' };

export function Money({ value, size = 64 }: { value: number; size?: number }) {
  if (value >= 20) {
    const c = NOTE_COLORS[value] ?? '#8be07b';
    return (
      <svg viewBox="0 0 160 80" width={size * 1.6} height={size * 0.8} aria-hidden>
        <rect x={3} y={3} width={154} height={74} rx={10} fill={c} stroke="#00000030" strokeWidth={3} />
        <rect x={12} y={12} width={136} height={56} rx={6} fill="none" stroke="#ffffff99" strokeWidth={3} strokeDasharray="6 4" />
        <circle cx={116} cy={40} r={20} fill="#ffffff66" />
        <text x={58} y={54} textAnchor="middle" fontSize={40} fontWeight={800} fill={INK} fontFamily="inherit">₹{value}</text>
      </svg>
    );
  }
  const gold = value === 10 || value === 5;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <circle cx={50} cy={50} r={44} fill={gold ? '#ffcf3a' : '#dcdbe6'} stroke={gold ? '#d99a00' : '#a9a7bc'} strokeWidth={6} />
      <circle cx={50} cy={50} r={33} fill="none" stroke={gold ? '#f0b400' : '#c4c2d4'} strokeWidth={3} />
      <text x={50} y={64} textAnchor="middle" fontSize={value >= 10 ? 34 : 40} fontWeight={800} fill={gold ? '#8a5c00' : '#5a5770'} fontFamily="inherit">₹{value}</text>
    </svg>
  );
}

/* ─── Clock face with draggable hands ─── */
export function ClockFace({ h, m, size = 240, onChange, showMinutes = false, interactive = true }: { h: number; m: number; size?: number; onChange?: (h: number, m: number) => void; showMinutes?: boolean; interactive?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef<'h' | 'm' | null>(null);
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;
  const angleAt = (e: RPE) => {
    const r = ref.current!.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    return ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  };
  const move = (e: RPE) => {
    if (!drag.current || !onChange) return;
    const a = angleAt(e);
    if (drag.current === 'h') {
      const nh = Math.round(a / 30) % 12 || 12;
      onChange(nh, m);
    } else {
      const nm = (Math.round(a / 6) % 60 + 60) % 60;
      onChange(h, nm);
    }
  };
  const hand = (len: number, angle: number, width: number, color: string) => (
    <g transform={`rotate(${angle} 100 100)`} className="clock-hand" style={{ pointerEvents: 'none' }}>
      <line x1={100} y1={100} x2={100} y2={100 - len} stroke={color} strokeWidth={width} strokeLinecap="round" />
      {interactive && <circle cx={100} cy={100 - len} r={14} fill={color} opacity={0.3} />}
    </g>
  );
  return (
    <svg
      ref={ref}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className="clock"
      style={{ touchAction: 'none' }}
      onPointerDown={(e) => {
        if (!interactive || !onChange) return;
        const r = ref.current!.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width) * 200 - 100;
        const dy = ((e.clientY - r.top) / r.height) * 200 - 100;
        if (Math.hypot(dx, dy) < 16) return;
        drag.current = Math.hypot(dx, dy) < 58 ? 'h' : 'm';
        ref.current!.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      role="img"
      aria-label={`Clock showing ${h}:${String(m).padStart(2, '0')}`}
    >
      <circle cx={100} cy={100} r={94} fill="#fff" stroke="#5bb8ff" strokeWidth={10} />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} x1={100} y1={14} x2={100} y2={i % 5 ? 19 : 24} stroke={i % 5 ? '#c9c2e0' : INK} strokeWidth={i % 5 ? 2 : 4} transform={`rotate(${i * 6} 100 100)`} />
      ))}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * Math.PI) / 6;
        return (
          <text key={n} x={100 + 62 * Math.sin(a)} y={100 - 62 * Math.cos(a) + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK} fontFamily="inherit">{n}</text>
        );
      })}
      {showMinutes && Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <text key={i} x={100 + 84 * Math.sin(a)} y={100 - 84 * Math.cos(a) + 4} textAnchor="middle" fontSize={10} fill="#8a84a6" fontFamily="inherit">{i * 5}</text>;
      })}
      {hand(44, hourAngle, 9, '#ff6b6b')}
      {hand(70, minAngle, 6, '#5b6be0')}
      <circle cx={100} cy={100} r={8} fill={INK} />
    </svg>
  );
}
