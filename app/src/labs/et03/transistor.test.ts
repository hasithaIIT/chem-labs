import { describe, expect, it } from 'vitest';
import { PAIRS, display, forward, makeTruth, mark, readingMatches, type Truth } from './transistor';
import data from './lab.json';

const K = data.constants;
const npn: Truth = { kind: 'NPN', E: '1', B: '2', C: '3', vbe: 0.684, vbc: 0.641 };
const pnp: Truth = { kind: 'PNP', E: '3', B: '1', C: '2', vbe: 0.672, vbc: 0.630 };

describe('transistor physics', () => {
  it('conducts only from base to emitter and collector, in the right direction', () => {
    expect(forward(npn, '2', '1')).toBe(0.684);
    expect(forward(npn, '2', '3')).toBe(0.641);
    expect(PAIRS.filter(([r, b]) => forward(npn, r, b) != null)).toHaveLength(2);
    expect(forward(pnp, '3', '1')).toBe(0.672);
    expect(forward(pnp, '1', '3')).toBeNull();
    expect(PAIRS.filter(([r, b]) => forward(pnp, r, b) != null)).toHaveLength(2);
  });

  it('shows what a real meter shows', () => {
    expect(display(npn, 'off', 'v', 'com', '2', '1')).toBe('');
    expect(display(npn, 'diode', 'v', 'com', '2', '1')).toBe('0.684');
    expect(display(npn, 'diode', 'v', 'com', '1', '2')).toBe('OL');
    expect(display(npn, 'diode', 'v', 'com', 'short', 'short')).toBe('0.002');
    expect(display(npn, 'diode', 'ma', 'com', '2', '1')).toBe('OL');
    expect(display(npn, 'dcv', 'v', 'com', '2', '1')).toBe('0.000');
  });

  it('always makes base to emitter the higher junction, within realistic limits', () => {
    for (let i = 0; i < 200; i++) {
      const t = makeTruth(K);
      expect(new Set([t.E, t.B, t.C]).size).toBe(3);
      expect(t.vbe).toBeGreaterThan(t.vbc);
      expect(t.vbe).toBeGreaterThanOrEqual(K.vbeMin); expect(t.vbe).toBeLessThanOrEqual(K.vbeMax);
    }
  });

  it('checks typed readings and conclusions', () => {
    expect(readingMatches('0.684', '0.684', K.readTolerance)).toBe(true);
    expect(readingMatches('0.684', '.684 V', K.readTolerance)).toBe(true);
    expect(readingMatches('0.684', '0.648', K.readTolerance)).toBe(false);
    expect(readingMatches('OL', 'ol', K.readTolerance)).toBe(true);
    expect(readingMatches('OL', '0', K.readTolerance)).toBe(false);
    expect(mark(npn, { base: '2', type: 'NPN', emitter: '1', collector: '3' })).toEqual({ base: true, type: true, emitter: true, collector: true });
    expect(mark(npn, { base: '2', type: 'PNP', emitter: '3', collector: '1' })).toEqual({ base: true, type: false, emitter: false, collector: false });
  });

  it('writes clothing, equipment and steps in full', () => {
    const ABBR = /\b(?!NPN\b|PNP\b|OL\b)[A-Z]{2,}\b/;
    for (const t of [...data.clothing, ...data.equipment].map((x) => x.name).concat(data.steps.map((s) => s.title))) expect(t).not.toMatch(ABBR);
  });
});
