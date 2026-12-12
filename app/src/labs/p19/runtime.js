import { createToolkit } from '../../toolkit/glassware.js';
import { r2, r20, sci, mix, parseNum } from '../../engine/numbers';
import { evalCond } from '../../engine/conditions';
import { briefingCard, briefingStep } from '../../toolkit/briefing';
import { enhanceSheets } from '../../toolkit/sheet';
import '../../toolkit/lab.css';

/**
 * Runtime for redox titration labs (first used by Practical 19).
 * Everything specific to the practical comes from its lab.json data pack.
 * mount() draws the lab into root and returns { unmount }.
 */
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const MARKUP = (d) => `<header class="top">
<div><button class="chip exit" id="exitLab" type="button">← All labs</button><h1>SL Science Lab · Practical ${esc(String(d.number))}</h1><p>${esc(d.shortTitle)}</p></div>
<div class="meta"><button class="chip overview" id="overview" type="button">Overview</button><span class="chip" id="mode">Practice</span><span class="chip" id="stars">★★★</span><span class="chip">Mistakes <b id="mcount">0</b></span><span class="chip">Steps <b id="scount">0</b></span></div>
</header>
<div class="wrap">
<main class="col">
<div class="hint" id="hint">Loading the lab…</div>
<div class="stage" id="stage"><svg id="sc" viewBox="0 0 400 500" role="img" aria-label="Lab scene"></svg><button class="back" id="back" type="button">← Lab map</button></div>
<div id="calc"></div>
<div class="acts" id="acts"></div>
<div class="tray" id="tray"></div>
</main>
<aside class="steps" id="steps" aria-label="Practical steps"></aside>
</div>
<div id="ov"></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
`;

export function mount(root, data, ctx) {
const cleanups = [];
const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); cleanups.push(() => t.removeEventListener(ev, fn, opt)); };
root.innerHTML = MARKUP(data);
root.classList.add('lab-root');
const $ = (id) => document.getElementById(id);
const svg = $('sc');
const K = data.constants;
const MOHR = K.molarMassMohr, CK = K.cKMnO4, BOTTLE = K.weighingBottleMass;
const C = data.colours;
const { DEFS, G, txt, txtW, vessel, conical, beaker, cylinder, vflaskY, vflask, bottle, washBottle, funnel, dropper, rod, spatula, burette, pipetteArt, shelfRow, ppts, hit, tick, itemArt, resetClip } = createToolkit(C);
const ZONES = data.zones;
const GLASS = data.glassware.map((g) => ({ id:g.id, n:g.name, s:g.short, need:g.needed ? 1 : 0 }));
const CHEMS = data.chemicals.map((c) => ({ id:c.id, n:c.name, s:c.short, lab:c.label || c.short, col:c.colour, amber:c.amberBottle ? 1 : 0, solid:c.solid ? 1 : 0, need:c.needed ? 1 : 0 }));
const WASHABLE = data.washable;
const FNS = { allNeededGlass:(s) => GLASS.filter((g) => g.need).every((g) => s.inv[g.id]), allWashed:(s) => WASHABLE.every((g) => s.washed[g]), concordant:(s) => concordant(s) != null };
const STEPS = data.steps.map((st) => [st.phase, st.title, st.zone, (s) => evalCond(st.done, s, FNS), st.why]);
let saveTick = 0;
const snapshot = () => Object.assign({}, JSON.parse(JSON.stringify(S)), { timer:null, modal:null });

const NAME = {}; GLASS.forEach((g) => NAME[g.id] = g.n); CHEMS.forEach((c) => NAME[c.id] = c.n);


function fresh() { return { scene:'map', at:'entry', mode:'practice', ppe:{coat:0,goggles:0,gloves:0}, inv:{}, washed:{}, sel:null,
  bal:{zeroed:0,offset:0.0021,onPan:0,doors:1,stable:0,salt:0,tipped:0,residue:0,m1:null,m2:null},
  bA:{salt:0,acid:0,diss:0,vol:0,resid:0,empty:0}, mc:{vol:0,acid:0}, vf:{vol:0,solute:0,transferred:0,rinses:0,funnelRinsed:0,madeUp:0,mixed:0,over:0,trueVol:250},
  bB:{vol:0,rinsed:0,dil:1}, funnelAt:null, under:null, tap:0, wasOpen:0, dropAcc:0,
  bu:{R:null,rinses:0,rinsing:0,tilted:0,filled:0,bubble:1,hanging:0,dil:1,burst:0},
  pi:{vol:0,suck:0,rinses:0,tilted:0,wiped:0,touched:0,full:0,del:0},
  co:{fe:0,acid:0,added:0,brown:0,flash:0,water:0}, swirl:1, eye:0,
  cur:{initial:null,veq:null,checked:0,over:0,hangErr:0}, titres:[], mistakes:[], f:{}, intro:1, brief:0, review:0, modal:null, timer:null,
  calc:{a:['','','','',''], checked:0} }; }
let S = fresh();
let HOLD = null, DRAG = null, TOASTT = null, lastOv = null, lastActs = null, lastCalc = null;

const exam = () => S.mode === 'exam';
function accurate(s) { return s.titres.filter((t) => !t.rough); }
function concordant(s) { const t = accurate(s).map((x) => x.titre); let best = null; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const d = Math.abs(t[i] - t[j]); if (d <= 0.101 && (!best || d < best.d)) best = { d, a:t[i], b:t[j] }; } return best; }
function mistake(key, text, why) { if (S.mistakes.some((m) => m.key === key)) return; S.mistakes.push({ key, text, why }); if (!exam()) toast(text, why, true); }
function toast(text, why, bad) { const t = $('toast'); t.className = 'toast' + (bad ? ' bad' : ''); t.innerHTML = ''; t.append(text); if (why && !exam()) { const e = document.createElement('em'); e.textContent = why; t.append(e); } t.style.display = 'block'; clearTimeout(TOASTT); TOASTT = setTimeout(() => { t.style.display = 'none'; }, bad ? 6500 : 3800); }
function timer(key, label, why, secs) { S.timer = { key, label, why, left:secs, total:secs, speed:1 }; render(); }
function feConc() { return S.vf.solute / MOHR / (S.vf.trueVol / 1000); }
const randEye = () => (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .35);

const DONE = {
  drain: () => { S.modal = { t:'blow' }; },
  steady: () => { S.bal.stable = 1; },
  pink: () => { S.cur.checked = 1; toast('The pink lasted 30 seconds. Read the burette and record the final value.'); },
  wash: () => { const id = S.washing; if (id === 'all') WASHABLE.forEach((g) => { if (S.inv[g]) S.washed[g] = 1; }); else S.washed[id] = 1; S.washing = null; },
  clean: () => { S.f.clean = 1; toast('Waste poured into the aqueous metal waste and glassware returned. Lab finished.'); }
};

/* ---------- scenes ---------- */
function sMap() { let s = `<rect width="400" height="500" fill="#C9D9DD"/><rect x="10" y="10" width="380" height="480" rx="14" fill="#EEF4F5" stroke="#9FB3BB"/>`;
  ZONES.forEach((z) => { const c = z.lock ? '#E3E9EB' : (z.id === 'bench' ? '#D6EFEB' : (['chem','glass'].includes(z.id) ? '#E6E9FB' : (['safety','entry','waste'].includes(z.id) ? '#FCEBD5' : '#DDF1EC'))); s += `<g data-tap="zone:${z.id}" style="cursor:pointer"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="10" fill="${c}" stroke="#7E949D"/>${txt(z.x + z.w / 2, z.y + z.h / 2 + 4 - (z.name.length * 6.6 > z.w - 12 ? 6 : 0), z.name, 12, z.name.length * 6.6 > z.w - 12)}</g>`; });
  const z = ZONES.find((q) => q.id === S.at); return s + `<g id="av" transform="translate(${z.x + z.w / 2} ${z.y + z.h / 2 - 18})"><circle r="11" fill="#0E7C74" stroke="#fff" stroke-width="3"/><circle r="4" cy="-2" fill="#fff"/></g>`; }
function sEntry() { const p = S.ppe; let s = `<rect width="400" height="500" fill="url(#wall)"/><rect y="440" width="400" height="60" fill="#B7C7CC"/>` + txt(150, 36, 'Tap each item to put it on', 14);
  s += `<g transform="translate(200 120)"><circle cy="20" r="26" fill="#E9C29B"/><rect x="-40" y="50" width="80" height="150" rx="26" fill="${p.coat ? '#FFFFFF' : '#5B7FA6'}" stroke="#8CA0AA"/>${p.goggles ? '<rect x="-24" y="10" width="48" height="16" rx="8" fill="#BFE6F2" stroke="#24363F" stroke-width="2"/>' : '<circle cx="-9" cy="18" r="3" fill="#24363F"/><circle cx="9" cy="18" r="3" fill="#24363F"/>'}<rect x="-58" y="120" width="20" height="26" rx="8" fill="${p.gloves ? '#7DA7E8' : '#E9C29B'}"/><rect x="38" y="120" width="20" height="26" rx="8" fill="${p.gloves ? '#7DA7E8' : '#E9C29B'}"/><rect x="-30" y="200" width="22" height="60" fill="#3A4C56"/><rect x="8" y="200" width="22" height="60" fill="#3A4C56"/></g>`;
  if (!p.coat) s += `<g data-tap="ppe:coat" style="cursor:pointer">${hit(20, 100, 90, 170)}<line x1="40" x2="90" y1="110" y2="110" stroke="#536873" stroke-width="4"/><path d="M48 112 L82 112 L92 250 L38 250 Z" fill="#fff" stroke="#8CA0AA"/>${txt(65, 270, 'Lab coat')}</g>`;
  if (!p.goggles) s += `<g data-tap="ppe:goggles" style="cursor:pointer">${hit(300, 100, 90, 70)}<rect x="312" y="120" width="66" height="26" rx="13" fill="#BFE6F2" stroke="#24363F" stroke-width="3"/>${txt(345, 168, 'Goggles')}</g>`;
  if (!p.gloves) s += `<g data-tap="ppe:gloves" style="cursor:pointer">${hit(300, 220, 90, 80)}<rect x="306" y="232" width="78" height="44" rx="6" fill="#7DA7E8" stroke="#3F5F92"/>${txt(345, 296, 'Nitrile gloves')}</g>`;
  if (p.coat && p.goggles && p.gloves) s += txt(200, 420, 'Ready. Head to the glassware store.', 14); return s; }
function sGlass() { let s = `<rect width="400" height="500" fill="url(#wall)"/>` + shelfRow(150) + shelfRow(300) + shelfRow(450);
  GLASS.forEach((g, i) => { const row = Math.floor(i / 7), col = i % 7; const x = 32 + col * 56, b = [150, 300, 450][row]; const has = S.inv[g.id];
    s += `<g data-tap="take:${g.id}" style="cursor:pointer;opacity:${has ? .35 : 1}">${hit(x - 27, b - 125, 54, 145)}${itemArt(g.id, x, b)}${txt(x, b + 26, g.s, 9.5, true)}${has ? tick(x + 16, b - 10) : ''}</g>`; }); return s; }
function sChem() { let s = `<rect width="400" height="500" fill="#D8E0EE"/><rect x="10" y="40" width="380" height="430" rx="8" fill="#E9EDF6" stroke="#9AA6C4"/>` + txt(200, 64, 'Stored by compatibility, never alphabetically', 12) + shelfRow(190) + shelfRow(340);
  const pos = [[70,190],[150,190],[240,190],[70,340],[150,340],[240,340],[330,340]];
  CHEMS.forEach((c, i) => { const [x, b] = pos[i]; const has = S.inv[c.id]; s += `<g data-tap="take:${c.id}" style="cursor:pointer;opacity:${has ? .35 : 1}">${hit(x - 32, b - 92, 64, 120)}${bottle(x, b, c.lab, c.col, c.amber, c.solid)}${txt(x, b + 26, c.s, 9.5, true)}${has ? tick(x + 18, b - 10) : ''}</g>`; });
  return s + txt(330, 150, 'Oxidisers kept', 10) + txt(330, 164, 'apart from', 10) + txt(330, 178, 'reducing salts', 10); }
function sWash() { let s = `<rect width="400" height="500" fill="url(#wall)"/><rect x="40" y="62" width="320" height="14" rx="4" fill="#B6C6CC"/><path d="M200 76 V96 Q200 106 212 106" stroke="#7E949D" stroke-width="7" fill="none"/>` + txt(150, 30, 'Tap an item to wash it', 13) + txt(150, 48, 'Scrub, tap water, then distilled water', 11) + shelfRow(220) + shelfRow(345) + shelfRow(470);
  const items = WASHABLE.filter((g) => S.inv[g]); items.forEach((g, i) => { const row = Math.floor(i / 5), bx = 46 + (i % 5) * 77, bb = [220, 345, 470][row];
    s += `<g data-tap="wash:${g}" style="cursor:pointer">${hit(bx - 36, bb - 122, 72, 130)}${itemArt(g, bx, bb)}${S.washed[g] ? tick(bx - 18, bb - 12) : ''}</g>`; });
  if (!items.length) s += txt(200, 200, 'Collect glassware from the glassware store first.', 13); return s; }
function balRead() { const b = S.bal; const m = (b.zeroed ? 0 : b.offset) + (b.onPan ? BOTTLE + b.salt : 0); const noise = b.doors || !b.stable ? (Math.random() - .5) * 0.004 : 0; return (m + noise).toFixed(4) + ' g'; }
function sBal() { const b = S.bal; let s = `<rect width="400" height="500" fill="url(#wall)"/><rect y="360" width="400" height="140" fill="#3A4A54"/><rect y="352" width="400" height="12" fill="#5B6D77"/>` + txt(150, 30, 'Analytical balance', 13) + txt(150, 48, 'On an anti-vibration bench', 11);
  s += `<rect x="70" y="300" width="260" height="56" rx="8" fill="#E7ECEE" stroke="#7E949D"/><rect x="226" y="312" width="94" height="32" rx="4" fill="#1E2B32"/><text x="273" y="334" font-size="15" font-family="monospace" fill="#7FE0D3" text-anchor="middle">${balRead()}</text>`;
  s += `<rect x="80" y="120" width="160" height="180" fill="#E6F3F7" fill-opacity=".45" stroke="#7E949D" stroke-width="2"/>${b.doors ? '<rect x="240" y="120" width="70" height="180" fill="#E6F3F7" fill-opacity=".3" stroke="#7E949D" stroke-width="2" stroke-dasharray="5 4"/>' : '<line x1="240" y1="120" x2="240" y2="300" stroke="#7E949D" stroke-width="3"/>'}<ellipse cx="160" cy="290" rx="52" ry="7" fill="#AEBBC1"/>`;
  const bot = (x, y, salt) => `<rect x="${x}" y="${y}" width="28" height="28" rx="4" ${G}/>` + (salt > 0 ? `<rect x="${x + 2}" y="${y + 26 - Math.min(16, salt * 1.6)}" width="24" height="${Math.min(16, salt * 1.6)}" fill="#CFE3B8"/>` : '');
  if (S.inv.wbottle) s += b.onPan ? bot(146, 260, b.salt) : `<g>${bot(330, 324, b.salt)}</g>`;
  if (S.inv.mohr) s += `<g>${bottle(40, 350, 'Mohr’s salt', '#CFE3B8', 0, 1)}</g>`; if (S.inv.spatula) s += spatula(355, 350).replace('x1', 'x1');
  s += txtW(200, 395, b.doors ? 'Doors open: the reading drifts' : (b.stable ? 'Doors closed: reading steady' : 'Doors closed: wait for it to settle'), 13);
  s += txtW(200, 425, `Notebook: full bottle ${b.m1 != null ? b.m1.toFixed(4) + ' g' : '—'} · empty bottle ${b.m2 != null ? b.m2.toFixed(4) + ' g' : '—'}`, 12);
  if (b.m1 != null && b.m2 != null) s += txtW(200, 450, `Mass of salt = ${(b.m1 - b.m2).toFixed(4)} g`, 13); return s; }
function coColor() { const c = S.co; if (c.brown) return C.brown; const veq = S.cur.veq; let base = c.added > 0 && veq ? mix(C.fe, C.feY, c.added / veq) : (c.fe ? C.fe : C.clear); if (veq && c.added >= veq) base = mix(C.pinkLo, C.pinkHi, (c.added - veq) / 0.6); return c.flash > 0.02 ? mix(base, C.kmno4, c.flash * .55) : base; }
function sBench() { resetClip(); let s = `<rect width="520" height="500" fill="url(#wall)"/><rect x="250" y="150" width="262" height="8" rx="2" fill="#9FB3BB"/><rect y="340" width="520" height="18" fill="#56707C"/><rect y="358" width="520" height="142" fill="#2F3D46"/><line x1="0" x2="520" y1="430" y2="430" stroke="#26333A"/>`;
  const X = { bu:100, pi:160, vf:215, bA:272, bB:322, mc:362, co:420, wb:482 };
  if (S.inv.clamp) s += `<rect x="24" y="334" width="80" height="8" rx="2" fill="#536873"/><rect x="40" y="30" width="6" height="306" fill="#8A9CA5"/><rect x="42" y="62" width="58" height="5" fill="#536873"/><rect x="42" y="200" width="58" height="5" fill="#536873"/>`;
  if (S.inv.burette) s += `<g data-drop="burette">${hit(65, 10, 70, 140)}${burette(X.bu, 40, 220, S.bu.R, S.bu.bubble, S.bu.hanging, S.tap)}${S.funnelAt === 'burette' ? `<g data-drag="funnel" style="cursor:grab">${hit(80, 10, 40, 40)}${funnel(X.bu, 14)}</g>` : ''}</g>`;
  if (S.inv.tile) s += `<rect x="66" y="333" width="68" height="7" rx="1" fill="#fff" stroke="#9FB3BB"/>`;
  s += `<g data-drop="under">${hit(62, 270, 76, 66)}</g>`;
  const coDraw = (x) => { const tot = S.co.fe + (S.co.acid ? 10 : 0) + S.co.added + S.co.water; const fl = Math.min(.95, tot / 110); const extra = (S.co.brown ? ppts(x, 333, 10, '#5A3A1E') : '') + (S.co.flash > .25 ? `<ellipse cx="${x}" cy="${333 - fl * 52 + 6}" rx="${10 * S.co.flash}" ry="4" fill="${C.kmno4}" opacity="${S.co.flash}"/>` : ''); return `<g data-drag="conical" data-drop="conical" style="cursor:grab">${hit(x - 36, 240, 72, 100)}${conical(x, 333, fl, coColor(), extra)}${S.under === 'conical' && S.swirl && S.co.fe ? `<path d="M${x - 40} 312 q-6 8 0 16 M${x + 40} 312 q6 8 0 16" stroke="#0E7C74" stroke-width="2" fill="none"/>` : ''}</g>`; };
  const wbDraw = (x) => `<g data-drag="wbeaker" data-drop="wbeaker" style="cursor:grab">${hit(x - 18, 290, 36, 50)}${beaker(x, 336, 30, 40, Math.min(.85, (S.wbVol || 0) / 60), C.kmno4)}${txt(x, 324, 'W', 9)}</g>`;
  if (S.inv.conical) s += coDraw(S.under === 'conical' ? X.bu : X.co);
  if (S.inv.wbeaker) s += wbDraw(S.under === 'wbeaker' ? X.bu : X.wb);
  if (S.inv.pipette) s += `<g data-drag="pipette" data-drop="pipette" style="cursor:grab">${hit(X.pi - 13, 160, 26, 180)}<rect x="${X.pi - 13}" y="326" width="26" height="8" rx="2" fill="#536873"/>${pipetteArt(X.pi, 178, S.pi.full ? 25 : 0)}</g>`;
  if (S.inv.vflask) s += `<g data-drag="vflask" data-drop="vflask" style="cursor:grab">${hit(X.vf - 30, 190, 60, 150)}${vflask(X.vf, 336, S.vf.vol, C.fe, S.vf.madeUp)}${S.funnelAt === 'vflask' ? `<g data-drag="funnel" style="cursor:grab">${hit(X.vf - 20, 180, 40, 40)}${funnel(X.vf, 186)}</g>` : ''}</g>`;
  if (S.inv.beakerA) { const f = S.bA.vol > 0 ? Math.min(.85, S.bA.vol / 70) : (S.bA.salt ? .1 : 0); const ex = S.bA.salt && S.bA.diss < 1 && S.bA.vol > 0 ? ppts(X.bA, 334, Math.round(9 * (1 - S.bA.diss)), '#B7D39A') : (S.bA.salt && !S.bA.vol ? ppts(X.bA, 334, 9, '#B7D39A') : ''); s += `<g data-drag="beakerA" data-drop="beakerA" style="cursor:grab">${hit(X.bA - 22, 270, 44, 70)}${beaker(X.bA, 336, 40, 52, f, C.fe, ex)}${S.inv.rod && !S.vf.transferred ? rod(X.bA - 6, 330, X.bA + 18, 262) : ''}${txtW(X.bA, 353, 'A', 10)}</g>`; }
  if (S.inv.beakerB) s += `<g data-drag="beakerB" data-drop="beakerB" style="cursor:grab">${hit(X.bB - 22, 270, 44, 70)}${beaker(X.bB, 336, 40, 52, Math.min(.8, S.bB.vol / 80), C.fe)}${txtW(X.bB, 353, 'B', 10)}</g>`;
  if (S.inv.mcyl) s += `<g data-drag="mcyl" data-drop="mcyl" style="cursor:grab">${hit(X.mc - 16, 230, 32, 110)}${cylinder(X.mc, 340, S.mc.vol, C.clear)}</g>`;
  if (S.inv.wbottle) s += `<g data-drag="salt" style="cursor:grab">${hit(470, 108, 40, 44)}<rect x="478" y="122" width="24" height="26" rx="4" ${G}/>${S.bal.salt > 0 && !S.bal.tipped ? `<rect x="480" y="134" width="20" height="12" fill="#CFE3B8"/>` : ''}</g>`;
  if (S.inv.funnel && !S.funnelAt) s += `<g data-drag="funnel" style="cursor:grab">${hit(234, 296, 36, 44)}${funnel(250, 302)}</g>`;
  [['kmno4', 272], ['h2so4', 314], ['washb', 360], ['dropper', 400]].forEach(([id, x]) => { if (!S.inv[id]) return; const c = CHEMS.find((q) => q.id === id); s += `<g data-drag="${id}" style="cursor:grab">${hit(x - 20, 64, 40, 92)}${id === 'washb' ? washBottle(x, 150) : id === 'dropper' ? dropper(x, 150) : bottle(x, 150, c.lab, c.col, c.amber)}</g>`; });
  if (S.inv.rod && S.vf.transferred) s += rod(436, 146, 456, 96);
  const rows = S.titres.map((t, i) => `<text x="${150 + i * 92}" y="378" font-size="11" fill="#B9CBD1">${t.rough ? 'Rough' : 'Run ' + i}</text><text x="${150 + i * 92}" y="394" font-size="13" font-family="monospace" fill="#fff">${r2(t.initial)}→${r2(t.final)}</text><text x="${150 + i * 92}" y="410" font-size="13" font-family="monospace" fill="#7FE0D3">${r2(t.titre)}</text>`).join('');
  s += `<rect x="6" y="366" width="128" height="48" rx="8" fill="#1E2B32"/><text x="70" y="384" font-size="10" fill="#B9CBD1" text-anchor="middle">Initial reading</text><text x="70" y="402" font-size="14" font-family="monospace" fill="#7FE0D3" text-anchor="middle">${S.cur.initial != null ? r2(S.cur.initial) + ' cm³' : '—'}</text>` + rows;
  if (S.sel) s += txtW(260, 470, `Holding: ${NAME[S.sel] || S.sel}. Tap where to use it.`, 12);
  return s; }
function sWaste() { let s = `<rect width="400" height="500" fill="url(#wall)"/><rect y="380" width="400" height="120" fill="#3A4A54"/>` + txt(150, 34, 'Waste station', 13) + txt(200, 100, 'Mn²⁺, Fe³⁺ and leftover KMnO₄ go', 12) + txt(200, 116, 'in the aqueous metal waste.', 12); [['Aqueous','Aqueous metal','#E8A33D',110],['Organic','Organic waste','#7DA7E8',210],['Broken','Broken glass','#9FB3BB',310]].forEach(([a, n, c, x]) => { s += `<rect x="${x - 40}" y="240" width="80" height="140" rx="8" fill="${c}" stroke="#536873"/><rect x="${x - 30}" y="262" width="60" height="30" rx="3" fill="#fff"/>${txt(x, 281, a, 10)}${txtW(x, 402, n, 11)}`; }); if (S.f.clean) s += txt(200, 170, 'All cleared. Well done.', 16); return s; }
function sInfo(z) { return `<rect width="400" height="500" fill="url(#wall)"/>${txt(200, 200, z.name, 18)}${txt(200, 230, z.lock || '', 12)}`; }
function sSafety() { return `<rect width="400" height="500" fill="url(#wall)"/><rect x="60" y="120" width="70" height="200" rx="6" fill="#2DB37A"/><circle cx="95" cy="170" r="22" fill="#fff"/>${txt(95, 340, 'Eyewash and shower')}<rect x="190" y="200" width="36" height="100" rx="14" fill="#D64545"/>${txt(208, 320, 'Fire extinguisher')}<rect x="270" y="150" width="80" height="60" rx="6" fill="#D64545"/>${txt(310, 230, 'Fire blanket')}${txt(200, 420, 'Splash in the eye? Rinse at the eyewash for 15 minutes.', 12)}`; }

/* ---------- actions ---------- */
const need = (ok, msg) => { if (!ok) toast(msg); return ok; };
function enter(id) { const z = ZONES.find((q) => q.id === id); if (z.lock) { S.at = id; S.scene = 'info:' + id; render(); return; }
  if (!['entry','safety'].includes(id) && !STEPS[0][3](S)) { toast('Put on your lab coat, goggles and gloves at the entrance first.', 'Nobody works in the lab without personal protective equipment.'); return; }
  const av = document.getElementById('av'); if (av) { av.style.transition = 'transform .45s ease'; av.setAttribute('transform', `translate(${z.x + z.w / 2} ${z.y + z.h / 2 - 18})`); } S.at = id; setTimeout(() => { S.scene = id; S.sel = null; render(); }, av ? 480 : 0); }
function tap(cmd) { const [k, v] = cmd.split(':');
  if (k === 'zone') return enter(v);
  if (k === 'ppe') { S.ppe[v] = 1; toast({ coat:'Lab coat on.', goggles:'Goggles on.', gloves:'Gloves on.' }[v]); }
  if (k === 'take') { const it = CHEMS.find((q) => q.id === v) || GLASS.find((q) => q.id === v); if (S.inv[v]) return; if (!it.need) { toast(`${it.n} is not needed for Practical 19. It stays on the shelf.`); return; } S.inv[v] = 1; toast(`${it.n} added to your tray.`); }
  if (k === 'wash') { if (S.washed[v]) { toast('Already clean.'); return; } S.washing = v; timer('wash', v === 'wbottle' ? 'Washing and drying the weighing bottle' : `Washing the ${NAME[v].toLowerCase()}`, v === 'wbottle' ? 'Wash, rinse with distilled water, then dry it in the oven and cool it in a desiccator. A wet bottle adds the mass of the water.' : 'Scrub with detergent, rinse with tap water, then rinse with distilled water. Clean glass drains with no droplets left on the walls.', v === 'wbottle' ? 5 : 3); return; }
  render(); }
function drop(d, t) { S.sel = null; const no = () => { toast('That doesn’t go there.'); render(); };
  if (d === t) return render();
  if (d === 'funnel') { if (t !== 'burette' && t !== 'vflask') return no(); S.funnelAt = t; toast(t === 'burette' ? 'Funnel placed in the burette.' : 'Funnel placed in the volumetric flask.'); }
  else if (d === 'conical' || d === 'wbeaker') { if (!['under','burette'].includes(t) && t !== S.under) return no(); S.under = d; toast(d === 'conical' ? 'Conical flask on the white tile under the burette.' : 'Waste beaker under the burette.'); }
  else if (d === 'salt') { if (t !== 'beakerA') return no(); if (!need(S.bal.m1 != null, 'Weigh the full bottle at the balance first.')) return render(); if (!need(!S.bal.tipped, 'The salt is already in beaker A.')) return render(); S.bal.residue = Math.round((0.008 + Math.random() * 0.012) * 10000) / 10000; S.bA.salt = S.bal.salt - S.bal.residue; S.bal.salt = S.bal.residue; S.bal.tipped = 1; S.bal.onPan = 0; S.bal.stable = 0; toast('Salt tipped into beaker A. A few crystals stay in the bottle, so reweigh the empty bottle.'); }
  else if (d === 'h2so4') { if (t === 'mcyl') { if (!S.washed.mcyl) mistake('dirtymc', 'The measuring cylinder was not washed.', 'Residue could contaminate the acid.'); S.modal = { t:'cyl', target: S.f.acid40 ? 10 : 40, eye:randEye() }; S.eye = S.modal.eye; return render(); } if (t === 'beakerA' || t === 'conical') { toast('Measure it in the measuring cylinder first.', 'Pour roughly from the stock bottle into the cylinder, read it at eye level, then pour.'); return render(); } if (t === 'burette') { mistake('acidbu', 'Wrong bottle! The burette is for KMnO₄.', 'Sulfuric acid in the burette would dilute the titrant.'); return render(); } return no(); }
  else if (d === 'mcyl') { if (!need(S.mc.vol > 0, 'Measure the acid in the cylinder first.')) return render(); if (t === 'beakerA') { if (!need(S.bA.salt > 0, 'Tip the salt into beaker A first.')) return render(); S.bA.acid += S.mc.vol; S.bA.vol += S.mc.vol; S.mc.vol = 0; S.f.acid40 = 1; toast('Acid poured onto the salt. Stir with the glass rod.'); } else if (t === 'conical') { if (!need(S.co.fe > 0, 'Pipette the Fe²⁺ solution into the flask first.')) return render(); S.co.acid = 1; S.f.acidCo = 1; S.mc.vol = 0; toast('About 10 cm³ of dilute H₂SO₄ added to the flask.'); } else return no(); }
  else if (d === 'beakerA') { if (t !== 'vflask') return no(); if (!need(S.bA.vol > 0, 'Dissolve the salt in acid first.')) return render(); transferA(); return; }
  else if (d === 'washb') { if (t === 'beakerA' && S.vf.transferred) { S.bA.vol += 8; toast('Beaker A and the glass rod rinsed with distilled water. Pour the rinsings into the flask.'); } else if (t === 'beakerA') { toast('Dissolve the salt in dilute H₂SO₄, measured in the cylinder.'); }
    else if (t === 'vflask') { if (!need(S.vf.transferred, 'Transfer the dissolved salt into the flask first.')) return render(); if (S.funnelAt === 'vflask' && !S.vf.funnelRinsed && S.vf.rinses >= 1) { S.vf.funnelRinsed = 1; S.vf.solute += S.vf.funnelHold || 0; S.vf.funnelHold = 0; S.vf.vol += 3; toast('Funnel rinsed into the flask. Remove it before filling to the mark.'); return render(); }
      if (S.funnelAt === 'vflask') mistake('funnelin', 'You filled the flask with the funnel still in it.', 'Liquid left in the funnel stem drips in later and pushes the level past the mark.');
      if (S.vf.vol < 247) { S.vf.vol = 247; toast('Filled to about 1 cm below the mark. Finish with the dropper at eye level.'); } else toast('Use the dropper for the last part.'); }
    else if (t === 'conical') { if (!need(S.co.fe > 0, 'There is nothing to wash down yet.')) return render(); S.co.water += 2; S.f.wallWash = 1; toast('Flask walls washed down with distilled water.', 'Any KMnO₄ splashed on the walls now reacts. Extra water does not change the end point.'); }
    else if (t === 'burette') toast('The burette is rinsed with KMnO₄, not water.'); else return no(); }
  else if (d === 'dropper') { if (t !== 'vflask') return no(); if (!need(S.vf.vol >= 247, 'Fill to just below the mark with the wash bottle first.')) return render(); if (!need(!S.vf.madeUp, 'Already made up to the mark.')) return render(); S.modal = { t:'mark', eye:randEye() }; S.eye = S.modal.eye; }
  else if (d === 'vflask') { if (t !== 'beakerB') return no(); if (!need(S.vf.madeUp, 'Make the solution up to the mark first.')) return render(); if (S.vf.mixed < 10) mistake('nomix', 'The flask was not inverted ten times before use.', 'Unmixed solution has more Fe²⁺ at the bottom, so each pipette holds a different amount.'); if (!S.bB.rinsed) { S.modal = { t:'rinseB' }; return render(); } S.bB.vol = 70; toast('Fe²⁺ solution poured into beaker B.'); }
  else if (d === 'kmno4') { if (t !== 'burette') { toast('KMnO₄ only goes into the burette.', 'You add it to the flask from the burette, drop by drop.'); return render(); }
    if (S.funnelAt !== 'burette') { mistake('nofunnel', 'You poured without a funnel and spilled KMnO₄ down the burette.', 'Always fill a burette through a small funnel, then remove it.'); return render(); }
    if (S.tap > 0) { toast('Close the tap before pouring in.'); return render(); }
    if (!S.washed.burette) mistake('dirtybu', 'The burette was not washed first.', 'Grease and residue make drops cling and react with KMnO₄.');
    if (S.bu.rinsing) { toast('Drain the rinse through the tap first.'); return render(); }
    if (S.bu.R == null) { S.modal = { t:'rinsefill' }; return render(); } fillBu(); return; }
  else if (d === 'pipette') { if (t === 'beakerB') { if (!need(S.bB.vol > 0, 'Pour some Fe²⁺ solution into beaker B first.')) return render(); if (!need(!S.pi.full, 'The pipette is already filled to the mark.')) return render(); if (!S.washed.pipette) mistake('dirtypi', 'The pipette was not washed first.', 'Residue inside changes the volume delivered.'); S.modal = { t:'pipette', eye:randEye() }; S.eye = S.modal.eye; }
    else if (t === 'conical') { if (!need(S.pi.full, 'Fill the pipette to the mark from beaker B first.')) return render(); if (!need(S.co.fe === 0, 'Empty and rinse the flask first.')) return render(); if (!S.washed.conical) mistake('dirtyco', 'The conical flask was not washed first.', 'Residue could react with KMnO₄.'); timer('drain', 'Letting the pipette drain', 'Take the filler off and let the solution run out by itself, with the tip touching the inside wall of the flask.', 5); return; } else return no(); }
  else return no();
  render(); }
function transferA() { if (S.bA.diss < 1 && !S.vf.transferred) mistake('undiss', 'You poured before all the salt dissolved.', 'Crystals left in the beaker are lost, so the solution is weaker than you think.');
  if (S.funnelAt !== 'vflask') { mistake('spill', 'Solution ran down the outside of the flask. Use the funnel.', 'Solution lost on the way means less Fe²⁺ in the flask.'); }
  const first = !S.vf.transferred; const total = first ? S.bA.salt * Math.min(1, S.bA.diss + .02) : S.bA.resid; const lossF = S.funnelAt === 'vflask' ? 1 : .95; const rodOk = S.inv.rod;
  if (first && !rodOk) mistake('norod', 'You poured without a glass rod.', 'Liquid runs down the outside of the beaker without a rod to guide it.');
  const left = first ? total * .03 : S.bA.resid * .15; const moved = (total - left) * lossF * (rodOk || !first ? 1 : .98); const hold = S.funnelAt === 'vflask' ? moved * .005 : 0;
  S.vf.solute += moved - hold; S.vf.funnelHold = (S.vf.funnelHold || 0) + hold; S.bA.resid = left; S.vf.vol += S.bA.vol; S.bA.vol = 0; if (first) { S.vf.transferred = 1; toast('Poured down the glass rod into the flask. Now rinse beaker A three times.'); } else { S.vf.rinses++; toast(`Rinsings ${S.vf.rinses} of 3 poured into the flask.${S.vf.rinses >= 3 ? ' Rinse the funnel with the wash bottle too.' : ''}`); } render(); }
function fillBu() { if (!S.bu.filled) { if (S.bu.rinses === 0) { mistake('norinse', 'The burette was filled without rinsing it with KMnO₄.', 'Water left inside dilutes the KMnO₄, so you use more of it and the titre comes out too big.'); S.bu.dil = .97; } else if (S.bu.rinses === 1 && !exam()) toast('Filled. Two or three rinses is the usual standard.'); S.bu.bubble = 1; }
  S.bu.R = -1.5; S.bu.filled = 1; toast('Burette filled above the 0.00 mark. Remove the funnel next.'); render(); }
function deliver(dv) { const b = S.bu; if (b.R == null) return;
  if (S.funnelAt === 'burette' && !b.rinsing && !S.f.funnelWarn) { S.f.funnelWarn = 1; mistake('funnelleft', 'The funnel is still in the burette!', 'Drips from the funnel fall in during the titration and change the reading. Remove it after filling.'); }
  if (!b.rinsing && b.R + dv > 50) { S.tap = 0; toast('The burette is nearly empty. Close the tap and refill it.'); return; }
  b.R += dv; if (b.rinsing && b.R >= 49.9) { b.R = null; b.rinsing = 0; S.tap = 0; if (b.tilted) { b.rinses++; toast(`Rinse ${b.rinses} drained through the tap.${b.rinses < 2 ? ' Rinse once more.' : ' Now fill the burette.'}`); } else toast('Drained, but you did not turn the burette to wet its walls. That rinse doesn’t count.'); b.tilted = 0; }
  if (S.under === null) { mistake('bench', 'KMnO₄ ran onto the bench!', 'Always put a waste beaker or your flask under the burette before opening the tap.'); return; }
  if (S.under === 'wbeaker') { S.wbVol = (S.wbVol || 0) + dv; if (b.bubble && S.tap > 60) { b.burst += dv; if (b.burst > .5) { b.bubble = 0; toast('The air bubble shot out of the jet.'); } } return; }
  if (S.co.fe <= 0) { toast('The flask is empty. Put the waste beaker under the burette instead.'); S.tap = 0; return; }
  if (S.cur.initial == null) mistake('noinit', 'You started titrating before recording the initial reading!', 'Without the initial reading you cannot work out the titre.');
  if (b.bubble) { b.bubble = 0; b.R += 0.15; mistake('bubble', 'An air bubble left the jet during the titration.', 'Its volume is counted as KMnO₄ delivered, so the titre is too big. Open the tap fully into a waste beaker before the first reading.'); }
  if (S.cur.hangErr) { S.co.added += 0.05; S.cur.hangErr = 0; }
  S.co.added += dv; S.co.flash = Math.min(1, S.co.flash + .5); S.f.titrated = 1; if (!S.co.acid) { if (!S.co.brown) mistake('noacid', 'A brown precipitate formed. You forgot the dilute H₂SO₄!', 'Without acid, MnO₄⁻ is only reduced to brown MnO₂, so the 1 : 5 ratio fails.'); S.co.brown = 1; }
  if (S.cur.veq && S.co.added >= S.cur.veq) S.f.endSeen = 1; }
function readModal(which) { if (which === 'initial' && S.bu.R < 0) { toast('The level is above the 0.00 mark. Run a little out into the waste beaker first.'); return; } if (S.tap > 0) { toast('Close the tap before reading.'); return; } S.modal = { t:'read', which, tries:0 }; S.eye = randEye(); render(); }
function recordRead(raw) { const err = $('rderr'); const m = S.modal; const s = String(raw).trim(); if (!/^\d{1,2}\.\d{2}$/.test(s)) { err.textContent = 'Write it to two decimal places, for example 12.35.'; return; } const v = parseFloat(s); if (Math.round(v * 100) % 5 !== 0) { err.textContent = 'Burette readings end in 0 or 5 in the second decimal place.'; return; }
  const trueTop = r20(S.bu.R), bottom = r20(S.bu.R + 0.10), app = r20(S.bu.R - S.eye * 0.35); const level = Math.abs(S.eye) < .1;
  if (Math.abs(v - trueTop) <= .051 && level) { /* good */ }
  else if (Math.abs(v - bottom) <= .026) mistake('bottomread', 'You read the bottom of the meniscus.', 'KMnO₄ is too dark to see the bottom. Read the top for this solution.');
  else if (!level && Math.abs(v - app) <= .051) mistake('parallax', 'Your eye was not level with the meniscus (parallax).', 'From above or below, the liquid seems to sit against the wrong graduation. Move your eye until the rings look like flat lines.');
  else if (Math.abs(v - trueTop) > .051) { m.tries++; err.textContent = m.tries < 2 ? 'That doesn’t match the scale. Look again.' : `Look again: the level is between ${Math.floor(trueTop)} and ${Math.floor(trueTop) + 1}.`; return; }
  if (m.which === 'initial') { if (S.bu.hanging) { mistake('hangdrop', 'A drop was hanging from the tip when you read.', 'That drop will fall into your flask unmeasured. Touch it off onto the waste beaker before reading.'); S.cur.hangErr = 1; S.bu.hanging = 0; } S.cur.initial = v; S.modal = { t:'readDone', val:v }; }
  else { if (S.bu.hanging) mistake('hangfinal', 'A drop was still hanging from the tip at the final reading.', 'That drop has left the burette but never reached the flask, so the titre is too big. Touch it onto the flask wall first.'); const titre = Math.round((v - S.cur.initial) * 100) / 100; S.titres.push({ initial:S.cur.initial, final:v, titre, rough:S.titres.length === 0 }); S.cur.checked = 0; S.cur.initial = null; S.modal = { t:'readDone', val:v, titre }; }
  render(); }
function act(a) { switch (a) {
  case 'stir': return;
  case 'invert': S.vf.mixed++; if (S.vf.mixed === 10) toast('Mixed. The solution is the same all the way through.'); break;
  case 'unfunnel': S.funnelAt = null; toast('Funnel removed.'); break;
  case 'tilt': S.bu.tilted = 1; toast('Burette tilted and turned so the KMnO₄ wets the whole wall. Now drain it through the tap.'); break;
  case 'touch': if (!S.bu.hanging) return; S.bu.hanging = 0; if (S.under === 'wbeaker') { S.f.touched = 1; toast('Hanging drop touched off onto the waste beaker.'); } else if (S.under === 'conical') { S.co.added += 0.05; S.co.flash = 1; toast('Drop touched onto the inside wall of the flask.'); } break;
  case 'half': if (!need(S.under === 'conical' && S.co.fe > 0 && S.cur.initial != null, 'Half drops are for the end of a titration.')) return; if (!need(S.inv.washb, 'You need the wash bottle to wash a half drop in.')) return; S.bu.R += 0.025; S.co.added += 0.025; S.co.flash = 1; S.f.wallWash = 1; toast('Half drop touched onto the wall and washed down.'); if (S.cur.veq && S.co.added >= S.cur.veq) S.f.endSeen = 1; break;
  case 'swirl': S.swirl = S.swirl ? 0 : 1; break;
  case 'close': S.tap = 0; break;
  case 'readI': readModal('initial'); return;
  case 'readF': readModal('final'); return;
  case 'check': if (!(S.cur.veq && S.co.added >= S.cur.veq)) { toast('The colour fades when you swirl. That is not the end point yet.', 'Fe²⁺ is still reacting with each drop of MnO₄⁻.'); return; } if (S.tap > 0) { toast('Close the tap first.'); return; } if (S.co.added - S.cur.veq > 0.10 && !S.cur.over && S.titres.length > 0) { S.cur.over = 1; mistake('over' + S.titres.length, 'Overshot! The pink is darker than it should be.', 'The end point is the first faint pink. Extra drops make the titre too big.'); } timer('pink', 'Watching the pink', 'If the pink fades, some Fe²⁺ is still left: add one more drop. A faint pink that lasts 30 s is the end point.', 30); return;
  case 'next': S.co = { fe:0, acid:0, added:0, brown:0, flash:0, water:0 }; S.cur = { initial:null, veq:null, checked:0, over:0, hangErr:0 }; S.pi.full = 0; S.pi.wiped = 0; S.pi.touched = 0; toast('Flask emptied into the waste beaker and rinsed with distilled water. It can stay wet: water does not change the amount of Fe²⁺.'); break;
  case 'calc': S.scene = 'calc'; break;
  case 'back': S.scene = 'bench'; break;
  case 'clean': if (!need(S.titres.length, 'Finish your titrations first.')) return; timer('clean', 'Clearing up', 'Pour the flask contents into the aqueous metal waste, rinse the glassware and return it to its store.', 4); return;
  case 'washall': S.washing = 'all'; timer('wash', 'Washing everything else', 'Scrub, rinse with tap water, then rinse with distilled water. The weighing bottle is dried in the oven.', 6); return;
  case 'restart': { const mode = S.mode; S = fresh(); S.mode = mode; S.intro = 0; break; }
} render(); }
function benchActs() { const a = []; const B = (id, label, cls = '') => a.push(`<button class="btn ${cls}" type="button" data-act="${id}">${label}</button>`); const H = (id, label) => a.push(`<button class="btn hold" type="button" data-hold="${id}">${label}</button>`);
  if (S.bu.R != null || S.bu.rinsing) a.push(`<div class="tap"><label for="tapr">Burette tap</label><input type="range" id="tapr" min="0" max="100" step="1" aria-label="Burette tap opening"><button class="btn" type="button" data-act="close">Close</button></div>`);
  if (S.bA.salt > 0 && S.bA.vol > 0 && S.bA.diss < 1) H('stir', 'Hold: stir with glass rod');
  if (S.vf.madeUp && S.vf.mixed < 10) B('invert', `Invert, holding the stopper (${S.vf.mixed}/10)`, 'go');
  if (S.funnelAt === 'burette' && S.bu.R != null && !S.bu.rinsing) B('unfunnel', 'Remove funnel from burette', 'go');
  if (S.bu.rinsing && !S.bu.tilted) B('tilt', 'Tilt and turn the burette', 'go');
  if (S.bu.hanging) B('touch', 'Touch off the hanging drop');
  if (S.under === 'conical' && S.co.fe > 0) { B('swirl', S.swirl ? 'Swirling: on' : 'Swirling: off', S.swirl ? 'on' : ''); if (S.cur.initial != null) B('half', 'Half drop'); }
  if (S.bu.R != null && !S.bu.rinsing && S.cur.initial == null && !S.cur.checked && S.co.added === 0 && S.bu.R <= 25) B('readI', 'Read the initial reading', 'go');
  if (S.cur.initial != null && S.co.added > 0 && !S.cur.checked) B('check', 'Pink stays? Start 30 s check', 'go');
  if (S.cur.checked) B('readF', 'Read the final reading', 'go');
  if (S.titres.length && S.cur.initial == null && S.co.added > 0) B('next', 'Empty flask, set up the next titration');
  if (concordant(S)) B('calc', 'Do the calculation', 'go');
  if (!a.length) return '<p class="note">Drag items onto each other: a bottle onto the cylinder or funnel, the pipette onto a beaker, the flask onto the tile under the burette. Or tap one item, then tap where it goes.</p>';
  return a.join(''); }
function acts() { if (S.scene === 'bench') return benchActs();
  if (S.scene === 'bal') { const b = S.bal, a = []; const B = (id, l, c = '') => a.push(`<button class="btn ${c}" type="button" data-bal="${id}">${l}</button>`);
    B(b.doors ? 'close' : 'open', b.doors ? 'Close the doors' : 'Open the doors'); if (!b.zeroed) B('zero', 'Zero (tare) the empty balance', 'go');
    if (b.zeroed) { B(b.onPan ? 'off' : 'on', b.onPan ? 'Take the bottle off the pan' : 'Put the weighing bottle on the pan'); if (b.m1 == null) { B('spat', 'Add a spatula of salt'); B('pinch', 'Add a little'); B('paper', 'Remove excess onto waste paper'); B('jar', 'Put excess back in the jar'); } if (!b.doors && !b.stable && b.onPan) B('wait', 'Wait for a steady reading'); if (b.onPan && (b.m1 == null || (b.tipped && b.m2 == null))) B('rec', b.m1 == null ? 'Record: full bottle' : 'Record: empty bottle', 'go'); }
    return a.join('') + `<p class="note" style="flex-basis:100%">${b.m1 == null ? 'Aim for 9.50 to 10.10 g of salt in the bottle.' : b.tipped ? 'Reweigh the empty bottle to find the mass by difference.' : 'Take the bottle to your bench and tip the salt into beaker A.'}</p>`; }
  if (S.scene === 'wash') { const left = WASHABLE.filter((g) => S.inv[g] && !S.washed[g]).length; return left > 1 && WASHABLE.some((g) => S.washed[g]) ? '<button class="btn go" type="button" data-act="washall">Wash all the rest</button>' : ''; }
  if (S.scene === 'waste') return S.f.clean ? '<button class="btn" type="button" data-act="restart">Start again</button>' : '<button class="btn go" type="button" data-act="clean">Empty the flask into aqueous metal waste and wash up</button>';
  if (S.scene === 'glass' || S.scene === 'chem') return (S.scene === 'glass' ? GLASS : CHEMS).filter((g) => g.need).map((g) => `<span class="note" style="padding:4px 10px;border-radius:999px;background:${S.inv[g.id] ? '#D6EFEB' : '#fff'};border:1px solid #C9D6DA">${S.inv[g.id] ? '✓ ' : ''}${g.n}</span>`).join('');
  return ''; }
function bal(a) { const b = S.bal;
  if (a === 'close') { b.doors = 0; b.stable = 0; } if (a === 'open') { b.doors = 1; b.stable = 0; }
  if (a === 'zero') { if (b.onPan) { toast('Zero the balance with the pan empty.'); return render(); } if (b.doors) mistake('zerodoor', 'You zeroed with the doors open.', 'Air currents push on the pan, so the zero is wrong. Close the doors first.'); b.zeroed = 1; b.stable = 0; }
  if (a === 'on') { if (!need(S.inv.wbottle, 'Collect the weighing bottle first.')) return; if (!S.washed.wbottle) mistake('wetbottle', 'The weighing bottle was not clean and dry.', 'Water or dust on the bottle is weighed as if it were salt.'); b.onPan = 1; b.stable = 0; }
  if (a === 'off') { b.onPan = 0; b.stable = 0; }
  if (a === 'spat' || a === 'pinch') { if (!need(S.inv.mohr && S.inv.spatula, 'You need the Mohr’s salt and a spatula.')) return; if (!need(b.doors, 'Open the doors to add salt.')) return render(); b.salt += a === 'spat' ? .45 + Math.random() * .35 : .02 + Math.random() * .05; b.stable = 0; }
  if (a === 'paper') { b.salt = Math.max(0, b.salt - (.02 + Math.random() * .05)); b.stable = 0; }
  if (a === 'jar') { mistake('backjar', 'You put salt back into the stock jar.', 'Never return chemicals to the stock bottle: you could contaminate all of it. Excess goes on waste paper.'); b.salt = Math.max(0, b.salt - .05); }
  if (a === 'wait') { if (!need(!b.doors, 'Close the doors first.')) return render(); timer('steady', 'Letting the balance settle', 'With the doors closed, air currents stop and the last digit stops drifting. Only record a steady value.', 3); return; }
  if (a === 'rec') { if (!need(b.onPan, 'Put the bottle on the pan.')) return render(); if (b.doors || !b.stable) mistake('unsteady', 'You recorded a drifting reading.', 'Close the doors and wait for a steady value, or the last digits are guesses.');
    const v = Math.round((BOTTLE + b.salt) * 10000) / 10000; if (b.m1 == null) { if (b.salt < 9.5 || b.salt > 10.1) { toast(`That is ${b.salt.toFixed(2)} g of salt. Aim for 9.50 to 10.10 g.`); return render(); } b.m1 = v; toast(`Full bottle: ${v.toFixed(4)} g. Tip the salt into beaker A at your bench.`); }
    else { if (!need(b.tipped, 'Tip the salt into beaker A first, then reweigh the empty bottle.')) return render(); b.m2 = v; toast(`Empty bottle: ${v.toFixed(4)} g. Mass of salt = ${(b.m1 - v).toFixed(4)} g.`); } }
  render(); }

/* ---------- overlays ---------- */
function ring(left, total) { const f = Math.max(0, left / total), R = 52, Cc = 2 * Math.PI * R; return `<svg width="140" height="140" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#E2EAED" stroke-width="12"/><circle cx="70" cy="70" r="${R}" fill="none" stroke="#0E7C74" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Cc}" stroke-dashoffset="${Cc * (1 - f)}" transform="rotate(-90 70 70)"/><text x="70" y="84" text-anchor="middle" class="big">${Math.ceil(left)}</text><text x="70" y="102" text-anchor="middle" font-size="12" fill="#5B6E76">seconds</text></svg>`; }
const eyeCtl = `<div class="eye"><label for="eye">Your eye</label><span>below</span><input type="range" id="eye" min="-100" max="100" step="1"><span>above</span></div><p class="note">Move your eye until the rings around the tube look like flat lines.</p>`;
function ringMark(y, x1, x2) { const ry = Math.abs(S.eye) * 7 + .01; const cx = (x1 + x2) / 2, rx = (x2 - x1) / 2; return `<path d="M${x1} ${y} A${rx} ${ry} 0 0 ${S.eye > 0 ? 0 : 1} ${x2} ${y}" fill="none" stroke="#24363F" stroke-width="1.6"/><path d="M${x1} ${y} A${rx} ${ry} 0 0 ${S.eye > 0 ? 1 : 0} ${x2} ${y}" fill="none" stroke="#24363F" stroke-width="1" stroke-dasharray="3 3"/>`; }
function zoomTube(level, mark, color, pxPer, dark, label) { const y = 110 - (level - mark) * pxPer; const yy = Math.max(-20, Math.min(240, y)); return `<svg class="zoom" viewBox="0 0 220 220" width="220" height="220"><rect x="80" y="0" width="60" height="220" fill="#F4F8FA" stroke="#9FB3BB"/><rect x="80" y="${yy}" width="60" height="${Math.max(0, 220 - yy)}" fill="${color}"/><path d="M80 ${yy - 4} Q110 ${yy + 8} 140 ${yy - 4}" fill="${color}" stroke="${dark ? color : '#7E9A62'}" stroke-width="1.5"/>${ringMark(110, 80, 140)}<text x="146" y="114" font-size="12" fill="#24363F">${label}</text></svg>`; }
function buretteZoom() { const app = S.bu.R - S.eye * 0.35; const base = Math.floor(app) - 1; const px = 60; let sc = ''; for (let i = 0; i <= 40; i++) { const v = base + i / 10; const y = 20 + (v - base) * px; if (y > 220) break; const major = i % 10 === 0, mid = i % 5 === 0; sc += major ? ringMark(y, 80, 140) + `<text x="72" y="${y + 4}" font-size="13" text-anchor="end" fill="#24363F">${Math.round(v)}</text>` : `<line x1="${mid ? 80 : 80}" x2="${mid ? 112 : 100}" y1="${y}" y2="${y}" stroke="#24363F" stroke-width="${mid ? 1.2 : .8}"/>`; }
  const ly = 20 + (app - base) * px; return `<svg class="zoom" viewBox="0 0 220 220" width="220" height="220"><rect x="80" y="0" width="60" height="220" fill="#F4F8FA" stroke="#9FB3BB"/><rect x="140" y="0" width="70" height="220" fill="#fff"/><rect x="80" y="${ly}" width="60" height="${220 - ly}" fill="${C.kmno4}"/><path d="M80 ${ly} Q110 ${ly + 12} 140 ${ly} Z" fill="#F4F8FA"/>${sc}<text x="176" y="16" font-size="10" fill="#51636D" text-anchor="middle">white card</text></svg>`; }
function cylZoom() { const m = S.modal; const app = S.mc.vol + S.eye * .8; const base = Math.max(0, Math.floor(app / 2) * 2 - 4); const px = 22; let sc = ''; for (let v = base; v <= base + 10; v += 1) { const y = 210 - (v - base) * px; sc += v % 2 === 0 ? ringMark(y, 80, 140) + `<text x="72" y="${y + 4}" font-size="12" text-anchor="end" fill="#24363F">${v}</text>` : `<line x1="80" x2="100" y1="${y}" y2="${y}" stroke="#24363F"/>`; } const ly = 210 - (app - base) * px; void m;
  return `<svg class="zoom" viewBox="0 0 220 220" width="220" height="220"><rect x="80" y="0" width="60" height="220" fill="#F4F8FA" stroke="#9FB3BB"/>${S.mc.vol > 0 ? `<rect x="80" y="${Math.max(0, ly)}" width="60" height="${220 - Math.max(0, ly)}" fill="#CFE2EB"/><path d="M80 ${ly - 4} Q110 ${ly + 8} 140 ${ly - 4}" fill="none" stroke="#6E8796" stroke-width="1.5"/>` : ''}${sc}</svg>`; }
function ovModel() {
  if (S.intro || S.review) return { key:'brief' + S.brief + (S.review ? 'r' : ''), html:briefingCard(data.briefing, S.brief, { review:!!S.review, title:`Practical ${data.number}: ${data.shortTitle}`, references:data.references, startHtml:`<p>Tap zones on the lab map to walk there. At your bench, <b>drag</b> items onto each other, or tap one and then tap where it goes. You read every scale yourself at eye level and write the values into your notebook. At the end you do the calculation.</p><p><b>Practice</b> shows hints and explains every step. <b>Exam</b> hides them and marks your technique and calculation at the end. You can reopen this overview at any time from the Overview button.</p><div class="row"><button class="btn go" type="button" data-ov="practice">Start in practice mode</button><button class="btn" type="button" data-ov="exam">Start in exam mode</button></div>` }) };
  if (S.timer) { const t = S.timer; return { key:'timer:' + t.key + t.label, html:`<div class="ov"><div class="card"><h2>${t.label}</h2><div class="ring" id="dyn1"></div>${exam() ? '' : `<div class="why"><b>Why this matters</b>${t.why}</div>`}<div class="row">${t.total > 4 ? '<button class="btn" type="button" data-ov="ff">Fast-forward ×10</button>' : ''}</div></div></div>`, dyn:{ dyn1:ring(t.left, t.total) } }; }
  const m = S.modal; if (!m) return null;
  if (m.t === 'why') { const st = STEPS[m.i]; return { key:'why' + m.i, html:`<div class="ov"><div class="card"><h2>${m.i + 1}. ${st[1]}</h2><div class="why"><b>Why this matters</b>${st[4]}</div><div class="row"><button class="btn go" type="button" data-ov="go:${st[2]}">Go to ${ZONES.find((z) => z.id === st[2]).name}</button><button class="btn" type="button" data-ov="close">Close</button></div></div></div>` }; }
  if (m.t === 'rinsefill') return { key:'rf', html:`<div class="ov"><div class="card"><h2>Rinse or fill?</h2><p>The burette is clean but still wet with distilled water. What do you do with the KMnO₄?</p><div class="row"><button class="btn go" type="button" data-ov="rinse">Pour in about 5 cm³ to rinse</button><button class="btn" type="button" data-ov="fill">Fill it up</button></div></div></div>` };
  if (m.t === 'rinseB') return { key:'rb', html:`<div class="ov"><div class="card"><h2>Beaker B is wet</h2><p>Beaker B was washed with distilled water. What do you do before pouring the Fe²⁺ solution in?</p><div class="row"><button class="btn go" type="button" data-ov="rinseB">Rinse it with a little solution and discard</button><button class="btn" type="button" data-ov="pourB">Pour straight in</button></div></div></div>` };
  if (m.t === 'blow') return { key:'blow', html:`<div class="ov"><div class="card"><h2>The flow has stopped</h2><p>A little liquid is left in the tip of the pipette. What do you do?</p><div class="row"><button class="btn go" type="button" data-ov="leave">Leave it, touch the tip to the wall</button><button class="btn" type="button" data-ov="blowout">Blow it out</button></div></div></div>` };
  if (m.t === 'read' || m.t === 'readDone') { if (m.t === 'readDone') return { key:'rd' + m.val, html:`<div class="ov"><div class="card"><h2>Recorded ${r2(m.val)} cm³</h2>${m.titre != null ? `<p>Titre = final − initial = <b>${r2(m.titre)} cm³</b>${S.titres.length === 1 ? ' (rough)' : ''}.</p>` : '<p>Now titrate.</p>'}<div class="row"><button class="btn go" type="button" data-ov="close">Continue</button></div></div></div>` };
    return { key:'read' + m.which, html:`<div class="ov"><div class="card"><h2>Read the burette</h2><p>${m.which === 'initial' ? 'Initial reading.' : 'Final reading.'} Hold the white card behind the burette.</p><div id="dyn1" style="display:grid;place-items:center"></div>${eyeCtl}<div class="field"><label for="rdval">Reading (cm³)</label><input id="rdval" inputmode="decimal" autocomplete="off" placeholder="for example 12.35"></div><p class="err" id="rderr"></p><div class="row"><button class="btn go" type="button" data-ov="record">Record in notebook</button><button class="btn" type="button" data-ov="close">Cancel</button></div></div></div>`, dyn:{ dyn1:buretteZoom() }, eye:1 }; }
  if (m.t === 'cyl') { const app = S.mc.vol + S.eye * .8; return { key:'cyl', html:`<div class="ov"><div class="card"><h2>Measure about ${m.target} cm³ of acid</h2><p>Pour from the stock bottle, then read the bottom of the meniscus at eye level.</p><div id="dyn1" style="display:grid;place-items:center"></div>${eyeCtl}<p class="status" id="dyn2"></p><div class="row"><button class="btn hold" type="button" data-hold="pour">Hold: pour</button><button class="btn go" type="button" data-ov="cyldone">Done</button><button class="btn" type="button" data-ov="close">Cancel</button></div></div></div>`, dyn:{ dyn1:cylZoom(), dyn2:`You see about ${Math.max(0, app).toFixed(1)} cm³` }, eye:1 }; }
  if (m.t === 'mark') { const app = S.vf.vol + S.eye * .15; return { key:'mark', html:`<div class="ov"><div class="card"><h2>Make up to the mark</h2><p>Add distilled water drop by drop until the bottom of the meniscus just sits on the mark, with your eye level.</p><div id="dyn1" style="display:grid;place-items:center"></div>${eyeCtl}<p class="status" id="dyn2"></p><div class="row"><button class="btn go" type="button" data-ov="drip">Add one drop</button><button class="btn" type="button" data-ov="markdone">On the mark</button></div></div></div>`, dyn:{ dyn1:zoomTube(app, 250, C.fe, 40, 0, '250 cm³ mark'), dyn2:app > 250.03 ? 'Above the mark' : app >= 249.97 ? 'On the mark' : 'Below the mark' }, eye:1 }; }
  if (m.t === 'pipette') { const p = S.pi; const app = p.vol + S.eye * .06; const inView = p.vol > 23.5; const rinsing = p.rinses < 2 || (p.vol > 0 && p.vol < 15);
    const st = !p.vol ? 'Empty' : !inView ? `About ${p.vol.toFixed(0)} cm³ (below the stem)` : app > 25.03 ? 'Above the mark' : app >= 24.97 ? 'On the mark' : 'Below the mark';
    return { key:'pip', html:`<div class="ov"><div class="card"><h2>Pipette 25.00 cm³</h2><p class="note">Filler valves: <b>A</b> squeezes air out of the bulb, <b>S</b> sucks liquid up, <b>E</b> lets it out.</p><div id="dyn1" style="display:grid;place-items:center"></div>${eyeCtl}<p class="status" id="dyn2"></p><div class="row"><button class="btn" type="button" data-ov="A">A: squeeze bulb</button><button class="btn hold" type="button" data-hold="S">Hold S: suck up</button><button class="btn hold" type="button" data-hold="E">Hold E: let out</button></div><div class="row"><button class="btn" type="button" data-ov="ptilt">Tilt and turn (rinse)</button><button class="btn" type="button" data-ov="wipe">Wipe outside</button><button class="btn" type="button" data-ov="ptouch">Touch tip to beaker wall</button></div><div class="row"><button class="btn go" type="button" data-ov="pidone">Done: 25.00 cm³</button><button class="btn" type="button" data-ov="close">Put down</button></div></div></div>`,
      dyn:{ dyn1: inView ? zoomTube(app, 25, C.fe, 70, 0, '25.00 mark') : zoomTube(0, 25, C.fe, 70, 0, '25.00 mark'), dyn2:`${st} · rinses ${p.rinses}${rinsing && p.rinses < 2 ? ' (rinse twice first)' : ''} · bulb ${p.suck > 0 ? 'squeezed' : 'full of air'}` }, eye:1 }; }
  return null; }
function ovAct(a) { const m = S.modal;
  if (a === 'practice' || a === 'exam') { S.mode = a; S.intro = 0; }
  else if (a === 'close') S.modal = null; else if (a === 'ff' && S.timer) S.timer.speed = 10;
  else if (a.startsWith('go:')) { S.modal = null; S.scene = 'map'; render(); enter(a.slice(3)); return; }
  else if (a === 'rinse') { S.modal = null; S.bu.R = 45; S.bu.rinsing = 1; S.bu.tilted = 0; toast('About 5 cm³ in the burette. Tilt and turn it, then drain it through the tap into the waste beaker.'); }
  else if (a === 'fill') { S.modal = null; fillBu(); return; }
  else if (a === 'record') { recordRead($('rdval').value); return; }
  else if (a === 'rinseB') { S.bB.rinsed = 1; S.bB.vol = 70; S.modal = null; toast('Beaker B rinsed with a little solution, then filled.'); }
  else if (a === 'pourB') { S.bB.rinsed = 1; S.bB.dil = .99; S.bB.vol = 70; S.modal = null; mistake('wetB', 'You poured into a wet beaker.', 'Water in beaker B dilutes the solution you pipette. Rinse it with a little of the solution first.'); }
  else if (a === 'leave' || a === 'blowout') { const extra = a === 'blowout' ? .05 : 0; if (extra) mistake('blow', 'You blew out the last drop.', 'The pipette is calibrated to deliver with that drop left in the tip.'); S.co.fe = S.pi.del + extra; S.cur.veq = feConc() * S.bB.dil * (S.pi.dil || 1) * (S.pi.del + extra) / 5 / (CK * S.bu.dil); S.pi.full = 0; S.pi.vol = 0; S.f.delivered = 1; S.modal = null; toast('The Fe²⁺ solution is in the conical flask. Now add the acid.'); }
  else if (a === 'cyldone') { const v = S.mc.vol; if (Math.abs(v - m.target) > m.target * .1) { toast(`Aim for about ${m.target} cm³.`); return; } if (Math.abs(S.eye) > .3 && !exam()) toast('Next time read it with your eye level.'); S.modal = null; toast(`About ${Math.round(v)} cm³ of acid in the cylinder. Pour it ${m.target === 40 ? 'onto the salt in beaker A' : 'into the conical flask'}.`); }
  else if (a === 'drip') { S.vf.vol = Math.round((S.vf.vol + .05) * 100) / 100; }
  else if (a === 'markdone') { const app = S.vf.vol + S.eye * .15; if (app < 249.97) { toast('The meniscus is not on the mark yet.'); return; } if (Math.abs(S.eye) >= .1) mistake('vfpar', 'Your eye was not level when you made up to the mark.', 'Parallax put the meniscus in the wrong place, so the flask does not hold exactly 250.00 cm³.'); if (app > 250.03) mistake('overmark', 'Over the mark!', 'In a real lab you would start again: the solution is more dilute than you think.'); S.vf.trueVol = 250 + (S.vf.vol - 250); S.vf.madeUp = 1; S.modal = null; toast('Made up to the mark. Stopper it and invert ten times.'); }
  else if (a === 'A') { S.pi.suck = 1; }
  else if (a === 'ptilt') { if (!(S.pi.vol > 1 && S.pi.vol < 15)) { toast('Draw up a few cm³ first, then tilt and turn.'); return; } S.pi.tilted = 1; toast('Pipette tilted and turned. Let the rinse out with E.'); }
  else if (a === 'wipe') { if (!need(S.pi.vol > 24, 'Fill above the mark first.')) return; S.pi.wiped = 1; toast('Outside of the stem wiped with a tissue.'); }
  else if (a === 'ptouch') { if (!need(S.pi.vol > 24, 'Fill above the mark first.')) return; S.pi.touched = 1; toast('Tip touched to the beaker wall.'); }
  else if (a === 'pidone') { const p = S.pi, app = p.vol + S.eye * .06; if (app > 25.03 || app < 24.97) { toast(app > 25.03 ? 'Still above the mark. Let a little out with E.' : 'Below the mark. Suck it up again and come down slowly.'); return; }
    if (p.rinses === 0) { mistake('norinsepi', 'The pipette was not rinsed with the Fe²⁺ solution.', 'Water inside dilutes the sample, so the titre comes out too small.'); p.dil = .97; } else if (p.rinses === 1 && !exam()) toast('Two rinses is the usual standard.');
    if (Math.abs(S.eye) >= .1) mistake('pipar', 'Your eye was not level with the pipette mark.', 'Parallax put the meniscus off the mark, so the volume is not exactly 25.00 cm³.');
    let del = p.vol; if (!p.wiped) { mistake('nowipe', 'You did not wipe the outside of the stem.', 'Drops on the outside run into the flask and add extra solution.'); del += .03; } if (!p.touched) { mistake('notouch', 'You did not touch the tip to the beaker wall.', 'The drop hanging from the tip goes into the flask as extra solution.'); del += .02; }
    p.del = del; p.full = 1; S.f.pipetted = 1; S.modal = null; toast('25.00 cm³ in the pipette. Drag it onto the conical flask.'); }
  render(); }

/* ---------- calculation ---------- */
function calcModel() { const acc = accurate(S); const c = concordant(S); const meanPair = c ? (c.a + c.b) / 2 : NaN; const close = acc.filter((t) => acc.some((u) => u !== t && Math.abs(u.titre - t.titre) <= .101)); const meanAll = close.length ? close.reduce((x, t) => x + t.titre, 0) / close.length : NaN; const mass = S.bal.m1 != null && S.bal.m2 != null ? S.bal.m1 - S.bal.m2 : NaN; return { acc, meanPair, meanAll, mass }; }
function calcHtml() { const M = calcModel(); const A = S.calc.a.map(parseNum); const ck = S.calc.checked;
  const qs = data.calculation.map((q) => [q.label, q.unit, q.placeholder]);
  const exp = []; exp[0] = M.meanPair; const u0 = isFinite(A[0]) ? A[0] : M.meanPair; exp[1] = CK * u0 / 1000; const u1 = isFinite(A[1]) ? A[1] : exp[1]; exp[2] = 5 * u1; const u2 = isFinite(A[2]) ? A[2] : exp[2]; exp[3] = u2 / 0.025; exp[4] = M.mass / MOHR / 0.250;
  const right = (i) => i === 0 ? (Math.abs(A[0] - M.meanPair) <= .006 || Math.abs(A[0] - M.meanAll) <= .006) : Math.abs(A[i] - exp[i]) <= Math.abs(exp[i]) * .01;
  let score = 0; const rows = qs.map((q, i) => { const ok = ck && right(i); if (ok) score++; const ecf = ck && ok && i > 0 && i < 4 && isFinite(A[i - 1]) && !right(i - 1) ? ' (marked using your earlier answer)' : ''; return `<div class="q"><label for="cq${i}">${i + 1}. ${q[0]} <span class="note">(${q[1]})</span></label><input id="cq${i}" data-cq="${i}" inputmode="decimal" autocomplete="off" value="${S.calc.a[i].replace(/"/g, '&quot;')}" placeholder="${q[2]}">${ck ? `<p class="fb ${ok ? 'ok' : 'no'}">${ok ? '✓ Correct' + ecf : !isFinite(A[i]) ? '✗ Not a number' : '✗ Not quite. See the worked method below.'}</p>` : ''}</div>`; }).join('');
  const titreRows = S.titres.map((t, i) => `<tr><td>${t.rough ? 'Rough' : 'Accurate ' + i}</td><td>${r2(t.initial)}</td><td>${r2(t.final)}</td><td>${r2(t.titre)}</td></tr>`).join('');
  const mean = M.meanPair, nMn = CK * mean / 1000, nFe = 5 * nMn, cFe = nFe / .025, cExp = M.mass / MOHR / .25, diff = (cFe - cExp) / cExp * 100; const pair = concordant(S);
  const worked = ck ? `<h3>Worked method</h3>
  <div class="step"><b>1. Choose the titres to average</b><div class="how">Leave out the rough titre. Use accurate titres within 0.10 cm³: ${pair ? r2(pair.a) + ' and ' + r2(pair.b) : '—'}<br>Mean = (${pair ? r2(pair.a) + ' + ' + r2(pair.b) : ''}) ÷ 2 = ${r2(mean)} cm³</div><div class="w">Why: the rough run was done quickly to find the end point, so it is less accurate. Concordant titres show your technique was consistent.</div></div>
  <div class="step"><b>2. Write the balanced equation</b><div class="how">MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O<br>Fe²⁺ → Fe³⁺ + e⁻  (× 5)<br>MnO₄⁻ + 8H⁺ + 5Fe²⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O</div><div class="w">Why: one MnO₄⁻ gains 5 electrons and each Fe²⁺ loses 1, so 1 mol MnO₄⁻ reacts with 5 mol Fe²⁺.</div></div>
  <div class="step"><b>3. Moles of MnO₄⁻ used</b><div class="how">n = c × V = 0.0200 mol dm⁻³ × (${r2(mean)} ÷ 1000) dm³ = ${sci(nMn)} mol</div><div class="w">Why: concentration is in mol per dm³, so the volume must be changed from cm³ to dm³ by dividing by 1000.</div></div>
  <div class="step"><b>4. Moles of Fe²⁺ in the pipetted 25.00 cm³</b><div class="how">n(Fe²⁺) = 5 × n(MnO₄⁻) = 5 × ${sci(nMn)} = ${sci(nFe)} mol</div><div class="w">Why: the 1 : 5 mole ratio from the balanced equation.</div></div>
  <div class="step"><b>5. Concentration of Fe²⁺</b><div class="how">c = n ÷ V = ${sci(nFe)} ÷ 0.02500 dm³ = ${cFe.toFixed(4)} mol dm⁻³ ≈ ${cFe.toPrecision(3)} mol dm⁻³</div><div class="w">Why: those moles were in the 25.00 cm³ you pipetted. Give the answer to 3 significant figures, matching the data.</div></div>
  <div class="step"><b>6. Check against your weighing</b><div class="how">mass by difference = ${S.bal.m1?.toFixed(4)} − ${S.bal.m2?.toFixed(4)} = ${M.mass.toFixed(4)} g<br>n = m ÷ M = ${M.mass.toFixed(4)} ÷ 392.14 = ${sci(M.mass / MOHR)} mol<br>c = n ÷ 0.250 dm³ = ${cExp.toFixed(4)} mol dm⁻³<br>Difference = ${diff >= 0 ? '+' : ''}${diff.toFixed(1)} %</div><div class="w">Why: if your technique was good, the titration and the weighing agree closely. ${Math.abs(diff) > 1 ? 'Yours differ by more than 1 %, so look at the mistakes listed below for the cause.' : 'Yours agree within 1 %. Excellent technique.'}</div></div>` : '';
  const tech = Math.max(0, 20 - 2 * S.mistakes.length);
  const report = ck ? `<h3>${exam() ? 'Exam result' : 'Your technique'}</h3>${exam() ? `<p><b>Technique ${tech}/20 · Calculation ${score}/5 · Total ${tech + score}/25</b></p>` : ''}${S.mistakes.length ? S.mistakes.map((x) => `<div class="why"><b>${x.text}</b>${x.why}</div>`).join('') : '<div class="why"><b>No technique mistakes</b>Clean work from start to finish.</div>'}` : '';
  return `<section class="panel"><h2>Your calculation</h2><p class="note">Work it out on paper first, then enter your answers. You can write 5.01e-4 or 5.01×10^-4.</p><div style="overflow-x:auto"><table><thead><tr><th>Titration</th><th>Initial / cm³</th><th>Final / cm³</th><th>Titre / cm³</th></tr></thead><tbody>${titreRows}</tbody></table></div><p class="note">KMnO₄ = 0.0200 mol dm⁻³ · pipette = 25.00 cm³ · flask = 250.00 cm³ · molar mass of Mohr’s salt = 392.14 g mol⁻¹ · full bottle ${S.bal.m1?.toFixed(4)} g · empty bottle ${S.bal.m2?.toFixed(4)} g</p>${rows}<p class="err" id="cerr"></p><div class="row">${ck ? `<p style="margin:0;font-weight:700">Score: ${score}/5</p>` : '<button class="btn go" type="button" data-cact="check">Check my answers</button>'}<button class="btn" type="button" data-act="back">Back to the bench</button>${ck ? '<button class="btn" type="button" data-act="restart">Start again</button>' : ''}</div>${worked}${report}</section>`; }


function calcScoreNow() { const M = calcModel(); const A = S.calc.a.map(parseNum); const exp = []; exp[0] = M.meanPair; const u0 = isFinite(A[0]) ? A[0] : M.meanPair; exp[1] = CK * u0 / 1000; const u1 = isFinite(A[1]) ? A[1] : exp[1]; exp[2] = 5 * u1; const u2 = isFinite(A[2]) ? A[2] : exp[2]; exp[3] = u2 / 0.025; exp[4] = M.mass / MOHR / 0.250; let n = 0; for (let i = 0; i < 5; i++) { const ok = i === 0 ? (Math.abs(A[0] - M.meanPair) <= .006 || Math.abs(A[0] - M.meanAll) <= .006) : Math.abs(A[i] - exp[i]) <= Math.abs(exp[i]) * .01; if (ok) n++; } return n; }
/* ---------- render ---------- */
function stepsHtml() { if (exam() && !S.calc.checked) return '<h2>Exam mode</h2><p class="note">The steps and hints are hidden. Work as you would in a practical exam. Your technique and calculation are marked at the end.</p>'; let h = '<h2>Practical steps</h2><p class="note">Tap a step to see why it matters.</p>', ph = ''; const nowI = STEPS.findIndex((st) => !st[3](S));
  STEPS.forEach((st, i) => { if (st[0] !== ph) { h += (ph ? '</ol>' : '') + `<h3>${st[0]}</h3><ol>`; ph = st[0]; } const d = st[3](S); h += `<li><button type="button" class="st ${d ? 'done' : ''} ${i === nowI ? 'now' : ''}" data-why="${i}"><i>${d ? '✓' : i + 1}</i><span>${st[1]}${i === nowI ? '<small>Next</small>' : ''}</span></button></li>`; }); return h + '</ol>'; }
let lastSteps = null;
function render() { const done = STEPS.filter((st) => st[3](S)).length; $('scount').textContent = `${done}/${STEPS.length}`; $('mcount').textContent = exam() && !S.calc.checked ? '?' : S.mistakes.length; $('stars').textContent = exam() && !S.calc.checked ? '☆☆☆' : S.mistakes.length === 0 ? '★★★' : S.mistakes.length <= 2 ? '★★☆' : '★☆☆'; $('mode').textContent = exam() ? 'Exam' : 'Practice';
  const nowI = STEPS.findIndex((st) => !st[3](S)); const hint = $('hint'); hint.style.display = exam() ? 'none' : ''; hint.innerHTML = nowI < 0 ? '<span>All steps complete. Well done!</span>' : `<span>Next: <b>${STEPS[nowI][1]}</b> · ${ZONES.find((z) => z.id === STEPS[nowI][2]).name}</span>`;
  const calc = S.scene === 'calc'; $('stage').style.display = calc ? 'none' : ''; $('tray').style.display = calc ? 'none' : '';
  if (calc) { const k = JSON.stringify([S.calc.checked, S.titres.length, S.mistakes.length]); if (k !== lastCalc) { $('calc').innerHTML = calcHtml(); lastCalc = k; } } else if (lastCalc) { $('calc').innerHTML = ''; lastCalc = null; }
  if (!DRAG && !calc) { let sc = DEFS; const sn = S.scene; svg.setAttribute('viewBox', sn === 'bench' ? '0 0 520 500' : '0 0 400 500'); if (sn === 'map') sc += sMap(); else if (sn === 'entry') sc += sEntry(); else if (sn === 'glass') sc += sGlass(); else if (sn === 'chem') sc += sChem(); else if (sn === 'wash') sc += sWash(); else if (sn === 'bal') sc += sBal(); else if (sn === 'bench') sc += sBench(); else if (sn === 'waste') sc += sWaste(); else if (sn === 'safety') sc += sSafety(); else if (sn.startsWith('info:')) sc += sInfo(ZONES.find((z) => z.id === sn.slice(5))); svg.innerHTML = sc; }
  $('back').style.display = S.scene === 'map' ? 'none' : '';
  const ah = calc ? '' : acts(); if (ah !== lastActs) { $('acts').innerHTML = ah; lastActs = ah; } const tr = $('tapr'); if (tr && document.activeElement !== tr) tr.value = S.tap;
  const inv = Object.keys(S.inv); $('tray').innerHTML = '<span class="lbl">Tray</span>' + (inv.length ? inv.map((k) => `<span class="${S.washed[k] ? 'ok' : ''}">${NAME[k]}${S.washed[k] ? ' ✓' : ''}</span>`).join('') : '<span>Empty</span>');
  const sh = stepsHtml(); if (sh !== lastSteps) { $('steps').innerHTML = sh; lastSteps = sh; }
  const o = ovModel(); const ov = $('ov'); if (!o) { if (lastOv) { ov.innerHTML = ''; lastOv = null; } } else { if (o.key !== lastOv) { ov.innerHTML = o.html; lastOv = o.key; const e = $('eye'); if (e) e.value = Math.round(S.eye * 100); } if (o.dyn) for (const id in o.dyn) { const el = $(id); if (el && el.__h !== o.dyn[id]) { el.innerHTML = o.dyn[id]; el.__h = o.dyn[id]; } } } }

/* ---------- input ---------- */
function svgPt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
svg.addEventListener('pointerdown', (e) => { const g = e.target.closest('[data-drag]'); if (!g) return; e.stopPropagation(); const p = svgPt(e); DRAG = { id:g.dataset.drag, el:g, x:p.x, y:p.y, moved:0 }; svg.setPointerCapture(e.pointerId); });
svg.addEventListener('pointermove', (e) => { if (!DRAG) return; const p = svgPt(e); const dx = p.x - DRAG.x, dy = p.y - DRAG.y; if (Math.hypot(dx, dy) > 5) DRAG.moved = 1; if (DRAG.moved) DRAG.el.setAttribute('transform', `translate(${dx} ${dy})`); });
svg.addEventListener('pointerup', (e) => { if (!DRAG) return; const d = DRAG; DRAG = null; if (d.moved) { d.el.style.display = 'none'; const t = document.elementFromPoint(e.clientX, e.clientY); d.el.style.display = ''; d.el.removeAttribute('transform'); let tgt = t && t.closest('[data-drop]'); if (tgt && tgt.dataset.drop === d.id) tgt = tgt.parentElement && tgt.parentElement.closest('[data-drop]'); if (tgt) drop(d.id, tgt.dataset.drop); else render(); } else { if (S.sel && S.sel !== d.id && d.el.dataset.drop) { drop(S.sel, d.el.dataset.drop); return; } S.sel = S.sel === d.id ? null : d.id; render(); } });
svg.addEventListener('pointercancel', () => { if (DRAG) { DRAG.el.removeAttribute('transform'); DRAG = null; render(); } });
svg.addEventListener('click', (e) => { const t = e.target.closest('[data-tap]'); if (t) return tap(t.dataset.tap); const dp = e.target.closest('[data-drop]'); if (dp && S.sel && !dp.dataset.drag) drop(S.sel, dp.dataset.drop); });
on(document, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'back') { S.scene = 'map'; S.sel = null; return render(); } if (b.dataset.act) return act(b.dataset.act); if (b.dataset.bal) return bal(b.dataset.bal); if (b.dataset.ov) return ovAct(b.dataset.ov); if (b.dataset.brief) { const n = briefingStep(b.dataset.brief, S.brief, data.briefing, !!S.review); if (n == null) { S.review = 0; S.brief = 0; } else S.brief = n; render(); const c = root.querySelector('.ov .card'); if (c) c.scrollTo(0, 0); return; } if (b.id === 'overview') { if (!S.intro) { S.review = 1; S.brief = 0; render(); } return; } if (b.dataset.why != null) { S.modal = { t:'why', i:+b.dataset.why }; return render(); }
  if (b.dataset.cact === 'check') { if (S.calc.a.some((x) => !String(x).trim())) { $('cerr').textContent = 'Fill in all five answers first.'; return; } if (S.calc.a.some((x) => !isFinite(parseNum(x)))) { $('cerr').textContent = 'One of your answers is not a number. Use a form like 0.100 or 5.01e-4.'; return; } S.calc.checked = 1; render(); const sc = calcScoreNow(); ctx.finish({ labId:data.id, mode:S.mode, techniqueMistakes:S.mistakes.map((m) => ({ key:m.key, text:m.text })), calcScore:sc, calcOutOf:5, readings:{ titres:S.titres, m1:S.bal.m1, m2:S.bal.m2 }, finishedAt:new Date().toISOString() }); } });
on(document, 'input', (e) => { const t = e.target; if (t.id === 'tapr') { const v = +t.value; if (v > 0 && !S.bu.wasOpen) S.bu.wasOpen = 1; S.tap = v; } else if (t.id === 'eye') { S.eye = (+t.value) / 100; render(); } else if (t.dataset.cq != null) { S.calc.a[+t.dataset.cq] = t.value; const er = $('cerr'); if (er) er.textContent = ''; } else if (t.id === 'rdval') { const er = $('rderr'); if (er) er.textContent = ''; } });
on(document, 'keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'rdval') { e.preventDefault(); recordRead(e.target.value); } });
on(document, 'pointerdown', (e) => { const b = e.target.closest('[data-hold]'); if (b) { e.preventDefault(); HOLD = b.dataset.hold; holdStep(); } });
['pointerup','pointercancel','blur'].forEach((ev) => on(window, ev, () => { HOLD = null; }));
function holdStep() { const p = S.pi;
  if (HOLD === 'stir') { if (!S.inv.rod) { toast('Collect a glass rod from the glassware store.'); HOLD = null; return; } if (!S.washed.rod) mistake('dirtyrod', 'The glass rod was not washed.', 'Residue on the rod contaminates the solution.'); S.bA.diss = Math.min(1, S.bA.diss + .035); if (S.bA.diss >= 1) { HOLD = null; toast('All the crystals have dissolved.'); } }
  else if (HOLD === 'pour') { if (!S.modal || S.modal.t !== 'cyl') { HOLD = null; return; } S.mc.vol = Math.min(50, S.mc.vol + (S.mc.vol < S.modal.target - 4 ? 1.2 : .25)); }
  else if (HOLD === 'S') { if (p.suck <= 0) { toast('The bulb is full of air. Press A to squeeze it first.'); HOLD = null; return; } const dv = p.vol < 22 ? 1.4 : .1; p.vol += dv; p.suck -= dv / 34; p.wiped = 0; p.touched = 0; if (p.vol > 29) { p.vol = 29; mistake('intofiller', 'Liquid was sucked up into the filler!', 'Above the mark there is only a short stem. Suck slowly and stop just above the mark.'); HOLD = null; } }
  else if (HOLD === 'E') { const near = Math.abs(p.vol - 25) < .15; p.vol = Math.max(0, p.vol - (near ? .004 : p.vol > 26 ? .25 : p.vol < 24.85 ? .6 : .02)); if (p.vol <= 0 && p.tilted) { p.rinses++; p.tilted = 0; toast(`Rinse ${p.rinses} let out into the waste.`); } } }
const iv = setInterval(() => { let dirty = 0; if (++saveTick % 30 === 0) ctx.save(snapshot()); if (S.timer) { S.timer.left -= .1 * S.timer.speed; if (S.timer.left <= 0) { const k = S.timer.key; S.timer = null; DONE[k](); } dirty = 1; }
  if (HOLD) { holdStep(); dirty = 1; }
  if (S.tap > 0 && (S.bu.R != null)) { const o = S.tap; if (o <= 30) { S.dropAcc += o / 30 * .5; while (S.dropAcc >= 1) { S.dropAcc -= 1; deliver(.05); } } else deliver(.08 + (o - 30) / 70 * .6); S.bu.wasOpen = 1; dirty = 1; }
  else if (S.tap === 0 && S.bu.wasOpen) { S.bu.wasOpen = 0; if (S.bu.R != null && !S.bu.rinsing && !S.bu.hanging) { S.bu.hanging = 1; S.bu.R += .05; if (!S.f.hangTip && !exam()) { S.f.hangTip = 1; toast('A drop is hanging from the tip. Touch it off.', 'Onto the waste beaker before a reading, or onto the flask wall during a titration.'); } } dirty = 1; }
  if (S.co.flash > .02) { const dist = S.cur.veq ? S.cur.veq - S.co.added : 9; S.co.flash *= S.swirl ? (dist > 2 ? .45 : .8) : .97; if (S.co.flash <= .02) S.co.flash = 0; dirty = 1; }
  if (S.scene === 'bal' && S.bal.onPan && (S.bal.doors || !S.bal.stable)) dirty = 1; if (dirty) render(); }, 100);
window.labState = () => JSON.parse(JSON.stringify(S));
const start = (data0) => { if (data0 && data0.ppe) { S = Object.assign(fresh(), data0); S.timer = null; S.modal = null; S.review = 0; S.brief = 0; } render(); };
cleanups.push(enhanceSheets($('ov')));
start(ctx.saved);
on(document.getElementById('exitLab'), 'click', () => { ctx.save(snapshot()); ctx.exit(); });
return { unmount() { ctx.save(snapshot()); clearInterval(iv); clearTimeout(TOASTT); cleanups.forEach((f) => f()); root.innerHTML = ''; delete window.labState; } };
}
