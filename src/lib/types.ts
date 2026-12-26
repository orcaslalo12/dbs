export type Vec3 = [number, number, number];
export type Side = 'L' | 'R';
export type Modality = 'DBS' | 'FUS';
export type Status = 'labelled' | 'humanitarian' | 'research';

export interface TargetCoordinates {
  system: string;
  template: string;
  left: Vec3 | null;
  right: Vec3 | null;
  /** Published box (absolute x) for sources that report a region instead of a point. */
  range: { x: [number, number]; y: [number, number]; z: [number, number] } | null;
  sd: Vec3 | null;
  sideBasis: string;
}

export interface Target {
  id: string;
  modality: Modality;
  abbr: string;
  name: string;
  structure: string;
  condition: string;
  group: string;
  status: Status;
  statusNote: string;
  statusSource: string | null;
  coordinates: TargetCoordinates | null;
  acpc: string | null;
  measurement: { type: string; description: string };
  study: { type: string; n: number | null; population: string };
  reference: string | null;
  original: string | null;
  anatomy: string;
  rationale: string;
  notes: string;
}

export interface Publication {
  id: string;
  authors: string;
  year: number;
  title: string;
  journal: string;
  doi: string;
  pmid: string | null;
}
