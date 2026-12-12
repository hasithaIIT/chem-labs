import { describe, expect, it } from 'vitest';
import { DICTS, lang, pick, setLang, t } from './i18n';
import { OL } from './catalogue/ordinary';
import room from './rooms/ol-lab.json';

const packs = import.meta.glob<{ default: any }>('./labs/ol/data/*.json', { eager: true });
const labs = Object.values(packs).map((m) => m.default);

describe('languages', () => {
  it('starts in English', () => { expect(lang()).toBe('en'); expect(t('nav.ol')).toBe('Ordinary Level'); });

  it('switches to Sinhala and falls back to English where there is no translation', () => {
    setLang('si');
    expect(t('nav.ol')).toBe('සාමාන්‍ය පෙළ');
    expect(pick('English only', null)).toBe('English only');
    expect(pick('English', '')).toBe('English');
    expect(pick('English', 'සිංහල')).toBe('සිංහල');
    expect(t('card.practical', { n: 7 })).toContain('7');
    setLang('en');
    expect(pick('English', 'සිංහල')).toBe('English');
  });

  it('has no Sinhala keys without an English original, and keeps every {placeholder}', () => {
    for (const [k, v] of Object.entries(DICTS.SI)) {
      expect(DICTS.EN, k).toHaveProperty(k);
      const ph = (x: string) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(ph(v!), k).toEqual(ph((DICTS.EN as Record<string, string>)[k]));
    }
  });
});

describe('Sinhala for Ordinary Level', () => {
  it('has a Sinhala title for every practical in the list', () => {
    for (const e of OL) expect(e.titleSi, e.id).toBeTruthy();
  });
  it.each(labs.map((l) => [l.id, l]))('%s has Sinhala overview pages and step titles', (_id, l) => {
    expect(l.si).toBeTruthy();
    expect(l.si.steps.length).toBe(l.steps.length);
    expect(l.si.briefing.pages.length).toBe(4);
    for (const p of l.si.briefing.pages) expect(p.paras.length + (p.points?.length ?? 0)).toBeGreaterThan(0);
    expect(l.si.title).toMatch(/[඀-෿]/);
  });
  it('names every area of the science lab in Sinhala', () => {
    for (const z of room.zones) expect((z as { nameSi?: string }).nameSi, z.id).toMatch(/[඀-෿]/);
  });
});
