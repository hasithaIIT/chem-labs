/**
 * Pre-lab briefing, shared by every lab runtime: why we do the practical, how it works, and what the student
 * comes out with, shown before the hands-on part and again from the Overview button.
 * The words live in each lab's data pack under "briefing"; the diagrams are drawn here.
 */
import { t } from '../i18n';

export interface BriefingPage {
  /** Small label above the title: "Why we do it", "How it works", "What you will come out with". */
  heading: string;
  title: string;
  paras: string[];
  points?: string[];
  /** A diagram from FIGURES, by name. */
  figure?: string;
}
export interface Briefing { pages: BriefingPage[] }

/** A document a lab or list is based on. Shown as a link so students and teachers can check it. */
export interface Reference {
  title: string;
  publisher: string;
  url: string;
  /** What we took from it, or how it is hosted. */
  note?: string;
}

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** One transistor row: three layers and the two junctions drawn as diodes, pointing the way current flows. */
function transistorRow(y: number, kind: 'NPN' | 'PNP') {
  const outer = kind === 'NPN' ? 'N' : 'P', mid = kind === 'NPN' ? 'P' : 'N';
  const fillOuter = kind === 'NPN' ? '#D6E6FB' : '#FBE0D6', fillMid = kind === 'NPN' ? '#FBE0D6' : '#D6E6FB';
  // Diode arrow: triangle pointing from P side to N side, with the bar on the N side.
  const diode = (x1: number, x2: number) => {
    const dir = Math.sign(x2 - x1), m = (x1 + x2) / 2, yy = y + 74;
    return `<line x1="${x1}" y1="${yy}" x2="${x2}" y2="${yy}" stroke="#24363F" stroke-width="2"/><path d="M${m - 9 * dir} ${yy - 9} L${m + 7 * dir} ${yy} L${m - 9 * dir} ${yy + 9} Z" fill="#24363F"/><line x1="${m + 8 * dir}" y1="${yy - 10}" x2="${m + 8 * dir}" y2="${yy + 10}" stroke="#24363F" stroke-width="3"/>`;
  };
  const bx = [60, 150, 240];
  // In an NPN the base (P) is the anode of both junctions, so both arrows point out from the base. In a PNP they point in.
  const d = kind === 'NPN' ? diode(150, 70) + diode(150, 230) : diode(70, 150) + diode(230, 150);
  return `<text x="10" y="${y + 30}" font-size="15" font-weight="700" fill="#16232B">${kind}</text>
    <rect x="${bx[0]}" y="${y}" width="80" height="44" rx="6" fill="${fillOuter}" stroke="#7E949D"/><rect x="${bx[1]}" y="${y}" width="80" height="44" rx="6" fill="${fillMid}" stroke="#7E949D"/><rect x="${bx[2]}" y="${y}" width="80" height="44" rx="6" fill="${fillOuter}" stroke="#7E949D"/>
    <text x="100" y="${y + 20}" font-size="15" font-weight="700" text-anchor="middle" fill="#16232B">${outer}</text><text x="190" y="${y + 20}" font-size="15" font-weight="700" text-anchor="middle" fill="#16232B">${mid}</text><text x="280" y="${y + 20}" font-size="15" font-weight="700" text-anchor="middle" fill="#16232B">${outer}</text>
    <text x="100" y="${y + 37}" font-size="11" text-anchor="middle" fill="#51636D">Emitter</text><text x="190" y="${y + 37}" font-size="11" text-anchor="middle" fill="#51636D">Base</text><text x="280" y="${y + 37}" font-size="11" text-anchor="middle" fill="#51636D">Collector</text>
    ${d}<circle cx="150" cy="${y + 74}" r="4" fill="#0E7C74"/>`;
}

export const FIGURES: Record<string, () => string> = {
  /** NPN and PNP as two diodes that meet at the base. */
  'transistor-junctions': () => `<svg viewBox="0 0 340 250" role="img" aria-label="An NPN transistor is two junctions pointing out from the base; a PNP transistor is two junctions pointing into the base.">
    ${transistorRow(12, 'NPN')}${transistorRow(132, 'PNP')}
    <text x="330" y="244" font-size="11" text-anchor="end" fill="#51636D">Arrow: the way current flows through a junction</text></svg>`,
  /** Burette of permanganate over the iron(II) solution, and the colour at the end point. */
  'titration-end-point': () => {
    const flask = (x: number, fill: string, label: string) => `<path d="M${x - 12} 120 v28 l-34 58 a10 10 0 0 0 9 15 h74 a10 10 0 0 0 9 -15 l-34 -58 v-28 Z" fill="#fff" stroke="#6E8796" stroke-width="2"/><path d="M${x - 38} 192 l-8 13 a10 10 0 0 0 9 15 h74 a10 10 0 0 0 9 -15 l-8 -13 Z" fill="${fill}"/><text x="${x}" y="240" font-size="11" text-anchor="middle" fill="#24363F" font-weight="700">${label}</text>`;
    return `<svg viewBox="0 0 340 250" role="img" aria-label="Purple potassium permanganate from the burette loses its colour in the iron(II) solution until one drop extra leaves the flask pale pink.">
      <rect x="66" y="8" width="16" height="110" rx="3" fill="#fff" stroke="#6E8796" stroke-width="2"/><rect x="68" y="24" width="12" height="92" fill="#7B2A8C"/><path d="M70 118 h8 l-2 10 h-4 Z" fill="#6E8796"/>
      <text x="92" y="40" font-size="11" fill="#24363F" font-weight="700">Potassium</text><text x="92" y="54" font-size="11" fill="#24363F" font-weight="700">permanganate</text><text x="92" y="68" font-size="11" fill="#51636D">purple</text>
      ${flask(74, '#EEF3D2', 'During: colour vanishes')}${flask(250, '#F6CFE3', 'End point: pale pink stays')}
      <path d="M150 180 h40" stroke="#0E7C74" stroke-width="3"/><path d="M186 172 l10 8 l-10 8 Z" fill="#0E7C74"/></svg>`;
  },
};

const safeUrl = (u: string) => (/^https:\/\//.test(u) ? u : '#');

/** A "Sources" list of links, used in briefings and under practical lists. Links open in a new tab. */
export function sourcesList(refs: Reference[] | undefined, heading = t('brief.sources')): string {
  if (!refs?.length) return '';
  return `<div class="sources"><h3>${esc(heading)}</h3><ul>${refs.map((r) => `<li><a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a><span>${esc(r.publisher)}${r.note ? ` · ${esc(r.note)}` : ''}</span></li>`).join('')}</ul></div>`;
}

/**
 * The briefing card for one page. On the last page, a first visit shows `startHtml` (how to use the lab and the
 * mode buttons); a review from the Overview button shows a button back to the lab.
 * Buttons carry data-brief="next" | "back" | "close"; mode buttons keep the runtime's own data-ov values.
 */
export function briefingCard(b: Briefing, page: number, opts: { review: boolean; startHtml: string; title: string; references?: Reference[] }): string {
  const total = b.pages.length + (opts.review ? 0 : 1);
  const p = Math.max(0, Math.min(page, total - 1));
  const dots = Array.from({ length: total }, (_, i) => `<i class="${i === p ? 'on' : i < p ? 'past' : ''}"></i>`).join('');
  const back = p > 0 ? `<button class="btn" type="button" data-brief="back">${t('brief.back')}</button>` : '';
  let body: string;
  if (p < b.pages.length) {
    const pg = b.pages[p];
    const fig = pg.figure && FIGURES[pg.figure] ? `<div class="brief-fig">${FIGURES[pg.figure]()}</div>` : '';
    const last = p === b.pages.length - 1;
    body = `<p class="brief-head">${esc(pg.heading)}</p><h2>${esc(pg.title)}</h2>${pg.paras.map((t) => `<p>${esc(t)}</p>`).join('')}${fig}${pg.points?.length ? `<ul class="brief-points">${pg.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${last ? sourcesList(opts.references) : ''}
      <div class="row">${back}${last && opts.review ? `<button class="btn go" type="button" data-brief="close">${t('brief.close')}</button>` : `<button class="btn go" type="button" data-brief="next">${last ? t('brief.start') : t('brief.next')}</button>`}${opts.review ? '' : p === 0 ? `<button class="btn brief-skip" type="button" data-brief="skip">${t('brief.skip')}</button>` : ''}</div>`;
  } else {
    body = `<p class="brief-head">${t('brief.ready')}</p><h2>${esc(opts.title)}</h2>${opts.startHtml}<div class="row">${back}</div>`;
  }
  return `<div class="ov"><div class="card brief" role="dialog" aria-label="Practical overview"><div class="brief-dots" aria-label="Page ${p + 1} of ${total}">${dots}</div>${body}</div></div>`;
}

/** Page index after a briefing button press, or null when the briefing should close. */
export function briefingStep(action: string, page: number, b: Briefing, review: boolean): number | null {
  const total = b.pages.length + (review ? 0 : 1);
  if (action === 'next') return Math.min(page + 1, total - 1);
  if (action === 'back') return Math.max(0, page - 1);
  if (action === 'skip') return review ? null : total - 1;
  return null;
}
