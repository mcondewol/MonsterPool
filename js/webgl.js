// Herramientas de WebGL y las figuras con las que se arma el estadio.
var sub = (a, b) => a.map((x, i) => x - b[i]);
var unit = (a) => a.map((x) => x / Math.hypot(...a));
var cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];

function shader(type, src) {
  let h = gl.createShader(type);
  gl.shaderSource(h, src);
  gl.compileShader(h);
  if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
  return h;
}

function buffer(list) {
  let b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
  return [b, list.length / 10];
}

function draw([b, len]) {
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  ["pos", "norm", "col", "part"].forEach((a, i) => {
    let k = gl.getAttribLocation(prog, a);
    gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i * 12);
  });
  gl.drawArrays(gl.TRIANGLES, 0, len);
}

function uniform(k, a) {
  let u = gl.getUniformLocation(prog, k);
  if (typeof a === "number") gl.uniform1f(u, a);
  else gl.uniform3fv(u, a);
}

function quad(a, b, c, d, C) {
  let n = unit(cross(sub(b, a), sub(c, a)));
  for (let p of [a, b, c, a, c, d]) verts.push(...p, ...n, ...C, -1);
}

function truckQuad(a, b, c, d, C) {
  let n = unit(cross(sub(b, a), sub(c, a)));
  for (let p of [a, b, c, a, c, d]) verts.push(...p, ...n, ...C, 0);
}

function truckBox(x, y, z, L, D, H, C) {
  let A = x - L / 2, B = x + L / 2, U = y - D / 2, V = y + D / 2, T = z + H;
  let a = [A, U, z], b = [B, U, z], c = [B, V, z], d = [A, V, z];
  let e = [A, U, T], f = [B, U, T], h = [B, V, T], j = [A, V, T];
  truckQuad(e, f, h, j, C);
  truckQuad(a, b, f, e, C);
  truckQuad(b, c, h, f, C);
  truckQuad(c, d, j, h, C);
  truckQuad(d, a, e, j, C);
}

function box(x, y, z, L, D, H, C, rise = 0) {
  let A = x - L / 2, B = x + L / 2, U = y - D / 2, V = y + D / 2, T = z + H;
  let a = [A, U, z], b = [B, U, z], c = [B, V, z], d = [A, V, z];
  let e = [A, U, T + rise], f = [B, U, T], h = [B, V, T], j = [A, V, T + rise];
  quad(e, f, h, j, C);
  quad(a, b, f, e, C);
  quad(b, c, h, f, C);
  quad(c, d, j, h, C);
  quad(d, a, e, j, C);
}

