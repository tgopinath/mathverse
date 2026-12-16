/**
 * Chrome's MediaRecorder writes fragmented MP4 whose header durations only cover the first
 * fragment. This rewrites mvhd/tkhd/mdhd durations from the fragments and adds an mehd box,
 * so players show the real length and can seek. Pure byte surgery, no re-encoding.
 */
const u32 = (b, o) => b.readUInt32BE(o);
const u64 = (b, o) => Number(b.readBigUInt64BE(o));
function boxes(b, start, end) {
  const out = [];
  for (let i = start; i < end;) { const size = u32(b, i); out.push({ type: b.toString('latin1', i + 4, i + 8), start: i, size }); if (!size) break; i += size; }
  return out;
}
const child = (b, box, type) => boxes(b, box.start + 8, box.start + box.size).find((x) => x.type === type);

export function fixMp4(buf) {
  const top = boxes(buf, 0, buf.length);
  const moov = top.find((x) => x.type === 'moov');
  const ends = new Map(); // track id → end time in track timescale
  for (const moof of top.filter((x) => x.type === 'moof')) {
    for (const traf of boxes(buf, moof.start + 8, moof.start + moof.size).filter((x) => x.type === 'traf')) {
      const tfhd = child(buf, traf, 'tfhd'); const tfdt = child(buf, traf, 'tfdt'); const trun = child(buf, traf, 'trun');
      const id = u32(buf, tfhd.start + 12);
      const tfhdFlags = u32(buf, tfhd.start + 8) & 0xffffff;
      let p = tfhd.start + 16;
      if (tfhdFlags & 0x1) p += 8; if (tfhdFlags & 0x2) p += 4;
      const defDur = tfhdFlags & 0x8 ? u32(buf, p) : 0;
      const base = buf[tfdt.start + 8] === 1 ? u64(buf, tfdt.start + 12) : u32(buf, tfdt.start + 12);
      const flags = u32(buf, trun.start + 8) & 0xffffff;
      const count = u32(buf, trun.start + 12);
      let q = trun.start + 16 + (flags & 0x1 ? 4 : 0) + (flags & 0x4 ? 4 : 0);
      const per = [0x100, 0x200, 0x400, 0x800].filter((f) => flags & f).length * 4;
      let sum = 0;
      for (let k = 0; k < count; k++) { sum += flags & 0x100 ? u32(buf, q) : defDur; q += per; }
      ends.set(id, Math.max(ends.get(id) ?? 0, base + sum));
    }
  }
  const mvhd = child(buf, moov, 'mvhd');
  const v1 = buf[mvhd.start + 8] === 1;
  const movieScale = v1 ? u32(buf, mvhd.start + 28) : u32(buf, mvhd.start + 20);
  let movieDur = 0;
  for (const trak of boxes(buf, moov.start + 8, moov.start + moov.size).filter((x) => x.type === 'trak')) {
    const tkhd = child(buf, trak, 'tkhd'); const mdia = child(buf, trak, 'mdia'); const mdhd = child(buf, mdia, 'mdhd');
    const id = buf[tkhd.start + 8] === 1 ? u32(buf, tkhd.start + 28) : u32(buf, tkhd.start + 20);
    const mv1 = buf[mdhd.start + 8] === 1;
    const scale = mv1 ? u32(buf, mdhd.start + 28) : u32(buf, mdhd.start + 20);
    const end = ends.get(id) ?? 0;
    if (mv1) buf.writeBigUInt64BE(BigInt(end), mdhd.start + 32); else buf.writeUInt32BE(end, mdhd.start + 24);
    const inMovie = Math.round((end / scale) * movieScale);
    if (buf[tkhd.start + 8] === 1) buf.writeBigUInt64BE(BigInt(inMovie), tkhd.start + 36); else buf.writeUInt32BE(inMovie, tkhd.start + 28);
    movieDur = Math.max(movieDur, inMovie);
  }
  if (v1) buf.writeBigUInt64BE(BigInt(movieDur), mvhd.start + 32); else buf.writeUInt32BE(movieDur, mvhd.start + 24);
  const mvex = child(buf, moov, 'mvex');
  if (!mvex || child(buf, mvex, 'mehd')) return { buf, seconds: movieDur / movieScale };
  const mehd = Buffer.alloc(20);
  mehd.writeUInt32BE(20, 0); mehd.write('mehd', 4, 'latin1'); mehd.writeUInt32BE(0x01000000, 8); mehd.writeBigUInt64BE(BigInt(movieDur), 12);
  const out = Buffer.concat([buf.subarray(0, mvex.start + 8), mehd, buf.subarray(mvex.start + 8)]);
  out.writeUInt32BE(moov.size + 20, moov.start);
  out.writeUInt32BE(mvex.size + 20, mvex.start); // mvex starts before the insert point
  return { buf: out, seconds: movieDur / movieScale };
}
