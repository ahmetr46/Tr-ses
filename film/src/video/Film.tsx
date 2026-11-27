// İş: "Galata Kulesi" (test, ~6 sn). Kule bugünkü hâliyle açılır; "İstanbul fethinden" 1453 etiketi;
// "Cenevizliler"de geçmişe dönülür (sepya), kule yerden yükselir, Ceneviz bayrağı çıkar, 1348 sayacı.
// Her olay ve kamera durağı kelime zamanına bağlı (kelimeler.ts). Ses: public/ses.wav.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { WORD_TIMES } from './kelimeler.ts';
import { canvasTex, cobble, plaster, rng, roofTiles, windowTex } from '../tex.ts';
import { H, W, charTexture, DESIGNS, type Design, type Emo } from '../chars/draw.ts';

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
const WORDS = WORD_TIMES.map((w) => w[0]);
const S = (i: number) => WORD_TIMES[i][1];
const E = (i: number) => WORD_TIMES[i][2];
export const DURATION = Math.ceil((E(WORDS.length - 1) + 0.7) * 10) / 10;

type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const ramp = (t: number, a: number, b: number) => ease((t - a) / Math.max(0.001, b - a));
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// kelime indeksleri: 0 Galata 1 Kulesi, 2 İstanbul 3 fethinden 4 yüz 5 yıl 6 eski. 7 Cenevizliler 8 onu
// 9 bin 10 üç 11 yüz 12 kırk 13 sekizde 14 bitirdi.

// ---------------------------------------------------------------- kamera
type Key = { at: number; d: number; pos: V3; look: V3; fov: number };
const KEYS: Key[] = [
  { at: 0, d: 0, pos: [3, 2.2, 34], look: [0, 10.5, 0], fov: 50 },
  { at: S(2), d: S(2), pos: [2, 4, 27], look: [0, 11, 0], fov: 50 }, // yavaş itiş
  { at: E(6), d: E(6) - S(2), pos: [-5, 9, 19], look: [0, 13.5, 0], fov: 48 }, // tepeye doğru kavis
  { at: S(7) + 0.35, d: 0.35, pos: [6, 3, 27], look: [1.2, 7, 0], fov: 56 }, // geçmiş: geniş, usta önde
  { at: E(14) + 0.6, d: E(14) + 0.6 - S(8), pos: [5, 4.5, 31], look: [0.6, 12.5, 0], fov: 56 },
];
export function cameraAt(t: number) {
  let cur = KEYS[0];
  for (let i = 1; i < KEYS.length; i++) {
    const k = KEYS[i];
    if (t >= k.at) { cur = k; continue; }
    const s = ease((t - (k.at - k.d)) / k.d);
    return { pos: lerp3(cur.pos, k.pos, s), look: lerp3(cur.look, k.look, s), fov: cur.fov + (k.fov - cur.fov) * s };
  }
  return { pos: cur.pos, look: cur.look, fov: cur.fov };
}

// ---------------------------------------------------------------- olaylar
const PAST = () => S(7) - 0.08; // "Cenevizliler": geçmişe geçiş
/** kulenin yüksekliği (0..1): bugün tam; geçmişte yerden yükselir, "bitirdi"de tamamlanır */
const towerGrow = (t: number) => (t < PAST() ? 1 : 0.12 + 0.88 * ramp(t, S(8), S(14) + 0.1));
/** külah: yalnız "bitirdi"de oturur */
const roofDrop = (t: number) => (t < PAST() ? 1 : ramp(t, S(14) - 0.05, E(14) + 0.1));
const flagShow = (t: number) => (t < PAST() ? 0 : ramp(t, E(14) - 0.05, E(14) + 0.3));
/** yıl sayacı: "bin"de 1000'den başlar, "sekizde" 1348'e varır */
function yearAt(t: number) {
  if (t < S(9)) return null;
  const k = ramp(t, S(9), E(13));
  return Math.round(1000 + 348 * k);
}

// ---------------------------------------------------------------- dokular
const stoneTex = () =>
  canvasTex('galata-tas', 512, 512, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = '#b9ad98'; g.fillRect(0, 0, w, h);
    const rows = 22, rh = h / rows;
    for (let y = 0; y < rows; y++) {
      let x = (y % 2) * -20;
      while (x < w) {
        const sw = 34 + r() * 26;
        g.fillStyle = `hsl(${32 + r() * 10}, ${10 + r() * 8}%, ${58 + r() * 12}%)`;
        g.fillRect(x + 1.5, y * rh + 1.5, sw - 3, rh - 3);
        x += sw;
      }
    }
    // dar mazgal pencereler
    g.fillStyle = '#2a221c';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const cx = (i + 0.5) * (w / 4) + (j % 2) * 30, cy = 90 + j * 150;
      g.beginPath(); g.roundRect(cx - 9, cy - 26, 18, 52, [9, 9, 0, 0]); g.fill();
    }
  }, [3, 4]);
const galleryTex = () =>
  canvasTex('galata-galeri', 512, 128, (g, w, h) => {
    g.fillStyle = '#d8ccb4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f2a3a';
    for (let i = 0; i < 6; i++) {
      const cx = (i + 0.5) * (w / 6);
      g.beginPath(); g.roundRect(cx - 24, 22, 48, 86, [24, 24, 0, 0]); g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, h - 10, w, 10);
  }, [4, 1]);
const flagTexG = () =>
  canvasTex('ceneviz-bayrak', 300, 200, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8202a'; g.fillRect(w * 0.42, 0, w * 0.16, h); g.fillRect(0, h * 0.38, w, h * 0.24);
  });

export const Std = ({ color, map }: { color?: string; map?: THREE.Texture }) => <meshStandardMaterial color={color ?? '#ffffff'} map={map ?? null} roughness={0.85} />;

// ---------------------------------------------------------------- kule
const BODY_H = 14;
function Tower({ t }: { t: number }) {
  const g = towerGrow(t);
  const bodyH = BODY_H * g;
  const rd = roofDrop(t);
  const past = t >= PAST();
  const top = bodyH;
  return (
    <group>
      {/* kaide */}
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow><cylinderGeometry args={[2.25, 2.4, 1.2, 32]} /><Std color="#9e927e" /></mesh>
      {/* gövde */}
      <mesh position={[0, bodyH / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[1.85, 2.05, bodyH, 40, 1]} /><Std map={stoneTex()} /></mesh>
      {/* inşaat iskelesi (yalnız geçmişte, tamamlanınca söner) */}
      {past && rd < 1 && (
        <group>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <mesh key={i} position={[Math.cos(a) * 2.45, bodyH / 2 + 0.6, Math.sin(a) * 2.45]}><boxGeometry args={[0.1, bodyH + 1.2, 0.1]} /><Std color="#8a6236" /></mesh>;
          })}
          {Array.from({ length: Math.max(1, Math.floor(bodyH / 2)) }, (_, j) => (
            <mesh key={`r${j}`} position={[0, 1.6 + j * 2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.45, 0.05, 6, 32]} /><Std color="#8a6236" /></mesh>
          ))}
        </group>
      )}
      {/* galeri katı (gövde tamamlandıkça belirir) */}
      {g > 0.97 && (
        <group position={[0, top, 0]}>
          <mesh position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[2.35, 2.1, 0.3, 40]} /><Std color="#a89c86" /></mesh>
          <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[1.95, 1.95, 1.7, 40]} /><Std map={galleryTex()} /></mesh>
          <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[2.38, 2.38, 0.5, 40, 1, true]} /><meshStandardMaterial color="#3a3a3a" wireframe /></mesh>
          <mesh position={[0, 2.08, 0]} castShadow><cylinderGeometry args={[2.25, 2.0, 0.2, 40]} /><Std color="#a89c86" /></mesh>
        </group>
      )}
      {/* külah: yukarıdan iner */}
      {rd > 0 && (
        <group position={[0, top + 2.15 + (1 - rd) * 6, 0]}>
          <mesh position={[0, 2.6, 0]} castShadow><coneGeometry args={[2.25, 5.2, 40]} /><meshStandardMaterial color={past ? '#7a4a30' : '#4f5f70'} roughness={0.6} metalness={0.2} /></mesh>
          <mesh position={[0, 5.5, 0]}><cylinderGeometry args={[0.04, 0.04, 1.2]} /><Std color="#c8a040" /></mesh>
          <mesh position={[0, 6.1, 0]}><sphereGeometry args={[0.14, 12, 10]} /><Std color="#d8b048" /></mesh>
        </group>
      )}
      <Flag t={t} top={top + 2.15 + 5.4} />
    </group>
  );
}
function Flag({ t, top }: { t: number; top: number }) {
  const k = flagShow(t);
  if (k <= 0) return null;
  const wave = Math.sin(t * 9) * 0.12;
  return (
    <group position={[0, top, 0]}>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.04, 0.04, 1.8]} /><Std color="#3a2a1a" /></mesh>
      <mesh position={[0.62 * k, 1.45, 0]} rotation={[0, wave, 0]} scale={[k, k, 1]}><planeGeometry args={[1.2, 0.8]} /><meshBasicMaterial map={flagTexG()} toneMapped={false} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

// ---------------------------------------------------------------- çevre
function House({ x, z, w, h, d, color, rot, seed }: { x: number; z: number; w: number; h: number; d: number; color: string; rot: number; seed: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><Std map={plaster(`gh${seed}`, color)} /></mesh>
      {Array.from({ length: Math.max(1, Math.floor(w / 1.3)) }, (_, i) => (
        <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / Math.max(1, Math.floor(w / 1.3))), h * 0.62, d / 2 + 0.01]}><planeGeometry args={[0.6, 0.8]} /><Std map={windowTex(false)} /></mesh>
      ))}
      <mesh position={[0, h + 0.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[Math.max(w, d) * 0.75, 1.1, 4]} /><Std map={roofTiles([2, 1])} /></mesh>
    </group>
  );
}
function World() {
  const houses = useMemo(() => {
    const r = rng(17);
    const cols = ['#e8c89a', '#d89a7a', '#e8dcb8', '#c8b0d0', '#a8c0c8', '#f0d8a0', '#d8b08a'];
    const out: { x: number; z: number; w: number; h: number; d: number; color: string; rot: number; seed: number }[] = [];
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, rad = 5 + r() * 12;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      if (z > 3 && Math.abs(x) < 6) continue; // kameranın önü boş
      out.push({ x, z, w: 2.2 + r() * 1.8, h: 2.6 + r() * 2.6, d: 2 + r() * 1.2, color: cols[i % cols.length], rot: r() * 0.6 - 0.3, seed: i });
    }
    return out;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><Std map={cobble([20, 20])} /></mesh>
      {/* Haliç ve karşı kıyı */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -60]}><planeGeometry args={[400, 60]} /><meshStandardMaterial color="#3d7fb0" roughness={0.25} metalness={0.1} /></mesh>
      {[-40, -18, 6, 30, 52].map((x, i) => (
        <mesh key={i} position={[x, 0, -95]} scale={[1, 0.35, 1]}><sphereGeometry args={[18 + (i % 2) * 6, 24, 12]} /><Std color="#7d9a6e" /></mesh>
      ))}
      {houses.map((h, i) => <House key={i} {...h} />)}
    </group>
  );
}

// ---------------------------------------------------------------- karakter: Cenevizli usta
const USTA: Design = { ...DESIGNS.esnaf, coat: '#a8322a', hatColor: '#7a2a24', arms: 'gosterir', mustache: 'ince', beard: '#3a2a1e', coatStyle: 'yelek', shirt: '#efe6d2' };
function Card({ id, d, pos, boy, cam, emo, show }: { id: string; d: Design; pos: V3; boy: number; cam: V3; emo: Emo; show: number }) {
  const depth = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 }), []);
  if (show <= 0) return null;
  const tex = charTexture(`gal-${id}`, d, { emo, mouth: 0 });
  depth.map = tex;
  const h = (boy * H) / (H - 40);
  const w = (h * W) / H;
  const yaw = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]);
  return (
    <group position={pos} rotation={[0, yaw, 0]} scale={[1, show, 1]}>
      <mesh position={[0, h / 2 - (20 / H) * h, 0]} castShadow customDepthMaterial={depth}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.5} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- ışık, gök, yazılar
function Rig({ t }: { t: number }) {
  const { camera, scene, gl } = useThree();
  gl.toneMappingExposure = 1.1;
  const c = cameraAt(t);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.pos);
  cam.fov = c.fov;
  cam.near = 0.05;
  cam.far = 400;
  cam.lookAt(...c.look);
  cam.updateProjectionMatrix();
  if (!scene.fog) scene.fog = new THREE.Fog('#dfe8f2', 40, 140);
  scene.background = new THREE.Color('#8fb8ea');
  return null;
}
function Lights() {
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(0, 0, 0); o.updateMatrixWorld(); return o; }, []);
  return (
    <>
      <primitive object={target} />
      <hemisphereLight args={['#b4ccf8', '#c8b48e', 1.9]} />
      <directionalLight color="#fff1dc" intensity={3.1} position={[-14, 24, 16]} target={target} castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={26} shadow-camera-bottom={-10} shadow-camera-near={1} shadow-camera-far={90} />
    </>
  );
}
const TXT: React.CSSProperties = { fontFamily: '"Arial Black", "DejaVu Sans", sans-serif', fontWeight: 900, color: '#fff', WebkitTextStroke: '16px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.55)' };
function Subtitle({ t }: { t: number }) {
  let idx = -1;
  for (let i = 0; i < WORDS.length; i++) {
    const end = i + 1 < WORDS.length ? Math.min(S(i + 1), E(i) + 0.35) : E(i) + 0.35;
    if (t >= S(i) && t < end) idx = i;
  }
  if (idx < 0) return null;
  const word = WORDS[idx].replace(/[.,!?;:"“”…]/g, '');
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.7, transform: 'translateY(-50%)', textAlign: 'center' }}>
      <span style={{ ...TXT, fontSize: 112 }}>{word}</span>
    </div>
  );
}
/** üst etiket: "İstanbul fethinden"de 1453, sonra yıl sayacı (1348) */
function YearTag({ t }: { t: number }) {
  let label: string | null = null;
  let since = 0;
  let color = '#ffe14a';
  const y = yearAt(t);
  if (y !== null) { label = String(y); since = t - S(9); color = y === 1348 ? '#ffe14a' : '#ffffff'; }
  else if (t >= S(2) && t < PAST()) { label = 'FETİH 1453'; since = t - S(2); }
  if (!label) return null;
  const pop = 0.6 + 0.4 * ease(since / 0.2);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 210, textAlign: 'center' }}>
      <span style={{ ...TXT, display: 'inline-block', transform: `scale(${pop})`, fontSize: 118, color, WebkitTextStroke: '14px #000' }}>{label}</span>
    </div>
  );
}

export const Film: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = cameraAt(t);
  const sep = ramp(t, PAST() - 0.05, PAST() + 0.2);
  const flash = t >= PAST() - 0.05 ? 1 - ramp(t, PAST() - 0.05, PAST() + 0.3) : 0;
  const ustaShow = ramp(t, S(7), S(7) + 0.25);
  return (
    <AbsoluteFill style={{ background: '#8fb8ea' }}>
      <AbsoluteFill style={{ filter: sep > 0 ? `sepia(${0.5 * sep}) saturate(${1 - 0.1 * sep})` : undefined }}>
        <ThreeCanvas width={WIDTH} height={HEIGHT} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 50, near: 0.05, far: 400 }}>
          <Rig t={t} />
          <Lights />
          <World />
          <Tower t={t} />
          <Card id="usta" d={USTA} pos={[3.6, 0, 19]} boy={1.75} cam={c.pos} emo={t >= S(14) ? 'gülümseyen' : 'kararlı'} show={ustaShow} />
        </ThreeCanvas>
      </AbsoluteFill>
      {flash > 0 && <AbsoluteFill style={{ background: '#fff8e8', opacity: flash * 0.85 }} />}
      <YearTag t={t} />
      <Subtitle t={t} />
      <Audio src={staticFile('ses.wav')} />
    </AbsoluteFill>
  );
};
