// Karakterler: kendi tasarımımız, canvas'a kalın konturlu çizim. Bir poz = bir doku (önbellekli).
import * as THREE from 'three';
import { rng } from '../tex.ts';

export type Emo = 'kararlı' | 'meraklı' | 'şaşkın' | 'gülümseyen' | 'çekingen' | 'nötr';
export type Arms = 'yanlar' | 'tebesir' | 'kitap' | 'baston' | 'kucak' | 'bel' | 'yazi' | 'cicek' | 'boyun' | 'telefon' | 'gosterir' | 'para';
export type Design = {
  skin: string; hair: string; hairStyle: 'geri' | 'kisa' | 'yok' | 'uzun';
  slate?: string; // 'yazi' kolları: taş tahtadaki yazı
  bookText?: string; bookColor?: string; // 'kitap' kolları: kapak yazısı ve rengi (varsayılan A B C, mavi)
  boyunluk?: boolean; // boyunluk (sahte yaralanma)
  sunglasses?: boolean;
  hat?: 'kasket' | 'fotr' | 'basortu'; hatColor?: string;
  coat: string; coatStyle: 'takim' | 'yelek' | 'onluk' | 'palto' | 'elbise';
  shirt: string; tie?: string; trousers: string; shoes: string;
  mustache?: 'ince' | 'kalin'; beard?: string; glasses?: boolean; eye: string; brow?: string;
  arms: Arms; seated?: boolean; headScale?: number; width?: number;
};
export type Pose = { emo: Emo; mouth: number; look?: number; big?: boolean }; // mouth 0..1 (konuşma), look: göz bebeği yatay kayma, big: zirvedeki büyük ifade

export const W = 512;
export const H = 1024;
const INK = '#1b130e';
const LW = 9;

function shape(g: CanvasRenderingContext2D, fill: string, path: () => void, lw = LW) {
  g.beginPath();
  path();
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
}
const ell = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
function limb(g: CanvasRenderingContext2D, pts: [number, number][], color: string, w: number) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = INK;
  g.lineWidth = w + LW * 2;
  g.stroke();
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}

/** karakteri çizer. Ayak tabanı y = H - 20; tam boy H - 40 piksele sığar. */
export function drawChar(g: CanvasRenderingContext2D, d: Design, p: Pose) {
  g.clearRect(0, 0, W, H);
  const cx = W / 2;
  const foot = H - 20;
  const seated = !!d.seated;
  const total = H - 40;
  const hs = d.headScale ?? 1;
  const headR = 92 * hs * (seated ? 1.15 : 1);
  const headCy = foot - total + headR * 1.1;
  const neckY = headCy + headR * 0.95;
  const shoulderY = neckY + 22;
  const hipY = seated ? foot - 140 : foot - total * 0.42;
  const bw = (d.width ?? 1) * (seated ? 150 : 128); // gövde yarı genişliği (omuz)

  // ---- bacaklar
  if (seated) {
    shape(g, d.trousers, () => { g.moveTo(cx - bw * 1.25, foot - 30); g.quadraticCurveTo(cx, foot - 120, cx + bw * 1.25, foot - 30); g.lineTo(cx + bw * 1.1, foot - 2); g.lineTo(cx - bw * 1.1, foot - 2); g.closePath(); });
    shape(g, d.shoes, () => ell(g, cx - bw * 0.35, foot - 18, 40, 20));
    shape(g, d.shoes, () => ell(g, cx + bw * 0.35, foot - 18, 40, 20));
  } else if (d.coatStyle === 'elbise') {
    shape(g, d.shoes, () => ell(g, cx - 38, foot - 14, 40, 18));
    shape(g, d.shoes, () => ell(g, cx + 38, foot - 14, 40, 18));
  } else {
    const legW = 52;
    for (const s of [-1, 1]) {
      shape(g, d.trousers, () => { g.roundRect(cx + s * 42 - legW / 2, hipY - 20, legW, foot - hipY - 4, 14); });
      shape(g, d.shoes, () => ell(g, cx + s * 48, foot - 14, 44, 19));
    }
  }

  // ---- gövde
  const coatBottom = d.coatStyle === 'palto' || d.coatStyle === 'elbise' ? foot - (d.coatStyle === 'elbise' ? 40 : 150) : hipY + 40;
  const bodyBottom = seated ? foot - 70 : coatBottom;
  shape(g, d.coatStyle === 'yelek' || d.coatStyle === 'onluk' ? d.shirt : d.coat, () => {
    g.moveTo(cx - bw * 0.62, shoulderY);
    g.quadraticCurveTo(cx - bw, shoulderY + 6, cx - bw * 1.0, shoulderY + 60);
    g.lineTo(cx - bw * (d.coatStyle === 'elbise' || d.coatStyle === 'palto' ? 1.15 : 0.92), bodyBottom);
    g.lineTo(cx + bw * (d.coatStyle === 'elbise' || d.coatStyle === 'palto' ? 1.15 : 0.92), bodyBottom);
    g.lineTo(cx + bw * 1.0, shoulderY + 60);
    g.quadraticCurveTo(cx + bw, shoulderY + 6, cx + bw * 0.62, shoulderY);
    g.closePath();
  });
  if (d.coatStyle === 'takim' || d.coatStyle === 'palto') {
    // gömlek ve yaka
    shape(g, d.shirt, () => { g.moveTo(cx - 38, shoulderY - 4); g.lineTo(cx + 38, shoulderY - 4); g.lineTo(cx, shoulderY + 120); g.closePath(); }, 6);
    if (d.tie) shape(g, d.tie, () => { g.moveTo(cx - 12, shoulderY + 6); g.lineTo(cx + 12, shoulderY + 6); g.lineTo(cx + 16, shoulderY + 105); g.lineTo(cx, shoulderY + 122); g.lineTo(cx - 16, shoulderY + 105); g.closePath(); }, 5);
    for (const s of [-1, 1]) shape(g, d.coat, () => { g.moveTo(cx + s * 40, shoulderY - 6); g.lineTo(cx + s * 4, shoulderY + 130); g.lineTo(cx + s * 70, shoulderY + 70); g.closePath(); }, 6);
    g.fillStyle = INK;
    for (const y of [shoulderY + 150, shoulderY + 200]) { g.beginPath(); g.arc(cx + 6, y, 6, 0, 7); g.fill(); }
    // cep mendili
    shape(g, '#f4f1e8', () => { g.moveTo(cx - bw * 0.62, shoulderY + 92); g.lineTo(cx - bw * 0.38, shoulderY + 92); g.lineTo(cx - bw * 0.5, shoulderY + 76); g.closePath(); }, 4);
  }
  if (d.coatStyle === 'yelek') {
    for (const s of [-1, 1]) shape(g, d.coat, () => { g.moveTo(cx + s * 30, shoulderY); g.lineTo(cx + s * bw * 0.95, shoulderY + 30); g.lineTo(cx + s * bw * 0.9, bodyBottom); g.lineTo(cx + s * 8, bodyBottom); g.lineTo(cx + s * 8, shoulderY + 110); g.closePath(); }, 6);
  }
  if (d.coatStyle === 'onluk') {
    shape(g, '#efe8d8', () => { g.roundRect(cx - bw * 0.7, shoulderY + 80, bw * 1.4, bodyBottom - shoulderY - 40, 16); }, 6);
  }

  // ---- kollar (omuz → dirsek → el)
  const sh: [number, number][] = [[cx - bw * 0.92, shoulderY + 40], [cx + bw * 0.92, shoulderY + 40]];
  const armW = 46;
  const sleeve = d.coatStyle === 'yelek' || d.coatStyle === 'onluk' ? d.shirt : d.coat;
  const hand = (x: number, y: number) => shape(g, d.skin, () => ell(g, x, y, 25, 25));
  let handsAfter: (() => void) | null = null;
  const A = d.arms;
  if (A === 'tebesir') {
    limb(g, [sh[0], [sh[0][0] - 30, shoulderY + 170], [sh[0][0] - 10, hipY - 10]], sleeve, armW);
    hand(sh[0][0] - 8, hipY - 6);
    limb(g, [sh[1], [sh[1][0] + 85, shoulderY - 20], [sh[1][0] + 70, shoulderY - 140]], sleeve, armW);
    handsAfter = () => {
      shape(g, '#f7f6f0', () => { g.roundRect(sh[1][0] + 78, shoulderY - 210, 16, 64, 5); }, 5); // tebeşir
      hand(sh[1][0] + 72, shoulderY - 146);
    };
  } else if (A === 'kitap') {
    for (const s of [0, 1]) limb(g, [sh[s], [sh[s][0] + (s ? 20 : -20), shoulderY + 160], [cx + (s ? 50 : -50), shoulderY + 175]], sleeve, armW);
    handsAfter = () => {
      shape(g, d.bookColor ?? '#2f5a8a', () => { g.roundRect(cx - 75, shoulderY + 95, 150, 110, 8); }, 7);
      shape(g, '#f2ecd9', () => { g.roundRect(cx - 62, shoulderY + 106, 124, 86, 4); }, 4);
      const bt = d.bookText ?? 'A B C';
      g.fillStyle = INK; g.font = `bold ${bt.length > 6 ? 30 : 40}px "Arial Black", Arial`; g.textAlign = 'center'; g.fillText(bt, cx, shoulderY + 164);
      hand(cx - 72, shoulderY + 180);
      hand(cx + 72, shoulderY + 180);
    };
  } else if (A === 'baston') {
    limb(g, [sh[0], [sh[0][0] - 20, shoulderY + 160], [sh[0][0] - 4, hipY]], sleeve, armW);
    hand(sh[0][0] - 2, hipY + 4);
    limb(g, [sh[1], [sh[1][0] + 40, shoulderY + 150], [sh[1][0] + 50, hipY - 30]], sleeve, armW);
    handsAfter = () => {
      shape(g, '#6b4325', () => { g.roundRect(sh[1][0] + 42, hipY - 40, 16, foot - hipY + 30, 6); }, 5);
      hand(sh[1][0] + 50, hipY - 30);
    };
  } else if (A === 'kucak') {
    for (const s of [0, 1]) limb(g, [sh[s], [sh[s][0] + (s ? 30 : -30), shoulderY + 110], [cx + (s ? 40 : -40), bodyBottom - 30]], sleeve, armW);
    hand(cx - 40, bodyBottom - 28);
    hand(cx + 40, bodyBottom - 28);
  } else if (A === 'yazi') {
    // taş tahtayı (arduvaz) çenesinin altında, kameraya doğru tutuyor
    const sy = shoulderY - 6;
    for (const s of [0, 1]) limb(g, [sh[s], [sh[s][0] + (s ? 26 : -26), shoulderY + 120], [cx + (s ? 92 : -92), sy + 70]], sleeve, armW);
    handsAfter = () => {
      shape(g, '#8a5a32', () => { g.roundRect(cx - 108, sy, 216, 132, 10); }, 7);
      shape(g, '#3b4448', () => { g.roundRect(cx - 94, sy + 13, 188, 106, 5); }, 4);
      g.fillStyle = '#f4f1e6'; g.font = 'bold 58px "Comic Sans MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(d.slate ?? 'AYŞE', cx, sy + 68);
      hand(cx - 100, sy + 74);
      hand(cx + 100, sy + 74);
    };
  } else if (A === 'cicek') {
    for (const s of [0, 1]) limb(g, [sh[s], [sh[s][0] + (s ? 20 : -20), shoulderY + 150], [cx + (s ? 30 : -30), shoulderY + 175]], sleeve, armW);
    handsAfter = () => {
      g.strokeStyle = '#3f7a3a'; g.lineWidth = 9;
      for (const a of [-0.5, -0.2, 0.1, 0.4]) { g.beginPath(); g.moveTo(cx, shoulderY + 185); g.lineTo(cx + Math.sin(a) * 90, shoulderY + 70); g.stroke(); }
      const cols = ['#e2483a', '#f2c230', '#f07aa8', '#ffffff', '#e2483a', '#9a6ad0'];
      [[-60, 60], [-20, 40], [24, 48], [62, 70], [-38, 90], [10, 86]].forEach(([x, y], i) =>
        shape(g, cols[i], () => ell(g, cx + x, shoulderY + y, 26, 24), 6));
      shape(g, '#f3e7c8', () => { g.moveTo(cx - 50, shoulderY + 120); g.lineTo(cx + 50, shoulderY + 120); g.lineTo(cx + 18, shoulderY + 200); g.lineTo(cx - 18, shoulderY + 200); g.closePath(); }, 6);
      hand(cx - 26, shoulderY + 178);
      hand(cx + 26, shoulderY + 178);
    };
  } else if (A === 'boyun') {
    // sağ el ensede/boynunda (acı çekiyormuş gibi), sol kol yanda
    limb(g, [sh[0], [sh[0][0] - 18, shoulderY + 150], [sh[0][0] - 10, hipY + 10]], sleeve, armW);
    hand(sh[0][0] - 10, hipY + 14);
    limb(g, [sh[1], [sh[1][0] + 70, shoulderY + 40], [cx + 46, neckY - 6]], sleeve, armW);
    handsAfter = () => hand(cx + 46, neckY - 4);
  } else if (A === 'telefon') {
    // telefona gömülmüş: telefon göğüs hizasında, iki el
    for (const s of [0, 1]) limb(g, [sh[s], [sh[s][0] + (s ? 20 : -20), shoulderY + 140], [cx + (s ? 28 : -28), shoulderY + 110]], sleeve, armW);
    handsAfter = () => {
      shape(g, '#22252b', () => { g.roundRect(cx - 34, shoulderY + 40, 68, 116, 10); }, 6);
      shape(g, '#7fd0ff', () => { g.roundRect(cx - 26, shoulderY + 50, 52, 92, 5); }, 3);
      hand(cx - 30, shoulderY + 112);
      hand(cx + 30, shoulderY + 112);
    };
  } else if (A === 'gosterir') {
    // sağ el yukarı-öne uzanıp bir şeyi gösteriyor (işaret parmağı)
    limb(g, [sh[0], [sh[0][0] - 18, shoulderY + 150], [sh[0][0] - 10, hipY + 10]], sleeve, armW);
    hand(sh[0][0] - 10, hipY + 14);
    limb(g, [sh[1], [sh[1][0] + 70, shoulderY - 10], [sh[1][0] + 110, shoulderY - 100]], sleeve, armW);
    handsAfter = () => {
      shape(g, d.skin, () => { g.roundRect(sh[1][0] + 104, shoulderY - 168, 14, 56, 7); }, 5);
      hand(sh[1][0] + 110, shoulderY - 100);
    };
  } else if (A === 'para') {
    // iki elde yelpaze gibi açılmış banknotlar
    for (const s of [0, 1]) limb(g, [sh[s], [sh[s][0] + (s ? 40 : -40), shoulderY + 110], [cx + (s ? 80 : -80), shoulderY + 70]], sleeve, armW);
    handsAfter = () => {
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
        g.save(); g.translate(cx + s * 80, shoulderY + 60); g.rotate(s * (-0.5 + k * 0.28));
        shape(g, k % 2 ? '#7fb06a' : '#9ac47e', () => { g.roundRect(-22, -78, 44, 82, 4); }, 4);
        g.restore();
      }
      hand(cx - 80, shoulderY + 70);
      hand(cx + 80, shoulderY + 70);
    };
  } else if (A === 'bel') {
    for (const s of [0, 1]) { const sx = s ? 1 : -1; limb(g, [sh[s], [sh[s][0] + sx * 60, shoulderY + 120], [cx + sx * bw * 0.85, hipY - 30]], sleeve, armW); hand(cx + sx * bw * 0.85, hipY - 28); }
  } else {
    for (const s of [0, 1]) { const sx = s ? 1 : -1; limb(g, [sh[s], [sh[s][0] + sx * 18, shoulderY + 150], [sh[s][0] + sx * 10, hipY + 10]], sleeve, armW); hand(sh[s][0] + sx * 10, hipY + 14); }
  }

  // ---- boyun ve baş
  shape(g, d.skin, () => { g.roundRect(cx - 26, neckY - 30, 52, 52, 10); }, 7);
  const neckBrace = () => { if (d.boyunluk) shape(g, '#efe6d2', () => { g.roundRect(cx - headR * 0.72, neckY - 34, headR * 1.44, 66, 22); }, 7); };
  if (d.hat === 'basortu') {
    shape(g, d.hatColor!, () => { ell(g, cx, headCy + 8, headR * 1.18, headR * 1.22); });
    shape(g, d.hatColor!, () => { g.moveTo(cx - headR * 0.9, headCy + headR * 0.6); g.lineTo(cx + headR * 0.9, headCy + headR * 0.6); g.lineTo(cx + headR * 0.5, neckY + 50); g.lineTo(cx - headR * 0.5, neckY + 50); g.closePath(); });
  }
  // uzun saç: başın arkasında, omuzlara iner
  if (d.hairStyle === 'uzun' && d.hat !== 'basortu') {
    shape(g, d.hair, () => { g.roundRect(cx - headR * 1.15, headCy - headR * 0.9, headR * 2.3, headR * 2.35, headR * 0.9); }, 7);
  }
  // kulaklar
  if (d.hat !== 'basortu') for (const s of [-1, 1]) shape(g, d.skin, () => ell(g, cx + s * headR * 0.98, headCy + 8, 18, 26), 7);
  shape(g, d.skin, () => ell(g, cx, headCy, headR * 0.98, headR * 1.05));

  // saç
  if (d.hairStyle === 'geri' && !d.hat) {
    shape(g, d.hair, () => { g.moveTo(cx - headR * 0.98, headCy - 4); g.quadraticCurveTo(cx - headR, headCy - headR * 1.2, cx, headCy - headR * 1.12); g.quadraticCurveTo(cx + headR, headCy - headR * 1.2, cx + headR * 0.98, headCy - 4); g.quadraticCurveTo(cx + headR * 0.6, headCy - headR * 0.62, cx, headCy - headR * 0.7); g.quadraticCurveTo(cx - headR * 0.6, headCy - headR * 0.62, cx - headR * 0.98, headCy - 4); g.closePath(); }, 7);
    // geriye taranmış çizgiler
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4;
    for (const o of [-40, 0, 40]) { g.beginPath(); g.moveTo(cx + o, headCy - headR * 0.72); g.quadraticCurveTo(cx + o * 1.2, headCy - headR * 0.95, cx + o * 1.4, headCy - headR * 1.08); g.stroke(); }
  } else if ((d.hairStyle === 'kisa' || d.hairStyle === 'uzun') && !d.hat) {
    shape(g, d.hair, () => { g.moveTo(cx - headR * 0.98, headCy - 10); g.quadraticCurveTo(cx, headCy - headR * 1.45, cx + headR * 0.98, headCy - 10); g.quadraticCurveTo(cx, headCy - headR * 0.78, cx - headR * 0.98, headCy - 10); g.closePath(); }, 7);
  }
  if (d.beard) shape(g, d.beard, () => { g.moveTo(cx - headR * 0.9, headCy + 10); g.quadraticCurveTo(cx - headR * 0.8, headCy + headR * 1.5, cx, headCy + headR * 1.55); g.quadraticCurveTo(cx + headR * 0.8, headCy + headR * 1.5, cx + headR * 0.9, headCy + 10); g.quadraticCurveTo(cx, headCy + headR * 0.75, cx - headR * 0.9, headCy + 10); g.closePath(); }, 7);

  // ---- yüz
  const e = p.emo;
  const eyeY = headCy - headR * 0.08;
  const eyeDX = headR * 0.4;
  const big = e === 'şaşkın';
  const huge = !!p.big; // zirve: gözler ve ağız bir kez, iyice büyür
  const eyeRY = huge ? 40 : big ? 30 : 24;
  const eyeRX = huge ? 32 : big ? 24 : 20;
  for (const s of [-1, 1]) {
    shape(g, '#ffffff', () => ell(g, cx + s * eyeDX, eyeY, eyeRX, eyeRY), 6);
    const lx = (p.look ?? (e === 'çekingen' ? -0.5 : 0)) * 8;
    const ly = e === 'meraklı' ? -6 : 2;
    g.fillStyle = d.eye; g.beginPath(); g.arc(cx + s * eyeDX + lx, eyeY + ly, big ? 9 : 12, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(cx + s * eyeDX + lx, eyeY + ly, big ? 5 : 7, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + s * eyeDX + lx + 4, eyeY + ly - 5, 3.5, 0, 7); g.fill();
  }
  if (d.glasses) {
    g.strokeStyle = INK; g.lineWidth = 6;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * eyeDX, eyeY, 32, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(cx - eyeDX + 32, eyeY); g.lineTo(cx + eyeDX - 32, eyeY); g.stroke();
  }
  // kaşlar: duygunun ana taşıyıcısı
  const browY = eyeY - (huge ? 70 : big ? 52 : 38);
  const browTilt = { 'kararlı': 12, 'meraklı': -6, 'şaşkın': -4, 'gülümseyen': -2, 'çekingen': -14, 'nötr': 0 }[e];
  const browLift = { 'kararlı': 4, 'meraklı': -10, 'şaşkın': -16, 'gülümseyen': -4, 'çekingen': -4, 'nötr': 0 }[e];
  g.strokeStyle = d.brow ?? d.hair; g.lineWidth = 14; g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * (eyeDX - 26), browY + browLift + browTilt);
    g.quadraticCurveTo(cx + s * eyeDX, browY + browLift - 6, cx + s * (eyeDX + 28), browY + browLift - browTilt * 0.3);
    g.stroke();
  }
  // burun
  g.strokeStyle = INK; g.lineWidth = 6;
  g.beginPath(); g.moveTo(cx + 4, eyeY + 14); g.quadraticCurveTo(cx + 22, eyeY + 52, cx - 2, eyeY + 56); g.stroke();
  // bıyık
  const mY = headCy + headR * 0.52;
  if (d.mustache) {
    const mw = d.mustache === 'kalin' ? 54 : 40;
    shape(g, d.beard ?? d.hair, () => { g.moveTo(cx - mw, mY - 4); g.quadraticCurveTo(cx - mw * 0.4, mY - 26, cx, mY - 16); g.quadraticCurveTo(cx + mw * 0.4, mY - 26, cx + mw, mY - 4); g.quadraticCurveTo(cx, mY - 6, cx - mw, mY - 4); g.closePath(); }, 5);
  }
  // ağız
  const mo = Math.max(0, Math.min(1, p.mouth));
  if (mo > 0.05) {
    shape(g, '#7a2a24', () => ell(g, cx, mY + 8 + mo * 6, 22 + mo * 6, 6 + mo * 18), 6);
  } else if (e === 'şaşkın') {
    shape(g, '#7a2a24', () => (huge ? ell(g, cx, mY + 22, 30, 38) : ell(g, cx, mY + 12, 18, 22)), 6);
  } else if (e === 'meraklı') {
    shape(g, '#7a2a24', () => ell(g, cx, mY + 10, 10, 11), 5);
  } else {
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath();
    if (e === 'gülümseyen') { g.moveTo(cx - 34, mY + 2); g.quadraticCurveTo(cx, mY + 32, cx + 34, mY + 2); }
    else if (e === 'çekingen') { g.moveTo(cx - 20, mY + 12); g.quadraticCurveTo(cx - 8, mY + 6, cx, mY + 12); g.quadraticCurveTo(cx + 8, mY + 18, cx + 20, mY + 10); }
    else if (e === 'kararlı') { g.moveTo(cx - 26, mY + 10); g.quadraticCurveTo(cx, mY + 14, cx + 26, mY + 8); }
    else { g.moveTo(cx - 22, mY + 10); g.lineTo(cx + 22, mY + 10); }
    g.stroke();
  }
  // yanak
  g.fillStyle = 'rgba(220,90,80,0.18)';
  for (const s of [-1, 1]) { g.beginPath(); ell(g, cx + s * headR * 0.6, eyeY + 46, 22, 13); g.fill(); }

  // ---- şapka
  if (d.hat === 'kasket') {
    shape(g, d.hatColor!, () => { g.moveTo(cx - headR * 1.02, headCy - headR * 0.42); g.quadraticCurveTo(cx - headR * 0.9, headCy - headR * 1.3, cx + headR * 0.3, headCy - headR * 1.2); g.quadraticCurveTo(cx + headR * 1.15, headCy - headR * 0.95, cx + headR * 1.02, headCy - headR * 0.42); g.closePath(); }, 7);
    shape(g, d.hatColor!, () => { ell(g, cx + 6, headCy - headR * 0.44, headR * 1.12, 16); }, 7);
  } else if (d.hat === 'fotr') {
    shape(g, d.hatColor!, () => ell(g, cx, headCy - headR * 0.62, headR * 1.45, 24), 7);
    shape(g, d.hatColor!, () => { g.moveTo(cx - headR * 0.82, headCy - headR * 0.62); g.lineTo(cx - headR * 0.72, headCy - headR * 1.5); g.quadraticCurveTo(cx, headCy - headR * 1.32, cx + headR * 0.72, headCy - headR * 1.5); g.lineTo(cx + headR * 0.82, headCy - headR * 0.62); g.closePath(); }, 7);
    g.fillStyle = INK; g.fillRect(cx - headR * 0.8, headCy - headR * 0.82, headR * 1.6, 16);
  }

  if (d.sunglasses) {
    g.fillStyle = '#16181c';
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(cx + s * eyeDX - 34, eyeY - 22, 68, 42, 14); g.fill(); }
    g.fillRect(cx - eyeDX + 30, eyeY - 8, (eyeDX - 30) * 2, 8);
  }
  neckBrace();
  if (handsAfter) handsAfter();
}

const texCache = new Map<string, THREE.CanvasTexture>();
export function charTexture(key: string, d: Design, p: Pose): THREE.CanvasTexture {
  const k = `${key}|${p.emo}|${Math.round(p.mouth * 4)}|${p.look ?? ''}|${p.big ? 'B' : ''}`;
  const hit = texCache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  drawChar(c.getContext('2d')!, d, { ...p, mouth: Math.round(p.mouth * 4) / 4 });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(k, t);
  return t;
}

// ---------------------------------------------------------------- tasarımlar
export const DESIGNS: Record<string, Design> = {
  // 1928 sivil kıyafet: koyu gri takım, beyaz gömlek, kravat, geriye taranmış sarı-kumral saç, mavi gözler
  MK: { skin: '#f1cfb0', hair: '#c9a36a', brow: '#8a6a40', hairStyle: 'geri', coat: '#3e4652', coatStyle: 'takim', shirt: '#f6f3ec', tie: '#5a2830', trousers: '#353c47', shoes: '#1f1a17', eye: '#4f86c6', arms: 'tebesir', headScale: 1.0 },
  ogretmen: { skin: '#e6b994', hair: '#3a2c22', hairStyle: 'kisa', hat: 'fotr', hatColor: '#5a4a3a', coat: '#6b5a44', coatStyle: 'yelek', shirt: '#efe9dc', trousers: '#4b4238', shoes: '#2a201a', mustache: 'kalin', glasses: true, eye: '#5a3a22', arms: 'kitap' },
  esnaf: { skin: '#d9a77f', hair: '#2a211b', hairStyle: 'kisa', hat: 'kasket', hatColor: '#4a5a4a', coat: '#7a5a3a', coatStyle: 'onluk', shirt: '#d8c9a8', trousers: '#4a3f36', shoes: '#2a201a', mustache: 'kalin', eye: '#3a2a1a', arms: 'bel', width: 1.15 },
  // akşam okulu (1929): gündüz çalışan, gece derse gelen yetişkinler
  hanim: { skin: '#ecc09c', hair: '#3a2a1e', hairStyle: 'kisa', hat: 'basortu', hatColor: '#c9a23a', coat: '#7a4a6a', coatStyle: 'elbise', shirt: '#e8e0cc', trousers: '#4a4038', shoes: '#2a201a', eye: '#3a2a1a', arms: 'yazi', slate: 'AYŞE', seated: true, headScale: 1.0 },
  ciftci: { skin: '#cf9870', hair: '#2a211b', hairStyle: 'kisa', hat: 'kasket', hatColor: '#5a5040', coat: '#6b5a3a', coatStyle: 'palto', shirt: '#d8ccb0', trousers: '#4a4034', shoes: '#2a201a', mustache: 'kalin', eye: '#3a2a1a', arms: 'kucak', seated: true, headScale: 1.0 },
  esnaf2: { skin: '#d9a77f', hair: '#2a211b', hairStyle: 'kisa', hat: 'fotr', hatColor: '#3a3a3a', coat: '#4a5a6a', coatStyle: 'yelek', shirt: '#ece4d0', trousers: '#3f3a36', shoes: '#2a201a', mustache: 'ince', eye: '#3a2a1a', arms: 'kucak', seated: true, headScale: 1.0 },
  // bugün: genç öğretmen, öğrencilerin getirdiği çiçeklerle
  ogretmen2: { skin: '#efc6a2', hair: '#5a3422', hairStyle: 'uzun', coat: '#2f6f8f', coatStyle: 'elbise', shirt: '#f4efe4', trousers: '#3a3a44', shoes: '#2a201a', eye: '#4a2a1a', arms: 'cicek', headScale: 1.0 },
  yasli: { skin: '#e0b896', hair: '#e8e4dc', hairStyle: 'kisa', hat: 'kasket', hatColor: '#5b5248', coat: '#6e6656', coatStyle: 'palto', shirt: '#d8d0c0', trousers: '#4f493f', shoes: '#2a201a', beard: '#efece6', mustache: 'kalin', eye: '#4a3a2a', brow: '#d8d4cc', arms: 'baston' },
};

const COATS = ['#8a4b3a', '#4a6a8a', '#6b7a3a', '#7a5a8a', '#a0703a', '#3a6a6a', '#8a7a5a'];
const SCARVES = ['#c9a23a', '#a03a3a', '#3a6a9a', '#e0d0b0', '#6a8a4a'];
const SKINS = ['#f0caa8', '#e2b18a', '#d49c74', '#ecc09c'];
/** kalabalık: kimliğe göre tohumlu, her seferinde aynı */
export function crowdDesign(id: string, seated: boolean): Design {
  const r = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const woman = r() < 0.4;
  const base: Design = {
    skin: pick(SKINS), hair: pick(['#2a201a', '#4a3424', '#6a4a2a']), hairStyle: 'kisa', coat: pick(COATS),
    coatStyle: woman ? 'elbise' : pick(['palto', 'yelek', 'takim'] as const), shirt: '#e8e0cc', trousers: '#4a4038', shoes: '#2a201a',
    eye: '#3a2a1a', arms: seated ? 'kucak' : pick(['yanlar', 'kucak', 'bel'] as const), seated, headScale: 1.05,
  };
  if (woman) { base.hat = 'basortu'; base.hatColor = pick(SCARVES); }
  else {
    base.hat = r() < 0.7 ? 'kasket' : 'fotr'; base.hatColor = pick(['#4a4a4a', '#5a4a3a', '#3a4a5a']);
    if (r() < 0.6) base.mustache = r() < 0.5 ? 'ince' : 'kalin';
  }
  return base;
}

/** bugünün öğrencileri: lacivert önlük, beyaz yaka; kızlar uzun saçlı. Kimliğe göre tohumlu. */
export function kidDesign(id: string): Design {
  const r = rng([...id].reduce((a, c) => a * 37 + c.charCodeAt(0), 11));
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const girl = Number(id.slice(1)) % 2 === 1;
  return {
    skin: pick(SKINS), hair: pick(['#2a201a', '#5a3a24', '#8a5a30', '#3a2a1e']), hairStyle: girl ? 'uzun' : 'kisa',
    coat: '#26365a', coatStyle: 'elbise', shirt: '#ffffff', trousers: '#2a2f44', shoes: '#1f1a17',
    eye: '#3a2a1a', arms: 'kucak', seated: true, headScale: 1.1,
  };
}
