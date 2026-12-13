/**
 * Step animations for the O/L bench: when a student does a step, the bench moves from the state before the step to
 * the state after it, so the student sees how the step was done (liquid poured in, a solid tipped in, drops added,
 * a reading rising) instead of the picture simply changing.
 *
 * Pure functions: frame(prev, next, t) gives the bench at time t (0..1); the runtime plays the frames.
 */
import { benchSlots, drawBench, MOUTH, type Vessel } from './draw';

type Kind = 'pour' | 'solid' | 'drops';
interface Action { i: number; kind: Kind; colour: string }

const NUMERIC = ['level', 'rise', 'depth', 'size', 'pos'];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** Progress of a window [a, b] of the animation, eased. */
const win = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

const hex = (c: string) => /^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)) : null;
export function mixColour(a: string | undefined, b: string | undefined, t: number): string | undefined {
  if (a === b || t >= 1) return b;
  if (t <= 0) return a;
  const x = hex(a ?? '#EEF6FA'), y = hex(b ?? '#EEF6FA');
  if (!x || !y) return t < .5 ? a : b;
  return '#' + x.map((v, k) => Math.round(v + (y[k] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** A reading such as "28.0 °C" or "0.36 A" counts up to the new value with the same number of decimals and unit. */
export function mixText(a: string | undefined, b: string | undefined, t: number): string | undefined {
  if (a === b || t >= 1) return b;
  const re = /^(-?\d+(?:\.(\d+))?)(\s*\S.*)?$/;
  const x = a?.match(re), y = b?.match(re);
  if (!x || !y || (x[3] ?? '') !== (y[3] ?? '')) return t < .5 ? a : b;
  const v = Number(x[1]) + (Number(y[1]) - Number(x[1])) * t;
  return v.toFixed((y[2] ?? '').length) + (y[3] ?? '');
}

/** What the student is seen doing to each vessel in this step. */
export function actions(prev: Vessel[], next: Vessel[]): Action[] {
  const out: Action[] = [];
  next.forEach((n, i) => {
    const p = prev[i]?.props ?? {}, q = n.props;
    if (!(n.kind in MOUTH) || q.inverted || p.inverted) return;
    const up = (q.level ?? 0) - (p.level ?? 0);
    if (up > .04) out.push({ i, kind: 'pour', colour: q.colour ?? '#EEF6FA' });
    else if (q.solid && q.solid !== p.solid && !p.solid) out.push({ i, kind: 'solid', colour: q.solid });
    else if (q.colour && p.colour && q.colour !== p.colour && Math.abs(up) <= .04) out.push({ i, kind: 'drops', colour: '#B9D7E4' });
    else if (n.kind === 'spottile' && JSON.stringify(q.drops) !== JSON.stringify(p.drops)) out.push({ i, kind: 'drops', colour: '#C9973F' });
  });
  return out;
}

/** The bench part-way through a step. */
export function tween(prev: Vessel[], next: Vessel[], t: number, acts = actions(prev, next)): Vessel[] {
  return next.map((n, i) => {
    const p = prev[i]?.props ?? {}, q = n.props, a = acts.find((x) => x.i === i);
    // A pour fills during the middle of the animation; drops change the colour after they land.
    const fill = a?.kind === 'pour' ? win(t, .3, .85) : a?.kind === 'drops' ? win(t, .45, 1) : win(t, .15, .9);
    const props: Record<string, any> = { ...q };
    for (const k of NUMERIC) if (typeof q[k] === 'number' || typeof p[k] === 'number') props[k] = (p[k] ?? 0) + ((q[k] ?? 0) - (p[k] ?? 0)) * fill;
    props.colour = mixColour(p.colour, q.colour, a?.kind === 'pour' && !p.level ? 1 : fill);
    if (typeof q.text === 'string' || typeof p.text === 'string') props.text = mixText(p.text, q.text, fill);
    if (a?.kind === 'solid' && t < .55) props.solid = p.solid;
    if (n.kind === 'spottile' && t < .55) props.drops = p.drops;
    // Changes that are results (bubbles, gas, a glowing splint, a lit bulb) show once the action is done.
    for (const k of ['bubbles', 'fizz', 'foam', 'gas', 'splint', 'on', 'litmus', 'bands', 'pattern', 'nails', 'drawn']) if (k in q || k in p) props[k] = t < .6 ? p[k] : q[k];
    return { ...n, props };
  });
}

/** Colourless liquids are shown as a pale water blue while pouring, so the stream can be seen. */
const visible = (c: string) => { const x = hex(c); return x && x.every((v) => v > 0xD8) ? '#8FC3DA' : c; };
function pourArt(cx: number, top: number, liquid: string, t: number) {
  const colour = visible(liquid);
  const tilt = t < .2 ? win(t, 0, .2) : t > .85 ? 1 - win(t, .85, 1) : 1;
  const px = cx + 34, py = top - 46, ang = -75 * tilt;
  let s = `<g transform="rotate(${ang.toFixed(1)} ${px - 12} ${py - 14})"><path d="M${px - 14} ${py - 30} v28 a3 3 0 0 0 3 3 h22 a3 3 0 0 0 3 -3 v-28" fill="#FFFFFF" fill-opacity=".55" stroke="#6E8796" stroke-width="1.5"/>`
    + `<rect x="${px - 12}" y="${py - 18}" width="22" height="16" fill="${colour}" opacity="${(1 - win(t, .3, .85) * .8).toFixed(2)}"/><path d="M${px - 16} ${py - 30} h4" stroke="#6E8796" stroke-width="1.5"/></g>`;
  if (t > .25 && t < .88) {
    // The lip (top-left corner of the tilted beaker), turned about the pivot.
    const r = ang * Math.PI / 180, lx = -2, ly = -16;
    const sx = px - 12 + lx * Math.cos(r) - ly * Math.sin(r), sy = py - 14 + lx * Math.sin(r) + ly * Math.cos(r);
    s += `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${(sx - 6).toFixed(1)} ${(sy + 14).toFixed(1)} ${cx} ${top + 22}" fill="none" stroke="${colour}" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;
  }
  return s;
}
function solidArt(cx: number, top: number, colour: string, t: number) {
  const tip = t < .2 ? win(t, 0, .2) : t > .8 ? 1 - win(t, .8, 1) : 1;
  const sx = cx + 26, sy = top - 22;
  let s = `<g transform="rotate(${(-35 * tip).toFixed(1)} ${sx} ${sy})"><rect x="${sx}" y="${sy - 2}" width="46" height="4" rx="2" fill="#9AA6AC"/><ellipse cx="${sx - 4}" cy="${sy}" rx="10" ry="5" fill="#B8C2C7" stroke="#7F8C93"/><ellipse cx="${sx - 4}" cy="${sy - 2}" rx="7" ry="3" fill="${colour}" opacity="${(1 - win(t, .2, .6)).toFixed(2)}"/></g>`;
  if (t > .2 && t < .75) for (let k = 0; k < 6; k++) {
    const f = clamp((t - .2 - k * .05) / .3);
    if (f > 0 && f < 1) s += `<circle cx="${(cx + 14 - k * 3 - f * 10).toFixed(1)}" cy="${(sy + 4 + f * (top + 30 - sy)).toFixed(1)}" r="2.4" fill="${colour}" stroke="#555" stroke-width=".4"/>`;
  }
  return s;
}
function dropsArt(cx: number, top: number, colour: string, t: number) {
  const dy = top - 46 + 10 * win(t, 0, .15) - 10 * win(t, .85, 1);
  let s = `<rect x="${cx - 4}" y="${dy}" width="8" height="30" rx="3" fill="#FFFFFF" fill-opacity=".6" stroke="#6E8796" stroke-width="1.3"/><ellipse cx="${cx}" cy="${dy - 6}" rx="7" ry="9" fill="#2E3B42"/>`;
  for (let k = 0; k < 3; k++) {
    const f = clamp((t - .15 - k * .12) / .2);
    if (f > 0 && f < 1) s += `<ellipse cx="${cx}" cy="${(dy + 32 + f * (top + 24 - dy - 32)).toFixed(1)}" rx="2.6" ry="3.4" fill="${colour}" stroke="#7FA7B8" stroke-width=".5"/>`;
  }
  return s;
}

/** The whole bench at time t (0..1) of a step, with the hand action drawn over it. */
export function frame(prev: Vessel[], next: Vessel[], t: number): string {
  const acts = actions(prev, next), now = tween(prev, next, t, acts), slots = benchSlots(next.length);
  const extra = acts.map((a) => {
    const { cx, base } = slots[a.i], top = base - (MOUTH[next[a.i].kind] ?? 90);
    return a.kind === 'pour' ? pourArt(cx, top, a.colour, t) : a.kind === 'solid' ? solidArt(cx, top, a.colour, t) : dropsArt(cx, top, a.colour, t);
  }).join('');
  return drawBench(now, extra);
}
