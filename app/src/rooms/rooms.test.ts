import { describe, expect, it } from 'vitest';
import et from './et-workshop.json';
import bst from './bst-lab.json';
import ol from './ol-lab.json';
import { OL } from '../catalogue/ordinary';
import { TECH } from '../catalogue/technology';
import type { RoomData } from './types';

const rooms = [et, bst, ol] as unknown as RoomData[];
const numbersFor = (subject: string) => (subject === 'ol' ? OL.map((e) => e.number) : TECH.filter((e) => e.subject === subject).map((e) => e.number));
/** Allowed all-capital words: none yet. Names are written in full, as the app's style rule asks. */
const ABBREVIATION = /\b[A-Z]{2,}\b/;

describe.each(rooms)('room $id', (room) => {
  it('keeps every area inside the map without overlaps', () => {
    for (const z of room.zones) {
      expect(z.x).toBeGreaterThanOrEqual(10); expect(z.y).toBeGreaterThanOrEqual(10);
      expect(z.x + z.w).toBeLessThanOrEqual(390); expect(z.y + z.h).toBeLessThanOrEqual(490);
    }
    for (const a of room.zones) for (const b of room.zones) {
      if (a === b) continue;
      const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
      expect(apart, `${a.id} overlaps ${b.id}`).toBe(true);
    }
  });

  it('has unique areas, a valid start and practicals that exist', () => {
    const ids = room.zones.map((z) => z.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(room.start);
    const numbers = numbersFor(room.subject);
    for (const z of room.zones) for (const n of z.practicals) expect(numbers, `${z.id} lists practical ${n}`).toContain(n);
  });

  it('places every practical of the subject in at least one area', () => {
    const used = new Set(room.zones.flatMap((z) => z.practicals));
    for (const n of numbersFor(room.subject)) expect(used.has(n), `practical ${n} has no area`).toBe(true);
  });

  it('writes names in full', () => {
    for (const z of room.zones) {
      expect(z.name).not.toMatch(ABBREVIATION);
      for (const i of z.items) expect(i.name, i.name).not.toMatch(ABBREVIATION);
    }
  });
});

describe('technology practical list', () => {
  it('has unique ids and titles written in full', () => {
    expect(new Set(TECH.map((e) => e.id)).size).toBe(TECH.length);
    for (const e of TECH) expect(e.title, e.title).not.toMatch(ABBREVIATION);
  });
});
