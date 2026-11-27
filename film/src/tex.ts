// Kodla çizilen dokular (canvas). Hepsi önbellekli: aynı anahtar bir kez çizilir.
import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

export function canvasTex(
  key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat: [number, number] = [1, 1],
): THREE.CanvasTexture {
  const k = `${key}|${repeat.join('x')}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat[0] !== 1 || repeat[1] !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  cache.set(k, t);
  return t;
}

/** tohumlu rastgele sayı (her render aynı) */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const cobble = (rep: [number, number]) =>
  canvasTex('cobble', 512, 512, (g, w, h) => {
    const r = rng(7);
    g.fillStyle = '#a8977f';
    g.fillRect(0, 0, w, h);
    // iri, açık taşlar + yumuşak derz: zemin ekranın yarısı; kenar yoğunluğu ve gölge ölçümünü belirliyor
    const rows = 9;
    const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      let x = (y % 2) * -26;
      while (x < w) {
        const sw = 40 + r() * 30;
        const l = 66 + r() * 10;
        g.fillStyle = `hsl(${28 + r() * 14}, ${16 + r() * 10}%, ${l}%)`;
        g.strokeStyle = '#9a8874';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(x + 2, y * rh + 2, sw - 4, rh - 4, 7);
        g.fill();
        g.stroke();
        x += sw;
      }
    }
  }, rep);

export const plaster = (key: string, base: string, rep: [number, number] = [1, 1]) =>
  canvasTex(`plaster-${key}`, 256, 256, (g, w, h) => {
    const r = rng(key.length * 31 + 3);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '60,40,30' : '255,250,240'},${0.03 + r() * 0.05})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 10, 2 + r() * 10);
    }
    g.strokeStyle = 'rgba(70,50,40,0.35)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      let x = r() * w, y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) g.lineTo((x += (r() - 0.5) * 30), (y += r() * 18));
      g.stroke();
    }
    // taş kaide şeridi
    g.fillStyle = 'rgba(90,70,55,0.25)';
    g.fillRect(0, h - 26, w, 26);
  }, rep);

export const roofTiles = (rep: [number, number]) =>
  canvasTex('tiles', 256, 256, (g, w, h) => {
    g.fillStyle = '#9c4a2c';
    g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const cx = x * 32 + (y % 2) * 16;
        g.fillStyle = `hsl(${12 + r() * 10}, 55%, ${36 + r() * 12}%)`;
        g.beginPath();
        g.ellipse(cx + 16, y * 32 + 24, 15, 20, 0, Math.PI, 0);
        g.fill();
        g.strokeStyle = '#5a2614';
        g.lineWidth = 2.5;
        g.stroke();
      }
    }
  }, rep);

export const planks = (key: string, color: string) =>
  canvasTex(`planks-${key}`, 128, 256, (g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,20,10,0.55)';
    g.lineWidth = 3;
    for (let x = 0; x <= w; x += w / 4) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.strokeRect(10, 14, w - 20, h * 0.4);
    g.strokeRect(10, h * 0.5, w - 20, h * 0.44);
    g.fillStyle = '#3a2a1a';
    g.beginPath();
    g.arc(w * 0.8, h * 0.52, 5, 0, 7);
    g.fill();
  });

export const windowTex = (lit = false) =>
  canvasTex(`win-${lit}`, 128, 160, (g, w, h) => {
    g.fillStyle = '#5b3d26';
    g.fillRect(0, 0, w, h);
    g.fillStyle = lit ? '#ffd68a' : '#7fa6c4';
    g.fillRect(10, 10, w - 20, h - 20);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.moveTo(16, 16);
    g.lineTo(50, 16);
    g.lineTo(16, 60);
    g.fill();
    g.strokeStyle = '#5b3d26';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(w / 2, 10);
    g.lineTo(w / 2, h - 10);
    g.moveTo(10, h * 0.45);
    g.lineTo(w - 10, h * 0.45);
    g.stroke();
  });

/** tabela: yazı + çerçeve. rtl=true Arap harfli (Osmanlıca) */
export const signTex = (key: string, text: string, bg: string, fg: string, rtl = false, w = 512, h = 140) =>
  canvasTex(`sign-${key}`, w, h, (g) => {
    g.fillStyle = '#4a2e1a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = bg;
    g.fillRect(10, 10, w - 20, h - 20);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = rtl ? 'rtl' : 'ltr';
    g.font = `bold ${Math.round(h * 0.55)}px ${rtl ? '"Traditional Arabic", "Arial", sans-serif' : '"Arial Black", Arial, sans-serif'}`;
    g.fillText(text, w / 2, h / 2 + 4);
  });

export const alphabetPoster = () =>
  canvasTex('alfabe', 384, 512, (g, w, h) => {
    g.fillStyle = '#f3ead2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b8322a';
    g.lineWidth = 14;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = '#b8322a';
    g.fillRect(24, 24, w - 48, 70);
    g.fillStyle = '#fff';
    g.font = 'bold 44px "Arial Black", Arial';
    g.textAlign = 'center';
    g.fillText('ELİFBA', w / 2, 76);
    g.fillStyle = '#1d1a16';
    g.font = 'bold 54px "Arial Black", Arial';
    const L = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H', 'I', 'İ', 'J', 'K', 'L', 'M'];
    L.forEach((c, i) => g.fillText(c, 70 + (i % 4) * 82, 170 + Math.floor(i / 4) * 86));
  });

export const blackboard = (key: string, letters: string) =>
  canvasTex(`tahta-${key}`, 512, 352, (g, w, h) => {
    g.fillStyle = '#6b4325';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#25392f';
    g.fillRect(18, 18, w - 36, h - 36);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 40; i++) g.fillRect(30 + ((i * 97) % (w - 80)), 30 + ((i * 53) % (h - 80)), 60, 8);
    g.fillStyle = '#f4f1e6';
    g.font = 'bold 120px "Comic Sans MS", "Arial", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letters, w / 2, h / 2 + 6);
  });

export const banner1928 = () =>
  canvasTex('pankart', 1024, 160, (g, w, h) => {
    g.fillStyle = '#c62b25';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    g.fillRect(0, 10, w, 6);
    g.fillRect(0, h - 16, w, 6);
    g.font = 'bold 104px "Arial Black", Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('1928', w / 2, h / 2 + 4);
    // ay-yıldız iki yanda
    for (const cx of [190, w - 190]) {
      g.beginPath();
      g.arc(cx, h / 2, 42, 0, 7);
      g.fill();
      g.fillStyle = '#c62b25';
      g.beginPath();
      g.arc(cx + 12, h / 2, 34, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      star(g, cx + 50, h / 2, 18);
    }
  });

export const flagTex = () =>
  canvasTex('bayrak', 300, 200, (g, w, h) => {
    g.fillStyle = '#d42a24';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(w * 0.38, h / 2, 50, 0, 7);
    g.fill();
    g.fillStyle = '#d42a24';
    g.beginPath();
    g.arc(w * 0.42, h / 2, 40, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    star(g, w * 0.58, h / 2, 26);
  });

function star(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.42 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.fill();
}

export const arrowSign = (key: string, label: string, flip: boolean) =>
  canvasTex(`ok-${key}`, 384, 96, (g, w, h) => {
    g.fillStyle = '#efe4c8';
    g.strokeStyle = '#3a2614';
    g.lineWidth = 6;
    g.beginPath();
    if (flip) {
      g.moveTo(w - 6, 6); g.lineTo(60, 6); g.lineTo(6, h / 2); g.lineTo(60, h - 6); g.lineTo(w - 6, h - 6);
    } else {
      g.moveTo(6, 6); g.lineTo(w - 60, 6); g.lineTo(w - 6, h / 2); g.lineTo(w - 60, h - 6); g.lineTo(6, h - 6);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#2a1c10';
    g.font = 'bold 52px "Arial Black", Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, w / 2, h / 2 + 3);
  });

export const skyTex = (top: string, mid: string, bottom: string) =>
  canvasTex(`sky-${top}-${bottom}`, 16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top);
    gr.addColorStop(0.45, mid);
    gr.addColorStop(0.52, bottom);
    gr.addColorStop(1, bottom);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });

/** çok satırlı kara tahta (sınıf) */
export const blackboardLines = (key: string, lines: string[], size = 96) =>
  canvasTex(`tahtaL-${key}`, 1024, 472, (g, w, h) => {
    g.fillStyle = '#6b4325';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#26402f';
    g.fillRect(22, 22, w - 44, h - 44);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 70; i++) g.fillRect(40 + ((i * 131) % (w - 120)), 40 + ((i * 71) % (h - 100)), 90, 10);
    g.fillStyle = '#f4f1e6';
    g.font = `bold ${size}px "Comic Sans MS", "Arial", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.25));
  });

/** sınıf penceresi: gece (lacivert, ay) ya da gündüz (açık gök) */
export const classWindow = (night: boolean) =>
  canvasTex(`sinifPencere-${night}`, 192, 256, (g, w, h) => {
    g.fillStyle = '#e9e1cf';
    g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#141a3a'); gr.addColorStop(1, '#2b3566'); } else { gr.addColorStop(0, '#7fb2ea'); gr.addColorStop(1, '#cfe4f7'); }
    g.fillStyle = gr;
    g.fillRect(14, 14, w - 28, h - 28);
    if (night) {
      g.fillStyle = '#f6efc8'; g.beginPath(); g.arc(w * 0.68, h * 0.26, 18, 0, 7); g.fill();
      g.fillStyle = '#ffffff';
      for (const [x, y] of [[40, 50], [70, 120], [130, 170], [50, 200], [150, 90]]) g.fillRect(x, y, 3, 3);
    } else {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [x, y, r] of [[60, 70, 20], [86, 64, 26], [114, 72, 18]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }
    g.strokeStyle = '#e9e1cf'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2, h - 14); g.moveTo(14, h * 0.42); g.lineTo(w - 14, h * 0.42); g.stroke();
  });

/** portre altı levha: "BAŞÖĞRETMEN" */
export const plaqueTex = (text: string) =>
  canvasTex(`levha-${text}`, 512, 96, (g, w, h) => {
    g.fillStyle = '#b8913a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3e3b0';
    g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#3a2614';
    g.font = 'bold 50px "Arial Black", Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3);
  });

export const woodFloor = (rep: [number, number]) =>
  canvasTex('tahtaZemin', 256, 256, (g, w, h) => {
    const r = rng(21);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(${26 + r() * 8}, ${34 + r() * 10}%, ${44 + r() * 8}%)`;
      g.fillRect(0, i * 32, w, 32);
      g.fillStyle = 'rgba(60,35,20,0.45)';
      g.fillRect(0, i * 32, w, 2);
      g.fillRect(((i * 97) % w), i * 32, 2, 32);
    }
  }, rep);
