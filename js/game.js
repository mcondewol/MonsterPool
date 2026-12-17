// Reglas de la carrera, cámara, controles y arranque.
function play() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    motor = audio.createOscillator();
    gain = audio.createGain();
    motor.type = "triangle";
    motor.connect(gain).connect(audio.destination);
    motor.start();
  }
  if (audio) {
    audio.resume();
    gain.gain.value = 0.095;
  }
  if (state !== "pause") {
    s = lane = y = z = vz = points = clock = tilt = flash = boost = 0;
    hp = 3;
    for (let a of items) a.hit = false;
    $("notice").textContent = "";
  }
  state = "run";
  $("keys").hidden = $("hud").hidden = false;
  $("panel").hidden = true;
  last = performance.now();
}

function stop(mode) {
  state = mode;
  if (gain) gain.gain.value = 0;
  $("panel").hidden = false;
  $("hud").hidden = $("keys").hidden = true;
  $("tag").textContent = "MONSTERPOOL   /   ESTADIO 01";
  $("title").textContent = mode === "pause" ? "PAUSA" : mode === "win" ? "¡META!" : "FIN DE CARRERA";
  $("info").textContent = Math.floor(s) + " m  ·  " + points + " de " + items.length + " aros  ·  " + clock.toFixed(1) + " s";
  $("start").textContent = mode === "pause" ? "CONTINUAR ▶" : "VOLVER A JUGAR";
  $("notice").textContent = "";
}

function action(k) {
  if (k === "pause") {
    if (state === "run") stop("pause");
    else if (state === "pause") play();
    return;
  }
  if (state !== "run") return;
  if (k === "jump") {
    if (z < 0.05 && vz <= 0) {
      vz = 11;
      tone(130, 440, 0.22);
    }
  } else lane = Math.max(-1, Math.min(1, lane + (k === "left" ? -1 : 1)));
}

function message(m) {
  $("notice").textContent = m;
  flash = 0.78;
}

var held = {};
var steerWait = 0;

function drive(dt) {
  let left = held.ArrowLeft || held.KeyA;
  let right = held.ArrowRight || held.KeyD;
  if (!left && !right || left && right) {
    steerWait = 0;
    return;
  }
  if (steerWait > 0) steerWait -= dt;
  else {
    action(left ? "left" : "right");
    steerWait = 0.2;
  }
}

function update(dt) {
  drive(dt);
  clock += dt;
  boost = Math.max(0, boost - dt * 7);
  let speed = Math.min(38, 22 + clock * 0.85) + boost, prev = s;
  s = Math.min(trackLength, s + dt * speed);
  y += (lane * 5.5 - y) * (1 - Math.exp(-10 * dt));
  flash -= dt;
  if (flash < 0) $("notice").textContent = "";

  let ground = 0, slope = 0;
  vz -= 26 * dt;
  z += vz * dt;

  for (let a of items) {
    let gap = a.d - s;
    if (Math.abs(y - a.l * 5.5) < 2.35 && gap < 10 && gap >= 0) {
      ground = 2.1 * (1 - gap / 10);
      slope = 0.207;
    }
    if (prev < a.d && s >= a.d) {
      if (Math.abs(y - a.l * 5.5) < 2.35 && z < 2.4) {
        z = 2.1;
        if (a.turbo) {
          vz = 12;
          boost = Math.max(boost, 20);
          tone(240, 980, 0.34);
          message("¡IMPULSO!");
        } else {
          vz = 10;
          tone(160, 540, 0.28);
        }
      }
      if (Math.abs(y - a.wall * 5.5) < 3.6 && z < 1.35) {
        hp--;
        boost = 0;
        tone(98, 22, 0.38);
        message("−1 VIDA");
        if (!hp) {
          stop("lose");
          return;
        }
      }
    }
    if (!a.hit && Math.abs(gap + 10) < 1.6 && Math.abs(y - a.l * 5.5) < 2 && Math.abs(z + 2 - 6.25) < 1.75) {
      a.hit = true;
      points++;
      tone(690, 1390, 0.24);
      message("¡ARO!  +1");
    }
  }

  if (z <= ground) {
    if (vz < -6) tone(80, 35, 0.12);
    z = ground;
    vz = 0;
  }
  tilt += ((z > ground + 0.01 ? vz * 0.019 : slope) - tilt) * Math.min(1, dt * 13);
  if (motor) motor.frequency.value = 44 + speed * 2 + Math.sin(clock * 12) * 2 + vz;

  $("score").textContent = "◉  " + points + " / " + items.length;
  $("speed").textContent = Math.floor(s) + " m  ·  " + Math.round(speed * 3.6) + " km/h";
  $("life").textContent = "♥ ".repeat(hp);
  $("bar").style.width = (100 * s / trackLength) + "%";
  if (s >= trackLength) {
    tone(410, 1350, 0.75);
    stop("win");
  }
}

function render(t) {
  let w = innerWidth, h = innerHeight;
  let ratio = Math.min(devicePixelRatio, 1.6, 1700 / Math.max(w, h));
  if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  let menu = state === "menu";
  let ang = 0.68 + 0.33 * Math.sin(t * 0.0004);
  let heading = poseAt(s).heading;
  let eye = menu ? [-10 * Math.cos(ang), -10 * Math.sin(ang), 2.1] : trackPoint(s - 10, y * 0.86, 6.6 + z * 0.58);
  let target = menu ? [0, 0, h > w ? 1 : 2] : trackPoint(s + 7, y * 0.8, 1.45 + z * 0.38);
  if (menu && w > h) {
    target[0] -= Math.sin(ang) * 2;
    target[1] += Math.cos(ang) * 2;
  }
  let f = unit(sub(target, eye)), side = unit(cross(f, [0, 0, 1]));
  for (let [k, v] of Object.entries({
    eye, forward: f, side, up: cross(side, f), car: trackPoint(s, y, 1 + z),
    aspect: w / h, wheel: s, pitch: tilt, yaw: heading + (y - lane * 5.5) * 0.042
  })) uniform(k, v);
  draw(arena);
  for (let a of items) if (!a.hit) draw(a.ring);
  draw(truck);
}

function tick(t) {
  let dt = Math.max(0, Math.min(0.1, (t - last) / 1000));
  last = t;
  while (dt > 0 && state === "run") {
    let h = Math.min(0.01, dt);
    update(h);
    dt -= h;
  }
  render(t);
  requestAnimationFrame(tick);
}

async function boot() {
  if (!gl) throw Error("Activá WebGL en el navegador.");
  prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);

  let raw = Uint8Array.from(atob(TRUCK_GZIP_B64), (x) => x.charCodeAt(0));
  let packed = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  let a = new DataView(packed);
  let v = new Float32Array(a.byteLength / 13 * 10);
  for (let i = 0, j = 0; i < a.byteLength; i += 13) {
    for (let k = 0; k < 6; k += 2) v[j++] = a.getInt16(i + k, true) / 5000;
    for (let k = 6; k < 9; k++) v[j++] = a.getInt8(i + k) / 120;
    for (let k = 9; k < 12; k++) v[j++] = a.getUint8(i + k) / 255;
    v[j++] = a.getUint8(i + 12);
  }

  truck = buffer(v);
  build();
  let km = (trackLength / 1000).toFixed(1).replace(/\.0$/, "");
  $("info").innerHTML = "Recorré " + km + " km y atrapá los aros dorados.<br>Aceleración automática. Las rampas celestes te impulsan. Esquivá las barreras rojas.<br>Flechas ← → cambian de carril · ↑ o espacio para saltar · P pausa";
  $("start").disabled = false;
  $("start").textContent = "JUGAR  ▶";
  $("start").onclick = play;
  for (let id of ["left", "right", "jump", "pause"]) {
    $(id).onpointerdown = (e) => {
      e.preventDefault();
      action(id);
    };
  }
  window.onkeydown = (e) => {
    let arrows = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, Space: 1, KeyP: 1, Escape: 1 };
    if (arrows[e.code]) e.preventDefault();
    held[e.code] = true;
    if (e.repeat) return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") { action("left"); steerWait = 0.22; }
    else if (e.code === "ArrowRight" || e.code === "KeyD") { action("right"); steerWait = 0.22; }
    else if (e.code === "ArrowUp" || e.code === "Space") action("jump");
    else if (e.code === "KeyP" || e.code === "Escape") action("pause");
    else if (e.code === "Enter" && state !== "run") play();
  };
  window.onkeyup = (e) => { held[e.code] = false; };
  window.onblur = () => { held = {}; };
  document.onvisibilitychange = () => {
    held = {};
    if (document.hidden && state === "run") stop("pause");
  };
  requestAnimationFrame(tick);
}

boot().catch((e) => {
  $("info").textContent = "Usá Chrome o Edge actualizado. " + e.message;
  $("start").hidden = true;
});
