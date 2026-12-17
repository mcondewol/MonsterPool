// Recorrido. Cada tramo es una recta (len, en metros) o una curva
// (turn en grados: positivo a la izquierda; radius es el radio).
var trackSegments = [
  { len: 300 },
  { turn: 68, radius: 125 },
  { len: 220 },
  { turn: -62, radius: 145 },
  { len: 260 },
  { turn: 80, radius: 115 },
  { len: 240 },
  { turn: -48, radius: 155 },
  { len: 384 }
];

var trackLength = 0;
var trackSamples = [];

function forwardOf(h) {
  return [-Math.cos(h), -Math.sin(h)];
}

function rightOf(h) {
  return [-Math.sin(h), Math.cos(h)];
}

function buildTrack() {
  let x = 0, y = 0, heading = 0, s = 0;
  trackSamples = [{ s, x, y, heading }];
  for (let seg of trackSegments) {
    if (seg.len) {
      let n = Math.max(1, Math.ceil(seg.len / 4));
      for (let i = 1; i <= n; i++) {
        let ds = seg.len * i / n;
        let f = forwardOf(heading);
        trackSamples.push({ s: s + ds, x: x + f[0] * ds, y: y + f[1] * ds, heading });
      }
      let f = forwardOf(heading);
      x += f[0] * seg.len;
      y += f[1] * seg.len;
      s += seg.len;
    } else {
      let angle = seg.turn * Math.PI / 180;
      let radius = seg.radius;
      let dir = Math.sign(angle);
      let arc = Math.abs(angle) * radius;
      let r0 = rightOf(heading);
      let ox = x - r0[0] * radius * dir;
      let oy = y - r0[1] * radius * dir;
      let n = Math.max(2, Math.ceil(arc / 4));
      for (let i = 1; i <= n; i++) {
        let t = i / n;
        let h = heading + angle * t;
        let r = rightOf(h);
        trackSamples.push({
          s: s + arc * t,
          x: ox + r[0] * radius * dir,
          y: oy + r[1] * radius * dir,
          heading: h
        });
      }
      heading += angle;
      let r = rightOf(heading);
      x = ox + r[0] * radius * dir;
      y = oy + r[1] * radius * dir;
      s += arc;
    }
  }
  trackLength = s;
}

function poseAt(dist) {
  let n = trackSamples.length;
  if (dist <= 0) {
    let p = trackSamples[0];
    let f = forwardOf(p.heading);
    return { x: p.x + f[0] * dist, y: p.y + f[1] * dist, heading: p.heading };
  }
  if (dist >= trackLength) {
    let p = trackSamples[n - 1];
    let f = forwardOf(p.heading);
    let extra = dist - trackLength;
    return { x: p.x + f[0] * extra, y: p.y + f[1] * extra, heading: p.heading };
  }
  let lo = 0, hi = n - 1;
  while (lo + 1 < hi) {
    let mid = (lo + hi) >> 1;
    if (trackSamples[mid].s <= dist) lo = mid;
    else hi = mid;
  }
  let a = trackSamples[lo], b = trackSamples[hi];
  let t = (dist - a.s) / (b.s - a.s);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    heading: a.heading + (b.heading - a.heading) * t
  };
}

function bendAt(dist) {
  let ahead = poseAt(dist + 14).heading;
  let behind = poseAt(dist - 8).heading;
  let curve = ahead - behind;
  if (curve > Math.PI) curve -= Math.PI * 2;
  if (curve < -Math.PI) curve += Math.PI * 2;
  return curve;
}

function trackPoint(dist, lateral, z) {
  let p = poseAt(dist);
  let r = rightOf(p.heading);
  return [p.x + r[0] * lateral, p.y + r[1] * lateral, z];
}

buildTrack();
