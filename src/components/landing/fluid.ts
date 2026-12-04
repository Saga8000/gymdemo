import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

// A small 2D fluid solver (the standard "stable fluids" steps: push, swirl, make it
// incompressible, let it carry itself along). As it flows it fills a second texture, `smear`,
// with how far each bit of the picture has been carried. Liquid.tsx draws the scene through that.

const SIM = 112; // grid height for the flow: coarse is fine, it's smooth
const DETAIL = 480; // grid height for the smear: this is where the fine wisps come from
const SOLVE = 8; // pressure steps per frame
const SWIRL = 7; // higher curls more, but past about 12 the edges turn jagged
const PUSH = 2600; // how hard the mouse drags
const CALM = 1.5; // how fast the flow dies down
const HEAL = 1.6; // how fast the picture returns to normal

const VERT = /* glsl */ `varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (uniforms: Record<string, unknown>, frag: string) =>
  new THREE.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    vertexShader: VERT,
    fragmentShader: `varying vec2 v; uniform vec2 px; ${frag}`,
    depthTest: false,
    depthWrite: false,
  });

const target = (w: number, h: number) =>
  new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

class Pair {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  constructor(w: number, h: number) {
    this.read = target(w, h);
    this.write = target(w, h);
  }
  swap() {
    [this.read, this.write] = [this.write, this.read];
  }
  dispose() {
    this.read.dispose();
    this.write.dispose();
  }
}

export class Fluid {
  private quad = new FullScreenQuad();
  private flow: Pair;
  private smear: Pair;
  private pressure: Pair;
  private curl: THREE.WebGLRenderTarget;
  private div: THREE.WebGLRenderTarget;
  private queue: { x: number; y: number; dx: number; dy: number; r: number }[] = [];
  private quiet = 99; // seconds since anything stirred it
  private px = new THREE.Vector2();

  private mPush = pass({ t: null, at: new THREE.Vector2(), add: new THREE.Vector2(), r: 0, aspect: 1, px: null }, /* glsl */ `
    uniform sampler2D t; uniform vec2 at, add; uniform float r, aspect;
    void main() { vec2 p = v - at; p.x *= aspect; gl_FragColor = texture2D(t, v) + vec4(add * exp(-dot(p, p) / r), 0.0, 0.0); }`);
  private mCurl = pass({ t: null, px: null }, /* glsl */ `
    uniform sampler2D t;
    void main() {
      float l = texture2D(t, v - vec2(px.x, 0.0)).y, r = texture2D(t, v + vec2(px.x, 0.0)).y;
      float b = texture2D(t, v - vec2(0.0, px.y)).x, u = texture2D(t, v + vec2(0.0, px.y)).x;
      gl_FragColor = vec4(0.5 * (r - l - u + b), 0.0, 0.0, 1.0);
    }`);
  private mSwirl = pass({ t: null, c: null, dt: 0, px: null }, /* glsl */ `
    uniform sampler2D t, c; uniform float dt;
    void main() {
      float l = texture2D(c, v - vec2(px.x, 0.0)).x, r = texture2D(c, v + vec2(px.x, 0.0)).x;
      float b = texture2D(c, v - vec2(0.0, px.y)).x, u = texture2D(c, v + vec2(0.0, px.y)).x, m = texture2D(c, v).x;
      vec2 f = 0.5 * vec2(abs(u) - abs(b), abs(r) - abs(l));
      f = f / (length(f) + 0.0001) * ${SWIRL.toFixed(1)} * m * vec2(1.0, -1.0);
      gl_FragColor = vec4(clamp(texture2D(t, v).xy + f * dt, -1000.0, 1000.0), 0.0, 1.0);
    }`);
  private mDiv = pass({ t: null, px: null }, /* glsl */ `
    uniform sampler2D t;
    void main() {
      vec2 m = texture2D(t, v).xy;
      float l = v.x - px.x < 0.0 ? -m.x : texture2D(t, v - vec2(px.x, 0.0)).x, r = v.x + px.x > 1.0 ? -m.x : texture2D(t, v + vec2(px.x, 0.0)).x;
      float b = v.y - px.y < 0.0 ? -m.y : texture2D(t, v - vec2(0.0, px.y)).y, u = v.y + px.y > 1.0 ? -m.y : texture2D(t, v + vec2(0.0, px.y)).y;
      gl_FragColor = vec4(0.5 * (r - l + u - b), 0.0, 0.0, 1.0);
    }`);
  private mSolve = pass({ t: null, d: null, keep: 1, px: null }, /* glsl */ `
    uniform sampler2D t, d; uniform float keep;
    void main() {
      float s = texture2D(t, v - vec2(px.x, 0.0)).x + texture2D(t, v + vec2(px.x, 0.0)).x + texture2D(t, v - vec2(0.0, px.y)).x + texture2D(t, v + vec2(0.0, px.y)).x;
      gl_FragColor = vec4((s * keep - texture2D(d, v).x) * 0.25, 0.0, 0.0, 1.0);
    }`);
  private mFix = pass({ t: null, p: null, px: null }, /* glsl */ `
    uniform sampler2D t, p;
    void main() {
      vec2 g = vec2(texture2D(p, v + vec2(px.x, 0.0)).x - texture2D(p, v - vec2(px.x, 0.0)).x, texture2D(p, v + vec2(0.0, px.y)).x - texture2D(p, v - vec2(0.0, px.y)).x);
      gl_FragColor = vec4(texture2D(t, v).xy - 0.5 * g, 0.0, 1.0);
    }`);
  // `add` is 1 for the smear: whatever arrives here has travelled that bit further.
  // Averaging four points of the flow hides the grid's own zig-zag pattern.
  private mCarry = pass({ t: null, f: null, dt: 0, fade: 0, add: 0, px: null }, /* glsl */ `
    uniform sampler2D t, f; uniform float dt, fade, add;
    vec2 at(float x, float y) { return texture2D(f, v + vec2(x, y) * px).xy; }
    void main() {
      vec2 go = dt * px * 0.25 * (at(-0.5, -0.5) + at(0.5, -0.5) + at(-0.5, 0.5) + at(0.5, 0.5));
      gl_FragColor = vec4((texture2D(t, v - go).xy + add * go) / (1.0 + fade * dt), 0.0, 1.0);
    }`);

  constructor(private gl: THREE.WebGLRenderer, private aspect: number) {
    const w = Math.round(SIM * aspect), W = Math.round(DETAIL * aspect);
    this.flow = new Pair(w, SIM);
    this.pressure = new Pair(w, SIM);
    this.curl = target(w, SIM);
    this.div = target(w, SIM);
    this.smear = new Pair(W, DETAIL);
    this.px.set(1 / w, 1 / SIM);
    for (const m of this.materials()) m.uniforms.px.value = this.px;
  }

  private materials() {
    return [this.mPush, this.mCurl, this.mSwirl, this.mDiv, this.mSolve, this.mFix, this.mCarry];
  }

  private run(m: THREE.ShaderMaterial, out: THREE.WebGLRenderTarget, set: Record<string, unknown>) {
    for (const k in set) m.uniforms[k].value = set[k];
    this.quad.material = m;
    this.gl.setRenderTarget(out);
    this.quad.render(this.gl);
  }

  /** Drag the liquid at x,y (0 to 1, from bottom left) by dx,dy in the same units */
  stir(x: number, y: number, dx: number, dy: number, r = 0.0042) {
    if (this.queue.length < 12) this.queue.push({ x, y, dx, dy, r });
    this.quiet = 0;
  }

  /** Moves everything on by dt seconds. Returns false when it has gone still and there's nothing to draw. */
  step(dt: number) {
    this.quiet += dt;
    if (this.quiet > 5) return false;
    const { flow, smear, pressure } = this;

    for (const q of this.queue) {
      const len = Math.hypot(q.dx, q.dy) || 1;
      const cap = Math.min(1, 0.09 / len); // a fast flick shouldn't tear the picture apart
      const add = new THREE.Vector2(q.dx * this.aspect, q.dy).multiplyScalar(cap * PUSH);
      this.run(this.mPush, flow.write, { t: flow.read.texture, at: new THREE.Vector2(q.x, q.y), r: q.r, aspect: this.aspect, add });
      flow.swap();
    }
    this.queue.length = 0;

    this.run(this.mCurl, this.curl, { t: flow.read.texture });
    this.run(this.mSwirl, flow.write, { t: flow.read.texture, c: this.curl.texture, dt });
    flow.swap();
    this.run(this.mDiv, this.div, { t: flow.read.texture });
    for (let i = 0; i < SOLVE; i++) {
      this.run(this.mSolve, pressure.write, { t: pressure.read.texture, d: this.div.texture, keep: i ? 1 : 0.8 });
      pressure.swap();
    }
    this.run(this.mFix, flow.write, { t: flow.read.texture, p: pressure.read.texture });
    flow.swap();
    this.run(this.mCarry, flow.write, { t: flow.read.texture, f: flow.read.texture, dt, fade: CALM, add: 0 });
    flow.swap();
    this.run(this.mCarry, smear.write, { t: smear.read.texture, f: flow.read.texture, dt, fade: HEAL, add: 1 });
    smear.swap();
    this.gl.setRenderTarget(null);
    return true;
  }

  get texture() {
    return this.smear.read.texture;
  }

  dispose() {
    for (const x of [this.flow, this.smear, this.pressure, this.curl, this.div, this.quad, ...this.materials()]) x.dispose();
  }
}
