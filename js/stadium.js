// Pista, gradas, rampas, aros, barreras y la meta, siguiendo las curvas.
// La altura de cada rampa es 2.1; game.js usa el mismo número para el salto.
// Las rampas impares son impulsadores (franjas celestes).
function trackBox(dist, lat, z, length, width, height, color, rise = 0) {
  let back = dist - length / 2, front = dist + length / 2;
  let u = lat - width / 2, v = lat + width / 2, top = z + height;
  let a = trackPoint(front, u, z), b = trackPoint(back, u, z);
  let c = trackPoint(back, v, z), d = trackPoint(front, v, z);
  let e = trackPoint(front, u, top + rise), f = trackPoint(back, u, top);
  let h = trackPoint(back, v, top), j = trackPoint(front, v, top + rise);
  quad(e, f, h, j, color);
  quad(a, b, f, e, color);
  quad(b, c, h, f, color);
  quad(c, d, j, h, color);
  quad(d, a, e, j, color);
}

function ringOnTrack(dist, lateral, height) {
  let p = poseAt(dist);
  let f = forwardOf(p.heading), r = rightOf(p.heading);
  let cx = p.x + r[0] * lateral, cy = p.y + r[1] * lateral;
  function pt(i, j) {
    let a = i * Math.PI / 16, b = j * Math.PI / 3, R = 1.58 + 0.18 * Math.cos(b);
    let lx = 0.18 * Math.sin(b), ly = R * Math.cos(a), lz = R * Math.sin(a);
    return [cx - f[0] * lx + r[0] * ly, cy - f[1] * lx + r[1] * ly, height + lz];
  }
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 6; j++) quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), gold);
  }
}

function withMesh(fn) {
  let saved = verts;
  verts = [];
  fn();
  let mesh = buffer(verts);
  verts = saved;
  return mesh;
}

function ramp(d, lateral, turbo) {
  let edge = turbo ? [1, 0.92, 0.15] : gold;
  trackBox(d - 5, lateral, 0.025, 10, 4.7, 0.03, turbo ? [0.05, 0.32, 0.36] : coal, 2.1);
  for (let j of [-1, 1]) trackBox(d - 5, lateral + j * 2.25, 0.055, 10, 0.2, 0.05, edge, 2.1);
  if (!turbo) return;
  for (let n = 0; n < 4; n++) {
    let sd = d - 8.4 + n * 2.15;
    let len = 0.5;
    let along = sd - len / 2 - (d - 10);
    trackBox(sd, lateral, 0.055 + 0.21 * along - 0.02, len, 3.3, 0.045, n % 2 ? edge : [0.15, 0.95, 0.98], 0.21 * len);
  }
}

function build() {
  let dirt = [0.66, 0.43, 0.28];
  for (let dist = -32; dist < trackLength + 24; dist += 8) {
    trackBox(dist, 0, -0.2, 8.3, 40, 0.2, dirt);
    trackBox(dist, 2.75, 0.02, 4, 0.12, 0.025, cream);
    trackBox(dist, -2.75, 0.02, 4, 0.12, 0.025, cream);
    let curb = Math.floor(dist / 8) % 2 ? red : cream;
    trackBox(dist, 9, 0, 8.15, 1, 1.2, curb);
    trackBox(dist, -9, 0, 8.15, 1, 1.2, curb);
    for (let row = 0; row < 5; row++) {
      let lat = 12 + row * 1.25;
      let color = row % 4 ? coal : [0.38, 0.4, 0.43];
      trackBox(dist, lat, 0, 6.6, 1.26, 1.7 + row * 0.77, color);
      trackBox(dist, -lat, 0, 6.6, 1.26, 1.7 + row * 0.77, color);
    }
    if (Math.round(dist / 8) % 6 === 0) {
      for (let side of [-1, 1]) {
        trackBox(dist, 17.5 * side, 0, 0.32, 0.32, 15, coal);
        trackBox(dist, 17.5 * side, 14, 5, 0.8, 2, cream);
      }
    }
  }

  let lanes = [0, 1, 0, -1, -1, 0, 1, 1, 0, -1, 0, 0, 1, -1, 0, 1];
  let n = 0;
  for (let d = 75; d < trackLength - 55; d += 78) {
    let l = lanes[n % lanes.length];
    let a = l * 5.5;
    let turbo = n % 2 === 1;
    let item = { d, l, hit: false, turbo };
    items.push(item);
    ramp(d, a, turbo);
    item.ring = withMesh(() => ringOnTrack(d + 10, a, 6.25));
    let wall = l === 1 ? -1 : l + 1;
    item.wall = wall;
    trackBox(d, wall * 5.5, 0, 1.4, 4.7, 1.45, red);
    for (let k = -2; k <= 2; k++) trackBox(d - 0.71, wall * 5.5 + k, 0.48, 0.04, 0.48, 0.51, cream);
    n++;
  }

  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 2; j++) {
      trackBox(trackLength + j - 0.5, -7.5 + i, 0, 1, 1, 0.045, (i + j) % 2 ? cream : coal);
    }
  }

  arena = buffer(verts);
  verts = [];
}
