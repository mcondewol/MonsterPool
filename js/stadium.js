// Pista, gradas, obstáculos, aros y la meta, siguiendo las curvas.
// En vez de rampas: aceite, bloques y cajas de poder.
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

function oilPatch(d, lateral) {
  trackBox(d, lateral, 0.03, 9, 3.6, 0.04, [0.1, 0.12, 0.08]);
  trackBox(d, lateral, 0.06, 4, 1.5, 0.025, [0.22, 0.24, 0.16]);
}

function roadBlock(d, lateral) {
  trackBox(d, lateral, 0, 1.6, 4.2, 1.15, [0.42, 0.44, 0.48]);
  trackBox(d, lateral, 0.7, 1.65, 4.35, 0.2, [0.95, 0.72, 0.1]);
}

function crateAt(d, lateral) {
  trackBox(d, lateral, 0.12, 1.35, 1.35, 1.25, [0.98, 0.78, 0.08]);
  trackBox(d, lateral, 1.3, 0.72, 0.72, 0.12, cream);
  trackBox(d, lateral, 1.15, 0.18, 0.18, 0.28, coal);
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
  let kinds = ["crate", "oil", "block"];
  let n = 0;
  for (let d = 90; d < trackLength - 55; d += 82) {
    let l = lanes[n % lanes.length];
    let kind = kinds[n % kinds.length];
    let ringLane = l === 0 ? 1 : 0;
    let item = { d, l, kind, ringLane, ringAt: d + 14, ringTaken: false, taken: false, wet: false };
    items.push(item);
    if (kind === "oil") oilPatch(d, l * 5.5);
    if (kind === "block") roadBlock(d, l * 5.5);
    if (kind === "crate") item.box = withMesh(() => crateAt(d, l * 5.5));
    item.ring = withMesh(() => ringOnTrack(d + 14, ringLane * 5.5, 2.15));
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
