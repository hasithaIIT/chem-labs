/**
 * Pictures of every piece of Ordinary Level equipment, chemical and specimen, so each item in the stores
 * looks like the real thing. ART maps an equipment id (as in the lab data) to a drawing.
 * Each drawing is centred on x, stands on the ground line g, and fits inside x ± 50, g − 56 … g.
 */
type Art = (x: number, g: number) => string;

const GL = 'fill="#EAF4F8" fill-opacity=".65" stroke="#6E8796" stroke-width="1.5"';
const DARK = '#2B3E48', STEEL = '#A9B6BC', WOOD = '#C99A5B', WOODD = '#8A6A3A', COPPER = '#C8743A', BRASS = '#C9A43A';
const CLEAR = '#DDEEF5';

/** Scale a drawing about the point (x, g). */
export const scaled = (svg: string, x: number, g: number, k: number) => `<g transform="translate(${x} ${g}) scale(${k}) translate(${-x} ${-g})">${svg}</g>`;
const T = (x: number, y: number, t: string, fs = 7, fill = '#24363F', max = 0) =>
  `<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" fill="${fill}" text-anchor="middle"${max && t.length * fs * .55 > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : ''}>${t}</text>`;

/* ---------- glassware ---------- */
function tube(x: number, g: number, o: { h?: number; w?: number; col?: string; level?: number; stopper?: boolean; solid?: string } = {}) {
  const h = o.h ?? 50, w = o.w ?? 12, r = w / 2, ri = r - 1.5;
  let s = '';
  if (o.level) { const lh = (h - 4) * o.level; s += `<path d="M${x - ri} ${g - lh} V${g - r} A${ri} ${ri} 0 0 0 ${x + ri} ${g - r} V${g - lh} Z" fill="${o.col ?? CLEAR}"/>`; }
  if (o.solid) s += `<ellipse cx="${x}" cy="${g - 4}" rx="${ri - .5}" ry="2.6" fill="${o.solid}"/>`;
  s += `<path d="M${x - r} ${g - h} V${g - r} A${r} ${r} 0 0 0 ${x + r} ${g - r} V${g - h}" ${GL}/><line x1="${x - r - 1.5}" y1="${g - h}" x2="${x + r + 1.5}" y2="${g - h}" stroke="#6E8796" stroke-width="1.5"/>`;
  if (o.stopper) s += `<path d="M${x - r + .5} ${g - h - 6} h${w - 1} l-1 8 h${-w + 3} Z" fill="#B5643A"/>`;
  return s;
}
const tubes = (x: number, g: number, n: number, o: Parameters<typeof tube>[2] = {}) => Array.from({ length: n }, (_, i) => tube(x + (i - (n - 1) / 2) * 17, g, o)).join('');
function beaker(x: number, g: number, o: { w?: number; h?: number; col?: string; level?: number; steam?: boolean; bubbles?: boolean } = {}) {
  const w = o.w ?? 34, h = o.h ?? 40, L = o.level ?? 0;
  let s = '';
  if (L > 0) s += `<rect x="${x - w / 2 + 1.5}" y="${g - 1.5 - (h - 6) * L}" width="${w - 3}" height="${(h - 6) * L}" rx="2" fill="${o.col ?? CLEAR}"/>`;
  if (o.bubbles && L > 0) for (let i = 0; i < 6; i++) s += `<circle cx="${x - w / 2 + 6 + ((i * 37) % 100) / 100 * (w - 12)}" cy="${g - 5 - ((i * 53) % 100) / 100 * (h - 6) * L * .8}" r="1.6" fill="none" stroke="#fff" stroke-width="1"/>`;
  s += `<path d="M${x - w / 2 - 3} ${g - h - 2} L${x - w / 2} ${g - h} V${g - 3} Q${x - w / 2} ${g} ${x - w / 2 + 3} ${g} H${x + w / 2 - 3} Q${x + w / 2} ${g} ${x + w / 2} ${g - 3} V${g - h}" ${GL}/>`;
  s += `<path d="M${x - w / 2 + 3} ${g - h + 10} h6 M${x - w / 2 + 3} ${g - h + 18} h4 M${x - w / 2 + 3} ${g - h + 26} h6" stroke="#6E8796" stroke-width="1"/>`;
  if (o.steam) s += [-8, 0, 8].map((d) => `<path d="M${x + d} ${g - h - 3} q-4 -5 0 -9 q4 -4 0 -8" stroke="#B7C3C8" stroke-width="1.4" fill="none"/>`).join('');
  return s;
}
const beakers = (x: number, g: number, n: number) => Array.from({ length: n }, (_, i) => beaker(x + (i - (n - 1) / 2) * 30, g, { w: 26, h: 32 })).join('');
function conical(x: number, g: number, o: { col?: string; level?: number; cork?: boolean } = {}) {
  let s = '';
  if (o.level) { const lh = 30 * o.level, half = 21 - lh * 17 / 29; s += `<path d="M${x - 21} ${g - 1.5} L${x - half} ${g - 1.5 - lh} H${x + half} L${x + 21} ${g - 1.5} Z" fill="${o.col ?? CLEAR}"/>`; }
  s += `<path d="M${x - 5} ${g - 50} V${g - 32} L${x - 22} ${g - 3} Q${x - 23} ${g} ${x - 19} ${g} H${x + 19} Q${x + 23} ${g} ${x + 22} ${g - 3} L${x + 5} ${g - 32} V${g - 50}" ${GL}/><line x1="${x - 6.5}" y1="${g - 50}" x2="${x + 6.5}" y2="${g - 50}" stroke="#6E8796" stroke-width="1.5"/>`;
  if (o.cork) s += `<path d="M${x - 6} ${g - 56} h12 l-1.5 9 h-9 Z" fill="#C49A6C" stroke="${WOODD}"/><line x1="${x}" y1="${g - 56}" x2="${x}" y2="${g - 47}" stroke="${WOODD}" stroke-width="1.2"/>`;
  return s;
}
/** Round-bodied flask; flat sets a flat bottom. */
function roundFlask(x: number, g: number, o: { flat?: boolean; col?: string; level?: number; r?: number; neck?: number } = {}) {
  const r = o.r ?? 18, cy = g - r, n = o.neck ?? 20, dy = Math.sqrt(r * r - 16), top = cy - dy - n;
  let s = '';
  if (o.level) s += `<clipPath id="rf${x}_${g}"><circle cx="${x}" cy="${cy}" r="${r - 1}"/></clipPath><rect x="${x - r}" y="${cy + r - 2 * r * o.level}" width="${2 * r}" height="${2 * r}" fill="${o.col ?? CLEAR}" clip-path="url(#rf${x}_${g})"/>`;
  if (o.flat) { const fy = r - 8, fx = Math.sqrt(r * r - fy * fy); s += `<path d="M${x - 4} ${top} V${cy - dy} A${r} ${r} 0 0 0 ${x - fx} ${cy + fy} H${x + fx} A${r} ${r} 0 0 0 ${x + 4} ${cy - dy} V${top}" ${GL}/>`; }
  else s += `<path d="M${x - 4} ${top} V${cy - dy} A${r} ${r} 0 1 0 ${x + 4} ${cy - dy} V${top}" ${GL}/>`;
  return s + `<line x1="${x - 5.5}" y1="${top}" x2="${x + 5.5}" y2="${top}" stroke="#6E8796" stroke-width="1.5"/>`;
}
function vflask(x: number, g: number) {
  const r = 15, cy = g - r, dy = Math.sqrt(r * r - 9);
  return `<path d="M${x - 3} ${g - 56} V${cy - dy} A${r} ${r} 0 1 0 ${x + 3} ${cy - dy} V${g - 56}" ${GL}/><line x1="${x - 5}" y1="${g - 44}" x2="${x + 5}" y2="${g - 44}" stroke="#24363F" stroke-width="1.3"/><rect x="${x - 4}" y="${g - 60}" width="8" height="5" rx="1.5" fill="#2B3E48"/>`;
}
function mcyl(x: number, g: number) {
  let s = `<path d="M${x - 7} ${g - 52} l-2 -2 M${x - 7} ${g - 52} V${g - 6} H${x + 7} V${g - 52}" ${GL}/><path d="M${x - 14} ${g} h28 l-3 -6 h-22 Z" fill="${STEEL}" stroke="#6E8796"/>`;
  for (let i = 0; i < 9; i++) s += `<line x1="${x - 7}" y1="${g - 12 - i * 4.6}" x2="${x - (i % 2 ? 3 : 1)}" y2="${g - 12 - i * 4.6}" stroke="#24363F" stroke-width=".8"/>`;
  return s;
}
const funnelArt = (x: number, g: number, paper = false) => `<path d="M${x - 18} ${g - 50} H${x + 18} L${x + 3} ${g - 28} V${g - 4} H${x - 3} V${g - 28} Z" ${GL}/>` + (paper ? `<path d="M${x - 15} ${g - 49} H${x + 15} L${x} ${g - 30} Z" fill="#FFFFFF" stroke="#B7C3C8"/><line x1="${x}" y1="${g - 49}" x2="${x}" y2="${g - 30}" stroke="#D4DBDE"/>` : '');
const watchGlass = (x: number, g: number) => `<path d="M${x - 26} ${g - 12} Q${x} ${g + 6} ${x + 26} ${g - 12}" fill="#EAF4F8" fill-opacity=".7" stroke="#6E8796" stroke-width="1.5"/>`;
const glassRod = (x: number, g: number) => `<line x1="${x - 24}" y1="${g - 4}" x2="${x + 24}" y2="${g - 52}" stroke="#9FC0CC" stroke-width="4" stroke-linecap="round"/><line x1="${x - 24}" y1="${g - 4}" x2="${x + 24}" y2="${g - 52}" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>`;
const dropper = (x: number, g: number) => `<path d="M${x - 2.5} ${g - 2} L${x - 3.5} ${g - 38} H${x + 3.5} L${x + 2.5} ${g - 2} Z" ${GL}/><rect x="${x - 6}" y="${g - 56}" width="12" height="20" rx="6" fill="#D64545"/>`;
const slideArt = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 18}" width="68" height="14" rx="1.5" ${GL}/><rect x="${x - 34}" y="${g - 18}" width="14" height="14" fill="#F2F5F6" stroke="#6E8796" stroke-width="1"/>`;
const coverSlip = (x: number, g: number) => `<rect x="${x - 12}" y="${g - 16}" width="24" height="12" ${GL}/><rect x="${x + 2}" y="${g - 30}" width="18" height="10" fill="#EAF4F8" fill-opacity=".6" stroke="#8FA7B2" transform="rotate(-12 ${x + 11} ${g - 25})"/>`;
function thistle(x: number, g: number) {
  return `<path d="M${x - 11} ${g - 56} H${x + 11} L${x + 4} ${g - 47} H${x - 4} Z" ${GL}/><ellipse cx="${x}" cy="${g - 42}" rx="4.5" ry="5.5" ${GL}/><rect x="${x - 1.6}" y="${g - 37}" width="3.2" height="35" ${GL}/>`;
}
const glassPath = (d: string) => `<path d="${d}" fill="none" stroke="#9FC0CC" stroke-width="4" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linejoin="round"/>`;
const gasJar = (x: number, g: number, lid = false) => `<rect x="${x - 7}" y="${g - 46}" width="14" height="44" ${GL}/><rect x="${x - 9}" y="${g - 4}" width="18" height="4" rx="1" fill="${STEEL}"/><rect x="${x - 9}" y="${g - 48}" width="18" height="3" rx="1" ${GL}/>` + (lid ? `<rect x="${x - 10}" y="${g - 52}" width="20" height="3" fill="#D6E3E8" stroke="#6E8796" stroke-width="1"/>` : '');

/* ---------- heating and handling ---------- */
function burner(x: number, g: number, flame = true) {
  let s = `<rect x="${x - 15}" y="${g - 5}" width="30" height="5" rx="2" fill="#3A4C56"/><rect x="${x - 3.5}" y="${g - 40}" width="7" height="35" fill="${STEEL}" stroke="#6E8796"/><rect x="${x - 5}" y="${g - 17}" width="10" height="6" rx="1" fill="#7E949D"/><rect x="${x + 3}" y="${g - 10}" width="12" height="3" fill="#7E949D"/>`;
  if (flame) s += `<path d="M${x} ${g - 58} C${x + 7} ${g - 51} ${x + 5} ${g - 43} ${x} ${g - 41} C${x - 5} ${g - 43} ${x - 7} ${g - 51} ${x} ${g - 58} Z" fill="#6FA8F0" opacity=".85"/><path d="M${x} ${g - 50} C${x + 3} ${g - 46} ${x + 2} ${g - 43} ${x} ${g - 42} C${x - 2} ${g - 43} ${x - 3} ${g - 46} ${x} ${g - 50} Z" fill="#CFE3FF"/>`;
  return s;
}
function tripod(x: number, g: number, top = 34) {
  return `<path d="M${x - 19} ${g} L${x - 13} ${g - top} M${x + 19} ${g} L${x + 13} ${g - top} M${x + 2} ${g - 3} L${x} ${g - top}" stroke="#3A4C56" stroke-width="2.6"/><ellipse cx="${x}" cy="${g - top}" rx="15" ry="3" fill="none" stroke="#3A4C56" stroke-width="2.4"/>` +
    `<rect x="${x - 19}" y="${g - top - 6}" width="38" height="4" fill="#9AA5AA"/><path d="M${x - 17} ${g - top - 6} v4 M${x - 11} ${g - top - 6} v4 M${x - 5} ${g - top - 6} v4 M${x + 1} ${g - top - 6} v4 M${x + 7} ${g - top - 6} v4 M${x + 13} ${g - top - 6} v4" stroke="#6E7A80" stroke-width=".7"/><ellipse cx="${x}" cy="${g - top - 4}" rx="7" ry="1.8" fill="#F2F2F2"/>`;
}
const holder = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 26}" width="40" height="8" rx="3" fill="${WOOD}" stroke="${WOODD}"/><path d="M${x + 6} ${g - 22} H${x + 20} M${x + 20} ${g - 30} v16 a6 6 0 0 0 12 0 v-16" stroke="#7E949D" stroke-width="2.4" fill="none"/>`;
function rack(x: number, g: number, n = 0) {
  let s = '';
  if (n) s += Array.from({ length: n }, (_, i) => tube(x - 24 + i * 16, g - 6, { h: 48, w: 10 })).join('');
  s += `<rect x="${x - 38}" y="${g - 30}" width="76" height="7" rx="2" fill="${WOOD}" stroke="${WOODD}"/><rect x="${x - 38}" y="${g - 6}" width="76" height="6" rx="2" fill="${WOOD}" stroke="${WOODD}"/><rect x="${x - 38}" y="${g - 30}" width="5" height="30" fill="${WOODD}"/><rect x="${x + 33}" y="${g - 30}" width="5" height="30" fill="${WOODD}"/>`;
  if (!n) s += [-24, -8, 8, 24].map((d) => `<ellipse cx="${x + d}" cy="${g - 26.5}" rx="5" ry="2" fill="${WOODD}"/>`).join('');
  return s;
}
const splint = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 22}" width="68" height="4" rx="1.5" fill="#E2C48C" stroke="${WOODD}" stroke-width=".8" transform="rotate(-18 ${x} ${g - 20})"/>`;
const spatula = (x: number, g: number) => `<g transform="rotate(-25 ${x} ${g - 24})"><rect x="${x - 32}" y="${g - 26}" width="64" height="3" fill="${STEEL}" stroke="#6E8796" stroke-width=".6"/><rect x="${x - 38}" y="${g - 28}" width="10" height="7" rx="3" fill="#C9D3D7" stroke="#6E8796" stroke-width=".8"/><rect x="${x + 28}" y="${g - 27.5}" width="9" height="6" rx="1" fill="#C9D3D7" stroke="#6E8796" stroke-width=".8"/></g>`;
const tongs = (x: number, g: number) => `<path d="M${x - 14} ${g - 56} L${x + 2} ${g - 16} Q${x + 4} ${g - 8} ${x - 3} ${g - 3} M${x + 14} ${g - 56} L${x - 2} ${g - 16} Q${x - 4} ${g - 8} ${x + 3} ${g - 3}" stroke="${STEEL}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${g - 20}" r="2.4" fill="#6E8796"/>`;
const forceps = (x: number, g: number) => `<path d="M${x - 30} ${g - 30} L${x + 30} ${g - 18} M${x - 30} ${g - 30} L${x + 30} ${g - 26}" stroke="${STEEL}" stroke-width="3" stroke-linecap="round"/><path d="M${x - 33} ${g - 31} a3 3 0 0 0 0 4" stroke="${STEEL}" stroke-width="3" fill="none"/>`;
const knife = (x: number, g: number) => `<path d="M${x - 6} ${g - 30} H${x + 34} Q${x + 30} ${g - 22} ${x - 6} ${g - 22} Z" fill="#D8E0E3" stroke="#6E8796"/><rect x="${x - 34}" y="${g - 31}" width="28" height="10" rx="3" fill="#3A2A20"/>`;
const scalpel = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 29}" width="50" height="5" rx="2" fill="#C9D3D7" stroke="#6E8796"/><path d="M${x + 16} ${g - 29} h8 q10 2 12 7 h-20 Z" fill="#E4EAEC" stroke="#6E8796"/>`;
const tile = (x: number, g: number) => `<path d="M${x - 30} ${g - 4} L${x - 18} ${g - 20} H${x + 30} L${x + 18} ${g - 4} Z" fill="#FFFFFF" stroke="#9FB3BB"/><path d="M${x - 30} ${g - 4} v4 H${x + 18} l12 -16 v-4" fill="#E3EAED" stroke="#9FB3BB"/>`;
const spoon = (x: number, g: number) => `<line x1="${x - 34}" y1="${g - 10}" x2="${x + 6}" y2="${g - 24}" stroke="${STEEL}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="${x + 18}" cy="${g - 28}" rx="13" ry="7" fill="#C9D3D7" stroke="#6E8796" transform="rotate(-20 ${x + 18} ${g - 28})"/>`;
const handLens = (x: number, g: number) => `<line x1="${x + 8}" y1="${g - 18}" x2="${x + 30}" y2="${g - 2}" stroke="#2B2B2B" stroke-width="6" stroke-linecap="round"/><circle cx="${x - 6}" cy="${g - 32}" r="18" fill="#D6ECF5" fill-opacity=".7" stroke="${DARK}" stroke-width="3.5"/><path d="M${x - 16} ${g - 38} q4 -8 12 -8" stroke="#fff" stroke-width="2" fill="none"/>`;
function microscope(x: number, g: number) {
  return `<path d="M${x - 22} ${g} h40 l-4 -7 h-32 Z" fill="${DARK}"/><path d="M${x + 12} ${g - 7} C${x + 18} ${g - 24} ${x + 16} ${g - 40} ${x + 4} ${g - 47}" stroke="${DARK}" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<rect x="${x - 20}" y="${g - 24}" width="30" height="4" fill="#3A4C56"/><rect x="${x - 15}" y="${g - 27}" width="18" height="3" fill="#D6ECF5" stroke="#8FA7B2" stroke-width=".6"/><ellipse cx="${x - 5}" cy="${g - 13}" rx="5" ry="2.2" fill="#D9E3E6" stroke="#6E8796"/>` +
    `<rect x="${x - 9}" y="${g - 50}" width="10" height="20" rx="1" fill="#E7ECEE" stroke="${DARK}" stroke-width="1.4"/><rect x="${x - 7}" y="${g - 57}" width="6" height="7" fill="${DARK}"/><rect x="${x - 6}" y="${g - 30}" width="4" height="4" fill="${STEEL}"/><circle cx="${x + 13}" cy="${g - 30}" r="4.5" fill="#3A4C56" stroke="#fff" stroke-width="1"/>`;
}
const lidArt = (x: number, g: number) => `<path d="M${x - 26} ${g - 14} v6 a26 7 0 0 0 52 0 v-6" fill="#AFB9BE" stroke="#6E8796"/><ellipse cx="${x}" cy="${g - 14}" rx="26" ry="7" fill="#C9D2D6" stroke="#6E8796"/>`;
const potSand = (x: number, g: number) => `<path d="M${x - 24} ${g - 40} h48 l-6 40 h-36 Z" fill="#B5643A" stroke="#8A4A2A"/><rect x="${x - 26}" y="${g - 44}" width="52" height="6" rx="2" fill="#C47A4E"/><ellipse cx="${x}" cy="${g - 40}" rx="22" ry="3" fill="#D9C08A"/>`;
const bag = (x: number, g: number) => `<path d="M${x - 22} ${g - 50} H${x + 22} L${x + 24} ${g - 2} H${x - 24} Z" fill="#EEF6FA" fill-opacity=".55" stroke="#8FA7B2" stroke-width="1.4"/><path d="M${x - 14} ${g - 40} l6 18 M${x + 8} ${g - 44} l-4 20 M${x - 2} ${g - 18} l10 8" stroke="#fff" stroke-width="1.6"/><path d="M${x - 22} ${g - 50} q22 6 44 0" stroke="#8FA7B2" fill="none"/>`;
const thermometer = (x: number, g: number, frac = .45) => {
  const h = 4 + Math.max(0, Math.min(1, frac)) * 44;
  let s = `<rect x="${x - 3}" y="${g - 56}" width="6" height="50" rx="3" ${GL}/><circle cx="${x}" cy="${g - 5}" r="4.5" fill="#D64545" stroke="#6E8796"/><rect x="${x - 1}" y="${g - 5 - h}" width="2" height="${h}" fill="#D64545"/>`;
  for (let i = 0; i < 8; i++) s += `<line x1="${x + 3}" y1="${g - 14 - i * 5}" x2="${x + (i % 2 ? 5.5 : 7.5)}" y2="${g - 14 - i * 5}" stroke="#24363F" stroke-width=".7"/>`;
  return s;
};

/* ---------- electricity ---------- */
const cell = (x: number, g: number) => `<rect x="${x - 7}" y="${g - 36}" width="14" height="36" rx="2" fill="#2E6BB8" stroke="#1E3F66"/><rect x="${x - 7}" y="${g - 36}" width="14" height="10" fill="#E9B23A"/><rect x="${x - 2.5}" y="${g - 39}" width="5" height="3" fill="${STEEL}"/>${T(x, g - 28, '+', 8, '#24363F')}`;
const cells = (x: number, g: number, n: number) => Array.from({ length: n }, (_, i) => cell(x + (i - (n - 1) / 2) * 17, g)).join('');
const cellHolder = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 18}" width="68" height="16" rx="3" fill="#1F2A30"/>` + [-16, 16].map((d) => `<rect x="${x + d - 15}" y="${g - 16}" width="30" height="12" rx="2" fill="#2E6BB8"/><rect x="${x + d + 7}" y="${g - 16}" width="8" height="12" fill="#E9B23A"/>`).join('') + `<path d="M${x - 34} ${g - 10} q-10 -14 -4 -30 M${x + 34} ${g - 10} q10 -14 4 -30" stroke="#D64545" stroke-width="2" fill="none"/><path d="M${x + 34} ${g - 10} q10 -14 4 -30" stroke="#222" stroke-width="2" fill="none"/>`;
function bulbHolder(x: number, g: number) {
  return `<rect x="${x - 18}" y="${g - 6}" width="36" height="6" rx="1" fill="${WOOD}" stroke="${WOODD}"/><rect x="${x - 10}" y="${g - 14}" width="20" height="8" rx="2" fill="#1F2A30"/><circle cx="${x - 14}" cy="${g - 8}" r="2" fill="${BRASS}"/><circle cx="${x + 14}" cy="${g - 8}" r="2" fill="${BRASS}"/>` +
    `<rect x="${x - 5}" y="${g - 21}" width="10" height="7" fill="#C9D3D7" stroke="#6E8796" stroke-width=".8"/><circle cx="${x}" cy="${g - 32}" r="11" fill="#F7FBFC" fill-opacity=".8" stroke="#6E8796" stroke-width="1.4"/><path d="M${x - 3} ${g - 21} V${g - 30} l2 -3 l2 3 l2 -3 V${g - 21}" stroke="#8A6A3A" fill="none" stroke-width="1"/>`;
}
const plug = (x: number, y: number, col: string) => `<rect x="${x - 3}" y="${y - 7}" width="6" height="9" rx="1.5" fill="${col}"/><rect x="${x - 1}" y="${y + 2}" width="2" height="4" fill="${STEEL}"/>`;
const wires = (x: number, g: number) => `<path d="M${x - 30} ${g - 44} C${x - 10} ${g - 4}, ${x + 10} ${g - 56}, ${x + 30} ${g - 18}" stroke="#D64545" stroke-width="3" fill="none"/><path d="M${x - 30} ${g - 30} C${x - 6} ${g + 4}, ${x + 6} ${g - 46}, ${x + 30} ${g - 6}" stroke="#222" stroke-width="3" fill="none"/>${plug(x - 30, g - 44, '#D64545')}${plug(x + 30, g - 18, '#D64545')}${plug(x - 30, g - 30, '#222')}${plug(x + 30, g - 6, '#222')}`;
const croc = (x: number, y: number, col: string) => `<path d="M${x} ${y} l14 -4 l-2 4 l2 4 Z" fill="${STEEL}" stroke="#6E8796" stroke-width=".8"/><rect x="${x - 10}" y="${y - 4}" width="11" height="8" rx="2" fill="${col}"/>`;
const crocs = (x: number, g: number) => croc(x - 18, g - 34, '#D64545') + croc(x - 18, g - 14, '#222') + `<path d="M${x - 28} ${g - 34} q-8 6 -4 20 M${x - 28} ${g - 14} q-6 6 -2 12" stroke="#888" fill="none"/>`;
const wiresClips = (x: number, g: number) => `<path d="M${x - 26} ${g - 44} C${x - 4} ${g - 10}, ${x + 6} ${g - 50}, ${x + 22} ${g - 18}" stroke="#D64545" stroke-width="3" fill="none"/><path d="M${x - 26} ${g - 26} C${x - 2} ${g + 4}, ${x + 6} ${g - 40}, ${x + 22} ${g - 6}" stroke="#222" stroke-width="3" fill="none"/>${croc(x + 22, g - 18, '#D64545')}${croc(x + 22, g - 6, '#222')}${plug(x - 26, g - 44, '#D64545')}${plug(x - 26, g - 26, '#222')}`;
const electrodes = (x: number, g: number) => [-9, 9].map((d) => `<rect x="${x + d - 3}" y="${g - 50}" width="6" height="48" rx="1" fill="#2F3438"/><rect x="${x + d - 4}" y="${g - 54}" width="8" height="6" fill="${BRASS}"/>`).join('');
function meterArt(x: number, g: number, letter: string, frac = .7) {
  const a = (-60 + Math.max(0, Math.min(1.08, frac)) * 120) * Math.PI / 180;
  return `<rect x="${x - 24}" y="${g - 46}" width="48" height="44" rx="4" fill="#F2F2EE" stroke="${DARK}" stroke-width="1.6"/><path d="M${x - 16} ${g - 22} A17 17 0 0 1 ${x + 16} ${g - 22}" stroke="#24363F" fill="none" stroke-width="1.2"/>` +
    [-14, -7, 0, 7, 14].map((d) => `<line x1="${x + d}" y1="${g - 35 + Math.abs(d) * .55}" x2="${x + d * 1.12}" y2="${g - 38 + Math.abs(d) * .6}" stroke="#24363F" stroke-width=".8"/>`).join('') +
    `<line x1="${x}" y1="${g - 18}" x2="${(x + Math.sin(a) * 17).toFixed(1)}" y2="${(g - 18 - Math.cos(a) * 17).toFixed(1)}" stroke="#D64545" stroke-width="1.6"/><circle cx="${x}" cy="${g - 18}" r="2" fill="#24363F"/>${T(x, g - 6, letter, 11)}<circle cx="${x - 17}" cy="${g - 8}" r="3" fill="#D64545"/><circle cx="${x + 17}" cy="${g - 8}" r="3" fill="#222"/>`;
}
const switchArt = (x: number, g: number) => `<rect x="${x - 26}" y="${g - 8}" width="52" height="8" rx="2" fill="${WOOD}" stroke="${WOODD}"/><circle cx="${x - 16}" cy="${g - 10}" r="3.5" fill="${BRASS}"/><circle cx="${x + 16}" cy="${g - 10}" r="3.5" fill="${BRASS}"/><line x1="${x - 16}" y1="${g - 11}" x2="${x + 12}" y2="${g - 30}" stroke="#7E949D" stroke-width="3" stroke-linecap="round"/><circle cx="${x + 13}" cy="${g - 31}" r="3.5" fill="#222"/>`;
const resWire = (x: number, g: number) => `<rect x="${x - 44}" y="${g - 10}" width="88" height="10" rx="2" fill="${WOOD}" stroke="${WOODD}"/><circle cx="${x - 38}" cy="${g - 13}" r="3.5" fill="${BRASS}"/><circle cx="${x + 38}" cy="${g - 13}" r="3.5" fill="${BRASS}"/><line x1="${x - 38}" y1="${g - 13}" x2="${x + 38}" y2="${g - 13}" stroke="#9AA5AA" stroke-width="1.4"/>`;
const wireCoil = (x: number, g: number, col: string, w: number) => `<rect x="${x - 20}" y="${g - 50}" width="40" height="48" rx="3" fill="#F4F1EA" stroke="#B7C3C8"/>` + Array.from({ length: 7 }, (_, i) => `<path d="M${x - 20} ${g - 44 + i * 6} h40" stroke="${col}" stroke-width="${w}"/>`).join('');
function psu(x: number, g: number, text: string) {
  return `<rect x="${x - 30}" y="${g - 38}" width="60" height="36" rx="3" fill="#D9DEE0" stroke="${DARK}" stroke-width="1.4"/><rect x="${x - 24}" y="${g - 32}" width="26" height="11" rx="1.5" fill="#1E2B20"/>${T(x - 11, g - 23.5, text, 7.5, '#9FE08A')}<circle cx="${x + 15}" cy="${g - 26}" r="6" fill="#3A4C56"/><line x1="${x + 15}" y1="${g - 26}" x2="${x + 19}" y2="${g - 30}" stroke="#fff" stroke-width="1.4"/><circle cx="${x - 14}" cy="${g - 11}" r="3.5" fill="#D64545"/><circle cx="${x + 2}" cy="${g - 11}" r="3.5" fill="#222"/>${T(x - 14, g - 3.5, '+', 6)}${T(x + 2, g - 3.5, '−', 6)}`;
}
const electrolysisCell = (x: number, g: number) => beaker(x, g, { w: 44, h: 40, level: .7 }) + [-9, 9].map((d) => `<rect x="${x + d - 2.5}" y="${g - 50}" width="5" height="44" fill="#2F3438"/><rect x="${x + d - 3.5}" y="${g - 54}" width="7" height="5" fill="${BRASS}"/>`).join('') + `<path d="M${x - 9} ${g - 54} q-12 -2 -16 4 M${x + 9} ${g - 54} q12 -2 16 4" stroke="#D64545" stroke-width="1.6" fill="none"/><path d="M${x + 9} ${g - 54} q12 -2 16 4" stroke="#222" stroke-width="1.6" fill="none"/>`;

/* ---------- forces, motion and measuring ---------- */
const stopwatch = (x: number, g: number, sec = 0) => `<rect x="${x - 3}" y="${g - 54}" width="6" height="6" rx="1" fill="#7E949D"/><circle cx="${x}" cy="${g - 26}" r="22" fill="#F7F8F8" stroke="${DARK}" stroke-width="3"/>` + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${x + Math.sin(a) * 15}" y1="${g - 26 - Math.cos(a) * 15}" x2="${x + Math.sin(a) * 18}" y2="${g - 26 - Math.cos(a) * 18}" stroke="#24363F" stroke-width="1"/>`; }).join('') + `<line x1="${x}" y1="${g - 26}" x2="${(x + Math.sin(sec * Math.PI / 30) * 15).toFixed(1)}" y2="${(g - 26 - Math.cos(sec * Math.PI / 30) * 15).toFixed(1)}" stroke="#D64545" stroke-width="1.6"/><line x1="${x}" y1="${g - 26}" x2="${x + 8}" y2="${g - 22}" stroke="#24363F" stroke-width="1.6"/><rect x="${x + 14}" y="${g - 50}" width="5" height="4" rx="1" fill="#7E949D" transform="rotate(40 ${x + 16} ${g - 48})"/>`;
function springBalance(x: number, g: number, k = 1, frac = .4) {
  const py = g - 46 + Math.max(0, Math.min(1, frac)) * 30;
  let s = `<circle cx="${x}" cy="${g - 53}" r="3" fill="none" stroke="#7E949D" stroke-width="1.6"/><rect x="${x - 6}" y="${g - 50}" width="12" height="38" rx="3" fill="#E9E2C3" stroke="#8A7D4A"/>`;
  for (let i = 0; i < 7; i++) s += `<line x1="${x - 6}" y1="${g - 46 + i * 5}" x2="${x - 2}" y2="${g - 46 + i * 5}" stroke="#24363F" stroke-width=".7"/>`;
  s += `<line x1="${x - 5}" y1="${py}" x2="${x + 5}" y2="${py}" stroke="#D64545" stroke-width="1.6"/><path d="M${x} ${g - 12} V${g - 6} a3 3 0 1 1 -3 3" stroke="#7E949D" stroke-width="1.6" fill="none"/>`;
  return k === 1 ? s : scaled(s, x, g, k);
}
const trolley = (x: number, g: number) => `<rect x="${x - 28}" y="${g - 22}" width="56" height="12" rx="2" fill="#0E7C74"/><rect x="${x - 22}" y="${g - 28}" width="44" height="6" rx="2" fill="#13A193"/><circle cx="${x - 17}" cy="${g - 7}" r="7" fill="#24363F"/><circle cx="${x + 17}" cy="${g - 7}" r="7" fill="#24363F"/><circle cx="${x - 17}" cy="${g - 7}" r="2.4" fill="${STEEL}"/><circle cx="${x + 17}" cy="${g - 7}" r="2.4" fill="${STEEL}"/><path d="M${x + 28} ${g - 16} h5 a2.5 2.5 0 0 1 0 5" stroke="#7E949D" stroke-width="1.6" fill="none"/>`;
const plank = (x: number, g: number) => `<g transform="rotate(-14 ${x} ${g - 18})"><rect x="${x - 48}" y="${g - 24}" width="96" height="9" rx="1.5" fill="${WOOD}" stroke="${WOODD}"/><path d="M${x - 40} ${g - 20} h20 M${x - 6} ${g - 19} h28 M${x + 30} ${g - 21} h10" stroke="${WOODD}" stroke-width=".7"/></g><rect x="${x + 30}" y="${g - 14}" width="12" height="14" fill="${WOODD}"/>`;
const runway = (x: number, g: number) => `<rect x="${x - 48}" y="${g - 14}" width="96" height="8" rx="1.5" fill="${WOOD}" stroke="${WOODD}"/><rect x="${x - 44}" y="${g - 6}" width="4" height="6" fill="${WOODD}"/><rect x="${x + 40}" y="${g - 6}" width="4" height="6" fill="${WOODD}"/><rect x="${x + 44}" y="${g - 22}" width="4" height="8" fill="${WOODD}"/><path d="M${x - 40} ${g - 10} h80" stroke="${WOODD}" stroke-width=".7" stroke-dasharray="8 6"/>`;
function clampStand(x: number, g: number) {
  return `<rect x="${x - 22}" y="${g - 6}" width="40" height="6" rx="1" fill="${DARK}"/><rect x="${x - 2}" y="${g - 56}" width="4" height="50" fill="${STEEL}" stroke="#6E8796" stroke-width=".6"/><rect x="${x - 5}" y="${g - 42}" width="10" height="8" fill="#3A4C56"/><rect x="${x + 5}" y="${g - 40}" width="20" height="4" fill="${STEEL}"/><path d="M${x + 25} ${g - 45} h6 v14 h-6 M${x + 31} ${g - 41} h-4 M${x + 31} ${g - 35} h-4" stroke="#3A4C56" stroke-width="2" fill="none"/><circle cx="${x + 9}" cy="${g - 38}" r="2" fill="#E5B62E"/>`;
}
const metreTape = (x: number, g: number) => `<rect x="${x - 4}" y="${g - 16}" width="48" height="6" fill="#F2D24A" stroke="#B89B22" stroke-width=".8"/>` + Array.from({ length: 9 }, (_, i) => `<line x1="${x + 2 + i * 5}" y1="${g - 16}" x2="${x + 2 + i * 5}" y2="${g - (i % 2 ? 14 : 12)}" stroke="#24363F" stroke-width=".7"/>`).join('') + `<circle cx="${x - 16}" cy="${g - 20}" r="16" fill="#D64545" stroke="#8A2A2A"/><circle cx="${x - 16}" cy="${g - 20}" r="5" fill="#F2D24A"/>`;
const chalk = (x: number, g: number) => `<rect x="${x - 24}" y="${g - 20}" width="48" height="9" rx="4.5" fill="#FAFAF6" stroke="#B7C3C8" transform="rotate(-12 ${x} ${g - 16})"/>`;
const bands = (x: number, g: number) => [-20, 0, 20].map((d) => `<ellipse cx="${x + d}" cy="${g - 22}" rx="9" ry="16" fill="none" stroke="#B5651D" stroke-width="2.6"/>`).join('');
function metreRule(x: number, g: number) {
  let s = `<rect x="${x - 48}" y="${g - 16}" width="96" height="12" fill="#F1D9A0" stroke="#A88A4A"/>`;
  for (let i = 0; i <= 20; i++) s += `<line x1="${x - 46 + i * 4.6}" y1="${g - 16}" x2="${x - 46 + i * 4.6}" y2="${g - (i % 10 === 0 ? 9 : i % 5 === 0 ? 11 : 13)}" stroke="#24363F" stroke-width=".6"/>`;
  return s + T(x - 44, g - 5.5, '0', 5.5) + T(x, g - 5.5, '50', 5.5) + T(x + 44, g - 5.5, '100', 5.5);
}
const woodBlock = (x: number, g: number, hook = false) => `<path d="M${x - 24} ${g - 22} l8 -8 h34 l-8 8 Z" fill="#DDB27A" stroke="${WOODD}"/><path d="M${x + 10} ${g - 22} l8 -8 v22 l-8 8 Z" fill="#B88A55" stroke="${WOODD}"/><rect x="${x - 24}" y="${g - 22}" width="34" height="22" fill="${WOOD}" stroke="${WOODD}"/><path d="M${x - 20} ${g - 15} h24 M${x - 18} ${g - 8} h20" stroke="${WOODD}" stroke-width=".7"/>` + (hook ? `<path d="M${x - 24} ${g - 11} h-8 a4 4 0 1 1 -4 -4" stroke="#7E949D" stroke-width="2" fill="none"/>` : '');
const slotted = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => `<rect x="${x - 10}" y="${y - (i + 1) * 6}" width="20" height="5" rx="1.5" fill="${BRASS}" stroke="#8A6A1A" stroke-width=".7"/>`).join('');
const hanger = (x: number, g: number, n: number) => `<line x1="${x}" y1="${g - 54}" x2="${x}" y2="${g - 4}" stroke="#7E949D" stroke-width="2"/><path d="M${x} ${g - 54} a4 4 0 1 1 4 4" stroke="#7E949D" stroke-width="2" fill="none"/><rect x="${x - 11}" y="${g - 4}" width="22" height="4" rx="1" fill="#7E949D"/>` + slotted(x, g - 4, n);
const ring = (x: number, g: number) => `<circle cx="${x}" cy="${g - 26}" r="8" fill="none" stroke="${STEEL}" stroke-width="3"/><path d="M${x - 7} ${g - 30} L${x - 36} ${g - 46} M${x + 7} ${g - 30} L${x + 36} ${g - 46} M${x} ${g - 18} L${x} ${g - 2}" stroke="#E8E4D4" stroke-width="1.6"/><path d="M${x - 7} ${g - 30} L${x - 36} ${g - 46} M${x + 7} ${g - 30} L${x + 36} ${g - 46} M${x} ${g - 18} L${x} ${g - 2}" stroke="#8A7D4A" stroke-width=".6"/>`;
const boardPins = (x: number, g: number) => `<rect x="${x - 36}" y="${g - 52}" width="72" height="50" fill="#C99A5B" stroke="${WOODD}"/><rect x="${x - 30}" y="${g - 47}" width="60" height="40" fill="#FFFFFF" stroke="#D4DBDE"/>` + [[-26, -43], [26, -43], [-26, -11], [26, -11]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${g + dy}" r="3" fill="#D64545" stroke="#8A2A2A" stroke-width=".7"/>`).join('');
const pivot = (x: number, g: number) => `<path d="M${x - 18} ${g} L${x} ${g - 34} L${x + 18} ${g} Z" fill="#9AA5AA" stroke="#56707C"/><path d="M${x} ${g - 34} L${x + 10} ${g - 38} L${x + 26} ${g - 4} L${x + 18} ${g} Z" fill="#7E8E96" stroke="#56707C"/>`;
const stone = (x: number, g: number) => `<line x1="${x}" y1="${g - 56}" x2="${x}" y2="${g - 28}" stroke="#8A7D4A" stroke-width="1.2"/><path d="M${x - 14} ${g - 16} l4 -12 l12 -2 l9 8 l-2 12 l-12 6 l-9 -3 Z" fill="#8C8C8C" stroke="#5E5E5E"/>`;
function eureka(x: number, g: number, level = 0) {
  return (level ? `<rect x="${x - 15}" y="${g - 2 - 46 * level}" width="30" height="${46 * level}" fill="#CFE6F0"/>` : '') +
    `<path d="M${x - 16} ${g - 48} V${g - 2} H${x + 16} V${g - 48}" ${GL}/><path d="M${x + 16} ${g - 40} L${x + 34} ${g - 30}" stroke="#9FC0CC" stroke-width="4"/><path d="M${x + 16} ${g - 40} L${x + 34} ${g - 30}" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>`;
}
const balance = (x: number, g: number, text = '0.00 g') => `<path d="M${x - 30} ${g} L${x - 26} ${g - 20} H${x + 26} L${x + 30} ${g} Z" fill="#E4E9EB" stroke="${DARK}" stroke-width="1.4"/><rect x="${x - 18}" y="${g - 24}" width="36" height="4" fill="${STEEL}"/><ellipse cx="${x}" cy="${g - 25}" rx="22" ry="3.5" fill="#D2DADD" stroke="#6E8796"/><rect x="${x - 18}" y="${g - 14}" width="28" height="9" rx="1.5" fill="#1E2B20"/>${T(x - 4, g - 7.5, text, 6.5, '#9FE08A')}<circle cx="${x + 18}" cy="${g - 9}" r="2.5" fill="#D64545"/>`;
const tally = (x: number, g: number) => `<rect x="${x - 24}" y="${g - 54}" width="48" height="52" fill="#FFFFFF" stroke="#B7C3C8"/>` + [0, 1, 2].map((r) => `${T(x - 14, g - 40 + r * 14, ['RR', 'RW', 'WW'][r], 6.5)}<path d="M${x - 4} ${g - 46 + r * 14} v8 M${x} ${g - 46 + r * 14} v8 M${x + 4} ${g - 46 + r * 14} v8 M${x + 8} ${g - 46 + r * 14} v8 M${x - 6} ${g - 39 + r * 14} l16 -6" stroke="#24363F" stroke-width="1"/>`).join('');

/* ---------- light, waves, heat ---------- */
const stand = (x: number, g: number, top: number) => `<rect x="${x - 14}" y="${g - 4}" width="28" height="4" rx="1" fill="${DARK}"/><rect x="${x - 1.5}" y="${top}" width="3" height="${g - 4 - top}" fill="${STEEL}"/>`;
const mirror = (x: number, g: number, bulgeRight: boolean) => { const d = `M${x} ${g - 56} Q${x + (bulgeRight ? 14 : -14)} ${g - 38} ${x} ${g - 20}`; return stand(x, g, g - 24) + `<path d="${d}" stroke="${DARK}" stroke-width="3" fill="none" transform="translate(-3 0)"/><path d="${d}" stroke="#C9D8E0" stroke-width="3" fill="none"/>`; };
const mirrorHolder = (x: number, g: number) => stand(x, g, g - 36) + `<path d="M${x - 8} ${g - 50} v14 h16 v-14" stroke="#3A4C56" stroke-width="3" fill="none"/>`;
const lensHolder = (x: number, g: number) => stand(x, g, g - 30) + `<circle cx="${x}" cy="${g - 42}" r="12" fill="none" stroke="#3A4C56" stroke-width="3"/>`;
const convexLens = (x: number, g: number) => stand(x, g, g - 22) + `<path d="M${x} ${g - 56} Q${x + 12} ${g - 39} ${x} ${g - 22} Q${x - 12} ${g - 39} ${x} ${g - 56} Z" fill="#CFE6F2" fill-opacity=".85" stroke="#6E8796" stroke-width="1.4"/>`;
const concaveLens = (x: number, g: number) => stand(x, g, g - 22) + `<path d="M${x - 7} ${g - 56} H${x + 7} Q${x + 1} ${g - 39} ${x + 7} ${g - 22} H${x - 7} Q${x - 1} ${g - 39} ${x - 7} ${g - 56} Z" fill="#CFE6F2" fill-opacity=".85" stroke="#6E8796" stroke-width="1.4"/>`;
const screenArt = (x: number, g: number) => `<rect x="${x - 24}" y="${g - 54}" width="48" height="44" fill="#FFFFFF" stroke="#7E949D" stroke-width="1.4"/><rect x="${x - 2}" y="${g - 10}" width="4" height="6" fill="${STEEL}"/><rect x="${x - 16}" y="${g - 4}" width="32" height="4" fill="${DARK}"/>`;
const candle = (x: number, g: number) => `<rect x="${x - 14}" y="${g - 4}" width="28" height="4" rx="1" fill="${STEEL}"/><rect x="${x - 6}" y="${g - 38}" width="12" height="34" fill="#FBF6E6" stroke="#C9BFA0"/><line x1="${x}" y1="${g - 38}" x2="${x}" y2="${g - 42}" stroke="#333" stroke-width="1"/><path d="M${x} ${g - 56} C${x + 6} ${g - 49} ${x + 4} ${g - 43} ${x} ${g - 42} C${x - 4} ${g - 43} ${x - 6} ${g - 49} ${x} ${g - 56} Z" fill="#F2A33A"/><path d="M${x} ${g - 50} c2 3 2 6 0 7 c-2 -1 -2 -4 0 -7 Z" fill="#FFE08A"/>`;
const slinky = (x: number, g: number) => Array.from({ length: 16 }, (_, i) => `<ellipse cx="${x - 42 + i * 5.6}" cy="${g - 22}" rx="4" ry="14" fill="none" stroke="#9AA5AA" stroke-width="1.6"/>`).join('');
const cork = (x: number, g: number) => `<path d="M${x - 12} ${g - 22} v16 a12 4 0 0 0 24 0 v-16" fill="#C49A6C" stroke="${WOODD}"/><ellipse cx="${x}" cy="${g - 22}" rx="12" ry="4" fill="#D9B385" stroke="${WOODD}"/><circle cx="${x - 4}" cy="${g - 22}" r=".9" fill="${WOODD}"/><circle cx="${x + 4}" cy="${g - 21}" r=".9" fill="${WOODD}"/>`;
const trough = (x: number, g: number, water = true) => (water ? `<rect x="${x - 38}" y="${g - 20}" width="76" height="18" fill="${CLEAR}"/><path d="M${x - 34} ${g - 20} q6 -3 12 0 t12 0 t12 0 t12 0 t12 0" stroke="#9FC6D6" fill="none"/>` : '') + `<path d="M${x - 40} ${g - 30} V${g - 3} Q${x - 40} ${g} ${x - 37} ${g} H${x + 37} Q${x + 40} ${g} ${x + 40} ${g - 3} V${g - 30}" ${GL}/>`;
const rippleTray = (x: number, g: number) => `<path d="M${x - 44} ${g - 4} L${x - 30} ${g - 26} H${x + 44} L${x + 30} ${g - 4} Z" fill="${CLEAR}" stroke="#6E8796" stroke-width="1.4"/>` + [6, 12, 18].map((r) => `<ellipse cx="${x}" cy="${g - 15}" rx="${r * 1.6}" ry="${r * .45}" fill="none" stroke="#fff" stroke-width="1.2"/>`).join('') + `<path d="M${x - 44} ${g - 4} v4 H${x + 30} l14 -22 v-4" fill="#9AA5AA" stroke="#6E8796"/>`;
function ballRing(x: number, g: number) {
  return `<line x1="${x - 26}" y1="${g - 30}" x2="${x - 26}" y2="${g - 2}" stroke="${WOODD}" stroke-width="4"/><line x1="${x - 26}" y1="${g - 30}" x2="${x - 26}" y2="${g - 42}" stroke="${STEEL}" stroke-width="2"/><circle cx="${x - 26}" cy="${g - 46}" r="8" fill="none" stroke="${STEEL}" stroke-width="3"/>` +
    `<line x1="${x + 22}" y1="${g - 4}" x2="${x + 22}" y2="${g - 30}" stroke="${WOODD}" stroke-width="4"/><line x1="${x + 22}" y1="${g - 30}" x2="${x + 22}" y2="${g - 40}" stroke="${STEEL}" stroke-width="1.6"/><circle cx="${x + 22}" cy="${g - 46}" r="7" fill="#AEB8BC" stroke="#6E8796"/><circle cx="${x + 20}" cy="${g - 48}" r="2" fill="#fff" opacity=".6"/>`;
}
const flaskNarrow = (x: number, g: number, col?: string, level = 0) => roundFlask(x, g, { r: 17, neck: 8, col, level }) + `<rect x="${x - 5.5}" y="${g - 46}" width="11" height="7" rx="1" fill="#B5643A"/><rect x="${x - 1.2}" y="${g - 60}" width="2.4" height="44" fill="#EAF4F8" stroke="#6E8796" stroke-width=".8"/>` + (col && level ? `<rect x="${x - .8}" y="${g - 40}" width="1.6" height="22" fill="${col}"/>` : '');
const polyCups = (x: number, g: number) => [-12, 12].map((d) => `<path d="M${x + d - 13} ${g - 44} H${x + d + 13} L${x + d + 9} ${g} H${x + d - 9} Z" fill="#FAFAF6" stroke="#B7C3C8"/><path d="M${x + d - 12} ${g - 40} H${x + d + 12}" stroke="#E3E6E2"/>`).join('');
const evapDish = (x: number, g: number) => `<path d="M${x - 30} ${g - 22} Q${x - 28} ${g} ${x} ${g} Q${x + 28} ${g} ${x + 30} ${g - 22} Z" fill="#F4F1EA" stroke="#8C8577"/><path d="M${x - 30} ${g - 22} l-5 -3" stroke="#8C8577" stroke-width="1.5"/><ellipse cx="${x}" cy="${g - 22}" rx="30" ry="3" fill="#FFFFFF" stroke="#8C8577"/>`;
function distillation(x: number, g: number) {
  return roundFlask(x - 32, g - 4, { r: 12, neck: 10, col: '#3A3A7A', level: .45 }) + `<rect x="${x - 38}" y="${g - 4}" width="12" height="4" fill="${DARK}"/>` +
    `<path d="M${x - 32} ${g - 40} V${g - 44} H${x - 22} L${x + 26} ${g - 18}" stroke="#9FC0CC" stroke-width="3" fill="none"/><line x1="${x - 16}" y1="${g - 41}" x2="${x + 20}" y2="${g - 22}" stroke="#CFE6F2" stroke-width="10" stroke-linecap="round" opacity=".9"/><line x1="${x - 16}" y1="${g - 41}" x2="${x + 20}" y2="${g - 22}" stroke="#9FC0CC" stroke-width="2.4"/>` +
    `<rect x="${x - 34}" y="${g - 54}" width="3" height="14" fill="#EAF4F8" stroke="#6E8796" stroke-width=".7"/>` + scaled(conical(x + 34, g, { level: .2 }), x + 34, g, .62);
}
const chromJar = (x: number, g: number) => `<rect x="${x - 15}" y="${g - 4 - 10}" width="30" height="10" fill="${CLEAR}"/><rect x="${x - 7}" y="${g - 48}" width="14" height="44" fill="#FFFFFF" stroke="#B7C3C8"/><line x1="${x - 7}" y1="${g - 16}" x2="${x + 7}" y2="${g - 16}" stroke="#56707C" stroke-dasharray="1.5 1.5"/><circle cx="${x}" cy="${g - 16}" r="2.2" fill="#3A3A7A"/><rect x="${x - 16}" y="${g - 50}" width="32" height="48" rx="2" ${GL}/><rect x="${x - 18}" y="${g - 54}" width="36" height="4" rx="1" fill="#D6E3E8" stroke="#6E8796" stroke-width="1"/>`;
const pencil = (x: number, g: number) => `<g transform="rotate(-15 ${x} ${g - 20})"><rect x="${x - 36}" y="${g - 24}" width="56" height="8" fill="#F2C230" stroke="#B08A18"/><rect x="${x - 42}" y="${g - 24}" width="6" height="8" fill="#E79AA0" stroke="#B06A70"/><path d="M${x + 20} ${g - 24} L${x + 34} ${g - 20} L${x + 20} ${g - 16} Z" fill="#F1D9A0" stroke="#A88A4A"/><path d="M${x + 30} ${g - 21} L${x + 34} ${g - 20} L${x + 30} ${g - 19} Z" fill="#333"/></g>`;
const crossPaper = (x: number, g: number) => `<path d="M${x - 30} ${g - 4} L${x - 20} ${g - 24} H${x + 30} L${x + 20} ${g - 4} Z" fill="#FFFFFF" stroke="#B7C3C8"/><path d="M${x - 8} ${g - 20} l16 12 M${x + 8} ${g - 20} l-16 12" stroke="#111" stroke-width="2.4"/>`;
const waterBath = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 34}" width="68" height="32" rx="3" fill="#D9DEE0" stroke="${DARK}" stroke-width="1.4"/><rect x="${x - 30}" y="${g - 32}" width="44" height="8" fill="${CLEAR}"/>` + tubes(x - 8, g - 18, 3, { h: 34, w: 8 }) + `<rect x="${x + 16}" y="${g - 28}" width="14" height="8" rx="1" fill="#1E2B20"/>${T(x + 23, g - 22, '40°', 5.5, '#9FE08A')}<circle cx="${x + 23}" cy="${g - 11}" r="4" fill="#3A4C56"/>`;
const blackPaper = (x: number, g: number) => `<rect x="${x - 28}" y="${g - 44}" width="40" height="40" fill="#151515" transform="rotate(-6 ${x - 8} ${g - 24})"/>` + [0, 14].map((d) => `<path d="M${x + 20 + d * .3} ${g - 40 + d} h10 a3 3 0 0 1 0 6 h-12 a2 2 0 0 1 0 -4 h10" stroke="${STEEL}" stroke-width="1.4" fill="none"/>`).join('');
const sandpaper = (x: number, g: number) => `<rect x="${x - 30}" y="${g - 46}" width="56" height="40" fill="#C9A86A" stroke="#8A6A3A" transform="rotate(8 ${x} ${g - 26})"/>` + Array.from({ length: 30 }, (_, i) => `<circle cx="${x - 24 + ((i * 37) % 100) / 2}" cy="${g - 42 + ((i * 53) % 100) / 2.9}" r=".9" fill="#8A6A3A"/>`).join('');
const dampLitmus = (x: number, g: number) => `<rect x="${x - 6}" y="${g - 52}" width="12" height="48" fill="#5B8FD6" stroke="#3A68A8"/><path d="M${x + 14} ${g - 30} c-3 5 -3 8 0 8 c3 0 3 -3 0 -8 Z" fill="#BFE0EE" stroke="#7FA7B8" stroke-width=".8"/><path d="M${x - 2} ${g - 20} c-2 3 -2 5 0 5 c2 0 2 -2 0 -5 Z" fill="#BFE0EE"/>`;
const copperPlate = (x: number, g: number) => `<rect x="${x - 14}" y="${g - 52}" width="28" height="48" fill="#C8743A" stroke="#8A4A1A"/><path d="M${x - 10} ${g - 48} l8 40" stroke="#E8A06A" stroke-width="2" opacity=".7"/>`;
const key = (x: number, g: number, col = '#8C969B') => `<circle cx="${x - 22}" cy="${g - 22}" r="11" fill="${col}" stroke="#55606A"/><circle cx="${x - 22}" cy="${g - 22}" r="4" fill="#F4F7F8"/><rect x="${x - 12}" y="${g - 25}" width="36" height="6" fill="${col}" stroke="#55606A"/><path d="M${x + 12} ${g - 19} v6 h4 v-3 h4 v5 h4 v-8" fill="${col}" stroke="#55606A"/>`;
const nail = (x: number, g: number, rot = -20) => `<g transform="rotate(${rot} ${x} ${g - 22})"><rect x="${x - 24}" y="${g - 26}" width="6" height="9" fill="#7E888D"/><path d="M${x - 18} ${g - 24} H${x + 18} L${x + 26} ${g - 21.5} L${x + 18} ${g - 19} H${x - 18} Z" fill="#9AA3A8" stroke="#5E676C" stroke-width=".7"/></g>`;
const nails = (x: number, g: number, n: number) => Array.from({ length: n }, (_, i) => nail(x, g + 8 - i * 9, -6)).join('');
const barMagnet = (x: number, g: number) => `<rect x="${x - 36}" y="${g - 26}" width="36" height="14" fill="#D64545"/><rect x="${x}" y="${g - 26}" width="36" height="14" fill="#3A68C8"/>${T(x - 18, g - 16, 'N', 9, '#fff')}${T(x + 18, g - 16, 'S', 9, '#fff')}`;
const horseshoe = (x: number, g: number) => `<path d="M${x - 20} ${g - 6} V${g - 34} A20 20 0 0 1 ${x + 20} ${g - 34} V${g - 6}" stroke="#D64545" stroke-width="12" fill="none"/><rect x="${x - 26}" y="${g - 12}" width="12" height="10" fill="${STEEL}"/><rect x="${x + 14}" y="${g - 12}" width="12" height="10" fill="${STEEL}"/>${T(x - 20, g - 14, 'N', 8, '#fff')}${T(x + 20, g - 14, 'S', 8, '#fff')}`;
const rails = (x: number, g: number, col = COPPER) => `<path d="M${x - 40} ${g - 4} L${x - 20} ${g - 44}" stroke="${col}" stroke-width="4" stroke-linecap="round"/><path d="M${x + 4} ${g - 4} L${x + 24} ${g - 44}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`;
const copperRod = (x: number, g: number) => `<rect x="${x - 40}" y="${g - 22}" width="80" height="5" rx="2.5" fill="${COPPER}" stroke="#8A4A1A" stroke-width=".7"/><line x1="${x - 38}" y1="${g - 21}" x2="${x + 38}" y2="${g - 21}" stroke="#E8A06A" stroke-width="1"/>`;

/* ---------- chemicals and specimens ---------- */
/** Reagent bottle holding a liquid. */
function bottle(x: number, g: number, col: string, label: string, amber = false) {
  const body = amber ? '#7A4B22' : '#EAF2F5';
  return `<rect x="${x - 15}" y="${g - 44}" width="30" height="44" rx="6" fill="${body}" stroke="#536873" stroke-width="1.4"/><rect x="${x - 13}" y="${g - 28}" width="26" height="26" rx="4" fill="${amber ? '#4A2810' : col}"/>` +
    `<rect x="${x - 6}" y="${g - 52}" width="12" height="9" fill="${body}" stroke="#536873" stroke-width="1.2"/><path d="M${x - 5} ${g - 52} h10 l-1 -5 h-8 Z" fill="#D6E3E8" stroke="#536873" stroke-width="1"/>` +
    (label ? `<rect x="${x - 13}" y="${g - 40}" width="26" height="11" rx="2" fill="#fff"/>${T(x, g - 32, label, 6.5, '#24363F', 23)}` : '') + `<path d="M${x - 11} ${g - 40} v36" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
}
type Solid = 'powder' | 'crystals' | 'granules' | 'pellets' | 'lumps' | 'curls' | 'filings';
/** Wide-mouthed jar holding a solid. */
function jar(x: number, g: number, col: string, kind: Solid, label: string, col2?: string) {
  let fill = '';
  const pts = (n: number, f: (i: number, px: number, py: number) => string) => Array.from({ length: n }, (_, i) => f(i, x - 12 + ((i * 37) % 100) / 100 * 24, g - 5 - ((i * 53) % 100) / 100 * 14)).join('');
  if (kind === 'powder') fill = `<path d="M${x - 14} ${g - 2} Q${x} ${g - 26} ${x + 14} ${g - 2} Z" fill="${col}"/>` + (col2 ? pts(14, (_, a, b) => `<circle cx="${a}" cy="${b + 4}" r="1.2" fill="${col2}"/>`) : '');
  else if (kind === 'crystals') fill = pts(14, (i, a, b) => `<rect x="${a - 2.5}" y="${b - 2.5}" width="5" height="5" fill="${col}" stroke="#ffffff" stroke-opacity=".6" stroke-width=".6" transform="rotate(${i * 23} ${a} ${b})"/>`);
  else if (kind === 'granules') fill = pts(16, (_, a, b) => `<circle cx="${a}" cy="${b}" r="2.4" fill="${col}" stroke="#00000022" stroke-width=".6"/>`);
  else if (kind === 'pellets') fill = pts(14, (i, a, b) => `<ellipse cx="${a}" cy="${b}" rx="3.2" ry="2" fill="${col}" stroke="#B7C3C8" stroke-width=".6" transform="rotate(${i * 31} ${a} ${b})"/>`);
  else if (kind === 'lumps') fill = pts(9, (i, a, b) => `<path d="M${a - 4} ${b + 2} l2 -5 l5 -1 l2 4 l-3 4 Z" fill="${col}" stroke="#00000033" stroke-width=".6" transform="rotate(${i * 40} ${a} ${b})"/>`);
  else if (kind === 'curls') fill = pts(9, (i, a, b) => `<path d="M${a - 4} ${b} q2 -5 4 0 t4 0" fill="none" stroke="${col}" stroke-width="1.8" transform="rotate(${i * 40} ${a} ${b})"/>`);
  else fill = `<path d="M${x - 14} ${g - 2} Q${x} ${g - 22} ${x + 14} ${g - 2} Z" fill="${col}"/>` + pts(18, (i, a, b) => `<line x1="${a}" y1="${b + 3}" x2="${a + 2}" y2="${b}" stroke="#555" stroke-width=".8"/>`);
  return `<rect x="${x - 16}" y="${g - 40}" width="32" height="40" rx="4" ${GL}/>${fill}<rect x="${x - 17}" y="${g - 47}" width="34" height="7" rx="2" fill="#3A4C56"/>` + (label ? `<rect x="${x - 13}" y="${g - 36}" width="26" height="10" rx="2" fill="#fff" fill-opacity=".9"/>${T(x, g - 28.5, label, 6.3, '#24363F', 23)}` : '');
}
const washBottle = (x: number, g: number) => `<path d="M${x - 14} ${g} V${g - 38} Q${x} ${g - 46} ${x + 14} ${g - 38} V${g} Z" fill="#F2F7F9" stroke="#536873" stroke-width="1.4"/><rect x="${x - 13}" y="${g - 24}" width="26" height="22" fill="${CLEAR}"/><path d="M${x} ${g - 44} V${g - 50} L${x + 20} ${g - 58}" fill="none" stroke="#536873" stroke-width="3"/><rect x="${x - 11}" y="${g - 34}" width="22" height="9" rx="2" fill="#fff"/>${T(x, g - 27.5, 'H₂O', 6.3)}`;
const litmus = (x: number, g: number, cols: string[]) => cols.map((c, i) => `<rect x="${x - 6 - (cols.length - 1) * 8 + i * 16}" y="${g - 50}" width="12" height="46" fill="${c}" stroke="#00000033"/>`).join('') + `<rect x="${x - 22}" y="${g - 4}" width="44" height="4" rx="1" fill="#F4F1EA" stroke="#B7C3C8"/>`;
const leafShape = (x: number, g: number, col: string, k = 1) => scaled(`<path d="M${x - 30} ${g - 26} q30 -28 60 0 q-30 28 -60 0 Z" fill="${col}" stroke="#2F5F27" stroke-width="1.2"/><line x1="${x - 30}" y1="${g - 26}" x2="${x + 30}" y2="${g - 26}" stroke="#2F5F27" stroke-width="1"/><path d="M${x - 10} ${g - 26} l8 -8 M${x + 6} ${g - 26} l8 -8 M${x - 10} ${g - 26} l8 8 M${x + 6} ${g - 26} l8 8" stroke="#2F5F27" stroke-width=".7"/>`, x, g - 26, k);
const dish = (x: number, g: number, inner: string) => `<path d="M${x - 30} ${g - 10} Q${x} ${g + 6} ${x + 30} ${g - 10}" fill="#EAF4F8" fill-opacity=".7" stroke="#6E8796" stroke-width="1.4"/>${inner}`;
const pieces = (x: number, g: number, col: string, edge: string, n = 7, sz = 7) => Array.from({ length: n }, (_, i) => `<rect x="${x - 20 + (i % 4) * 11 + (i > 3 ? 5 : 0)}" y="${g - 12 - (i > 3 ? 8 : 0)}" width="${sz}" height="${sz}" rx="1.5" fill="${col}" stroke="${edge}" stroke-width=".8"/>`).join('');
const onion = (x: number, g: number) => `<path d="M${x} ${g - 52} q4 8 0 10 q22 6 20 24 q-2 18 -20 18 q-18 0 -20 -18 q-2 -18 20 -24 q-4 -2 0 -10 Z" fill="#C9845A" stroke="#8A4A2A"/><path d="M${x - 10} ${g - 30} q10 -8 20 0 M${x - 14} ${g - 20} q14 -10 28 0" stroke="#8A4A2A" fill="none" stroke-width=".8"/><path d="M${x - 6} ${g} l-2 4 M${x} ${g} v4 M${x + 6} ${g} l2 4" stroke="#C9B48A"/>`;
const tuber = (x: number, g: number) => `<ellipse cx="${x}" cy="${g - 20}" rx="30" ry="18" fill="#C9A26A" stroke="#8A6A3A"/>` + [[-14, -26], [6, -30], [16, -16], [-4, -12]].map(([a, b]) => `<path d="M${x + a - 2} ${g + b} q2 -2 4 0" stroke="#6A4A2A" stroke-width="1.2" fill="none"/>`).join('');
function bryophyllum(x: number, g: number) {
  const cy = g - 24, n = 72, pts: string[] = [], notches: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 * Math.PI, bump = 1 - .09 * Math.abs(Math.sin(t * 7));
    const px = x + Math.cos(t) * 36 * bump, py = cy + Math.sin(t) * 17 * bump;
    pts.push(`${px.toFixed(1)} ${py.toFixed(1)}`);
    if (i % 10 === 5 && Math.sin(t) < -.5) notches.push([px, py]);
  }
  let s = `<path d="M${pts.join(' L')} Z" fill="#4E9A3E" stroke="#2F5F27" stroke-width="1.2"/><line x1="${x - 34}" y1="${cy}" x2="${x + 34}" y2="${cy}" stroke="#2F5F27" stroke-width="1"/>`;
  for (const [px, py] of notches) s += `<path d="M${px} ${py} l-3 -6 M${px} ${py} l3 -6 M${px} ${py} v-7" stroke="#7CC46A" stroke-width="2.2" stroke-linecap="round"/><path d="M${px - 2} ${py + 1} l-1 3 M${px + 2} ${py + 1} l1 3" stroke="#F4F1EA" stroke-width=".8"/>`;
  return s;
}
const stemCutting = (x: number, g: number) => `<line x1="${x - 30}" y1="${g - 6}" x2="${x + 30}" y2="${g - 40}" stroke="#6A7A3A" stroke-width="4" stroke-linecap="round"/>` + [-14, 6].map((d) => `<circle cx="${x + d}" cy="${g - 23 - d * .56}" r="2.6" fill="#4E7A2E"/>`).join('') + `<ellipse cx="${x + 34}" cy="${g - 46}" rx="10" ry="5" fill="#4E9A3E" transform="rotate(-30 ${x + 34} ${g - 46})"/>`;
function hibiscus(x: number, g: number) {
  const cy = g - 28; let s = `<line x1="${x}" y1="${cy}" x2="${x - 4}" y2="${g}" stroke="#2F5F27" stroke-width="3"/>`;
  s += [0, 1, 2, 3, 4].map((i) => { const a = (i * 72 - 90) * Math.PI / 180, px = x + Math.cos(a) * 13, py = cy + Math.sin(a) * 13; return `<ellipse cx="${px}" cy="${py}" rx="13" ry="9" transform="rotate(${i * 72 - 90} ${px} ${py})" fill="#D9453F" stroke="#A82A28" stroke-width=".7"/>`; }).join('');
  return s + `<circle cx="${x}" cy="${cy}" r="5" fill="#8A1A22"/><line x1="${x}" y1="${cy}" x2="${x + 14}" y2="${cy - 24}" stroke="#F0C8C0" stroke-width="2.4"/><circle cx="${x + 15}" cy="${cy - 26}" r="2.5" fill="#B0202A"/>` + [0, 1, 2].map((i) => `<circle cx="${x + 6 + i * 3}" cy="${cy - 9 - i * 5}" r="1.6" fill="#F2C230"/>`).join('');
}
const beads = (x: number, g: number, col: string) => dish(x, g, Array.from({ length: 14 }, (_, i) => `<circle cx="${x - 18 + (i % 7) * 6}" cy="${g - 8 - Math.floor(i / 7) * 5}" r="3" fill="${col}" stroke="#8A9CA5" stroke-width=".6"/>`).join(''));
const egg = (x: number, g: number) => `<ellipse cx="${x}" cy="${g - 22}" rx="15" ry="20" fill="#F4E6CF" stroke="#B9A27A"/><path d="M${x - 7} ${g - 34} q4 -6 9 -5" stroke="#fff" stroke-width="2" fill="none"/>`;
const clay = (x: number, g: number) => `<path d="M${x - 24} ${g} q-4 -18 10 -22 q8 -10 20 -2 q14 2 12 24 Z" fill="#5E9C8C" stroke="#3A6A5E"/><path d="M${x - 8} ${g - 14} q6 -4 12 0" stroke="#3A6A5E" fill="none"/>`;
const copperWire = (x: number, g: number) => Array.from({ length: 5 }, (_, i) => `<ellipse cx="${x - 8 + i * 4}" cy="${g - 26}" rx="14" ry="20" fill="none" stroke="${COPPER}" stroke-width="1.8"/>`).join('') + `<path d="M${x + 10} ${g - 26} l24 22" stroke="${COPPER}" stroke-width="1.8"/>`;
const ribbon = (x: number, g: number) => `<path d="M${x - 30} ${g - 8} c10 -30 20 10 30 -20 s20 10 30 -22" stroke="#C9D2D6" stroke-width="5" fill="none"/><path d="M${x - 30} ${g - 8} c10 -30 20 10 30 -20 s20 10 30 -22" stroke="#7E8E96" stroke-width=".8" fill="none" transform="translate(0 2.5)"/>`;
const sodiumOil = (x: number, g: number) => `<rect x="${x - 16}" y="${g - 40}" width="32" height="40" rx="4" ${GL}/><rect x="${x - 15}" y="${g - 30}" width="30" height="28" fill="#F2DE8A" opacity=".85"/>` + [[-7, -8], [4, -10], [-1, -16]].map(([a, b]) => `<path d="M${x + a - 4} ${g + b + 2} l2 -5 l6 -1 l2 4 l-3 4 Z" fill="#B9C2C6" stroke="#6E7A80" stroke-width=".6"/>`).join('') + `<rect x="${x - 17}" y="${g - 47}" width="34" height="7" rx="2" fill="#3A4C56"/><rect x="${x - 13}" y="${g - 38}" width="26" height="8" rx="2" fill="#fff"/>${T(x, g - 32, 'Na', 6.5)}`;
const pottedPlant = (x: number, g: number) => `<path d="M${x - 16} ${g - 22} h32 l-4 22 h-24 Z" fill="#B5643A"/><rect x="${x - 18}" y="${g - 25}" width="36" height="5" fill="#C47A4E"/><line x1="${x}" y1="${g - 25}" x2="${x}" y2="${g - 54}" stroke="#4E7A2E" stroke-width="2.6"/>` + [[-1, -32], [1, -40], [-1, -48]].map(([s, b]) => `<ellipse cx="${x + s * 12}" cy="${g + b}" rx="12" ry="5" fill="#4E9A3E" transform="rotate(${s * -20} ${x + s * 12} ${g + b})"/>`).join('');
const croton = (x: number, g: number) => `<path d="M${x - 34} ${g - 24} q34 -26 68 0 q-34 26 -68 0 Z" fill="#F1E07A" stroke="#2F5F27" stroke-width="1.2"/><path d="M${x - 26} ${g - 24} q26 -16 52 0 q-26 16 -52 0 Z" fill="#3E8A34"/><line x1="${x - 34}" y1="${g - 24}" x2="${x + 34}" y2="${g - 24}" stroke="#E8C23A" stroke-width="1.4"/>`;
const hydrilla = (x: number, g: number) => dish(x, g, '') + `<line x1="${x - 20}" y1="${g - 8}" x2="${x + 20}" y2="${g - 48}" stroke="#3E7A2E" stroke-width="2"/>` + Array.from({ length: 6 }, (_, i) => { const px = x - 16 + i * 6.6, py = g - 12 - i * 6.6; return `<path d="M${px - 6} ${py - 3} l12 6 M${px - 6} ${py + 3} l12 -6 M${px} ${py - 6} v12" stroke="#4E9A3E" stroke-width="1.8"/>`; }).join('');
const leafBits = (x: number, g: number) => watchGlass(x, g) + Array.from({ length: 9 }, (_, i) => `<path d="M${x - 16 + (i % 5) * 8} ${g - 10 - (i > 4 ? 5 : 0)} l4 -3 l3 3 l-4 3 Z" fill="#8A6A2A" stroke="#5A4A1A" stroke-width=".5"/>`).join('');


/* ---------- items added to follow the textbook activities ---------- */
const crucible = (x: number, g: number) => `<path d="M${x - 18} ${g - 30} H${x + 18} L${x + 12} ${g} H${x - 12} Z" fill="#F1EDE4" stroke="#8C8577" stroke-width="1.4"/><ellipse cx="${x}" cy="${g - 30}" rx="18" ry="3.5" fill="#FAF7F0" stroke="#8C8577"/>`;
const glassSheet = (x: number, g: number) => `<path d="M${x - 34} ${g - 6} L${x - 22} ${g - 26} H${x + 34} L${x + 22} ${g - 6} Z" fill="#DDEEF5" fill-opacity=".75" stroke="#6E8796" stroke-width="1.4"/><path d="M${x - 14} ${g - 22} l10 0" stroke="#fff" stroke-width="2"/>`;
const whitePaper = (x: number, g: number) => `<path d="M${x - 34} ${g - 2} L${x - 24} ${g - 32} H${x + 34} L${x + 24} ${g - 2} Z" fill="#FFFFFF" stroke="#B7C3C8" stroke-width="1.2"/><path d="M${x - 30} ${g - 6} L${x - 21} ${g - 30} H${x + 31}" fill="none" stroke="#E4EAEC"/>`;
const paintBrush = (x: number, g: number) => `<g transform="rotate(-20 ${x} ${g - 24})"><rect x="${x - 34}" y="${g - 27}" width="44" height="6" rx="3" fill="#C0392B"/><rect x="${x + 10}" y="${g - 28}" width="8" height="8" fill="${STEEL}"/><path d="M${x + 18} ${g - 28} q12 4 0 8 Z" fill="#6A4A2A"/></g>`;
const pulley = (x: number, g: number) => `<rect x="${x - 3}" y="${g - 30}" width="6" height="30" fill="${STEEL}"/><circle cx="${x}" cy="${g - 34}" r="10" fill="#D2DADD" stroke="#56707C" stroke-width="2"/><circle cx="${x}" cy="${g - 34}" r="2.4" fill="#56707C"/>`;
const metalCube = (x: number, g: number) => `<line x1="${x}" y1="${g - 56}" x2="${x}" y2="${g - 36}" stroke="#8A7D4A"/><path d="M${x - 14} ${g - 22} l6 -6 h22 l-6 6 Z" fill="#C9D2D6" stroke="#6E7A80"/><path d="M${x + 8} ${g - 22} l6 -6 v22 l-6 6 Z" fill="#9AA5AA" stroke="#6E7A80"/><rect x="${x - 14}" y="${g - 22}" width="22" height="22" fill="#B9C2C6" stroke="#6E7A80"/><line x1="${x - 14}" y1="${g - 11}" x2="${x + 8}" y2="${g - 11}" stroke="#D64545" stroke-width="1.2"/>`;
const sandBottle = (x: number, g: number) => `<rect x="${x - 13}" y="${g - 42}" width="26" height="42" rx="6" ${GL}/><rect x="${x - 12}" y="${g - 16}" width="24" height="15" rx="4" fill="#D9C08A"/><rect x="${x - 6}" y="${g - 50}" width="12" height="9" rx="2" fill="#2E6BB8"/>`;
const nichromeCoil = (x: number, g: number) => `<rect x="${x - 30}" y="${g - 8}" width="60" height="8" rx="2" fill="${WOOD}" stroke="${WOODD}"/>` + Array.from({ length: 9 }, (_, i) => `<ellipse cx="${x - 20 + i * 5}" cy="${g - 26}" rx="3" ry="12" fill="none" stroke="#8C969B" stroke-width="1.6"/>`).join('') + `<circle cx="${x - 26}" cy="${g - 12}" r="3" fill="${BRASS}"/><circle cx="${x + 26}" cy="${g - 12}" r="3" fill="${BRASS}"/>`;
const rheostat = (x: number, g: number) => `<rect x="${x - 34}" y="${g - 8}" width="68" height="8" fill="#3A4C56"/><rect x="${x - 30}" y="${g - 30}" width="60" height="22" rx="10" fill="#E3D3A0" stroke="#8A7D4A"/>` + Array.from({ length: 12 }, (_, i) => `<line x1="${x - 26 + i * 4.7}" y1="${g - 30}" x2="${x - 26 + i * 4.7}" y2="${g - 8}" stroke="#8A7D4A" stroke-width=".9"/>`).join('') + `<rect x="${x - 34}" y="${g - 40}" width="68" height="4" fill="${STEEL}"/><rect x="${x + 2}" y="${g - 44}" width="10" height="14" rx="2" fill="#2B3E48"/>`;
const polyStrips = (x: number, g: number) => `<rect x="${x - 30}" y="${g - 40}" width="26" height="36" fill="#151515" transform="rotate(-8 ${x - 17} ${g - 22})"/><rect x="${x + 2}" y="${g - 42}" width="26" height="38" fill="#EEF6FA" fill-opacity=".6" stroke="#8FA7B2" transform="rotate(6 ${x + 15} ${g - 23})"/>`;
const twoBags = (x: number, g: number) => [-18, 18].map((d) => `<path d="M${x + d - 14} ${g - 46} H${x + d + 14} L${x + d + 16} ${g - 2} H${x + d - 16} Z" fill="#EEF6FA" fill-opacity=".55" stroke="#8FA7B2" stroke-width="1.3"/>`).join('');
const mortar = (x: number, g: number) => `<path d="M${x - 26} ${g - 26} Q${x - 24} ${g} ${x} ${g} Q${x + 24} ${g} ${x + 26} ${g - 26} Z" fill="#F1EDE4" stroke="#8C8577" stroke-width="1.4"/><ellipse cx="${x}" cy="${g - 26}" rx="26" ry="5" fill="#E3DDD0" stroke="#8C8577"/><line x1="${x + 2}" y1="${g - 22}" x2="${x + 26}" y2="${g - 54}" stroke="#D8D1C2" stroke-width="7" stroke-linecap="round"/>`;
const paperStrip = (x: number, g: number) => `<rect x="${x - 8}" y="${g - 54}" width="16" height="52" fill="#FFFFFF" stroke="#B7C3C8"/><line x1="${x - 8}" y1="${g - 14}" x2="${x + 8}" y2="${g - 14}" stroke="#56707C" stroke-dasharray="1.5 1.5"/>`;
const hookTube = (x: number, g: number) => tube(x, g, { h: 50, w: 18 }) + `<rect x="${x - 10}" y="${g - 58}" width="20" height="9" rx="2" fill="#B5643A"/><path d="M${x} ${g - 49} v6 a3 3 0 1 0 3 3" stroke="#7E949D" stroke-width="1.4" fill="none"/>`;
const capillary = (x: number, g: number) => `<line x1="${x - 30}" y1="${g - 10}" x2="${x + 30}" y2="${g - 40}" stroke="#9FC0CC" stroke-width="2.4" stroke-linecap="round"/><line x1="${x - 30}" y1="${g - 10}" x2="${x + 30}" y2="${g - 40}" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/>`;
const cupLid = (x: number, g: number) => `<path d="M${x - 16} ${g - 44} H${x + 16} L${x + 11} ${g} H${x - 11} Z" fill="#FAFAF6" stroke="#B7C3C8"/><rect x="${x - 18}" y="${g - 48}" width="36" height="5" rx="2" fill="#E9ECEA" stroke="#B7C3C8"/>`;
const plasticCup = (x: number, g: number) => `<path d="M${x - 20} ${g - 36} H${x + 20} L${x + 15} ${g - 8} H${x - 15} Z" fill="#EEF6FA" fill-opacity=".6" stroke="#8FA7B2" stroke-width="1.3"/>` + [-7, 7].map((d) => `<rect x="${x + d - 2.5}" y="${g - 40}" width="5" height="40" fill="#2F3438"/>`).join('');
const battery9 = (x: number, g: number) => `<rect x="${x - 14}" y="${g - 44}" width="28" height="44" rx="3" fill="#2B3E48"/><rect x="${x - 14}" y="${g - 26}" width="28" height="12" fill="#E9B23A"/>${T(x, g - 17, '9 V', 8, '#24363F')}<rect x="${x - 9}" y="${g - 50}" width="6" height="6" rx="1" fill="${STEEL}"/><path d="M${x + 4} ${g - 50} h6 v6 h-6 Z" fill="none" stroke="${STEEL}" stroke-width="1.6"/>`;
const ironSpoon = (x: number, g: number) => `<line x1="${x - 34}" y1="${g - 10}" x2="${x + 4}" y2="${g - 24}" stroke="#8C969B" stroke-width="4" stroke-linecap="round"/><ellipse cx="${x + 18}" cy="${g - 28}" rx="14" ry="8" fill="#9AA3A8" stroke="#55606A" transform="rotate(-20 ${x + 18} ${g - 28})"/>`;
const tubesStoppers = (x: number, g: number) => tubes(x, g, 2, { h: 50, w: 16 }) + [-8.5, 8.5].map((d) => `<path d="M${x + d - 6} ${g - 62} h12 l-1 8 h-10 Z" fill="#B5643A"/>`).join('');
const ironWool = (x: number, g: number) => `<path d="M${x - 24} ${g - 4} q-6 -20 10 -26 q12 -12 26 -2 q16 6 10 24 q-8 8 -22 6 q-16 4 -24 -2 Z" fill="#8C8070" stroke="#5E5448"/>` + Array.from({ length: 8 }, (_, i) => `<path d="M${x - 18 + i * 5} ${g - 8} q4 -10 8 -2" stroke="#B5AA98" fill="none" stroke-width=".8"/>`).join('');
const ribbons = (x: number, g: number) => [-20, 0, 20].map((d, i) => `<path d="M${x + d - 6} ${g - 50} q6 10 0 20 q-6 10 0 20" stroke="${['#D9453F', '#2E6BB8', '#E3C23A'][i]}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('');
const glassTubeTT = (x: number, g: number) => tube(x, g, { h: 40, w: 14, level: .85, col: '#E36A6A' }) + `<rect x="${x - 8}" y="${g - 46}" width="16" height="7" rx="1.5" fill="#B5643A"/><rect x="${x - 1.2}" y="${g - 64}" width="2.4" height="30" fill="#EAF4F8" stroke="#6E8796" stroke-width=".6"/>`;
const plasticBottle = (x: number, g: number) => `<path d="M${x - 14} ${g} V${g - 34} Q${x - 14} ${g - 42} ${x - 5} ${g - 46} V${g - 54} H${x + 5} V${g - 46} Q${x + 14} ${g - 42} ${x + 14} ${g - 34} V${g} Z" fill="#EEF6FA" fill-opacity=".6" stroke="#8FA7B2" stroke-width="1.4"/>`;
const balloon = (x: number, g: number) => `<ellipse cx="${x}" cy="${g - 32}" rx="14" ry="18" fill="#D9453F"/><path d="M${x - 3} ${g - 14} h6 l-1 6 h-4 Z" fill="#B03030"/><path d="M${x - 6} ${g - 42} q4 -6 8 -4" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>`;
const iceCubes = (x: number, g: number) => dish(x, g, [-14, 0, 14, -7, 7].map((d, i) => `<rect x="${x + d - 6}" y="${g - 16 - (i > 2 ? 10 : 0)}" width="12" height="11" rx="2" fill="#E8F4FA" stroke="#9FC6D6"/>`).join(''));
const leaves = (x: number, g: number, col: string) => [-14, 12].map((d, i) => scaled(`<path d="M${x + d - 18} ${g - 24} q18 -18 36 0 q-18 18 -36 0 Z" fill="${col}" stroke="#2F5F27"/>`, x + d, g - 24, i ? .9 : 1.1)).join('');
const liebig = (x: number, g: number) => scaled(BENCH_DIST(x, g), x, g, 1);
function BENCH_DIST(x: number, g: number) { return distillation(x, g); }

/** Every Ordinary Level item, by its id in the lab data. */
export const ART: Record<string, Art> = {
  /* biology */
  'dry-boiling-tube': (x, g) => tube(x, g, { h: 54, w: 16 }),
  'boiling-tube': (x, g) => tube(x, g, { h: 54, w: 16 }),
  'test-tube': (x, g) => tube(x, g),
  'three-test-tubes': (x, g) => tubes(x, g, 3),
  'two-test-tubes': (x, g) => tubes(x, g, 2),
  'four-test-tubes': (x, g) => tubes(x, g, 4),
  'test-tubes': (x, g) => tubes(x, g, 3),
  'four-test-tubes-with-stoppers': (x, g) => tubes(x, g, 4, { h: 44, stopper: true }),
  'test-tube-rack': (x, g) => rack(x, g),
  'test-tubes-and-rack': (x, g) => rack(x, g, 4),
  'test-tube-holder': holder,
  'bunsen-burner': (x, g) => burner(x, g),
  'bunsen-burner-tripod-and-gauze': (x, g) => tripod(x, g, 40) + scaled(burner(x, g), x, g, .62),
  'tripod-and-gauze': (x, g) => tripod(x, g),
  'watch-glass': watchGlass,
  'microscope': microscope,
  'light-microscope': microscope,
  'wooden-splint': splint,
  'thermometer': thermometer,
  'glass-slide': slideArt,
  'cover-slip': coverSlip,
  'forceps': forceps,
  'dropper': dropper,
  'sharp-knife': knife,
  'scalpel': scalpel,
  'knife-and-tile': (x, g) => tile(x, g) + scaled(knife(x, g), x, g - 10, .7),
  'plant-pot-with-moist-sand': potSand,
  'clear-polythene-bag': bag,
  'hand-lens': handLens,
  'white-tile': tile,
  'two-beakers': (x, g) => beakers(x, g, 2),
  'three-beakers': (x, g) => beakers(x, g, 3),
  'beakers': (x, g) => beakers(x, g, 2),
  'beaker': (x, g) => beaker(x, g),
  'small-beaker': (x, g) => beaker(x, g, { w: 26, h: 30 }),
  'large-beaker': (x, g) => beaker(x, g, { w: 46, h: 50 }),
  'beaker-of-boiling-water': (x, g) => beaker(x, g, { h: 38, level: .7, col: '#BFE0EE', steam: true, bubbles: true }),
  'beaker-of-hot-water': (x, g) => beaker(x, g, { h: 38, level: .7, col: '#BFE0EE', steam: true }),
  'tally-sheet': tally,
  'measuring-cylinder': mcyl,
  'glass-funnel': (x, g) => funnelArt(x, g),
  'funnel': (x, g) => funnelArt(x, g),
  'filter-funnel-and-filter-paper': (x, g) => funnelArt(x, g, true),
  'black-paper-and-clips': blackPaper,
  'conical-flask-with-split-cork': (x, g) => conical(x, g, { cork: true }),
  /* electricity */
  'two-dry-cells-and-holder': cellHolder,
  'four-dry-cells': (x, g) => cells(x, g, 4),
  'two-dry-cells': (x, g) => cells(x, g, 2),
  'dry-cells': (x, g) => cells(x, g, 2),
  'bulb-and-holder': bulbHolder,
  'bulb': bulbHolder,
  'connecting-wires': wires,
  'connecting-wires-with-clips': wiresClips,
  'crocodile-clips': crocs,
  'two-carbon-electrodes': electrodes,
  'carbon-electrodes': electrodes,
  'ammeter': (x, g) => meterArt(x, g, 'A'),
  'voltmeter': (x, g) => meterArt(x, g, 'V'),
  'switch': switchArt,
  'resistance-wire': resWire,
  'electrolysis-cell-with-carbon-electrodes': electrolysisCell,
  'power-supply-6-volts': (x, g) => psu(x, g, '6.0 V'),
  'power-supply-low-voltage': (x, g) => psu(x, g, 'DC'),
  'copper-plate': copperPlate,
  'iron-key': (x, g) => key(x, g),
  'damp-blue-litmus-paper': dampLitmus,
  /* chemistry apparatus */
  'metal-lid': lidArt,
  'spatula': spatula,
  'tongs': tongs,
  'spoon': spoon,
  'magnet': barMagnet,
  'trough-with-safety-screen': (x, g) => trough(x, g) + `<rect x="${x - 30}" y="${g - 56}" width="60" height="30" fill="#CFE6F2" fill-opacity=".55" stroke="#56707C" stroke-width="1.6"/>`,
  'trough-of-water': (x, g) => trough(x, g),
  'sandpaper': sandpaper,
  'flat-bottomed-flask': (x, g) => roundFlask(x, g, { flat: true }),
  'thistle-funnel': thistle,
  'delivery-tube': (x, g) => glassPath(`M${x - 28} ${g - 4} V${g - 44} H${x + 26} V${g - 14}`),
  'three-gas-jars-or-test-tubes': (x, g) => gasJar(x - 20, g, true) + gasJar(x, g, true) + gasJar(x + 20, g),
  'conical-flasks': (x, g) => conical(x - 18, g) + conical(x + 18, g),
  'stopwatch': stopwatch,
  'paper-marked-with-a-cross': crossPaper,
  'water-bath': waterBath,
  'glass-rod': glassRod,
  'electronic-balance': (x, g) => balance(x, g),
  '250-cubic-centimetre-volumetric-flask': vflask,
  'evaporating-dish': evapDish,
  'distillation-flask-and-condenser': distillation,
  'chromatography-paper-and-jar': chromJar,
  'pencil': pencil,
  'polystyrene-cups': polyCups,
  /* physics */
  'long-smooth-plank': plank,
  'smooth-runway': runway,
  'trolley': trolley,
  'clamp-stand': clampStand,
  'metre-tape': metreTape,
  'chalk': chalk,
  'spring-balance': (x, g) => springBalance(x, g),
  'three-spring-balances': (x, g) => [-20, 0, 20].map((d) => springBalance(x + d, g)).join(''),
  'three-identical-rubber-bands': bands,
  'metre-rule': metreRule,
  'wooden-block-with-a-hook': (x, g) => woodBlock(x + 6, g, true),
  'masses': (x, g) => hanger(x, g, 4),
  'small-ring': ring,
  'board-with-pins': boardPins,
  'pivot-knife-edge': pivot,
  'two-hangers-and-masses': (x, g) => hanger(x - 16, g, 2) + hanger(x + 16, g, 3),
  'stone-on-a-thread': stone,
  'eureka-can': (x, g) => eureka(x - 8, g),
  'four-clean-iron-nails': (x, g) => nails(x, g - 8, 4),
  'slinky-spring': slinky,
  'ripple-tray-of-water': rippleTray,
  'cork': cork,
  'concave-mirror': (x, g) => mirror(x, g, false),
  'convex-mirror': (x, g) => mirror(x, g, true),
  'mirror-holder': mirrorHolder,
  'white-screen': screenArt,
  'candle': candle,
  'convex-lens': convexLens,
  'concave-lens': concaveLens,
  'lens-holder': lensHolder,
  'ball-and-ring-apparatus': ballRing,
  'flask-with-a-narrow-tube': (x, g) => flaskNarrow(x, g),
  'horseshoe-magnet': horseshoe,
  'two-copper-rails': (x, g) => rails(x, g),
  /* added to follow the textbook activities */
  'crucible': crucible,
  'glass-sheet': glassSheet,
  'white-paper': whitePaper,
  'anhydrous-cobalt-chloride-paper': (x, g) => litmus(x, g, ['#3D6FD8']),
  'starch-solution': (x, g) => bottle(x, g, '#F2F2EA', 'Starch'),
  'amylase-from-germinating-green-gram': (x, g) => bottle(x, g, '#EEF0D6', 'Amylase'),
  'paint-brush': paintBrush,
  'four-beakers': (x, g) => Array.from({ length: 4 }, (_, i) => beaker(x - 33 + i * 22, g, { w: 18, h: 28 })).join(''),
  'aluminium-pieces': (x, g) => jar(x, g, '#C9D2D6', 'lumps', 'Al'),
  'red-litmus-paper': (x, g) => litmus(x, g, ['#D9534F']),
  'zinc-sulphate-solution': (x, g) => bottle(x, g, CLEAR, 'ZnSO₄'),
  'conical-flask': (x, g) => conical(x, g),
  'beehive-shelf': (x, g) => `<path d="M${x - 20} ${g} V${g - 22} Q${x} ${g - 34} ${x + 20} ${g - 22} V${g} Z" fill="#E8E2D2" stroke="#8C8577"/><rect x="${x - 4}" y="${g - 10}" width="8" height="10" fill="#B7AE98"/><circle cx="${x}" cy="${g - 28}" r="3" fill="#8C8577"/>`,
  'five-test-tubes': (x, g) => tubes(x, g, 5, { w: 10 }),
  'dilute-potassium-permanganate-solution': (x, g) => bottle(x, g, '#B04AA8', 'KMnO₄'),
  'cleaned-iron-nails': (x, g) => nails(x, g - 8, 3),
  'manganese-dioxide': (x, g) => jar(x, g, '#222222', 'powder', 'MnO₂'),
  'two-pulleys': (x, g) => pulley(x - 18, g) + pulley(x + 18, g),
  'three-newton-balances': (x, g) => [-20, 0, 20].map((d) => springBalance(x + d, g)).join(''),
  'newton-balance': (x, g) => springBalance(x, g),
  'metal-cube': metalCube,
  'bottle-with-sand': sandBottle,
  'nichrome-wire-coil': nichromeCoil,
  'rheostat': rheostat,
  'nichrome-wires-of-three-thicknesses': (x, g) => `<rect x="${x - 30}" y="${g - 50}" width="60" height="48" rx="3" fill="#F4F1EA" stroke="#B7C3C8"/>` + [1, 2.2, 3.6].map((w, i) => `<line x1="${x - 24}" y1="${g - 38 + i * 14}" x2="${x + 24}" y2="${g - 38 + i * 14}" stroke="#8C969B" stroke-width="${w}"/>`).join(''),
  'thin-iron-wires': (x, g) => wireCoil(x, g, '#5E676C', 1),
  'black-and-colourless-polythene-strips': polyStrips,
  'two-clear-polythene-bags': twoBags,
  'clayey-soil': (x, g) => jar(x, g, '#8A6A3A', 'powder', 'Clay soil', '#B08A50'),
  'kerosene': (x, g) => bottle(x, g, '#F4E9C8', 'Kerosene'),
  'dry-soil-and-salt-mixture': (x, g) => jar(x, g, '#8A6A3A', 'powder', 'Soil+salt', '#FFFFFF'),
  'well-water': (x, g) => bottle(x, g, CLEAR, 'Well H₂O'),
  'spinach-leaves': (x, g) => leaves(x, g, '#2F7A3A'),
  'acetone': (x, g) => bottle(x, g, CLEAR, 'Acetone'),
  'mortar-and-pestle': mortar,
  'chromatography-paper-strip': paperStrip,
  'boiling-tube-with-stopper-and-hook': hookTube,
  'capillary-tube': capillary,
  'small-beakers': (x, g) => beakers(x, g, 2),
  'polystyrene-cup-with-lid': cupLid,
  'citric-acid-solution': (x, g) => bottle(x, g, '#F6F2D6', 'Citric acid'),
  'sodium-bicarbonate-solution': (x, g) => bottle(x, g, CLEAR, 'NaHCO₃'),
  'sodium-hydroxide-solution-2-mol-dm': (x, g) => bottle(x, g, CLEAR, '2M NaOH'),
  'hydrochloric-acid-2-mol-dm': (x, g) => bottle(x, g, CLEAR, '2M HCl'),
  'two-torch-cells': (x, g) => cells(x, g, 2),
  'coconut-oil': (x, g) => bottle(x, g, '#F4EBC2', 'Coconut oil'),
  'acidified-water': (x, g) => bottle(x, g, CLEAR, 'H₂O + acid'),
  'plastic-cup-with-two-carbon-rods': plasticCup,
  '9-v-battery': battery9,
  'iron-spoon': ironSpoon,
  'boiling-tubes-and-stoppers': tubesStoppers,
  'iron-wool': ironWool,
  'pieces-of-ribbon': ribbons,
  'test-tube-with-stopper-and-glass-tube': glassTubeTT,
  'empty-plastic-bottle': plasticBottle,
  'balloon': balloon,
  'ice': iceCubes,
  'two-brass-rods': (x, g) => rails(x, g, BRASS),
  'liebig-condenser-and-distillation-flask': liebig,

  'light-copper-rod': copperRod,
  /* specimens */
  'dried-leaf-pieces': leafBits,
  'fresh-potato-pieces': (x, g) => dish(x, g, pieces(x, g, '#F3E6B8', '#C9B07A')),
  'boiled-potato-pieces': (x, g) => dish(x, g, pieces(x, g, '#E6CC86', '#B0904A')),
  'onion': onion,
  'potato-tuber': tuber,
  'bryophyllum-leaf': bryophyllum,
  'hibiscus-stem': stemCutting,
  'hibiscus-flower': hibiscus,
  '100-red-beads': (x, g) => beads(x, g, '#D9453F'),
  '100-white-beads': (x, g) => beads(x, g, '#FFFFFF'),
  'iron-nail': (x, g) => nail(x, g),
  'copper-wire': copperWire,
  'egg': egg,
  'wooden-block': (x, g) => woodBlock(x, g),
  'modelling-clay': clay,
  'thin-nichrome-wire': (x, g) => wireCoil(x, g, '#8C969B', 1),
  'thick-nichrome-wire': (x, g) => wireCoil(x, g, '#8C969B', 2.6),
  'thin-copper-wire': (x, g) => wireCoil(x, g, COPPER, 1),
  'leaf-from-a-plant-kept-in-sunlight': (x, g) => leafShape(x, g, '#4E9A3E'),
  'hydrilla-water-plant': hydrilla,
  'destarched-potted-plant': pottedPlant,
  'variegated-croton-leaf': croton,
  'magnesium-ribbon': ribbon,
  'sodium-under-oil': sodiumOil,
  'blue-litmus-paper': (x, g) => litmus(x, g, ['#5B8FD6']),
  'litmus-paper': (x, g) => litmus(x, g, ['#D9534F', '#5B8FD6']),
  /* liquids */
  'hydrogen-peroxide-solution': (x, g) => bottle(x, g, CLEAR, 'H₂O₂', true),
  'iodine-solution': (x, g) => bottle(x, g, '#A0522D', 'I₂ / KI'),
  'hydrochloric-acid': (x, g) => bottle(x, g, CLEAR, 'HCl'),
  'dilute-hydrochloric-acid': (x, g) => bottle(x, g, CLEAR, 'dil. HCl'),
  'distilled-water': washBottle,
  'wash-bottle': washBottle,
  'sodium-chloride-solution': (x, g) => bottle(x, g, CLEAR, 'NaCl(aq)'),
  'concentrated-sodium-chloride-solution': (x, g) => bottle(x, g, CLEAR, 'conc. NaCl'),
  'sugar-solution': (x, g) => bottle(x, g, '#F2F0E4', 'Sugar'),
  'universal-indicator': (x, g) => bottle(x, g, '#4E9A3E', 'Univ. ind.'),
  'water': (x, g) => bottle(x, g, CLEAR, 'H₂O'),
  'tap-water': (x, g) => bottle(x, g, CLEAR, 'Tap H₂O'),
  'boiled-water': (x, g) => bottle(x, g, CLEAR, 'Boiled'),
  'salt-water': (x, g) => bottle(x, g, CLEAR, 'NaCl(aq)'),
  'copper-ii-sulphate-solution': (x, g) => bottle(x, g, '#3F8FD2', 'CuSO₄'),
  'barium-chloride-solution': (x, g) => bottle(x, g, CLEAR, 'BaCl₂'),
  'sodium-sulphate-solution': (x, g) => bottle(x, g, CLEAR, 'Na₂SO₄'),
  'iron-ii-sulphate-solution': (x, g) => bottle(x, g, '#CFE3B8', 'FeSO₄'),
  'sodium-hydroxide-solution': (x, g) => bottle(x, g, CLEAR, 'NaOH'),
  'limewater': (x, g) => bottle(x, g, CLEAR, 'Ca(OH)₂'),
  'sodium-thiosulphate-solution': (x, g) => bottle(x, g, CLEAR, 'Na₂S₂O₃'),
  'alcohol-ethanol': (x, g) => bottle(x, g, CLEAR, 'C₂H₅OH'),
  'ethanol': (x, g) => bottle(x, g, CLEAR, 'C₂H₅OH'),
  'potassium-hydroxide-solution': (x, g) => bottle(x, g, CLEAR, 'KOH'),
  'dilute-sulphuric-acid': (x, g) => bottle(x, g, CLEAR, 'dil. H₂SO₄'),
  'acidulated-water': (x, g) => bottle(x, g, CLEAR, 'H₂O + acid'),
  'coloured-water': (x, g) => bottle(x, g, '#E36A6A', 'H₂O'),
  'oil': (x, g) => bottle(x, g, '#E9C94A', 'Oil'),
  'ink': (x, g) => `<rect x="${x - 14}" y="${g - 26}" width="28" height="26" rx="4" fill="#1F2A5A" stroke="#536873"/><rect x="${x - 6}" y="${g - 34}" width="12" height="9" rx="1" fill="#24363F"/><rect x="${x - 11}" y="${g - 20}" width="22" height="9" rx="2" fill="#fff"/>${T(x, g - 13.5, 'Ink', 6.5)}`,
  /* solids */
  'anhydrous-copper-ii-sulphate': (x, g) => jar(x, g, '#F4F4EE', 'powder', 'CuSO₄'),
  'copper-ii-sulphate-crystals': (x, g) => jar(x, g, '#2F7FD0', 'crystals', 'CuSO₄·5H₂O'),
  'potassium-permanganate-crystals': (x, g) => jar(x, g, '#4A1A5C', 'crystals', 'KMnO₄'),
  'sodium-chloride-crystals': (x, g) => jar(x, g, '#FFFFFF', 'crystals', 'NaCl'),
  'sodium-chloride': (x, g) => jar(x, g, '#FFFFFF', 'crystals', 'NaCl'),
  'salt': (x, g) => jar(x, g, '#FFFFFF', 'crystals', 'Salt'),
  'sugar': (x, g) => jar(x, g, '#FFFFFF', 'crystals', 'Sugar'),
  'candle-wax-shavings': (x, g) => jar(x, g, '#EFE6C8', 'curls', 'Wax'),
  'zinc-granules': (x, g) => jar(x, g, '#9AA3A8', 'lumps', 'Zn'),
  'iron-powder': (x, g) => jar(x, g, '#4A4A4A', 'powder', 'Fe'),
  'sulphur-powder': (x, g) => jar(x, g, '#E8D234', 'powder', 'S'),
  'iron-filings': (x, g) => jar(x, g, '#5E5E5E', 'filings', 'Fe'),
  'copper-turnings': (x, g) => jar(x, g, COPPER, 'curls', 'Cu'),
  'calcium-carbonate-chips': (x, g) => jar(x, g, '#F4F4EE', 'lumps', 'CaCO₃'),
  'calcium-carbonate-powder': (x, g) => jar(x, g, '#F7F7F2', 'powder', 'CaCO₃'),
  'manganese-iv-oxide': (x, g) => jar(x, g, '#222222', 'powder', 'MnO₂'),
  'chalk-powder': (x, g) => jar(x, g, '#F7F7F2', 'powder', 'Chalk'),
  'sand-and-salt-mixture': (x, g) => jar(x, g, '#D9C08A', 'powder', 'Sand+salt', '#FFFFFF'),
  'ammonium-chloride': (x, g) => jar(x, g, '#F7F7F2', 'powder', 'NH₄Cl'),
  'sodium-hydroxide-pellets': (x, g) => jar(x, g, '#FFFFFF', 'pellets', 'NaOH'),
  'anhydrous-calcium-chloride': (x, g) => jar(x, g, '#FFFFFF', 'granules', 'CaCl₂'),
};

/** Bench-size drawings used by the activity runtime, built from the same pictures. */
export const BENCH = { tripodArt: tripod, microscope, tuber, ribbon, sodiumOil, woodBlock, egg, key, slinky, cork, ballRing, rails, copperRod, thermometer, stopwatch, springBalance, balance, meterArt, tally, metreRule, eureka, trough, beaker, roundFlask, conical, thistle, glassPath, funnelArt, leafShape, flaskNarrow, rippleTray, distillation };
