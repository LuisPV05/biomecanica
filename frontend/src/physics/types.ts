import type { Vec3 } from './vec3';

export interface Force {
  id: string;
  label: string;
  point: Vec3;
  vector: Vec3;
  color?: string;
}

export interface Segment {
  id: string;
  label: string;
  from: Vec3;
  to: Vec3;
  massKg: number;
  comRatio: number;
}

export interface Joint {
  id: string;
  label: string;
  position: Vec3;
  axis: Vec3;
}

export interface Pose {
  joints: Joint[];
  segments: Segment[];
  forces: Force[];
  angles: Record<string, number>;
}
