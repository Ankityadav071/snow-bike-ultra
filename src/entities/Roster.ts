export type VehicleId = 'sport_bike' | 'cycle' | 'dustbin' | 'plate' | 'car' | 'hover_disk';
export type HeroId = 'rider' | 'vajra' | 'jaal' | 'kavach' | 'toofan';

export interface VehicleStats {
  speed: number;
  handling: number;
  jump: number;
  armor: number;
}

export interface VehicleAnchor {
  seatY: number;
  seatZ: number;
  handleZ: number;
  leanFactor: number;
  groundY: number;
  slideHideRider?: boolean;
}

export interface VehicleDef {
  id: VehicleId;
  name: string;
  emoji: string;
  tag: string;
  price: number;
  stats: VehicleStats;
  anchor: VehicleAnchor;
  ignoresPuddles: boolean;
  hornStyle: 'brass' | 'bell' | 'rocket';
  auraColor: string;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  emoji: string;
  archetype: string;
  perkLabel: string;
  price: number;
  strikeMult: number;
  jumpMult: number;
  superMult: number;
  startShield: boolean;
  slashColor: [number, number, number];
  capeColor: string;
  superName: string;
}

export const VEHICLE_DEFS: readonly VehicleDef[] = [
  {
    id: 'sport_bike',
    name: 'Agni Bike',
    emoji: '🏍️',
    tag: 'Balanced Sport',
    price: 0,
    stats: { speed: 7, handling: 7, jump: 7, armor: 6 },
    anchor: { seatY: 1.0, seatZ: 0.26, handleZ: -0.74, leanFactor: 1.0, groundY: 0 },
    ignoresPuddles: false,
    hornStyle: 'brass',
    auraColor: '#3b8aff'
  },
  {
    id: 'cycle',
    name: 'Desi Cycle',
    emoji: '🚲',
    tag: 'Agile Roadster',
    price: 250,
    stats: { speed: 5, handling: 10, jump: 8, armor: 4 },
    anchor: { seatY: 1.04, seatZ: 0.22, handleZ: -0.66, leanFactor: 1.18, groundY: 0 },
    ignoresPuddles: false,
    hornStyle: 'bell',
    auraColor: '#f5c84b'
  },
  {
    id: 'dustbin',
    name: 'Steel Dustbin',
    emoji: '🗑️',
    tag: 'Rocket Drum',
    price: 600,
    stats: { speed: 6, handling: 8, jump: 9, armor: 8 },
    anchor: { seatY: 1.02, seatZ: 0.08, handleZ: -0.45, leanFactor: 0.85, groundY: 0 },
    ignoresPuddles: false,
    hornStyle: 'rocket',
    auraColor: '#ff7d26'
  },
  {
    id: 'plate',
    name: 'Turbo Thali',
    emoji: '🍽️',
    tag: 'Spark Sled',
    price: 1100,
    stats: { speed: 8, handling: 8, jump: 9, armor: 7 },
    anchor: { seatY: 0.42, seatZ: 0.05, handleZ: -0.48, leanFactor: 1.15, groundY: 0.12 },
    ignoresPuddles: false,
    hornStyle: 'bell',
    auraColor: '#ffd452'
  },
  {
    id: 'car',
    name: 'Gully Muscle',
    emoji: '🚗',
    tag: 'Armored Street',
    price: 1800,
    stats: { speed: 9, handling: 6, jump: 6, armor: 10 },
    anchor: { seatY: 1.12, seatZ: 0.12, handleZ: -0.5, leanFactor: 0.35, groundY: 0, slideHideRider: true },
    ignoresPuddles: false,
    hornStyle: 'brass',
    auraColor: '#ff3b3b'
  },
  {
    id: 'hover_disk',
    name: 'Chakra Disk',
    emoji: '🛸',
    tag: 'Anti-Grav',
    price: 3000,
    stats: { speed: 10, handling: 9, jump: 10, armor: 9 },
    anchor: { seatY: 0.56, seatZ: 0.0, handleZ: -0.42, leanFactor: 1.25, groundY: 0.32 },
    ignoresPuddles: true,
    hornStyle: 'rocket',
    auraColor: '#2de4ff'
  }
];

export const HERO_DEFS: readonly HeroDef[] = [
  {
    id: 'rider',
    name: 'Kabir',
    emoji: '🏁',
    archetype: 'Street Hero',
    perkLabel: 'Balanced Starter',
    price: 0,
    strikeMult: 1.0,
    jumpMult: 1.0,
    superMult: 1.0,
    startShield: false,
    slashColor: [3.2, 2.1, 0.55],
    capeColor: '#d62e2a',
    superName: 'AGNI NOVA'
  },
  {
    id: 'vajra',
    name: 'Vajra Core',
    emoji: '🤖',
    archetype: 'Tech Flyer',
    perkLabel: '+25% Strike Power',
    price: 900,
    strikeMult: 1.25,
    jumpMult: 1.02,
    superMult: 1.08,
    startShield: false,
    slashColor: [0.6, 2.7, 3.4],
    capeColor: '#e6a818',
    superName: 'REPULSOR BLAST'
  },
  {
    id: 'jaal',
    name: 'Jaal Acrobat',
    emoji: '🕸️',
    archetype: 'Urban Acrobat',
    perkLabel: '+20% Jump & Air',
    price: 1500,
    strikeMult: 1.06,
    jumpMult: 1.2,
    superMult: 1.05,
    startShield: false,
    slashColor: [3.4, 3.4, 3.6],
    capeColor: '#1f5ec8',
    superName: 'WEB VORTEX'
  },
  {
    id: 'kavach',
    name: 'Kavach Captain',
    emoji: '🛡️',
    archetype: 'Shield Defender',
    perkLabel: 'Starts w/ Shield!',
    price: 2200,
    strikeMult: 1.12,
    jumpMult: 1.04,
    superMult: 1.06,
    startShield: true,
    slashColor: [0.85, 2.2, 3.6],
    capeColor: '#c82626',
    superName: 'AEGIS SHOCK'
  },
  {
    id: 'toofan',
    name: 'Toofan Lord',
    emoji: '⚡',
    archetype: 'Storm Warrior',
    perkLabel: '+25% Super Charge',
    price: 3200,
    strikeMult: 1.2,
    jumpMult: 1.08,
    superMult: 1.25,
    startShield: false,
    slashColor: [0.9, 2.4, 3.8],
    capeColor: '#cf1f1f',
    superName: 'THUNDER STORM'
  }
];

export function getVehicleDef(id: VehicleId): VehicleDef {
  return VEHICLE_DEFS.find((v) => v.id === id) ?? VEHICLE_DEFS[0];
}

export function getHeroDef(id: HeroId): HeroDef {
  return HERO_DEFS.find((h) => h.id === id) ?? HERO_DEFS[0];
}
