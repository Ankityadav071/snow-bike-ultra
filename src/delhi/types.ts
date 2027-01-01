import type * as THREE from 'three';

export type WeatherMode = 'sunny' | 'barish';

export type DelhiVoiceEvent =
  | 'start'
  | 'punch'
  | 'ko'
  | 'pothole'
  | 'ped'
  | 'bus'
  | 'redlight'
  | 'stall'
  | 'rain'
  | 'sunny'
  | 'mission'
  | 'crash'
  | 'boost';

export interface RoadRect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  axis: 'x' | 'z';
  name: string;
}

export interface BuildingBox {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface TrafficVehicle {
  group: THREE.Group;
  kind: 'dtc_bus' | 'auto' | 'taxi' | 'car';
  x: number;
  z: number;
  vx: number;
  vz: number;
  dirX: number;
  dirZ: number;
  baseSpeed: number;
  halfW: number;
  halfL: number;
  axis: 'x' | 'z';
  roadCoord: number; // fixed lane center x (if axis=z) or z (if axis=x)
  hornCooldown: number;
  hitTimer: number;
}

export interface RivalBiker {
  group: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  hp: number;
  knockedTimer: number;
  hitFlash: number;
  loopIdx: number;
  speed: number;
  tauntTimer: number;
}

export interface Pedestrian {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  x: number;
  z: number;
  baseX: number;
  baseZ: number;
  dirX: number;
  dirZ: number;
  speed: number;
  phase: number;
  scaredTimer: number;
  span: number;
}

export interface Pothole {
  x: number;
  z: number;
  radius: number;
  mesh: THREE.Mesh;
}

export interface FoodStall {
  id: string;
  name: string;
  tagline: string;
  x: number;
  z: number;
  cooldown: number;
  group: THREE.Group;
  ring: THREE.Mesh;
}

export interface TrafficLightNode {
  x: number;
  z: number;
  phaseOffset: number;
  stateNS: 'green' | 'yellow' | 'red';
  nsMeshes: { r: THREE.Mesh; y: THREE.Mesh; g: THREE.Mesh }[];
  ewMeshes: { r: THREE.Mesh; y: THREE.Mesh; g: THREE.Mesh }[];
  fineCooldown: number;
}

export interface WorldCoin {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

export interface WorldRamp {
  mesh: THREE.Group;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  halfW: number;
  halfL: number;
  cooldown: number;
}

export interface DelhiMission {
  id: number;
  title: string;
  kind: 'stall' | 'ko' | 'checkpoint' | 'coins';
  targetX: number;
  targetZ: number;
  targetCount: number;
  progress: number;
  reward: number;
}

export interface DelhiStateSnapshot {
  mode: 'title' | 'playing' | 'crashed';
  speedKmh: number;
  cash: number;
  score: number;
  hp: number;
  nos: number;
  kos: number;
  weather: WeatherMode;
  roadName: string;
  missionTitle: string;
  missionDist: number;
  missionProgressText: string;
  x: number;
  z: number;
  heading: number;
  redLightHeat: number;
}
