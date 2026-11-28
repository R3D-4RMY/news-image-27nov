// News Image 27 Nov 2026 — a 1024x1024 newspaper front page, drawn by code.
// Node 22, standard library only. No network, no clock, no randomness:
// two runs write byte-identical PNG files.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---------- colours ----------
type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [26, 26, 26];
const RED: RGB = [178, 34, 30];
const BLUE: RGB = [0, 51, 153];
const GOLD: RGB = [255, 204, 0];
const NAVY: RGB = [18, 32, 62];
const GREY: RGB = [105, 105, 100];
const LIGHT: RGB = [226, 220, 205];
const ORANGE: RGB = [232, 122, 20];
const YELLOW: RGB = [245, 190, 40];
const GREEN: RGB = [46, 125, 60];
const WHITE: RGB = [255, 255, 255];
const SEA: RGB = [30, 90, 140];
const DARK: RGB = [40, 40, 46];

// ---------- CRC32 ----------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(rgb: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter: none
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (1 + w * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- canvas ----------
const pxBuf = new Uint8Array(W * H * 3);
function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  pxBuf[i] = c[0];
  pxBuf[i + 1] = c[1];
  pxBuf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, t, h, c);
}
function rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  hline(x, y, w, c, t);
  hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t);
  vline(x + w - t, y, h, c, t);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const edges: [number, number, number, number][] = [
    [x0, y0, x1, y1],
    [x1, y1, x2, y2],
    [x2, y2, x0, y0],
  ];
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs);
      const b = Math.max(...xs);
      for (let x = Math.ceil(a); x <= Math.floor(b); x++) px(x, y, c);
    }
  }
}
function star(cx: number, cy: number, r: number, c: RGB): void {
  const pts: [number, number][] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = k % 2 === 0 ? r : r * 0.45;
    pts.push([Math.round(cx + rr * Math.cos(a)), Math.round(cy + rr * Math.sin(a))]);
  }
  for (let k = 0; k < 10; k++) {
    const [x1, y1] = pts[k];
    const [x2, y2] = pts[(k + 1) % 10];
    tri(cx, cy, x1, y1, x2, y2, c);
  }
}

// ---------- 5x7 bitmap font ----------
// Each glyph is 7 rows; each row is a 5-bit number, bit 4 = leftmost pixel.
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8],
  ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8],
  "-": [0, 0, 0, 14, 0, 0, 0],
  "'": [4, 4, 8, 0, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "/": [1, 2, 2, 4, 8, 8, 16],
  "%": [25, 26, 2, 4, 8, 11, 19],
  $: [4, 15, 20, 14, 5, 30, 4],
  "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 6, 4, 0, 4],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "+": [0, 4, 4, 31, 4, 4, 0],
  "=": [0, 0, 31, 0, 31, 0, 0],
  "|": [4, 4, 4, 4, 4, 4, 4],
};
function drawChar(x: number, y: number, ch: string, s: number, c: RGB): void {
  const g = FONT[ch] || FONT[" "];
  for (let r = 0; r < 7; r++) {
    const row = g[r];
    for (let col = 0; col < 5; col++) {
      if (row & (1 << (4 - col))) fillRect(x + col * s, y + r * s, s, s, c);
    }
  }
}
function textW(t: string, s: number): number {
  return t.length * 6 * s - s;
}
function drawText(x: number, y: number, t: string, s: number, c: RGB): void {
  const up = t.toUpperCase();
  let cx = x;
  for (const ch of up) {
    if (ch !== " ") drawChar(cx, y, ch, s, c);
    cx += 6 * s;
  }
}
function drawTextCentred(cx: number, y: number, t: string, s: number, c: RGB): void {
  const w = textW(t, s);
  drawText(cx - Math.floor(w / 2), y, t, s, c);
}
function wrap(t: string, s: number, maxW: number): string[] {
  const words = t.toUpperCase().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textW(trial, s) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(x: number, y: number, t: string, s: number, maxW: number, c: RGB, lh: number): number {
  const lines = wrap(t, s, maxW);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, s, c));
  return lines.length;
}

// ---------- illustrations ----------
// EU flag with a red NO DEAL band across the bottom.
function drawEU(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, BLUE);
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor((h - 34) / 2);
  const R = Math.min(w, h - 34) / 2 - 18;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
    const sx = Math.round(cx + R * Math.cos(a));
    const sy = Math.round(cy + R * Math.sin(a));
    star(sx, sy, 8, GOLD);
  }
  fillRect(x, y + h - 34, w, 34, RED);
  drawTextCentred(x + Math.floor(w / 2), y + h - 29, "NO DEAL", 3, WHITE);
}
// Night sky, drone, radar dish and an explosion — drawn inside the 90x90 icon box.
function drawKuwait(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  disc(x + 12, y + 10, 2, WHITE);
  disc(x + 30, y + 18, 2, WHITE);
  disc(x + 52, y + 8, 2, WHITE);
  disc(x + 72, y + 16, 2, WHITE);
  disc(x + 20, y + 30, 2, WHITE);
  fillRect(x, y + h - 12, w, 12, DARK);
  const gx = x + 14;
  const gy = y + h - 12;
  line(gx, gy, gx + 8, gy - 16, GREY, 3);
  tri(gx + 8, gy - 16, gx + 1, gy - 26, gx + 15, gy - 26, GREY);
  star(x + 52, y + 52, 15, ORANGE);
  star(x + 52, y + 52, 9, YELLOW);
  disc(x + 52, y + 52, 4, WHITE);
  disc(x + 66, y + 40, 4, GREY);
  disc(x + 74, y + 34, 3, GREY);
  drawDrone(x + 72, y + 24, 1, [205, 205, 210]);
}
function drawDrone(cx: number, cy: number, s: number, c: RGB): void {
  fillRect(cx - 6 * s, cy - 2 * s, 12 * s, 4 * s, c);
  line(cx - 6 * s, cy, cx - 12 * s, cy - 6 * s, c, 2);
  line(cx + 6 * s, cy, cx + 12 * s, cy - 6 * s, c, 2);
  line(cx - 6 * s, cy, cx + 12 * s, cy + 6 * s, c, 2);
  line(cx + 6 * s, cy, cx + 12 * s, cy + 6 * s, c, 2);
  disc(cx - 12 * s, cy - 6 * s, 4 * s, c);
  disc(cx + 12 * s, cy - 6 * s, 4 * s, c);
  disc(cx - 12 * s, cy + 6 * s, 4 * s, c);
  disc(cx + 12 * s, cy + 6 * s, 4 * s, c);
}
// Refinery towers with flames, for the Aramco story.
function drawRefinery(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, DARK);
  fillRect(x + 14, y + 34, 12, h - 34, GREY);
  fillRect(x + 34, y + 22, 10, h - 22, GREY);
  fillRect(x + 52, y + 44, 16, h - 44, GREY);
  tri(x + 20, y + 14, x + 14, y + 34, x + 26, y + 34, ORANGE);
  tri(x + 39, y + 8, x + 34, y + 22, x + 44, y + 22, YELLOW);
  tri(x + 60, y + 30, x + 52, y + 44, x + 68, y + 44, ORANGE);
  hline(x, y + h - 8, w, LIGHT, 3);
}
// Three drones over a shield, for the Russia story.
function drawDrones(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [24, 52, 96]);
  drawDrone(x + 26, y + 26, 1, WHITE);
  drawDrone(x + 62, y + 44, 1, WHITE);
  drawDrone(x + 40, y + 66, 1, [200, 200, 205]);
  // shield outline
  const sx = x + w - 34;
  const sy = y + h - 40;
  line(sx - 12, sy - 14, sx + 12, sy - 14, GOLD, 3);
  line(sx - 12, sy - 14, sx - 12, sy + 4, GOLD, 3);
  line(sx + 12, sy - 14, sx + 12, sy + 4, GOLD, 3);
  line(sx - 12, sy + 4, sx, sy + 16, GOLD, 3);
  line(sx + 12, sy + 4, sx, sy + 16, GOLD, 3);
}
// A ship on waves with a red cross, for the blockade story.
function drawShip(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SEA);
  fillRect(x, y + h - 22, w, 22, [16, 60, 100]);
  const hx = x + 16;
  const hy = y + h - 34;
  fillRect(hx, hy, 58, 12, WHITE);
  tri(hx + 58, hy, hx + 70, hy + 6, hx + 58, hy + 12, WHITE);
  fillRect(hx + 10, hy - 12, 12, 12, RED);
  fillRect(hx + 28, hy - 12, 12, 12, GOLD);
  fillRect(hx + 46, hy - 12, 12, 12, WHITE);
  line(hx + 6, hy - 22, hx + 6, hy - 12, WHITE, 2);
  line(x + w - 30, y + 14, x + w - 10, y + 34, RED, 5);
  line(x + w - 10, y + 14, x + w - 30, y + 34, RED, 5);
}
// A virus particle, for the Ebola story.
function drawVirus(cx: number, cy: number, r: number, c: RGB): void {
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const x1 = Math.round(cx + r * 0.9 * Math.cos(a));
    const y1 = Math.round(cy + r * 0.9 * Math.sin(a));
    const x2 = Math.round(cx + r * 1.5 * Math.cos(a));
    const y2 = Math.round(cy + r * 1.5 * Math.sin(a));
    line(x1, y1, x2, y2, c, 3);
    disc(x2, y2, 3, c);
  }
  disc(cx, cy, r, c);
  disc(cx - 4, cy - 4, 3, PAPER);
  disc(cx + 5, cy + 3, 2, PAPER);
}

// ---------- page ----------
// Small story cell: icon box on the left, headline + summary on the right.
function storyCell(x: number, y: number, w: number, icon: (bx: number, by: number, bw: number, bh: number) => void, headline: string, summary: string): void {
  const IW = 90;
  const IH = 90;
  icon(x, y, IW, IH);
  rect(x, y, IW, IH, INK, 2);
  const tx = x + IW + 12;
  const tw = w - IW - 12;
  drawWrapped(tx, y + 2, headline, 3, tw, INK, 26);
  drawWrapped(tx, y + 56, summary, 2, tw, INK, 18);
}

function drawPage(): Uint8Array {
  // paper
  for (let i = 0; i < W * H; i++) {
    pxBuf[i * 3] = PAPER[0];
    pxBuf[i * 3 + 1] = PAPER[1];
    pxBuf[i * 3 + 2] = PAPER[2];
  }
  const M = 28;
  const CW = W - 2 * M;

  // ----- masthead -----
  hline(M, M, CW, INK, 3);
  drawTextCentred(Math.floor(W / 2), 42, "THE WORLD TODAY", 8, INK);
  drawTextCentred(Math.floor(W / 2), 108, "FRIDAY 27 NOVEMBER 2026", 4, INK);
  hline(M, 142, CW, RED, 3);
  hline(M, 148, CW, INK, 1);

  // ----- lead: EU summit -----
  drawText(M, 164, "EU SUMMIT - BRUSSELS", 2, RED);
  drawWrapped(M, 186, "EU LEADERS FAIL TO AGREE UKRAINE FUNDING", 5, CW, INK, 43);
  drawEU(M, 280, 430, 170);
  rect(M, 280, 430, 170, INK, 2);
  drawWrapped(
    478,
    300,
    "Leaders left an extraordinary summit in Brussels with no deal on the 2028-2034 budget or a 45 billion euro loan for Kyiv. A decision is now expected in December.",
    2,
    518,
    INK,
    18
  );
  hline(M, 460, CW, INK, 1);

  // ----- grid: four stories -----
  storyCell(
    M,
    472,
    474,
    drawKuwait,
    "DRONES KILL TWO ITALIANS IN KUWAIT",
    "Two Italians died in a drone strike on a Kuwaiti air base. Italy and Kuwait blame Iran."
  );
  storyCell(
    M + 494,
    472,
    474,
    drawRefinery,
    "HOUTHIS HIT ARAMCO REFINERY",
    "One Nepali worker was killed as Houthi forces hit the Aramco refinery at Jazan."
  );
  storyCell(
    M,
    642,
    474,
    drawDrones,
    "RUSSIA FIRES 155 DRONES AT UKRAINE",
    "Air defences downed 110 of 155 drones. One man was killed in Zaporizhzhia."
  );
  storyCell(
    M + 494,
    642,
    474,
    drawShip,
    "US STOPS SECOND SHIP IN IRAN BLOCKADE",
    "A Palau-flagged ship was disabled in the Gulf of Oman for breaching the Iran blockade."
  );
  hline(M, 812, CW, INK, 1);

  // ----- Ebola band -----
  drawVirus(M + 34, 852, 20, GREEN);
  drawText(M + 84, 828, "EBOLA PASSES 12,000 CASES IN CONGO", 3, INK);
  drawText(M + 84, 862, "12,021 INFECTIONS AND 5,904 DEATHS HAVE BEEN CONFIRMED IN THE OUTBREAK.", 2, INK);
  hline(M, 898, CW, INK, 1);

  // ----- also strip -----
  drawWrapped(
    M,
    912,
    "ALSO: NEW ZEALAND ELECTION DEADLOCKED | SPAIN VOTES SUNDAY | ISRAELI STRIKES IN GAZA | BRENT CRUDE $97.71 | THANKSGIVING STORMS CUT US POWER",
    2,
    CW,
    INK,
    18
  );
  hline(M, 956, CW, INK, 1);
  drawTextCentred(Math.floor(W / 2), 966, "ALL STORIES DRAWN BY CODE - NO PHOTOGRAPHS", 2, GREY);

  return pxBuf;
}

// ---------- main ----------
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
const png = encodePNG(drawPage(), W, H);
writeFileSync(join(outDir, "entry.png"), png);
