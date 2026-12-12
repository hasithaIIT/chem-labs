import './explorer.css';
import type { RoomContext, RoomData, RoomRuntime, RoomZone } from './types';
import { TECH, subjectById } from '../catalogue/technology';
import { OL } from '../catalogue/ordinary';
import { onLang, pick, t, langToggle } from '../i18n';

/**
 * Room explorer: walk around a subject's lab room on its floor map and see what each area holds.
 * Practicals for the subject will mount their own runtimes on this same map later.
 */
const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const FILL: Record<RoomZone['kind'], string> = { work: '#DDF1EC', store: '#E6E9FB', safety: '#FCEBD5', outdoor: '#D9EFC9' };

/** Splits a zone name into lines that fit its width at 12 px. */
function lines(name: string, w: number): string[] {
  const max = Math.max(6, Math.floor((w - 12) / 6.6));
  const out: string[] = [];
  let cur = '';
  for (const word of name.split(' ')) {
    if (!cur) cur = word;
    else if ((cur + ' ' + word).length <= max) cur += ' ' + word;
    else { out.push(cur); cur = word; }
  }
  if (cur) out.push(cur);
  return out;
}

export function mount(root: HTMLElement, room: RoomData, ctx: RoomContext): RoomRuntime {
  const subject = () => room.subject === 'ol' ? { name: t('nav.ol'), section: '' } : { name: subjectById(room.subject)!.name, section: 'Technology section' };
  const R = room as RoomData & { titleSi?: string; introSi?: string };
  const zname = (z: RoomZone) => pick(z.name, (z as RoomZone & { nameSi?: string }).nameSi);
  const entry = (n: number): { id: string; title: string; status: string } | undefined => {
    if (room.subject !== 'ol') return TECH.find((e) => e.subject === room.subject && e.number === n);
    const e = OL.find((x) => x.number === n);
    return e && { ...e, title: pick(e.title, e.titleSi) };
  };
  let at = room.start;
  const visited = new Set<string>([at]);

  let map: SVGSVGElement, panel: HTMLElement, count: HTMLElement;
  function frame() {
  root.classList.add('rx-root');
    root.innerHTML = `<header class="rx-top">
      <div><button class="rx-chip rx-exit" type="button" data-exit="1">← ${esc(t('room.back', { name: subject().name }).replace('← ', ''))}</button><h1>${esc(pick(room.title, R.titleSi))}</h1><p>${esc(subject().name)}${subject().section ? ' · ' + esc(subject().section) : ''}</p></div>
      <div class="rx-meta">${room.subject === 'ol' ? langToggle('dark') : ''}<span class="rx-chip">${t('room.visited')} <b id="rxCount">${visited.size}</b> ${t('room.of')} ${room.zones.length}</span></div>
    </header>
    <div class="rx-wrap">
      <main class="rx-col">
        <p class="rx-hint">${esc(pick(room.intro, R.introSi))}</p>
        <div class="rx-stage"><svg id="rxMap" viewBox="0 0 400 500" role="group" aria-label="${esc(room.title)} floor map"></svg></div>
        <div class="rx-legend" aria-hidden="true"><span><i style="background:${FILL.work}"></i>${t('room.legend.work')}</span><span><i style="background:${FILL.store}"></i>${t('room.legend.store')}</span><span><i style="background:${FILL.safety}"></i>${t('room.legend.safety')}</span>${room.zones.some((z) => z.kind === 'outdoor') ? `<span><i style="background:${FILL.outdoor}"></i>${t('room.legend.outdoor')}</span>` : ''}</div>
      </main>
      <aside class="rx-panel" id="rxPanel" aria-live="polite"></aside>
    </div>`;
  
      map = root.querySelector<SVGSVGElement>('#rxMap')!;
    panel = root.querySelector<HTMLElement>('#rxPanel')!;
    count = root.querySelector<HTMLElement>('#rxCount')!;
  }

  function drawMap() {
    let s = '<rect width="400" height="500" fill="#C9D9DD"/><rect x="10" y="10" width="380" height="480" rx="14" fill="#EEF4F5" stroke="#9FB3BB"/>';
    for (const z of room.zones) {
      const sel = z.id === at;
      const ls = lines(zname(z), z.w);
      const y0 = z.y + z.h / 2 - ((ls.length - 1) * 13) / 2 + 4;
      const label = ls.map((l, i) => `<tspan x="${z.x + z.w / 2}" y="${y0 + i * 13}">${esc(l)}</tspan>`).join('');
      s += `<g class="rx-zone" data-zone="${z.id}" role="button" tabindex="0" aria-label="${esc(zname(z))}${visited.has(z.id) ? ' ✓' : ''}" aria-pressed="${sel}">
        <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="10" fill="${FILL[z.kind]}" stroke="${sel ? '#0E7C74' : '#7E949D'}" stroke-width="${sel ? 3 : 1}"/>
        <text font-size="12" font-weight="700" fill="#24363F" text-anchor="middle">${label}</text>
        ${visited.has(z.id) && !sel ? `<circle cx="${z.x + z.w - 12}" cy="${z.y + 12}" r="6" fill="#0E7C74"/><path d="M${z.x + z.w - 15} ${z.y + 12} l2 2.5 l4 -5" stroke="#fff" stroke-width="1.8" fill="none"/>` : ''}
      </g>`;
    }
    const z = room.zones.find((q) => q.id === at)!;
    s += `<g transform="translate(${z.x + 16} ${z.y + z.h - 16})" aria-hidden="true"><circle r="9" fill="#0E7C74" stroke="#fff" stroke-width="3"/><circle r="3" cy="-1.5" fill="#fff"/></g>`;
    map.innerHTML = s;
  }

  function drawPanel() {
    const z = room.zones.find((q) => q.id === at)!;
    const used = z.practicals.length
      ? `<h3>${t('room.used')}</h3><ul class="rx-used">${z.practicals.map((n) => (() => { const e = entry(n); return `<li><b>${t('card.practical', { n })}</b> ${esc(e?.title ?? '')}${e?.status === 'ready' ? ` <a class="rx-play" href="#lab-${e.id}">${t('card.play')}</a>` : ''}</li>`; })()).join('')}</ul>`
      : '';
    panel.innerHTML = `<h2>${esc(zname(z))}</h2><p class="rx-about">${esc(z.about)}</p>
      <h3>${t('room.kept')}</h3><ul class="rx-items">${z.items.map((i) => `<li><b>${esc(i.name)}</b><span>${esc(i.use)}</span></li>`).join('')}</ul>${used}
      ${z.practicals.some((n) => entry(n)?.status !== 'ready') ? `<p class="rx-note">${t('room.more')}</p>` : ''}`;
  }

  function go(id: string) {
    if (!room.zones.some((z) => z.id === id)) return;
    at = id; visited.add(id); count.textContent = String(visited.size);
    drawMap(); drawPanel();
  }

  const onClick = (ev: Event) => {
    const t = ev.target as Element;
    if (t.closest('[data-exit]')) { ctx.exit(); return; }
    const z = t.closest<SVGGElement>('[data-zone]');
    if (z) {
      go(z.dataset.zone!);
      // On phones the details sit under the map, so bring them into view.
      if (window.innerWidth < 960) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
  const onKey = (ev: KeyboardEvent) => {
    const z = (ev.target as Element).closest<SVGGElement>('[data-zone]');
    if (z && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); go(z.dataset.zone!); (root.querySelector(`[data-zone="${z.dataset.zone}"]`) as SVGGElement | null)?.focus(); }
  };
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  const offLang = onLang(() => { frame(); drawMap(); drawPanel(); });
  frame(); drawMap(); drawPanel();

  return {
    unmount() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKey);
      offLang();
      root.innerHTML = '';
      root.classList.remove('rx-root');
    },
  };
}
