import type { CSSProperties, ReactNode } from 'react';

/**
 * Illustration kit. Every sprite is drawn in a 100×100 box with the same rules:
 * soft rounded shapes, a darker outline tone, one highlight, and a cheerful face where it fits.
 */
const INK = '#3a2f5c';

const Face = ({ x = 50, y = 52, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={-9} cy={0} r={3.6} fill={INK} />
    <circle cx={9} cy={0} r={3.6} fill={INK} />
    <circle cx={-10} cy={-1.3} r={1.2} fill="#fff" />
    <circle cx={8} cy={-1.3} r={1.2} fill="#fff" />
    <path d="M-5 7 Q0 11 5 7" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <ellipse cx={-15} cy={6} rx={4} ry={2.5} fill="#ff8fa3" opacity={0.6} />
    <ellipse cx={15} cy={6} rx={4} ry={2.5} fill="#ff8fa3" opacity={0.6} />
  </g>
);

const shapes: Record<string, (c?: string) => ReactNode> = {
  apple: () => (
    <>
      <path d="M50 30 C30 16 8 30 13 57 C18 84 38 95 50 86 C62 95 82 84 87 57 C92 30 70 16 50 30Z" fill="#ff5d5d" stroke="#d93a45" strokeWidth={3} />
      <ellipse cx={33} cy={45} rx={7} ry={11} fill="#fff" opacity={0.35} transform="rotate(20 33 45)" />
      <path d="M50 30 Q49 18 55 10" stroke="#7a4b2a" strokeWidth={5} strokeLinecap="round" fill="none" />
      <ellipse cx={64} cy={18} rx={11} ry={6} fill="#5cc46a" transform="rotate(-25 64 18)" />
      <Face y={58} s={0.8} />
    </>
  ),
  orange: () => (
    <>
      <circle cx={50} cy={56} r={36} fill="#ffa63d" stroke="#e5861f" strokeWidth={3} />
      <ellipse cx={34} cy={42} rx={7} ry={10} fill="#fff" opacity={0.35} transform="rotate(25 34 42)" />
      <ellipse cx={58} cy={18} rx={11} ry={6} fill="#5cc46a" transform="rotate(-20 58 18)" />
      <Face y={58} s={0.8} />
    </>
  ),
  strawberry: () => (
    <>
      <path d="M50 94 C18 72 14 40 28 30 C40 22 60 22 72 30 C86 40 82 72 50 94Z" fill="#ff4f6d" stroke="#d63253" strokeWidth={3} />
      {[[36, 46], [50, 40], [64, 46], [42, 62], [58, 62], [50, 76]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={1.8} ry={2.8} fill="#ffe27a" />
      ))}
      <path d="M30 30 L40 16 L50 26 L60 16 L70 30 Z" fill="#4cb85c" />
      <Face y={52} s={0.7} />
    </>
  ),
  pear: () => (
    <>
      <path d="M50 22 C40 22 38 36 36 44 C22 54 20 90 50 92 C80 90 78 54 64 44 C62 36 60 22 50 22Z" fill="#b6e05a" stroke="#8fbf37" strokeWidth={3} />
      <path d="M50 22 Q50 12 56 8" stroke="#7a4b2a" strokeWidth={5} strokeLinecap="round" fill="none" />
      <Face y={66} s={0.8} />
    </>
  ),
  bunny: () => (
    <>
      <ellipse cx={36} cy={24} rx={8} ry={22} fill="#f6f1ec" stroke="#d9cfc6" strokeWidth={2.5} />
      <ellipse cx={64} cy={24} rx={8} ry={22} fill="#f6f1ec" stroke="#d9cfc6" strokeWidth={2.5} />
      <ellipse cx={36} cy={26} rx={3.5} ry={14} fill="#ffb3c7" />
      <ellipse cx={64} cy={26} rx={3.5} ry={14} fill="#ffb3c7" />
      <ellipse cx={50} cy={80} rx={26} ry={16} fill="#f6f1ec" stroke="#d9cfc6" strokeWidth={2.5} />
      <circle cx={50} cy={56} r={26} fill="#f6f1ec" stroke="#d9cfc6" strokeWidth={2.5} />
      <ellipse cx={50} cy={61} rx={3} ry={2} fill="#ff8fa3" />
      <Face y={56} s={0.9} />
    </>
  ),
  chick: () => (
    <>
      <circle cx={50} cy={58} r={34} fill="#ffe14d" stroke="#f2c21b" strokeWidth={3} />
      <path d="M44 20 Q50 10 56 20" stroke="#f2c21b" strokeWidth={4} fill="none" strokeLinecap="round" />
      <ellipse cx={20} cy={64} rx={9} ry={14} fill="#ffd21f" transform="rotate(-20 20 64)" />
      <ellipse cx={80} cy={64} rx={9} ry={14} fill="#ffd21f" transform="rotate(20 80 64)" />
      <path d="M44 60 L56 60 L50 68 Z" fill="#ff9a3c" />
      <Face y={52} s={0.9} />
    </>
  ),
  hedgehog: () => (
    <>
      <path d="M12 76 L16 56 L8 50 L22 42 L18 28 L34 30 L36 16 L50 24 L60 12 L66 26 L80 20 L80 36 L94 40 L86 52 L94 62 L84 76 Z" fill="#9b6b4a" stroke="#7a5236" strokeWidth={2.5} />
      <ellipse cx={58} cy={66} rx={26} ry={20} fill="#f3d9b5" stroke="#d9b98f" strokeWidth={2.5} />
      <circle cx={80} cy={66} r={4} fill={INK} />
      <Face x={56} y={62} s={0.75} />
    </>
  ),
  ladybug: () => (
    <>
      <circle cx={50} cy={24} r={14} fill={INK} />
      <path d="M50 26 A34 34 0 1 1 49.9 26 Z" fill="#ff4f4f" stroke="#cc2f3a" strokeWidth={3} transform="translate(0 4)" />
      <line x1={50} y1={30} x2={50} y2={94} stroke={INK} strokeWidth={3} />
      {[[34, 50], [66, 50], [30, 72], [70, 72], [44, 84], [56, 84]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5.5} fill={INK} />
      ))}
      <circle cx={45} cy={21} r={2.6} fill="#fff" />
      <circle cx={55} cy={21} r={2.6} fill="#fff" />
    </>
  ),
  balloon: (c = '#ff6b8b') => (
    <>
      <path d="M50 88 Q46 94 52 100" stroke="#9a8fb8" strokeWidth={2} fill="none" />
      <ellipse cx={50} cy={44} rx={30} ry={36} fill={c} />
      <ellipse cx={38} cy={30} rx={6} ry={10} fill="#fff" opacity={0.45} transform="rotate(20 38 30)" />
      <path d="M45 79 L55 79 L50 86 Z" fill={c} />
    </>
  ),
  candy: (c = '#ff6fb5') => (
    <>
      <path d="M22 50 L4 36 L8 64 Z" fill={c} opacity={0.8} />
      <path d="M78 50 L96 36 L92 64 Z" fill={c} opacity={0.8} />
      <circle cx={50} cy={50} r={28} fill={c} stroke="#00000022" strokeWidth={3} />
      <path d="M50 30 A20 20 0 0 1 70 50 A14 14 0 0 1 56 64 A9 9 0 0 1 47 55 A5 5 0 0 1 52 50" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85} />
    </>
  ),
  star: (c = '#ffd23f') => (
    <>
      <path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z" fill={c} stroke="#f0a500" strokeWidth={4} strokeLinejoin="round" />
      <Face y={52} s={0.7} />
    </>
  ),
  bubble: () => (
    <>
      <circle cx={50} cy={50} r={42} fill="#cdeeff" opacity={0.7} stroke="#8fd3ff" strokeWidth={4} />
      <ellipse cx={34} cy={32} rx={10} ry={6} fill="#fff" opacity={0.9} transform="rotate(-30 34 32)" />
    </>
  ),
  frog: () => (
    <>
      <ellipse cx={50} cy={66} rx={36} ry={26} fill="#5fcf6b" stroke="#3fa35b" strokeWidth={3} />
      <circle cx={32} cy={36} r={13} fill="#5fcf6b" stroke="#3fa35b" strokeWidth={3} />
      <circle cx={68} cy={36} r={13} fill="#5fcf6b" stroke="#3fa35b" strokeWidth={3} />
      <circle cx={32} cy={36} r={6} fill="#fff" />
      <circle cx={68} cy={36} r={6} fill="#fff" />
      <circle cx={33} cy={37} r={3.5} fill={INK} />
      <circle cx={69} cy={37} r={3.5} fill={INK} />
      <path d="M34 66 Q50 78 66 66" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      <ellipse cx={26} cy={68} rx={5} ry={3} fill="#ff8fa3" opacity={0.6} />
      <ellipse cx={74} cy={68} rx={5} ry={3} fill="#ff8fa3" opacity={0.6} />
    </>
  ),
  train: () => (
    <>
      <rect x={10} y={40} width={62} height={34} rx={8} fill="#ff6b6b" stroke="#d94848" strokeWidth={3} />
      <rect x={48} y={18} width={30} height={56} rx={8} fill="#ff6b6b" stroke="#d94848" strokeWidth={3} />
      <rect x={54} y={26} width={18} height={16} rx={4} fill="#cdeeff" />
      <rect x={16} y={26} width={12} height={16} rx={3} fill="#4a3f6b" />
      <path d="M72 74 L92 74 L82 56 Z" fill="#ffd23f" />
      <circle cx={26} cy={80} r={10} fill={INK} />
      <circle cx={58} cy={80} r={10} fill={INK} />
      <circle cx={26} cy={80} r={4} fill="#c9c2e0" />
      <circle cx={58} cy={80} r={4} fill="#c9c2e0" />
    </>
  ),
  heart: (c = '#ff7a8a') => <path d="M50 88 C10 60 8 30 28 20 C40 14 48 22 50 30 C52 22 60 14 72 20 C92 30 90 60 50 88Z" fill={c} stroke="#00000022" strokeWidth={3} />,
  star3: (c = '#ffb340') => (
    <>
      {[[26, 56, 0.55], [74, 56, 0.55], [50, 40, 0.75]].map(([x, y, s], i) => (
        <path key={i} transform={`translate(${x - 50 * s} ${y - 50 * s}) scale(${s})`} d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z" fill={c} stroke="#e08f00" strokeWidth={5} strokeLinejoin="round" />
      ))}
    </>
  ),
  sun: (c = '#ffcf3a') => (
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={47} y={4} width={6} height={16} rx={3} fill="#ffb300" transform={`rotate(${i * 36} 50 50)`} />
      ))}
      <circle cx={50} cy={50} r={28} fill={c} />
      <Face y={50} s={0.9} />
    </>
  ),
  trophy: (c = '#8b6cf6') => (
    <>
      <path d="M28 14 H72 V40 A22 22 0 0 1 28 40 Z" fill="#ffd23f" stroke="#e0a800" strokeWidth={3} />
      <path d="M28 20 H14 Q14 42 32 46" stroke="#e0a800" strokeWidth={5} fill="none" />
      <path d="M72 20 H86 Q86 42 68 46" stroke="#e0a800" strokeWidth={5} fill="none" />
      <rect x={44} y={60} width={12} height={14} fill="#e0a800" />
      <rect x={28} y={74} width={44} height={14} rx={4} fill={c} />
    </>
  ),
  coin: () => (
    <>
      <circle cx={50} cy={50} r={40} fill="#ffcf3a" stroke="#e0a000" strokeWidth={5} />
      <circle cx={50} cy={50} r={28} fill="none" stroke="#f0b400" strokeWidth={3} />
      <text x={50} y={64} textAnchor="middle" fontSize={40} fontWeight={800} fill="#c98a00" fontFamily="inherit">₹</text>
    </>
  ),
  tree: (c = '#3fa35b') => (
    <>
      <rect x={44} y={60} width={12} height={30} rx={4} fill="#9b6b4a" />
      <circle cx={50} cy={40} r={30} fill={c} />
      <circle cx={30} cy={54} r={18} fill={c} />
      <circle cx={70} cy={54} r={18} fill={c} />
      <circle cx={40} cy={30} r={8} fill="#fff" opacity={0.2} />
    </>
  ),
  house: (c = '#f08a24') => (
    <>
      <path d="M12 48 L50 14 L88 48 Z" fill={c} />
      <rect x={20} y={46} width={60} height={42} rx={4} fill="#fff3e0" stroke="#e5c9a8" strokeWidth={3} />
      <rect x={42} y={62} width={16} height={26} rx={3} fill="#9b6b4a" />
      <rect x={26} y={56} width={12} height={12} rx={2} fill="#9fdcff" />
      <rect x={62} y={56} width={12} height={12} rx={2} fill="#9fdcff" />
    </>
  ),
  mountain: (c = '#5b6be0') => (
    <>
      <path d="M4 88 L38 24 L58 58 L70 40 L96 88 Z" fill={c} />
      <path d="M38 24 L48 43 L42 40 L36 46 L30 40 Z" fill="#fff" />
      <path d="M70 40 L77 53 L72 51 L66 55 Z" fill="#fff" />
    </>
  ),
  abacus: (c = '#29b6f6') => (
    <>
      <rect x={10} y={14} width={80} height={72} rx={8} fill="none" stroke="#9b6b4a" strokeWidth={6} />
      {[34, 50, 66].map((y, r) => (
        <g key={y}>
          <line x1={14} y1={y} x2={86} y2={y} stroke="#9b6b4a" strokeWidth={3} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={24 + i * 12 + r * 8} cy={y} r={6} fill={[c, '#ff7a6b', '#ffd23f'][r]} />
          ))}
        </g>
      ))}
    </>
  ),
  plus: (c = '#ff9f43') => (
    <>
      <circle cx={50} cy={50} r={40} fill={c} />
      <rect x={44} y={24} width={12} height={52} rx={6} fill="#fff" />
      <rect x={24} y={44} width={52} height={12} rx={6} fill="#fff" />
    </>
  ),
  minus: (c = '#7c8cf8') => (
    <>
      <circle cx={50} cy={50} r={40} fill={c} />
      <rect x={24} y={44} width={52} height={12} rx={6} fill="#fff" />
    </>
  ),
  rocket: (c = '#e2569b') => (
    <>
      <path d="M50 8 C70 24 72 52 64 72 H36 C28 52 30 24 50 8Z" fill="#f4f1ff" stroke="#c9c2e0" strokeWidth={3} />
      <circle cx={50} cy={38} r={9} fill="#9fdcff" stroke={c} strokeWidth={3} />
      <path d="M36 56 L20 74 L36 72 Z" fill={c} />
      <path d="M64 56 L80 74 L64 72 Z" fill={c} />
      <path d="M42 74 Q50 98 58 74 Z" fill="#ffb340" />
    </>
  ),
  lock: () => (
    <>
      <path d="M32 44 V32 A18 18 0 0 1 68 32 V44" stroke="#8a84a6" strokeWidth={9} fill="none" />
      <rect x={22} y={42} width={56} height={44} rx={10} fill="#b8b2cf" />
      <circle cx={50} cy={62} r={6} fill="#6d6790" />
    </>
  ),
  alien: (c = '#8be07b') => (
    <>
      <line x1={36} y1={22} x2={30} y2={6} stroke={c} strokeWidth={4} /><circle cx={30} cy={6} r={5} fill="#ffd23f" />
      <line x1={64} y1={22} x2={70} y2={6} stroke={c} strokeWidth={4} /><circle cx={70} cy={6} r={5} fill="#ffd23f" />
      <ellipse cx={50} cy={58} rx={34} ry={36} fill={c} stroke="#00000022" strokeWidth={3} />
      <circle cx={50} cy={46} r={13} fill="#fff" /><circle cx={50} cy={47} r={6} fill={INK} /><circle cx={48} cy={45} r={2} fill="#fff" />
      <path d="M38 72 Q50 82 62 72" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
    </>
  ),
  planet: (c = '#b68cff') => (
    <>
      <circle cx={50} cy={50} r={30} fill={c} />
      <ellipse cx={50} cy={52} rx={46} ry={11} fill="none" stroke="#ffd23f" strokeWidth={5} transform="rotate(-15 50 52)" />
      <circle cx={40} cy={40} r={6} fill="#fff" opacity={0.3} />
    </>
  ),
  gear: (c = '#9aa6c4') => (
    <>
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={44} y={6} width={12} height={20} rx={3} fill={c} transform={`rotate(${i * 45} 50 50)`} />)}
      <circle cx={50} cy={50} r={30} fill={c} /><circle cx={50} cy={50} r={11} fill="#fff" />
    </>
  ),
  cupcake: (c = '#ff9ec2') => (
    <>
      <path d="M22 54 L30 92 H70 L78 54 Z" fill="#ffb340" stroke="#e0901c" strokeWidth={3} />
      <path d="M18 56 C14 30 40 22 50 30 C60 22 86 30 82 56 Z" fill={c} />
      <circle cx={50} cy={20} r={8} fill="#ff4f6d" />
      <Face y={74} s={0.6} />
    </>
  ),
  cookie: () => (
    <>
      <circle cx={50} cy={50} r={38} fill="#e0a868" stroke="#b97a3c" strokeWidth={3} />
      {[[36, 36], [62, 34], [44, 62], [66, 60], [30, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5} fill="#6b3d1f" />)}
    </>
  ),
  fuel: (c = '#ff6b6b') => (
    <>
      <rect x={24} y={22} width={52} height={68} rx={10} fill={c} stroke="#00000022" strokeWidth={3} />
      <rect x={38} y={10} width={24} height={14} rx={4} fill="#9aa6c4" />
      <path d="M50 38 L40 58 H52 L46 76 L62 52 H50 Z" fill="#ffd23f" />
    </>
  ),
  moon: (c = '#ffe27a') => (
    <>
      <path d="M62 10 A40 40 0 1 0 90 66 A32 32 0 1 1 62 10 Z" fill={c} />
      <circle cx={40} cy={50} r={3.5} fill={INK} /><path d="M36 62 Q42 66 48 62" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </>
  ),
  clock: () => (
    <>
      <circle cx={50} cy={50} r={40} fill="#fff" stroke="#5bb8ff" strokeWidth={7} />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={50 + 30 * Math.sin((i * Math.PI) / 6)} cy={50 - 30 * Math.cos((i * Math.PI) / 6)} r={2.5} fill={INK} />)}
      <path d="M50 50 V28 M50 50 L64 58" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  coin1: () => <><circle cx={50} cy={50} r={36} fill="#ffcf3a" stroke="#e0a000" strokeWidth={5} /><circle cx={50} cy={50} r={26} fill="none" stroke="#f0b400" strokeWidth={3} /></>,
  wheel: () => <><circle cx={50} cy={50} r={38} fill={INK} /><circle cx={50} cy={50} r={18} fill="#c9c2e0" /><circle cx={50} cy={50} r={6} fill={INK} /></>,
  plate: () => <><circle cx={50} cy={50} r={40} fill="#fff" stroke="#d6d0ea" strokeWidth={4} /><circle cx={50} cy={50} r={26} fill="none" stroke="#e6e0f2" strokeWidth={3} /></>,
  pizzaslice: () => <><path d="M14 18 Q50 4 86 18 L50 92 Z" fill="#ffd27a" stroke="#e0a000" strokeWidth={3} /><path d="M14 18 Q50 4 86 18" stroke="#c9853f" strokeWidth={8} fill="none" /><circle cx={48} cy={34} r={6} fill="#ff4f4f" /><circle cx={56} cy={56} r={5} fill="#ff4f4f" /></>,
  fracwall: () => <><rect x={8} y={14} width={84} height={20} rx={4} fill="#ff9ec2" stroke="#e2569b" strokeWidth={3} /><rect x={8} y={40} width={42} height={20} rx={4} fill="#ffd23f" stroke="#e0a000" strokeWidth={3} /><rect x={50} y={40} width={42} height={20} rx={4} fill="#fff" stroke="#e0a000" strokeWidth={3} />{[0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 21} y={66} width={21} height={20} rx={3} fill={i === 0 ? '#8be07b' : '#fff'} stroke="#3fa35b" strokeWidth={3} />)}</>,
  yield: () => <><path d="M50 10 L92 86 H8 Z" fill="#ffd23f" stroke="#e0a000" strokeWidth={5} strokeLinejoin="round" /><rect x={46} y={36} width={8} height={26} rx={3} fill={INK} /><circle cx={50} cy={72} r={4.5} fill={INK} /></>,
  tent: () => <><path d="M50 12 L92 88 H8 Z" fill="#ff8a4c" /><path d="M50 40 L66 88 H34 Z" fill="#7a3f22" /></>,
  door: () => <><rect x={24} y={6} width={52} height={88} rx={4} fill="#c9853f" stroke="#8a5523" strokeWidth={3} /><circle cx={66} cy={52} r={4} fill="#ffd23f" /><rect x={32} y={16} width={36} height={30} rx={3} fill="#e0a868" /></>,
  book: () => <><rect x={16} y={24} width={68} height={52} rx={4} fill="#5bb8ff" stroke="#3c98e0" strokeWidth={3} /><rect x={22} y={30} width={56} height={6} rx={2} fill="#fff" opacity={0.6} /><rect x={22} y={68} width={56} height={4} fill="#fff" /></>,
  phone: () => <><rect x={30} y={6} width={40} height={88} rx={8} fill={INK} /><rect x={35} y={14} width={30} height={64} rx={3} fill="#9fdcff" /><circle cx={50} cy={86} r={3} fill="#c9c2e0" /></>,
  window: () => <><rect x={14} y={14} width={72} height={72} rx={4} fill="#9fdcff" stroke="#fff" strokeWidth={6} /><path d="M50 14 V86 M14 50 H86" stroke="#fff" strokeWidth={6} /><rect x={10} y={10} width={80} height={80} rx={6} fill="none" stroke="#c9853f" strokeWidth={4} /></>,
  tile: () => <><rect x={12} y={12} width={76} height={76} rx={6} fill="#ff9ec2" /><rect x={26} y={26} width={48} height={48} rx={4} fill="#ffd6e5" /></>,
  napkin: () => <><rect x={14} y={14} width={72} height={72} rx={3} fill="#fff3c4" stroke="#e0c97a" strokeWidth={3} /><path d="M14 14 L86 86" stroke="#e0c97a" strokeWidth={2} strokeDasharray="4 4" /></>,
  dice: () => <><path d="M20 34 L50 20 L80 34 L50 48 Z" fill="#fff" stroke="#c9c2e0" strokeWidth={3} /><path d="M20 34 V70 L50 86 V48 Z" fill="#eee8f6" stroke="#c9c2e0" strokeWidth={3} /><path d="M80 34 V70 L50 86 V48 Z" fill="#dcd5ec" stroke="#c9c2e0" strokeWidth={3} /><circle cx={50} cy={34} r={4} fill={INK} /><circle cx={30} cy={52} r={3.5} fill={INK} /><circle cx={40} cy={66} r={3.5} fill={INK} /><circle cx={65} cy={50} r={3.5} fill={INK} /><circle cx={65} cy={68} r={3.5} fill={INK} /></>,
  giftbox: () => <><path d="M20 38 L50 24 L80 38 L50 52 Z" fill="#ff8fb0" /><path d="M20 38 V72 L50 88 V52 Z" fill="#ff6b8b" /><path d="M80 38 V72 L50 88 V52 Z" fill="#e2566f" /><path d="M35 31 L65 45 V80" stroke="#ffd23f" strokeWidth={6} fill="none" /></>,
  ball: () => <><circle cx={50} cy={50} r={38} fill="#ff6b6b" /><path d="M12 50 Q50 30 88 50" stroke="#fff" strokeWidth={6} fill="none" /><path d="M12 54 Q50 74 88 54" stroke="#ffd23f" strokeWidth={6} fill="none" /><ellipse cx={36} cy={30} rx={8} ry={5} fill="#fff" opacity={0.5} /></>,
  globe: () => <><circle cx={50} cy={46} r={34} fill="#5bb8ff" /><path d="M30 30 Q40 24 46 36 Q38 48 30 44 Z M56 40 Q70 30 76 46 Q66 60 58 54 Z" fill="#6fd06b" /><rect x={46} y={80} width={8} height={10} fill="#9b6b4a" /><rect x={30} y={88} width={40} height={6} rx={3} fill="#9b6b4a" /></>,
  can: () => <><rect x={26} y={18} width={48} height={66} fill="#ff6b6b" /><ellipse cx={50} cy={18} rx={24} ry={8} fill="#c9c2e0" /><ellipse cx={50} cy={84} rx={24} ry={8} fill="#d94848" /><rect x={26} y={38} width={48} height={22} fill="#fff" opacity={0.85} /></>,
  drum: () => <><rect x={18} y={30} width={64} height={46} fill="#5bb8ff" /><ellipse cx={50} cy={30} rx={32} ry={10} fill="#f4f1ff" stroke="#c9c2e0" strokeWidth={3} /><ellipse cx={50} cy={76} rx={32} ry={10} fill="#3c98e0" /><path d="M18 34 L34 76 L50 34 L66 76 L82 34" stroke="#ffd23f" strokeWidth={4} fill="none" /></>,
  icecream: () => <><path d="M30 46 L50 94 L70 46 Z" fill="#e0a868" stroke="#b97a3c" strokeWidth={3} /><circle cx={50} cy={36} r={22} fill="#ff9ec2" /><circle cx={44} cy={28} r={4} fill="#fff" opacity={0.6} /></>,
  partyhat: () => <><path d="M50 8 L80 88 H20 Z" fill="#8b6cf6" /><path d="M34 50 L66 40 M28 70 L72 60" stroke="#ffd23f" strokeWidth={5} /><circle cx={50} cy={8} r={7} fill="#ff6b8b" /></>,
  jug: (c = '#9fdcff') => <><path d="M28 20 H70 L74 88 H24 Z" fill={c} stroke="#5bb8ff" strokeWidth={4} opacity={0.9} /><path d="M72 32 Q92 40 74 64" stroke="#5bb8ff" strokeWidth={6} fill="none" /></>,
  cup: () => <><path d="M24 30 H76 L70 86 H30 Z" fill="#fff" stroke="#c9c2e0" strokeWidth={4} /><path d="M27 42 H73 L70 86 H30 Z" fill="#5bb8ff" /></>,
  ruler: () => <><rect x={6} y={34} width={88} height={32} rx={4} fill="#ffd23f" stroke="#e0a000" strokeWidth={3} />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={14 + i * 9} y={34} width={2.5} height={i % 2 ? 9 : 15} fill={INK} />)}</>,
  bowl: () => <><path d="M10 44 H90 Q86 86 50 86 Q14 86 10 44 Z" fill="#ffb340" /><ellipse cx={50} cy={44} rx={40} ry={8} fill="#fff3d6" /></>,
  bag: () => <><rect x={18} y={30} width={64} height={58} rx={12} fill="#8b6cf6" /><path d="M34 30 V20 A16 16 0 0 1 66 20 V30" stroke="#6a4fd8" strokeWidth={6} fill="none" /><rect x={30} y={50} width={40} height={20} rx={5} fill="#b9b0ff" /></>,
  bed: () => <><rect x={8} y={50} width={84} height={26} rx={6} fill="#5bb8ff" /><rect x={8} y={34} width={14} height={52} rx={4} fill="#9b6b4a" /><rect x={14} y={42} width={26} height={14} rx={7} fill="#fff" /><path d="M30 50 Q60 38 92 50" fill="#ff9ec2" /></>,
  toothbrush: () => <><rect x={14} y={58} width={70} height={12} rx={6} fill="#5bb8ff" transform="rotate(-30 50 64)" /><rect x={60} y={20} width={22} height={14} rx={3} fill="#fff" stroke="#c9c2e0" strokeWidth={2} transform="rotate(-30 70 30)" /></>,
  shapes: (c = '#1f9fd8') => <><rect x={10} y={50} width={38} height={38} rx={4} fill={c} /><circle cx={70} cy={68} r={20} fill="#ff6b8b" /><path d="M50 8 L74 46 H26 Z" fill="#ffd23f" /></>,
  puzzle: (c = '#9b45b8') => <path d="M20 30 H40 A10 10 0 1 1 60 30 H80 V50 A10 10 0 1 0 80 70 V90 H20 V70 A10 10 0 1 1 20 50 Z" fill={c} />,
  chest: () => <><rect x={12} y={44} width={76} height={44} rx={8} fill="#c9853f" stroke="#8a5523" strokeWidth={4} /><path d="M12 48 Q50 12 88 48 Z" fill="#e09a4f" stroke="#8a5523" strokeWidth={4} /><rect x={44} y={50} width={12} height={16} rx={3} fill="#ffd23f" /></>,
  scale: () => <><rect x={46} y={20} width={8} height={66} fill="#8a84a6" /><rect x={26} y={84} width={48} height={8} rx={4} fill="#8a84a6" /><rect x={10} y={20} width={80} height={6} rx={3} fill="#5a527a" /><path d="M10 26 L2 50 H30 Z M90 26 L70 50 H98 Z" fill="#ffd23f" /></>,
};

export type SpriteKind = keyof typeof shapes;
export const SPRITE_KINDS = Object.keys(shapes);

export function Sprite({ kind, color, size = 56, className, style, title }: { kind: string; color?: string; size?: number | string; className?: string; style?: CSSProperties; title?: string }) {
  const draw = shapes[kind] ?? shapes.star;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={style} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {draw(color)}
    </svg>
  );
}

export const BALLOON_COLORS = ['#ff6b8b', '#ffb340', '#6fd06b', '#5bb8ff', '#b68cff', '#ff8a4c'];
export const CANDY_COLORS = ['#ff6fb5', '#5bc8ff', '#ffcf3a', '#7bd88f', '#b68cff'];
