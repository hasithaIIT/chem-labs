/**
 * The physics behind Practical 3: a hidden transistor and what a digital multimeter shows across its legs.
 * Kept free of any drawing code so it can be tested on its own.
 */
export type Pin = '1' | '2' | '3';
export type Kind = 'NPN' | 'PNP';
export type Dial = 'off' | 'dcv' | 'acv' | 'ohm' | 'diode' | 'dca';
export type Socket = 'a10' | 'ma' | 'com' | 'v';
/** Where a probe is: on a leg, touching the other probe, or resting on the bench (null). */
export type ProbeAt = Pin | 'short' | null;

export interface Truth { kind: Kind; E: Pin; B: Pin; C: Pin; vbe: number; vbc: number }
export interface Ranges { vbeMin: number; vbeMax: number; gapMin: number; gapMax: number }

export const PINS: Pin[] = ['1', '2', '3'];
/** The six ordered probe pairs: red on the first leg, black on the second. */
export const PAIRS: [Pin, Pin][] = [['1', '2'], ['2', '1'], ['1', '3'], ['3', '1'], ['2', '3'], ['3', '2']];
export const pairKey = (red: Pin, black: Pin) => `${red}-${black}`;

export const DIAL_LABEL: Record<Dial, string> = {
  off: 'Off', dcv: 'Direct voltage', acv: 'Alternating voltage', ohm: 'Resistance', diode: 'Diode test', dca: 'Direct current',
};
export const DIAL_UNIT: Record<Dial, string> = { off: '', dcv: 'V', acv: 'V', ohm: 'Ω', diode: 'V', dca: 'A' };
export const SOCKET_LABEL: Record<Socket, string> = { a10: '10 amps', ma: 'Milliamps', com: 'Common', v: 'Volts and ohms' };

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** A random transistor: any leg order, either type, realistic silicon junction voltages (base–emitter slightly higher). */
export function makeTruth(k: Ranges, rand: () => number = Math.random): Truth {
  const perms: Pin[][] = [['1', '2', '3'], ['1', '3', '2'], ['2', '1', '3'], ['2', '3', '1'], ['3', '1', '2'], ['3', '2', '1']];
  const [E, B, C] = perms[Math.min(5, Math.floor(rand() * 6))];
  const kind: Kind = rand() < 0.5 ? 'NPN' : 'PNP';
  const vbe = r3(k.vbeMin + rand() * (k.vbeMax - k.vbeMin));
  const vbc = r3(vbe - (k.gapMin + rand() * (k.gapMax - k.gapMin)));
  return { kind, E, B, C, vbe, vbc };
}

/** Junction voltage when the red (positive) probe is on one leg and the black on another, or null if no current flows. */
export function forward(t: Truth, red: Pin, black: Pin): number | null {
  if (t.kind === 'NPN' && red === t.B) return black === t.E ? t.vbe : black === t.C ? t.vbc : null;
  if (t.kind === 'PNP' && black === t.B) return red === t.E ? t.vbe : red === t.C ? t.vbc : null;
  return null;
}

/**
 * What the display shows. An empty string means the meter is off.
 * Resistance range: shown as open on every pair, as on many digital meters whose test voltage is too low to turn a junction on.
 */
export function display(t: Truth, dial: Dial, red: Socket | null, black: Socket | null, pr: ProbeAt, pb: ProbeAt): string {
  if (dial === 'off') return '';
  const measuresJunction = dial === 'diode' || dial === 'ohm';
  const open = measuresJunction ? 'OL' : '0.000';
  if (red !== 'v' || black !== 'com') return open;
  if (pr === 'short' && pb === 'short') return dial === 'diode' ? '0.002' : dial === 'ohm' ? '0.3' : '0.000';
  if (!pr || !pb || pr === 'short' || pb === 'short' || pr === pb) return open;
  if (dial === 'diode') { const v = forward(t, pr, pb); return v == null ? 'OL' : v.toFixed(3); }
  return open;
}

/** Does what the student typed match the display? Accepts OL for open, or the number in volts. */
export function readingMatches(shown: string, typed: string, tol: number): boolean {
  const s = typed.trim().toLowerCase().replace(/\s+/g, '');
  if (shown === 'OL') return s === 'ol' || s === 'o.l' || s === 'o.l.';
  const n = Number(s.replace(/v$/, ''));
  return s !== '' && isFinite(n) && Math.abs(n - Number(shown)) <= tol;
}

export interface Answers { base: string; type: string; emitter: string; collector: string }
export function mark(t: Truth, a: Answers): Record<keyof Answers, boolean> {
  return { base: a.base === t.B, type: a.type === t.kind, emitter: a.emitter === t.E, collector: a.collector === t.C };
}
