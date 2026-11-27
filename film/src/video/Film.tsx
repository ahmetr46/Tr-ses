// ŞABLON (örnek iş: "Enflasyon", 10 sn): pazar tezgâhı, fiyat tabelaları yükselir, file yarıya iner, 100 lira erir.
// Her olay ve kamera durağı kelime zamanına bağlı (kelimeler.ts). Ses: public/ses.wav. Yeni işte bu dosya yeniden yazılır.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { WORD_TIMES } from './kelimeler.ts';
import { canvasTex, cobble, plaster, rng, windowTex } from '../tex.ts';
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

// kelime indeksleri: 0 Enflasyon 1 ne 2 demek? 3 Fiyatların 4 genel 5 olarak 6 artması. 7 Dün 8 yüz 9 liraya 10 dolu
// 11 bir 12 file 13 alıyordun, 14 bugün 15 aynı 16 paraya 17 yarım 18 file. 19 Paran 20 aynı, 21 ama 22 alım 23 gücün 24 eriyor.

// ---------------------------------------------------------------- kamera: her durak bir kelimede varır
type Key = { at: number; d: number; pos: V3; look: V3; fov: number };
const KEYS: Key[] = [
  { at: 0, d: 0, pos: [1.0, 1.9, 8.4], look: [0.4, 1.25, 0], fov: 52 },
  { at: S(3) - 0.05, d: S(3) - 0.05, pos: [0.7, 1.75, 6.7], look: [0.35, 1.2, 0], fov: 52 }, // yavaş itiş (açılış)
  { at: S(4), d: 0.6, pos: [-1.0, 1.55, 3.3], look: [-0.8, 1.55, 0], fov: 50 }, // fiyat tabelaları
  { at: E(6), d: E(6) - S(4) - 0.1, pos: [-0.95, 1.8, 3.5], look: [-0.8, 1.72, 0], fov: 50 }, // tabelalar yükselirken yukarı
  { at: S(8), d: 0.7, pos: [1.15, 1.6, 5.0], look: [1.15, 1.1, 0.5], fov: 50 }, // dün: müşteri + file
  { at: S(14), d: 0.65, pos: [0.8, 1.6, 3.0], look: [0.62, 1.05, 0.3], fov: 50 }, // bugün: file
  { at: S(20), d: 0.7, pos: [2.15, 1.5, 3.4], look: [1.72, 1.38, 1.1], fov: 46 }, // para + yüz
  { at: E(24) + 0.6, d: E(24) + 0.6 - S(21), pos: [2.05, 1.5, 3.05], look: [1.72, 1.36, 1.1], fov: 44 },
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
const DUN = () => [S(7) - 0.1, S(14) - 0.05] as const; // "dün" bölümü (sıcak, eski fotoğraf tonu)
/** tabela fiyatı (TL): 10 → artış → dün 10 → bugün 20 */
function priceAt(base: number, t: number) {
  const [d0, d1] = DUN();
  if (t >= d1) return base * 2;
  if (t >= d0) return base;
  return Math.round(base * (1 + ramp(t, S(3), E(6) - 0.1)));
}
const signLift = (t: number) => { const [d0, d1] = DUN(); return t >= d1 ? 0.2 : t >= d0 ? 0 : 0.2 * ramp(t, S(3), E(6) - 0.1); };
/** filedeki ürün sayısı (10'dan) */
function bagCount(t: number) {
  const [d0] = DUN();
  if (t < d0) return 0;
  if (t < S(17)) return Math.round(10 * ramp(t, S(10), E(12)));
  return 10;
}
/** i. ürünün çıkış ilerlemesi ("yarım"da üstteki 5'i uçar) */
const leave = (i: number, t: number) => (i < 5 ? 0 : ramp(t, S(17) + (i - 5) * 0.06, S(17) + 0.45 + (i - 5) * 0.06));
/** banknot: "Paran"da büyür, "eriyor"da erir */
const noteShow = (t: number) => ramp(t, S(19) - 0.1, S(19) + 0.35);
const noteMelt = (t: number) => ramp(t, S(24) - 0.1, E(24) + 0.4);

// ---------------------------------------------------------------- dokular
const awning = (key: string, a: string, b: string) =>
  canvasTex(`tente-${key}`, 256, 128, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * w) / 8, 0, w / 8 + 1, h); }
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, h - 14, w, 14);
  });
const crateTex = () =>
  canvasTex('kasa', 256, 128, (g, w, h) => {
    g.fillStyle = '#c99a5c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a5530'; g.lineWidth = 6;
    for (let y = 0; y <= h; y += h / 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeRect(3, 3, w - 6, h - 6);
  });
const counterTex = () =>
  canvasTex('tezgah', 512, 256, (g, w, h) => {
    g.fillStyle = '#3f7fb0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2a5a80'; g.lineWidth = 6;
    for (let x = 0; x <= w; x += w / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, 34);
    g.fillStyle = '#c8402e'; g.font = 'bold 74px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('MANAV', w / 2, h * 0.58);
  });
const priceTex = (n: number) =>
  canvasTex(`fiyat-${n}`, 256, 160, (g, w, h) => {
    g.fillStyle = '#1b130e'; g.fillRect(0, 0, w, h);
    g.fillStyle = n > 12 ? '#ffe14a' : '#ffffff'; g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = n > 12 ? '#c8202a' : '#1b130e'; g.font = 'bold 92px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`${n} ₺`, w / 2, h / 2 + 6);
  });
const noteTex = () =>
  canvasTex('banknot100', 512, 256, (g, w, h) => {
    g.fillStyle = '#1b130e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6fb6c8'; g.fillRect(8, 8, w - 16, h - 16);
    g.strokeStyle = '#2f6f86'; g.lineWidth = 6; g.strokeRect(26, 26, w - 52, h - 52);
    g.fillStyle = '#d8f0f4'; g.beginPath(); g.ellipse(w * 0.68, h / 2, 70, 80, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#16465a'; g.font = 'bold 120px "Arial Black", Arial'; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillText('100', 44, h / 2 + 6);
    g.textAlign = 'center'; g.font = 'bold 80px "Arial Black", Arial'; g.fillText('₺', w * 0.68, h / 2 + 4);
  });

export const Std = ({ color, map }: { color?: string; map?: THREE.Texture }) => <meshStandardMaterial color={color ?? '#ffffff'} map={map ?? null} roughness={0.85} />;

// ---------------------------------------------------------------- dünya
const PRODUCE: Record<string, { c: string; r: number }> = {
  domates: { c: '#e2402e', r: 0.085 }, portakal: { c: '#f39a24', r: 0.085 }, limon: { c: '#f2d43a', r: 0.07 },
  patlican: { c: '#5a2a6a', r: 0.07 }, elma: { c: '#c8302a', r: 0.08 }, biber: { c: '#4aa040', r: 0.06 },
};
function Crate({ x, z, kind, seed, w = 0.7 }: { x: number; z: number; kind: string; seed: number; w?: number }) {
  const r = rng(seed);
  const p = PRODUCE[kind];
  const items = useMemo(() => Array.from({ length: 22 }, () => [(r() - 0.5) * (w - 0.16), 0.2 + r() * 0.07, (r() - 0.5) * 0.36] as V3), [seed]);
  return (
    <group position={[x, 0.95, z]}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow><boxGeometry args={[w, 0.2, 0.5]} /><Std map={crateTex()} /></mesh>
      {items.map((q, i) => (
        <mesh key={i} position={q} castShadow scale={kind === 'patlican' ? [1, 1, 1.8] : 1}><sphereGeometry args={[p.r, 14, 10]} /><Std color={p.c} /></mesh>
      ))}
    </group>
  );
}
function PriceSign({ x, z, base, t }: { x: number; z: number; base: number; t: number }) {
  const lift = signLift(t);
  const n = priceAt(base, t);
  return (
    <group position={[x, 1.15, z]}>
      <mesh position={[0, 0.22 + lift / 2, 0]}><boxGeometry args={[0.025, 0.45 + lift, 0.025]} /><Std color="#5a3a22" /></mesh>
      <mesh position={[0, 0.5 + lift, 0.015]} castShadow><planeGeometry args={[0.42, 0.26]} /><meshBasicMaterial map={priceTex(n)} toneMapped={false} /></mesh>
    </group>
  );
}
/** file: turuncu ağ silindir; içinde ürünler */
function Bag({ t }: { t: number }) {
  const n = bagCount(t);
  const r = rng(3);
  const slots = useMemo(() => Array.from({ length: 10 }, (_, i) => {
    const kinds = ['domates', 'portakal', 'elma', 'limon', 'patlican'];
    return { kind: kinds[i % 5], p: [(r() - 0.5) * 0.16, 0.09 + Math.floor(i / 3) * 0.12, (r() - 0.5) * 0.14] as V3, vx: (r() - 0.5) * 1.2 };
  }), []);
  return (
    <group position={[0.42, 0.95, 0.3]}>
      <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.17, 0.13, 0.6, 14, 6, true]} /><meshStandardMaterial color="#f06a1a" wireframe /></mesh>
      <mesh position={[0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.1, 0.012, 8, 20, Math.PI]} /><Std color="#f06a1a" /></mesh>
      {slots.map((s, i) => {
        if (i >= n) return null;
        const k = leave(i, t);
        if (k >= 1) return null;
        const pr = PRODUCE[s.kind];
        const pos: V3 = [s.p[0] + s.vx * k, s.p[1] + 1.4 * k - 0.9 * k * k, s.p[2] + 0.4 * k];
        return <mesh key={i} position={pos} scale={(1 - k * 0.6) * 1.1} castShadow><sphereGeometry args={[pr.r, 14, 10]} /><Std color={pr.c} /></mesh>;
      })}
    </group>
  );
}
function Stall({ x, z, a, b, kinds, seed }: { x: number; z: number; a: string; b: string; kinds: string[]; seed: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.47, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 0.94, 0.9]} /><Std color="#8a6a48" /></mesh>
      {kinds.map((k, i) => <Crate key={i} x={-0.85 + i * 0.85} z={0} kind={k} seed={seed + i} />)}
      {[-1.25, 1.25].map((px) => <mesh key={px} position={[px, 1.25, -0.4]}><cylinderGeometry args={[0.03, 0.03, 2.5]} /><Std color="#d8d8d8" /></mesh>)}
      <mesh position={[0, 2.45, 0.05]} rotation={[-0.35, 0, 0]} castShadow><planeGeometry args={[2.9, 1.2]} /><meshStandardMaterial map={awning(`${a}${b}`, a, b)} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}
export function Building({ x, w, h, color, seed }: { x: number; w: number; h: number; color: string; seed: number }) {
  const cols = Math.max(2, Math.floor(w / 1.4));
  const rows = Math.max(2, Math.floor((h - 3) / 1.6));
  return (
    <group position={[x, 0, -5.5]}>
      <mesh position={[0, h / 2, 0]} receiveShadow castShadow><boxGeometry args={[w, h, 2]} /><Std map={plaster(`bina${seed}`, color)} /></mesh>
      {Array.from({ length: cols * rows }, (_, i) => {
        const cx = -w / 2 + (w / cols) * ((i % cols) + 0.5);
        const cy = 3.4 + Math.floor(i / cols) * 1.6;
        return <mesh key={i} position={[cx, cy, 1.01]}><planeGeometry args={[0.75, 0.95]} /><Std map={windowTex(false)} /></mesh>;
      })}
      <mesh position={[0, 1.2, 1.01]}><planeGeometry args={[w * 0.8, 1.9]} /><Std color="#4a3a2e" /></mesh>
      <mesh position={[0, h + 0.15, 0]}><boxGeometry args={[w + 0.3, 0.3, 2.3]} /><Std color="#b8533a" /></mesh>
    </group>
  );
}
function World({ t }: { t: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 40]} /><Std map={cobble([30, 15])} /></mesh>
      {/* ana tezgâh */}
      <mesh position={[0, 0.47, 0]} castShadow receiveShadow><boxGeometry args={[3.2, 0.94, 0.95]} /><Std color="#7a5a3c" /></mesh>
      <mesh position={[0, 0.47, 0.48]}><planeGeometry args={[3.2, 0.94]} /><Std map={counterTex()} /></mesh>
      <Crate x={-1.15} z={0.05} kind="domates" seed={11} />
      <Crate x={-0.4} z={0.05} kind="portakal" seed={12} />
      <Crate x={1.15} z={0.05} kind="patlican" seed={13} w={0.6} />
      <PriceSign x={-1.15} z={-0.18} base={10} t={t} />
      <PriceSign x={-0.4} z={-0.18} base={15} t={t} />
      <PriceSign x={1.15} z={-0.18} base={20} t={t} />
      <Bag t={t} />
      {[-1.55, 1.55].map((px) => <mesh key={px} position={[px, 1.3, -0.45]} castShadow><cylinderGeometry args={[0.035, 0.035, 2.6]} /><Std color="#e0e0e0" /></mesh>)}
      <mesh position={[0, 2.6, 0.1]} rotation={[-0.38, 0, 0]} castShadow><planeGeometry args={[3.6, 1.4]} /><meshStandardMaterial map={awning('kb', '#d8402e', '#f6f0e2')} side={THREE.DoubleSide} /></mesh>
      {/* yan tezgâhlar ve arkadaki binalar */}
      <Stall x={-4.2} z={-0.6} a="#2e7a4a" b="#f2ecd8" kinds={['limon', 'elma', 'biber']} seed={21} />
      <Stall x={4.4} z={-0.6} a="#e0a22a" b="#f2ecd8" kinds={['biber', 'domates', 'limon']} seed={31} />
      <Stall x={-8.4} z={-1.0} a="#3a62a8" b="#f2ecd8" kinds={['elma', 'portakal', 'patlican']} seed={41} />
      <Stall x={8.6} z={-1.0} a="#a83a6a" b="#f2ecd8" kinds={['portakal', 'limon', 'elma']} seed={51} />
      <Building x={-8} w={6} h={9} color="#e8c89a" seed={1} />
      <Building x={-2} w={5.4} h={11} color="#d89a7a" seed={2} />
      <Building x={3.6} w={5.6} h={8.5} color="#e8dcb8" seed={3} />
      <Building x={9.4} w={6} h={10.5} color="#a8c0c8" seed={4} />
    </group>
  );
}

// ---------------------------------------------------------------- karakterler
const MUSTERI: Design = {
  skin: '#ecc09c', hair: '#4a2e1e', hairStyle: 'kisa', hat: 'basortu', hatColor: '#c9a23a', coat: '#3f8a7a', coatStyle: 'elbise', shirt: '#f4efe4',
  trousers: '#3a3a44', shoes: '#2a201a', eye: '#3a2a1a', arms: 'yanlar', headScale: 1.1,
};
const SATICI: Design = { ...DESIGNS.esnaf, arms: 'bel' };
function musteriEmo(t: number): { emo: Emo; big: boolean } {
  if (t >= S(24) - 0.1) return { emo: 'şaşkın', big: true };
  if (t >= S(17)) return { emo: 'şaşkın', big: false };
  if (t >= DUN()[0]) return { emo: 'gülümseyen', big: false };
  return { emo: 'meraklı', big: false };
}
function Card({ id, d, pos, boy, t, cam, emo, big }: { id: string; d: Design; pos: V3; boy: number; t: number; cam: V3; emo: Emo; big?: boolean }) {
  const depth = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 }), []);
  const tex = charTexture(`enf-${id}`, d, { emo, mouth: 0, big });
  depth.map = tex;
  const h = (boy * H) / (H - 40);
  const w = (h * W) / H;
  const yaw = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <mesh position={[0, h / 2 - (20 / H) * h, 0]} castShadow customDepthMaterial={depth}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.5} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
/** 100 TL: müşterinin elinde, kameraya dönük; erirken küçülür, solar, altına damlar */
function Note({ t, cam }: { t: number; cam: V3 }) {
  const show = noteShow(t);
  if (show <= 0) return null;
  const m = noteMelt(t);
  const p: V3 = [1.5, 1.28, 1.35];
  const yaw = Math.atan2(cam[0] - p[0], cam[2] - p[2]);
  const sx = 0.42 * show * (1 - 0.45 * m);
  const sy = 0.21 * show * (1 - 0.6 * m);
  const col = new THREE.Color('#ffffff').lerp(new THREE.Color('#9a9a9a'), m);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <mesh position={[0, -0.105 * 0.6 * m * show, 0]} scale={[sx, sy, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={noteTex()} color={col} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      {[0, 1, 2].map((i) => {
        const k = clamp(m * 1.4 - i * 0.2);
        if (k <= 0) return null;
        return <mesh key={i} position={[(i - 1) * 0.1, -sy / 2 - 0.02 - k * 0.22, 0.01]} scale={[1, 1.2 + k, 1]}><sphereGeometry args={[0.022, 10, 8]} /><meshBasicMaterial color="#6fb6c8" toneMapped={false} /></mesh>;
      })}
    </group>
  );
}

// ---------------------------------------------------------------- ışık, gök, altyazı
function Rig({ t }: { t: number }) {
  const { camera, scene, gl } = useThree();
  gl.toneMappingExposure = 1.1;
  const c = cameraAt(t);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.pos);
  cam.fov = c.fov;
  cam.near = 0.05;
  cam.far = 300;
  cam.lookAt(...c.look);
  cam.updateProjectionMatrix();
  if (!scene.fog) scene.fog = new THREE.Fog('#dfe8f2', 18, 70);
  scene.background = new THREE.Color('#8fb8ea');
  return null;
}
function Lights() {
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(0, 0, 0); o.updateMatrixWorld(); return o; }, []);
  return (
    <>
      <primitive object={target} />
      <hemisphereLight args={['#b4ccf8', '#c8b48e', 1.9]} />
      <directionalLight color="#fff1dc" intensity={3.1} position={[-9, 16, 12]} target={target} castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-near={1} shadow-camera-far={60} />
    </>
  );
}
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
      <span style={{ fontFamily: '"Arial Black", "DejaVu Sans", sans-serif', fontWeight: 900, fontSize: 112, color: '#fff', WebkitTextStroke: '16px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.55)' }}>{word}</span>
    </div>
  );
}
/** köşe etiketi: DÜN / BUGÜN */
function DayTag({ t }: { t: number }) {
  const [d0, d1] = DUN();
  const label = t >= d1 && t < S(19) ? 'BUGÜN' : t >= d0 && t < d1 ? 'DÜN' : null;
  if (!label) return null;
  const since = t - (label === 'DÜN' ? d0 : d1);
  const pop = 0.6 + 0.4 * ease(since / 0.2);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center' }}>
      <span style={{ display: 'inline-block', transform: `scale(${pop})`, fontFamily: '"Arial Black", "DejaVu Sans", sans-serif', fontWeight: 900, fontSize: 96, color: label === 'DÜN' ? '#ffe9b8' : '#ffe14a', WebkitTextStroke: '14px #000', paintOrder: 'stroke fill' }}>{label}</span>
    </div>
  );
}

export const Film: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = cameraAt(t);
  const [d0, d1] = DUN();
  const sep = Math.min(ramp(t, d0 - 0.1, d0 + 0.15), 1 - ramp(t, d1 - 0.1, d1 + 0.15));
  const me = musteriEmo(t);
  return (
    <AbsoluteFill style={{ background: '#8fb8ea' }}>
      <AbsoluteFill style={{ filter: sep > 0 ? `sepia(${0.45 * sep}) saturate(${1 - 0.1 * sep})` : undefined }}>
        <ThreeCanvas width={WIDTH} height={HEIGHT} shadows dpr={1} gl={{ antialias: true }} camera={{ fov: 52, near: 0.05, far: 300 }}>
          <Rig t={t} />
          <Lights />
          <World t={t} />
          <Card id="satici" d={SATICI} pos={[-0.55, 0, -0.95]} boy={1.75} t={t} cam={c.pos} emo={t >= S(14) ? 'kararlı' : 'gülümseyen'} />
          <Card id="musteri" d={MUSTERI} pos={[1.88, 0, 1.0]} boy={1.65} t={t} cam={c.pos} emo={me.emo} big={me.big} />
          <Note t={t} cam={c.pos} />
        </ThreeCanvas>
      </AbsoluteFill>
      <DayTag t={t} />
      <Subtitle t={t} />
      <Audio src={staticFile('ses.wav')} />
    </AbsoluteFill>
  );
};
