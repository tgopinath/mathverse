import type { CompanionId } from '../lib/store';

export type Mood = 'idle' | 'happy' | 'thinking' | 'celebrate' | 'encourage' | 'walk' | 'sleep';

export const COMPANIONS: Record<CompanionId, { name: string; body: string; belly: string; accent: string; label: string }> = {
  rabbit: { name: 'Bunbun', label: 'Rabbit', body: '#f4efe9', belly: '#ffffff', accent: '#ffb3c7' },
  cat: { name: 'Miko', label: 'Cat', body: '#ffb860', belly: '#ffe7c4', accent: '#ff8a3d' },
  dino: { name: 'Rexy', label: 'Dinosaur', body: '#7fd67a', belly: '#e3f8bf', accent: '#3fa35b' },
  fox: { name: 'Foxy', label: 'Fox', body: '#ff8a4c', belly: '#fff3e6', accent: '#c9541f' },
  panda: { name: 'Bao', label: 'Panda', body: '#ffffff', belly: '#f3f3f3', accent: '#3a3a4a' },
  robot: { name: 'Bolt', label: 'Robot', body: '#a7d0ff', belly: '#e3f0ff', accent: '#5b8def' },
};

export const COMPANION_IDS = Object.keys(COMPANIONS) as CompanionId[];

const INK = '#2f2750';
const LINE = '#00000026';

/** One SVG rig drives all six companions, seven moods and six costumes. */
export function Companion({ kind, mood = 'idle', costume, size = 120, className = '' }: { kind: CompanionId; mood?: Mood; costume?: string | null; size?: number; className?: string }) {
  const c = COMPANIONS[kind];
  const robot = kind === 'robot';
  const panda = kind === 'panda';
  const eyeFill = panda ? '#fff' : INK;
  const arc = mood === 'happy' || mood === 'celebrate' || mood === 'encourage';
  const armsUp = mood === 'celebrate';

  return (
    <svg viewBox="0 0 120 132" width={size} height={size * 1.1} className={`companion mood-${mood} ${className}`} role="img" aria-label={`${c.name} the ${c.label.toLowerCase()}`}>
      <ellipse cx={60} cy={128} rx={30} ry={4} fill="#00000018" className="c-shadow" />
      <g className="c-body">
        {/* tails and back parts */}
        {kind === 'fox' && <path d="M84 104 C112 100 116 70 100 64 C104 82 94 92 80 94 Z" fill={c.body} stroke={LINE} strokeWidth={2} />}
        {kind === 'fox' && <path d="M100 64 C108 70 108 80 104 84 C102 76 100 70 96 68 Z" fill="#fff" />}
        {kind === 'dino' && <path d="M34 108 C10 110 4 96 8 90 C16 98 26 98 36 96 Z" fill={c.body} stroke={LINE} strokeWidth={2} />}
        {kind === 'cat' && <path d="M86 112 C108 110 110 86 98 82" stroke={c.body} strokeWidth={8} fill="none" strokeLinecap="round" />}

        {/* ears */}
        {kind === 'rabbit' && (
          <g className="c-ears">
            <ellipse cx={44} cy={18} rx={9} ry={22} fill={c.body} stroke={LINE} strokeWidth={2} transform="rotate(-8 44 18)" />
            <ellipse cx={76} cy={18} rx={9} ry={22} fill={c.body} stroke={LINE} strokeWidth={2} transform="rotate(8 76 18)" />
            <ellipse cx={44} cy={20} rx={4} ry={14} fill={c.accent} transform="rotate(-8 44 20)" />
            <ellipse cx={76} cy={20} rx={4} ry={14} fill={c.accent} transform="rotate(8 76 20)" />
          </g>
        )}
        {(kind === 'cat' || kind === 'fox') && (
          <g>
            <path d={kind === 'fox' ? 'M28 40 L30 4 L56 26 Z' : 'M30 38 L34 10 L54 26 Z'} fill={c.body} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
            <path d={kind === 'fox' ? 'M92 40 L90 4 L64 26 Z' : 'M90 38 L86 10 L66 26 Z'} fill={c.body} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
            <path d={kind === 'fox' ? 'M33 32 L34 12 L48 26 Z' : 'M35 32 L37 16 L48 27 Z'} fill={kind === 'fox' ? '#3a2b2b' : '#ffc6a0'} />
            <path d={kind === 'fox' ? 'M87 32 L86 12 L72 26 Z' : 'M85 32 L83 16 L72 27 Z'} fill={kind === 'fox' ? '#3a2b2b' : '#ffc6a0'} />
          </g>
        )}
        {panda && (
          <g>
            <circle cx={32} cy={26} r={12} fill={c.accent} />
            <circle cx={88} cy={26} r={12} fill={c.accent} />
          </g>
        )}
        {kind === 'dino' && (
          <g fill={c.accent}>
            <path d="M44 24 L50 8 L56 22 Z" />
            <path d="M56 22 L62 6 L68 22 Z" />
            <path d="M68 24 L76 12 L78 28 Z" />
          </g>
        )}
        {robot && (
          <g>
            <line x1={60} y1={22} x2={60} y2={8} stroke="#7b88a8" strokeWidth={4} />
            <circle cx={60} cy={7} r={6} fill="#ffd23f" className="c-antenna" />
            <rect x={18} y={44} width={10} height={20} rx={4} fill={c.accent} />
            <rect x={92} y={44} width={10} height={20} rx={4} fill={c.accent} />
          </g>
        )}

        {/* body */}
        <ellipse cx={60} cy={102} rx={30} ry={24} fill={c.body} stroke={LINE} strokeWidth={2} />
        <ellipse cx={60} cy={106} rx={18} ry={15} fill={c.belly} />
        <ellipse cx={46} cy={124} rx={10} ry={6} fill={panda ? c.accent : c.body} stroke={LINE} strokeWidth={2} />
        <ellipse cx={74} cy={124} rx={10} ry={6} fill={panda ? c.accent : c.body} stroke={LINE} strokeWidth={2} />
        <g className="c-arm-l">
          <ellipse cx={armsUp ? 26 : 31} cy={armsUp ? 78 : 100} rx={8} ry={13} fill={panda ? c.accent : c.body} stroke={LINE} strokeWidth={2} transform={armsUp ? 'rotate(35 26 78)' : 'rotate(15 31 100)'} />
        </g>
        <g className="c-arm-r">
          <ellipse cx={armsUp ? 94 : 89} cy={armsUp ? 78 : 100} rx={8} ry={13} fill={panda ? c.accent : c.body} stroke={LINE} strokeWidth={2} transform={armsUp ? 'rotate(-35 94 78)' : 'rotate(-15 89 100)'} />
        </g>
        {costume === 'scarf' && (
          <g>
            <rect x={34} y={78} width={52} height={10} rx={5} fill="#ff5d6c" />
            <rect x={70} y={84} width={10} height={20} rx={4} fill="#ff5d6c" transform="rotate(-10 75 84)" />
          </g>
        )}

        {/* head */}
        {robot ? (
          <rect x={24} y={22} width={72} height={62} rx={20} fill={c.body} stroke={LINE} strokeWidth={2} />
        ) : (
          <circle cx={60} cy={54} r={34} fill={c.body} stroke={LINE} strokeWidth={2} />
        )}
        {kind === 'fox' && <path d="M30 62 Q60 50 90 62 Q84 88 60 88 Q36 88 30 62 Z" fill="#fff6ec" />}
        {robot && <rect x={34} y={38} width={52} height={34} rx={12} fill="#2f3a5c" />}
        {panda && (
          <g fill={c.accent}>
            <ellipse cx={46} cy={54} rx={9} ry={11} transform="rotate(20 46 54)" />
            <ellipse cx={74} cy={54} rx={9} ry={11} transform="rotate(-20 74 54)" />
          </g>
        )}

        {/* eyes */}
        <g className={mood === 'idle' || mood === 'walk' ? 'c-blink' : ''}>
          {mood === 'sleep' ? (
            <g stroke={robot ? '#9ff0ff' : eyeFill} strokeWidth={3.2} fill="none" strokeLinecap="round">
              <path d="M41 54 Q47 58 53 54" />
              <path d="M67 54 Q73 58 79 54" />
            </g>
          ) : arc ? (
            <g stroke={robot ? '#9ff0ff' : eyeFill} strokeWidth={3.6} fill="none" strokeLinecap="round">
              <path d="M41 56 Q47 48 53 56" />
              <path d="M67 56 Q73 48 79 56" />
            </g>
          ) : (
            <g>
              <circle cx={47} cy={54} r={5.6} fill={robot ? '#9ff0ff' : eyeFill} />
              <circle cx={73} cy={54} r={5.6} fill={robot ? '#9ff0ff' : eyeFill} />
              {panda && <circle cx={mood === 'thinking' ? 48.5 : 47} cy={mood === 'thinking' ? 52 : 54.5} r={3} fill={INK} />}
              {panda && <circle cx={mood === 'thinking' ? 74.5 : 73} cy={mood === 'thinking' ? 52 : 54.5} r={3} fill={INK} />}
              <circle cx={mood === 'thinking' ? 48.5 : 45.5} cy={mood === 'thinking' ? 51 : 52} r={1.9} fill="#fff" />
              <circle cx={mood === 'thinking' ? 74.5 : 71.5} cy={mood === 'thinking' ? 51 : 52} r={1.9} fill="#fff" />
            </g>
          )}
        </g>

        {/* nose, cheeks, mouth */}
        {!robot && kind !== 'dino' && <ellipse cx={60} cy={63} rx={3.4} ry={2.4} fill={panda ? INK : '#e0607e'} />}
        {kind === 'dino' && (
          <g fill="#2f6b3a">
            <circle cx={56} cy={62} r={1.4} />
            <circle cx={64} cy={62} r={1.4} />
          </g>
        )}
        {!robot && (
          <g fill="#ff8fa3" opacity={0.55}>
            <ellipse cx={38} cy={66} rx={5} ry={3} />
            <ellipse cx={82} cy={66} rx={5} ry={3} />
          </g>
        )}
        {mood === 'happy' || mood === 'celebrate' ? (
          <g>
            <path d={mood === 'celebrate' ? 'M48 67 Q60 86 72 67 Z' : 'M51 67 Q60 80 69 67 Z'} fill={robot ? '#9ff0ff' : '#7a2b3a'} />
            {!robot && <ellipse cx={60} cy={mood === 'celebrate' ? 77 : 73.5} rx={5} ry={2.6} fill="#ff8fa3" />}
          </g>
        ) : mood === 'sleep' ? (
          <circle cx={60} cy={70} r={2.6} fill={robot ? '#9ff0ff' : INK} />
        ) : mood === 'thinking' ? (
          <path d="M55 71 Q61 68 66 70" stroke={robot ? '#9ff0ff' : INK} strokeWidth={3} fill="none" strokeLinecap="round" />
        ) : (
          <path d="M52 68 Q60 75 68 68" stroke={robot ? '#9ff0ff' : INK} strokeWidth={3} fill="none" strokeLinecap="round" />
        )}

        {/* costumes on the head */}
        {costume === 'crown' && <path d="M40 26 L44 8 L52 20 L60 4 L68 20 L76 8 L80 26 Z" fill="#ffd23f" stroke="#e0a000" strokeWidth={2} strokeLinejoin="round" />}
        {costume === 'party' && (
          <g>
            <path d="M48 24 L62 -6 L74 22 Z" fill="#8b6cf6" />
            <path d="M52 16 L68 10 M56 6 L65 3" stroke="#ffd23f" strokeWidth={3} />
            <circle cx={62} cy={-6} r={5} fill="#ff6b8b" />
          </g>
        )}
        {costume === 'bow' && (
          <g transform="translate(80 26)">
            <path d="M0 0 L-14 -9 L-14 9 Z M0 0 L14 -9 L14 9 Z" fill="#ff6fb5" />
            <circle r={4} fill="#ff3d94" />
          </g>
        )}
        {costume === 'glasses' && (
          <g stroke={INK} strokeWidth={2.6} fill="#ffffff30">
            <circle cx={47} cy={54} r={10} />
            <circle cx={73} cy={54} r={10} />
            <path d="M57 53 L63 53" />
          </g>
        )}
        {costume === 'flower' && (
          <g transform="translate(30 30)">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx={0} cy={-7} rx={4.5} ry={7} fill="#ff9ec2" transform={`rotate(${a})`} />
            ))}
            <circle r={4} fill="#ffd23f" />
          </g>
        )}
      </g>

      {mood === 'sleep' && (
        <g className="c-zzz" fill="#7c8cf8" fontWeight={800} fontFamily="inherit">
          <text x={92} y={30} fontSize={16}>z</text>
          <text x={102} y={16} fontSize={12}>z</text>
        </g>
      )}
      {mood === 'thinking' && (
        <g className="c-think" fill="#fff" stroke="#d6d0ea" strokeWidth={2}>
          <circle cx={98} cy={30} r={4} />
          <circle cx={106} cy={18} r={6} />
        </g>
      )}
      {mood === 'celebrate' && (
        <g className="c-sparkle" fill="#ffd23f">
          <path d="M12 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
          <path d="M104 44 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" />
        </g>
      )}
    </svg>
  );
}
