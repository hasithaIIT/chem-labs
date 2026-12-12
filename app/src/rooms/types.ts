/** A subject's lab room: the map students walk around, and what is kept in each area. */
export interface RoomItem {
  /** Full name, no abbreviations. */
  name: string;
  /** What it is used for, in one short sentence. */
  use: string;
}

export interface RoomZone {
  id: string;
  name: string;
  /** Position and size on the 400 × 500 map. */
  x: number; y: number; w: number; h: number;
  /** Colours the area on the map: work bench, store, safety, or outdoor field. */
  kind: 'work' | 'store' | 'safety' | 'outdoor';
  about: string;
  items: RoomItem[];
  /** Practical numbers (in this subject) that use this area. */
  practicals: number[];
}

export interface RoomData {
  id: string;
  subject: 'et' | 'bst' | 'ol';
  title: string;
  intro: string;
  /** Zone the student starts in. */
  start: string;
  zones: RoomZone[];
}

export interface RoomContext { exit(): void }
export interface RoomRuntime { unmount(): void }
