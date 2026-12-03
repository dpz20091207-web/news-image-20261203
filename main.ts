// news-image-20261203: draws Thursday 3 December 2026 world news as one 1024x1024 PNG.
// Hand-written raster canvas, 5x7 bitmap font and PNG encoder. Node 22 stdlib only,
// no network, no external assets, deterministic output to /output/entry.png
// (MAKEFUN_OUTPUT_DIR stands in for /output locally).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);
type C = [number, number, number];
const CREAM: C = [247, 243, 234], INK: C = [18, 22, 34], NAVY: C = [13, 27, 52];
const RED: C = [190, 32, 40], GOLD: C = [212, 160, 32], TEAL: C = [0, 128, 128];
const WHITE: C = [255, 255, 255], GREY: C = [92, 98, 110], LIGHT: C = [232, 226, 212];
const BLUE: C = [32, 84, 160], GREEN: C = [28, 128, 72], PURPLE: C = [104, 64, 160];
const ORANGE: C = [216, 104, 24];

function rect(x: number, y: number, w: number, h: number, c: C) {
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) {
      const o = (j * W + i) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
    }
}
function disc(cx: number, cy: number, r: number, c: C) {
  for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++)
    if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) rect(i, j, 1, 1, c);
}
function ring(cx: number, cy: number, r: number, t: number, c: C) {
  for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) {
    const d = Math.sqrt((i - cx) * (i - cx) + (j - cy) * (j - cy));
    if (d <= r && d >= r - t) rect(i, j, 1, 1, c);
  }
}
function line(x0: number, y0: number, x1: number, y1: number, t: number, c: C) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++)
    disc(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), t, c);
}

// 5x7 bitmap font, rows joined by '/'. Uppercase ASCII only.
const FONT: Record<string, string> = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.####/#..../#..../#..../#..../#..../.####',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.####/#..../#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#####/..#../..#../..#../..#../..#../#####',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/.#.#./..#../..#../..#../.#.#./#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  '0': '.###./#..##/#.#.#/##..#/#...#/#...#/.###.',
  '1': '..#../.##../..#../..#../..#../..#../#####',
  '2': '.###./#...#/....#/...#./..#../.#.../#####',
  '3': '#####/...#./..#../...#./....#/#...#/.###.',
  '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
  '5': '#####/#..../####./....#/....#/#...#/.###.',
  '6': '.###./#..../#..../####./#...#/#...#/.###.',
  '7': '#####/....#/...#./..#../..#../..#../..#..',
  '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
  '9': '.###./#...#/#...#/.####/....#/....#/.###.',
  ' ': '...../...../...../...../...../...../.....',
  '.': '...../...../...../...../...../.##../.##..',
  ',': '...../...../...../...../.##../.##../.#...',
  ':': '...../.##../.##../...../.##../.##../.....',
  "'": '..#../..#../.#.../...../...../...../.....',
  '-': '...../...../...../#####/...../...../.....',
  '/': '....#/....#/...#./..#../.#.../#..../#....',
  '%': '##..#/##.#./....#/...#./..#../.#.##/#..##',
  '$': '..#../.####/#.#../.###./..#.#/####./..#..',
  '+': '...../..#../..#../#####/..#../..#../.....',
  '(': '...##/..#../.#.../.#.../.#.../..#../...##',
  ')': '##.../..#../...#./...#./...#./..#../##...',
  '!': '..#../..#../..#../..#../..#../...../..#..',
  '?': '.###./#...#/....#/...#./..#../...../..#..',
  '&': '.##../#..#./#.#../.#.../#.#.#/#..#./.##.#',
};
function textW(s: string, scale: number): number { return s.length * 6 * scale - scale; }
function text(s: string, x: number, y: number, scale: number, c: C, bold = false) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT['?']!;
    const rows = glyph.split('/');
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
      if (rows[r]![col] === '#') {
        rect(cx + col * scale, y + r * scale, scale, scale, c);
        if (bold) rect(cx + col * scale + 1, y + r * scale, scale, scale, c);
      }
    cx += 6 * scale;
  }
}
function textC(s: string, cx: number, y: number, scale: number, c: C, bold = false) {
  text(s, Math.round(cx - textW(s, scale) / 2), y, scale, c, bold);
}

// ---- page ----
rect(0, 0, W, H, CREAM);
rect(0, 0, W, 112, NAVY);
rect(0, 112, W, 6, RED);
textC('THE WORLD IN ONE DAY', 512, 14, 2, GOLD, true);
textC('THURSDAY 3 DECEMBER 2026', 512, 38, 5, WHITE, true);
textC('14 STORIES THAT DEFINED THE DAY', 512, 84, 2, [180, 196, 224]);

// Hero: Buffett (left) + chart panel (right)
rect(32, 132, 552, 168, WHITE);
rect(32, 132, 552, 8, GOLD);
text('OBITUARY - MARKETS', 56, 156, 2, RED, true);
text('WARREN BUFFETT', 56, 180, 5, INK, true);
text('DIES AT 96', 56, 222, 5, INK, true);
text('GLOBAL TRIBUTES POUR IN FOR THE', 56, 266, 2, GREY);
text('LEGENDARY INVESTOR', 56, 284, 2, GREY);

rect(600, 132, 392, 168, NAVY);
ring(700, 200, 44, 3, GOLD); ring(700, 200, 28, 2, TEAL);
line(656, 200, 744, 200, 1, GOLD); line(700, 156, 700, 244, 1, GOLD);
const chart: [number, number][] = [[772, 262], [812, 238], [842, 248], [878, 204], [912, 214], [952, 164]];
for (let i = 0; i + 1 < chart.length; i++)
  line(chart[i]![0], chart[i]![1], chart[i + 1]![0], chart[i + 1]![1], 3, GOLD);
for (const p of chart) disc(p[0], p[1], 5, WHITE);
textC('96', 700, 256, 4, WHITE, true);
textC('TRIBUTES WORLDWIDE', 872, 276, 2, [180, 196, 224]);

// Second hero strip: Kim / Xi
rect(32, 312, 960, 78, RED);
text('DIPLOMACY', 56, 318, 2, [255, 205, 205], true);
text('KIM JONG UN IN BEIJING: XI PLEDGES', 56, 338, 3, WHITE, true);
text('STRONGER CHINA-NORTH KOREA TIES', 56, 362, 3, WHITE, true);
ring(930, 351, 26, 3, WHITE); line(904, 351, 956, 351, 1, WHITE); line(930, 325, 930, 377, 1, WHITE);

// Grid of 12 story cards, 2 columns x 6 rows
type Card = { kicker: string; head: [string, string]; detail: string; accent: C };
const cards: Card[] = [
  { kicker: 'INDIA - POLITICS', head: ['LOK SABHA PASSES', 'DELIMITATION BILL'], detail: '363 VOTES: 850 SEATS, 33% WOMEN QUOTA', accent: ORANGE },
  { kicker: 'OBITUARY - FILM', head: ['MICHAEL CAINE', 'DIES AT 93'], detail: 'TRIBUTES TO THE SCREEN LEGEND', accent: PURPLE },
  { kicker: 'EUROPE - SECURITY', head: ['ESTONIA CLOSES', 'RUSSIAN BORDER'], detail: 'INDEFINITE CLOSURE, SABOTAGE FEARS', accent: BLUE },
  { kicker: 'MIDDLE EAST - UN', head: ['UN PROBE: POSSIBLE', 'WAR CRIMES IN LEBANON'], detail: 'REASONABLE GROUNDS, SAYS REPORT', accent: TEAL },
  { kicker: 'UKRAINE WAR', head: ['RUSSIAN STRIKES', 'ON KYIV'], detail: 'GERMAN EMBASSY DAMAGED, MANY KILLED', accent: RED },
  { kicker: 'MIGRATION', head: ['MIGRANT BOAT CAPSIZES', 'OFF MAURITANIA'], detail: 'SCORES DEAD OR MISSING AT SEA', accent: BLUE },
  { kicker: 'USA - WEATHER', head: ['LOS ANGELES FLASH-', 'FLOOD WARNINGS'], detail: 'LIFE-THREATENING S. CALIFORNIA FLOODS', accent: TEAL },
  { kicker: 'ENERGY', head: ['BRENT CRUDE CLIMBS', 'ABOVE $96'], detail: 'HORMUZ SHIPPING FEARS LIFT OIL', accent: ORANGE },
  { kicker: 'INDIA - MARKETS', head: ['SENSEX FALLS 852', 'TO 83,630'], detail: 'NIFTY SLIPS TO 25,670', accent: RED },
  { kicker: 'AVIATION', head: ['TATA SONS BACKS', 'AIR INDIA'], detail: 'RS 11,500 CRORE INFUSION APPROVED', accent: PURPLE },
  { kicker: 'CRICKET', head: ['INDIA-NZ 2ND TEST', 'DRAWN, SERIES 0-0'], detail: 'KL RAHUL NAMED PLAYER OF SERIES', accent: GREEN },
  { kicker: 'CULTURE - AI', head: ["OXFORD WORD: ", "'SLOPAGANDA'"], detail: '2026 WORD OF THE YEAR: AI PROPAGANDA', accent: GOLD },
];
cards.forEach((card, i) => {
  const col = i % 2, row = Math.floor(i / 2);
  const x = 32 + col * 488, y = 402 + row * 92;
  rect(x, y, 472, 84, WHITE);
  rect(x, y, 8, 84, card.accent);
  text(card.kicker, x + 24, y + 8, 2, card.accent, true);
  text(card.head[0], x + 24, y + 28, 2, INK, true);
  text(card.head[1], x + 24, y + 46, 2, INK, true);
  text(card.detail, x + 24, y + 66, 2, GREY);
});

rect(0, 962, W, 62, NAVY);
textC('THURSDAY 3 DECEMBER 2026 - WORLD NEWS FRONT PAGE', 512, 978, 2, WHITE, true);
textC('BEIJING - DELHI - KYIV - LOS ANGELES - LONDON', 512, 998, 2, [180, 196, 224]);

// ---- hand-written PNG encoder ----
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let j = 0; j < H; j++) {
  raw[j * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, j * W * 3, W * 3).copy(raw, j * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`wrote entry.png ${W}x${H} ${png.length} bytes`);
