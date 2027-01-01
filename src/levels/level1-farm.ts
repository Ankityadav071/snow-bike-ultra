import * as THREE from 'three';
import type { LevelDefinition } from './types';

export const LEVEL_1_FARM: LevelDefinition = {
  id: 1,
  slug: 'snowy-farm',
  name: 'Snowy Farm',
  subtitle: 'Carve the alpine slope, clear the barn & launch over the tractor',
  trackLength: 920,
  runoutLength: 85,
  trackHalfWidth: 7.4,
  playerLimitX: 6.35,
  baseSpeed: 30,
  maxBoostSpeed: 50,
  streamRange: { start: 306, end: 344 },
  barnPassThroughS: 244,
  tractorS: 492,
  tractorX: 0,
  windmillPlacement: { s: 686, x: -17.2, y: 2.3, rotY: 0.58 },
  controlPoints: [
    new THREE.Vector3(0, 174, 14),
    new THREE.Vector3(0, 169, -28),
    new THREE.Vector3(10, 158, -94),
    new THREE.Vector3(24, 142, -168),
    new THREE.Vector3(4, 128, -244),     // Pass-through blue barn straight
    new THREE.Vector3(-4, 114, -314),    // Glacial creek crossing
    new THREE.Vector3(-11, 102, -396),   // Checkpoint 1
    new THREE.Vector3(-26, 82, -476),    // Steep tractor drop
    new THREE.Vector3(-30, 64, -552),    // Pumpkin patch
    new THREE.Vector3(-10, 52, -622),    // Checkpoint 2
    new THREE.Vector3(20, 38, -702),     // Banked Windmill curve
    new THREE.Vector3(38, 22, -786),     // Double boost sprint
    new THREE.Vector3(28, 7, -878),      // Finish straight
    new THREE.Vector3(20, -1, -990)      // Smooth valley run-out
  ],
  checkpoints: [
    { id: 0, s: 396 },
    { id: 1, s: 622 }
  ],
  barns: [
    { s: 98, x: -18.2, y: 2.4, scale: 1.08, rotY: 0.36 },
    { s: 348, x: 19.2, y: 2.4, scale: 1.0, rotY: -0.42 },
    { s: 545, x: 20.0, y: 2.6, scale: 1.18, rotY: -0.48 },
    { s: 772, x: -20.5, y: 2.6, scale: 1.06, rotY: 0.38 }
  ],
  silos: [
    { s: 105, x: -25.2, y: 2.5, scale: 1.05 },
    { s: 553, x: 27.2, y: 2.7, scale: 1.12 },
    { s: 780, x: -27.5, y: 2.7, scale: 0.96 }
  ],
  ramps: [
    { s: 122, x: 0, width: 3.8, length: 8.4, height: 2.05, launchVy: 15.6, boostSpeed: 46 },
    { s: 298, x: 1.6, width: 3.5, length: 7.4, height: 1.6, launchVy: 13.4, boostSpeed: 44 },
    { s: 364, x: -1.6, width: 3.6, length: 8.0, height: 1.95, launchVy: 14.8, boostSpeed: 46 },
    { s: 466, x: 0, width: 4.3, length: 9.4, height: 2.5, launchVy: 19.0, boostSpeed: 49, isTractorLaunch: true },
    { s: 576, x: -2.1, width: 3.6, length: 8.2, height: 2.0, launchVy: 15.0, boostSpeed: 47 },
    { s: 722, x: -2.2, width: 3.8, length: 8.4, height: 2.1, launchVy: 15.8, boostSpeed: 48 },
    { s: 798, x: 1.4, width: 3.9, length: 8.6, height: 2.2, launchVy: 16.6, boostSpeed: 50 }
  ],
  obstacles: [
    { type: 'hay', s: 64, x: -3.2 },
    { type: 'pumpkin', s: 70, x: 3.6, scale: 1.18 },
    { type: 'spruce', s: 88, x: 0.25, scale: 0.95 },
    { type: 'hay', s: 100, x: -3.9 },
    { type: 'rock', s: 104, x: 4.0 },
    { type: 'hay', s: 141, x: 0.0, scale: 1.04 },
    { type: 'wall', s: 166, x: -3.6, width: 3.4 },
    { type: 'pumpkin', s: 180, x: 3.1, scale: 1.24 },
    { type: 'rock', s: 198, x: -2.9 },
    { type: 'pumpkin', s: 222, x: 4.85, scale: 1.02 },
    { type: 'hay', s: 222, x: -4.85, scale: 0.95 },
    { type: 'spruce', s: 280, x: -3.3, scale: 0.9 },
    { type: 'rock', s: 284, x: 3.7, scale: 0.92 },
    { type: 'rock', s: 325, x: -3.5, scale: 0.92 },
    { type: 'wall', s: 432, x: 3.6, width: 3.3 },
    { type: 'hay', s: 438, x: -3.85, scale: 1.0 },
    { type: 'tractor', s: 492, x: 0 },
    { type: 'pumpkin', s: 528, x: -3.5, scale: 1.28 },
    { type: 'pumpkin', s: 536, x: 2.7, scale: 1.22 },
    { type: 'hay', s: 548, x: -0.4, scale: 1.04 },
    { type: 'rock', s: 560, x: 4.0 },
    { type: 'wall', s: 598, x: 3.2, width: 3.4 },
    { type: 'spruce', s: 652, x: -3.5, scale: 0.92 },
    { type: 'hay', s: 668, x: 3.2, scale: 1.06 },
    { type: 'rock', s: 692, x: 0.2 },
    { type: 'wall', s: 756, x: -3.2, width: 3.6 },
    { type: 'pumpkin', s: 774, x: 3.6, scale: 1.24 },
    { type: 'hay', s: 822, x: 1.2, scale: 1.0 },
    { type: 'spruce', s: 852, x: -3.9, scale: 0.95 },
    { type: 'spruce', s: 852, x: 3.9, scale: 0.95 },
    { type: 'rock', s: 878, x: -1.8, scale: 0.85 },
    { type: 'pumpkin', s: 886, x: 2.9, scale: 1.1 }
  ]
};
