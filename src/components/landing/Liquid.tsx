"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { Fluid } from "./fluid";
import { scrollSpeed, splashes } from "./motion";

const BG = new THREE.Color("#0b0b0f").convertLinearToSRGB(); // undo three's conversion: the shader blends in display colours

// Mouse ripples: small rings of water, worked out directly in the shader
const RINGS = 18; // enough for one every GAP seconds, so none is cut off early
const LIFE = 0.95; // seconds
const GAP = 0.055;

const FRAG = /* glsl */ `
  varying vec2 v;
  uniform sampler2D scene, smear;
  uniform vec3 bg, brand;
  uniform vec2 glowAt, glowSize;
  uniform float glow, wet, time;
  uniform vec4 rings[${RINGS}]; // x, y in pixels from bottom left, age, strength
  uniform vec2 box;
  uniform float rippling;

  // which way the water's surface leans here, from all the rings together
  vec2 ripple(vec2 p) {
    vec2 lean = vec2(0.0);
    for (int i = 0; i < ${RINGS}; i++) {
      vec4 k = rings[i];
      if (k.w <= 0.0) continue;
      vec2 to = p - k.xy;
      float far = length(to), life = k.z / ${LIFE.toFixed(2)};
      float off = far - 170.0 * life * (1.6 - 0.6 * life); // the ring slows as it spreads
      float fade = smoothstep(0.0, 0.12, life) * (1.0 - life) * (1.0 - life);
      lean += to / (far + 6.0) * sin(off * 0.17) * exp(-off * off / 700.0) * fade * k.w;
    }
    return lean / (1.0 + 0.5 * length(lean)); // crossing rings stay gentle
  }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float haze(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 7.0) + 0.15 * noise(p * 4.3 + 19.0); }

  vec3 show(vec3 c) {
    #ifdef TONE_MAPPING
      c = toneMapping(c);
    #endif
    return linearToOutputTexel(vec4(c, 1.0)).rgb;
  }

  void main() {
    vec2 d = vec2(0.0);
    if (wet > 0.5) d = texture2D(smear, v).xy;
    vec2 lean = rippling > 0.5 ? ripple(v * box) : vec2(0.0);
    vec2 at = v - d - lean * 4.0 / box;

    // red, green and blue bend by slightly different amounts, like light through glass
    vec4 s = texture2D(scene, at);
    if (wet > 0.5) {
      vec2 split = d * min(0.03, 0.0016 / (length(d) + 0.0001));
      s.r = texture2D(scene, at - split).r;
      s.b = texture2D(scene, at + split).b;
    }

    vec3 back = bg;
    if (glow > 0.0) {
      vec2 g = (at - glowAt) / glowSize;
      float fall = exp(-dot(g, g) * 2.2) * (1.0 - smoothstep(0.76, 1.0, v.y)); // gone by the top edge, so there's no seam
      float h = haze(at * vec2(5.0, 3.2) + vec2(time * 0.03, -time * 0.02));
      back += brand * glow * fall * (0.35 + 1.05 * h);
      back += vec3(0.95, 0.9, 0.85) * glow * 0.16 * fall * h * h; // chalk dust
    }
    vec3 lit = s.a > 0.001 ? show(s.rgb / s.a) : vec3(0.0);
    vec3 c = mix(back, lit, clamp(s.a, 0.0, 1.0));
    c += brand * min(length(d), 0.12) * glow * 0.9; // the trail carries a little light
    float shine = dot(lean, vec2(-0.5, 0.86)); // light from above, slightly left
    c += vec3(1.0, 0.98, 0.96) * (0.26 * max(shine, 0.0) + 0.2 * shine * abs(shine));
    c += (hash(v * 913.0 + time) - 0.5) / 255.0; // hides banding in the dark gradient
    gl_FragColor = vec4(c, 1.0);
  }`;

/**
 * Put inside a <Canvas>. Takes over drawing: the scene is rendered to a texture, then shown
 * through a liquid surface. The mouse leaves soft ripples on it; landing weights stir it
 * (and scrolling too, with `scroll`).
 */
type Spot = { x: number; y: number; w: number; h: number }; // where the glow sits, as shares of the canvas from bottom left
export function Liquid({ brand = "#000000", glow = 0, still = false, scroll = false, spot }: { brand?: string; glow?: number; still?: boolean; scroll?: boolean; spot?: RefObject<Spot> }) {
  const { gl, size, viewport } = useThree();
  const dpr = viewport.dpr;
  const quad = useRef<FullScreenQuad>(null);
  const last = useRef<{ x: number; y: number; t: number } | null>(null);
  const next = useRef(0);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          scene: { value: null }, smear: { value: null }, bg: { value: new THREE.Vector3(BG.r, BG.g, BG.b) }, brand: { value: new THREE.Vector3() },
          glowAt: { value: new THREE.Vector2(0.72, 0.54) }, glowSize: { value: new THREE.Vector2(0.46, 0.52) }, glow: { value: 0 }, wet: { value: 0 }, time: { value: 0 },
          rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4()) }, box: { value: new THREE.Vector2(1, 1) }, rippling: { value: 0 },
        },
        vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: FRAG, depthTest: false, depthWrite: false,
      }),
    [],
  );
  const picture = useMemo(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: dpr > 1 ? 2 : 4 }), [dpr]);
  const pace = useRef({ scale: 1, avg: 1 / 60, frames: 0 });
  const fluid = useMemo(() => (still ? null : new Fluid(gl, Math.min(2.4, size.width / Math.max(1, size.height)))), [gl, size.width, size.height, still]);

  useEffect(() => () => fluid?.dispose(), [fluid]);
  useEffect(() => () => picture.dispose(), [picture]);
  useEffect(() => {
    quad.current = new FullScreenQuad(mat);
    return () => {
      quad.current?.dispose();
      mat.dispose();
    };
  }, [mat]);
  useEffect(() => {
    const c = new THREE.Color(brand).convertLinearToSRGB();
    mat.uniforms.brand.value.set(c.r, c.g, c.b);
    mat.uniforms.glow.value = glow;
  }, [mat, brand, glow]);

  // Listen on the window, so the water still ripples when the mouse is over text or buttons
  useEffect(() => {
    if (still) return;
    const el = gl.domElement;
    const ripple = (cx: number, cy: number, t: number, power = 1) => {
      const r = el.getBoundingClientRect();
      const x = cx - r.left, y = r.bottom - cy;
      if (x < -40 || x > r.width + 40 || y < -40 || y > r.height + 40) return void (last.current = null);
      const p = last.current;
      if (!p) return void (last.current = { x, y, t });
      const far = Math.hypot(x - p.x, y - p.y);
      if (far < 14 || t - p.t < GAP) return;
      mat.uniforms.rings.value[next.current].set(x, y, 0, power * Math.min(1, 0.4 + far / 120));
      next.current = (next.current + 1) % RINGS;
      last.current = { x, y, t };
    };
    const move = (e: PointerEvent) => e.pointerType !== "touch" && ripple(e.clientX, e.clientY, e.timeStamp / 1000);
    // fingers use touch events, because pointer events stop as soon as the page starts to scroll
    const touch = (e: TouchEvent) => {
      const f = e.touches[0], t = e.timeStamp / 1000;
      if (e.type === "touchstart") {
        last.current = null;
        ripple(f.clientX, f.clientY - 30, t - 1, 1.5); // so a tap makes a ring straight away
      }
      ripple(f.clientX, f.clientY, t, 1.5); // a little stronger, to show on a small screen
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("touchstart", touch, { passive: true });
    window.addEventListener("touchmove", touch, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchmove", touch);
    };
  }, [still, gl, mat]);

  useFrame(({ scene, camera, clock }, raw) => {
    const dt = Math.min(raw, 1 / 30);
    // if this machine can't keep up, draw the scene a little less sharp rather than stutter
    const q = pace.current;
    q.avg += (Math.min(raw, 0.1) - q.avg) * 0.05;
    if (++q.frames > 60 && q.avg > 1 / 52 && q.scale > 0.65) Object.assign(q, { scale: q.scale * 0.86, frames: 0 });
    picture.setSize(Math.round(size.width * dpr * q.scale), Math.round(size.height * dpr * q.scale)); // does nothing if unchanged

    const s = scrollSpeed.now;
    if (fluid && scroll && Math.abs(s) > 6) fluid.stir(Math.random(), 0.15 + Math.random() * 0.7, (Math.random() - 0.5) * 0.006, Math.max(-0.02, Math.min(0.02, s * 0.0003)), 0.012);
    if (fluid && spot)
      for (const s of splashes.splice(0))
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2, far = 0.05, push = 0.011 * s.power;
          fluid.stir(s.x + (Math.cos(a) * far * size.height) / size.width, s.y + Math.sin(a) * far, (Math.cos(a) * push * size.height) / size.width, Math.sin(a) * push, 0.0022);
        }
    const wet = fluid?.step(dt) ?? false;

    let rippling = false;
    for (const k of mat.uniforms.rings.value as THREE.Vector4[]) {
      if (k.w <= 0) continue;
      k.z += Math.min(raw, 0.1);
      if (k.z >= LIFE) k.w = 0;
      else rippling = true;
    }
    mat.uniforms.rippling.value = rippling ? 1 : 0;
    mat.uniforms.box.value.set(size.width, size.height);

    gl.setRenderTarget(picture);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);

    if (spot) {
      mat.uniforms.glowAt.value.set(spot.current.x, spot.current.y);
      mat.uniforms.glowSize.value.set(spot.current.w, spot.current.h);
    }
    mat.uniforms.scene.value = picture.texture;
    mat.uniforms.smear.value = fluid?.texture ?? null;
    mat.uniforms.wet.value = wet ? 1 : 0;
    mat.uniforms.time.value = still ? 0 : clock.elapsedTime % 1000;
    quad.current?.render(gl);
  }, 1);

  return null;
}
