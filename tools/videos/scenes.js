/* MathVerse original learning videos. Every frame is drawn here in code; nothing is copied. */
export const W = 640, H = 360;
const INK = '#2b2350', SUN = '#ffd23f', GRAPE = '#8b6cf6', CORAL = '#ff7a6b', GRASS = '#7ed957', OK = '#2fbf71';
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

function sky(c, top = '#bfe9ff', bottom = '#fff8ec', grass = true) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (grass) { c.fillStyle = GRASS; c.beginPath(); c.moveTo(0, H - 40); c.quadraticCurveTo(W / 2, H - 70, W, H - 40); c.lineTo(W, H); c.lineTo(0, H); c.fill(); }
}
function text(c, s, x, y, size = 40, color = INK, align = 'center') {
  c.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(4, size / 7); c.strokeStyle = color === '#fff' || color === SUN ? INK : '#fff'; c.lineJoin = 'round'; c.strokeText(s, x, y);
  c.fillStyle = color; c.fillText(s, x, y);
}
function star(c, x, y, r, fill = SUN, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = 3; c.strokeStyle = '#f0a500'; c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(-r * 0.18, -r * 0.05, r * 0.07, 0, 7); c.arc(r * 0.18, -r * 0.05, r * 0.07, 0, 7); c.fill();
  c.restore();
}
function frog(c, x, y, s = 1, squash = 0) {
  c.save(); c.translate(x, y); c.scale(s * (1 + squash * 0.15), s * (1 - squash * 0.15));
  c.fillStyle = '#4caf50'; c.beginPath(); c.ellipse(0, 0, 30, 22, 0, 0, 7); c.fill();
  for (const ex of [-14, 14]) { c.fillStyle = '#4caf50'; c.beginPath(); c.arc(ex, -18, 10, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, -18, 6, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(ex, -18, 3, 0, 7); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 2, 10, 0.2, Math.PI - 0.2); c.stroke();
  c.restore();
}
function title(c, t, s, sub, color = GRAPE) {
  const a = ease(prog(t, 0, 0.6));
  c.save(); c.globalAlpha = a; c.translate(W / 2, H / 2 - 10); c.scale(0.8 + 0.2 * a, 0.8 + 0.2 * a);
  c.fillStyle = '#fff'; roundRect(c, -250, -70, 500, 140, 30); c.fill();
  text(c, s, 0, -18, 48, color); text(c, sub, 0, 34, 24, INK);
  c.restore();
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function bar(c, x, y, w, h, parts, shade, color = '#ff9ec2') {
  for (let i = 0; i < parts; i++) {
    const pw = w / parts; const f = clamp(shade - i, 0, 1);
    c.fillStyle = '#fff'; c.fillRect(x + i * pw, y, pw, h);
    if (f > 0) { c.fillStyle = color; c.fillRect(x + i * pw, y, pw * f, h); }
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x + i * pw, y, pw, h);
  }
}

/* ── 1 · Ten Little Stars (counting to 10) ── */
const countStars = {
  id: 'ten-stars', title: 'Ten Little Stars', blurb: 'Count the stars from one to ten.', world: 'forest', dur: 30,
  cues: [
    [0, 3, 'Ten Little Stars. Let us count together!'],
    ...Array.from({ length: 10 }, (_, i) => [3 + i * 2, 5 + i * 2, ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][i] + (i === 9 ? '!' : '.')]),
    [23, 27, 'Ten stars in the sky. Five and five make ten.'],
    [27, 30, 'Can you count them again?'],
  ],
  draw(c, t) {
    sky(c, '#20184d', '#5b4bd6', false);
    if (t < 3) return title(c, t, 'Ten Little Stars', 'Count from 1 to 10');
    const shown = clamp(Math.floor((t - 3) / 2) + 1, 0, 10);
    for (let i = 0; i < shown; i++) {
      const born = 3 + i * 2; const a = ease(prog(t, born, born + 0.5));
      const x = 90 + (i % 5) * 115, y = i < 5 ? 110 : 220;
      star(c, x, y - (1 - a) * 60, 36 * a + 0.1, i === shown - 1 && t < 23 ? '#fff17a' : SUN, Math.sin(t * 2 + i) * 0.1);
      if (t < 23 || i % 5 === 4) text(c, String(i + 1), x, y + 52, 26, '#fff');
    }
    if (t >= 3 && t < 23) text(c, String(shown), W - 50, 40, 44, SUN);
    if (t >= 23) text(c, '5 + 5 = 10', W / 2, 315, 44, SUN);
  },
};

/* ── 2 · Sharing a Dosa (halves and quarters) ── */
function dosa(c, x, y, r, cuts, sep, eaten = 0) {
  const n = cuts;
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n, a1 = a0 + (2 * Math.PI) / n, mid = (a0 + a1) / 2;
    const dx = Math.cos(mid) * sep, dy = Math.sin(mid) * sep;
    if (i < eaten) continue;
    c.beginPath(); c.moveTo(x + dx, y + dy); c.arc(x + dx, y + dy, r, a0, a1); c.closePath();
    c.fillStyle = '#f4b860'; c.fill(); c.strokeStyle = '#c9853f'; c.lineWidth = 4; c.stroke();
  }
}
const dosaVideo = {
  id: 'dosa-fractions', title: 'Sharing a Dosa', blurb: 'Halves and quarters of a whole.', world: 'candy', dur: 32,
  cues: [
    [0, 3, 'Sharing a Dosa: halves and quarters.'],
    [3, 7, 'Here is one whole dosa.'],
    [7, 12, 'Cut it into two equal parts. Each part is one half.'],
    [12, 16, 'Two halves make one whole.'],
    [16, 21, 'Now cut each half again. Four equal parts!'],
    [21, 25, 'Each part is one quarter.'],
    [25, 29, 'Eat one quarter. Three quarters are left.'],
    [29, 32, 'Equal parts make fair shares.'],
  ],
  draw(c, t) {
    sky(c, '#ffe6f2', '#fff8ec');
    if (t < 3) return title(c, t, 'Sharing a Dosa', 'Halves and quarters', '#e2569b');
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(W / 2, 190, 150, 140, 0, 0, 7); c.fill(); c.strokeStyle = '#d6d0ea'; c.lineWidth = 5; c.stroke();
    const cuts = t < 7 ? 1 : t < 16 ? 2 : 4;
    const sep = cuts === 1 ? 0 : cuts === 2 ? 14 * ease(prog(t, 7, 8.5)) * (t > 12 && t < 16 ? 1 - ease(prog(t, 12, 13)) * 0.8 : 1) : 14 * ease(prog(t, 16, 17.5));
    dosa(c, W / 2, 190, 110, cuts, sep, t >= 25 ? 1 : 0);
    const label = t < 7 ? '1 whole' : t < 12 ? '1/2  +  1/2' : t < 16 ? '2 halves = 1 whole' : t < 21 ? '4 equal parts' : t < 25 ? '1/4 each' : t < 29 ? '3/4 left' : 'Fair shares!';
    text(c, label, W / 2, 40, 38, '#e2569b');
  },
};

/* ── 3 · Frog Hops (adding and taking away on a number line) ── */
const frogVideo = {
  id: 'frog-hops', title: 'Frog Hops', blurb: 'Add and take away on a number line.', world: 'village', dur: 34,
  cues: [
    [0, 3, 'Frog Hops: adding on a number line.'],
    [3, 7, 'Frog starts on three.'],
    [7, 15, 'Hop on four: four, five, six, seven.'],
    [15, 19, 'Three plus four is seven!'],
    [19, 27, 'Now hop back three: six, five, four.'],
    [27, 31, 'Seven take away three is four.'],
    [31, 34, 'Hop forward to add. Hop back to take away.'],
  ],
  draw(c, t) {
    sky(c);
    if (t < 3) return title(c, t, 'Frog Hops', 'Adding on a number line', '#f08a24');
    const x0 = 50, step = 54, y = 250;
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(30, y); c.lineTo(W - 30, y); c.stroke();
    for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(x0 + i * step, y - 10); c.lineTo(x0 + i * step, y + 10); c.stroke(); text(c, String(i), x0 + i * step, y + 32, 24); }
    let pos = 3, hop = 0;
    if (t >= 7 && t < 15) { const k = (t - 7) / 2; pos = 3 + Math.min(4, Math.floor(k)) + (k < 4 ? ease((k % 1) * 1.6) : 0); hop = k < 4 ? Math.sin(Math.min(1, (k % 1) * 1.6) * Math.PI) : 0; }
    else if (t >= 15 && t < 19) pos = 7;
    else if (t >= 19 && t < 27) { const k = (t - 19) / 2.4; pos = 7 - Math.min(3, Math.floor(k)) - (k < 3 ? ease((k % 1) * 1.6) : 0); hop = k < 3 ? Math.sin(Math.min(1, (k % 1) * 1.6) * Math.PI) : 0; }
    else if (t >= 27) pos = 4;
    frog(c, x0 + pos * step, y - 30 - hop * 60, 1, hop > 0.05 ? 0 : 0.3);
    const eq = t < 15 ? '3 + 4 = ?' : t < 19 ? '3 + 4 = 7' : t < 27 ? '7 − 3 = ?' : '7 − 3 = 4';
    text(c, eq, W / 2, 70, 52, t >= 15 && t < 19 || t >= 27 ? OK : INK);
  },
};

/* ── 4 · Tenths and Decimals ── */
const tenthsVideo = {
  id: 'tenths', title: 'Tenths and Decimals', blurb: 'Fill a bar one tenth at a time.', world: 'candy', dur: 32,
  cues: [
    [0, 3, 'Tenths and decimals.'],
    [3, 7, 'This bar is one whole, cut into ten equal parts.'],
    [7, 11, 'One part is one tenth. We write it 0.1.'],
    [11, 21, 'Two tenths, three tenths, all the way to seven tenths: 0.7.'],
    [21, 26, 'Ten tenths fill the whole bar. That is 1.'],
    [26, 32, 'The first digit after the point counts tenths.'],
  ],
  draw(c, t) {
    sky(c, '#e2e7ff', '#fff8ec', false);
    if (t < 3) return title(c, t, 'Tenths and Decimals', 'One whole, ten parts');
    const shade = t < 7 ? 0 : t < 11 ? ease(prog(t, 7, 8)) : t < 21 ? 1 + 6 * prog(t, 11, 20) : t < 26 ? 7 + 3 * ease(prog(t, 21, 23)) : 10;
    bar(c, 50, 150, 540, 70, 10, shade, '#8b6cf6');
    const k = Math.round(shade * 10) / 10;
    const whole = Math.floor(k + 1e-9);
    const label = t < 7 ? '1 whole = 10 parts' : k >= 10 ? '10/10 = 1' : `${Math.floor(k)}/10 = 0.${Math.floor(k)}`;
    text(c, label, W / 2, 75, 48, GRAPE);
    if (t >= 26) text(c, '0 . 7  →  7 tenths', W / 2, 290, 40, CORAL);
    void whole;
  },
};

/* ── 5 · Adding Fractions (Grade 5: unlike denominators) ── */
const addFracVideo = {
  id: 'add-fractions', title: 'Adding Fractions', blurb: 'One half plus one quarter, with equal pieces.', world: 'candy', dur: 34,
  cues: [
    [0, 3, 'Adding fractions with different bottoms.'],
    [3, 8, 'One half plus one quarter. The pieces are different sizes.'],
    [8, 15, 'Cut the half into two quarters. One half is two quarters.'],
    [15, 21, 'Now the pieces match: two quarters plus one quarter.'],
    [21, 27, 'That makes three quarters.'],
    [27, 34, 'Make the bottoms the same, then add the tops.'],
  ],
  draw(c, t) {
    sky(c, '#ffe6f2', '#fff8ec', false);
    if (t < 3) return title(c, t, 'Adding Fractions', '1/2 + 1/4', '#e2569b');
    const split = ease(prog(t, 9, 11));
    // first bar: 1/2, which becomes 2/4
    const parts1 = split > 0.5 ? 4 : 2, shade1 = split > 0.5 ? 2 : 1;
    bar(c, 60, 110, 520, 50, parts1, shade1, '#ff9ec2');
    bar(c, 60, 190, 520, 50, 4, 1, SUN);
    text(c, t < 9 ? '1/2' : '2/4', 30, 135, 28, '#e2569b');
    text(c, '1/4', 30, 215, 28, '#f0a500');
    if (t >= 21) {
      const a = ease(prog(t, 21, 22.5));
      c.globalAlpha = a; bar(c, 60, 270, 520, 50, 4, 3, OK); c.globalAlpha = 1;
      text(c, '3/4', 30, 295, 28, OK);
    }
    const eq = t < 8 ? '1/2 + 1/4 = ?' : t < 15 ? '1/2 = 2/4' : t < 21 ? '2/4 + 1/4 = ?' : '2/4 + 1/4 = 3/4';
    text(c, eq, W / 2, 50, 44, t >= 21 ? OK : INK);
  },
};

export const VIDEOS = [countStars, dosaVideo, frogVideo, tenthsVideo, addFracVideo];

/** A gentle original tune for each video (MIDI note numbers, one per beat). */
export const TUNES = {
  'ten-stars': [67, 72, 76, 72, 74, 71, 67, 71],
  'dosa-fractions': [64, 67, 71, 76, 71, 67, 64, 62],
  'frog-hops': [60, 64, 67, 64, 65, 69, 72, 69],
  tenths: [62, 66, 69, 74, 69, 66, 62, 66],
  'add-fractions': [65, 69, 72, 77, 72, 69, 67, 64],
};
