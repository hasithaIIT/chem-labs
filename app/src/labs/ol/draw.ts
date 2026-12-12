/**
 * Bench drawings for the Ordinary Level activity runtime. Each vessel or instrument is drawn from its kind and
 * its current properties (colour, level, bubbles, solid, text...), which the lab's steps change as the student works.
 */
export interface Vessel { id: string; kind: string; label: string; props: Record<string, any> }

import { BENCH, scaled } from './kit';

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const GLASS = 'fill="#F4FAFC" fill-opacity=".55" stroke="#6E8796" stroke-width="1.6"';

/** Text wrapped to lines of about maxChars, centred on x. */
export function wrapText(x: number, y: number, t: string, fs = 10, maxChars = 18, fill = '#24363F', weight = 700): string {
  const lines: string[] = []; let cur = '';
  for (const w of String(t).split(' ')) { if (!cur) cur = w; else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  return `<text x="${x}" y="${y}" font-size="${fs}" font-weight="${weight}" fill="${fill}" text-anchor="middle" style="paint-order:stroke;stroke:#EEF4F5;stroke-width:3px">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? fs + 2 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
}

const bubbles = (cx: number, top: number, bottom: number, w: number) => {
  let s = ''; const n = 7;
  for (let i = 0; i < n; i++) { const x = cx - w / 2 + ((i * 37) % 100) / 100 * w; const y = bottom - ((i * 53) % 100) / 100 * (bottom - top); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1.6 + (i % 3)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"/>`; }
  return s;
};
const flameUnder = (cx: number, y: number) => `<path d="M${cx} ${y + 26} c-9 -6 -7 -16 0 -26 c7 10 9 20 0 26 Z" fill="#F2A33A"/><path d="M${cx} ${y + 26} c-4 -4 -3 -9 0 -14 c3 5 4 10 0 14 Z" fill="#FFE08A"/>`;

/** A splint held at the mouth of a tube: "relit" (glowing splint bursts into flame) or "pop" (burning splint, squeaky pop). */
function splintAt(kind: string, x: number, y: number) {
  const stick = `<line x1="${x + 34}" y1="${y - 26}" x2="${x + 3}" y2="${y - 3}" stroke="#E2C48C" stroke-width="3.2" stroke-linecap="round"/><line x1="${x + 34}" y1="${y - 26}" x2="${x + 3}" y2="${y - 3}" stroke="#8A6A3A" stroke-width=".6"/>`;
  const flame = `<path d="M${x} ${y - 16} C${x + 6} ${y - 9} ${x + 5} ${y - 3} ${x + 1} ${y - 1} C${x - 4} ${y - 3} ${x - 5} ${y - 9} ${x} ${y - 16} Z" fill="#F2A33A"/><path d="M${x} ${y - 9} c2 3 2 6 0 7 c-2 -1 -2 -4 0 -7 Z" fill="#FFE08A"/>`;
  if (kind === 'pop') return stick + flame + `<path d="M${x - 14} ${y - 18} l-6 -6 M${x - 16} ${y - 6} h-9 M${x - 10} ${y - 26} l-2 -8" stroke="#E07A1A" stroke-width="2" stroke-linecap="round"/>` + `<text x="${x - 22}" y="${y - 30}" font-size="10" font-weight="800" fill="#C0561A" text-anchor="middle">pop!</text>`;
  return stick + flame;
}
function tube(v: Vessel, cx: number, base: number) {
  const p = v.props, top = base - 120, h = 110 * (p.level ?? 0);
  if (p.inverted) {
    // Upturned in a trough of water: closed end at the top. level 1 = full of water, 0 = full of gas.
    // While a splint test is shown, the tube is lifted out of the water and held mouth-down.
    const lifted = !!p.splint, mouth = lifted ? base - 34 : base - 14;
    let s = lifted ? '' : `<rect x="${cx - 30}" y="${base - 30}" width="60" height="28" fill="#DCEBF2"/>`;
    if (h > 0) s += `<rect x="${cx - 11}" y="${mouth - h * .9}" width="22" height="${h * .9}" fill="${p.colour ?? '#EEF6FA'}"/>`;
    s += `<path d="M${cx - 13} ${mouth} V${top + 13} A13 13 0 0 1 ${cx + 13} ${top + 13} V${mouth}" ${GLASS}/>`;
    if (!lifted) s += `<path d="M${cx - 32} ${base - 32} V${base - 3} Q${cx - 32} ${base} ${cx - 29} ${base} H${cx + 29} Q${cx + 32} ${base} ${cx + 32} ${base - 3} V${base - 32}" ${GLASS}/>`;
    else s += splintAt(p.splint, cx, mouth + 18);
    return s;
  }
  let s = `<rect x="${cx - 13}" y="${top}" width="26" height="120" rx="13" ${GLASS}/>`;
  if (h > 0) s += `<rect x="${cx - 11}" y="${base - 4 - h}" width="22" height="${h}" rx="${Math.min(11, h / 2)}" fill="${p.colour ?? '#EEF6FA'}"/>`;
  if (p.solid) s += `<ellipse cx="${cx}" cy="${base - 9}" rx="9" ry="5" fill="${p.solid}"/>`;
  if (p.bubbles && h > 0) s += bubbles(cx, base - 4 - h, base - 8, 16);
  if (p.foam) s += `<ellipse cx="${cx}" cy="${base - 6 - h}" rx="12" ry="6" fill="#fff" opacity=".9"/>`;
  if (p.drops) s += [0, 1, 2, 3].map((i) => `<circle cx="${cx - 7 + i * 5}" cy="${top + 14 + (i % 2) * 8}" r="1.8" fill="#BFE0EE" stroke="#7FA7B8" stroke-width=".6"/>`).join('');
  if (p.flame) s += flameUnder(cx, base + 2);
  if (p.splint) s += splintAt(p.splint, cx, top - 2);
  return s;
}
function beaker(v: Vessel, cx: number, base: number) {
  const p = v.props, w = 70, hh = 86, h = (hh - 6) * (p.level ?? 0);
  let s = `<path d="M${cx - w / 2} ${base - hh} v${hh - 4} a4 4 0 0 0 4 4 h${w - 8} a4 4 0 0 0 4 -4 v-${hh - 4}" ${GLASS}/>`;
  if (h > 0) s += `<rect x="${cx - w / 2 + 2}" y="${base - 2 - h}" width="${w - 4}" height="${h}" rx="3" fill="${p.colour ?? '#EEF6FA'}"/>`;
  if (p.solid) s += `<rect x="${cx - w / 2 + 3}" y="${base - 10}" width="${w - 6}" height="8" rx="3" fill="${p.solid}"/>`;
  if (p.beads) for (let i = 0; i < 24; i++) s += `<circle cx="${cx - 28 + (i % 8) * 8}" cy="${base - 8 - Math.floor(i / 8) * 8}" r="3.4" fill="${i % 2 ? '#D9453F' : '#FFFFFF'}" stroke="#8A9CA5" stroke-width=".6"/>`;
  if (p.bubbles && h > 0) s += bubbles(cx, base - h, base - 6, w - 14);
  if (p.flame) s += flameUnder(cx, base + 2);
  return s;
}
function flask(v: Vessel, cx: number, base: number) {
  // Conical flask: neck 20 wide from base-100 to base-70, body widening to 80 at the base.
  const p = v.props, L = p.level ?? 0, body = 66;
  let s = '';
  if (L > 0) { const lh = body * L, half = 38 - 28 * L; s += `<path d="M${cx - 38} ${base - 2} L${cx - half} ${base - 2 - lh} L${cx + half} ${base - 2 - lh} L${cx + 38} ${base - 2} Z" fill="${p.colour ?? '#EEF6FA'}"/>`; if (p.bubbles) s += bubbles(cx, base - lh, base - 6, 40); }
  if (p.solid) s += `<ellipse cx="${cx}" cy="${base - 7}" rx="18" ry="5" fill="${p.solid}"/>`;
  if (p.foam) s += `<ellipse cx="${cx}" cy="${base - 6 - body * L}" rx="${Math.max(10, 36 - 28 * L)}" ry="7" fill="#fff" opacity=".9"/>`;
  s += `<path d="M${cx - 10} ${base - 100} V${base - 70} L${cx - 40} ${base - 4} Q${cx - 40} ${base} ${cx - 36} ${base} H${cx + 36} Q${cx + 40} ${base} ${cx + 40} ${base - 4} L${cx + 10} ${base - 70} V${base - 100}" ${GLASS}/>`;
  if (p.flame) s += flameUnder(cx, base + 2);
  return s;
}
function vflask(v: Vessel, cx: number, base: number) {
  const p = v.props, L = p.level ?? 0, cy = base - 34;
  let s = `<clipPath id="vf-${v.id}"><circle cx="${cx}" cy="${cy}" r="32"/></clipPath>`;
  if (L > 0) { const fill = Math.min(1, L / .85); s += `<rect x="${cx - 32}" y="${cy + 32 - 64 * fill}" width="64" height="${64 * fill}" fill="${p.colour ?? '#EEF6FA'}" clip-path="url(#vf-${v.id})"/>`; if (L > .85) s += `<rect x="${cx - 4}" y="${cy - 32 - (L - .85) / .15 * 60}" width="8" height="${(L - .85) / .15 * 60}" fill="${p.colour ?? '#EEF6FA'}"/>`; }
  s += `<circle cx="${cx}" cy="${cy}" r="32" ${GLASS}/><rect x="${cx - 5}" y="${cy - 102}" width="10" height="72" ${GLASS}/><line x1="${cx - 8}" x2="${cx + 8}" y1="${cy - 70}" y2="${cy - 70}" stroke="#24363F" stroke-width="1.4"/>`;
  return s;
}
function dish(v: Vessel, cx: number, base: number) {
  const p = v.props;
  let s = `<path d="M${cx - 42} ${base - 24} q42 34 84 0 Z" fill="#E8EDEF" stroke="#6E8796" stroke-width="1.6"/>`;
  if ((p.level ?? 0) > 0 || p.colour) s += `<path d="M${cx - 34} ${base - 20} q34 24 68 0 Z" fill="${p.colour ?? '#EEF6FA'}"/>`;
  if (p.solid) for (let i = 0; i < 9; i++) s += `<rect x="${cx - 22 + i * 5}" y="${base - 18 + (i % 3) * 2}" width="4" height="4" fill="${p.solid}" stroke="#B7C3C8" stroke-width=".5"/>`;
  return s;
}
function lid(v: Vessel, cx: number, base: number) {
  const p = v.props;
  let s = `<rect x="${cx - 50}" y="${base - 40}" width="100" height="8" rx="2" fill="#AFB9BE" stroke="#6E8796"/><path d="M${cx - 40} ${base} L${cx - 30} ${base - 32} M${cx + 40} ${base} L${cx + 30} ${base - 32}" stroke="#56707C" stroke-width="3"/>`;
  if (p.stage >= 1) s += `<g>${[0, 1, 2, 3, 4].map((i) => `<rect x="${cx - 38 + i * 5}" y="${base - 47 + (i % 2) * 2}" width="4" height="4" fill="#fff" stroke="#9FB3BB" stroke-width=".6"/>`).join('')}</g>` +
    (p.stage >= 2 ? `<ellipse cx="${cx + 24}" cy="${base - 42}" rx="16" ry="3" fill="#F4EDC9" stroke="#C9B97A"/>` : `<path d="M${cx + 12} ${base - 40} l6 -8 l6 8 l6 -6 l4 6 Z" fill="#F4EDC9" stroke="#C9B97A"/>`);
  if (p.flame) s += flameUnder(cx, base - 30);
  return s;
}
function meter(v: Vessel, cx: number, base: number) {
  const t = v.props.text ?? '';
  return `<rect x="${cx - 52}" y="${base - 62}" width="104" height="58" rx="8" fill="#2B3338"/><rect x="${cx - 44}" y="${base - 54}" width="88" height="30" rx="3" fill="#C9D8B6"/>` +
    `<text x="${cx}" y="${base - 33}" font-size="${t.length > 9 ? 11 : 16}" font-family="ui-monospace,Menlo,monospace" font-weight="700" fill="#1E2B20" text-anchor="middle">${esc(t)}</text>`;
}
function bulb(v: Vessel, cx: number, base: number) {
  const on = !!v.props.on;
  return (on ? `<circle cx="${cx}" cy="${base - 62}" r="36" fill="#FFE27A" opacity=".45"/>` : '') +
    `<circle cx="${cx}" cy="${base - 62}" r="22" fill="${on ? '#FFE27A' : '#F4FAFC'}" stroke="#6E8796" stroke-width="1.6"/><path d="M${cx - 6} ${base - 58} q6 -12 12 0" stroke="${on ? '#C77A00' : '#8A9CA5'}" fill="none" stroke-width="1.6"/>` +
    `<rect x="${cx - 12}" y="${base - 40}" width="24" height="18" rx="3" fill="#8A9CA5"/><text x="${cx}" y="${base - 6}" font-size="11" font-weight="700" fill="#24363F" text-anchor="middle">${on ? 'Lit' : 'Not lit'}</text>`;
}
function leaf(v: Vessel, cx: number, base: number) {
  const p = v.props, c = p.colour ?? '#4E9A3E', pale = '#D8B45A', edge = '#F1EFD2';
  const path = `M${cx - 50} ${base - 50} q50 -48 100 0 q-50 48 -100 0 Z`;
  let s = `<clipPath id="lf-${v.id}"><path d="${path}"/></clipPath><path d="${path}" fill="${c}" stroke="#2F5F27" stroke-width="1.4"/>`;
  if (p.pattern === 'variegated') s += `<path d="${path}" fill="none" stroke="${edge}" stroke-width="14" clip-path="url(#lf-${v.id})"/>`;
  if (p.pattern === 'variegated-tested') s += `<path d="${path}" fill="none" stroke="${pale}" stroke-width="14" clip-path="url(#lf-${v.id})"/>`;
  if (p.pattern === 'covered') s += `<rect x="${cx}" y="${base - 80}" width="52" height="60" fill="#111" clip-path="url(#lf-${v.id})"/>`;
  if (p.pattern === 'covered-tested') s += `<rect x="${cx}" y="${base - 80}" width="52" height="60" fill="${pale}" clip-path="url(#lf-${v.id})"/>`;
  s += `<line x1="${cx - 50}" y1="${base - 50}" x2="${cx + 50}" y2="${base - 50}" stroke="#2F5F27" stroke-width="1.2"/>`;
  if (p.text) s += wrapText(cx, base - 10, p.text, 9.5, 20);
  return s;
}
function device(v: Vessel, cx: number, base: number) {
  const t = v.props.text ?? '';
  return `<rect x="${cx - 54}" y="${base - 74}" width="108" height="70" rx="10" fill="#FFFFFF" stroke="#7E949D"/>` + (t ? wrapText(cx, base - 48, t, 10, 18, '#16232B', 600) : '');
}
function slide(v: Vessel, cx: number, base: number) {
  const p = v.props;
  return `<rect x="${cx - 50}" y="${base - 40}" width="100" height="26" rx="2" ${GLASS}/>` + (p.colour ? `<ellipse cx="${cx}" cy="${base - 27}" rx="16" ry="8" fill="${p.colour}" opacity=".85"/>` : '') +
    (p.cover ? `<rect x="${cx - 16}" y="${base - 42}" width="32" height="30" fill="none" stroke="#6E8796" stroke-dasharray="3 2"/>` : '');
}
function flower(v: Vessel, cx: number, base: number) {
  const st = v.props.stage ?? 0, cy = base - 60;
  let s = `<line x1="${cx}" y1="${cy + 10}" x2="${cx}" y2="${base}" stroke="#2F5F27" stroke-width="4"/>`;
  if (st < 1) s += [0, 1, 2, 3, 4].map((i) => { const a = i * 72 * Math.PI / 180; return `<ellipse cx="${cx + Math.cos(a) * 22}" cy="${cy + Math.sin(a) * 22}" rx="18" ry="11" transform="rotate(${i * 72} ${cx + Math.cos(a) * 22} ${cy + Math.sin(a) * 22})" fill="#D9453F"/>`; }).join('');
  s += `<rect x="${cx - 3}" y="${cy - 44}" width="6" height="54" fill="#E8B4B0"/>`;
  if (st >= 2) for (let i = 0; i < 8; i++) s += `<circle cx="${cx + (i % 2 ? 6 : -6)}" cy="${cy - 10 - i * 4}" r="2.4" fill="#F2C230"/>`;
  if (st >= 3) s += [0, 1, 2, 3, 4].map((i) => `<circle cx="${cx - 8 + i * 4}" cy="${cy - 48}" r="3" fill="#B0202A"/>`).join('');
  s += `<ellipse cx="${cx}" cy="${cy + 14}" rx="12" ry="10" fill="${st >= 4 ? '#F4EFD8' : '#8DBA5A'}" stroke="#2F5F27"/>`;
  if (st >= 4) for (let i = 0; i < 6; i++) s += `<circle cx="${cx - 5 + (i % 3) * 5}" cy="${cy + 10 + Math.floor(i / 3) * 6}" r="1.8" fill="#fff" stroke="#9A9"/>`;
  return s;
}
function pot(v: Vessel, cx: number, base: number) {
  let s = `<path d="M${cx - 32} ${base - 50} h64 l-8 46 h-48 Z" fill="#B5643A"/><rect x="${cx - 34}" y="${base - 54}" width="68" height="8" fill="#E3D3A0"/>`;
  s += `<line x1="${cx}" y1="${base - 54}" x2="${cx}" y2="${base - 120}" stroke="#4E7A2E" stroke-width="4"/><ellipse cx="${cx + 14}" cy="${base - 112}" rx="14" ry="6" fill="#4E9A3E"/><ellipse cx="${cx - 14}" cy="${base - 98}" rx="14" ry="6" fill="#4E9A3E"/>`;
  if (v.props.roots) s += `<path d="M${cx} ${base - 46} l-10 14 M${cx} ${base - 46} l8 16 M${cx} ${base - 44} v18" stroke="#fff" stroke-width="2"/>`;
  return s;
}
function ramp(v: Vessel, cx: number, base: number) {
  const pos = v.props.pos ?? 0, x0 = cx - 56, y0 = base - 50, x1 = cx + 56, y1 = base - 6;
  const tx = x0 + (x1 - x0) * pos, ty = y0 + (y1 - y0) * pos;
  return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#8A6A3A" stroke-width="6" stroke-linecap="round"/>` +
    `<g transform="translate(${tx} ${ty - 9}) rotate(${Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI})"><rect x="-12" y="-7" width="24" height="12" rx="3" fill="#0E7C74"/><circle cx="-7" cy="6" r="3" fill="#24363F"/><circle cx="7" cy="6" r="3" fill="#24363F"/></g>`;
}
function lever(v: Vessel, cx: number, base: number) {
  const t = (v.props.tilt ?? 0) * 10;
  return `<path d="M${cx - 10} ${base - 4} L${cx} ${base - 26} L${cx + 10} ${base - 4} Z" fill="#56707C"/>` +
    `<g transform="rotate(${t} ${cx} ${base - 28})"><rect x="${cx - 58}" y="${base - 32}" width="116" height="6" fill="#E3C99A" stroke="#8A6A3A"/><line x1="${cx - 23}" y1="${base - 26}" x2="${cx - 23}" y2="${base - 6}" stroke="#56707C"/><rect x="${cx - 29}" y="${base - 8}" width="12" height="12" fill="#56707C"/>` +
    (t === 0 ? `<line x1="${cx + 46}" y1="${base - 26}" x2="${cx + 46}" y2="${base - 8}" stroke="#56707C"/><rect x="${cx + 41}" y="${base - 10}" width="10" height="10" fill="#56707C"/>` : '') + `</g>`;
}
function screen(v: Vessel, cx: number, base: number) {
  const t = v.props.text ?? '';
  return `<rect x="${cx - 54}" y="${base - 84}" width="108" height="76" fill="#FFFFFF" stroke="#7E949D"/><line x1="${cx}" y1="${base - 8}" x2="${cx}" y2="${base}" stroke="#56707C" stroke-width="3"/>` + (t ? wrapText(cx, base - 56, t, 10, 18, '#16232B', 600) : '');
}
function funnel(v: Vessel, cx: number, base: number) {
  const p = v.props;
  return `<path d="M${cx - 30} ${base - 110} L${cx + 30} ${base - 110} L${cx + 4} ${base - 76} v20 h-8 v-20 Z" ${GLASS}/><path d="M${cx - 26} ${base - 108} L${cx + 26} ${base - 108} L${cx} ${base - 80} Z" fill="#FFFFFF" stroke="#B7C3C8"/>` +
    (p.solid ? `<path d="M${cx - 12} ${base - 92} L${cx + 12} ${base - 92} L${cx} ${base - 80} Z" fill="${p.solid}"/>` : '') +
    `<path d="M${cx - 26} ${base - 48} v42 a4 4 0 0 0 4 4 h44 a4 4 0 0 0 4 -4 v-42" ${GLASS}/>`;
}
function paper(v: Vessel, cx: number, base: number) {
  const p = v.props;
  let s = `<rect x="${cx - 20}" y="${base - 120}" width="40" height="116" fill="#FFFFFF" stroke="#B7C3C8"/><line x1="${cx - 18}" y1="${base - 24}" x2="${cx + 18}" y2="${base - 24}" stroke="#56707C" stroke-dasharray="2 2"/><rect x="${cx - 26}" y="${base - 14}" width="52" height="12" fill="#DCEBF2" opacity=".8"/>`;
  s += p.spots ? `<circle cx="${cx}" cy="${base - 90}" r="5" fill="#3A5FCD"/><circle cx="${cx}" cy="${base - 66}" r="5" fill="#D9453F"/><circle cx="${cx}" cy="${base - 46}" r="5" fill="#E0B020"/>` : `<circle cx="${cx}" cy="${base - 24}" r="4" fill="#3A3A7A"/>`;
  return s;
}
function cell(v: Vessel, cx: number, base: number) {
  const p = v.props;
  let s = `<rect x="${cx - 50}" y="${base - 60}" width="100" height="56" rx="4" fill="${p.colour ?? '#EEF6FA'}" stroke="#6E8796" stroke-width="1.6"/>`;
  s += `<rect x="${cx - 26}" y="${base - 84}" width="8" height="66" fill="${p.solid ? '#8A4B2A' : '#3A3A3A'}"/><rect x="${cx + 18}" y="${base - 84}" width="8" height="66" fill="#3A3A3A"/>`;
  s += `<text x="${cx - 22}" y="${base - 88}" font-size="10" font-weight="700" text-anchor="middle" fill="#24363F">−</text><text x="${cx + 22}" y="${base - 88}" font-size="10" font-weight="700" text-anchor="middle" fill="#24363F">+</text>`;
  if (p.bubbles) s += bubbles(cx - 22, base - 56, base - 18, 10) + bubbles(cx + 22, base - 56, base - 18, 10);
  if (p.gas === 'chlorine') s += bubbles(cx + 22, base - 56, base - 18, 10) + `<ellipse cx="${cx + 22}" cy="${base - 96}" rx="16" ry="9" fill="#D8E8A0" opacity=".75"/><text x="${cx + 44}" y="${base - 100}" font-size="9" font-weight="700" fill="#5E7A2A">Cl₂</text>`;
  return s;
}

/* ---------- real instruments and specimens, drawn from the store pictures (kit.ts) ---------- */
const K = 1.3;
const big = (svg: string, cx: number, gy: number, k = K) => scaled(svg, cx, gy, k);
const note = (cx: number, y: number, t: string) => (t ? wrapText(cx, y, t, 9.5, 22, '#16232B', 600) : '');
const reading = (cx: number, y: number, t: string) => `<rect x="${cx - 34}" y="${y - 14}" width="68" height="19" rx="3" fill="#1E2B20"/><text x="${cx}" y="${y}" font-size="${String(t).length > 8 ? 10 : 12.5}" font-family="ui-monospace,Menlo,monospace" font-weight="700" fill="#B6F09E" text-anchor="middle">${esc(t || '—')}</text>`;
const obj = (art: (x: number, g: number) => string, k = K) => (v: Vessel, cx: number, base: number) => big(art(cx, base - 26), cx, base - 26, k) + note(cx, base - 10, v.props.text ?? '');
const gauge = (art: (x: number, g: number) => string, k = K) => (v: Vessel, cx: number, base: number) => big(art(cx, base - 30), cx, base - 30, k) + reading(cx, base - 8, v.props.text ?? '');
const hand = (t: string, cx: number, base: number) => (/sprout|Buds/i.test(t) ? [-14, 4, 18].map((d, i) => `<path d="M${cx + d} ${base - 60 + i * 3} q-2 -10 4 -14" stroke="#5FA84A" stroke-width="2.4" fill="none"/>`).join('') : '');

function microscopeK(v: Vessel, cx: number, base: number) { return obj(B.microscope)(v, cx, base); }
function tuberK(v: Vessel, cx: number, base: number) { return big(B.tuber(cx, base - 26), cx, base - 26) + hand(v.props.text ?? '', cx, base) + note(cx, base - 10, v.props.text ?? ''); }
function ribbonK(v: Vessel, cx: number, base: number) {
  const t = String(v.props.text ?? ''), ash = /ash/i.test(t);
  const art = ash ? `<path d="M${cx - 30} ${base - 26} q8 -14 18 -6 q8 -12 20 -2 q10 -6 12 8 Z" fill="#F4F4EE" stroke="#B7C3C8"/>` : big(B.ribbon(cx, base - 26), cx, base - 26);
  return art + note(cx, base - 10, t);
}
function blockK(v: Vessel, cx: number, base: number) {
  const t = String(v.props.text ?? ''), moving = /slid/i.test(t);
  return big(B.woodBlock(cx + 6, base - 26, true), cx, base - 26) + (moving ? `<path d="M${cx + 42} ${base - 50} h14 M${cx + 42} ${base - 42} h20 M${cx + 42} ${base - 34} h12" stroke="#56707C" stroke-width="2"/>` : '') + note(cx, base - 10, t);
}
function keyK(v: Vessel, cx: number, base: number) { const t = String(v.props.text ?? ''); return big(B.key(cx, base - 26, /copper/i.test(t) ? '#C8743A' : '#8C969B'), cx, base - 26) + note(cx, base - 10, t); }
function slinkyK(v: Vessel, cx: number, base: number) {
  const t = String(v.props.text ?? ''), tr = /transverse/i.test(t), lo = /longitudinal/i.test(t), y = base - 52;
  let s = '';
  for (let i = 0; i < 20; i++) {
    const p = i / 19, x = lo ? cx - 56 + 112 * (p + .045 * Math.sin(p * Math.PI * 4)) : cx - 56 + 112 * p, dy = tr ? Math.sin(p * Math.PI * 4) * 12 : 0;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${(y + dy).toFixed(1)}" rx="3.4" ry="12" fill="none" stroke="#8C969B" stroke-width="1.8"/>`;
  }
  return s + note(cx, base - 10, t);
}
function corkWaterK(v: Vessel, cx: number, base: number) { return big(B.rippleTray(cx, base - 26), cx, base - 26, 1.2) + scaled(B.cork(cx, base - 40), cx, base - 40, .7) + note(cx, base - 10, v.props.text ?? ''); }
function railsK(v: Vessel, cx: number, base: number) {
  return big(B.rails(cx, base - 26) + B.copperRod(cx - 8, base - 28), cx, base - 26, 1.15) + note(cx, base - 10, v.props.text ?? '');
}
function eurekaK(v: Vessel, cx: number, base: number) { return big(B.eureka(cx - 8, base, v.props.level ?? 0), cx, base, 1.45); }
function troughK(v: Vessel, cx: number, base: number) {
  let s = big(B.trough(cx, base), cx, base, 1.35);
  if (v.props.bubbles) s += bubbles(cx, base - 36, base - 8, 70);
  return s;
}
function hydrillaK(v: Vessel, cx: number, base: number) {
  const p = v.props;
  let s = beaker({ ...v, props: { level: p.level ?? .7, colour: p.colour } }, cx, base);
  s += `<path d="M${cx - 24} ${base - 8} L${cx - 4} ${base - 40} V${base - 60} H${cx + 4} V${base - 40} L${cx + 24} ${base - 8}" ${GLASS}/>`;
  s += `<rect x="${cx - 7}" y="${base - 110}" width="14" height="54" rx="7" ${GLASS}/>`;
  s += Array.from({ length: 5 }, (_, i) => { const px = cx - 10 + i * 5, py = base - 14 - i * 4; return `<path d="M${px - 5} ${py - 3} l10 6 M${px - 5} ${py + 3} l10 -6" stroke="#4E9A3E" stroke-width="1.8"/>`; }).join('') + `<line x1="${cx - 12}" y1="${base - 10}" x2="${cx + 10}" y2="${base - 30}" stroke="#3E7A2E" stroke-width="2"/>`;
  if (p.bubbles) s += bubbles(cx, base - 104, base - 46, 8) + `<rect x="${cx - 5}" y="${base - 108}" width="10" height="18" rx="5" fill="#fff" opacity=".6"/>`;
  return s;
}
function genFlaskK(v: Vessel, cx: number, base: number) {
  const p = v.props, L = p.level ?? 0, r = 34, cy = base - r, dy = Math.sqrt(r * r - 64), fy = r - 3, fx = Math.sqrt(r * r - fy * fy);
  let s = `<clipPath id="gf-${v.id}"><circle cx="${cx}" cy="${cy}" r="${r - 1}"/></clipPath>`;
  if (L > 0) s += `<rect x="${cx - r}" y="${base - 3 - 2 * r * L}" width="${2 * r}" height="${2 * r * L}" fill="${p.colour ?? '#EEF6FA'}" clip-path="url(#gf-${v.id})"/>`;
  if (p.solid) s += [-14, -4, 6, 14].map((d) => `<circle cx="${cx + d}" cy="${base - 7}" r="4" fill="${p.solid}"/>`).join('');
  if (p.bubbles && L > 0) s += bubbles(cx, base - 2 * r * L, base - 8, 40);
  s += `<path d="M${cx - 8} ${base - 96} V${cy - dy} A${r} ${r} 0 0 0 ${cx - fx} ${cy + fy} H${cx + fx} A${r} ${r} 0 0 0 ${cx + 8} ${cy - dy} V${base - 96}" ${GLASS}/><rect x="${cx - 10}" y="${base - 100}" width="20" height="10" rx="2" fill="#B5643A"/>`;
  // Thistle funnel: cup above the stopper, stem reaching below the acid so no gas escapes through it.
  s += `<path d="M${cx - 18} ${base - 124} H${cx + 10} L${cx} ${base - 112} H${cx - 8} Z" ${GLASS}/><ellipse cx="${cx - 4}" cy="${base - 106}" rx="5" ry="6" ${GLASS}/><rect x="${cx - 6}" y="${base - 100}" width="4" height="92" ${GLASS}/>`;
  s += B.glassPath(`M${cx + 5} ${base - 92} V${base - 112} H${cx + 50} V${base - 40}`);
  return s;
}
function distilK(v: Vessel, cx: number, base: number) { return big(B.distillation(cx, base - 4), cx, base - 4, 1.35) + (v.props.flame ? flameUnder(cx - 43, base - 8) : ''); }
function leafFlaskK(v: Vessel, cx: number, base: number) {
  const leafSvg = B.leafShape(cx, base, v.props.colour ?? '#4E9A3E');
  return big(B.conical(cx, base, { level: .45 }), cx, base, 1.5) + `<g transform="translate(${cx} ${base - 72}) rotate(90) scale(.8) translate(${-cx} ${-(base - 26)})">${leafSvg}</g>` +
    `<path d="M${cx - 9} ${base - 84} h18 l-2 12 h-14 Z" fill="#C49A6C" stroke="#8A6A3A"/><line x1="${cx}" y1="${base - 84}" x2="${cx}" y2="${base - 72}" stroke="#8A6A3A"/>`;
}
function narrowFlaskK(v: Vessel, cx: number, base: number) {
  const p = v.props, L = p.level ?? 0, col = p.colour ?? '#EEF6FA', k = 1.6, top = base - 60 * k;
  const rise = Math.max(0, Math.min(1, (L - .8) / .2));
  return big(B.roundFlask(cx, base, { r: 17, neck: 8, col, level: Math.min(.92, L) }) + `<rect x="${cx - 5.5}" y="${base - 46}" width="11" height="7" rx="1" fill="#B5643A"/>`, cx, base, k) +
    `<rect x="${cx - 2}" y="${top}" width="4" height="${60 * k - 26 * k}" fill="#EAF4F8" stroke="#6E8796" stroke-width=".8"/>` +
    (L > 0 ? `<rect x="${cx - 1.2}" y="${base - 40 * k - rise * 30}" width="2.4" height="${rise * 30 + 6 * k}" fill="${col}"/>` : '');
}
function airFlaskK(v: Vessel, cx: number, base: number) {
  const k = 1.4;
  let s = big(B.roundFlask(cx - 20, base, { r: 17, neck: 8 }) + `<rect x="${cx - 25.5}" y="${base - 46}" width="11" height="7" rx="1" fill="#B5643A"/>`, cx - 20, base, k);
  s += big(B.beaker(cx + 36, base, { level: .6 }), cx + 36, base, k);
  s += B.glassPath(`M${cx - 20} ${base - 46 * k} V${base - 84} H${cx + 36} V${base - 12}`);
  if (v.props.bubbles) s += bubbles(cx + 36, base - 30, base - 8, 14);
  return s;
}

const B = BENCH;
/** The number in an instrument's reading, e.g. "1.20 A" → 1.2; 0 when there is none yet. */
const num = (v: Vessel) => { const n = parseFloat(String(v.props.text ?? '')); return Number.isFinite(n) ? n : 0; };
const offScale = (v: Vessel) => /off scale/i.test(String(v.props.text ?? ''));
const DRAW: Record<string, (v: Vessel, cx: number, base: number) => string> = {
  tube, beaker, flask, vflask, dish, lid, meter, bulb, leaf, device, slide, flower, pot, ramp, lever, screen, funnel, paper, cell,
  microscope: microscopeK, tuber: tuberK, ribbon: ribbonK, sodium: obj(B.sodiumOil), block: blockK, egg: obj(B.egg), key: keyK, slinky: slinkyK,
  corkwater: corkWaterK, ballring: obj(B.ballRing), rails: railsK,
  thermometer: (v, cx, base) => gauge((x, g) => B.thermometer(x, g, (num(v) + 10) / 120), 1.25)(v, cx, base),
  stopwatch: (v, cx, base) => gauge((x, g) => B.stopwatch(x, g, num(v)), 1.25)(v, cx, base),
  springbal: (v, cx, base) => gauge((x, g) => B.springBalance(x, g, 1, num(v) / 10), 1.25)(v, cx, base),
  balance: (v, cx, base) => big(B.balance(cx, base - 10, v.props.text ?? ''), cx, base - 10, 1.7),
  ammeter: (v, cx, base) => gauge((x, g) => B.meterArt(x, g, 'A', offScale(v) ? 1.08 : num(v) / 1.5), 1.2)(v, cx, base),
  voltmeter: (v, cx, base) => gauge((x, g) => B.meterArt(x, g, 'V', offScale(v) ? 1.08 : num(v) / 7.5), 1.2)(v, cx, base),
  tally: obj(B.tally, 1.1), rule: gauge(B.metreRule, 1.15),
  eureka: eurekaK, trough: troughK, hydrilla: hydrillaK, genflask: genFlaskK, distil: distilK, leafflask: leafFlaskK, narrowflask: narrowFlaskK, airflask: airFlaskK,
};
/** Every bench kind the lab data may use. */
export const BENCH_KINDS = Object.keys(DRAW);

/** The whole bench: up to three items per row, one or two rows, each with its label underneath. */
export function drawBench(vessels: Vessel[]): string {
  let s = '<rect width="400" height="500" fill="url(#wall)"/><rect y="452" width="400" height="48" fill="#3A4A54"/><rect y="446" width="400" height="8" fill="#5B6D77"/>';
  const rows = vessels.length > 3 ? 2 : 1;
  const perRow = Math.ceil(vessels.length / rows);
  vessels.forEach((v, i) => {
    const row = Math.floor(i / perRow), col = i % perRow, n = row === rows - 1 ? vessels.length - perRow * (rows - 1) : perRow;
    const cx = 200 + (col - (n - 1) / 2) * (380 / Math.max(n, 1)) * (n === 1 ? 0 : 1);
    const base = rows === 1 ? 380 : row === 0 ? 200 : 395;
    s += `<g aria-label="${esc(v.label)}">${(DRAW[v.kind] ?? device)(v, cx, base)}${wrapText(cx, base + 38, v.label, 10.5, 20)}</g>`;
  });
  return s;
}
