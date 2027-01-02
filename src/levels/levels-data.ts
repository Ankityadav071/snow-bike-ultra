export type BiomeId =
  | 'delhi'
  | 'desert'
  | 'farm'
  | 'coastal'
  | 'temple'
  | 'monsoon'
  | 'mountain'
  | 'snow'
  | 'london';

export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface LevelMeta {
  id: LevelId;
  shortLabel: string;
  title: string;
  badge: string;
  subtitle: string;
  trackLength: number;
  biomes: BiomeId[];
  isEndless?: boolean;
  actTag: string;
  bossName: string;
  bossAccent: string;
  storyBeats: [string, string, string];
  introLine: string;
  bossLine: string;
}

export const LEVEL_METAS: LevelMeta[] = [
  {
    id: 1,
    shortLabel: 'ACT 1',
    title: 'DELHI<br/>BREAKOUT',
    badge: 'Act 1 · Rescue Meera',
    subtitle: 'Old Delhi → Green Farms',
    trackLength: 1800,
    biomes: ['delhi', 'farm'],
    actTag: 'ACT 1',
    bossName: 'BHOOT BIKER',
    bossAccent: '#e62a2a',
    storyBeats: [
      'Meera kidnapped from Chandni Chowk!',
      'Dodge buses, cars & smash street zombies!',
      'Break Bhoot Biker blocking NH-44!'
    ],
    introLine: 'DON BHAIRAVA: "Meera mere paas hai… rok sakta hai toh rok le!"',
    bossLine: 'BHOOT BIKER: "Delhi border cross karna tera sapna reh jayega!"'
  },
  {
    id: 2,
    shortLabel: 'ACT 2',
    title: 'THAR<br/>CONVOY',
    badge: 'Act 2 · Desert Chase',
    subtitle: 'Thar Dunes → Farm Oasis',
    trackLength: 2000,
    biomes: ['desert', 'farm'],
    actTag: 'ACT 2',
    bossName: 'RAIT RAKSHAK',
    bossAccent: '#e68c1a',
    storyBeats: [
      'Convoy spotted near Jaisalmer Fort!',
      'Hit dune ramps & slash hovering drones!',
      'Smash Rait Rakshak armored rig!'
    ],
    introLine: 'MEERA: "Mujhe Thar desert ke raaste le ja rahe hain… jaldi aao!"',
    bossLine: 'RAIT RAKSHAK: "Ret ke toofan mein tera engine jam ho jayega!"'
  },
  {
    id: 3,
    shortLabel: 'ACT 3',
    title: 'GOA<br/>SUNSET',
    badge: 'Act 3 · Coastal Escape',
    subtitle: 'Goa Coast → Golden Sands',
    trackLength: 2100,
    biomes: ['coastal', 'desert'],
    actTag: 'ACT 3',
    bossName: 'CHAKRA DON',
    bossAccent: '#a238ff',
    storyBeats: [
      'Syndicate hijacked the sea highway!',
      'Collect coins & slide laser gates!',
      'Defeat Chakra Don at sunset!'
    ],
    introLine: 'RADIO: "Chakra Don ne coastal flyover block kar diya hai!"',
    bossLine: 'CHAKRA DON: "Mere samne speed ka koi matlab nahi!"'
  },
  {
    id: 4,
    shortLabel: 'ACT 4',
    title: 'TEMPLE<br/>GAUNTLET',
    badge: 'Act 4 · Sacred Fury',
    subtitle: 'Ancient Temples → Foothills',
    trackLength: 2200,
    biomes: ['temple', 'mountain'],
    actTag: 'ACT 4',
    bossName: 'KAAL PANDIT',
    bossAccent: '#ff5233',
    storyBeats: [
      'Ambush beneath the marigold gates!',
      'Chain 3-hit combos on Riot Bruisers!',
      'Knock out Kaal Pandit War-SUV!'
    ],
    introLine: 'MEERA: "Mandir pass par unke armored guards khade hain!"',
    bossLine: 'KAAL PANDIT: "Is ghaati se aage sirf mera raaj chalta hai!"'
  },
  {
    id: 5,
    shortLabel: 'ACT 5',
    title: 'MONSOON<br/>STORM',
    badge: 'Act 5 · Thunder Ghats',
    subtitle: 'Storm Ghats → High Peaks',
    trackLength: 2300,
    biomes: ['monsoon', 'mountain'],
    actTag: 'ACT 5',
    bossName: 'BIJLI BEAST',
    bossAccent: '#28c4ff',
    storyBeats: [
      'Heavy rain & lightning hit the Ghats!',
      'Watch wet puddles & express buses!',
      'Unleash SUPER on Bijli Beast!'
    ],
    introLine: 'RADIO: "Toofan aa raha hai — Bhairava Himalaya nikal raha hai!"',
    bossLine: 'BIJLI BEAST: "Baarish aur bijli mein tu tik nahi payega!"'
  },
  {
    id: 6,
    shortLabel: 'ACT 6',
    title: 'BHAIRAVA<br/>CITADEL',
    badge: 'Final Act · Save Meera',
    subtitle: 'High Peaks → Snow Pass',
    trackLength: 2500,
    biomes: ['mountain', 'snow'],
    actTag: 'FINAL ACT',
    bossName: 'DON BHAIRAVA',
    bossAccent: '#ffbb00',
    storyBeats: [
      'Final showdown in the snow pass!',
      'Survive bombs, drones & bruisers!',
      'Destroy Bhairava & Rescue Meera!'
    ],
    introLine: 'MEERA: "Aakhri jung hai… Bhairava ko tod do aur mujhe le jao!"',
    bossLine: 'DON BHAIRAVA: "Aaj ya tu bachega… ya mera samrajya!"'
  },
  {
    id: 7,
    shortLabel: '∞ LOOP',
    title: 'ENDLESS<br/>BHARAT',
    badge: '∞ Loop · 8 Biomes',
    subtitle: 'Infinite Circuit · All India Biomes',
    trackLength: 4000,
    biomes: ['delhi', 'desert', 'farm', 'coastal', 'temple', 'monsoon', 'mountain', 'snow'],
    isEndless: true,
    actTag: 'ENDLESS',
    bossName: 'HIGHWAY KING',
    bossAccent: '#2bd4ff',
    storyBeats: [
      'Infinite 8-biome India loop!',
      'Speed escalates every single lap!',
      'Farm coins, smash enemies & rank S!'
    ],
    introLine: 'Endless Mode: Survive, collect coins & chase your record KM!',
    bossLine: ''
  },
  {
    id: 8,
    shortLabel: 'LONDON',
    title: 'LONDON<br/>ROOFTOPS',
    badge: 'Bonus Act · Wet Slate Run',
    subtitle: 'Rainy Rooftops → Clocktower Skyline',
    trackLength: 1850,
    biomes: ['london'],
    actTag: 'BONUS ACT',
    bossName: 'SMOKE BARON',
    bossAccent: '#38bdf8',
    storyBeats: [
      'Wet slate roofs over misty London!',
      'Leap chevron ramps & shatter frosted windows!',
      'Outrun Smoke Baron under the clocktower!'
    ],
    introLine: 'DISPATCH: "Wet rooftops ahead — smash frosted glass & watch the tunnels!"',
    bossLine: 'SMOKE BARON: "Fog aur baarish mein koi nahi bach sakta!"'
  }
];
