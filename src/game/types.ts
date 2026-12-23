export type Team = 'radiant' | 'dire';
export type HeroClassId =
  | 'paladin'
  | 'berserker'
  | 'titan'
  | 'chaos_knight'
  | 'tiny'
  | 'assassin'
  | 'ranger'
  | 'viper'
  | 'naga_siren'
  | 'broodmother'
  | 'mage'
  | 'engineer'
  | 'chronomancer'
  | 'furion'
  | 'storm_spirit'
  | 'ember_spirit'
  | 'shadow_fiend'
  | 'ogre_magi'
  | 'arc_warden'
  | 'necrophos'
  | 'shadow_demon'
  | 'spectre'
  | 'earth_spirit';
export type PrimaryAttribute = 'Strength' | 'Agility' | 'Intelligence';
export type DamageType = 'pure' | 'physical' | 'magical';
export type LaneId = 'top' | 'mid' | 'bot';
export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';
export type GameModeId = 'classic' | 'turbo' | 'allmid' | 'duel' | 'demo';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type RuneType = 'haste' | 'damage' | 'regen' | 'bounty';
export type TeamRole = 1 | 2 | 3 | 4 | 5;

export interface RoleMeta {
  role: TeamRole;
  name: string;
  shortName: string;
  laneDesc: string;
  color: string;
  preferredHeroes: HeroClassId[];
}

export const ROLE_META: Record<TeamRole, RoleMeta> = {
  1: {
    role: 1,
    name: 'Керри',
    shortName: 'Керри',
    laneDesc: 'Лёгкая линия',
    color: '#f59e0b',
    preferredHeroes: ['assassin', 'ranger', 'chaos_knight', 'naga_siren', 'ember_spirit', 'tiny', 'shadow_fiend', 'arc_warden', 'spectre'],
  },
  2: {
    role: 2,
    name: 'Мидер',
    shortName: 'Мид',
    laneDesc: 'Центральная линия',
    color: '#38bdf8',
    preferredHeroes: ['shadow_fiend', 'storm_spirit', 'ember_spirit', 'engineer', 'mage', 'viper', 'chronomancer', 'arc_warden', 'necrophos', 'shadow_demon'],
  },
  3: {
    role: 3,
    name: 'Офлейнер',
    shortName: 'Офлейн',
    laneDesc: 'Сложная линия',
    color: '#fb7185',
    preferredHeroes: ['furion', 'berserker', 'titan', 'tiny', 'paladin', 'broodmother', 'necrophos', 'ogre_magi', 'earth_spirit'],
  },
  4: {
    role: 4,
    name: 'Саппорт (4)',
    shortName: 'Сап. 4',
    laneDesc: 'Сложная / роум',
    color: '#a78bfa',
    preferredHeroes: ['chronomancer', 'mage', 'naga_siren', 'paladin', 'engineer', 'viper', 'ogre_magi', 'necrophos', 'shadow_demon', 'earth_spirit'],
  },
  5: {
    role: 5,
    name: 'Саппорт (5)',
    shortName: 'Сап. 5',
    laneDesc: 'Лёгкая / помощь',
    color: '#34d399',
    preferredHeroes: ['paladin', 'naga_siren', 'chronomancer', 'mage', 'titan', 'viper', 'ogre_magi', 'shadow_demon'],
  },
};

export const ALL_ROLES: TeamRole[] = [1, 2, 3, 4, 5];

export function getLaneForRole(role: TeamRole, team: Team): LaneId {
  if (role === 2) return 'mid';
  if (role === 1 || role === 5) return team === 'radiant' ? 'bot' : 'top';
  return team === 'radiant' ? 'top' : 'bot';
}

export interface DraftSetup {
  playerRole: TeamRole;
  radiant: Record<TeamRole, HeroClassId>;
  dire: Record<TeamRole, HeroClassId>;
  startingItems?: string[];
}

export type VoicePhrasesMode = 'all' | 'combat' | 'events';

export interface GameSettings {
  quality: GraphicsQuality;
  shadows: boolean;
  sfxVolume: number;
  voiceVolume: number;
  heroVoicesEnabled: boolean;
  voicePhrasesMode: VoicePhrasesMode;
  edgePan: boolean;
  screenShake: boolean;
  showFps: boolean;
  showDamageNumbers: boolean;
  cameraDistance: number;
  brightness: number;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  quality: 'medium',
  shadows: false,
  sfxVolume: 0.85,
  voiceVolume: 0.9,
  heroVoicesEnabled: true,
  voicePhrasesMode: 'all',
  edgePan: true,
  screenShake: true,
  showFps: false,
  showDamageNumbers: true,
  cameraDistance: 48,
  brightness: 1.0,
};

export interface GameModeMeta {
  id: GameModeId;
  name: string;
  shortTag: string;
  desc: string;
  color: string;
}

export const GAME_MODES: GameModeMeta[] = [
  {
    id: 'classic',
    name: 'Классика 5×5',
    shortTag: '3 линии',
    desc: '625 золота, полный бой на трёх линиях',
    color: '#34d399',
  },
  {
    id: 'turbo',
    name: 'Турбо ×2',
    shortTag: 'Быстро',
    desc: '1200 золота, ×2 фарм и быстрый респаун',
    color: '#f5b942',
  },
  {
    id: 'allmid',
    name: 'Все на мид',
    shortTag: 'Мид 5×5',
    desc: 'Стартовый 3 ур., 1000 золота, замес по центру',
    color: '#38bdf8',
  },
  {
    id: 'duel',
    name: 'Дуэль 1×1',
    shortTag: '1×1',
    desc: 'Честная дуэль на миду без ботов по краям',
    color: '#fb7185',
  },
];

export interface Vec2 {
  x: number;
  z: number;
}

export interface AbilityDef {
  id: string;
  key: 'Q' | 'W' | 'E' | 'R';
  name: string;
  description: string;
  cooldown: number;
  manaCost: number;
  range: number;
  radius: number;
  baseDamage: number;
  damagePerLevel: number;
  targetType: 'point' | 'self' | 'cone' | 'unit';
  damageType: DamageType;
  targetBuildings?: boolean; // default false; true only for explicit exceptions
  piercesSpellImmunity?: boolean; // passes through Magic Breaker
  maxLevel: number;
  color: string;
  castPoint?: number;
  isPassive?: boolean;
  hasPassiveComponent?: boolean;
}

export interface HeroClassConfig {
  id: HeroClassId;
  name: string;
  role: string;
  attribute: PrimaryAttribute;
  attackRange: number;
  isRanged: boolean;
  projectileSpeed: number;
  moveSpeed: number;
  baseStr: number;
  strPerLevel: number;
  baseAgi: number;
  agiPerLevel: number;
  baseInt: number;
  intPerLevel: number;
  baseDamage: number;
  baseArmor: number;
  dayVision: number;
  nightVision: number;
  // Derived level-1 previews
  maxHp: number;
  maxMana: number;
  damage: number;
  armor: number;
  attackCooldown: number;
  hpRegen: number;
  manaRegen: number;
  accentColor: string;
  abilities: [AbilityDef, AbilityDef, AbilityDef, AbilityDef];
}

export type ItemCategory = 'consumable' | 'starter' | 'basic' | 'carry' | 'upgrade' | 'component';

export interface ItemActiveDef {
  cooldown: number;
  manaCost: number;
  targetType: 'none' | 'point' | 'unit' | 'ally' | 'enemy' | 'self' | 'tree' | 'tp';
  range?: number;
  breakOnDamage?: boolean;
  damageBreakCooldown?: number; // 3s for Solik's Dagger
  usableDuringRearm?: boolean;
  usableDuringTp?: boolean;
  quickcastDefault?: boolean;
}

export interface ItemDef {
  id: string;
  name: string;
  cost: number;
  category: ItemCategory;
  shortDesc: string;
  bonuses: {
    damage?: number;
    maxHp?: number;
    maxMana?: number;
    armor?: number;
    moveSpeed?: number;
    attackSpeed?: number;
    critChance?: number;
    critMultiplier?: number;
    lifesteal?: number;
    evasion?: number;
    cleave?: number;
    manaBurn?: number;
    armorShred?: number;
    magicResist?: number;
    blockDamage?: number;
    bashChance?: number;
    miniBashChance?: number;
    trueStrike?: boolean;
    chainChance?: number;
    chainDamage?: number;
    chainTargets?: number;
    manaRegen?: number;
    hpRegen?: number;
    str?: number;
    agi?: number;
    int?: number;
    cooldownReduction?: number; // e.g. 0.25 for Octarine Core 6.85
    spellLifesteal?: number; // e.g. 0.25 for Octarine Core 6.85 (5% vs creeps)
    bloodstoneCharges?: number; // starting charges for Bloodstone 6.85
    hasScepter?: boolean; // Zhrolik's Scepter (Aghanim's Scepter analog)
    skadiSlow?: number; // Eye of Skadi slow factor (move & attack speed)
    spellAmp?: number; // Spell damage amplification (e.g. 0.10 = +10%)
    castRangeBonus?: number; // Aether Lens / Aether Kaya bonus cast range
    lifestealAura?: number; // Savin's Offering allied lifesteal aura
    armorAura?: number; // Savin's Offering allied armor aura
    damageAura?: number; // Savin's Offering allied bonus damage % aura
    manaRegenAura?: number; // Savin's Offering allied mana regen aura
    woundChance?: number; // DesoYasha chance on hit to slow 35% and deal 1.5% max HP/s
    radianceBurn?: number; // Radiance burn DPS aura
    trueSightRadius?: number; // Gem of True Sight reveal radius
    witchBlade?: boolean; // Witch Blade periodic poison attack
    mageSlayer?: boolean; // Mage Slayer spell damage reduction + DoT debuff
    hexExtendOnBash?: boolean; // Witch Hammer: bash extends all active debuffs on target by 0.8s
    intCritBonus?: boolean; // Cursed Crit: crits deal bonus magic damage equal to 2.5 * target INT
    passiveReflect?: number; // Spiked Mordiggian passive attack damage reflection
  };
  active?: ItemActiveDef;
  components?: string[]; // component item IDs
  recipeCost?: number;
  charges?: number;
  maxCharges?: number;
  color: string;
}

export interface InventorySlot {
  itemId: string;
  charges?: number;
  cooldownLeft: number;
  cooldownTotal: number;
  storedRune?: RuneType | null;
  storedRuneTimer?: number;
  treadsAttr?: 'str' | 'agi' | 'int';
  boughtAt?: number;
  rechargeTimer?: number;
  toggledOn?: boolean;
}

export interface KeybindsConfig {
  abilities: Record<'Q' | 'W' | 'E' | 'R', string>;
  items: [string, string, string, string, string, string];
  shop: string;
  glyph: string;
  selectHero: string;
  selectAllUnits: string;
  selectCourier: string;
  courierDeliver: string;
  selectOtherUnits: string;
  controlGroups: [string, string, string, string, string, string, string, string, string];
  quickcastItems: Record<string, boolean>;
}

export const DEFAULT_QUICKCAST_ITEMS: Record<string, boolean> = {
  solik_dagger: true,
  traveler_boots: false,
  tp_scroll: false,
  observer_ward: false,
  sentry_ward: false,
  force_stick: true,
  aether_scythe: true,
  ethereal_scepter: true,
  tango: true,
  quelling_blade: true,
  dagon_1: true,
  dagon_2: true,
  dagon_3: true,
  dagon_4: true,
  dagon_5: true,
  diffusal_blade: true,
  diffusal_blade_2: true,
  bloodstone: true,
  iron_talon: true,
  medallion_of_courage: true,
  abyssal_blade: true,
  urn_of_shadows: true,
  euls_scepter: true,
  hand_of_midas: true,
  nullifier: true,
  heavens_halberd: true,
  solar_crest: true,
};

export const DEFAULT_CONTROL_GROUP_KEYS: [string, string, string, string, string, string, string, string, string] = [
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
];

export const DEFAULT_KEYBINDS: KeybindsConfig = {
  abilities: {
    Q: 'KeyQ',
    W: 'KeyW',
    E: 'KeyE',
    R: 'KeyR',
  },
  items: ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN'],
  shop: 'KeyG',
  glyph: 'KeyJ',
  selectHero: 'F1',
  selectAllUnits: 'Backquote',
  selectCourier: 'F2',
  courierDeliver: 'F3',
  selectOtherUnits: 'F4',
  controlGroups: [...DEFAULT_CONTROL_GROUP_KEYS] as [string, string, string, string, string, string, string, string, string],
  quickcastItems: { ...DEFAULT_QUICKCAST_ITEMS },
};

export interface HeroHudSummary {
  id: string;
  classId: HeroClassId;
  team: Team;
  name: string;
  isPlayer: boolean;
  level: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  gold: number;
  alive: boolean;
  respawnTimer: number;
  teamRole?: TeamRole;
  items?: (string | null)[];
  killStreak?: number;
  buybackCooldown?: number;
  hasBuyback?: boolean;
  smoked?: boolean;
}

export interface AbilityHudState {
  key: 'Q' | 'W' | 'E' | 'R';
  id: string;
  name: string;
  description: string;
  damageType: DamageType;
  level: number;
  maxLevel: number;
  requiredHeroLevel: number;
  cooldownLeft: number;
  cooldownTotal: number;
  manaCost: number;
  canLevelUp: boolean;
  canCast: boolean;
  color: string;
  charges?: number;
  maxCharges?: number;
  chargeCooldownLeft?: number;
  chargeCooldownTotal?: number;
  isPassive?: boolean;
  hasPassiveComponent?: boolean;
  passiveActive?: boolean;
  targetType?: 'point' | 'self' | 'cone' | 'unit';
  range?: number;
  radius?: number;
  baseDamage?: number;
  damagePerLevel?: number;
  piercesSpellImmunity?: boolean;
  targetBuildings?: boolean;
}

export interface SubAbilityHudState {
  key: 'D' | 'F';
  id: string;
  name: string;
  description: string;
  cooldownLeft: number;
  cooldownTotal: number;
  manaCost: number;
  canCast: boolean;
  color: string;
  active?: boolean;
  charges?: number;
  maxCharges?: number;
  passive?: boolean;
}

export interface KillAnnouncement {
  id: number;
  text: string;
  subtext?: string;
  team: Team | 'neutral';
  ttl: number;
}

export type BarracksKind = 'melee' | 'ranged';
export type CreepRole = 'melee' | 'ranged' | 'siege';
export type CreepTier = 'normal' | 'super' | 'mega';

export interface VoiceSubtitle {
  id: number;
  speaker: string;
  text: string;
  classId?: HeroClassId;
  team: Team | 'neutral';
  isAnnouncer?: boolean;
  ttl: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  matchTime: number;
  isNight: boolean;
  dayNightTimeLeft: number;
  nextRuneIn: number;
  nextCreepWaveIn: number;
  tomeStock?: number;
  tomeRestockIn?: number;
  radiantKills: number;
  direKills: number;
  radiantTowersLeft: number;
  direTowersLeft: number;
  radiantBarracksLeft: number;
  direBarracksLeft: number;
  keybinds: KeybindsConfig;
  player: {
    id: string;
    classId: HeroClassId;
    name: string;
    level: number;
    maxLevel: number;
    xp: number;
    xpNext: number;
    skillPoints: number;
    attributeBonusLevel: number;
    canLevelAttributeBonus: boolean;
    primaryAttribute: PrimaryAttribute;
    str: number;
    agi: number;
    int: number;
    visionRange: number;
    hp: number;
    maxHp: number;
    hpRegen: number;
    mana: number;
    maxMana: number;
    manaRegen: number;
    shield: number;
    damage: number;
    armor: number;
    moveSpeed: number;
    attackSpeedPct: number;
    gold: number;
    kills: number;
    deaths: number;
    assists: number;
    cs: number;
    alive: boolean;
    respawnTimer: number;
    items: (string | null)[];
    inventory: (InventorySlot | null)[];
    pendingItemSlot: number | null;
    pendingAbilityKey: 'Q' | 'W' | 'E' | 'R' | null;
    abilities: AbilityHudState[];
    subAbilities?: SubAbilityHudState[];
    hasScepter?: boolean;
    scepterUpgradeDesc?: string;
    activeBuffs: { label: string; color: string; timeLeft: number; kind?: 'buff' | 'debuff' | 'passive' }[];
    rearmTimer: number;
    tpTimer: number;
    magicBreakerTimer: number;
    etherealTimer: number;
    hexTimer: number;
    blindTimer: number;
    silencedTimer: number;
    soulEaterTimer: number;
    stash: (InventorySlot | null)[];
    nearShop: boolean;
    buybackCost: number;
    buybackCooldown: number;
    canBuyback: boolean;
    killStreak: number;
    smokeTimer: number;
    isTempestDouble?: boolean;
    illusionTimeLeft?: number;
  };
  glyph: {
    radiantCd: number;
    radiantActive: number;
    direCd: number;
    direActive: number;
  };
  inspectedUnit: {
    id: string;
    kind: 'hero' | 'creep' | 'neutral' | 'tower' | 'barracks' | 'ancient' | 'ward' | 'courier' | 'spiderling';
    team: Team | 'neutral';
    name: string;
    classId?: HeroClassId;
    level?: number;
    hp: number;
    maxHp: number;
    mana: number;
    maxMana: number;
    damage: number;
    armor: number;
    moveSpeed: number;
    str?: number;
    agi?: number;
    int?: number;
    hpRegen?: number;
    manaRegen?: number;
    kills?: number;
    deaths?: number;
    assists?: number;
    cs?: number;
    gold?: number;
    inventory?: (InventorySlot | null)[];
    abilities?: { key: string; name: string; level: number; maxLevel: number; cooldownLeft: number; color: string }[];
    backdoorProtected?: boolean;
    fortified?: boolean;
    smoked?: boolean;
    isEnemy?: boolean;
  } | null;
  courier: {
    id?: string;
    alive: boolean;
    selected?: boolean;
    respawnTimer: number;
    hp: number;
    maxHp: number;
    state: 'idle' | 'delivering' | 'returning' | 'manual' | 'dead';
    burstCooldown: number;
    burstActive: number;
    items: (InventorySlot | null)[];
    carryingCount: number;
  };
  controlGroups: {
    selectedCount: number;
    selectedLabel: string;
    controlledUnits: { id: string; kind: 'hero' | 'illusion' | 'spiderling'; label: string }[];
    groups: { key: number; count: number; label: string; active: boolean }[];
  };
  heroes: HeroHudSummary[];
  announcement: KillAnnouncement | null;
  voiceSubtitle: VoiceSubtitle | null;
  cameraLocked: boolean;
  muted: boolean;
  gameMode: GameModeId;
  winnerTeam?: Team | null;
  demo?: {
    freeSpells: boolean;
    invulnerable: boolean;
    enemyAiActive: boolean;
    autoWaves: boolean;
    dummyLastDmg: number;
    dummyTotalDmg: number;
    dummyDps: number;
    spawnedCount: number;
  };
  settings: GameSettings;
  fps: number;
  webglError: string | null;
}
