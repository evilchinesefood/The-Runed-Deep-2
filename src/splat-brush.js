// A splat is a colored ellipsoid with a Gaussian opacity profile. Project its
// covariance onto the camera plane, then composite the ellipses back to front.
const cos = Math.cos((34 * Math.PI) / 180);
const sin = Math.sin((34 * Math.PI) / 180);
const diagonal = Math.SQRT1_2;
const vertical = sin * diagonal;
const forward = cos * diagonal;
const stride = 10;

export function createProjection() {
  return {
    x: 0,
    y: 0.67,
    z: 0,
    width: 1,
    height: 1,
    scale: 1,
    screen(x, y, z) {
      return {
        x:
          this.width * 0.5 +
          (x - this.x - (z - this.z)) * diagonal * this.scale,
        y:
          this.height * 0.5 +
          ((x - this.x + (z - this.z)) * vertical - (y - this.y) * cos) *
            this.scale,
      };
    },
    ground(px, py) {
      const side = (px - this.width * 0.5) / this.scale;
      const down = ((py - this.height * 0.5) / this.scale - this.y * cos) / sin;
      return {
        x: this.x + (down + side) * diagonal,
        z: this.z + (down - side) * diagonal,
      };
    },
  };
}

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 ellipse;
layout(location=1) in vec2 heightRed;
layout(location=2) in vec4 paint;
uniform vec2 viewport;
out vec2 gaussian;
flat out vec4 ink;
flat out float softness;
void main(){
  vec2 corner = vec2(float(gl_VertexID & 1),float(gl_VertexID >> 1))*2.-1.;
  vec2 offset = vec2(ellipse.z*corner.x, ellipse.w*corner.x + heightRed.x*corner.y);
  gl_Position=vec4((ellipse.xy+offset)*2./viewport,0.,1.);
  gaussian=corner;
  ink=vec4(heightRed.y,paint.xyz);
  softness=paint.w;
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 gaussian;
flat in vec4 ink;
flat in float softness;
out vec4 pixel;
void main(){
  float radius=dot(gaussian,gaussian);
  if(radius>=1.) discard;
  float density=(exp(-4.2*radius)-.0149956)/.9850044;
  float spread=softness<0. ? -softness-1. : softness;
  float alpha=(1.-exp(-mix(74.,3.6,spread)*density))*ink.a;
  // Stipple the translucent fringes on the native pixel grid. Opaque marks
  // keep their authored color and soft light still blends into the floor.
  ivec2 cell=ivec2(gl_FragCoord.xy)&3;
  const float grain[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  float rank=(grain[cell.x+4*cell.y]+.5)/16.;
  // Diffuse lamplight blends over the already stippled surface below it.
  if(softness>=0.) alpha=mix(alpha,floor(alpha*8.+rank)/8.,.64);
  pixel=vec4(ink.rgb*alpha,alpha);
}`;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  return program;
}

function webglSurface(gl) {
  const program = programFor(gl);
  const viewport = gl.getUniformLocation(program, "viewport");
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [slot, size, offset] of [
    [0, 4, 0],
    [1, 2, 4],
    [2, 4, 6],
  ]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(slot, 1);
  }
  return {
    paint(camera, data, count) {
      gl.viewport(0, 0, camera.width, camera.height);
      gl.clearColor(0.043, 0.063, 0.098, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!count) return;
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.uniform2f(viewport, camera.width, camera.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}

export function createSplatBrush(gl, camera) {
  return createProjectedBrush(camera, webglSurface(gl));
}

// The camp can also paint a still frame on a 2D canvas. Both surfaces receive
// the same depth-sorted colours and ellipses, including the equipped Wayfarer.
export function createProjectedBrush(camera, surface) {
  let capacity = 8192,
    count = 0;
  let data = new Float32Array(capacity * stride),
    sorted = new Float32Array(data.length);
  let depths = new Float32Array(capacity);
  const order = [],
    colors = new Map();
  const noOptions = {};
  function colorCode(color) {
    if (typeof color === "number") return color;
    if (colors.has(color)) return colors.get(color);
    let hex = color.slice(1);
    if (hex.length === 3) hex = [...hex].map((x) => x + x).join("");
    const n = Number.parseInt(hex, 16);
    colors.set(color, n);
    return n;
  }
  function emit(x, y, z, offsetX, offsetY, cxx, cxy, cyy, color, options) {
    const scale = camera.scale;
    const px =
      (x - camera.x - (z - camera.z)) * diagonal * scale + offsetX * scale;
    const py =
      ((y - camera.y) * cos -
        (x - camera.x + (z - camera.z)) * vertical +
        offsetY) *
      scale;
    const sx = Math.sqrt(Math.max(0.000001, cxx)) * scale;
    const sy = Math.sqrt(Math.max(0.000001, cyy)) * scale;
    if (
      Math.abs(px) > camera.width * 0.5 + sx ||
      Math.abs(py) > camera.height * 0.5 + sy
    )
      return;
    if (count === capacity) {
      capacity *= 2;
      const next = new Float32Array(capacity * stride);
      next.set(data);
      data = next;
      sorted = new Float32Array(next.length);
      const keys = new Float32Array(capacity);
      keys.set(depths);
      depths = keys;
    }
    const n = colorCode(color),
      i = count * stride;
    const cross = (cxy * scale * scale) / sx;
    data[i] = px;
    data[i + 1] = py;
    data[i + 2] = Math.max(0.58, sx);
    data[i + 3] = cross;
    data[i + 4] = Math.max(
      0.58,
      Math.sqrt(Math.max(0, sy * sy - cross * cross)),
    );
    data[i + 5] = ((n >> 16) & 255) / 255;
    data[i + 6] = ((n >> 8) & 255) / 255;
    data[i + 7] = (n & 255) / 255;
    data[i + 8] = options.opacity ?? 1;
    const soft = options.soft ?? 0.28;
    data[i + 9] = options.diffuse ? -1 - soft : soft;
    depths[count] =
      (options.layer ?? 2) * 1024 +
      (x + z) * forward +
      y * sin +
      (options.bias ?? 0);
    order[count] = count++;
  }
  function splat(x, y, z, rx, ry, rz, color, options = noOptions) {
    const a = options.angle || 0,
      b = options.tilt || 0;
    const ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b);
    const across = (ca + sa) * diagonal,
      recede = (sa - ca) * vertical;
    const ux = across * cb * rx,
      uy = (recede * cb + cos * sb) * rx;
    const vx = -across * sb * ry,
      vy = (-recede * sb + cos * cb) * ry;
    const wx = (sa - ca) * diagonal * rz,
      wy = -(sa + ca) * vertical * rz;
    emit(
      x,
      y,
      z,
      0,
      0,
      ux * ux + vx * vx + wx * wx,
      ux * uy + vx * vy + wx * wy,
      uy * uy + vy * vy + wy * wy,
      color,
      options,
    );
  }
  function stamp(x, y, z, dx, dy, rx, ry, color, options = noOptions) {
    const a = options.angle || 0,
      ca = Math.cos(a),
      sa = Math.sin(a),
      xx = rx * rx,
      yy = ry * ry;
    emit(
      x,
      y,
      z,
      dx,
      dy,
      xx * ca * ca + yy * sa * sa,
      (xx - yy) * ca * sa,
      xx * sa * sa + yy * ca * ca,
      color,
      options,
    );
  }
  function stroke(x1, y1, z1, x2, y2, z2, r, color, options = noOptions) {
    const dx = x2 - x1,
      dy = y2 - y1,
      dz = z2 - z1;
    const length = Math.hypot(dx, dy, dz);
    if (length < 0.001) return splat(x1, y1, z1, r, r, r, color, options);
    // Overlap the sections to keep a long timber, rail, or haft legible at its tips.
    const sections = Math.min(
      14,
      Math.max(1, Math.ceil(length / Math.max(0.25, r * 5))),
    );
    const ux = (dx - dz) * diagonal,
      uy = dy * cos - (dx + dz) * vertical;
    const stretch = (1 / (sections * sections)) * 0.5;
    for (let i = 0; i < sections; i++) {
      const t = (i + 0.5) / sections;
      emit(
        x1 + dx * t,
        y1 + dy * t,
        z1 + dz * t,
        0,
        0,
        ux * ux * stretch + r * r,
        ux * uy * stretch,
        uy * uy * stretch + r * r,
        color,
        options,
      );
    }
  }
  function flush() {
    order.length = count;
    order.sort((a, b) => depths[a] - depths[b]);
    let out = 0;
    for (const id of order) {
      const from = id * stride;
      for (let k = 0; k < stride; k++) sorted[out++] = data[from + k];
    }
    surface.paint(camera, sorted.subarray(0, out), count, stride);
  }
  return {
    splat,
    stamp,
    stroke,
    flush,
    begin() {
      count = 0;
    },
    dispose() {
      surface.dispose?.();
    },
  };
}
