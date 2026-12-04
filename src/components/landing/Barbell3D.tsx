"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Liquid } from "./Liquid";
import { REST_YAW, lift, mix, moment } from "./lift";
import { splashes } from "./motion";
import { GAP, SLEEVE, specOf, used, type PlateSpec } from "./plates";

const SHAFT = 6.55; // half the length between the collars
const FLANGE = 0.3;
const SLEEVE_LEN = 4.15;
const START = SHAFT + FLANGE;
const AXLE = 2.25; // height of the bar when big plates sit on the floor

export type LoadedPlate = { id: number; kg: number };

const ease = (cur: number, to: number, lambda: number, dt: number) => THREE.MathUtils.damp(cur, to, lambda, dt);

/* Plate body: a lathed profile with a raised rim and a dished face, like a bumper */
function plateGeometry({ radius: R, thick: t }: PlateSpec) {
  const h = t / 2, b = Math.min(0.07, t * 0.2), dish = t * 0.14;
  const half: [number, number][] = [
    [0.27, h], [R * 0.3, h], [R * 0.34, h - dish], [R * 0.8, h - dish], [R * 0.84, h], [R - b, h], [R - b * 0.3, h - b * 0.3], [R, h - b],
  ];
  const pts = [...half, ...half.map(([r, y]) => [r, -y] as [number, number]).reverse()].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 96);
  g.rotateZ(Math.PI / 2);
  return g.toNonIndexed();
}

/* Lettering on the plate face, drawn around the rim the way real plates are */
function faceTexture(spec: PlateSpec, gym: string, ink: string, brand: string) {
  const S = 1024, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.translate(S / 2, S / 2);
  if (spec.tone === "ring") {
    g.strokeStyle = brand;
    g.lineWidth = 30;
    g.beginPath();
    g.arc(0, 0, S * 0.395, 0, 7);
    g.stroke();
  }
  g.fillStyle = ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const family = getComputedStyle(document.body).getPropertyValue("--font-display") || "sans-serif";
  const arc = (text: string, size: number, r: number, centre: number, spread: number) => {
    g.font = `700 ${size}px ${family}, sans-serif`;
    const widths = [...text].map((ch) => g.measureText(ch).width * spread);
    let a = centre - widths.reduce((x, y) => x + y, 0) / r / 2;
    [...text].forEach((ch, i) => {
      a += widths[i] / r / 2;
      g.save();
      g.rotate(a);
      g.translate(0, -r);
      g.fillText(ch, 0, 0);
      g.restore();
      a += widths[i] / r / 2;
    });
  };
  const big = spec.radius > 2;
  const r = S * (big ? 0.272 : 0.335);
  arc(`${spec.kg}`, big ? 178 : 150, r, 0, 1);
  arc(`${spec.kg}`, big ? 178 : 150, r, Math.PI, 1);
  if (big) {
    const label = gym.slice(0, 14).toUpperCase();
    const size = Math.min(84, 720 / label.length);
    arc(label, size, r, Math.PI / 2, 1.04);
    arc(label, size, r, -Math.PI / 2, 1.04);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* A plate falls from above the screen, hits the floor beside the sleeve, bounces, then slides on */
function Plate({ plate, offset, side, leaving, gym, brand, still, onHit, onLand, onGone }: {
  plate: LoadedPlate; offset: number; side: 1 | -1; leaving: boolean; gym: string; brand: string; still: boolean; onHit: (at: THREE.Vector3) => void; onLand: () => void; onGone: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const spec = specOf(plate.kg);
  const landed = useRef(false);
  const start = START + SLEEVE_LEN + 5;
  const beside = START + SLEEVE_LEN + spec.thick / 2 + 0.35;
  const high = useThree((s) => (s.size.width >= 1024 ? 17 : 34)); // tall phone screens show more of the air above
  const drop = useRef({ falling: !still, y: high, v: 0, hits: 0, t: side === 1 ? 0 : -0.1 });
  const geo = useMemo(() => plateGeometry(spec), [spec]);
  const look = {
    brand: { color: brand, metal: 0, rough: 0.46, ink: "#0b0b0f" },
    coal: { color: "#24242b", metal: 0, rough: 0.55, ink: "#f4f2ee" },
    bone: { color: "#e6e2d8", metal: 0, rough: 0.5, ink: "#0b0b0f" },
    ring: { color: "#1a1a1f", metal: 0, rough: 0.55, ink: "#f4f2ee" },
    steel: { color: "#a5a7ad", metal: 0.9, rough: 0.34, ink: "#16161a" },
  }[spec.tone];
  const tex = useMemo(() => faceTexture(spec, gym, look.ink, brand), [spec, gym, look.ink, brand]);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const d = drop.current;
    if (d.falling && !leaving) {
      const s = Math.min(dt, 1 / 30);
      d.t += s;
      g.visible = d.t > 0;
      if (d.t < 0) return;
      d.v += high * 5 * s;
      d.y -= d.v * s;
      if (d.y <= 0) {
        d.y = 0;
        d.v *= -0.2;
        if (!d.hits++) onHit(g.getWorldPosition(new THREE.Vector3()));
      }
      const air = d.y / high;
      g.position.set(side * beside, d.y, 0);
      g.rotation.set(g.rotation.x + s * 9 * air, side * air * 0.9, side * air * 1.3); // tumbles, then lands square
      if (d.hits > 2 || (d.hits && Math.abs(d.v) < 1.5)) {
        d.falling = false;
        g.position.y = 0;
        g.rotation.y = g.rotation.z = 0;
      }
      return;
    }
    g.visible = true;
    g.position.y = ease(g.position.y, 0, 14, dt);
    g.rotation.y = ease(g.rotation.y, 0, 14, dt);
    g.rotation.z = ease(g.rotation.z, 0, 14, dt);
    const to = leaving ? start : offset;
    const cur = Math.abs(g.position.x);
    const next = still ? to : ease(cur, to, leaving ? 4 : 7, Math.min(dt, 0.05));
    g.position.x = side * next;
    g.rotation.x += (cur - next) * 0.35;
    if (!leaving && !landed.current && Math.abs(next - to) < 0.05) {
      landed.current = true;
      onLand();
    }
    if (leaving && next > start - 1.2) onGone();
  });

  const face = spec.thick / 2 - spec.thick * 0.14 + 0.006;
  return (
    <group ref={ref} position-x={side * start} visible={still}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={look.color} metalness={look.metal} roughness={look.rough * 0.42} envMapIntensity={1.5} side={THREE.DoubleSide} />
      </mesh>
      {/* steel hub */}
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[spec.radius * 0.2, spec.radius * 0.2, spec.thick + 0.012, 48]} />
        <meshStandardMaterial color="#b9bbc1" metalness={0.95} roughness={0.3} />
      </mesh>
      {([1, -1] as const).map((f) => (
        <mesh key={f} position-x={f * face} rotation-y={(f * Math.PI) / 2}>
          <ringGeometry args={[spec.radius * 0.34, spec.radius * 0.8, 72]} />
          <meshStandardMaterial map={tex} transparent roughness={0.5} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
    </group>
  );
}

const Steel = ({ r, len, x = 0, rough = 0.14, color = "#c9cbd1" }: { r: number; len: number; x?: number; rough?: number; color?: string }) => (
  <mesh rotation-z={Math.PI / 2} position-x={x} castShadow>
    <cylinderGeometry args={[r, r, len, 40]} />
    <meshStandardMaterial color={color} metalness={1} roughness={rough} />
  </mesh>
);

function Clamp({ side, x, brand, still }: { side: 1 | -1; x: number; brand: string; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.x = still ? side * x : ease(ref.current.position.x, side * x, 7, Math.min(dt, 0.05));
  });
  return (
    <group ref={ref} position-x={side * x}>
      <mesh rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.46, 0.46, 0.3, 40]} />
        <meshStandardMaterial color={brand} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.2, 0.26, 0.2]} />
        <meshStandardMaterial color="#202026" roughness={0.5} />
      </mesh>
    </group>
  );
}

type SceneProps = {
  plates: LoadedPlate[]; gym: string; brand: string; still: boolean; yaw: React.RefObject<number>;
  strip: React.RefObject<HTMLElement | null>; // on phones, the gap in the page where the bar sits
  onFrame: (f: { bar: number; floor: number; up: number; wide: boolean }) => void; // where the bar and floor are on screen, in pixels
};

function Scene({ plates, gym, brand, still, yaw, strip, onFrame }: SceneProps) {
  const { gl, scene, camera, size, pointer } = useThree();
  const now = useRef({ front: 0, up: 0, spin: REST_YAW });
  const spot = useRef({ x: 0.72, y: 0.54, w: 0.46, h: 0.52 });
  const point = useMemo(() => new THREE.Vector3(), []);
  const quake = useRef(0);
  const hit = (at: THREE.Vector3, kg: number) => {
    const power = 0.35 + kg / 40;
    quake.current = Math.max(quake.current, power);
    at.y = 0.4;
    at.project(camera);
    splashes.push({ x: at.x / 2 + 0.5, y: at.y / 2 + 0.5, power });
  };
  const spin = useRef<THREE.Group>(null);
  const bar = useRef<THREE.Group>(null);
  const shake = useRef(0);

  // Plates taken off stay mounted until they have slid clear of the sleeve
  const [shown, setShown] = useState<(LoadedPlate & { off: number; leaving: boolean })[]>([]);
  useEffect(() => {
    setShown((prev) => {
      let x = START;
      const now = plates.map((p) => {
        const t = specOf(p.kg).thick;
        const off = x + t / 2 + GAP;
        x += t + GAP;
        return { ...p, off, leaving: false };
      });
      const ids = new Set(plates.map((p) => p.id));
      return [...now, ...prev.filter((p) => !ids.has(p.id)).map((p) => ({ ...p, leaving: true }))];
    });
  }, [plates]);
  const gone = (id: number) => setShown((s) => s.filter((p) => p.id !== id || !p.leaving));

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    return () => {
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), n = now.current, m = moment(lift.p);
    if (!spin.current || !bar.current) return;
    const wide = size.width >= 1024, W = size.width, H = size.height, screen = Math.min(H, window.innerHeight);

    // the bar trails the scroll a little, so it feels heavy
    const before = n.up;
    n.front = ease(n.front, m.front, 9, dt);
    n.up = ease(n.up, m.up, 8, dt);
    if (before > 0.03 && n.up <= 0.03) shake.current = 1; // back on the floor

    // At the top of the page you look almost along the bar. As you scroll it turns to face you.
    const face = wide ? mix(-0.3, 0.3, lift.p) : -0.98;
    n.spin = mix(REST_YAW, face, n.front) + yaw.current - REST_YAW + (still ? 0 : pointer.x * 0.06);
    spin.current.rotation.y = still ? n.spin : ease(spin.current.rotation.y, n.spin, 9, dt);
    shake.current = ease(shake.current, 0, 5, dt);
    bar.current.position.y = AXLE + n.up * (wide ? 4.7 : 3.4) + Math.sin(performance.now() / 22) * shake.current * 0.045;
    bar.current.rotation.z = Math.sin(n.up * Math.PI) * 0.022; // never perfectly level on the way up

    // The camera frames a box on the page (x, y, width, height). It glides from the opening box to the story's.
    const a = W / H, big = Math.min(1, Math.max(0, (W - 1440) / 480)); // big screens: the headline sits further in, so make room
    const box = strip.current;
    const from = wide
      ? { x: W * (0.15 + 0.045 * big), y: -H * 0.02, w: W, h: H, far: 30 * Math.max(1, 1.55 / a) * (1 + 0.07 * big), high: 4.8, look: 2.1 }
      : { x: -W * 0.05, y: box?.offsetTop ?? 0, w: W, h: box?.offsetHeight || H, far: 27, high: 4.8, look: 2.1 };
    const to = wide
      ? { x: 0, y: H - screen, w: W, h: screen, far: Math.max(29, (47 * screen) / W), high: 5, look: 4.75 }
      : { x: -W * 0.095, y: H - screen * 0.86, w: W, h: screen * 0.4, far: 27, high: 4.8, look: 3.4 };
    const f = n.front, r = { x: mix(from.x, to.x, f), y: mix(from.y, to.y, f), w: W, h: mix(from.h, to.h, f) };
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 30;
    // every weight that lands jolts the view
    quake.current = ease(quake.current, 0, 7, dt);
    const jolt = Math.sin(performance.now() / 17) * quake.current * 0.11;
    cam.position.set(0, mix(from.high, to.high, f) + jolt, mix(from.far, to.far, f));
    cam.lookAt(0, mix(from.look, to.look, f) + jolt, 0);
    cam.setViewOffset(r.w, r.h, -r.x, -r.y, W, H);
    cam.updateMatrixWorld();

    Object.assign(spot.current, {
      x: wide ? mix(0.72, 0.5, f) : 0.5, y: 1 - (r.y + r.h * 0.46) / H,
      w: wide ? mix(0.46, 0.56, f) : 0.6, h: (0.52 * r.h) / H,
    });
    const onScreen = (y: number) => (0.5 - point.set(0, y, 0).project(cam).y / 2) * H;
    onFrame({ bar: onScreen(bar.current.position.y), floor: onScreen(0), up: n.up, wide });
  });

  const clampX = START + used(plates.map((p) => p.kg)) + 0.2;

  return (
    <>
      <spotLight position={[7, 15, 11]} angle={0.5} penumbra={0.9} intensity={1700} color="#fff1e2" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
      <spotLight position={[-13, 7, -9]} angle={0.6} penumbra={1} intensity={650} color={brand} />
      <pointLight position={[12, 3, 9]} intensity={70} color="#ffffff" />
      <group ref={spin} rotation-y={REST_YAW}>
        <group ref={bar} position-y={AXLE}>
          <Steel r={0.14} len={SHAFT * 2} rough={0.18} color="#c4c6cc" />
          {([1, -1] as const).map((s) => (
            <group key={s}>
              <Steel r={0.38} len={FLANGE} x={s * (SHAFT + FLANGE / 2)} />
              <Steel r={0.25} len={SLEEVE_LEN} x={s * (START + SLEEVE_LEN / 2)} rough={0.2} />
              <Steel r={0.27} len={0.06} x={s * (START + SLEEVE_LEN)} color="#1c1c20" rough={0.5} />
              <Clamp side={s} x={Math.min(clampX, START + SLEEVE + 0.2)} brand={brand} still={still} />
            </group>
          ))}
          {shown.flatMap((p) =>
            ([1, -1] as const).map((s) => (
              <Plate
                key={`${p.id}:${s}`} plate={p} offset={p.off} side={s} leaving={p.leaving} gym={gym} brand={brand} still={still}
                onHit={(at) => hit(at, p.kg)} onLand={() => { if (!still) shake.current = Math.min(1, 0.35 + p.kg / 40); }} onGone={() => gone(p.id)}
              />
            )),
          )}
        </group>
      </group>
      <Floor />
      <Liquid brand={brand} glow={0.34} still={still} spot={spot} />
    </>
  );
}

/* Rubber floor that fades out into the page */
function Floor() {
  const alpha = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(256, 256, 20, 256, 256, 256);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.45, "#aaa");
    r.addColorStop(1, "#000");
    g.fillStyle = r;
    g.fillRect(0, 0, 512, 512);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[46, 34]} />
      <meshStandardMaterial color="#111116" roughness={0.95} transparent alphaMap={alpha} depthWrite={false} />
    </mesh>
  );
}

export default function Barbell3D(props: SceneProps & { onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="absolute inset-0">
      <Canvas
        shadows="percentage" dpr={[1, 1.5]} frameloop={visible ? "always" : "never"} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        camera={{ near: 1, far: 80 }} onCreated={props.onReady}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
