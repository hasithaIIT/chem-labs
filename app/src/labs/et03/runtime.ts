import '../../toolkit/lab.css';
import './lab.css';
import { evalCond, type Cond } from '../../engine/conditions';
import { briefingCard, briefingStep, type Briefing, type Reference } from '../../toolkit/briefing';
import { enhanceSheets } from '../../toolkit/sheet';
import type { LabContext, LabRuntime } from '../../engine/types';
import room from '../../rooms/et-workshop.json';
import type { RoomData } from '../../rooms/types';
import {
  DIAL_LABEL, DIAL_UNIT, PAIRS, SOCKET_LABEL, display, makeTruth, mark, pairKey, readingMatches,
  type Answers, type Dial, type Pin, type ProbeAt, type Socket, type Truth,
} from './transistor';

/**
 * Runtime for transistor terminal identification (Engineering Technology Practical 3).
 * The lab map is the Engineering Technology workshop room; the bench view is a digital multimeter and the transistor.
 */
interface Thing { id: string; name: string; needed: boolean; why: string }
export interface TransistorLabData {
  id: string; number: number; version: number; title: string; shortTitle: string; aim: string; runtime: string;
  briefing: Briefing; references: Reference[];
  activeZones: string[]; lockText: string;
  constants: { vbeMin: number; vbeMax: number; gapMin: number; gapMax: number; readTolerance: number };
  clothing: Thing[]; equipment: Thing[];
  mistakes: Record<string, { text: string; why: string }>;
  steps: { phase: string; title: string; zone: string; done: Cond; why: string }[];
  questions: { id: keyof Answers; label: string; options: string[] }[];
}

interface State {
  v: number; scene: 'map' | 'entry' | 'elec'; at: string; mode: 'practice' | 'exam'; intro: boolean;
  ppe: Record<string, boolean>; inv: Record<string, boolean>; hold: 'red' | 'black';
  leads: { red: Socket | null; black: Socket | null }; dial: Dial; probes: { red: ProbeAt; black: ProbeAt };
  table: Record<string, string>; mistakes: { key: string; text: string; why: string }[];
  f: { leadsOk?: boolean; diodeSet?: boolean; shorted?: boolean; off?: boolean; returned?: boolean };
  calc: { a: Answers; checked: boolean; score: number }; truth: Truth; recording: boolean;
  /** Briefing page on screen, and whether it was reopened from the Overview button. */
  brief: number; review: boolean;
}

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const ZONES = (room as unknown as RoomData).zones;
const ZONE_FILL: Record<string, string> = { work: '#DDF1EC', store: '#E6E9FB', safety: '#FCEBD5', outdoor: '#D9EFC9' };
const LEG_TIP: Record<Pin, [number, number]> = { '1': [262, 350], '2': [300, 350], '3': [338, 350] };
const SOCKET_X: Record<Socket, number> = { a10: 46, ma: 94, com: 142, v: 190 };
const DIALS: Dial[] = ['off', 'dcv', 'acv', 'ohm', 'diode', 'dca'];

function label(x: number, y: number, t: string, fs = 11, maxChars = 12, fill = '#24363F') {
  const words = t.split(' '); const lines: string[] = []; let cur = '';
  for (const w of words) { if (!cur) cur = w; else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  return `<text x="${x}" y="${y}" font-size="${fs}" font-weight="700" fill="${fill}" text-anchor="middle" style="paint-order:stroke;stroke:${fill === '#fff' ? '#2B3338' : '#EEF4F5'};stroke-width:3px">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? fs + 1 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
}
const hit = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
const tick = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="8" fill="#0E7C74"/><path d="M${x - 4} ${y} l3 3 l5 -6" stroke="#fff" stroke-width="2" fill="none"/>`;

export function mount(root: HTMLElement, data: TransistorLabData, ctx: LabContext): LabRuntime {
  const fresh = (): State => ({
    v: data.version, scene: 'map', at: 'entry', mode: 'practice', intro: true, ppe: {}, inv: {}, hold: 'red',
    leads: { red: null, black: null }, dial: 'off', probes: { red: null, black: null }, table: {}, mistakes: [], f: {},
    calc: { a: { base: '', type: '', emitter: '', collector: '' }, checked: false, score: 0 }, truth: makeTruth(data.constants), recording: false, brief: 0, review: false,
  });
  const saved = ctx.saved as State | null;
  let S: State = saved && saved.v === data.version && saved.truth ? { ...saved, recording: false, brief: 0, review: false } : fresh();
  const FNS = { allPairs: (s: State) => PAIRS.every(([r, b]) => s.table[pairKey(r, b)] != null) };
  const STEPS = data.steps.map((st) => ({ ...st, ok: (s: State) => evalCond(st.done, s, FNS) }));
  const exam = () => S.mode === 'exam';
  let toastTimer = 0;

  root.classList.add('lab-root');
  root.innerHTML = `<header class="top">
<div><button class="chip exit" id="exitLab" type="button">← Engineering Technology practicals</button><h1>Practical ${data.number}</h1><p>${esc(data.shortTitle)}</p></div>
<div class="meta"><button class="chip overview" id="overview" type="button">Overview</button><span class="chip" id="mode">Practice</span><span class="chip">Mistakes <b id="mcount">0</b></span><span class="chip">Steps <b id="scount">0</b></span></div>
</header>
<div class="wrap">
<main class="col">
<div class="hint" id="hint"></div>
<div class="stage"><svg id="sc" viewBox="0 0 400 500" role="img" aria-label="Workshop scene"></svg><button class="back" id="back" type="button">← Workshop map</button></div>
<div class="acts" id="acts"></div>
<div id="calc"></div>
</main>
<aside class="steps" id="steps" aria-label="Practical steps"></aside>
</div>
<div id="ov"></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
  const $ = (id: string) => root.querySelector<HTMLElement>('#' + id)!;

  function toast(text: string, why?: string, bad = false) {
    const t = $('toast'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = text;
    if (why && !exam()) { const e = document.createElement('em'); e.textContent = why; t.append(e); }
    t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = window.setTimeout(() => { t.style.display = 'none'; }, bad ? 6500 : 4000);
  }
  function mistake(key: string) {
    if (S.mistakes.some((m) => m.key === key)) return;
    const m = data.mistakes[key]; S.mistakes.push({ key, text: m.text, why: m.why });
    if (!exam()) toast(m.text, m.why, true);
  }
  const shown = () => display(S.truth, S.dial, S.leads.red, S.leads.black, S.probes.red, S.probes.black);
  const leadsOk = () => S.leads.red === 'v' && S.leads.black === 'com';
  function update() {
    if (leadsOk()) S.f.leadsOk = true;
    if (leadsOk() && S.dial === 'diode') S.f.diodeSet = true;
  }

  /* ---------- scenes ---------- */
  function sMap() {
    let s = '<rect width="400" height="500" fill="#C9D9DD"/><rect x="10" y="10" width="380" height="480" rx="14" fill="#EEF4F5" stroke="#9FB3BB"/>';
    for (const z of ZONES) {
      const active = data.activeZones.includes(z.id);
      const lines = Math.ceil((z.name.length * 6.6) / (z.w - 12));
      s += `<g data-tap="zone:${z.id}" style="cursor:pointer;opacity:${active ? 1 : .6}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="10" fill="${active ? ZONE_FILL[z.kind] : '#E3E9EB'}" stroke="${active ? '#0E7C74' : '#7E949D'}" stroke-width="${active ? 2 : 1}"/>${label(z.x + z.w / 2, z.y + z.h / 2 + 4 - (lines - 1) * 6, z.name, 12, Math.floor((z.w - 12) / 6.6))}</g>`;
    }
    const z = ZONES.find((q) => q.id === S.at)!;
    return s + `<g transform="translate(${z.x + 16} ${z.y + z.h - 16})"><circle r="9" fill="#0E7C74" stroke="#fff" stroke-width="3"/><circle r="3" cy="-1.5" fill="#fff"/></g>`;
  }

  function sEntry() {
    const on = S.ppe.overalls;
    let s = '<rect width="400" height="500" fill="url(#wall)"/><rect y="440" width="400" height="60" fill="#B7C7CC"/>' + label(200, 36, 'Tap what you need to wear', 14, 40);
    s += `<g transform="translate(200 120)"><circle cy="20" r="26" fill="#C99A72"/><circle cx="-9" cy="18" r="3" fill="#24363F"/><circle cx="9" cy="18" r="3" fill="#24363F"/>
      <rect x="-40" y="50" width="80" height="150" rx="22" fill="${on ? '#2F5C8A' : '#8FA36B'}" stroke="#56707C"/>${on ? '<rect x="-6" y="56" width="12" height="140" fill="#24466B"/><rect x="-30" y="110" width="22" height="16" rx="3" fill="#24466B"/>' : ''}
      <rect x="-58" y="120" width="20" height="26" rx="8" fill="#C99A72"/><rect x="38" y="120" width="20" height="26" rx="8" fill="#C99A72"/>
      <rect x="-30" y="200" width="22" height="60" fill="${on ? '#2F5C8A' : '#3A4C56'}"/><rect x="8" y="200" width="22" height="60" fill="${on ? '#2F5C8A' : '#3A4C56'}"/></g>`;
    const spots: Record<string, [number, number]> = { overalls: [62, 150], helmet: [338, 120], gloves: [338, 240], ears: [62, 330] };
    for (const c of data.clothing) {
      if (S.ppe[c.id]) continue;
      const [x, y] = spots[c.id];
      const art = c.id === 'overalls' ? `<path d="M${x - 24} ${y - 40} h48 l8 90 h-22 l-4 -40 l-4 40 h-22 Z" fill="#2F5C8A" stroke="#24466B"/>`
        : c.id === 'helmet' ? `<rect x="${x - 26}" y="${y - 34}" width="52" height="48" rx="14" fill="#3A4C56"/><rect x="${x - 16}" y="${y - 20}" width="32" height="12" rx="2" fill="#1C8C6E"/>`
        : c.id === 'gloves' ? `<rect x="${x - 30}" y="${y - 30}" width="24" height="40" rx="8" fill="#B07A45"/><rect x="${x + 4}" y="${y - 30}" width="24" height="40" rx="8" fill="#B07A45"/>`
        : `<path d="M${x - 24} ${y} a24 24 0 0 1 48 0" stroke="#3A4C56" stroke-width="5" fill="none"/><rect x="${x - 32}" y="${y - 8}" width="16" height="24" rx="6" fill="#E5B62E"/><rect x="${x + 16}" y="${y - 8}" width="16" height="24" rx="6" fill="#E5B62E"/>`;
      s += `<g data-tap="wear:${c.id}" style="cursor:pointer">${hit(x - 48, y - 50, 96, 120)}${art}${label(x, y + 66, c.name, 11, 14)}</g>`;
    }
    if (on) s += label(200, 420, 'Ready. Go to the electrical and electronics bench.', 13, 60);
    return s;
  }

  function meterArt() {
    const d = shown();
    let s = `<rect x="14" y="120" width="204" height="340" rx="18" fill="#E5B62E" stroke="#8A6A10"/><rect x="24" y="130" width="184" height="320" rx="12" fill="#2B3338"/>
      <rect x="38" y="142" width="156" height="46" rx="4" fill="${d ? '#C9D8B6' : '#8E9A86'}"/>
      <text x="170" y="176" font-size="26" font-family="ui-monospace,Menlo,monospace" font-weight="700" fill="#1E2B20" text-anchor="end">${esc(d)}</text>
      <text x="186" y="176" font-size="11" font-weight="700" fill="#1E2B20" text-anchor="end">${d && d !== 'OL' ? DIAL_UNIT[S.dial] : ''}</text>`;
    DIALS.forEach((k, i) => {
      const y = 202 + i * 29; const sel = S.dial === k;
      s += `<g data-tap="dial:${k}" style="cursor:pointer">${hit(32, y - 4, 168, 27)}<rect x="34" y="${y - 2}" width="164" height="24" rx="6" fill="${sel ? '#0E7C74' : '#3A464C'}"/><circle cx="48" cy="${y + 10}" r="5" fill="${sel ? '#7FE0D3' : '#56656C'}"/><text x="60" y="${y + 15}" font-size="12" font-weight="700" fill="#fff">${DIAL_LABEL[k]}</text></g>`;
    });
    (Object.keys(SOCKET_X) as Socket[]).forEach((k) => {
      const x = SOCKET_X[k]; const ring = k === 'com' ? '#111' : '#C23B3B';
      s += `<g data-tap="sock:${k}" style="cursor:pointer">${hit(x - 23, 384, 46, 64)}<circle cx="${x}" cy="400" r="11" fill="#111" stroke="${ring}" stroke-width="4"/></g>`;
    });
    return s;
  }
  function transistorArt() {
    let s = `<rect x="246" y="342" width="108" height="16" rx="4" fill="#8A9CA5"/>${label(300, 136, 'Unknown transistor', 12, 30)}${label(300, 152, 'Flat face towards you', 10, 30)}
      <path d="M272 250 V196 a28 28 0 0 1 56 0 V250 Z" fill="#1E2328"/><text x="300" y="232" font-size="22" font-weight="700" fill="#9FB3BB" text-anchor="middle">?</text>
      <path d="M284 250 L262 345 M300 250 V345 M316 250 L338 345" stroke="#B9C4C9" stroke-width="4" stroke-linecap="round" fill="none"/>`;
    (['1', '2', '3'] as Pin[]).forEach((p) => {
      const [x, y] = LEG_TIP[p];
      const lx = 300 + (x - 300) * 0.53;
      s += `<g data-tap="leg:${p}" style="cursor:pointer">${hit(x - 18, 270, 36, 120)}<circle cx="${lx}" cy="300" r="10" fill="#fff" stroke="#56707C"/><text x="${lx}" y="305" font-size="13" font-weight="700" fill="#16232B" text-anchor="middle">${p}</text></g>`;
    });
    return s;
  }
  function probeAndLead(colour: string, sock: Socket | null, at: ProbeAt, park: [number, number]) {
    if (!sock) return '';
    const [px, py] = at === 'short' ? (colour === '#C23B3B' ? [292, 420] : [308, 420]) : at ? LEG_TIP[at] : park;
    const sx = SOCKET_X[sock];
    return `<path d="M${sx} 400 C ${sx} 485, ${px} 490, ${px} ${py + 34}" stroke="${colour}" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="${px - 4}" y="${py}" width="8" height="34" rx="3" fill="${colour}" stroke="#fff"/><line x1="${px}" y1="${py - 6}" x2="${px}" y2="${py}" stroke="#C9D2D6" stroke-width="2"/>`;
  }
  function sBench() {
    let s = '<rect width="400" height="500" fill="url(#wall)"/><rect y="372" width="400" height="128" fill="#3A4A54"/><rect y="366" width="400" height="8" fill="#5B6D77"/>';
    s += `<rect x="8" y="10" width="384" height="98" rx="8" fill="#D2DCE0" stroke="#9FB3BB"/>${label(200, 24, 'Component drawers', 11, 40)}`;
    data.equipment.forEach((e, i) => {
      const x = 46 + i * 77; const has = S.inv[e.id] || (e.id === 'trans' && S.f.returned);
      const art = e.id === 'meter' ? `<rect x="${x - 12}" y="34" width="24" height="36" rx="4" fill="#E5B62E"/><rect x="${x - 8}" y="38" width="16" height="8" fill="#C9D8B6"/>`
        : e.id === 'trans' ? `<path d="M${x - 9} 60 V44 a9 9 0 0 1 18 0 V60 Z" fill="#1E2328"/><path d="M${x - 5} 60 v12 M${x} 60 v12 M${x + 5} 60 v12" stroke="#B9C4C9" stroke-width="2"/>`
        : e.id === 'scope' ? `<rect x="${x - 20}" y="36" width="40" height="32" rx="3" fill="#7E8E96"/><rect x="${x - 15}" y="41" width="20" height="16" fill="#1B3B2E"/><path d="M${x - 14} 50 q4 -6 8 0 t8 0" stroke="#7FE0A0" fill="none"/>`
        : e.id === 'psu' ? `<rect x="${x - 20}" y="38" width="40" height="30" rx="3" fill="#3F6FA8"/><circle cx="${x - 8}" cy="54" r="5" fill="#ddd"/><circle cx="${x + 8}" cy="54" r="5" fill="#ddd"/>`
        : `<line x1="${x - 22}" y1="54" x2="${x + 22}" y2="54" stroke="#9AA" stroke-width="2"/><rect x="${x - 12}" y="48" width="24" height="12" rx="5" fill="#E3C99A"/><path d="M${x - 6} 48 v12 M${x} 48 v12 M${x + 5} 48 v12" stroke="#7A3B1F" stroke-width="2"/>`;
      s += `<g data-tap="take:${e.id}" style="cursor:pointer;opacity:${has ? .35 : 1}">${hit(x - 37, 28, 74, 78)}${art}${label(x, 86, e.name, 9.5, 13)}${has ? tick(x + 22, 38) : ''}</g>`;
    });
    if (S.inv.meter) s += meterArt();
    if (S.inv.trans) s += transistorArt();
    s += probeAndLead('#111', S.leads.black, S.probes.black, [244, 452]) + probeAndLead('#C23B3B', S.leads.red, S.probes.red, [230, 452]);
    // Socket names go on top of the leads so they stay readable.
    if (S.inv.meter) (Object.keys(SOCKET_X) as Socket[]).forEach((k) => { s += `<g pointer-events="none">${label(SOCKET_X[k], 426, SOCKET_LABEL[k], 9, 9, '#fff')}</g>`; });
    if (!S.inv.meter && !S.inv.trans) s += label(200, 260, 'Collect what you need from the component drawers.', 13, 40);
    return s;
  }

  /* ---------- panels ---------- */
  const nextStep = () => STEPS.findIndex((st) => !st.ok(S));
  function hint() {
    const i = nextStep();
    if (i < 0) return '<b>Practical complete.</b> Well done.';
    const st = STEPS[i];
    let extra = '';
    if (S.scene === 'map') extra = st.zone === 'entry' ? ' Tap the entrance.' : ' Tap the electrical and electronics bench.';
    if (S.scene === 'elec' && i === 5) extra = ' Put the red and black probes on two different legs, then tap Record this reading.';
    return `<b>Next:</b> ${esc(st.title)}.${extra}`;
  }
  function steps() {
    const now = nextStep(); let h = '<h2>Steps</h2>'; let ph = '';
    STEPS.forEach((st, i) => {
      if (st.phase !== ph) { h += (ph ? '</ol>' : '') + `<h3>${esc(st.phase)}</h3><ol>`; ph = st.phase; }
      const d = st.ok(S);
      h += `<li><button type="button" class="st ${d ? 'done' : ''} ${i === now ? 'now' : ''}" data-why="${i}"><i>${d ? '✓' : i + 1}</i><span>${esc(st.title)}${i === now ? '<small>Next</small>' : ''}</span></button></li>`;
    });
    return h + '</ol>';
  }
  function acts() {
    if (S.scene === 'entry') return S.ppe.overalls ? '<button class="btn go" type="button" data-act="toBench">Go to the electrical and electronics bench</button>' : '';
    if (S.scene !== 'elec' || !S.inv.meter) return '';
    const b = (a: string, t: string, cls = '') => `<button class="btn ${cls}" type="button" data-act="${a}">${t}</button>`;
    let h = `<span class="note">Holding:</span>${b('holdRed', 'Red lead', S.hold === 'red' ? 'on' : '')}${b('holdBlack', 'Black lead', S.hold === 'black' ? 'on' : '')}`;
    h += `<span class="note" style="flex-basis:100%">Tap a socket on the meter to plug in the lead you are holding, or a transistor leg to touch its probe there.</span>`;
    h += b('short', 'Touch the probes together') + b('lift', 'Lift the probes off');
    const pr = S.probes.red, pb = S.probes.black;
    if (pr && pb && pr !== 'short' && pb !== 'short' && pr !== pb) h += b('record', `Record this reading (red on ${pr}, black on ${pb})`, 'go');
    if (S.calc.checked) { if (!S.f.off) h += b('off', 'Switch the multimeter off', 'go'); if (!S.f.returned) h += b('return', 'Put the transistor back in its drawer', 'go'); }
    return h;
  }
  function calcPanel() {
    if (!S.inv.meter) return '';
    const rows = PAIRS.map(([r, k]) => { const v = S.table[pairKey(r, k)]; return `<tr><td>${r}</td><td>${k}</td><td>${v == null ? '—' : esc(v === 'OL' ? 'OL' : v + ' V')}</td></tr>`; }).join('');
    let h = `<section class="panel"><h2>Your readings</h2><table><thead><tr><th>Red probe on leg</th><th>Black probe on leg</th><th>Display</th></tr></thead><tbody>${rows}</tbody></table>`;
    if (!FNS.allPairs(S)) return h + '<p class="note">Record all six pairs, then work out the terminals here.</p></section>';
    const res = S.calc.checked ? mark(S.truth, S.calc.a) : null;
    h += '<h3>Your conclusions</h3>';
    for (const q of data.questions) {
      const ok = res?.[q.id];
      h += `<div class="q"><label for="q-${q.id}">${esc(q.label)}</label><select id="q-${q.id}" data-q="${q.id}" ${S.calc.checked ? 'disabled' : ''}><option value="">Choose</option>${q.options.map((o) => `<option ${S.calc.a[q.id] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>${res ? `<p class="fb ${ok ? 'ok' : 'no'}">${ok ? 'Correct.' : 'Not this one.'}</p>` : ''}</div>`;
    }
    if (!S.calc.checked) return h + '<p class="err" id="cerr"></p><button class="btn go" type="button" data-act="check">Check my conclusions</button></section>';
    const t = S.truth; const name = { E: 'emitter', C: 'collector' };
    const on = PAIRS.filter(([r, k]) => S.table[pairKey(r, k)] !== 'OL').map(([r, k]) => `red on ${r}, black on ${k}`);
    h += `<h3>How to work it out</h3>
      <div class="step"><b>1. Find the base</b><div class="how">Only two pairs conducted: ${on.join(' and ')}.</div><div class="w">The leg shared by both is leg ${t.B}, the base. A transistor is two junctions that meet at the base.</div></div>
      <div class="step"><b>2. Find the type</b><div class="how">The ${t.kind === 'NPN' ? 'red (positive)' : 'black (negative)'} probe was on the base each time it conducted.</div><div class="w">${t.kind === 'NPN' ? 'Current flowed from the base out to the other legs, so the base is P-type material between two N-type layers: an NPN transistor.' : 'Current flowed into the base from the other legs, so the base is N-type material between two P-type layers: a PNP transistor.'}</div></div>
      <div class="step"><b>3. Tell the emitter from the collector</b><div class="how">Base to leg ${t.E}: ${t.vbe.toFixed(3)} V. Base to leg ${t.C}: ${t.vbc.toFixed(3)} V.</div><div class="w">The base–emitter junction gives the slightly higher reading because the emitter is more heavily doped. So leg ${t.E} is the ${name.E} and leg ${t.C} is the ${name.C}.</div></div>
      <p><b>Conclusions: ${S.calc.score} out of 4.</b> ${S.mistakes.length ? `Technique mistakes: ${S.mistakes.map((m) => esc(m.text)).join('; ')}.` : 'No technique mistakes.'}</p>`;
    if (S.f.off && S.f.returned) h += '<div class="row"><button class="btn go" type="button" data-act="restart">Try another transistor</button><button class="btn" type="button" data-act="exit">Back to practicals</button></div>';
    return h + '</section>';
  }
  function overlay() {
    if (S.intro || S.review) return briefingCard(data.briefing, S.brief, { review: S.review, title: `Practical ${data.number}: ${data.title}`, references: data.references,
      startHtml: '<p>Tap areas on the workshop map to walk there. At the bench, tap the lead you are holding, then a socket to plug it in or a transistor leg to touch its probe there. You read the meter yourself and write each value down. At the end you work out the terminals from your own readings.</p><p><b>Practice</b> shows hints and explains every mistake. <b>Exam</b> hides them until the end. You can reopen this overview at any time from the Overview button.</p><div class="row"><button class="btn go" type="button" data-ov="practice">Start in practice mode</button><button class="btn" type="button" data-ov="exam">Start in exam mode</button></div>' });
    if (S.recording) {
      const d = shown();
      return `<div class="ov"><div class="card"><h2>Write down the reading</h2><p>Red probe on leg ${S.probes.red}, black probe on leg ${S.probes.black}.</p><div class="lcd" aria-label="Meter display">${esc(d)}<small>${d !== 'OL' ? DIAL_UNIT[S.dial] : ''}</small></div><div class="field"><label for="rIn">What does the display show? Type the number in volts, or OL.</label><input id="rIn" inputmode="decimal" autocomplete="off"></div><p class="err" id="rErr"></p><div class="row"><button class="btn go" type="button" data-ov="save">Write it down</button><button class="btn" type="button" data-ov="close">Cancel</button></div></div></div>`;
    }
    return '';
  }

  let lastOv = '';
  function render() {
    update();
    const svg = $('sc');
    svg.innerHTML = `<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6F0F2"/><stop offset="1" stop-color="#D3E2E6"/></linearGradient></defs>` + (S.scene === 'map' ? sMap() : S.scene === 'entry' ? sEntry() : sBench());
    $('back').style.display = S.scene === 'map' ? 'none' : '';
    $('hint').innerHTML = hint();
    $('acts').innerHTML = acts();
    $('calc').innerHTML = calcPanel();
    $('steps').innerHTML = steps();
    const done = STEPS.filter((st) => st.ok(S)).length;
    $('scount').textContent = `${done}/${STEPS.length}`;
    $('mcount').textContent = exam() && !S.calc.checked ? '?' : String(S.mistakes.length);
    $('mode').textContent = exam() ? 'Exam' : 'Practice';
    const ov = overlay();
    if (ov !== lastOv) { $('ov').innerHTML = ov; lastOv = ov; (root.querySelector('#rIn') as HTMLInputElement | null)?.focus(); }
  }

  /* ---------- actions ---------- */
  function tap(a: string) {
    const [k, v] = a.split(':');
    if (k === 'zone') {
      if (!data.activeZones.includes(v)) { toast(data.lockText); return; }
      if (v === 'elec' && !S.ppe.overalls) { toast('Put on your overalls at the entrance first.'); return; }
      S.at = v; S.scene = v as State['scene'];
    } else if (k === 'wear') {
      const c = data.clothing.find((x) => x.id === v)!;
      if (!c.needed) { toast(`${c.name} is not needed here.`, c.why); return; }
      S.ppe[v] = true; toast(`${c.name} on.`);
    } else if (k === 'take') {
      const e = data.equipment.find((x) => x.id === v)!;
      if (!e.needed) { toast(`${e.name} is not needed for this practical.`, e.why); return; }
      if (S.f.returned && v === 'trans') return;
      S.inv[v] = true;
    } else if (k === 'dial') {
      S.dial = v as Dial;
      if (S.dial === 'off' && S.calc.checked) S.f.off = true;
    } else if (k === 'sock') {
      const other = S.hold === 'red' ? 'black' : 'red';
      if (S.leads[other] === v) S.leads[other] = null;
      S.leads[S.hold] = v as Socket;
    } else if (k === 'leg') {
      if (!S.leads[S.hold]) { toast(`Plug the ${S.hold} lead into the meter first.`); return; }
      S.probes[S.hold] = v as Pin;
      if (S.probes.red === 'short' || S.probes.black === 'short') { const o = S.hold === 'red' ? 'black' : 'red'; if (S.probes[o] === 'short') S.probes[o] = null; }
      if (S.hold === 'red' && !S.probes.black) { S.hold = 'black'; toast('Now the black lead. Tap a different leg for its probe.'); }
    }
    render();
  }
  function act(a: string) {
    switch (a) {
      case 'toBench': S.scene = 'elec'; S.at = 'elec'; break;
      case 'holdRed': S.hold = 'red'; break;
      case 'holdBlack': S.hold = 'black'; break;
      case 'lift': S.probes = { red: null, black: null }; break;
      case 'short':
        if (!S.leads.red || !S.leads.black) { toast('Plug both leads into the meter first.'); return; }
        S.probes = { red: 'short', black: 'short' };
        if (S.dial === 'diode' && leadsOk()) { S.f.shorted = true; toast('The display reads close to zero: the leads and the meter work.'); }
        else if (S.dial === 'off') toast('The meter is off. Turn the dial first.');
        break;
      case 'record':
        if (S.leads.red === 'a10' || S.leads.red === 'ma') { mistake('redCurrent'); render(); return; }
        if (S.leads.black !== 'com') { mistake('blackNotCommon'); render(); return; }
        if (S.dial === 'off') { toast('The meter is off. Turn the dial to diode test.'); return; }
        if (S.dial === 'ohm') { mistake('resistanceMode'); render(); return; }
        if (S.dial !== 'diode') { mistake('wrongDial'); render(); return; }
        if (!S.f.shorted) mistake('noCheck');
        S.recording = true; break;
      case 'check': {
        if (Object.values(S.calc.a).some((x) => !x)) { $('cerr').textContent = 'Answer all four questions first.'; return; }
        const r = mark(S.truth, S.calc.a);
        S.calc.checked = true; S.calc.score = Object.values(r).filter(Boolean).length;
        ctx.finish({ labId: data.id, mode: S.mode, techniqueMistakes: S.mistakes.map((m) => ({ key: m.key, text: m.text })), calcScore: S.calc.score, calcOutOf: 4, readings: { table: S.table, answers: S.calc.a }, finishedAt: new Date().toISOString() });
        toast(`Conclusions checked: ${S.calc.score} out of 4. Now switch off and tidy up.`);
        break;
      }
      case 'off': S.dial = 'off'; S.f.off = true; S.probes = { red: null, black: null }; break;
      case 'return': S.f.returned = true; S.inv.trans = false; S.probes = { red: null, black: null }; break;
      case 'restart': { const mode = S.mode; S = fresh(); S.mode = mode; S.intro = false; ctx.save(S); break; }
      case 'exit': ctx.save(S); ctx.exit(); return;
    }
    render();
  }
  function ovAct(a: string) {
    if (a === 'practice' || a === 'exam') { S.mode = a; S.intro = false; }
    if (a === 'close') S.recording = false;
    if (a === 'save') {
      const typed = (root.querySelector('#rIn') as HTMLInputElement).value;
      if (!typed.trim()) { $('rErr').textContent = 'Type what the display shows.'; return; }
      if (!readingMatches(shown(), typed, data.constants.readTolerance)) {
        mistake('misread');
        if (exam()) S.recording = false; else { $('rErr').textContent = 'That is not what the display shows. Look again.'; return; }
      } else {
        const d = shown();
        S.table[pairKey(S.probes.red as Pin, S.probes.black as Pin)] = d;
        S.recording = false;
        if (FNS.allPairs(S)) toast('All six pairs recorded. Work out the terminals below your readings.');
      }
    }
    render();
  }

  const onClick = (e: Event) => {
    const t = e.target as Element;
    const g = t.closest<SVGElement>('[data-tap]'); if (g) return tap(g.dataset.tap!);
    const b = t.closest<HTMLElement>('[data-act]'); if (b) return act(b.dataset.act!);
    const o = t.closest<HTMLElement>('[data-ov]'); if (o) return ovAct(o.dataset.ov!);
    const br = t.closest<HTMLElement>('[data-brief]');
    if (br) {
      const next = briefingStep(br.dataset.brief!, S.brief, data.briefing, S.review);
      if (next == null) { S.review = false; S.brief = 0; } else S.brief = next;
      render(); root.querySelector('.ov .card')?.scrollTo(0, 0); return;
    }
    if (t.closest('#overview')) { if (!S.intro) { S.review = true; S.brief = 0; render(); } return; }
    const w = t.closest<HTMLElement>('[data-why]'); if (w) { const st = STEPS[Number(w.dataset.why)]; toast(st.title, exam() ? undefined : st.why); return; }
    if (t.closest('#back')) { S.scene = 'map'; render(); return; }
    if (t.closest('#exitLab')) { ctx.save(S); ctx.exit(); }
  };
  const onChange = (e: Event) => { const s = (e.target as Element).closest<HTMLSelectElement>('[data-q]'); if (s) S.calc.a[s.dataset.q as keyof Answers] = s.value; };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && (e.target as Element).id === 'rIn') { e.preventDefault(); ovAct('save'); } };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('keydown', onKey);
  const unsheet = enhanceSheets($('ov'));
  const iv = window.setInterval(() => ctx.save(S), 4000);
  render();

  return {
    unmount() {
      ctx.save(S); clearInterval(iv); clearTimeout(toastTimer); unsheet();
      root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); root.removeEventListener('keydown', onKey);
      root.innerHTML = ''; root.classList.remove('lab-root');
    },
  };
}
