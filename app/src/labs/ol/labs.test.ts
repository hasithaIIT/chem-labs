import { describe, expect, it } from 'vitest';
import { OL } from '../../catalogue/ordinary';
import room from '../../rooms/ol-lab.json';
import type { ActivityLabData } from './runtime';
import { ART } from './kit';
import { BENCH_KINDS, drawBench, type Vessel } from './draw';
import { actions, frame, mixColour, mixText } from './animate';

const packs = import.meta.glob<{ default: ActivityLabData }>('./data/*.json', { eager: true });
const labs = Object.values(packs).map((m) => m.default);
const ABBR = /\b(?!NPN\b|PNP\b)[A-Z]{2,}\b/;
/** Oxidation states such as copper(II) are part of a chemical's full name, not abbreviations. */
const full = (t: string) => t.replace(/\((I|II|III|IV|V|VI|VII)\)/g, '');
const zones = new Set(room.zones.map((z) => z.id));

describe('step animations', () => {
  it('counts a reading up in the same units', () => {
    expect(mixText('28.0 °C', '36.0 °C', .5)).toBe('32.0 °C');
    expect(mixText('0.12 A', '0.36 A', 1)).toBe('0.36 A');
    expect(mixText('Still', 'Moves away', .2)).toBe('Still');
  });
  it('blends colours', () => { expect(mixColour('#000000', '#FFFFFF', .5)).toBe('#808080'); });
  it('pours when a level rises, tips in a solid, and drops in when only the colour changes', () => {
    const v = (props: Record<string, unknown>): Vessel => ({ id: 'a', kind: 'beaker', label: 'A', props });
    expect(actions([v({ level: 0 })], [v({ level: .5, colour: '#EEF6FA' })])[0].kind).toBe('pour');
    expect(actions([v({ level: .5 })], [v({ level: .5, solid: '#888888' })])[0].kind).toBe('solid');
    expect(actions([v({ level: .5, colour: '#3F8FD2' })], [v({ level: .5, colour: '#A9C9E4' })])[0].kind).toBe('drops');
  });
});

describe('Ordinary Level Science', () => {
  it('has a playable data pack for every practical in the list, Grade 10 and Grade 11', () => {
    expect(labs.length).toBe(OL.length);
    expect(OL.filter((e) => e.grade === 10).length).toBeGreaterThan(15);
    expect(OL.filter((e) => e.grade === 11).length).toBeGreaterThan(10);
    for (const e of OL) expect(labs.some((l) => l.id === e.id), e.id).toBe(true);
  });
});

describe.each(labs.map((l) => [l.id, l] as const))('%s', (_id, lab) => {
  it('has its own picture for every item in the stores', () => {
    for (const e of lab.equipment) {
      expect(ART[e.id], `${e.id} has no picture`).toBeTypeOf('function');
      const svg = ART[e.id](100, 100);
      expect(svg.length, e.id).toBeGreaterThan(80);
      expect(svg, e.id).not.toMatch(/NaN|undefined/);
    }
  });
  it('draws every bench item as the real thing, not a stand-in box or dial', () => {
    for (const v of lab.vessels) {
      expect(BENCH_KINDS, v.id).toContain(v.kind);
      expect(['device', 'meter'], `${v.id} (${v.label}) uses a stand-in drawing`).not.toContain(v.kind);
    }
    expect(drawBench(lab.vessels)).not.toMatch(/NaN|undefined/);
  });
  it('animates every step cleanly, from the bench before it to the bench after it', () => {
    let vs: Vessel[] = lab.vessels.map((v) => ({ ...v, props: { ...v.props } }));
    for (const st of lab.steps) {
      const next = vs.map((v) => ({ ...v, props: { ...v.props, ...(st.set[v.id] ?? {}) } }));
      for (const t of [0, .2, .4, .6, .8, .99]) expect(frame(vs, next, t), st.do).not.toMatch(/NaN|undefined|Infinity/);
      vs = next;
    }
  });

  it('uses areas that exist in the science lab', () => {
    for (const z of lab.activeZones) expect(zones.has(z), z).toBe(true);
    expect(lab.activeZones).toContain(lab.zone);
  });
  it('only changes vessels that are on the bench, with valid predictions and readings', () => {
    const ids = new Set(lab.vessels.map((v) => v.id));
    expect(lab.steps.length).toBeGreaterThanOrEqual(2);
    for (const st of lab.steps) {
      for (const id of Object.keys(st.set)) expect(ids.has(id), `${st.title}: ${id}`).toBe(true);
      if (st.predict) { expect(st.predict.options.length).toBeGreaterThan(1); expect(st.predict.answer).toBeLessThan(st.predict.options.length); }
      if (st.read) { expect(Number.isFinite(st.read.value)).toBe(true); expect(st.read.tol).toBeGreaterThanOrEqual(0); }
      expect(st.see.length).toBeGreaterThan(10);
      expect(st.why.length).toBeGreaterThan(5);
    }
  });
  it('has a quiz with explained answers', () => {
    expect(lab.questions.length).toBeGreaterThanOrEqual(3);
    for (const q of lab.questions) { expect(q.answer).toBeLessThan(q.options.length); expect(q.why.length).toBeGreaterThan(5); }
  });
  it('has needed and not-needed equipment, a briefing and sources', () => {
    expect(lab.equipment.some((e) => e.needed)).toBe(true);
    for (const e of lab.equipment.filter((x) => !x.needed)) expect(e.why.length).toBeGreaterThan(5);
    expect(lab.briefing.pages.map((p) => p.heading)).toEqual(['Why we do it', 'How it works', 'How you will do it', 'What you will come out with']);
    expect(lab.references.length).toBeGreaterThan(0);
    // The first source is always the textbook activity the practical follows, with its page.
    expect(lab.references[0].title).toMatch(/^Science, Grade 1[01], Part I{1,2} \(textbook\)$/);
    expect(lab.references[0].note).toMatch(/page \d/);
    for (const r of lab.references) expect(r.url).toMatch(/^https:\/\//);
  });
  it('lists its past exam questions with their paper, in our own words', () => {
    for (const p of lab.past ?? []) {
      expect(p.year).toBeGreaterThanOrEqual(2015); expect(p.year).toBeLessThanOrEqual(2024);
      expect(['I', 'II']).toContain(p.paper); expect(p.q).toMatch(/^\d{1,2}\b/);
      expect(p.url).toMatch(/^https:\/\/e-thaksalawa\.moe\.gov\.lk\/lcms\/mod\/resource\/view\.php\?id=\d+$/);
      expect(p.essence.split(/\s+/).length, p.essence).toBeLessThanOrEqual(40);
      expect(p.point.split(/\s+/).length, p.point).toBeLessThanOrEqual(35);
      // Sinhala mode shows the Sinhala summary: present, really Sinhala, and short.
      for (const x of [p.essenceSi, p.pointSi]) { expect(x, p.essence).toMatch(/[\u0D80-\u0DFF]/); expect(x!.split(/\s+/).length).toBeLessThanOrEqual(45); }
    }
  });
  it('writes names in full', () => {
    for (const t of [...lab.equipment.map((e) => e.name), ...lab.clothing.map((c) => c.name), ...lab.steps.map((s) => s.title), lab.title]) expect(full(t), t).not.toMatch(ABBR);
  });
});
