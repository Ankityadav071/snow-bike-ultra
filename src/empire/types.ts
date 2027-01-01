import type * as THREE from 'three';

export type IngredientId = 'assam' | 'darjeeling' | 'adrak' | 'elaichi' | 'kesar' | 'rose' | 'chili' | 'butter';
export type CropType = 'adrak' | 'elaichi' | 'tulsi';

export interface BlendSpec {
  id: string;
  name: string;
  base: 'assam' | 'darjeeling';
  addon: IngredientId | 'none';
  pricePerCup: number;
  qualityStars: 1 | 2 | 3 | 4 | 5;
  effectTag: string;
  colorHex: string;
}

export interface CustomerOrder {
  id: string;
  customerId: string;
  customerName: string;
  locationLabel: string;
  blendId: string;
  blendName: string;
  qty: number;
  offerPrice: number;
  counterPrice: number | null;
  status: 'pending' | 'accepted' | 'ready_deliver' | 'completed';
  message: string;
  dealChance: number;
}

export interface PlanterPot {
  index: number;
  x: number;
  z: number;
  crop: CropType | null;
  growth: number;     // 0..1 (1 = ready to harvest!)
  watered: boolean;
  growthRate: number;
  plantGroup: THREE.Group;
  soilMesh: THREE.Mesh;
  statusRing: THREE.Mesh;
  unlocked: boolean;
}

export interface CustomerNPC {
  id: string;
  name: string;
  locationLabel: string;
  favoriteEffect: string;
  loyalty: number; // 0..100
  x: number;
  z: number;
  rotY: number;
  shirtHex: string;
  group: THREE.Group;
  marker: THREE.Mesh;
}

export interface ShopUpgrade {
  id: 'pot_4' | 'pot_5' | 'fast_kettle' | 'skateboard' | 'helper' | 'neon_sign';
  title: string;
  desc: string;
  cost: number;
  owned: boolean;
}

export interface EmpireSave {
  cash: number;
  xp: number;
  repLevel: number;
  day: number;
  timeMinutes: number; // 0..1440
  ingredients: Record<IngredientId, number>;
  kulhads: number;
  bulkBlendId: string | null;
  bulkCups: number;
  packedStock: Record<string, number>; // blendId -> packed kulhad count
  discoveredBlends: string[];
  upgrades: Record<ShopUpgrade['id'], boolean>;
  dealsCompleted: number;
  weather: 'sunny' | 'barish';
}

export interface InteractPrompt {
  id: string;
  label: string;
  actionText: string;
  subText: string;
  kind: 'water' | 'plant' | 'harvest' | 'brew' | 'pack' | 'deliver' | 'mandi';
}

export interface EmpireHUDState {
  cash: number;
  xp: number;
  repLevel: number;
  repTitle: string;
  day: number;
  clockText: string;
  kulhads: number;
  bulkBlendName: string | null;
  bulkCups: number;
  totalPacked: number;
  activeOrderCount: number;
  readyDeliveryOrder: CustomerOrder | null;
  objectiveText: string;
  prompt: InteractPrompt | null;
  weather: 'sunny' | 'barish';
  speedMode: 'walk' | 'board';
  camMode: 'fps' | 'tps';
  playerX: number;
  playerZ: number;
  playerYaw: number;
}
