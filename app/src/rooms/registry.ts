import type { RoomContext, RoomData, RoomRuntime } from './types';

/** Lab rooms for the Technology section, one per subject. Loaded only when a room is opened. */
export const ROOM_LOADERS: Record<string, () => Promise<{ data: RoomData; mount: (root: HTMLElement, data: RoomData, ctx: RoomContext) => RoomRuntime }>> = {
  et: async () => {
    const [data, rt] = await Promise.all([import('./et-workshop.json'), import('./explorer')]);
    return { data: data.default as unknown as RoomData, mount: rt.mount };
  },
  ol: async () => {
    const [data, rt] = await Promise.all([import('./ol-lab.json'), import('./explorer')]);
    return { data: data.default as unknown as RoomData, mount: rt.mount };
  },
  bst: async () => {
    const [data, rt] = await Promise.all([import('./bst-lab.json'), import('./explorer')]);
    return { data: data.default as unknown as RoomData, mount: rt.mount };
  },
};
