import './shell/shell.css';
import { CONFIG } from './config';
import { CATALOGUE, CHEM_SOURCES, UNITS, type CatalogueEntry } from './catalogue/labs';
import { sourcesList } from './toolkit/briefing';
import { SUBJECTS, TECH, areasFor, subjectById, type SubjectId, type TechEntry } from './catalogue/technology';
import { OL, OL_SOURCES, type OlEntry } from './catalogue/ordinary';
import { LAB_LOADERS } from './labs/registry';
import { ROOM_LOADERS } from './rooms/registry';
import { canOpen, clearDemo, getEntitlements, subscribe, type Customer, type Entitlements } from './services/entitlements';
import { bestFor, clearState, loadState, recordResult, results, saveState } from './services/progress';
import { flushOutbox, queued, sendFeedback, type FeedbackKind } from './services/feedback';
import { online } from './services/api';
import { loadSettings } from './services/settings';
import { cleanName, getUser, signIn, sync, userStats, type User } from './services/user';
import type { LabResult, LabRuntime } from './engine/types';

const APP_VERSION = '0.2.0';
const app = document.getElementById('app')!;
const labHost = document.getElementById('labHost')!;
let ent: Entitlements = { active: false, plan: null, expiresAt: null };
let unit = 'All';
let techSubject: SubjectId = 'et';
let techArea = 'All';
let olGrade: 10 | 11 = 10;
let olArea = 'All';
let running: LabRuntime | null = null;
let user: User | null = null;
/** Where to go once the student has entered their name. */
let afterName = 'ol';

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
function toast(msg: string) { const t = document.getElementById('shToast')!; t.textContent = msg; t.style.display = 'block'; setTimeout(() => { t.style.display = 'none'; }, 3500); }

function header(active: string) {
  const link = (h: string, label: string) => `<a href="#${h}" ${active === h ? 'aria-current="page"' : ''}>${label}</a>`;
  return `<header class="sh-top"><div><h1>${CONFIG.appName}</h1><p>${user ? `Hi ${esc(user.name)} · <a class="sh-who" href="#name">Not you? Change name</a>` : 'Ordinary and Advanced Level practicals'}</p></div><nav class="sh-nav" aria-label="Main">${link('ol', 'Ordinary Level')}${link('labs', 'Chemistry')}${link('tech', 'Technology')}${CONFIG.subscriptionsEnabled ? link('subscribe', ent.active ? 'My plan' : 'Subscribe') : ''}${link('improve', 'Suggest a change')}</nav></header>`;
}

function tagsFor(e: CatalogueEntry, best: LabResult | undefined) {
  const free = CONFIG.subscriptionsEnabled && CONFIG.freeLabs.includes(e.id);
  const t: string[] = [];
  if (e.status === 'coming') t.push('<span class="tag soon">Coming soon</span>');
  if (free) t.push('<span class="tag free">Free</span>');
  else if (!canOpen(e.id, ent)) t.push('<span class="tag lock">Subscribers</span>');
  if (best) t.push(`<span class="tag done">Done · calculation ${best.calcScore} out of ${best.calcOutOf}</span>`);
  return t.join('');
}

async function catalogueScreen() {
  const all = await results();
  const readyLabs = CATALOGUE.filter((e) => e.status === 'ready');
  const coming = CATALOGUE.filter((e) => e.status !== 'ready' && (unit === 'All' || e.unit === unit));
  const card = (e: CatalogueEntry) => `<button type="button" class="sh-card${e.status === 'ready' ? ' ready' : ''}" data-lab="${e.id}"><span class="n">${e.number}</span><span class="t">${esc(e.title)}</span><span class="u">Practical ${e.number} · ${esc(e.unit)}</span><span class="tags">${e.status === 'ready' ? '<span class="tag play">Play</span>' : ''}${tagsFor(e, bestFor(all, e.id))}</span></button>`;
  app.innerHTML = header('labs') + `<main class="sh-main">
    <div class="sh-banner"><span>${!CONFIG.subscriptionsEnabled ? '<b>Every lab is free</b> while we launch. Tell us what to improve.' : ent.active ? `Subscribed${ent.demo ? ' (demo on this device)' : ''}: <b>all labs unlocked</b>` : `<b>${CONFIG.freeLabs.length} labs free.</b> Subscribe to unlock the rest.`}</span><span class="sh-note">All 45 practicals for the General Certificate of Education Advanced Level, from the National Institute of Education handbook. ${readyLabs.length} ready to play now, with more added every release.</span></div>
    <h2 class="sh-section">Ready to play <span class="sh-count">${readyLabs.length}</span></h2>
    <div class="sh-grid">${readyLabs.map(card).join('')}</div>
    <h2 class="sh-section">Coming soon <span class="sh-count">${45 - readyLabs.length}</span></h2>
    <div class="sh-filters" role="group" aria-label="Filter by unit">${['All', ...UNITS].map((u) => `<button type="button" data-unit="${esc(u)}" aria-pressed="${u === unit}">${esc(u)}</button>`).join('')}</div>
    <div class="sh-grid">${coming.length ? coming.map(card).join('') : '<p class="sh-note">Every practical in this unit is ready to play.</p>'}</div>
    <div class="sh-sources">${sourcesList(CHEM_SOURCES)}</div>
  </main>`;
}

/** Every section is locked until the student enters a name. */
function nameScreen(changing = false) {
  app.innerHTML = `<header class="sh-top"><div><h1>${CONFIG.appName}</h1><p>Ordinary and Advanced Level practicals</p></div></header><main class="sh-main"><section class="sh-panel sh-name">
    <h2>${changing ? 'Change your name' : 'Welcome to the virtual lab'}</h2>
    <p>${changing ? 'Type the name you want to use.' : 'Type your name to start. We only keep your name, to greet you and to count how many students use the lab. No email or password is needed.'}</p>
    <form id="nameForm" novalidate><div class="sh-field"><label for="nameIn">Your name</label><input id="nameIn" maxlength="40" autocomplete="given-name" value="${changing && user ? esc(user.name) : ''}" placeholder="For example: Nimali"></div>
    <p class="sh-err" id="nameErr"></p><div class="sh-row"><button class="sh-btn go" type="submit">${changing ? 'Save' : 'Start'}</button>${changing ? '<a class="sh-btn" href="#labs">Cancel</a>' : ''}</div></form>
  </section></main>`;
  (document.getElementById('nameIn') as HTMLInputElement).focus();
}

/** For the owner: how many people use the app. Needs the backend and its admin token. */
async function adminScreen(token = sessionStorage.getItem('chemlab.admin') ?? '') {
  let body = '';
  if (!online()) body = '<p class="sh-err">No backend is connected to this build, so there is nothing to count yet. The counter starts once the backend is deployed and the web app is built with its address.</p>';
  else if (token) {
    try {
      const s = await userStats(token);
      sessionStorage.setItem('chemlab.admin', token);
      const d = (x: string | null) => (x ? new Date(x).toLocaleDateString() : '—');
      body = `<div class="sh-stats"><div><b>${s.users}</b><span>students in total</span></div><div><b>${s.activeLast7Days}</b><span>used it in the last 7 days</span></div><div><b>${s.newLast7Days}</b><span>new in the last 7 days</span></div></div>
        <h3>Latest ${s.recent.length}</h3><table class="sh-table"><thead><tr><th>Name</th><th>First seen</th><th>Last seen</th></tr></thead><tbody>${s.recent.map((r) => `<tr><td>${esc(r.name)}</td><td>${d(r.firstSeen)}</td><td>${d(r.lastSeen)}</td></tr>`).join('')}</tbody></table>`;
    } catch { sessionStorage.removeItem('chemlab.admin'); body = '<p class="sh-err">That token was not accepted.</p>'; }
  }
  app.innerHTML = header('admin') + `<main class="sh-main"><section class="sh-panel"><h2>Users</h2>
    ${online() && !body.includes('sh-stats') ? '<form id="adminForm" novalidate><div class="sh-field"><label for="adminIn">Admin token</label><input id="adminIn" type="password" autocomplete="off"></div><div class="sh-row" style="margin-top:10px"><button class="sh-btn go" type="submit">Show users</button></div></form>' : ''}
    ${body}</section></main>`;
}

/** Ordinary Level section: Grade 10 and Grade 11 Science, every practical playable, in one school science lab. */
async function olScreen(arg: string) {
  if (arg === '10' || arg === '11') { const g = Number(arg) as 10 | 11; if (g !== olGrade) { olGrade = g; olArea = 'All'; } }
  const done = await results();
  const list = OL.filter((e) => e.grade === olGrade && (olArea === 'All' || e.area === olArea));
  const card = (e: OlEntry) => `<button type="button" class="sh-card ready" data-ol="${e.id}"><span class="n">${e.number}</span><span class="t">${esc(e.title)}</span><span class="u">Practical ${e.number} · Grade ${e.grade} ${esc(e.area)}</span><span class="tags"><span class="tag play">Play</span>${e.demo ? '<span class="tag demo">Teacher demonstration</span>' : ''}${tagsFor(e as unknown as CatalogueEntry, bestFor(done, e.id)).replace('<span class="tag soon">Coming soon</span>', '')}</span></button>`;
  app.innerHTML = header('ol') + `<main class="sh-main">
    <div class="sh-tabs" role="tablist" aria-label="Grades">${([10, 11] as const).map((g) => `<a role="tab" href="#ol-${g}" aria-selected="${g === olGrade}">Grade ${g} Science <span class="sh-count">${OL.filter((e) => e.grade === g).length}</span></a>`).join('')}</div>
    <section class="sh-room">
      <div><h2>School science lab</h2><p class="sh-note">Every Ordinary Level Science practical from the current National Institute of Education syllabus, all playable. Practicals your teacher usually demonstrates are marked, and here you can do them yourself.</p></div>
      <button type="button" class="sh-btn go" data-room="ol">Walk into the lab</button>
    </section>
    <div class="sh-filters" role="group" aria-label="Filter by area">${['All', 'Biology', 'Chemistry', 'Physics'].map((a) => `<button type="button" data-olarea="${a}" aria-pressed="${a === olArea}">${a}</button>`).join('')}</div>
    <div class="sh-grid">${list.map(card).join('')}</div>
    <div class="sh-sources"><p class="sh-note">The list follows the current Grade 10 and Grade 11 Science syllabi, which were revised for learning recovery. A new syllabus is being introduced, with the first Ordinary Level examination under it planned for 2029.</p>${sourcesList(OL_SOURCES)}</div>
  </main>`;
}

/** Technology section: a tab per subject, the subject's lab room, and its practicals. */
async function techScreen(id: string) {
  const done = await results();
  if (subjectById(id) && id !== techSubject) { techSubject = id as SubjectId; techArea = 'All'; }
  const s = subjectById(techSubject)!;
  const all = TECH.filter((e) => e.subject === s.id);
  const ready = all.filter((e) => e.status === 'ready');
  const coming = all.filter((e) => e.status !== 'ready' && (techArea === 'All' || e.area === techArea));
  const card = (e: TechEntry) => `<button type="button" class="sh-card${e.status === 'ready' ? ' ready' : ''}" data-tech="${e.id}"><span class="n">${e.number}</span><span class="t">${esc(e.title)}</span><span class="u">Practical ${e.number} · ${esc(e.area)}</span><span class="tags">${e.status === 'ready' ? '<span class="tag play">Play</span>' + tagsFor(e as unknown as CatalogueEntry, bestFor(done, e.id)).replace('<span class="tag soon">Coming soon</span>', '') : '<span class="tag soon">Coming soon</span>'}</span></button>`;
  app.innerHTML = header('tech') + `<main class="sh-main">
    <div class="sh-tabs" role="tablist" aria-label="Technology subjects">${SUBJECTS.map((x) => `<a role="tab" href="#tech-${x.id}" aria-selected="${x.id === s.id}">${esc(x.name)} <span class="sh-count">${TECH.filter((e) => e.subject === x.id).length}</span></a>`).join('')}</div>
    <section class="sh-room">
      <div><h2>${esc(s.roomName)}</h2><p class="sh-note">${esc(s.blurb)} Walk in and see where every machine and tool is kept, and which practicals use each area.</p></div>
      <button type="button" class="sh-btn go" data-room="${s.room}">Walk into the ${s.id === 'et' ? 'workshop' : 'lab'}</button>
    </section>
    ${ready.length ? `<h2 class="sh-section">Ready to play <span class="sh-count">${ready.length}</span></h2><div class="sh-grid">${ready.map(card).join('')}</div>` : ''}
    <h2 class="sh-section">Coming soon <span class="sh-count">${all.length - ready.length}</span></h2>
    <div class="sh-filters" role="group" aria-label="Filter by area">${['All', ...areasFor(s.id)].map((a) => `<button type="button" data-area="${esc(a)}" aria-pressed="${a === techArea}">${esc(a)}</button>`).join('')}</div>
    <div class="sh-grid">${coming.map(card).join('')}</div>
    <div class="sh-sources"><p class="sh-note">This practical list is being checked against the National Institute of Education practical manuals, so titles and numbers may change.</p>${sourcesList(s.sources)}</div>
  </main>`;
}

async function openRoom(id: string): Promise<void> {
  const loader = ROOM_LOADERS[id];
  if (!loader) return route('tech');
  app.innerHTML = '<main class="sh-main"><p class="sh-note">Opening the room…</p></main>';
  const { data, mount } = await loader();
  app.innerHTML = '';
  running = mount(labHost, data, { exit: () => { location.hash = data.subject === 'ol' ? 'ol' : 'tech-' + data.subject; } });
}

/** "Chemistry practicals 3, 4 and 19, and Engineering Technology Practical 3" */
function freeLabsText() {
  const nums = (pre: string) => CONFIG.freeLabs.filter((id) => new RegExp(`^${pre}\\d`).test(id)).map((id) => Number(id.replace(/\D/g, '')));
  const list = (n: number[]) => n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : String(n[0]);
  const parts: string[] = [];
  const chem = nums('p'); if (chem.length) parts.push(`Chemistry ${chem.length > 1 ? 'practicals' : 'Practical'} ${list(chem)}`);
  for (const s of SUBJECTS) { const n = nums(s.id); if (n.length) parts.push(`${s.name} ${n.length > 1 ? 'practicals' : 'Practical'} ${list(n)}`); }
  return parts.join(', and ');
}

function subscribeScreen() {
  const plans = CONFIG.plans.map((p) => `<div class="sh-plan"><span class="p">${esc(p.name)}</span><span>${p.price ? esc(p.price) : 'Price set at launch'}</span><span class="sh-note">${esc(p.note)}</span><button class="sh-btn go" type="button" data-plan="${p.id}">${ent.active ? 'Switch to this plan' : 'Subscribe'}</button></div>`).join('');
  app.innerHTML = header('subscribe') + `<main class="sh-main"><section class="sh-panel">
    <h2>${ent.active ? 'Your plan' : 'Unlock every lab'}</h2>
    ${ent.active ? `<p class="sh-ok">Active: ${esc(ent.plan)}${ent.expiresAt ? ' · renews or ends ' + esc(new Date(ent.expiresAt).toLocaleDateString()) : ''}${ent.demo ? ' · demo unlock on this device only' : ''}</p>` : ''}
    <p>${freeLabsText()} are free. A subscription opens every lab, Chemistry and Technology, including every new lab as it is released, with practice and exam modes and your results saved.</p>
    <div class="sh-plans">${plans}</div>
    <p class="sh-note">${online() ? 'On the web you pay securely through PayHere. In the iPhone and Android apps you pay through the App Store or Google Play.' : 'Demo mode: no backend is connected, so subscribing only unlocks the labs on this device. No payment is taken.'}</p>
    ${ent.demo ? '<button class="sh-btn" type="button" data-clear-demo="1">Remove demo unlock</button>' : ''}
  </section></main>`;
}

async function improveScreen(sent: '' | 'sent' | 'queued' = '') {
  const waiting = await queued();
  const short = (t: string) => esc(t.length > 60 ? t.slice(0, 57) + '…' : t);
  const labOpts = `<optgroup label="Ordinary Level Science"><option value="room-ol">School science lab</option>${OL.map((e) => `<option value="${e.id}">${e.number}. ${short(e.title)}</option>`).join('')}</optgroup><optgroup label="Chemistry">${CATALOGUE.map((e) => `<option value="${e.id}">${e.number}. ${short(e.title)}</option>`).join('')}</optgroup>`
    + SUBJECTS.map((s) => `<optgroup label="${esc(s.name)}"><option value="room-${s.room}">${esc(s.roomName)}</option>${TECH.filter((e) => e.subject === s.id).map((e) => `<option value="${e.id}">${e.number}. ${short(e.title)}</option>`).join('')}</optgroup>`).join('');
  app.innerHTML = header('improve') + `<main class="sh-main"><section class="sh-panel">
    <h2>Suggest a change</h2>
    <p>Found a mistake, want a lab to work differently, or need a new feature? Tell us here. Suggestions are reviewed every week, and the ones we take on go into the next update.</p>
    ${sent ? `<p class="sh-ok" role="status">${sent === 'sent' ? 'Thank you! Your suggestion was sent.' : 'Thank you! Your suggestion is saved and will be sent when the app is online.'}</p>` : ''}
    <form id="fb" novalidate>
      <div class="sh-field"><label for="fbKind">What kind of change?</label><select id="fbKind"><option value="improvement">Improve how something works</option><option value="bug">Something is wrong or broken</option><option value="content">Chemistry content (steps, readings, answers)</option><option value="new-lab">A new lab or feature</option></select></div>
      <div class="sh-field" style="margin-top:12px"><label for="fbLab">Which lab? (optional)</label><select id="fbLab"><option value="">Not about one lab</option>${labOpts}</select></div>
      <div class="sh-field" style="margin-top:12px"><label for="fbTitle">Short title</label><input id="fbTitle" maxlength="120" autocomplete="off" placeholder="For example: let me zoom in on the burette scale"></div>
      <div class="sh-field" style="margin-top:12px"><label for="fbDetails">Details</label><textarea id="fbDetails" maxlength="4000" placeholder="What happened, what you expected, and why it matters to you."></textarea></div>
      <div class="sh-field" style="margin-top:12px"><label for="fbContact">Email, if you want a reply (optional)</label><input id="fbContact" type="email" maxlength="200" autocomplete="email"></div>
      <p class="sh-err" id="fbErr"></p>
      <button class="sh-btn go" type="submit">Send suggestion</button>
    </form>
    ${waiting ? `<p class="sh-note">${waiting} suggestion${waiting > 1 ? 's' : ''} waiting to be sent.</p>` : ''}
    <p class="sh-note">Please don’t include passwords or other private details.</p>
  </section></main>`;
}

/** PayHere needs the payer's name and contact details. Shown only when a real backend is connected. */
function payForm(planId: string) {
  const plan = CONFIG.plans.find((p) => p.id === planId)!;
  const f = (id: string, label: string, type = 'text', ac = '') => `<div class="sh-field" style="margin-top:10px"><label for="${id}">${label}</label><input id="${id}" type="${type}" autocomplete="${ac}" maxlength="120"></div>`;
  app.innerHTML = header('subscribe') + `<main class="sh-main"><section class="sh-panel"><h2>${esc(plan.name)} plan</h2><p class="sh-note">PayHere asks for these details for card payments. You will enter your card on PayHere’s secure page.</p>
    <form id="pay" data-pay-plan="${esc(planId)}" novalidate>${f('pFirst', 'First name', 'text', 'given-name')}${f('pLast', 'Last name', 'text', 'family-name')}${f('pEmail', 'Email', 'email', 'email')}${f('pPhone', 'Mobile number', 'tel', 'tel')}${f('pAddr', 'Address', 'text', 'street-address')}${f('pCity', 'City', 'text', 'address-level2')}
    <p class="sh-err" id="payErr"></p><button class="sh-btn go" type="submit">Continue to PayHere</button></form></section></main>`;
}
async function submitPay() {
  const v = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();
  const err = document.getElementById('payErr')!;
  const c: Customer = { firstName: v('pFirst'), lastName: v('pLast'), email: v('pEmail'), phone: v('pPhone'), address: v('pAddr'), city: v('pCity') };
  if (Object.values(c).some((x) => !x)) { err.textContent = 'Fill in every field.'; return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) { err.textContent = 'That email address doesn’t look right.'; return; }
  if (!/^\+?[0-9 ]{9,15}$/.test(c.phone)) { err.textContent = 'Enter a mobile number like 0771234567.'; return; }
  try { await subscribe((document.getElementById("pay") as HTMLElement).dataset.payPlan!, c); } catch { err.textContent = 'Could not start the payment. Check your connection and try again.'; }
}

async function openLab(id: string): Promise<void> {
  const tech = TECH.find((x) => x.id === id);
  const ol = OL.find((x) => x.id === id);
  const e = CATALOGUE.find((x) => x.id === id) ?? tech ?? ol;
  if (!e) return route('labs');
  const home = tech ? 'tech-' + tech.subject : ol ? 'ol-' + ol.grade : 'labs';
  if (!canOpen(id, ent)) { location.hash = 'subscribe'; toast('This lab is for subscribers.'); return; }
  const loader = LAB_LOADERS[id];
  if (!loader || e.status !== 'ready') { toast(`Practical ${e.number} is coming soon.`); location.hash = home; return; }
  app.innerHTML = '<main class="sh-main"><p class="sh-note">Opening the lab…</p></main>';
  const { data, mount } = await loader();
  app.innerHTML = '';
  running = mount(labHost, data, {
    saved: await loadState(id),
    save: (s) => { void saveState(id, s); },
    finish: (r) => { void recordResult(r); },
    exit: () => { location.hash = home; },
  });
}

function closeLab() { if (running) { running.unmount(); running = null; labHost.className = ''; } }

async function route(h: string = location.hash.slice(1) || 'labs'): Promise<void> {
  closeLab();
  window.scrollTo(0, 0);
  if (h === 'admin') return adminScreen();
  if (!user) { if (h !== 'name') afterName = h; return nameScreen(); }
  if (h === 'name') return nameScreen(true);
  if (h.startsWith('lab-')) return openLab(h.slice(4));
  if (h.startsWith('room-')) return openRoom(h.slice(5));
  if (h === 'tech' || h.startsWith('tech-')) return techScreen(h.slice(5));
  if (h === 'ol' || h.startsWith('ol-')) return olScreen(h.slice(3));
  if (h === 'subscribe') { if (!CONFIG.subscriptionsEnabled) { location.hash = 'labs'; return; } return subscribeScreen(); }
  if (h === 'improve') return improveScreen();
  return catalogueScreen();
}

app.addEventListener('click', async (ev) => {
  const t = ev.target as HTMLElement;
  const card = t.closest<HTMLElement>('[data-lab]');
  if (card) { location.hash = 'lab-' + card.dataset.lab; return; }
  const u = t.closest<HTMLElement>('[data-unit]');
  if (u) { unit = u.dataset.unit!; return catalogueScreen(); }
  const room = t.closest<HTMLElement>('[data-room]');
  if (room) { location.hash = 'room-' + room.dataset.room; return; }
  const olc = t.closest<HTMLElement>('[data-ol]');
  if (olc) { location.hash = 'lab-' + olc.dataset.ol; return; }
  const ola = t.closest<HTMLElement>('[data-olarea]');
  if (ola) { olArea = ola.dataset.olarea!; return void olScreen(String(olGrade)); }
  const area = t.closest<HTMLElement>('[data-area]');
  if (area) { techArea = area.dataset.area!; return void techScreen(techSubject); }
  const tech = t.closest<HTMLElement>('[data-tech]');
  if (tech) {
    const e = TECH.find((x) => x.id === tech.dataset.tech)!;
    if (e.status === 'ready') { location.hash = 'lab-' + e.id; return; }
    toast(`Practical ${e.number} is coming soon. You can already walk into the ${subjectById(e.subject)!.roomName} and look around.`);
    return;
  }
  const plan = t.closest<HTMLElement>('[data-plan]');
  if (plan) {
    if (online()) { payForm(plan.dataset.plan!); return; }
    await subscribe(plan.dataset.plan!); ent = await getEntitlements(); toast('Demo unlock on this device. No payment taken.'); subscribeScreen();
    return;
  }
  if (t.closest('[data-clear-demo]')) { await clearDemo(); ent = await getEntitlements(); subscribeScreen(); }
});

app.addEventListener('submit', async (ev) => {
  if ((ev.target as HTMLElement).id === 'pay') { ev.preventDefault(); return submitPay(); }
  if ((ev.target as HTMLElement).id === 'nameForm') {
    ev.preventDefault();
    const raw = (document.getElementById('nameIn') as HTMLInputElement).value;
    if (!cleanName(raw)) { document.getElementById('nameErr')!.textContent = 'Type a name of 2 to 40 letters. Sinhala, Tamil and English are all fine.'; return; }
    const first = !user;
    user = await signIn(raw);
    const go = first ? afterName : 'labs';
    if (location.hash.slice(1) === go) void route(go); else location.hash = go;
    toast(first ? `Welcome, ${user.name}!` : 'Name saved.');
    return;
  }
  if ((ev.target as HTMLElement).id === 'adminForm') { ev.preventDefault(); return void adminScreen((document.getElementById('adminIn') as HTMLInputElement).value.trim()); }
  if ((ev.target as HTMLElement).id !== 'fb') return;
  ev.preventDefault();
  const v = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();
  const err = document.getElementById('fbErr')!;
  if (v('fbTitle').length < 4) { err.textContent = 'Give your suggestion a short title.'; return; }
  if (v('fbDetails').length < 10) { err.textContent = 'Add a few words of detail so we can act on it.'; return; }
  if (v('fbContact') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('fbContact'))) { err.textContent = 'That email address doesn’t look right.'; return; }
  const res = await sendFeedback({ kind: v('fbKind') as FeedbackKind, labId: v('fbLab') || null, title: v('fbTitle'), details: v('fbDetails'), contact: v('fbContact'), appVersion: APP_VERSION, createdAt: new Date().toISOString() });
  void improveScreen(res);
});
app.addEventListener('input', (ev) => { if ((ev.target as HTMLElement).closest('#fb')) { const e = document.getElementById('fbErr'); if (e) e.textContent = ''; } });

window.addEventListener('hashchange', () => { void route(); });
(async () => { await loadSettings(); user = await getUser(); ent = await getEntitlements(); void flushOutbox(); void sync(); await route(); })();

export { clearState };
