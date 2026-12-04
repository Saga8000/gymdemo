"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { Fluid } from "./fluid";
import { scrollSpeed, splashes } from "./motion";

const BG = new THREE.Color("#0b0b0f").convertLinearToSRGB(); // undo three's conversion: the shader blends in display colours

const FRAG = /* glsl */ `
  varying vec2 v;
  uniform sampler2D scene, smear;
  uniform vec3 bg, brand;
  uniform vec2 glowAt, glowSize;
  uniform float glow, wet, time;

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
    vec2 at = v - d;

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
    c += (hash(v * 913.0 + time) - 0.5) / 255.0; // hides banding in the dark gradient
    gl_FragColor = vec4(c, 1.0);
  }`;

/**
 * Put inside a <Canvas>. Takes over drawing: the scene is rendered to a texture, then shown
 * through a liquid surface that the mouse stirs (and scrolling too, with `scroll`).
 */
type Spot = { x: number; y: number; w: number; h: number }; // where the glow sits, as shares of the canvas from bottom left
export function Liquid({ brand = "#000000", glow = 0, still = false, scroll = false, spot }: { brand?: string; glow?: number; still?: boolean; scroll?: boolean; spot?: RefObject<Spot> }) {
  const { gl, size, viewport } = useThree();
  const dpr = viewport.dpr;
  const quad = useRef<FullScreenQuad>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          scene: { value: null }, smear: { value: null }, bg: { value: new THREE.Vector3(BG.r, BG.g, BG.b) }, brand: { value: new THREE.Vector3() },
          glowAt: { value: new THREE.Vector2(0.72, 0.54) }, glowSize: { value: new THREE.Vector2(0.46, 0.52) }, glow: { value: 0 }, wet: { value: 0 }, time: { value: 0 },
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

  // Listen on the window, so the liquid still moves when the mouse is over text or buttons
  useEffect(() => {
    if (!fluid) return;
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      const inside = x > -0.05 && x < 1.05 && y > -0.05 && y < 1.05;
      const p = last.current;
      last.current = inside ? { x, y } : null;
      if (!inside || !p) return;
      const dx = x - p.x, dy = y - p.y;
      // fill in the gaps of a fast movement so the trail is one stroke, not a row of dots
      const n = Math.min(4, Math.ceil(Math.hypot(dx, dy) / 0.03));
      for (let i = 1; i <= n; i++) fluid.stir(p.x + (dx * i) / n, p.y + (dy * i) / n, dx / n, dy / n);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [fluid, gl]);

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
