import type { LabContext, LabRuntime } from '../engine/types';

type Loader = () => Promise<{ data: any; mount: (root: HTMLElement, data: any, ctx: LabContext) => LabRuntime }>;

/** Lab data packs and the runtime that plays each one. Loaded only when a lab is opened. */
export const LAB_LOADERS: Record<string, Loader> = {
  p19: async () => {
    const [data, rt] = await Promise.all([import('./p19/lab.json'), import('./p19/runtime.js')]);
    return { data: data.default, mount: rt.mount as any };
  },
  et03: async () => {
    const [data, rt] = await Promise.all([import('./et03/lab.json'), import('./et03/runtime')]);
    return { data: data.default, mount: rt.mount as any };
  },
};
