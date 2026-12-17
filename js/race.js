// Carrera contra otros monster trucks y poderes al estilo Mario Kart.
var powerLabel = { turbo: "TURBO", shell: "CAPARAZÓN", oil: "ACEITE", bolt: "RAYO", shield: "ESCUDO" };

function playerName() {
  return playerStyle ? "MonsterWolv" : "MonsterPool";
}

function pickItem() {
  let bag = ["turbo", "turbo", "shell", "oil", "bolt", "shield"];
  return bag[(Math.random() * bag.length) | 0];
}

function rival(name, style, dist, lane, offset) {
  return {
    name, style, s: dist, lane, y: lane * 5.5, offset,
    boost: 0, slow: 0, shield: false, power: null, useCd: 1.6, steerCd: 0,
    kick: 0, vy: 0, sway: 0, pitch: 0, speed: 0
  };
}

function resetRivals() {
  let lead = playerStyle === 1
    ? rival("MonsterPool", 0, 26, 1, 14)
    : rival("MonsterWolv", 1, 26, 1, 14);
  rivals = [
    lead,
    rival("Colmillo", 2, 8, 0, 0),
    rival("Trueno", 3, -14, -1, -18)
  ];
}

function resetRace() {
  power = null;
  shield = false;
  slow = 0;
  hurt = 0;
  shells = [];
  drops = [];
  for (let a of items) {
    a.taken = false;
    a.ringTaken = false;
    a.wet = false;
  }
  resetRivals();
}

function standings() {
  let all = [{ name: playerName(), s, mine: true }];
  for (let r of rivals) all.push({ name: r.name, s: r.s, mine: false });
  all.sort((a, b) => b.s - a.s);
  return all;
}

function buildRaceMeshes() {
  let saved = verts;
  verts = [];
  let steel = [0.86, 0.9, 0.94];
  let fist = [0.1, 0.09, 0.08];
  for (let side of [-1, 1]) {
    truckBox(-2.15, side * 0.95, 1.7, 0.45, 0.85, 0.32, fist);
    for (let i = 0; i < 3; i++) truckBox(-3.7, side * (0.62 + i * 0.28), 1.9, 2.5, 0.1, 0.07, steel);
  }
  claws = buffer(verts);
  verts = [];
  truckBox(0, 0, 0, 0.7, 0.7, 0.55, [0.12, 0.78, 0.22]);
  shellMesh = buffer(verts);
  verts = [];
  truckBox(0, 0, 0, 7, 3.2, 0.07, [0.14, 0.16, 0.1]);
  puddleMesh = buffer(verts);
  verts = saved;
}

function slap(isPlayer, rival) {
  if (isPlayer) {
    if (shield) {
      shield = false;
      message("¡ESCUDO!");
      return;
    }
    if (hurt > 0) return;
    hurt = 1.1;
    slow = Math.max(slow, 1.5);
    boost = 0;
    tone(98, 40, 0.28);
    message("¡CAPARAZÓN!");
    return;
  }
  if (rival.shield) {
    rival.shield = false;
    return;
  }
  rival.slow = Math.max(rival.slow, 1.5);
  rival.boost = 0;
}

function usePower(owner) {
  let isPlayer = !owner;
  let item = isPlayer ? power : owner.power;
  if (!item || state !== "run") return;
  if (isPlayer) power = null;
  else owner.power = null;
  let dist = isPlayer ? s : owner.s;
  let ln = isPlayer ? lane : owner.lane;
  if (item === "turbo") {
    if (isPlayer) {
      boost = Math.max(boost, 18);
      tone(240, 980, 0.34);
      message("¡TURBO!");
    } else owner.boost = Math.max(owner.boost, 16);
  } else if (item === "shield") {
    if (isPlayer) {
      shield = true;
      message("¡ESCUDO!");
    } else owner.shield = true;
  } else if (item === "shell") {
    shells.push({ s: dist + 4, lane: ln, life: 4, owner: isPlayer ? "player" : owner });
    if (isPlayer) {
      tone(180, 90, 0.2);
      message("¡CAPARAZÓN!");
    }
  } else if (item === "oil") {
    drops.push({ s: dist - 7, lane: ln, life: 8, age: 0, warned: false });
    if (isPlayer) message("¡ACEITE ATRÁS!");
  } else if (item === "bolt") {
    if (isPlayer) {
      for (let r of rivals) r.slow = Math.max(r.slow, 2.4);
      message("¡RAYO!");
    } else {
      slow = Math.max(slow, 2.4);
      hurt = Math.max(hurt, 0.4);
      for (let r of rivals) if (r !== owner) r.slow = Math.max(r.slow, 2.4);
      message("¡RAYO DE " + owner.name + "!");
    }
    tone(90, 36, 0.4);
  }
  if (!isPlayer) owner.useCd = 3.5;
}

function updateRival(r, dt, pSpeed) {
  r.slow = Math.max(0, r.slow - dt);
  r.boost = Math.max(0, r.boost - dt * 7);
  r.useCd = Math.max(0, r.useCd - dt);
  r.steerCd -= dt;
  let danger = items.find((a) => (a.kind === "block" || a.kind === "oil") && a.l === r.lane && a.d > r.s && a.d - r.s < 22);
  if (danger && r.steerCd <= 0) {
    r.lane = r.lane === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    r.steerCd = 0.7;
  }
  let prev = r.s;
  let want = pSpeed + (s + r.offset - r.s) * 0.4 + r.boost;
  r.speed = Math.max(14, Math.min(48, want)) * (r.slow > 0 ? 0.5 : 1);
  r.kick *= Math.exp(-3.4 * dt);
  r.vy *= Math.exp(-2.2 * dt);
  r.sway *= Math.exp(-2.2 * dt);
  r.pitch *= Math.exp(-3.2 * dt);
  r.s += dt * (r.speed + r.kick);
  let grip = 1 / (1 + Math.abs(r.vy) * 0.45);
  r.y += (r.lane * 5.5 - r.y) * (1 - Math.exp(-8 * grip * dt));
  r.y += r.vy * dt;

  for (let a of items) {
    let on = Math.abs(r.y - a.l * 5.5) < 2.35;
    if (a.kind === "oil" && on && Math.abs(r.s - a.d) < 4) r.slow = Math.max(r.slow, 0.35);
    if (a.kind === "block" && on && prev < a.d && r.s >= a.d) {
      r.slow = Math.max(r.slow, 1);
      r.boost = 0;
      if (r.lane === a.l) r.lane = a.l <= 0 ? Math.min(1, a.l + 1) : a.l - 1;
    }
    if (a.kind === "crate" && !a.taken && !r.power && on && Math.abs(r.s - a.d) < 1.6) {
      if (Math.abs(s - a.d) > 10) {
        a.taken = true;
        r.power = pickItem();
      }
    }
  }
  for (let d of drops) {
    if (d.age > 0.45 && Math.abs(d.s - r.s) < 3.2 && Math.abs(d.lane * 5.5 - r.y) < 2.3) r.slow = Math.max(r.slow, 0.5);
  }
  if (r.power && r.useCd <= 0) {
    let gap = s - r.s;
    if (r.power === "turbo" && gap > 6) usePower(r);
    else if (r.power === "shell" && gap > 4 && gap < 42) usePower(r);
    else if (r.power === "oil" && gap < -6 && gap > -24) usePower(r);
    else if (r.power === "bolt" && gap > 12) usePower(r);
    else if (r.power === "shield" && r.slow > 0) usePower(r);
  }
}

// Cuerpo del camión en metros, medido sobre el modelo: largo ~5.2, ancho ~4.1.
var BODY_S = 5.15;
var BODY_Y = 4.05;
var ROAD_EDGE = 6.3;
var bumpAt = {};

function pairKey(a, b) {
  let idA = a.player ? "player" : a.ref.name;
  let idB = b.player ? "player" : b.ref.name;
  return idA < idB ? idA + "|" + idB : idB + "|" + idA;
}

function thud() {
  if (bumpCool > 0) return;
  bumpCool = 0.16;
  tone(58, 36, 0.1);
}

function collidePair(a, b) {
  let ds = a.s - b.s;
  let dy = a.y - b.y;
  let penS = BODY_S - Math.abs(ds);
  let penY = BODY_Y - Math.abs(dy);
  if (penS <= 0 || penY <= 0) return;

  let key = pairKey(a, b);
  let cooled = bumpAt[key] > 0;
  if (penS < penY) {
    let dir = ds < 0 ? -1 : 1;
    let push = penS * 0.5 + (cooled ? 0 : 0.7);
    a.s += dir * push;
    b.s -= dir * push;
    if (cooled) return;
    let closing = Math.max(0, dir * (b.vel - a.vel));
    let shove = closing * 0.5 + 10;
    let front = dir > 0 ? a : b;
    let back = dir > 0 ? b : a;
    front.kick += shove;
    front.vel += shove;
    back.kick -= shove * 0.8;
    back.vel -= shove * 0.8;
    front.pitch = Math.max(-0.6, Math.min(0.6, front.pitch + 0.34));
    back.pitch = Math.max(-0.6, Math.min(0.6, back.pitch - 0.28));
    let side = front.y - back.y;
    if (Math.abs(side) < 0.9) side = (back.y > 0.4 ? -1 : 1) * 1.6;
    let glance = Math.sign(side) * (9 + Math.abs(side));
    back.vy -= glance;
    front.vy += glance * 0.35;
    back.sway -= Math.sign(glance) * 0.7;
    front.sway += Math.sign(glance) * 0.28;
    bumpAt[key] = 0.55;
    if (a.player || b.player) thud();
  } else {
    let dir = dy < 0 ? -1 : 1;
    let push = penY * 0.5 + (cooled ? 0 : 0.9);
    a.y += dir * push;
    b.y -= dir * push;
    if (cooled) return;
    let impulse = 12 + Math.max(0, dir * (b.vy - a.vy)) * 0.45;
    a.vy += dir * impulse;
    b.vy -= dir * impulse;
    a.sway += dir * 0.65;
    b.sway -= dir * 0.65;
    if (a.s <= b.s) {
      a.kick -= 5;
      b.kick += 4;
    } else {
      b.kick -= 5;
      a.kick += 4;
    }
    bumpAt[key] = 0.55;
    if (a.player || b.player) thud();
  }
}

function bounceWall(b) {
  if (b.y > ROAD_EDGE && b.vy >= 0) {
    b.y = ROAD_EDGE;
    b.vy = -Math.abs(b.vy) * 0.55 - 3;
    b.kick -= 5;
    b.sway -= 0.5;
    if (b.player) thud();
  } else if (b.y < -ROAD_EDGE && b.vy <= 0) {
    b.y = -ROAD_EDGE;
    b.vy = Math.abs(b.vy) * 0.55 + 3;
    b.kick -= 5;
    b.sway += 0.5;
    if (b.player) thud();
  }
}

function truckPhysics(dt, pSpeed) {
  bumpCool = Math.max(0, bumpCool - dt);
  for (let k in bumpAt) bumpAt[k] = Math.max(0, bumpAt[k] - dt);
  let bodies = [{
    player: true, s, y, vel: pSpeed + kick, kick, vy, sway, pitch: nose
  }];
  for (let r of rivals) {
    bodies.push({
      player: false, ref: r, s: r.s, y: r.y,
      vel: r.speed + r.kick, kick: r.kick, vy: r.vy, sway: r.sway, pitch: r.pitch
    });
  }
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) collidePair(bodies[i], bodies[j]);
    }
  }
  for (let b of bodies) bounceWall(b);
  s = Math.max(0, Math.min(trackLength, bodies[0].s));
  y = bodies[0].y;
  kick = bodies[0].kick;
  vy = bodies[0].vy;
  sway = bodies[0].sway;
  nose = bodies[0].pitch;
  for (let i = 1; i < bodies.length; i++) {
    let b = bodies[i];
    b.ref.s = b.s;
    b.ref.y = b.y;
    b.ref.kick = b.kick;
    b.ref.vy = b.vy;
    b.ref.sway = b.sway;
    b.ref.pitch = b.pitch;
  }
}

function raceStep(dt, prev, pSpeed) {
  for (let a of items) {
    let on = Math.abs(y - a.l * 5.5) < 2.35;
    if (a.kind === "oil") {
      if (on && Math.abs(s - a.d) < 4.2 && z < 0.9) {
        slow = Math.max(slow, 0.4);
        if (!a.wet) {
          a.wet = true;
          tone(70, 40, 0.18);
          message("¡ACEITE!");
        }
      } else if (Math.abs(s - a.d) > 7) a.wet = false;
    }
    if (a.kind === "block" && on && prev < a.d && s >= a.d && z < 1.05) {
      if (shield) {
        shield = false;
        message("¡ESCUDO!");
      } else if (hurt <= 0) {
        hp--;
        hurt = 1.1;
        slow = Math.max(slow, 1.15);
        boost = 0;
        lane = Math.max(-1, Math.min(1, lane + (lane === a.l ? (a.l <= 0 ? 1 : -1) : (lane < a.l ? -1 : 1))));
        tone(98, 28, 0.32);
        message("¡CHOQUE!");
        if (!hp) {
          stop("lose");
          return true;
        }
      }
    }
    if (a.kind === "crate" && !a.taken && !power && on && Math.abs(s - a.d) < 1.7 && z < 2.2) {
      a.taken = true;
      power = pickItem();
      tone(520, 900, 0.18);
      message("¡" + powerLabel[power] + "!");
    }
    if (!a.ringTaken && Math.abs(s - a.ringAt) < 1.7 && Math.abs(y - a.ringLane * 5.5) < 2.2 && z < 3) {
      a.ringTaken = true;
      points++;
      tone(690, 1390, 0.24);
      message("¡ARO!  +1");
    }
  }

  for (let r of rivals) updateRival(r, dt, pSpeed);
  truckPhysics(dt, pSpeed);

  for (let d of drops) d.age += dt;
  for (let d of drops) {
    if (d.age > 0.4 && Math.abs(d.s - s) < 3.2 && Math.abs(d.lane * 5.5 - y) < 2.3 && z < 0.9) {
      slow = Math.max(slow, 0.55);
      if (!d.warned) {
        d.warned = true;
        message("¡PISASTE ACEITE!");
      }
    }
  }
  drops = drops.filter((d) => (d.life -= dt) > 0);

  for (let sh of shells) {
    sh.s += dt * 58;
    sh.life -= dt;
    if (sh.life <= 0) continue;
    if (sh.owner !== "player" && Math.abs(sh.s - s) < 2.3 && Math.abs(sh.lane * 5.5 - y) < 2.5 && z < 2.4) {
      sh.life = 0;
      slap(true);
    }
    for (let r of rivals) {
      if (sh.owner === r || sh.life <= 0) continue;
      if (Math.abs(sh.s - r.s) < 2.3 && Math.abs(sh.lane * 5.5 - r.y) < 2.5) {
        sh.life = 0;
        slap(false, r);
      }
    }
  }
  shells = shells.filter((sh) => sh.life > 0);
  return false;
}

function placeMesh(mesh, dist, lateral, altitude, heading) {
  uniform("car", trackPoint(dist, lateral, altitude));
  uniform("yaw", heading);
  uniform("pitch", 0);
  uniform("wheel", 0);
  uniform("paint", 0);
  draw(mesh);
}

function drawWorldTruck(dist, lateral, altitude, heading, pitch, spin, paint) {
  uniform("car", trackPoint(dist, lateral, altitude));
  uniform("yaw", heading);
  uniform("pitch", pitch);
  uniform("wheel", spin);
  uniform("paint", paint);
  draw(truck);
  if (paint === 1 && claws) draw(claws);
}

function drawRaceExtras() {
  for (let d of drops) placeMesh(puddleMesh, d.s, d.lane * 5.5, 0.05, poseAt(d.s).heading);
  for (let sh of shells) placeMesh(shellMesh, sh.s, sh.lane * 5.5, 1.25, poseAt(sh.s).heading);
  if (state === "run" || state === "pause") {
    for (let r of rivals) drawWorldTruck(r.s, r.y, 1, poseAt(r.s).heading + bendAt(r.s) * 1.15 + r.sway, r.pitch, r.s, r.style);
  }
  let heading = poseAt(s).heading + bendAt(s) * 1.15 + (y - lane * 5.5) * 0.042 + sway;
  drawWorldTruck(s, y, 1 + z, heading, tilt + nose, s, playerStyle);
}
