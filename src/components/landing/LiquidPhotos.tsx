"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Liquid } from "./Liquid";

const VERT = "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FRAG = /* glsl */ `
  varying vec2 v; uniform sampler2D map; uniform vec2 box, img; uniform float radius;
  void main() {
    // same crop as CSS object-fit: cover
    float b = box.x / box.y, i = img.x / img.y;
    vec2 k = b > i ? vec2(1.0, i / b) : vec2(b / i, 1.0);
    vec2 q = abs(v - 0.5) * box - (box * 0.5 - radius);
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float a = 1.0 - smoothstep(-0.75, 0.75, edge);
    gl_FragColor = vec4(texture2D(map, (v - 0.5) * k + 0.5).rgb * a, a);
  }`;

/** One flat photo that follows its <img> on the page */
function Photo({ img, file, section }: { img: HTMLImageElement; file: HTMLImageElement; section: HTMLElement }) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => {
    const t = new THREE.Texture(file);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: t }, box: { value: new THREE.Vector2(1, 1) }, img: { value: new THREE.Vector2(file.naturalWidth, file.naturalHeight) }, radius: { value: 12 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
  }, [file]);
  useEffect(() => {
    img.style.opacity = "0"; // the drawn copy takes over; the real one stays for screen readers
    return () => {
      img.style.opacity = "";
      mat.uniforms.map.value.dispose();
      mat.dispose();
    };
  }, [img, mat]);
  useFrame(() => {
    const r = img.getBoundingClientRect(), s = section.getBoundingClientRect();
    mesh.current?.position.set(r.left - s.left + r.width / 2, -(r.top - s.top + r.height / 2), 0);
    mesh.current?.scale.set(r.width, r.height, 1);
    mat.uniforms.box.value.set(r.width, r.height);
  });
  return <mesh ref={mesh} material={mat} frustumCulled={false}><planeGeometry /></mesh>;
}

/** One unit is one pixel, with 0,0 at the top left */
function PixelCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const c = camera as THREE.OrthographicCamera;
    Object.assign(c, { left: 0, right: size.width, top: 0, bottom: -size.height, near: -10, far: 10, zoom: 1 });
    c.position.set(0, 0, 0);
    c.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function LiquidPhotos({ section }: { section: RefObject<HTMLElement | null> }) {
  const [imgs, setImgs] = useState<{ img: HTMLImageElement; file: HTMLImageElement }[]>([]);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    let gone = false;
    // a responsive <img> reports its size on the page, not the file's, so open the same file again (it's cached)
    const add = async (img: HTMLImageElement) => {
      const file = new Image();
      file.src = img.currentSrc;
      await file.decode().catch(() => {});
      if (file.naturalWidth && !gone) setImgs((s) => (s.some((x) => x.img === img) ? s : [...s, { img, file }]));
    };
    // listen on the section, because a photo that failed is replaced by a new <img> when it's tried again
    const loaded = (e: Event) => e.target instanceof HTMLImageElement && e.target.offsetWidth && add(e.target);
    el.addEventListener("load", loaded, true);
    el.querySelectorAll("img").forEach((i) => i.offsetWidth && i.complete && i.naturalWidth && add(i));
    return () => {
      gone = true;
      el.removeEventListener("load", loaded, true);
      io.disconnect();
    };
  }, [section]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <Canvas flat orthographic dpr={[1, 1.5]} frameloop={visible ? "always" : "never"} gl={{ antialias: false, alpha: false }}>
        <PixelCamera />
        {section.current && imgs.map((i) => <Photo key={i.img.src} {...i} section={section.current!} />)}
        <Liquid scroll />
      </Canvas>
    </div>
  );
}
