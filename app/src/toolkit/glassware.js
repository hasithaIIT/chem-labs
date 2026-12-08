/**
 * Shared equipment toolkit: SVG drawings of glassware, bottles and instruments.
 * Every lab draws with these, so a burette looks and behaves the same in every practical.
 * createToolkit takes the lab's reagent colours.
 */
export function createToolkit(C) {
let CPN = 0;
const DEFS = `<defs><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset=".45" stop-color="#d6e8ef" stop-opacity=".25"/><stop offset="1" stop-color="#b9d3dd" stop-opacity=".45"/></linearGradient><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6F0F2"/><stop offset="1" stop-color="#D3E2E6"/></linearGradient></defs>`;
const G = 'fill="url(#gl)" stroke="#6E8796" stroke-width="1.6"';
/** Label text. With wrap set, names longer than 12 characters wrap onto two lines at the space nearest the middle. */
const txt = (x, y, t, fs = 11, wrap = false) => { const s = String(t); let body = s; if (wrap && s.length > 12 && s.includes(' ')) { const mid = s.length / 2; let at = -1; for (let i = 0; i < s.length; i++) if (s[i] === ' ' && (at < 0 || Math.abs(i - mid) < Math.abs(at - mid))) at = i; body = `<tspan x="${x}" dy="0">${s.slice(0, at)}</tspan><tspan x="${x}" dy="${fs + 1}">${s.slice(at + 1)}</tspan>`; } return `<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" fill="#24363F" text-anchor="middle" style="paint-order:stroke;stroke:#EEF4F5;stroke-width:3px">${body}</text>`; };
const txtW = (x, y, t, fs = 12) => `<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" fill="#FFFFFF" text-anchor="middle">${t}</text>`;
function vessel(shape, liquidTop, color, extra = '') { const id = 'cp' + (CPN++); return `<clipPath id="${id}"><path d="${shape}"/></clipPath>${color ? `<rect x="0" y="${liquidTop}" width="600" height="500" fill="${color}" clip-path="url(#${id})"/>${extra ? `<g clip-path="url(#${id})">${extra}</g>` : ''}` : ''}<path d="${shape}" ${G}/><path d="${shape}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" transform="translate(2 0)"/>`; }
function conical(x, b, fill, color, extra) { const sh = `M${x - 7} ${b - 82} H${x + 7} V${b - 56} L${x + 32} ${b - 6} Q${x + 34} ${b} ${x + 26} ${b} H${x - 26} Q${x - 34} ${b} ${x - 32} ${b - 6} L${x - 7} ${b - 56} Z`; return vessel(sh, b - 3 - fill * 52, fill > 0 ? color : null, extra); }
function beaker(x, b, w, h, fill, color, extra) { const sh = `M${x - w / 2} ${b - h} H${x + w / 2} V${b - 4} Q${x + w / 2} ${b} ${x + w / 2 - 4} ${b} H${x - w / 2 + 4} Q${x - w / 2} ${b} ${x - w / 2} ${b - 4} Z`; return vessel(sh, b - 2 - fill * (h - 6), fill > 0 ? color : null, extra) + `<path d="M${x - w / 2 + 3} ${b - h + 10} h6 M${x - w / 2 + 3} ${b - h + 20} h4 M${x - w / 2 + 3} ${b - h + 30} h6" stroke="#6E8796" stroke-width="1"/>`; }
function cylinder(x, b, vol, color) { return beaker(x, b - 6, 16, 96, Math.min(1, vol / 50), color) + `<rect x="${x - 14}" y="${b - 6}" width="28" height="6" rx="2" fill="#7E949D"/>`; }
function vflaskY(b, vol) { if (vol <= 0) return null; if (vol <= 225) return b - 2 - Math.pow(vol / 225, .75) * 54; return b - 56 - (vol - 225) * 1.7; }
function vflask(x, b, vol, color, stopper) { const sh = `M${x - 5} ${b - 130} H${x + 5} V${b - 55} A28 28 0 1 1 ${x - 5} ${b - 55} Z`; const y = vflaskY(b, vol); return vessel(sh, y ?? 0, y != null ? color : null) + `<line x1="${x - 7}" y1="${b - 98.5}" x2="${x + 7}" y2="${b - 98.5}" stroke="#24363F" stroke-width="1.4"/>` + (stopper ? `<rect x="${x - 6}" y="${b - 138}" width="12" height="10" rx="2" fill="#2B3E48"/>` : ''); }
function bottle(x, b, label, col, amber, solid) { const body = amber ? '#7A4B22' : '#EAF2F5'; const liq = amber ? '#4A2810' : col; return `<rect x="${x - 15}" y="${b - 62}" width="30" height="58" rx="7" fill="${body}" stroke="#536873" stroke-width="1.4"/>` + (solid ? `<rect x="${x - 13}" y="${b - 30}" width="26" height="24" rx="5" fill="${col}"/><circle cx="${x - 5}" cy="${b - 24}" r="2" fill="#fff" opacity=".6"/><circle cx="${x + 4}" cy="${b - 18}" r="2" fill="#fff" opacity=".6"/>` : `<rect x="${x - 13}" y="${b - 40}" width="26" height="34" rx="5" fill="${liq}"/>`) + `<rect x="${x - 6}" y="${b - 72}" width="12" height="11" fill="${body}" stroke="#536873" stroke-width="1.2"/><rect x="${x - 8}" y="${b - 80}" width="16" height="9" rx="2" fill="#24363F"/><rect x="${x - 13}" y="${b - 50}" width="26" height="13" rx="2" fill="#fff"/><text x="${x}" y="${b - 40.5}" font-size="7" font-weight="700" text-anchor="middle" fill="#24363F"${String(label).length > 7 ? ' textLength="23" lengthAdjust="spacingAndGlyphs"' : ''}>${label}</text><path d="M${x - 11} ${b - 58} v48" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`; }
function washBottle(x, b) { return `<path d="M${x - 13} ${b} V${b - 44} Q${x} ${b - 52} ${x + 13} ${b - 44} V${b} Z" fill="#F2F7F9" stroke="#536873" stroke-width="1.4"/><rect x="${x - 12}" y="${b - 30}" width="24" height="28" fill="${C.clear}"/><path d="M${x} ${b - 50} V${b - 60} L${x + 18} ${b - 70}" fill="none" stroke="#536873" stroke-width="3"/><rect x="${x - 10}" y="${b - 26}" width="20" height="10" rx="2" fill="#fff"/><text x="${x}" y="${b - 18.5}" font-size="6.5" font-weight="700" text-anchor="middle" fill="#24363F">H₂O</text>`; }
function funnel(x, y) { return `<path d="M${x - 16} ${y} H${x + 16} L${x + 3} ${y + 18} V${y + 34} H${x - 3} V${y + 18} Z" ${G}/>`; }
function dropper(x, b) { return `<path d="M${x - 2} ${b} L${x - 3} ${b - 40} H${x + 3} L${x + 2} ${b} Z" ${G}/><rect x="${x - 6}" y="${b - 58}" width="12" height="20" rx="6" fill="#D64545"/>`; }
function rod(x1, y1, x2, y2) { return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9FC0CC" stroke-width="4" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>`; }
function spatula(x, b) { return `<line x1="${x}" y1="${b}" x2="${x + 6}" y2="${b - 70}" stroke="#8A9CA5" stroke-width="3"/><rect x="${x - 4}" y="${b - 4}" width="9" height="16" rx="3" fill="#B6C6CC" transform="rotate(5 ${x} ${b})"/>`; }
function burette(x, top, len, R, bubble, hanging, tap = 0) { const y0 = top + 10, y50 = top + len - 8, yR = (r) => y0 + (r / 50) * (y50 - y0); let s = ''; if (R != null) { const ly = Math.max(top + 1, yR(R)); s += `<rect x="${x - 4.5}" y="${ly}" width="9" height="${top + len - ly}" fill="${C.kmno4}"/><path d="M${x - 4.5} ${top + len} L${x - 1.5} ${top + len + 22} H${x + 1.5} L${x + 4.5} ${top + len} Z" fill="${C.kmno4}"/>`; if (bubble) s += `<ellipse cx="${x}" cy="${top + len + 12}" rx="1.6" ry="3" fill="#fff"/>`; }
  s += `<path d="M${x - 6} ${top} H${x + 6} V${top + len} L${x + 2} ${top + len + 24} H${x - 2} L${x - 6} ${top + len} Z" ${G}/>`; for (let r = 0; r <= 50; r += 5) s += `<line x1="${x - 6}" x2="${x - (r % 10 ? 2 : 0)}" y1="${yR(r)}" y2="${yR(r)}" stroke="#24363F" stroke-width=".8"/>`; s += `<rect x="${x - 10}" y="${top + len + 3}" width="20" height="5" rx="2" fill="#24363F"/><rect x="${x + 8}" y="${top + len + 1}" width="5" height="9" rx="2" fill="#E8A33D" transform="rotate(${tap * .9} ${x + 10} ${top + len + 5})"/>`; if (hanging) s += `<ellipse cx="${x}" cy="${top + len + 27}" rx="2.2" ry="3" fill="${C.kmno4}"/>`; return s; }
function pipetteArt(x, top, vol) { return `<path d="M${x - 2} ${top} H${x + 2} V${top + 50} Q${x + 9} ${top + 58} ${x + 9} ${top + 70} Q${x + 9} ${top + 82} ${x + 2} ${top + 88} V${top + 145} L${x} ${top + 152} L${x - 2} ${top + 145} V${top + 88} Q${x - 9} ${top + 82} ${x - 9} ${top + 70} Q${x - 9} ${top + 58} ${x - 2} ${top + 50} Z" ${G}/>` + (vol > 0 ? `<rect x="${x - 7}" y="${top + 56}" width="14" height="94" fill="${C.fe}" opacity=".9"/>` : '') + `<line x1="${x - 4}" x2="${x + 4}" y1="${top + 30}" y2="${top + 30}" stroke="#24363F"/><circle cx="${x}" cy="${top - 10}" r="9" fill="#D64545"/><rect x="${x - 3}" y="${top - 3}" width="6" height="6" fill="#B03030"/>`; }
function shelfRow(y, w = 372) { return `<rect x="14" y="${y}" width="${w}" height="9" rx="2" fill="#9FB3BB"/><rect x="14" y="${y + 9}" width="${w}" height="4" fill="#7E949D"/>`; }
function ppts(x, b, n, col) { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${x - 18 + (i * 37) % 36}" cy="${b - 4 - (i % 3) * 2}" r="2" fill="${col}"/>`; return s; }
const hit = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" fill-opacity="0.001"/>`;
const tick = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#0E7C74"/><path d="M${x - 4} ${y} l3 3 l5 -6" stroke="#fff" stroke-width="2" fill="none"/>`;
function itemArt(id, x, b) { switch (id) {
  case 'burette': return burette(x, b - 120, 96, null, 0, 0);
  case 'funnel': return funnel(x, b - 36);
  case 'pipette': return pipetteArt(x, b - 112, 0).replace('', '');
  case 'vflask': return vflask(x, b, 0, null, 1);
  case 'beakerA': case 'beakerB': return beaker(x, b, 36, 46, 0);
  case 'wbeaker': return beaker(x, b, 30, 36, 0) + txt(x, b - 12, 'W', 9);
  case 'conical': return conical(x, b, 0);
  case 'mcyl': return cylinder(x, b, 0);
  case 'rod': return rod(x - 14, b - 4, x + 10, b - 80);
  case 'dropper': return dropper(x, b);
  case 'wbottle': return `<rect x="${x - 12}" y="${b - 26}" width="24" height="26" rx="4" ${G}/><rect x="${x - 14}" y="${b - 32}" width="28" height="7" rx="2" fill="#9FB3BB"/>`;
  case 'spatula': return spatula(x - 3, b - 6);
  case 'washb': return washBottle(x, b);
  case 'tile': return `<rect x="${x - 22}" y="${b - 6}" width="44" height="6" rx="1" fill="#fff" stroke="#9FB3BB"/>`;
  case 'clamp': return `<rect x="${x - 20}" y="${b - 6}" width="40" height="6" fill="#536873"/><rect x="${x - 2}" y="${b - 110}" width="4" height="105" fill="#7E949D"/><rect x="${x}" y="${b - 90}" width="20" height="4" fill="#536873"/>`;
  case 'ttube': return [0, 10, 20].map((d) => `<path d="M${x - 14 + d} ${b - 56} h7 v44 a3.5 3.5 0 0 1 -7 0 Z" ${G}/>`).join('');
  case 'cruc': return `<path d="M${x - 14} ${b - 22} H${x + 14} L${x + 10} ${b} H${x - 10} Z" fill="#F1EDE4" stroke="#8C8577"/>`;
  default: return `<path d="M${x - 12} ${b - 80} H${x + 12} L${x + 16} ${b - 40} L${x + 2} ${b - 14} V${b} H${x - 2} V${b - 14} L${x - 16} ${b - 40} Z" ${G}/>`; } }


const resetClip = () => { CPN = 0; };
return { DEFS, G, txt, txtW, vessel, conical, beaker, cylinder, vflaskY, vflask, bottle, washBottle, funnel, dropper, rod, spatula, burette, pipetteArt, shelfRow, ppts, hit, tick, itemArt, resetClip };
}
