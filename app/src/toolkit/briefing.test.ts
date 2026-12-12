import { describe, expect, it } from 'vitest';
import et03 from '../labs/et03/lab.json';
import p19 from '../labs/p19/lab.json';
import { SUBJECTS } from '../catalogue/technology';
import { CHEM_SOURCES } from '../catalogue/labs';
import { FIGURES, briefingCard, briefingStep, sourcesList, type Briefing, type Reference } from './briefing';

const labs = [et03, p19] as unknown as { id: string; briefing: Briefing; references: Reference[] }[];
const okRef = (r: Reference) => { expect(r.url, r.title).toMatch(/^https:\/\//); expect(r.title.length).toBeGreaterThan(5); expect(r.publisher.length).toBeGreaterThan(2); };

describe.each(labs)('briefing for $id', (lab) => {
  it('covers why, how and the outcome, with known diagrams', () => {
    const heads = lab.briefing.pages.map((p) => p.heading);
    expect(heads).toEqual(['Why we do it', 'How it works', 'How you will do it', 'What you will come out with']);
    for (const p of lab.briefing.pages) if (p.figure) expect(FIGURES[p.figure], p.figure).toBeTypeOf('function');
  });
  it('links its sources', () => {
    expect(lab.references.length).toBeGreaterThan(0);
    lab.references.forEach(okRef);
    const last = briefingCard(lab.briefing, lab.briefing.pages.length - 1, { review: false, startHtml: '', title: 't', references: lab.references });
    for (const r of lab.references) expect(last).toContain(r.url.replace(/&/g, '&amp;'));
  });
  it('pages forwards, back, skips to the start page, and closes when reviewing', () => {
    const n = lab.briefing.pages.length;
    expect(briefingStep('next', 0, lab.briefing, false)).toBe(1);
    expect(briefingStep('back', 0, lab.briefing, false)).toBe(0);
    expect(briefingStep('skip', 0, lab.briefing, false)).toBe(n);
    expect(briefingStep('next', n - 1, lab.briefing, true)).toBe(n - 1);
    expect(briefingStep('close', 2, lab.briefing, true)).toBeNull();
  });
});

describe('catalogue sources', () => {
  it('every list links where it comes from', () => {
    [...CHEM_SOURCES, ...SUBJECTS.flatMap((s) => s.sources)].forEach(okRef);
    for (const s of SUBJECTS) expect(s.sources.length, s.name).toBeGreaterThan(0);
  });
  it('never renders a non-https link', () => {
    expect(sourcesList([{ title: 'Bad link', publisher: 'Nobody', url: 'javascript:alert(1)' }])).toContain('href="#"');
  });
});
