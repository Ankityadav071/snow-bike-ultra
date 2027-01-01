import * as THREE from 'three';

export type QualityPreset = 'high' | 'ultra';

export type ObstacleType = 'spruce' | 'hay' | 'pumpkin' | 'rock' | 'wall' | 'tractor';

export interface RampSpec {
  s: number;
  x: number;
  width: number;
  length: number;
  height: number;
  launchVy: number;
  boostSpeed: number;
  isTractorLaunch?: boolean;
}

export interface ObstacleSpec {
  type: ObstacleType;
  s: number;
  x: number;
  scale?: number;
  width?: number;
  rotY?: number;
}

export interface LandmarkPlacement {
  s: number;
  x: number;
  y?: number;
  scale?: number;
  rotY?: number;
}

export interface CheckpointSpec {
  id: number;
  s: number;
  reached: boolean;
  bannerMat?: THREE.MeshStandardMaterial;
  flagMeshes?: THREE.Mesh[];
  flagMat?: THREE.MeshStandardMaterial;
}

export interface LevelDefinition {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  trackLength: number;
  runoutLength: number;
  trackHalfWidth: number;
  playerLimitX: number;
  baseSpeed: number;
  maxBoostSpeed: number;
  streamRange?: { start: number; end: number };
  barnPassThroughS?: number;
  tractorS?: number;
  tractorX?: number;
  windmillPlacement?: LandmarkPlacement;
  controlPoints: THREE.Vector3[];
  checkpoints: { id: number; s: number }[];
  ramps: RampSpec[];
  obstacles: ObstacleSpec[];
  barns: LandmarkPlacement[];
  silos: LandmarkPlacement[];
}
