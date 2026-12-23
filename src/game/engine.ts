import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NavGrid } from './navGrid';
import type {
  OnlineEntitySnap,
  OnlineFloatSnap,
  OnlineFxEvent,
  OnlineInputAction,
  OnlineRoomPlayer,
  OnlineRuneSnap,
  OnlineSfxEvent,
  OnlineSfxKind,
  OnlineSnapshot,
} from './netTypes';
import {
  ANCIENT_MAX_HP,
  ANCIENT_RADIUS,
  BACKDOOR_DAMAGE_MULT,
  BACKDOOR_GRACE_SEC,
  BACKDOOR_RADIUS,
  BACKDOOR_REGEN_PER_SEC,
  BARRACKS_BLUEPRINTS,
  BARRACKS_MAX_HP_MELEE,
  BARRACKS_MAX_HP_RANGED,
  BARRACKS_RADIUS,
  BASE_PLATEAUS,
  BASE_STAIRS,
  BUYBACK_COOLDOWN,
  CAMP_BLOCK_RADIUS,
  CAMP_RESPAWN_INTERVAL,
  COURIER_BOUNTY_KILLER,
  COURIER_BOUNTY_TEAM,
  COURIER_BURST_COOLDOWN,
  COURIER_BURST_DURATION,
  COURIER_BURST_SPEED,
  COURIER_FLY_LEVEL,
  COURIER_FLY_SPEED_BONUS,
  COURIER_MAX_HP,
  COURIER_RESPAWN_TIME,
  COURIER_SPEED,
  COURIER_SPEED_PER_LEVEL,
  CREEP_RADIUS,
  CREEP_WAVE_INTERVAL,
  DAY_NIGHT_DURATION,
  DEFAULT_DAY_VISION,
  DEFAULT_NIGHT_VISION,
  DIRE_ANCIENT_POS,
  DIRE_FOUNTAIN,
  FOUNTAIN_ATTACK_DAMAGE,
  FOUNTAIN_ATTACK_INTERVAL,
  FOUNTAIN_DEFENSE_RADIUS,
  FOUNTAIN_HEAL_RADIUS,
  GLYPH_BUILDING_DURATION,
  GLYPH_COOLDOWN,
  GLYPH_CREEP_DURATION,
  HERO_CLASSES,
  HERO_CLASS_ORDER,
  HERO_RADIUS,
  HIGH_GROUND_PLATEAUS,
  HIGH_GROUND_STAIRS,
  ITEMS,
  ITEMS_BY_ID,
  JUNGLE_TRAILS,
  LANE_WAYPOINTS,
  LOTUS_HEAL_HP,
  LOTUS_HEAL_MP,
  LOTUS_MAX_STACK,
  LOTUS_PICKUP_RADIUS,
  LOTUS_POOLS,
  LOTUS_SPAWN_INTERVAL,
  MAP_HALF,
  MAX_ATTRIBUTE_BONUS_LEVEL,
  MAX_HERO_LEVEL,
  NEUTRAL_CAMPS,
  NeutralCampBlueprint,
  NeutralCampTier,
  OBSERVER_WARD_VISION,
  PASSIVE_GOLD_PER_SEC,
  PORTAL_COOLDOWN,
  PORTAL_GATES,
  PORTAL_TRIGGER_RADIUS,
  PREGAME_DURATION,
  RADIANT_ANCIENT_POS,
  RADIANT_FOUNTAIN,
  ROSHAN_PITS,
  RUNE_META,
  RUNE_SPAWN_INTERVAL,
  RIVER_PATH,
  RUNE_SPOTS,
  SENTRY_TRUE_SIGHT,
  SENTRY_WARD_VISION,
  TOME_RESTOCK_INTERVAL,
  SHOP_BLUEPRINTS,
  SHOP_BUY_RADIUS,
  SMOKE_BREAK_DIST,
  SMOKE_DURATION,
  SMOKE_MS_BONUS,
  SMOKE_RADIUS,
  TEAM_COLORS,
  TOWER_ATTACK_RANGE,
  TOWER_BLUEPRINTS,
  TOWER_DAMAGE_T1,
  TOWER_DAMAGE_T2,
  TOWER_DAMAGE_T3,
  TOWER_DAMAGE_T4,
  TOWER_MAX_HP_T1,
  TOWER_MAX_HP_T2,
  TOWER_MAX_HP_T3,
  SCEPTER_UPGRADES,
  TOWER_MAX_HP_T4,
  TOWER_RADIUS,
  UNIT_TARGET_SPELLS,
  XP_TABLE,
  calcBuybackCost,
  canLevelUpHeroSkill,
  computePrimaryStatValue,
  elevationTierAt,
  groundHeightAt,
  isInsideRoshanPit,
  requiredHeroLevelForSkill,
  resolvePlateauCliffMove,
  signedDistToPoly,
} from './constants';
import {
  AbilityDef,
  ALL_ROLES,
  BarracksKind,
  CreepTier,
  DEFAULT_GAME_SETTINGS,
  DEFAULT_KEYBINDS,
  DEFAULT_QUICKCAST_ITEMS,
  DamageType,
  DraftSetup,
  GameModeId,
  GamePhase,
  GameSettings,
  getLaneForRole,
  HeroClassId,
  HudSnapshot,
  InventorySlot,
  KeybindsConfig,
  KillAnnouncement,
  LaneId,
  PrimaryAttribute,
  SubAbilityHudState,
  ROLE_META,
  RuneType,
  Team,
  TeamRole,
  Vec2,
} from './types';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  AnimatedModelParts,
  InteractiveTree,
  buildAncientModel,
  buildArenaEnvironment,
  buildBarracksModel,
  buildCreepModel,
  buildHeroModel,
  buildNeutralModel,
  buildRuneModel,
  buildTowerModel,
  buildWardModel,
} from './models';
import { buildCourierModel, buildNecroModel, buildSpiderlingModel, buildTreantModel } from './heroModels';
import { soundEngine } from './audio';
import { voiceEngine } from './voices';

// Module-scoped reusable math helpers (zero GC inside render loop)
/** Extra shaft height of a tower model by tier (mirrors buildTowerModel) */
const towerHeightBoost = (tier?: number) => (tier === 4 ? 1.85 : tier === 3 ? 1.5 : tier === 2 ? 1.2 : 0);

const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _vec3c = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _raycaster = new THREE.Raycaster();
const _mouseNdc = new THREE.Vector2();

type EntityKind = 'hero' | 'creep' | 'tower' | 'barracks' | 'ancient' | 'neutral' | 'ward' | 'spiderling' | 'courier';
type EntityTeam = Team | 'neutral';

interface Entity {
  id: string;
  kind: EntityKind;
  team: EntityTeam;
  name: string;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  rotation: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number;
  damage: number;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  isRanged: boolean;
  projectileSpeed: number;
  moveSpeed: number;
  alive: boolean;
  targetId: string | null;
  moveDest: Vec2 | null;
  attackMoveDest: Vec2 | null;
  stunTimer: number;
  rootTimer: number;
  slowTimer: number;
  slowFactor: number;
  hitFlash: number;
  walkPhase: number;
  attackAnim: number;
  castAnim?: number;
  castAnimDuration?: number;
  castAnimAbId?: string;
  castAnimSlot?: number;
  model: AnimatedModelParts;
  // Creep fields
  lane?: LaneId;
  waypointIdx?: number;
  isRangedCreep?: boolean;
  isSiegeCreep?: boolean;
  goldReward?: number;
  xpReward?: number;
  creepSlotAngle?: number;
  laneRankOffset?: number;
  laneLateralOffset?: number;
  creepAggroTimer?: number;
  creepAggroCooldown?: number;
  lastTowerHitTime?: number;
  stuckTimer?: number;
  sidestepSign?: number;
  // Neutral jungle camp fields
  campId?: string;
  homeX?: number;
  homeZ?: number;
  neutralTier?: NeutralCampTier;
  aggro?: boolean;
  leashRadius?: number;
  aggroRadius?: number;
  // Tower & barracks fields
  tier?: 1 | 2 | 3 | 4;
  barracksKind?: BarracksKind;
  // Combat buffs, debuffs & procs
  armorDebuff?: number;
  armorDebuffTimer?: number;
  armorBuff?: number;
  armorBuffTimer?: number;
  guardianAngelTimer?: number;
  momTimer?: number;
  satanicTimer?: number;
  staticChargeTimer?: number;
  blurTimer?: number;
  focusFireTimer?: number;
  precisionAuraTimer?: number;
  precisionBonusDmg?: number;
  invulnTimer?: number;
  disarmTimer?: number;
  dotTimer?: number;
  dotTick?: number;
  dotDps?: number;
  dotSourceId?: string;
  omnislashHits?: number;
  omnislashTimer?: number;
  omnislashDmg?: number;
  lastInvulnFloatTime?: number;
  // Hero fields
  classId?: HeroClassId;
  isPlayer?: boolean;
  isRemotePlayer?: boolean;
  level?: number;
  xp?: number;
  mana?: number;
  maxMana?: number;
  hpRegen?: number;
  manaRegen?: number;
  shield?: number;
  shieldTimer?: number;
  hoodBarrier?: number;
  hoodBarrierTimer?: number;
  gold?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  cs?: number;
  respawnTimer?: number;
  skillPoints?: number;
  abilityLevels?: [number, number, number, number];
  abilityCooldowns?: [number, number, number, number];
  attributeBonusLevel?: number;
  primaryAttribute?: PrimaryAttribute;
  str?: number;
  agi?: number;
  int?: number;
  dayVision?: number;
  nightVision?: number;
  items?: (string | null)[];
  inventory?: (InventorySlot | null)[];
  stash?: (InventorySlot | null)[];
  cooldownReduction?: number;
  spellLifesteal?: number;
  bloodstoneCharges?: number;
  broodHungerTimer?: number;
  broodBiteSlowTimer?: number;
  broodBiteMissChance?: number;
  spiderlingTimer?: number;
  isTreant?: boolean;
  isMegaTreant?: boolean;
  isLaneTreant?: boolean;
  treantLane?: LaneId;
  treantWpIdx?: number;
  necroKind?: 'warrior' | 'archer';
  necroLevel?: 1 | 2 | 3;
  orchidTimer?: number;
  orchidDmgAccum?: number;
  orchidSourceId?: string;
  spawnSpiderDebuffTimer?: number;
  spawnSpiderDebuffOwnerId?: string;
  spawnSpiderDebuffLvl?: number;
  inWeb?: boolean;
  webCharges?: number;
  webMaxCharges?: number;
  webChargeTimer?: number;
  webChargeCooldown?: number;
  stormOverloadReady?: boolean;
  stormZip?: {
    tx: number;
    tz: number;
    speed: number;
    dmgBase: number;
    lvl: number;
    hitIds: Set<string>;
    distTraveled: number;
    lastRemnantDist?: number;
    manaPerUnit?: number;
    isFree?: boolean;
    abDef: AbilityDef;
  } | null;
  hasScepter?: boolean;
  spellAmp?: number;
  skadiTimer?: number;
  skadiSlowFactor?: number;
  lastSkadiSoundAt?: number;
  subCdD?: number;
  subCdF?: number;
  emberFlameGuardTimer?: number;
  emberFlameGuardShield?: number;
  emberFlameGuardDmg?: number;
  emberFlameGuardTick?: number;
  emberRemnantCharges?: number;
  emberRemnantMaxCharges?: number;
  emberRemnantTimer?: number;
  emberRemnants?: { x: number; z: number; timer: number; zoneId: number }[];
  emberSleight?: {
    targets: string[];
    idx: number;
    timer: number;
    originX: number;
    originZ: number;
    bonusDmg: number;
    abDef: AbilityDef;
  } | null;
  emberRemnantDash?: {
    queue: { x: number; z: number; zoneId: number }[];
    dmg: number;
    speed?: number;
    abDef: AbilityDef;
  } | null;
  itemCooldowns?: Record<string, number>;
  phaseTimer?: number;
  tranquilBreakTimer?: number;
  courierState?: 'idle' | 'delivering' | 'returning' | 'manual';
  courierItems?: (InventorySlot | null)[];
  courierTargetHeroId?: string | null;
  courierBurstTimer?: number;
  courierBurstCooldown?: number;
  hasteTimer?: number;
  damageBuffTimer?: number;
  regenBuffTimer?: number;
  atkSpeedBuffTimer?: number;
  tangoBuffTimer?: number;
  salveTimer?: number;
  klyarikTimer?: number;
  bottleRegenTimer?: number;
  magicBreakerTimer?: number;
  etherealTimer?: number;
  hexTimer?: number;
  blindTimer?: number;
  silencedTimer?: number;
  soulEaterTimer?: number;
  soulEaterBonusMana?: number;
  rearmTimer?: number;
  rearmLevel?: number;
  tpTimer?: number;
  tpDest?: Vec2 | null;
  wardKind?: 'observer' | 'sentry';
  wardTimer?: number;
  wardMaxTimer?: number;
  aiLane?: LaneId;
  aiState?: 'push' | 'retreat' | 'fight';
  teamRole?: TeamRole;
  aiRotateTargetId?: string | null;
  aiRotateTimer?: number;
  aiRotateCooldown?: number;
  lastDamagedByHeroId?: string | null;
  lastDamagedByTime?: number;
  assistHeroIds?: Map<string, number>;
  streak?: number;
  lastKillTime?: number;
  multiKillCount?: number;
  isIllusion?: boolean;
  ownerId?: string;
  illusionTimer?: number;
  illusionDmgDeal?: number;
  illusionDmgTake?: number;
  illTint?: number;
  modelScale?: number;
  tossedTimer?: number;
  smokeTimer?: number;
  buybackCooldown?: number;
  fortifiedTimer?: number;
  lastEnemyCreepNearTime?: number;
  tossAir?: {
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    elapsed: number;
    duration: number;
    peakH: number;
    impactDmg: number;
    casterId: string;
    radius: number;
    abDef?: AbilityDef;
  } | null;
  isDummy?: boolean;
  isDemoSpawn?: boolean;
  pendingCast?: {
    idx: number;
    abId: string;
    name: string;
    targetPt: Vec2;
    targetId?: string | null;
    timer: number;
    duration: number;
    color: string;
  } | null;
  pendingWardDrop?: {
    slotIdx: number;
    wardKind: 'observer' | 'sentry';
    x: number;
    z: number;
    range: number;
  } | null;
  pendingMoveCast?: {
    kind: 'ability' | 'item';
    idx: number;
    targetPt: Vec2;
    targetId?: string | null;
    range: number;
  } | null;
  emberScepterBurnTick?: number;
  bladeMailTimer?: number;
  aetherKayaTimer?: number;
  castRangeBonus?: number;
  woundTimer?: number;
  woundSourceId?: string;
  woundTick?: number;
  urnHealTimer?: number;
  urnDmgTimer?: number;
  urnSourceId?: string;
  urnTick?: number;
  shivaSlowTimer?: number;
  hasSavinAura?: boolean;
  smokeFxTimer?: number;
  commandQueue?: Array<{
    kind: 'move' | 'attack' | 'attackMove' | 'cast' | 'item';
    x?: number;
    z?: number;
    targetId?: string;
    idx?: number;
    slot?: number;
    self?: boolean;
  }>;
  aiStuckPos?: Vec2;
  aiStuckTime?: number;
  aiUnstuckTimer?: number;
  aiUnstuckDest?: Vec2 | null;
  aiWaitWaveTimer?: number;
  navPath?: Vec2[] | null;
  navGoal?: Vec2 | null;
  navRepathTimer?: number;
  aiStartBought?: boolean;
  aiLastKillCheckTime?: number;
  aiTargetCommitTimer?: number;
  aiCampGoalId?: string | null;
  aiDecisionTimer?: number;
  aiIntent?: 'lane' | 'push' | 'defend' | 'fight' | 'chase' | 'retreat' | 'jungle' | 'rune' | 'lotus' | 'roshan';
  sfSouls?: number;
  sfMaxSouls?: number;
  sfRazeStacks?: number;
  sfRazeTimer?: number;
  cycloneTimer?: number;
  cycloneDuration?: number;
  cycloneSourceId?: string;
  cycloneIsEnemy?: boolean;
  cycloneMesh?: THREE.Group;
  fearTimer?: number;
  fearOriginX?: number;
  fearOriginZ?: number;
  // Tempest Double (Arc Warden)
  isTempestDouble?: boolean;
  // Ogre Magi Bloodlust
  bloodlustTimer?: number;
  bloodlustAtkSpeed?: number;
  bloodlustMoveSpeed?: number;
  // Necrophos Ghost Shroud / Heartstopper / Sadist / Scythe
  ghostShroudTimer?: number;
  necroSadistTimer?: number;
  necroSadistRegen?: number;
  necroScytheBonus?: number;
  necroHeartstopperTick?: number;
  // Shadow Demon Disruption / Shadow Poison / Demonic Purge
  sdDisruptTimer?: number;
  sdDisruptCasterId?: string;
  sdDisruptIllDmg?: number;
  sdPoisonStacks?: number;
  sdPoisonTimer?: number;
  sdPoisonBaseDmg?: number;
  sdPoisonSourceId?: string;
  sdPurgeTimer?: number;
  sdPurgeTick?: number;
  sdPurgeBurstDmg?: number;
  sdPurgeCasterId?: string;
  sdPurgeScepter?: boolean;
  // Shadow Demon Aghanim's Shard: Demonic Cleanse
  sdCleanseTimer?: number;
  sdCleanseTick?: number;
  sdCleanseHeal?: number;
  sdCleanseCasterId?: string;
  sdCleanseScepter?: boolean;
  // Spectre Spectral Dagger / Desolate (inherited by illusions)
  spectralPathTimer?: number;
  spectralPathBonus?: number;
  desolateLevel?: number;
  isHauntIllusion?: boolean;
  // 11 classic Dota items (Radiance, Armlet, Sabatons, Nullifier, Witch Blade, Halberd, Gem, Drum, Mek, Solar Crest, Mage Slayer)
  radianceOff?: boolean;
  radianceTick?: number;
  radianceBlindTimer?: number;
  armletActive?: boolean;
  sabatonsActive?: boolean;
  armletDrainTick?: number;
  witchBladeCd?: number;
  witchPoisonTimer?: number;
  witchPoisonDmg?: number;
  witchPoisonSourceId?: string;
  witchPoisonTick?: number;
  mageSlayerTimer?: number;
  mageSlayerSourceId?: string;
  mageSlayerTick?: number;
  nullifyTimer?: number;
  nullifyTick?: number;
  drumBuffTimer?: number;
  solarBuffTimer?: number;
  solarDebuffTimer?: number;
  solarBarrier?: number;
  solarBarrierTimer?: number;
  lastScytheCasterId?: string;
  lastScytheTime?: number;
  // Arc Warden Flux / Magnetic Field
  fluxTimer?: number;
  fluxDps?: number;
  fluxSourceId?: string;
  fluxTick?: number;
  fluxScepter?: boolean;
  fluxMuted?: boolean;
  arcRuneStacks?: number;
  inMagneticField?: boolean;
  magneticFieldAtkSpeed?: number;
  // 7 original sub-6k custom hybrid items
  stormMaskTimer?: number;
  stormMaskHitCount?: number;
  stormShield?: number;
  stormShieldTimer?: number;
  spikedActive?: boolean;
  spikedCharge?: number;
  wardenShield?: number;
  wardenShieldTimer?: number;
  hasPathfinderAura?: boolean;
  reaperFrenzyTimer?: number;
  hasReaperAura?: boolean;
  // 3 new custom hybrid items (hunters_horn, dark_urn, vital_cyclone)
  huntersHornTimer?: number;
  huntersHornHealTimer?: number;
  huntersHornTick?: number;
  huntersHornSourceId?: string;
  darkUrnDmgTimer?: number;
  darkUrnHealTimer?: number;
  darkUrnTick?: number;
  darkUrnSourceId?: string;
  darkUrnDps?: number;
  darkUrnHealRate?: number;
  vitalCycloneSelf?: boolean;
  // Earth Spirit (Kaolin)
  stoneRemnantCharges?: number;
  stoneRemnantTimer?: number;
  esRollingBoulder?: {
    dirX: number;
    dirZ: number;
    distLeft: number;
    speed: number;
    dmg: number;
    slowDur: number;
    stunDur: number;
    empowered: boolean;
    hitIds: Set<string>;
    abDef: AbilityDef;
  } | null;
  magnetizeTimer?: number;
  magnetizeDps?: number;
  magnetizeSourceId?: string;
  magnetizeTick?: number;
  enchantRemnantTimer?: number;
  enchantRemnantSourceId?: string;
  enchantRemnantZoneId?: number;
}

interface Projectile {
  id: number;
  team: EntityTeam;
  sourceId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  targetId?: string;
  speed: number;
  damage: number;
  color: number;
  radius: number;
  mesh: THREE.Mesh;
  aoeRadius?: number;
  stunDuration?: number;
  slowDuration?: number;
  pierce?: boolean;
  hitIds?: Set<string>;
  life: number;
  isSpell?: boolean;
  damageType?: DamageType;
  abilityDef?: AbilityDef;
  homingMissile?: boolean;
  scepterMicroStun?: boolean;
  isMarchBot?: boolean;
  trailTimer?: number;
  isOverload?: boolean;
  overloadDmg?: number;
  overloadRadius?: number;
  overloadAbDef?: AbilityDef;
  necroManaBurn?: number;
  isRequiemWave?: boolean;
  reqReturning?: boolean;
  reqOriginX?: number;
  reqOriginZ?: number;
  reqMaxDist?: number;
  reqMaxLife?: number;
  reqSourceId?: string;
  reqScepter?: boolean;
  isFountainShot?: boolean;
}

interface SpellZone {
  id: number;
  team: EntityTeam;
  sourceId: string;
  x: number;
  z: number;
  radius: number;
  mesh: THREE.Group;
  kind:
    | 'wrath'
    | 'meteor'
    | 'storm'
    | 'snare'
    | 'ring_fx'
    | 'move_marker'
    | 'march'
    | 'consecration'
    | 'shock_dome'
    | 'sky_pillar'
    | 'slash_arc'
    | 'rune_ring'
    | 'wind_vortex'
    | 'delay_burst'
    | 'sprout'
    | 'static_remnant'
    | 'fire_remnant'
    | 'stone_remnant'
    | 'shiva_wave'
    | 'magnetic_field'
    | 'spark_wraith'
    | 'reaper_scythe_fx';
  timer: number;
  duration: number;
  tickTimer: number;
  damage: number;
  damageType?: DamageType;
  abilityDef?: AbilityDef;
  triggered?: boolean;
  meteorCount?: number;
  dirX?: number;
  dirZ?: number;
  colorHex?: number;
  spinSpeed?: number;
  travel?: { tx: number; tz: number; speed: number };
  followHeroId?: string;
  hitIds?: Set<string>;
  remnantMode?: 'kick' | 'grip' | null;
  remnantCcDur?: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  gravity: number;
  spinX?: number;
  spinY?: number;
}

interface RuneEntity {
  id: string;
  type: RuneType;
  spotIdx: number;
  x: number;
  z: number;
  mesh: THREE.Group;
}

interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface BeamFx {
  line?: THREE.Line;
  mesh?: THREE.Mesh;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
}

const HERO_NAMES_DIRE: Record<HeroClassId, string> = {
  paladin: 'Dread Knight',
  mage: 'Storm Magus',
  ranger: 'Blood Archer',
  berserker: 'Abyssal Butcher',
  titan: 'Obsidian Behemoth',
  assassin: 'Shadow Stalker',
  viper: 'Plaguefang',
  engineer: 'Mad Machinist',
  chronomancer: 'Void Chronicler',
  chaos_knight: 'Dread Rider',
  tiny: 'Crag Colossus',
  naga_siren: 'Abyssal Siren',
  broodmother: 'Black Widow',
  furion: 'Blight Prophet',
  storm_spirit: 'Tempest Spirit',
  ember_spirit: 'Cinder Spirit',
  shadow_fiend: 'Shadow Fiend',
  ogre_magi: 'Ogre Warlock',
  arc_warden: 'Rift Warden',
  necrophos: "Rotund'jere",
  shadow_demon: 'Eredar',
  spectre: 'Mercurial',
  earth_spirit: 'Kaolin',
};

const KEYBINDS_STORAGE_KEY = 'dota3d_keybinds_v4';
const LEGACY_KEYBINDS_V3_STORAGE_KEY = 'dota3d_keybinds_v3';
const LEGACY_KEYBINDS_V2_STORAGE_KEY = 'dota3d_keybinds_v2';
const LEGACY_KEYBINDS_STORAGE_KEY = 'dota3d_keybinds_v1';
const SETTINGS_STORAGE_KEY = 'dota3d_settings_v1';
const CONTROL_GROUPS_STORAGE_KEY = 'dota3d_control_groups_v1';

// Cached day/night colors (rich, slightly darker moody Warcraft III daytime & crisp moonlight night)
const DAY_SUN_COLOR = new THREE.Color(0xf7deb6);
const NIGHT_SUN_COLOR = new THREE.Color(0x7c9bc8);
const DAY_BG_COLOR = new THREE.Color(0x324552);
const NIGHT_BG_COLOR = new THREE.Color(0x131d30);
const DAY_FOG_COLOR = new THREE.Color(0x364a58);
const NIGHT_FOG_COLOR = new THREE.Color(0x162238);

const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export class MobaEngine {
  private container: HTMLElement;
  private overlayCanvas: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapBgCanvas: HTMLCanvasElement | null = null;
  private minimapBgSize = 0;
  private callbacks: EngineCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private isNight = false;
  private lastAnnouncedNight = false;
  private textures!: ProceduralTextureSet;
  private waterMesh: THREE.Mesh | null = null;
  private ambientPoints: THREE.Points | null = null;
  private lotusVisuals: { poolId: string; blossoms: THREE.Group[] }[] = [];
  private portalVisuals: { gateId: string; vortex: THREE.Mesh; ring: THREE.Mesh }[] = [];
  private lotusStacks: number[] = LOTUS_POOLS.map(() => 1);
  private lotusTimers: number[] = LOTUS_POOLS.map(() => LOTUS_SPAWN_INTERVAL);
  private heroPortalCooldown: Map<string, number> = new Map();
  /** 1 = SE pit (day / starting), 0 = NW pit (night) */
  private roshanPitIndex = 1;
  // Dota-style Fog of War & High-Ground / Roshan pit vision grid (64x64 smoothed via LinearFilter)
  private readonly fogGridSize = 64;
  private fogGrid: Uint8Array = new Uint8Array(64 * 64);
  private fogElev: Uint8Array = new Uint8Array(64 * 64);
  private fogPit: Int8Array = new Int8Array(64 * 64);
  private fogRawCanvas!: HTMLCanvasElement;
  private fogRawCtx!: CanvasRenderingContext2D;
  private fogCanvas!: HTMLCanvasElement;
  private fogCtx!: CanvasRenderingContext2D;
  private fogImageData!: ImageData;
  private fogTexture: THREE.CanvasTexture | null = null;
  private fogMesh: THREE.Mesh | null = null;
  private fogUpdateTimer = 0;
  private direWardTimer = 45;
  private webglError: string | null = null;

  private phase: GamePhase = 'title';
  private selectedClass: HeroClassId = 'paladin';
  private matchTime = 0;
  private waveTimer = 1.5;
  private waveCount = 0;
  private runeTimer = RUNE_SPAWN_INTERVAL;
  private furionLaneTreantCycleIdx = 0;
  private preGameHornPlayed = false;
  private tomeStock = 0;
  private tomeNextRestockAt = TOME_RESTOCK_INTERVAL;
  private entitySeq = 1;
  private fxSeq = 1;

  // Interactive destructible forest state, A* navigation grid & inventory targeting
  private trees: InteractiveTree[] = [];
  private stumpMesh: THREE.InstancedMesh | null = null;
  private treeGrid: Map<number, InteractiveTree[]> = new Map();
  private navGrid: NavGrid | null = null;
  private navStructuresDirty = true;
  private zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  private pendingItemSlot: number | null = null;
  private keybinds: KeybindsConfig = this.loadKeybinds();
  private settings: GameSettings = this.loadSettings();
  private gameMode: GameModeId = 'classic';

  // Dota 2-style Demo Hero ("Проба героя") sandbox state
  private demoFreeSpells = false;
  private demoInvulnerable = false;
  private demoEnemyAi = false;
  private demoAutoWaves = false;
  private demoDummyLastDmg = 0;
  private demoDummyTotalDmg = 0;
  private demoDummyDpsStart = 0;
  private demoDummyLastHitTime = -999;
  private demoHeroCursor = 0;

  private entities: Map<string, Entity> = new Map();
  private projectiles: Projectile[] = [];
  private zones: SpellZone[] = [];
  private particles: Particle[] = [];
  private runes: RuneEntity[] = [];
  private groundItems: {
    id: string;
    item: InventorySlot;
    x: number;
    z: number;
    mesh: THREE.Group;
    dropTime: number;
  }[] = [];
  private floats: FloatingText[] = [];
  private beams: BeamFx[] = [];
  private campRespawnTimers: Map<string, number> = new Map();
  private webZones: {
    id: number;
    ownerId: string;
    team: Team;
    x: number;
    z: number;
    radius: number;
    hpRegen: number;
    speedMult: number;
    mesh: THREE.Group;
    age: number;
    baseY: number;
    canopyMat: THREE.MeshBasicMaterial;
    veilMesh: THREE.Mesh;
    veilMat: THREE.MeshBasicMaterial;
    rimMat: THREE.MeshBasicMaterial;
    tetherMat: THREE.LineBasicMaterial;
    swayDir: number;
  }[] = [];
  private courierByHero = new Map<string, string>();
  private courierRespawnByHero = new Map<string, number>();
  private glyphCooldownByTeam: Record<Team, number> = { radiant: 0, dire: 0 };
  private glyphActiveByTeam: Record<Team, number> = { radiant: 0, dire: 0 };
  private inspectedEntityId: string | null = null;
  private selectedUnitIds = new Set<string>();
  private controlGroups: Record<number, { ids: string[]; types: ('hero' | 'illusion' | 'spiderling')[] }> = this.loadControlGroups();
  private lastGroupTapKey: number | null = null;
  private lastGroupTapTime = 0;
  private playerHeroId = '';
  private squadPhaseAnnounced = false;
  private squadPushLaneByTeam: Record<Team, { lane: LaneId; nextEvalTime: number }> = {
    radiant: { lane: 'mid', nextEvalTime: 0 },
    dire: { lane: 'mid', nextEvalTime: 0 },
  };

  // Box selection overlay state (updated directly via DOM to avoid React re-renders during drag)
  private boxDragStart: { x: number; y: number } | null = null;
  private boxDragging = false;
  private boxSelectEl: HTMLDivElement | null = null;

  // Per-tick performance caches
  private aliveTowers: Entity[] = [];
  private aliveStructures: Entity[] = [];
  private aliveHeroes: Entity[] = [];
  private aliveCreepsRad: Entity[] = [];
  private aliveCreepsDir: Entity[] = [];
  private radVisionSources: { x: number; z: number; rSq: number; elev: number; pit: number }[] = [];
  private dirVisionSources: { x: number; z: number; rSq: number; elev: number; pit: number }[] = [];
  private radTrueSightSources: { x: number; z: number; rSq: number }[] = [];
  private dirTrueSightSources: { x: number; z: number; rSq: number }[] = [];
  private visCacheRad = new Map<string, boolean>();
  private visCacheDir = new Map<string, boolean>();
  private neutralCampAccum = 0;
  private backdoorAccum = 0;
  private spatialGrid = new Map<number, Entity[]>();
  private spatialCellSize = 8;
  private glyphCheckAccum = 0;
  private sharedGeoSet: Set<THREE.BufferGeometry> | null = null;
  private particlePool: THREE.Mesh[] = [];
  private particleMatCache = new Map<number, THREE.MeshBasicMaterial>();

  // Online multiplayer state
  private onlineRole: 'none' | 'host' | 'guest' = 'none';
  private onlinePlayerEntityMap = new Map<string, string>(); // netPlayerId -> entityId
  private netSendInput: ((action: OnlineInputAction) => void) | null = null;
  private netSendSnapshot: ((snapshot: OnlineSnapshot) => boolean | void) | null = null;
  private netSnapAccum = 0;
  private netTickSeq = 0;
  private netLastEntitySig = new Map<string, string>();
  private netLastHeroInvSig = new Map<string, string>();
  private netLastHeroAbSig = new Map<string, string>();
  private netLastHeroStaticSig = new Map<string, string>();
  private netLastRunesSig = '';
  private netPendingRemoved = new Set<string>();
  private netForceFull = true;
  private netTargets = new Map<string, { x: number; y: number; z: number; r: number; isMoving?: boolean }>();
  private pendingNetFloats: OnlineFloatSnap[] = [];
  private pendingNetFx: OnlineFxEvent[] = [];
  private pendingNetSfx: OnlineSfxEvent[] = [];
  private replayingNetFx = false;
  private winnerTeam: Team | null = null;

  private radiantKills = 0;
  private direKills = 0;
  private firstBloodTaken = false;
  private announcement: KillAnnouncement | null = null;
  private announcementSeq = 1;

  // Camera state
  private camTarget = new THREE.Vector3(-22, 0, 22);
  private camDesiredTarget = new THREE.Vector3(-22, 0, 22);
  private camZoom = 48;
  private camDesiredZoom = 48;
  private camLocked = false;
  private titleAngle = 0;
  private screenShake = 0;
  private damageFlash = 0;
  private levelFlash = 0;

  // Input state
  private keys = new Set<string>();
  private mouseClient = { x: 0, y: 0 };
  private pointerInsideWindow = false;
  private mouseWorld: Vec2 = { x: 0, z: 0 };
  private pendingAbilityKey: 'Q' | 'W' | 'E' | 'R' | null = null;
  private hoveredAbilityKey: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F' | null = null;
  private pendingAttackMove = false;
  private isMiddleDragging = false;
  private lastDrag = { x: 0, y: 0 };

  // Shared transient geometries/materials for particles, beams, rings & projectiles
  private sharedSphereGeo = new THREE.SphereGeometry(0.32, 8, 6);
  private sharedBoxGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  private sharedDiamondGeo = new THREE.OctahedronGeometry(0.28, 0);
  private sharedDomeGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54);
  private sharedPillarGeo = new THREE.CylinderGeometry(0.92, 1.0, 1, 12, 1, true);
  private sharedBeamGeo = new THREE.CylinderGeometry(1, 0.82, 1, 6, 1, true);
  private sharedRingOuterGeo = new THREE.RingGeometry(0.78, 1.0, 26);
  private sharedRingInnerGeo = new THREE.RingGeometry(0.48, 0.56, 20);
  private sharedRingEdgeGeo = new THREE.RingGeometry(0.92, 1.0, 28);
  private sharedCircleGeo = new THREE.CircleGeometry(1, 26);
  private projMatCache = new Map<string, THREE.MeshBasicMaterial>();
  private towerTargetLine: THREE.Line | null = null;
  private lastShadowSnapX = Number.NaN;
  private fountainAttackTimers: Record<Team, number> = { radiant: 0, dire: 0 };
  private lastShadowSnapZ = Number.NaN;
  private lowFpsAccum = 0;
  private autoPerfDrop = false;
  private autoPerfTier: 0 | 1 | 2 = 0;
  private shadowFrameCounter = 0;
  private envMap: THREE.Texture | null = null;
  private hasMagneticFieldZone = false;

  // Loop management
  private frameId = 0;
  private lastTime = 0;
  private hudEmitAccum = 0;
  private minimapAccum = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private disposed = false;
  private pendingStartVoiceTimeout: number | null = null;

  constructor(container: HTMLElement, overlayCanvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas.getContext('2d')!;
    this.callbacks = callbacks;

    this.initRenderer();
    if (!this.webglError) {
      this.initScene();
      this.applySettings();
      this.bindEvents();
      this.spawnPreviewWorld('paladin');
      this.lastTime = performance.now();
      this.emitHud();
      this.tick();
    } else {
      this.emitHud();
    }
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null) {
    this.minimapCanvas = canvas;
    if (canvas) {
      this.drawMinimap();
    }
  }

  private initRenderer() {
    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.90 * THREE.MathUtils.clamp(this.settings.brightness ?? 1.0, 0.5, 1.6);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
      const initialHighOrUltra = this.settings.quality === 'high' || this.settings.quality === 'ultra';
      renderer.shadowMap.enabled = !isSoftwareGl && this.settings.shadows && initialHighOrUltra;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.shadowMap.type = this.settings.quality === 'ultra' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.webglError = 'Контекст WebGL потерян. Попробуйте обновить страницу.';
        this.emitHud();
      });
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        this.webglError = null;
        this.emitHud();
      });

      this.container.innerHTML = '';
      this.container.appendChild(renderer.domElement);
      this.renderer = renderer;
    } catch {
      this.webglError = 'Не удалось инициализировать 3D-ускорение WebGL.';
    }
  }

  private initScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x324552);
    scene.fog = new THREE.FogExp2(0x364a58, 0.0028);
    this.scene = scene;

    // Softened studio reflections (enabled on High quality when FPS is healthy; disabled on Low/Medium/autoPerfDrop for huge GPU savings)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    const isHighOrUltra = this.settings.quality === 'high' || this.settings.quality === 'ultra';
    scene.environment = isHighOrUltra && !isSoftwareGl ? this.envMap : null;
    scene.environmentIntensity = this.settings.quality === 'ultra' ? 0.42 : 0.34;
    pmremGenerator.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 580);
    this.camera = camera;

    // Resize 2D overlay canvas
    this.resizeOverlay();

    // Classic Warcraft III sunlit outdoor lighting — rich moody contrast (dynamically transitions day <-> night)
    const hemi = new THREE.HemisphereLight(0x9bc0de, 0x3b4d2e, 0.72);
    scene.add(hemi);
    this.hemiLight = hemi;

    const sun = new THREE.DirectionalLight(0xf7deb6, 1.42);
    sun.position.set(-28, 52, 34);
    const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
    const isUltra = this.settings.quality === 'ultra';
    const initShadowSize = Math.min(isUltra ? 2048 : 1024, maxTex);
    sun.castShadow = !isSoftwareGl && this.settings.shadows && isHighOrUltra;
    sun.shadow.mapSize.set(initShadowSize, initShadowSize);
    const d = isUltra ? 56 : 48;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 12;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = isUltra ? 0.045 : 0.06;
    sun.shadow.radius = isUltra ? 3.0 : 2.0;
    scene.add(sun);
    scene.add(sun.target);
    this.sunLight = sun;

    // Crisp sky-blue rim backlight for classic WC3 silhouette separation
    const rim = new THREE.DirectionalLight(0x7ca6cc, 0.45);
    rim.position.set(42, 26, -38);
    scene.add(rim);

    // Note: Ancients use emissive crystal glow instead of PointLights so every fragment shader
    // across the arena avoids per-pixel point-light attenuation loops.

    // Generate procedural textures & build arena
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createProceduralTextures(maxAniso);
    const { water, ambientPoints, trees, stumpMesh, lotusVisuals, portalVisuals } = buildArenaEnvironment(scene, this.textures);
    this.waterMesh = water;
    this.ambientPoints = ambientPoints;
    this.trees = trees;
    this.stumpMesh = stumpMesh;
    this.lotusVisuals = lotusVisuals;
    this.portalVisuals = portalVisuals;
    this.syncLotusVisuals();
    this.treeGrid.clear();
    for (const tr of trees) {
      const key = this.treeCellKey(Math.floor(tr.x / 8), Math.floor(tr.z / 8));
      let list = this.treeGrid.get(key);
      if (!list) {
        list = [];
        this.treeGrid.set(key, list);
      }
      list.push(tr);
    }
    this.navGrid = new NavGrid();
    this.navStructuresDirty = true;

    this.initFogOfWar(scene);

    // Tower warning laser line
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.78 });
    this.towerTargetLine = new THREE.Line(lineGeo, lineMat);
    this.towerTargetLine.visible = false;
    scene.add(this.towerTargetLine);

    if (!isSoftwareGl) {
      this.renderer.compile(scene, camera);
    }
  }

  private clearDynamicEntities() {
    for (const ent of this.entities.values()) {
      this.scene.remove(ent.model.root);
    }
    this.entities.clear();

    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];

    for (const z of this.zones) this.scene.remove(z.mesh);
    this.zones = [];

    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];

    for (const r of this.runes) this.scene.remove(r.mesh);
    this.runes = [];

    for (const g of this.groundItems) this.scene.remove(g.mesh);
    this.groundItems = [];

    for (const b of this.beams) {
      if (b.line) {
        this.scene.remove(b.line);
        b.line.geometry.dispose();
        (b.line.material as THREE.Material).dispose();
      }
      if (b.mesh) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
      }
    }
    this.beams = [];

    for (const wz of this.webZones) {
      this.disposeWebMesh(wz.mesh);
      this.scene.remove(wz.mesh);
    }
    this.webZones = [];
    this.courierByHero.clear();
    this.courierRespawnByHero.clear();
    this.glyphCooldownByTeam = { radiant: 0, dire: 0 };
    this.glyphActiveByTeam = { radiant: 0, dire: 0 };
    this.inspectedEntityId = null;
    this.selectedUnitIds.clear();

    this.floats = [];
    this.pendingNetFloats = [];
    this.pendingNetFx = [];
    this.pendingNetSfx = [];
    this.winnerTeam = null;
    this.campRespawnTimers.clear();
    this.radiantKills = 0;
    this.direKills = 0;
    this.firstBloodTaken = false;
    this.announcement = null;
    this.pendingAbilityKey = null;
    this.pendingAttackMove = false;
    this.pendingItemSlot = null;
    this.isNight = false;
    this.lastAnnouncedNight = false;
    this.waveCount = 0;
    this.roshanPitIndex = 1;
    this.lotusStacks = LOTUS_POOLS.map(() => 1);
    this.lotusTimers = LOTUS_POOLS.map(() => LOTUS_SPAWN_INTERVAL);
    this.heroPortalCooldown.clear();
    this.direWardTimer = 45;
    this.syncLotusVisuals();
    this.restoreAllTrees();
    if (this.pendingStartVoiceTimeout !== null) {
      clearTimeout(this.pendingStartVoiceTimeout);
      this.pendingStartVoiceTimeout = null;
    }
    voiceEngine.clear();
  }

  private treeCellKey(cx: number, cz: number): number {
    return ((cx + 512) << 10) | (cz + 512);
  }

  private readonly navTreeChecker = {
    isTreeBlocking: (x: number, z: number, pad: number): boolean => {
      const cx = Math.floor(x / 8);
      const cz = Math.floor(z / 8);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const list = this.treeGrid.get(this.treeCellKey(cx + ox, cz + oz));
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const tr = list[i];
            if (!tr.alive) continue;
            const r = tr.radius * 0.44 + pad;
            const dx = x - tr.x;
            const dz = z - tr.z;
            if (dx * dx + dz * dz < r * r) return true;
          }
        }
      }
      return false;
    },
  };

  private rebuildNavStructures() {
    if (!this.navGrid) return;
    const structs: { x: number; z: number; radius: number }[] = [];
    for (const ent of this.entities.values()) {
      if (!ent.alive) continue;
      if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient') {
        structs.push({ x: ent.x, z: ent.z, radius: ent.radius });
      }
    }
    this.navGrid.updateStructures(structs, 1.05);
    this.navStructuresDirty = false;
  }

  private restoreAllTrees() {
    if (!this.stumpMesh || this.trees.length === 0) return;
    const dirtyMeshes = new Set<THREE.InstancedMesh>();
    for (const tr of this.trees) {
      if (!tr.alive) {
        tr.alive = true;
        tr.regrowTimer = 0;
        for (const m of tr.meshes) {
          m.setMatrixAt(tr.instanceIdx, tr.baseMatrix);
          dirtyMeshes.add(m);
        }
        this.stumpMesh.setMatrixAt(tr.stumpIdx, this.zeroMatrix);
      }
    }
    dirtyMeshes.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
    this.stumpMesh.instanceMatrix.needsUpdate = true;
  }

  private destroyTree(tree: InteractiveTree, withFx = true) {
    if (!tree.alive) return;
    tree.alive = false;
    tree.regrowTimer = 65; // Classic Dota tree regrowth (scaled for fast matches)
    for (const m of tree.meshes) {
      m.setMatrixAt(tree.instanceIdx, this.zeroMatrix);
      m.instanceMatrix.needsUpdate = true;
    }
    if (this.stumpMesh) {
      this.stumpMesh.setMatrixAt(tree.stumpIdx, tree.stumpMatrix);
      this.stumpMesh.instanceMatrix.needsUpdate = true;
    }
    if (withFx) {
      const leafColor = tree.isRad ? 0x4ade80 : 0xd97706;
      this.spawnBurst(tree.x, tree.y + 2.2, tree.z, leafColor, 11, 6.2);
      this.spawnBurst(tree.x, tree.y + 0.9, tree.z, tree.isRad ? 0x7c5332 : 0x3b2c26, 6, 4.2);
    }
  }

  private destroyTreesInRadius(x: number, z: number, radius: number) {
    const minCx = Math.floor((x - radius) / 8);
    const maxCx = Math.floor((x + radius) / 8);
    const minCz = Math.floor((z - radius) / 8);
    const maxCz = Math.floor((z + radius) / 8);
    const rSq = radius * radius;
    const dirtyMeshes = new Set<THREE.InstancedMesh>();
    let anyCut = false;
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.treeGrid.get(this.treeCellKey(cx, cz));
        if (!list) continue;
        for (const tr of list) {
          if (!tr.alive) continue;
          const dx = tr.x - x;
          const dz = tr.z - z;
          if (dx * dx + dz * dz <= rSq) {
            tr.alive = false;
            tr.regrowTimer = 65;
            for (const m of tr.meshes) {
              m.setMatrixAt(tr.instanceIdx, this.zeroMatrix);
              dirtyMeshes.add(m);
            }
            if (this.stumpMesh) {
              this.stumpMesh.setMatrixAt(tr.stumpIdx, tr.stumpMatrix);
            }
            this.spawnBurst(tr.x, tr.y + 2.0, tr.z, tr.isRad ? 0x4ade80 : 0xd97706, 8, 5.4);
            anyCut = true;
          }
        }
      }
    }
    if (anyCut) {
      dirtyMeshes.forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
      });
      if (this.stumpMesh) this.stumpMesh.instanceMatrix.needsUpdate = true;
      this.emitSfx('treeChop', x, z);
    }
  }

  private updateTrees(dt: number) {
    const dirtyMeshes = new Set<THREE.InstancedMesh>();
    let anyRegrown = false;
    for (const tr of this.trees) {
      if (tr.alive) continue;
      tr.regrowTimer -= dt;
      if (tr.regrowTimer <= 0) {
        tr.alive = true;
        tr.regrowTimer = 0;
        for (const m of tr.meshes) {
          m.setMatrixAt(tr.instanceIdx, tr.baseMatrix);
          dirtyMeshes.add(m);
        }
        if (this.stumpMesh) {
          this.stumpMesh.setMatrixAt(tr.stumpIdx, this.zeroMatrix);
        }
        anyRegrown = true;
      }
    }
    if (anyRegrown) {
      dirtyMeshes.forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
      });
      if (this.stumpMesh) this.stumpMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private findNearestTree(x: number, z: number, maxRange: number): InteractiveTree | null {
    const minCx = Math.floor((x - maxRange) / 8);
    const maxCx = Math.floor((x + maxRange) / 8);
    const minCz = Math.floor((z - maxRange) / 8);
    const maxCz = Math.floor((z + maxRange) / 8);
    let best: InteractiveTree | null = null;
    let bestDistSq = maxRange * maxRange;
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.treeGrid.get(this.treeCellKey(cx, cz));
        if (!list) continue;
        for (const tr of list) {
          if (!tr.alive) continue;
          const dx = tr.x - x;
          const dz = tr.z - z;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = tr;
          }
        }
      }
    }
    return best;
  }

  private loadKeybinds(): KeybindsConfig {
    try {
      const rawV4 = localStorage.getItem(KEYBINDS_STORAGE_KEY);
      const rawV3 = rawV4 ? null : localStorage.getItem(LEGACY_KEYBINDS_V3_STORAGE_KEY);
      const rawV2 = rawV4 || rawV3 ? null : localStorage.getItem(LEGACY_KEYBINDS_V2_STORAGE_KEY);
      const raw = rawV4 ?? rawV3 ?? rawV2 ?? localStorage.getItem(LEGACY_KEYBINDS_STORAGE_KEY);
      const isMigratingToV4 = !rawV4 && Boolean(raw);
      const isMigratingFromV1 = !rawV4 && !rawV3 && !rawV2 && Boolean(raw);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<KeybindsConfig>;
        if (parsed.abilities && Array.isArray(parsed.items) && parsed.items.length === 6) {
          const cg = Array.isArray(parsed.controlGroups) && parsed.controlGroups.length === 9
            ? (parsed.controlGroups.map((k, i) => k || DEFAULT_KEYBINDS.controlGroups[i]) as [string, string, string, string, string, string, string, string, string])
            : ([...DEFAULT_KEYBINDS.controlGroups] as [string, string, string, string, string, string, string, string, string]);
          return {
            abilities: {
              Q: parsed.abilities.Q || DEFAULT_KEYBINDS.abilities.Q,
              W: parsed.abilities.W || DEFAULT_KEYBINDS.abilities.W,
              E: parsed.abilities.E || DEFAULT_KEYBINDS.abilities.E,
              R: parsed.abilities.R || DEFAULT_KEYBINDS.abilities.R,
            },
            items: parsed.items.map((k, i) => k || DEFAULT_KEYBINDS.items[i]) as [string, string, string, string, string, string],
            shop: parsed.shop || DEFAULT_KEYBINDS.shop,
            glyph: parsed.glyph || DEFAULT_KEYBINDS.glyph,
            selectHero: parsed.selectHero || DEFAULT_KEYBINDS.selectHero,
            selectAllUnits: isMigratingToV4 && parsed.selectAllUnits === 'F2'
              ? DEFAULT_KEYBINDS.selectAllUnits
              : (parsed.selectAllUnits || DEFAULT_KEYBINDS.selectAllUnits),
            selectCourier: parsed.selectCourier || DEFAULT_KEYBINDS.selectCourier,
            courierDeliver: isMigratingToV4 && parsed.courierDeliver === 'F2'
              ? DEFAULT_KEYBINDS.courierDeliver
              : (parsed.courierDeliver || DEFAULT_KEYBINDS.courierDeliver),
            selectOtherUnits: parsed.selectOtherUnits || DEFAULT_KEYBINDS.selectOtherUnits,
            controlGroups: cg,
            // Reset item quickcast preferences once when migrating v1 -> newer so defaults apply immediately
            quickcastItems: isMigratingFromV1
              ? { ...DEFAULT_QUICKCAST_ITEMS }
              : {
                  ...DEFAULT_QUICKCAST_ITEMS,
                  ...(parsed.quickcastItems ?? {}),
                },
          };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return {
      abilities: { ...DEFAULT_KEYBINDS.abilities },
      items: [...DEFAULT_KEYBINDS.items] as [string, string, string, string, string, string],
      shop: DEFAULT_KEYBINDS.shop,
      glyph: DEFAULT_KEYBINDS.glyph,
      selectHero: DEFAULT_KEYBINDS.selectHero,
      selectAllUnits: DEFAULT_KEYBINDS.selectAllUnits,
      selectCourier: DEFAULT_KEYBINDS.selectCourier,
      courierDeliver: DEFAULT_KEYBINDS.courierDeliver,
      selectOtherUnits: DEFAULT_KEYBINDS.selectOtherUnits,
      controlGroups: [...DEFAULT_KEYBINDS.controlGroups] as [string, string, string, string, string, string, string, string, string],
      quickcastItems: { ...DEFAULT_QUICKCAST_ITEMS },
    };
  }

  public setKeybinds(next: KeybindsConfig) {
    this.keybinds = {
      abilities: { ...next.abilities },
      items: [...next.items] as [string, string, string, string, string, string],
      shop: next.shop || DEFAULT_KEYBINDS.shop,
      glyph: next.glyph || DEFAULT_KEYBINDS.glyph,
      selectHero: next.selectHero || DEFAULT_KEYBINDS.selectHero,
      selectAllUnits: next.selectAllUnits || DEFAULT_KEYBINDS.selectAllUnits,
      selectCourier: next.selectCourier || DEFAULT_KEYBINDS.selectCourier,
      courierDeliver: next.courierDeliver || DEFAULT_KEYBINDS.courierDeliver,
      selectOtherUnits: next.selectOtherUnits || DEFAULT_KEYBINDS.selectOtherUnits,
      controlGroups: (Array.isArray(next.controlGroups) && next.controlGroups.length === 9
        ? [...next.controlGroups]
        : [...DEFAULT_KEYBINDS.controlGroups]) as [string, string, string, string, string, string, string, string, string],
      quickcastItems: {
        ...DEFAULT_QUICKCAST_ITEMS,
        ...(next.quickcastItems ?? this.keybinds.quickcastItems),
      },
    };
    try {
      localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(this.keybinds));
    } catch {
      // Ignore storage errors
    }
    this.emitHud();
  }

  public resetKeybinds() {
    this.setKeybinds({
      abilities: { ...DEFAULT_KEYBINDS.abilities },
      items: [...DEFAULT_KEYBINDS.items] as [string, string, string, string, string, string],
      shop: DEFAULT_KEYBINDS.shop,
      glyph: DEFAULT_KEYBINDS.glyph,
      selectHero: DEFAULT_KEYBINDS.selectHero,
      selectAllUnits: DEFAULT_KEYBINDS.selectAllUnits,
      selectCourier: DEFAULT_KEYBINDS.selectCourier,
      courierDeliver: DEFAULT_KEYBINDS.courierDeliver,
      selectOtherUnits: DEFAULT_KEYBINDS.selectOtherUnits,
      controlGroups: [...DEFAULT_KEYBINDS.controlGroups] as [string, string, string, string, string, string, string, string, string],
      quickcastItems: { ...DEFAULT_QUICKCAST_ITEMS },
    });
  }

  private loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GameSettings>;
        const quality =
          parsed.quality === 'low' ||
          parsed.quality === 'medium' ||
          parsed.quality === 'high' ||
          parsed.quality === 'ultra'
            ? parsed.quality
            : DEFAULT_GAME_SETTINGS.quality;
        const voicePhrasesMode =
          parsed.voicePhrasesMode === 'all' || parsed.voicePhrasesMode === 'combat' || parsed.voicePhrasesMode === 'events'
            ? parsed.voicePhrasesMode
            : DEFAULT_GAME_SETTINGS.voicePhrasesMode;
        return {
          quality,
          shadows: typeof parsed.shadows === 'boolean' ? parsed.shadows : DEFAULT_GAME_SETTINGS.shadows,
          sfxVolume:
            typeof parsed.sfxVolume === 'number'
              ? Math.max(0, Math.min(1, parsed.sfxVolume))
              : DEFAULT_GAME_SETTINGS.sfxVolume,
          voiceVolume:
            typeof parsed.voiceVolume === 'number'
              ? Math.max(0, Math.min(1, parsed.voiceVolume))
              : DEFAULT_GAME_SETTINGS.voiceVolume,
          heroVoicesEnabled:
            typeof parsed.heroVoicesEnabled === 'boolean'
              ? parsed.heroVoicesEnabled
              : DEFAULT_GAME_SETTINGS.heroVoicesEnabled,
          voicePhrasesMode,
          edgePan: typeof parsed.edgePan === 'boolean' ? parsed.edgePan : DEFAULT_GAME_SETTINGS.edgePan,
          screenShake:
            typeof parsed.screenShake === 'boolean' ? parsed.screenShake : DEFAULT_GAME_SETTINGS.screenShake,
          showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : DEFAULT_GAME_SETTINGS.showFps,
          showDamageNumbers:
            typeof parsed.showDamageNumbers === 'boolean'
              ? parsed.showDamageNumbers
              : DEFAULT_GAME_SETTINGS.showDamageNumbers,
          cameraDistance:
            typeof parsed.cameraDistance === 'number'
              ? Math.max(26, Math.min(76, parsed.cameraDistance))
              : DEFAULT_GAME_SETTINGS.cameraDistance,
          brightness:
            typeof parsed.brightness === 'number'
              ? Math.max(0.5, Math.min(1.6, parsed.brightness))
              : DEFAULT_GAME_SETTINGS.brightness,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { ...DEFAULT_GAME_SETTINGS };
  }

  public previewVoiceLine() {
    const p = this.getPlayer();
    voiceEngine.playPreviewLine(p?.classId ?? this.selectedClass ?? 'paladin');
  }

  private applySettings() {
    soundEngine.setVolume(this.settings.sfxVolume);
    voiceEngine.setVolume(this.settings.voiceVolume);
    voiceEngine.setHeroVoicesEnabled(this.settings.heroVoicesEnabled);
    voiceEngine.setPhrasesMode(this.settings.voicePhrasesMode);
    this.camDesiredZoom = THREE.MathUtils.clamp(
      this.settings.cameraDistance ?? DEFAULT_GAME_SETTINGS.cameraDistance,
      26,
      76,
    );
    if (!this.renderer) return;
    this.renderer.toneMappingExposure = 0.90 * THREE.MathUtils.clamp(this.settings.brightness ?? 1.0, 0.5, 1.6);

    const q = this.settings.quality;
    const vw = this.container.clientWidth || window.innerWidth;
    const vh = this.container.clientHeight || window.innerHeight;
    const isHighOrUltra = q === 'high' || q === 'ultra';
    const isUltra = q === 'ultra';
    const maxDpr = isSoftwareGl
      ? 1
      : this.autoPerfTier >= 2
        ? Math.min(0.75, Math.max(0.6, 1280 / Math.max(1280, vw)))
        : this.autoPerfDrop
          ? 0.9
          : q === 'low'
            ? 0.9
            : q === 'medium'
              ? 1
              : isUltra
                ? 2
                : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(vw, vh);
    this.resizeOverlay();

    // Studio PMREM reflections enabled on High & Ultra quality when FPS is healthy
    if (this.scene) {
      this.scene.environment = !isSoftwareGl && isHighOrUltra && !this.autoPerfDrop ? this.envMap : null;
      this.scene.environmentIntensity = isUltra ? 0.42 : 0.34;
    }

    // Shadows enabled exclusively on High & Ultra quality presets
    const shadowsEnabled = !isSoftwareGl && this.settings.shadows && isHighOrUltra && this.autoPerfTier < 2;
    this.renderer.shadowMap.enabled = shadowsEnabled;
    const nextShadowType = isUltra ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (this.renderer.shadowMap.type !== nextShadowType) {
      this.renderer.shadowMap.type = nextShadowType;
      this.scene?.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) mat.needsUpdate = true;
        }
      });
    }
    if (this.sunLight) {
      this.sunLight.castShadow = shadowsEnabled;
      const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
      const targetSize = this.autoPerfDrop ? 512 : Math.min(isUltra ? 2048 : 1024, maxTex);
      if (this.sunLight.shadow.mapSize.x !== targetSize) {
        this.sunLight.shadow.mapSize.set(targetSize, targetSize);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      const d = isUltra ? 56 : 48;
      if (this.sunLight.shadow.camera.right !== d) {
        this.sunLight.shadow.camera.left = -d;
        this.sunLight.shadow.camera.right = d;
        this.sunLight.shadow.camera.top = d;
        this.sunLight.shadow.camera.bottom = -d;
        this.sunLight.shadow.camera.updateProjectionMatrix();
      }
      this.sunLight.shadow.bias = -0.0003;
      this.sunLight.shadow.normalBias = isUltra ? 0.045 : 0.06;
      this.sunLight.shadow.radius = isUltra ? 3.0 : 2.0;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.fogUpdateTimer = 0;
  }

  public updateSettings(partial: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...partial };
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
    this.applySettings();
    this.emitHud();
  }

  public resetSettings() {
    this.updateSettings({ ...DEFAULT_GAME_SETTINGS });
  }

  public setGameMode(mode: GameModeId) {
    this.gameMode = mode;
    this.emitHud();
  }

  private getParticleCap(): number {
    if (this.settings.quality === 'low') return 90;
    if (this.settings.quality === 'medium') return 180;
    if (this.settings.quality === 'ultra') return 480;
    return 320;
  }

  private disposeTransientObj(obj: THREE.Object3D) {
    if (!this.sharedGeoSet) {
      this.sharedGeoSet = new Set<THREE.BufferGeometry>([
        this.sharedSphereGeo,
        this.sharedBoxGeo,
        this.sharedDiamondGeo,
        this.sharedDomeGeo,
        this.sharedPillarGeo,
        this.sharedBeamGeo,
        this.sharedRingOuterGeo,
        this.sharedRingInnerGeo,
        this.sharedRingEdgeGeo,
        this.sharedCircleGeo,
      ]);
    }
    const shared = this.sharedGeoSet;
    obj.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.geometry && !shared.has(m.geometry)) {
        m.geometry.dispose();
      }
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        if (
          mat &&
          typeof mat.dispose === 'function' &&
          !mat.userData?.cachedFxMat &&
          !this.particleMatCache.has((mat as THREE.MeshBasicMaterial).color?.getHex?.() ?? -1)
        ) {
          mat.dispose();
        }
      }
    });
  }

  private isItemQuickcast(itemId: string): boolean {
    if (this.keybinds.quickcastItems && typeof this.keybinds.quickcastItems[itemId] === 'boolean') {
      return this.keybinds.quickcastItems[itemId];
    }
    const def = ITEMS_BY_ID[itemId]?.active?.quickcastDefault;
    if (typeof def === 'boolean') return def;
    return !['tp_scroll', 'traveler_boots', 'observer_ward', 'sentry_ward'].includes(itemId);
  }

  private chopTreeWithTango(player: Entity, tree: InteractiveTree, slotIdx: number) {
    const slot = player.inventory?.[slotIdx];
    if (!tree.alive || !slot) return;
    if (Math.max(slot.cooldownLeft, this.getGlobalItemCooldown(player, slot.itemId)) > 0) return;

    if (slot.itemId === 'tango') {
      if ((slot.charges ?? 0) <= 0) return;
      this.destroyTree(tree, true);
      this.emitSfx('treeChop', tree.x, tree.z);
      slot.charges = (slot.charges ?? 1) - 1;
      this.setGlobalItemCooldown(player, slot.itemId, 1.0, 1.0);
      if (slot.charges <= 0) {
        player.inventory![slotIdx] = null;
        this.syncLegacyItemsArray(player);
      }
      if (player.isPlayer) {
        this.pendingItemSlot = null;
        this.emitHud();
      }
      player.tangoBuffTimer = 8.0;
      this.addFloat(player.x, player.y + 3.2, player.z, '+22 HP/s Tango', '#4ade80', 14);
    } else if (slot.itemId === 'quelling_blade') {
      this.destroyTree(tree, true);
      this.emitSfx('treeChop', tree.x, tree.z);
      this.setGlobalItemCooldown(player, slot.itemId, 1.5, 1.5);
      if (player.isPlayer) {
        this.pendingItemSlot = null;
        this.emitHud();
      }
      this.addFloat(tree.x, tree.y + 2.4, tree.z, 'Chopped!', '#fb923c', 12);
    }
  }

  private itemCooldownKey(itemId: string): string {
    if (itemId.startsWith('dagon_')) return 'dagon';
    if (itemId === 'diffusal_blade' || itemId === 'diffusal_blade_2') return 'diffusal_blade';
    return itemId;
  }

  private getGlobalItemCooldown(h: Entity, itemId: string): number {
    return h.itemCooldowns?.[this.itemCooldownKey(itemId)] ?? 0;
  }

  private setGlobalItemCooldown(h: Entity, itemId: string, cd: number, total?: number) {
    if (!h.itemCooldowns) h.itemCooldowns = {};
    const key = this.itemCooldownKey(itemId);
    const clamped = Math.max(0, cd);
    if (clamped > 0) h.itemCooldowns[key] = clamped;
    else delete h.itemCooldowns[key];

    const syncSlots = (arr?: (InventorySlot | null)[]) => {
      if (!arr) return;
      for (const s of arr) {
        if (!s || this.itemCooldownKey(s.itemId) !== key) continue;
        s.cooldownLeft = clamped;
        if (total !== undefined) s.cooldownTotal = total;
        else if (clamped > s.cooldownTotal) s.cooldownTotal = clamped;
      }
    };
    syncSlots(h.inventory);
    syncSlots(h.stash);
    if (h.team === 'radiant' || h.team === 'dire') {
      const cid = this.courierByHero.get(h.id);
      const courier = cid ? this.entities.get(cid) : undefined;
      if (courier) {
        syncSlots(courier.courierItems);
      }
    }
  }

  private syncLegacyItemsArray(h: Entity) {
    if (!h.inventory) return;
    h.items = h.inventory.map((s) => (s ? s.itemId : null));
  }

  private spawnStructures() {
    // Ancients
    const radAncModel = buildAncientModel('radiant', this.textures);
    const ry = groundHeightAt(RADIANT_ANCIENT_POS.x, RADIANT_ANCIENT_POS.z);
    radAncModel.root.position.set(RADIANT_ANCIENT_POS.x, ry, RADIANT_ANCIENT_POS.z);
    this.scene.add(radAncModel.root);
    this.entities.set('rad-ancient', {
      id: 'rad-ancient',
      kind: 'ancient',
      team: 'radiant',
      name: 'Трон Света',
      x: RADIANT_ANCIENT_POS.x,
      z: RADIANT_ANCIENT_POS.z,
      y: ry,
      vx: 0,
      vz: 0,
      rotation: 0,
      radius: ANCIENT_RADIUS,
      hp: ANCIENT_MAX_HP,
      maxHp: ANCIENT_MAX_HP,
      armor: 10,
      damage: 0,
      attackRange: 0,
      attackCooldown: 1,
      attackTimer: 0,
      isRanged: false,
      projectileSpeed: 0,
      moveSpeed: 0,
      alive: true,
      targetId: null,
      moveDest: null,
      attackMoveDest: null,
      stunTimer: 0,
      rootTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: 0,
      attackAnim: 0,
      model: radAncModel,
    });

    const dirAncModel = buildAncientModel('dire', this.textures);
    const dy = groundHeightAt(DIRE_ANCIENT_POS.x, DIRE_ANCIENT_POS.z);
    dirAncModel.root.position.set(DIRE_ANCIENT_POS.x, dy, DIRE_ANCIENT_POS.z);
    this.scene.add(dirAncModel.root);
    this.entities.set('dir-ancient', {
      id: 'dir-ancient',
      kind: 'ancient',
      team: 'dire',
      name: 'Трон Тьмы',
      x: DIRE_ANCIENT_POS.x,
      z: DIRE_ANCIENT_POS.z,
      y: dy,
      vx: 0,
      vz: 0,
      rotation: 0,
      radius: ANCIENT_RADIUS,
      hp: ANCIENT_MAX_HP,
      maxHp: ANCIENT_MAX_HP,
      armor: 10,
      damage: 0,
      attackRange: 0,
      attackCooldown: 1,
      attackTimer: 0,
      isRanged: false,
      projectileSpeed: 0,
      moveSpeed: 0,
      alive: true,
      targetId: null,
      moveDest: null,
      attackMoveDest: null,
      stunTimer: 0,
      rootTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: 0,
      attackAnim: 0,
      model: dirAncModel,
    });

    // Defense Towers
    for (const tb of TOWER_BLUEPRINTS) {
      const m = buildTowerModel(tb.team, tb.tier, this.textures);
      const y = groundHeightAt(tb.pos.x, tb.pos.z);
      m.root.position.set(tb.pos.x, y, tb.pos.z);
      this.scene.add(m.root);
      const maxHp =
        tb.tier === 4 ? TOWER_MAX_HP_T4 : tb.tier === 3 ? TOWER_MAX_HP_T3 : tb.tier === 2 ? TOWER_MAX_HP_T2 : TOWER_MAX_HP_T1;
      const dmg =
        tb.tier === 4 ? TOWER_DAMAGE_T4 : tb.tier === 3 ? TOWER_DAMAGE_T3 : tb.tier === 2 ? TOWER_DAMAGE_T2 : TOWER_DAMAGE_T1;
      this.entities.set(tb.id, {
        id: tb.id,
        kind: 'tower',
        team: tb.team,
        name: tb.team === 'radiant' ? `Башня Света Т${tb.tier}` : `Башня Тьмы Т${tb.tier}`,
        x: tb.pos.x,
        z: tb.pos.z,
        y,
        vx: 0,
        vz: 0,
        rotation: 0,
        radius: TOWER_RADIUS,
        hp: maxHp,
        maxHp,
        armor: 12 + tb.tier * 3,
        damage: dmg,
        attackRange: TOWER_ATTACK_RANGE,
        attackCooldown: 1.0,
        attackTimer: 0,
        isRanged: true,
        projectileSpeed: 26,
        moveSpeed: 0,
        alive: true,
        targetId: null,
        moveDest: null,
        attackMoveDest: null,
        stunTimer: 0,
        rootTimer: 0,
        slowTimer: 0,
        slowFactor: 1,
        hitFlash: 0,
        walkPhase: 0,
        attackAnim: 0,
        model: m,
        lane: tb.lane,
        tier: tb.tier,
      });
    }

    // Destructible Dota 2 Barracks (Melee + Ranged × 3 Lanes × 2 Teams)
    for (const bp of BARRACKS_BLUEPRINTS) {
      const m = buildBarracksModel(bp.team, bp.kind, this.textures);
      const y = groundHeightAt(bp.pos.x, bp.pos.z);
      m.root.position.set(bp.pos.x, y, bp.pos.z);
      m.root.rotation.y = bp.rotation;
      this.scene.add(m.root);
      const maxHp = bp.kind === 'melee' ? BARRACKS_MAX_HP_MELEE : BARRACKS_MAX_HP_RANGED;
      const teamLabel = bp.team === 'radiant' ? 'Света' : 'Тьмы';
      const kindLabel = bp.kind === 'melee' ? 'мечников' : 'магов';
      this.entities.set(bp.id, {
        id: bp.id,
        kind: 'barracks',
        team: bp.team,
        name: `Казармы ${kindLabel} ${teamLabel}`,
        x: bp.pos.x,
        z: bp.pos.z,
        y,
        vx: 0,
        vz: 0,
        rotation: bp.rotation,
        radius: BARRACKS_RADIUS,
        hp: maxHp,
        maxHp,
        armor: bp.kind === 'melee' ? 12 : 8,
        damage: 0,
        attackRange: 0,
        attackCooldown: 1,
        attackTimer: 0,
        isRanged: false,
        projectileSpeed: 0,
        moveSpeed: 0,
        alive: true,
        targetId: null,
        moveDest: null,
        attackMoveDest: null,
        stunTimer: 0,
        rootTimer: 0,
        slowTimer: 0,
        slowFactor: 1,
        hitFlash: 0,
        walkPhase: 0,
        attackAnim: 0,
        model: m,
        lane: bp.lane,
        barracksKind: bp.kind,
      });
    }
  }

  private createHeroEntity(
    classId: HeroClassId,
    team: Team,
    isPlayer: boolean,
    spawnPos: Vec2,
    aiLane: LaneId,
    teamRole?: TeamRole,
  ): Entity {
    const cfg = HERO_CLASSES[classId];
    const model = buildHeroModel(classId, team, this.textures.contactShadow, isPlayer);
    // Keep only the largest hero body meshes casting shadows (cuts hero shadow-pass cost ~85%)
    let keptShadow = 0;
    model.root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.castShadow) {
        const isMainBody = m.parent === model.body || m.parent === model.root;
        if (isMainBody && keptShadow < 3) {
          keptShadow++;
        } else {
          m.castShadow = false;
        }
      }
    });
    const y = groundHeightAt(spawnPos.x, spawnPos.z);
    model.root.position.set(spawnPos.x, y, spawnPos.z);
    this.scene.add(model.root);

    const id = `hero-${team}-${classId}-${this.entitySeq++}`;
    const entity: Entity = {
      id,
      kind: 'hero',
      team,
      name: team === 'radiant' ? cfg.name : HERO_NAMES_DIRE[classId],
      x: spawnPos.x,
      z: spawnPos.z,
      y,
      vx: 0,
      vz: 0,
      rotation: team === 'radiant' ? Math.PI * 0.75 : -Math.PI * 0.25,
      radius: HERO_RADIUS,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      armor: cfg.armor,
      damage: cfg.damage,
      attackRange: cfg.attackRange,
      attackCooldown: cfg.attackCooldown,
      attackTimer: 0,
      isRanged: cfg.isRanged,
      projectileSpeed: cfg.projectileSpeed,
      moveSpeed: cfg.moveSpeed,
      alive: true,
      targetId: null,
      moveDest: null,
      attackMoveDest: null,
      stunTimer: 0,
      rootTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: 0,
      attackAnim: 0,
      model,
      classId,
      isPlayer,
      level: 1,
      xp: 0,
      mana: cfg.maxMana,
      maxMana: cfg.maxMana,
      hpRegen: cfg.hpRegen,
      manaRegen: cfg.manaRegen,
      shield: 0,
      shieldTimer: 0,
      gold: 625, // Classic Dota starting gold!
      kills: 0,
      deaths: 0,
      assists: 0,
      cs: 0,
      respawnTimer: 0,
      skillPoints: 1,
      abilityLevels: [isPlayer ? 0 : 1, 0, 0, 0],
      abilityCooldowns: [0, 0, 0, 0],
      attributeBonusLevel: 0,
      primaryAttribute: cfg.attribute,
      str: cfg.baseStr,
      agi: cfg.baseAgi,
      int: cfg.baseInt,
      dayVision: cfg.dayVision,
      nightVision: cfg.nightVision,
      items: [null, null, null, null, null, null],
      inventory: [null, null, null, null, null, null],
      stash: [null, null, null, null, null, null],
      cooldownReduction: 0,
      spellLifesteal: 0,
      bloodstoneCharges: 0,
      broodHungerTimer: 0,
      broodBiteSlowTimer: 0,
      broodBiteMissChance: 0,
      inWeb: false,
      hasteTimer: 0,
      damageBuffTimer: 0,
      regenBuffTimer: 0,
      atkSpeedBuffTimer: 0,
      tangoBuffTimer: 0,
      salveTimer: 0,
      klyarikTimer: 0,
      bottleRegenTimer: 0,
      magicBreakerTimer: 0,
      etherealTimer: 0,
      hexTimer: 0,
      blindTimer: 0,
      silencedTimer: 0,
      soulEaterTimer: 0,
      soulEaterBonusMana: 0,
      rearmTimer: 0,
      rearmLevel: 0,
      tpTimer: 0,
      tpDest: null,
      aiLane,
      aiState: 'push',
      teamRole,
      aiRotateTargetId: null,
      aiRotateTimer: 0,
      aiRotateCooldown: 0,
      lastDamagedByHeroId: null,
      lastDamagedByTime: -999,
      assistHeroIds: new Map(),
      streak: 0,
      lastKillTime: -999,
      multiKillCount: 0,
    };

    if (!isPlayer) {
      entity.skillPoints = 0;
    }

    this.recalcHeroStats(entity);
    entity.hp = entity.maxHp;
    entity.mana = entity.maxMana;
    this.entities.set(id, entity);
    return entity;
  }

  private applyIllusionTint(root: THREE.Object3D, hex: number) {
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      // Leave flat ground selection ring / shadow / shield dome untouched
      if (obj.name === 'contactShadow' || obj.name === 'shieldDome') return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const cloned = mats.map((m) => {
        if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial || m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshPhongMaterial) {
          const c = m.clone();
          c.color.lerp(new THREE.Color(hex), 0.48);
          if ('emissive' in c) {
            c.emissive.setHex(hex);
            c.emissiveIntensity = 0.55;
          }
          c.transparent = true;
          c.opacity = 0.78;
          return c;
        }
        return m;
      });
      obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    });
  }

  private spawnHeroIllusions(
    owner: Entity,
    count: number,
    duration: number,
    dmgDeal: number,
    dmgTake: number,
    tintHex: number,
  ): Entity[] {
    if (!owner.classId) return [];
    // Cap active illusions per owner so fights stay silky-smooth
    const existing: Entity[] = [];
    for (const e of this.entities.values()) {
      if (e.isIllusion && e.ownerId === owner.id) existing.push(e);
    }
    const maxPerOwner = 6;
    while (existing.length + count > maxPerOwner && existing.length > 0) {
      const old = existing.shift()!;
      this.scene.remove(old.model.root);
      this.entities.delete(old.id);
    }

    const spawned: Entity[] = [];
    const baseAngle = owner.rotation;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 1.15;
      const sx = THREE.MathUtils.clamp(owner.x + Math.sin(baseAngle + spread + Math.PI * 0.5) * 2.1, -MAP_HALF + 2, MAP_HALF - 2);
      const sz = THREE.MathUtils.clamp(owner.z + Math.cos(baseAngle + spread + Math.PI * 0.5) * 2.1, -MAP_HALF + 2, MAP_HALF - 2);
      const ill = this.createHeroEntity(owner.classId, owner.team as Team, false, { x: sx, z: sz }, owner.aiLane ?? 'mid');
      ill.name = owner.name;
      ill.isIllusion = true;
      ill.ownerId = owner.id;
      ill.illusionTimer = duration;
      ill.illusionDmgDeal = dmgDeal;
      ill.illusionDmgTake = dmgTake;
      ill.illTint = tintHex;
      ill.level = owner.level ?? 1;
      ill.str = owner.str;
      ill.agi = owner.agi;
      ill.int = owner.int;
      ill.maxHp = owner.maxHp;
      ill.hp = Math.max(1, owner.hp);
      ill.maxMana = owner.maxMana ?? 200;
      ill.mana = owner.mana ?? 0;
      ill.damage = owner.damage;
      ill.armor = owner.armor;
      ill.moveSpeed = owner.moveSpeed;
      ill.attackCooldown = owner.attackCooldown;
      ill.attackRange = owner.attackRange;
      ill.modelScale = owner.modelScale ?? 1;
      ill.skillPoints = 0;
      ill.abilityLevels = [0, 0, 0, 0];
      ill.abilityCooldowns = [0, 0, 0, 0];
      ill.inventory = owner.inventory ? owner.inventory.map((s) => (s ? { ...s } : null)) : [null, null, null, null, null, null];
      ill.model.root.scale.setScalar(ill.modelScale);
      const viewerTeam = this.getViewerTeam();
      const isAllyIllusion = ill.team === viewerTeam;
      if (ill.model.ring) {
        ill.model.ring.visible = Boolean(owner.isPlayer && isAllyIllusion);
      }
      // Enemies MUST see illusions identically to the real hero — tint only for own team!
      if (isAllyIllusion) {
        this.applyIllusionTint(ill.model.root, tintHex);
      }
      this.spawnBurst(sx, ill.y + 1.4, sz, tintHex, 12, 6.5);
      this.spawnRingFx(sx, sz, 2.0, tintHex, 0.45);
      spawned.push(ill);
    }
    return spawned;
  }

  public spawnPreviewWorld(classId: HeroClassId) {
    this.selectedClass = classId;
    this.clearDynamicEntities();
    this.spawnStructures();

    // Place 5v5 hero showcase on the mid river bridge for the live title backdrop
    const hero = this.createHeroEntity(classId, 'radiant', true, { x: -4.5, z: 4.5 }, 'mid');
    this.playerHeroId = hero.id;
    const otherClasses = HERO_CLASS_ORDER.filter((c) => c !== classId);
    this.createHeroEntity(otherClasses[0], 'radiant', false, { x: -9.5, z: 8.5 }, 'top');
    this.createHeroEntity(otherClasses[1], 'radiant', false, { x: -1.5, z: 10.5 }, 'bot');
    this.createHeroEntity(otherClasses[2], 'radiant', false, { x: -12.5, z: 3.5 }, 'top');
    this.createHeroEntity(otherClasses[3], 'radiant', false, { x: -6.5, z: 12.5 }, 'bot');

    this.createHeroEntity('titan', 'dire', false, { x: 4.5, z: -4.5 }, 'mid');
    this.createHeroEntity('chronomancer', 'dire', false, { x: 10.5, z: -1.5 }, 'top');
    this.createHeroEntity('viper', 'dire', false, { x: 1.5, z: -10.5 }, 'bot');
    this.createHeroEntity('berserker', 'dire', false, { x: 7.5, z: -11.5 }, 'top');
    this.createHeroEntity('engineer', 'dire', false, { x: 12.5, z: -6.5 }, 'bot');
    this.spawnAllNeutralCamps();
    this.spawnRune(0, 'damage');
    this.spawnRune(1, 'regen');
    this.camTarget.set(0, 0, 0);
  }

  public selectHeroClass(classId: HeroClassId) {
    soundEngine.unlock();
    voiceEngine.unlock();
    this.selectedClass = classId;
    if (this.phase === 'title') {
      this.spawnPreviewWorld(classId);
    }
    voiceEngine.playHeroLine(classId, 'select', 'radiant', true);
  }

  public startMatch(classId?: HeroClassId, mode?: GameModeId, draft?: DraftSetup) {
    soundEngine.unlock();
    voiceEngine.unlock();
    if (classId) this.selectedClass = classId;
    if (mode) this.gameMode = mode;
    this.clearDynamicEntities();
    this.spawnStructures();

    this.matchTime = this.gameMode === 'demo' ? 0 : -PREGAME_DURATION;
    this.waveTimer = CREEP_WAVE_INTERVAL;
    this.runeTimer = RUNE_SPAWN_INTERVAL;
    this.preGameHornPlayed = this.gameMode === 'demo';
    this.tomeStock = this.gameMode === 'demo' ? 99 : 0;
    this.tomeNextRestockAt = TOME_RESTOCK_INTERVAL;
    this.squadPhaseAnnounced = false;
    this.squadPushLaneByTeam = {
      radiant: { lane: 'mid', nextEvalTime: 0 },
      dire: { lane: 'mid', nextEvalTime: 0 },
    };

    const isAllMid = this.gameMode === 'allmid';
    const isDuel = this.gameMode === 'duel';
    const isTurbo = this.gameMode === 'turbo';
    const isDemo = this.gameMode === 'demo';

    if (isDemo) {
      this.demoFreeSpells = false;
      this.demoInvulnerable = false;
      this.demoEnemyAi = false;
      this.demoAutoWaves = false;
      this.demoDummyLastDmg = 0;
      this.demoDummyTotalDmg = 0;
      this.demoDummyDpsStart = 0;
      this.demoDummyLastHitTime = -999;
      this.demoHeroCursor = 0;
      const demoSpawn = { x: -15, z: 15 };
      const player = this.createHeroEntity(this.selectedClass, 'radiant', true, demoSpawn, 'mid');
      player.gold = 99999;
      this.playerHeroId = player.id;
      this.spawnTargetDummy(-10.5, 10.5);
      this.waveTimer = CREEP_WAVE_INTERVAL;
      this.runeTimer = RUNE_SPAWN_INTERVAL;
      this.camLocked = false;
      this.camZoom = 38;
      this.camDesiredZoom = 38;
      this.camTarget.set(-12.5, 0, 12.5);
      this.camDesiredTarget.set(-12.5, 0, 12.5);
      this.phase = 'playing';
      if (this.fogMesh) this.fogMesh.visible = false;
      this.showAnnouncement('ПРОБА ГЕРОЯ', 'Свободное тестирование способностей и предметов', 'neutral', 3.0);
      this.emitSfx('horn', 0, 0, { global: true });
      this.emitHud();
      return;
    }

    const startGold = isTurbo ? 1200 : isAllMid ? 1000 : isDuel ? 850 : 625;
    const startLevel = isAllMid ? 3 : isDuel ? 2 : 1;

    const radMidSpawn = isAllMid || isDuel ? { x: -46, z: 46 } : { x: RADIANT_ANCIENT_POS.x + 8, z: RADIANT_ANCIENT_POS.z - 8 };
    const direMidSpawn = isAllMid || isDuel ? { x: 46, z: -46 } : { x: DIRE_ANCIENT_POS.x - 8, z: DIRE_ANCIENT_POS.z + 8 };

    const applyModeStart = (h: Entity) => {
      h.gold = startGold;
      if (startLevel > 1) {
        h.level = startLevel;
        h.skillPoints = startLevel;
        this.recalcHeroStats(h);
        h.hp = h.maxHp;
        h.mana = h.maxMana ?? h.mana;
        if (!h.isPlayer && h.classId && h.abilityLevels) {
          for (let s = 0; s < startLevel - 1; s++) {
            const idx = [0, 1, 2, 3][s % 4];
            const ab = HERO_CLASSES[h.classId].abilities[idx];
            if (canLevelUpHeroSkill(h.level, idx, h.abilityLevels[idx], ab.maxLevel, h.skillPoints ?? 0)) {
              const prev = h.abilityLevels[idx];
              h.abilityLevels[idx]++;
              h.skillPoints = Math.max(0, (h.skillPoints ?? 1) - 1);
              this.onAbilityLeveledUp(h, idx, prev);
            }
          }
        }
      }
    };

    const spawnPosForRole = (team: Team, role: TeamRole, lane: LaneId): Vec2 => {
      if (isAllMid || isDuel) {
        const base = team === 'radiant' ? radMidSpawn : direMidSpawn;
        const idx = role - 1;
        const offRad = [
          { x: 0, z: 0 },
          { x: -5, z: -2 },
          { x: 2, z: 5 },
          { x: -7, z: 4 },
          { x: 4, z: -7 },
        ];
        const offDir = [
          { x: 0, z: 0 },
          { x: 5, z: 2 },
          { x: -2, z: -5 },
          { x: 7, z: -4 },
          { x: -4, z: 7 },
        ];
        const off = team === 'radiant' ? offRad[idx] : offDir[idx];
        return { x: base.x + off.x, z: base.z + off.z };
      }
      if (team === 'radiant') {
        if (lane === 'mid') return radMidSpawn;
        if (lane === 'top') {
          return role === 3
            ? { x: RADIANT_ANCIENT_POS.x - 2, z: RADIANT_ANCIENT_POS.z - 10 }
            : { x: RADIANT_ANCIENT_POS.x - 7, z: RADIANT_ANCIENT_POS.z - 4 };
        }
        return role === 1
          ? { x: RADIANT_ANCIENT_POS.x + 10, z: RADIANT_ANCIENT_POS.z + 2 }
          : { x: RADIANT_ANCIENT_POS.x + 4, z: RADIANT_ANCIENT_POS.z + 7 };
      }
      if (lane === 'mid') return direMidSpawn;
      if (lane === 'top') {
        return role === 1
          ? { x: DIRE_ANCIENT_POS.x - 10, z: DIRE_ANCIENT_POS.z - 2 }
          : { x: DIRE_ANCIENT_POS.x + 7, z: DIRE_ANCIENT_POS.z + 4 };
      }
      return role === 3
        ? { x: DIRE_ANCIENT_POS.x + 2, z: DIRE_ANCIENT_POS.z + 10 }
        : { x: DIRE_ANCIENT_POS.x - 4, z: DIRE_ANCIENT_POS.z - 7 };
    };

    const pickFallbackHero = (role: TeamRole, used: Set<HeroClassId>): HeroClassId => {
      const pref = ROLE_META[role].preferredHeroes.filter((id) => !used.has(id));
      if (pref.length > 0) return pref[Math.floor(Math.random() * pref.length)];
      const rest = HERO_CLASS_ORDER.filter((id) => !used.has(id));
      return rest[0] ?? HERO_CLASS_ORDER[0];
    };

    const playerRole: TeamRole = isDuel ? 2 : (draft?.playerRole ?? 2);
    const playerHeroId: HeroClassId = draft ? draft.radiant[playerRole] : this.selectedClass;
    this.selectedClass = playerHeroId;
    const playerLane: LaneId = isAllMid || isDuel ? 'mid' : getLaneForRole(playerRole, 'radiant');
    const player = this.createHeroEntity(
      playerHeroId,
      'radiant',
      true,
      spawnPosForRole('radiant', playerRole, playerLane),
      playerLane,
      playerRole,
    );
    applyModeStart(player);
    this.playerHeroId = player.id;
    // Populate player's pre-game purchased starting items from DraftScreen
    if (player.inventory) {
      if (!player.stash) player.stash = [null, null, null, null, null, null];
      const chosen = draft?.startingItems ?? [];
      for (const itemId of chosen) {
        const item = ITEMS_BY_ID[itemId];
        if (!item || (player.gold ?? 0) < item.cost) continue;
        if (itemId === 'observer_ward' || itemId === 'sentry_ward' || itemId === 'tp_scroll') {
          const ex = player.inventory.find((s) => s && s.itemId === itemId);
          if (ex && (ex.charges ?? 0) < (item.maxCharges ?? 4)) {
            ex.charges = Math.min(item.maxCharges ?? 4, (ex.charges ?? 0) + (item.charges ?? 1));
            player.gold = (player.gold ?? 0) - item.cost;
            continue;
          }
        }
        const freeIdx = player.inventory.findIndex((s) => s === null);
        if (freeIdx === -1) continue;
        player.inventory[freeIdx] = {
          itemId,
          charges: item.charges ?? item.bonuses.bloodstoneCharges,
          cooldownLeft: 0,
          cooldownTotal: item.active?.cooldown ?? 0,
          storedRune: null,
          storedRuneTimer: 0,
          boughtAt: this.matchTime,
        };
        player.gold = (player.gold ?? 0) - item.cost;
      }

      // Start player with 2 free Observer Wards (like Dota 2 min-0 stock)
      const existingObs = player.inventory.find((s) => s && s.itemId === 'observer_ward');
      if (existingObs) {
        existingObs.charges = Math.min(4, (existingObs.charges ?? 0) + 2);
      } else {
        const freeInv = player.inventory.findIndex((s) => s === null);
        const wardSlot: InventorySlot = {
          itemId: 'observer_ward',
          charges: 2,
          cooldownLeft: 0,
          cooldownTotal: 0.5,
          storedRune: null,
          storedRuneTimer: 0,
        };
        if (freeInv !== -1) player.inventory[freeInv] = wardSlot;
        else {
          const freeStash = player.stash.findIndex((s) => s === null);
          if (freeStash !== -1) player.stash[freeStash] = wardSlot;
        }
      }
      this.syncLegacyItemsArray(player);
      this.recalcHeroStats(player);
      player.hp = player.maxHp;
      player.mana = player.maxMana ?? player.mana;
    }

    const usedHeroes = new Set<HeroClassId>([playerHeroId]);
    if (isDuel) {
      const rivalId =
        draft && draft.dire[2] !== playerHeroId ? draft.dire[2] : pickFallbackHero(2, usedHeroes);
      const rival = this.createHeroEntity(rivalId, 'dire', false, direMidSpawn, 'mid', 2);
      applyModeStart(rival);
    } else {
      for (const r of ALL_ROLES) {
        if (r === playerRole) continue;
        const hId =
          draft && !usedHeroes.has(draft.radiant[r])
            ? draft.radiant[r]
            : pickFallbackHero(r, usedHeroes);
        usedHeroes.add(hId);
        const lane: LaneId = isAllMid ? 'mid' : getLaneForRole(r, 'radiant');
        applyModeStart(
          this.createHeroEntity(hId, 'radiant', false, spawnPosForRole('radiant', r, lane), lane, r),
        );
      }
      for (const r of ALL_ROLES) {
        const hId =
          draft && !usedHeroes.has(draft.dire[r])
            ? draft.dire[r]
            : pickFallbackHero(r, usedHeroes);
        usedHeroes.add(hId);
        const lane: LaneId = isAllMid ? 'mid' : getLaneForRole(r, 'dire');
        applyModeStart(
          this.createHeroEntity(hId, 'dire', false, spawnPosForRole('dire', r, lane), lane, r),
        );
      }
    }

    // Initial wave, couriers & jungle camps spawn right away for instant action
    this.selectedUnitIds.clear();
    this.selectedUnitIds.add(player.id);
    for (const ent of Array.from(this.entities.values())) {
      if (ent.kind === 'hero' && !ent.isIllusion) this.spawnCourier(ent);
    }
    if (!isDuel) this.spawnAllNeutralCamps();
    // Bounty runes spawn cleanly at 0:00 when the horn blows
    this.navStructuresDirty = true;

    this.camLocked = false;
    this.camZoom = 48;
    this.camDesiredZoom = 48;
    this.camTarget.set(player.x, 0, player.z);
    this.camDesiredTarget.set(player.x, 0, player.z);

    this.phase = 'playing';
    this.fogUpdateTimer = 0;
    this.updateFogOfWar(1);
    if (this.fogMesh) this.fogMesh.visible = true;
    const modeSub = isTurbo
      ? `До горна ${PREGAME_DURATION}с — руны богатства появятся на 0:00!`
      : isAllMid
        ? `Все на мид · ${PREGAME_DURATION}с до выхода крипов`
        : isDuel
          ? `Дуэль 1×1 · ${PREGAME_DURATION}с до начала`
          : `До горна ${PREGAME_DURATION}с — закупитесь и займите позиции на рунах (0:00)!`;
    this.showAnnouncement('ПРЕДЫГРА', modeSub, 'neutral', 4.0);
    voiceEngine.playAnnouncer('Подготовьтесь к битве! Руны богатства появятся на нулевой минуте!', 'neutral');
    const selectedHeroId = this.selectedClass;
    const startLineText = voiceEngine.prefetchHeroStartLine(selectedHeroId);
    this.pendingStartVoiceTimeout = window.setTimeout(() => {
      this.pendingStartVoiceTimeout = null;
      if (!this.disposed && this.phase === 'playing') {
        voiceEngine.playHeroText(selectedHeroId, startLineText, 'radiant', true);
      }
    }, 2400);
    this.emitHud();
  }

  public startDemoHero(classId?: HeroClassId) {
    this.configureOnline({ role: 'none' });
    this.startMatch(classId ?? this.selectedClass, 'demo');
  }

  private buildTargetDummyModel(): AnimatedModelParts {
    const root = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x854d0e, flatShading: true });
    const ropeMat = new THREE.MeshLambertMaterial({ color: 0xd6c79c, flatShading: true });
    const targetRed = new THREE.MeshLambertMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.25, flatShading: true });
    const targetCream = new THREE.MeshLambertMaterial({ color: 0xfef3c7, flatShading: true });
    const metalMat = new THREE.MeshLambertMaterial({ color: 0x64748b, flatShading: true });

    // Glowing amber stone base ring
    const ringGeo = new THREE.RingGeometry(1.15, 1.48, 12);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.06;
    root.add(ring);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.42, 12), metalMat);
    base.position.y = 0.21;
    base.castShadow = true;
    root.add(base);

    const body = new THREE.Group();
    root.add(body);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 3.0, 8), woodMat);
    post.position.y = 1.7;
    post.castShadow = true;
    body.add(post);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 0.28), woodMat);
    crossbar.position.y = 2.15;
    crossbar.castShadow = true;
    body.add(crossbar);

    // Barrel torso + concentric bullseye shield facing camera
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 1.5, 12), ropeMat);
    torso.position.y = 1.9;
    torso.castShadow = true;
    body.add(torso);

    const outerBull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16), targetRed);
    outerBull.rotation.x = Math.PI / 2;
    outerBull.position.set(0, 1.95, 0.62);
    body.add(outerBull);

    const midBull = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 16), targetCream);
    midBull.rotation.x = Math.PI / 2;
    midBull.position.set(0, 1.95, 0.64);
    body.add(midBull);

    const innerBull = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 16), targetRed);
    innerBull.rotation.x = Math.PI / 2;
    innerBull.position.set(0, 1.95, 0.66);
    body.add(innerBull);

    // Straw/iron helm head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), ropeMat);
    head.position.y = 3.1;
    head.castShadow = true;
    body.add(head);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 12), metalMat);
    band.position.y = 3.18;
    body.add(band);

    return { root, body, head, ring };
  }

  private spawnTargetDummy(x: number, z: number): Entity {
    const cx = THREE.MathUtils.clamp(x, -MAP_HALF + 3, MAP_HALF - 3);
    const cz = THREE.MathUtils.clamp(z, -MAP_HALF + 3, MAP_HALF - 3);
    const y = groundHeightAt(cx, cz);
    const model = this.buildTargetDummyModel();
    model.root.position.set(cx, y, cz);
    this.scene.add(model.root);
    const id = `dummy-${this.entitySeq++}`;
    const dummy: Entity = {
      id,
      kind: 'neutral',
      team: 'dire',
      name: 'Манекен-мишень',
      isDummy: true,
      isDemoSpawn: true,
      x: cx,
      y,
      z: cz,
      vx: 0,
      vz: 0,
      rotation: -Math.PI * 0.25,
      radius: 1.15,
      hp: 10000,
      maxHp: 10000,
      armor: 2,
      damage: 0,
      attackRange: 0,
      attackCooldown: 1,
      attackTimer: 0,
      isRanged: false,
      projectileSpeed: 0,
      moveSpeed: 4.6,
      alive: true,
      targetId: null,
      moveDest: null,
      attackMoveDest: null,
      stunTimer: 0,
      rootTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: 0,
      attackAnim: 0,
      model,
    };
    this.entities.set(id, dummy);
    this.spawnRingFx(cx, cz, 2.4, 0xf59e0b, 0.55);
    return dummy;
  }

  public demoLevelUp() {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p || !p.alive || (p.level ?? 1) >= MAX_HERO_LEVEL) return;
    p.level = (p.level ?? 1) + 1;
    p.skillPoints = (p.skillPoints ?? 0) + 1;
    this.recalcHeroStats(p);
    p.hp = p.maxHp;
    p.mana = p.maxMana ?? p.mana;
    soundEngine.playLevelUp();
    this.spawnRingFx(p.x, p.z, 3.2, 0xfde047, 0.7);
    this.addFloat(p.x, p.y + 3.4, p.z, `УРОВЕНЬ ${p.level}!`, '#fde047', 17);
    this.emitHud();
  }

  public demoMaxLevel() {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p || !p.classId || !p.abilityLevels) return;
    p.level = MAX_HERO_LEVEL;
    const cfg = HERO_CLASSES[p.classId];
    for (let i = 0; i < 4; i++) {
      const prev = p.abilityLevels[i];
      p.abilityLevels[i] = cfg.abilities[i].maxLevel;
      this.onAbilityLeveledUp(p, i, prev);
    }
    p.attributeBonusLevel = MAX_ATTRIBUTE_BONUS_LEVEL;
    p.skillPoints = 0;
    p.gold = Math.max(p.gold ?? 0, 99999);
    this.recalcHeroStats(p);
    p.hp = p.maxHp;
    p.mana = p.maxMana ?? p.mana;
    soundEngine.playLevelUp();
    this.spawnSkyPillar(p.x, p.z, 2.0, 18, 0xfde047, 0.8);
    this.addFloat(p.x, p.y + 3.8, p.z, `МАКС. УРОВЕНЬ ${MAX_HERO_LEVEL}!`, '#fde047', 18);
    this.emitHud();
  }

  public demoRefresh() {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p) return;
    p.alive = true;
    p.respawnTimer = 0;
    p.hp = p.maxHp;
    p.mana = p.maxMana ?? 200;
    p.stunTimer = 0;
    p.rootTimer = 0;
    p.slowTimer = 0;
    p.hexTimer = 0;
    p.silencedTimer = 0;
    p.blindTimer = 0;
    p.disarmTimer = 0;
    p.armorDebuff = 0;
    p.armorDebuffTimer = 0;
    p.dotTimer = 0;
    p.model.root.visible = true;
    if (p.abilityCooldowns) {
      for (let i = 0; i < 4; i++) p.abilityCooldowns[i] = 0;
    }
    if (p.classId === 'broodmother' && (p.abilityLevels?.[1] ?? 0) > 0) {
      p.webMaxCharges = this.maxWebChargesForLevel(p.abilityLevels![1]);
      p.webCharges = p.webMaxCharges;
      p.webChargeTimer = 0;
    }
    if (p.classId === 'ember_spirit' && (p.abilityLevels?.[3] ?? 0) > 0) {
      p.emberRemnantMaxCharges = p.hasScepter ? 5 : 3;
      p.emberRemnantCharges = p.emberRemnantMaxCharges;
      p.emberRemnantTimer = 0;
    }
    if (p.classId === 'earth_spirit') {
      p.stoneRemnantCharges = 6;
      p.stoneRemnantTimer = 0;
    }
    p.subCdD = 0;
    p.subCdF = 0;
    p.itemCooldowns = {};
    p.phaseTimer = 0;
    p.tranquilBreakTimer = 0;
    if (p.inventory) {
      for (const s of p.inventory) {
        if (!s) continue;
        s.cooldownLeft = 0;
        if (s.itemId === 'hand_of_midas') {
          s.charges = 2;
          s.rechargeTimer = 0;
        }
      }
    }
    if (p.stash) {
      for (const s of p.stash) {
        if (!s) continue;
        s.cooldownLeft = 0;
        if (s.itemId === 'hand_of_midas') {
          s.charges = 2;
          s.rechargeTimer = 0;
        }
      }
    }
    this.spawnRingFx(p.x, p.z, 2.8, 0x34d399, 0.55);
    this.spawnBurst(p.x, p.y + 1.5, p.z, 0x6ee7b7, 14, 7);
    this.addFloat(p.x, p.y + 3.2, p.z, 'ОБНОВЛЕНО!', '#34d399', 14);
    this.emitHud();
  }

  public demoToggleFreeSpells() {
    if (this.gameMode !== 'demo') return;
    this.demoFreeSpells = !this.demoFreeSpells;
    if (this.demoFreeSpells) this.demoRefresh();
    this.emitHud();
  }

  public demoToggleInvuln() {
    if (this.gameMode !== 'demo') return;
    this.demoInvulnerable = !this.demoInvulnerable;
    const p = this.getPlayer();
    if (p && this.demoInvulnerable) {
      p.hp = p.maxHp;
      p.mana = p.maxMana ?? p.mana;
    }
    this.emitHud();
  }

  public demoToggleEnemyAi() {
    if (this.gameMode !== 'demo') return;
    this.demoEnemyAi = !this.demoEnemyAi;
    this.emitHud();
  }

  public demoToggleAutoWaves() {
    if (this.gameMode !== 'demo') return;
    this.demoAutoWaves = !this.demoAutoWaves;
    this.emitHud();
  }

  public demoAddGold(amount = 10000) {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p) return;
    p.gold = (p.gold ?? 0) + amount;
    soundEngine.playCoin();
    this.addFloat(p.x, p.y + 3.0, p.z, `+${amount} ✦`, '#facc15', 15);
    this.emitHud();
  }

  public demoSpawnDummy() {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p) return;
    const ox = p.x + Math.sin(p.rotation) * 5.2 + (Math.random() - 0.5) * 2.0;
    const oz = p.z + Math.cos(p.rotation) * 5.2 + (Math.random() - 0.5) * 2.0;
    this.spawnTargetDummy(ox, oz);
    this.emitHud();
  }

  public demoSpawnEnemy(classId?: HeroClassId) {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p) return;
    const pool = HERO_CLASS_ORDER.filter((c) => c !== p.classId);
    const chosen = classId ?? pool[this.demoHeroCursor++ % pool.length];
    const ox = THREE.MathUtils.clamp(p.x + Math.sin(p.rotation) * 6.5 + (Math.random() - 0.5) * 3, -MAP_HALF + 3, MAP_HALF - 3);
    const oz = THREE.MathUtils.clamp(p.z + Math.cos(p.rotation) * 6.5 + (Math.random() - 0.5) * 3, -MAP_HALF + 3, MAP_HALF - 3);
    const enemy = this.createHeroEntity(chosen, 'dire', false, { x: ox, z: oz }, 'mid');
    enemy.isDemoSpawn = true;
    enemy.level = p.level ?? 1;
    enemy.gold = 9999;
    this.recalcHeroStats(enemy);
    enemy.hp = enemy.maxHp;
    enemy.mana = enemy.maxMana;
    this.spawnRingFx(ox, oz, 2.5, 0xef4444, 0.55);
    this.emitHud();
  }

  public demoSpawnAlly(classId?: HeroClassId) {
    if (this.gameMode !== 'demo') return;
    const p = this.getPlayer();
    if (!p) return;
    const pool = HERO_CLASS_ORDER.filter((c) => c !== p.classId);
    const chosen = classId ?? pool[this.demoHeroCursor++ % pool.length];
    const ox = THREE.MathUtils.clamp(p.x - Math.sin(p.rotation) * 4.5 + (Math.random() - 0.5) * 3, -MAP_HALF + 3, MAP_HALF - 3);
    const oz = THREE.MathUtils.clamp(p.z - Math.cos(p.rotation) * 4.5 + (Math.random() - 0.5) * 3, -MAP_HALF + 3, MAP_HALF - 3);
    const ally = this.createHeroEntity(chosen, 'radiant', false, { x: ox, z: oz }, 'mid');
    ally.isDemoSpawn = true;
    ally.level = p.level ?? 1;
    this.recalcHeroStats(ally);
    ally.hp = ally.maxHp;
    ally.mana = ally.maxMana;
    this.spawnRingFx(ox, oz, 2.5, 0x34d399, 0.55);
    this.emitHud();
  }

  public demoSpawnWave() {
    if (this.gameMode !== 'demo') return;
    this.spawnCreepWave();
    this.emitHud();
  }

  public demoClearSpawns() {
    if (this.gameMode !== 'demo') return;
    for (const [id, ent] of Array.from(this.entities.entries())) {
      if (ent.isDemoSpawn || ent.isIllusion || ent.kind === 'creep') {
        this.scene.remove(ent.model.root);
        this.entities.delete(id);
      }
    }
    this.demoDummyLastDmg = 0;
    this.demoDummyTotalDmg = 0;
    this.demoDummyDpsStart = 0;
    this.emitHud();
  }

  public demoResetDps() {
    this.demoDummyLastDmg = 0;
    this.demoDummyTotalDmg = 0;
    this.demoDummyDpsStart = 0;
    this.demoDummyLastHitTime = -999;
    this.emitHud();
  }

  public demoSwapHero(classId: HeroClassId) {
    if (this.gameMode !== 'demo') return;
    const old = this.getPlayer();
    if (!old) return;
    const keepPos = { x: old.x, z: old.z };
    const keepInv = old.inventory ? old.inventory.map((s) => (s ? { ...s } : null)) : undefined;
    const keepGold = old.gold ?? 99999;
    const keepLevel = old.level ?? 1;
    // Remove old illusions belonging to player
    for (const [id, e] of Array.from(this.entities.entries())) {
      if (e.isIllusion && e.ownerId === old.id) {
        this.scene.remove(e.model.root);
        this.entities.delete(id);
      }
    }
    this.scene.remove(old.model.root);
    this.entities.delete(old.id);
    this.selectedClass = classId;
    const next = this.createHeroEntity(classId, 'radiant', true, keepPos, 'mid');
    next.level = keepLevel;
    next.skillPoints = keepLevel;
    next.gold = keepGold;
    if (keepInv) {
      next.inventory = keepInv;
      this.syncLegacyItemsArray(next);
    }
    this.recalcHeroStats(next);
    next.hp = next.maxHp;
    next.mana = next.maxMana;
    this.playerHeroId = next.id;
    this.spawnRingFx(keepPos.x, keepPos.z, 3.0, 0x38bdf8, 0.6);
    voiceEngine.playHeroLine(classId, 'select', 'radiant', true);
    this.emitHud();
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public getOnlineRole(): 'none' | 'host' | 'guest' {
    return this.onlineRole;
  }

  public getMatchPhase(): GamePhase {
    return this.phase;
  }

  private getViewerTeam(): Team {
    const p = this.getPlayer();
    return p?.team === 'dire' ? 'dire' : 'radiant';
  }

  public requestNetFullSync() {
    this.netForceFull = true;
  }

  private emitSfx(
    kind: OnlineSfxKind,
    x: number,
    z: number,
    opts?: { to?: string; intensity?: number; global?: boolean },
  ) {
    const isGlobal = Boolean(opts?.global || kind === 'horn' || kind === 'heroKill' || kind === 'scepter');
    const me = this.getPlayer();
    const intensity = opts?.intensity ?? 1;

    // Play locally on host / standalone
    if (opts?.to) {
      if (me && me.id === opts.to) {
        soundEngine.playEvent(kind, 1, intensity);
      }
    } else if (isGlobal) {
      soundEngine.playEvent(kind, 1, intensity);
    } else {
      const lx = this.camLocked && me ? me.x : this.camTarget.x;
      const lz = this.camLocked && me ? me.z : this.camTarget.z;
      const dist = Math.hypot(x - lx, z - lz);
      if (dist <= 48) {
        const scale = Math.max(0.18, Math.min(1, 1 - dist / 52));
        soundEngine.playEvent(kind, scale, intensity);
      }
    }

    // Queue for online guests
    if (this.onlineRole === 'host' && this.pendingNetSfx.length < 28) {
      const ev: OnlineSfxEvent = {
        k: kind,
        x: Math.round(x),
        z: Math.round(z),
      };
      if (opts?.to) ev.to = opts.to;
      if (intensity !== 1) ev.i = Math.round(intensity * 10) / 10;
      this.pendingNetSfx.push(ev);
    }
  }

  public configureOnline(opts: {
    role: 'none' | 'host' | 'guest';
    onSendInput?: (action: OnlineInputAction) => void;
    onSendSnapshot?: (snapshot: OnlineSnapshot) => boolean | void;
  }) {
    this.onlineRole = opts.role;
    this.netSendInput = opts.onSendInput ?? null;
    this.netSendSnapshot = opts.onSendSnapshot ?? null;
    if (opts.role === 'none') {
      this.onlinePlayerEntityMap.clear();
      this.netTargets.clear();
      this.netLastEntitySig.clear();
      this.netLastHeroInvSig.clear();
      this.netLastHeroAbSig.clear();
      this.netLastHeroStaticSig.clear();
      this.netPendingRemoved.clear();
      this.netLastRunesSig = '';
      this.netTickSeq = 0;
      this.netForceFull = true;
      this.pendingNetFloats = [];
      this.pendingNetFx = [];
      this.pendingNetSfx = [];
    }
  }

  public startOnlineMatch(
    mode: GameModeId,
    roomPlayers: OnlineRoomPlayer[],
    localPlayerId: string,
    role: 'host' | 'guest',
  ) {
    soundEngine.unlock();
    voiceEngine.unlock();
    this.onlineRole = role;
    this.gameMode = mode;
    this.onlinePlayerEntityMap.clear();
    this.netTargets.clear();
    this.clearDynamicEntities();
    this.spawnStructures();

    this.matchTime = -PREGAME_DURATION;
    this.waveTimer = CREEP_WAVE_INTERVAL;
    this.runeTimer = RUNE_SPAWN_INTERVAL;
    this.furionLaneTreantCycleIdx = 0;
    this.preGameHornPlayed = false;
    this.tomeStock = 0;
    this.tomeNextRestockAt = TOME_RESTOCK_INTERVAL;
    this.radiantKills = 0;
    this.direKills = 0;
    this.firstBloodTaken = false;
    this.netSnapAccum = 0;
    this.netTickSeq = 0;
    this.netLastEntitySig.clear();
    this.netLastHeroInvSig.clear();
    this.netLastHeroAbSig.clear();
    this.netLastHeroStaticSig.clear();
    this.netPendingRemoved.clear();
    this.netLastRunesSig = '';
    this.netForceFull = true;
    this.pendingNetSfx = [];
    this.winnerTeam = null;

    const isAllMid = mode === 'allmid';
    const isDuel = mode === 'duel';
    const isTurbo = mode === 'turbo';
    const startGold = isTurbo ? 1200 : isAllMid ? 1000 : isDuel ? 850 : 625;
    const startLevel = isAllMid ? 3 : isDuel ? 2 : 1;

    const radSpawns: Vec2[] =
      isAllMid || isDuel
        ? [
            { x: -46, z: 46 },
            { x: -51, z: 44 },
            { x: -44, z: 51 },
            { x: -53, z: 50 },
            { x: -42, z: 39 },
          ]
        : [
            { x: RADIANT_ANCIENT_POS.x + 8, z: RADIANT_ANCIENT_POS.z - 8 },
            { x: RADIANT_ANCIENT_POS.x - 2, z: RADIANT_ANCIENT_POS.z - 10 },
            { x: RADIANT_ANCIENT_POS.x + 10, z: RADIANT_ANCIENT_POS.z + 2 },
            { x: RADIANT_ANCIENT_POS.x - 7, z: RADIANT_ANCIENT_POS.z - 4 },
            { x: RADIANT_ANCIENT_POS.x + 4, z: RADIANT_ANCIENT_POS.z + 7 },
          ];
    const direSpawns: Vec2[] =
      isAllMid || isDuel
        ? [
            { x: 46, z: -46 },
            { x: 51, z: -44 },
            { x: 44, z: -51 },
            { x: 53, z: -50 },
            { x: 42, z: -39 },
          ]
        : [
            { x: DIRE_ANCIENT_POS.x - 8, z: DIRE_ANCIENT_POS.z + 8 },
            { x: DIRE_ANCIENT_POS.x - 10, z: DIRE_ANCIENT_POS.z - 2 },
            { x: DIRE_ANCIENT_POS.x + 2, z: DIRE_ANCIENT_POS.z + 10 },
            { x: DIRE_ANCIENT_POS.x + 7, z: DIRE_ANCIENT_POS.z + 4 },
            { x: DIRE_ANCIENT_POS.x - 4, z: DIRE_ANCIENT_POS.z - 7 },
          ];
    const lanes: LaneId[] = isAllMid || isDuel ? ['mid', 'mid', 'mid', 'mid', 'mid'] : ['mid', 'top', 'bot', 'top', 'bot'];

    const applyModeStart = (h: Entity) => {
      h.gold = startGold;
      if (startLevel > 1) {
        h.level = startLevel;
        h.skillPoints = startLevel;
        this.recalcHeroStats(h);
        h.hp = h.maxHp;
        h.mana = h.maxMana ?? h.mana;
        if (!h.isPlayer && !h.isRemotePlayer && h.classId && h.abilityLevels) {
          for (let s = 0; s < startLevel - 1; s++) {
            const idx = [0, 1, 2, 3][s % 4];
            const ab = HERO_CLASSES[h.classId].abilities[idx];
            if (canLevelUpHeroSkill(h.level, idx, h.abilityLevels[idx], ab.maxLevel, h.skillPoints ?? 0)) {
              const prev = h.abilityLevels[idx];
              h.abilityLevels[idx]++;
              h.skillPoints = Math.max(0, (h.skillPoints ?? 1) - 1);
              this.onAbilityLeveledUp(h, idx, prev);
            }
          }
        }
      }
    };

    const reIdEntity = (ent: Entity, newId: string) => {
      this.entities.delete(ent.id);
      ent.id = newId;
      this.entities.set(newId, ent);
    };

    const radHumans = roomPlayers.filter((p) => p.team === 'radiant');
    const dirHumans = roomPlayers.filter((p) => p.team === 'dire');
    const usedClasses = new Set<HeroClassId>(roomPlayers.map((p) => p.heroId));
    const botPool = HERO_CLASS_ORDER.filter((c) => !usedClasses.has(c));
    let botCursor = 0;
    const nextBotClass = (): HeroClassId => {
      const c = botPool[botCursor % Math.max(1, botPool.length)] ?? HERO_CLASS_ORDER[botCursor % HERO_CLASS_ORDER.length];
      botCursor++;
      return c;
    };

    const spawnTeam = (team: Team, humans: OnlineRoomPlayer[], spawns: Vec2[]) => {
      const maxSlots = isDuel ? 1 : 5;
      humans.forEach((hp, i) => {
        const isLocal = hp.id === localPlayerId;
        const spawnPt = spawns[i % spawns.length] ?? spawns[0];
        const ent = this.createHeroEntity(hp.heroId, team, isLocal, spawnPt, lanes[i % lanes.length] ?? 'mid');
        reIdEntity(ent, `online-${hp.id}`);
        ent.name = hp.name;
        ent.isRemotePlayer = !isLocal;
        ent.skillPoints = startLevel > 1 ? startLevel : 1;
        ent.abilityLevels = [0, 0, 0, 0];
        applyModeStart(ent);
        if (isLocal) {
          this.playerHeroId = ent.id;
          this.selectedClass = hp.heroId;
        }
        this.onlinePlayerEntityMap.set(hp.id, ent.id);
        if (ent.inventory) {
          ent.inventory[0] = {
            itemId: 'observer_ward',
            charges: 2,
            cooldownLeft: 0,
            cooldownTotal: 0.5,
            storedRune: null,
            storedRuneTimer: 0,
          };
          this.syncLegacyItemsArray(ent);
        }
      });

      if (role === 'host') {
        for (let i = humans.length; i < maxSlots; i++) {
          const ent = this.createHeroEntity(nextBotClass(), team, false, spawns[i] ?? spawns[0], lanes[i] ?? 'mid');
          reIdEntity(ent, `bot-${team}-${i}`);
          applyModeStart(ent);
        }
      }
    };

    spawnTeam('radiant', radHumans, radSpawns);
    spawnTeam('dire', dirHumans, direSpawns);

    if (role === 'host') {
      for (const ent of Array.from(this.entities.values())) {
        if (ent.kind === 'hero' && !ent.isIllusion) this.spawnCourier(ent);
      }
      if (!isDuel) this.spawnAllNeutralCamps();
      // Bounty runes spawn cleanly at 0:00 when the horn blows
      this.navStructuresDirty = true;
    }

    const me = this.getPlayer();
    this.camLocked = false;
    this.camZoom = 48;
    this.camDesiredZoom = 48;
    if (me) {
      this.camTarget.set(me.x, 0, me.z);
      this.camDesiredTarget.set(me.x, 0, me.z);
    }

    this.phase = 'playing';
    this.fogUpdateTimer = 0;
    this.updateFogOfWar(1);
    if (this.fogMesh) this.fogMesh.visible = true;
    this.showAnnouncement(
      'ПРЕДЫГРА · ОНЛАЙН',
      `${roomPlayers.length} игр. · До горна ${PREGAME_DURATION}с — руны богатства появятся на 0:00!`,
      'neutral',
      4.0,
    );
    this.emitHud();
  }

  public applyRemoteInput(fromPlayerId: string, action: OnlineInputAction) {
    if (this.onlineRole !== 'host' || this.phase !== 'playing') return;
    const entId = this.onlinePlayerEntityMap.get(fromPlayerId);
    if (!entId) return;
    const p = this.entities.get(entId);
    if (!p || p.kind !== 'hero') return;

    switch (action.kind) {
      case 'move':
        if (!p.alive) return;
        if (!p.pendingCast) {
          p.targetId = null;
          p.attackMoveDest = null;
          p.moveDest = { x: action.x, z: action.z };
        }
        break;
      case 'attack': {
        if (!p.alive) return;
        const target = this.entities.get(action.targetId);
        if (target && target.alive && target.team !== p.team && !p.pendingCast) {
          p.targetId = target.id;
          p.moveDest = null;
          p.attackMoveDest = null;
        }
        break;
      }
      case 'attackMove':
        if (!p.alive) return;
        if (!p.pendingCast) {
          p.targetId = null;
          p.moveDest = null;
          p.attackMoveDest = { x: action.x, z: action.z };
        }
        break;
      case 'stop':
        if (!p.alive) return;
        p.pendingCast = null;
        p.targetId = null;
        p.moveDest = null;
        p.attackMoveDest = null;
        if ((p.tpTimer ?? 0) > 0) {
          p.tpTimer = 0;
          p.tpDest = null;
        }
        break;
      case 'cast': {
        let caster: Entity | undefined = p;
        if (action.casterId && action.casterId !== p.id) {
          const dbl = this.entities.get(action.casterId);
          if (dbl && dbl.alive && dbl.isTempestDouble && dbl.ownerId === p.id) {
            caster = dbl;
          } else {
            return;
          }
        }
        if (!caster || !caster.alive) return;
        this.castAbility(caster, action.idx, { x: action.x, z: action.z });
        break;
      }
      case 'castSub':
        if (!p.alive) return;
        this.castSubAbilityForEntity(p, action.key, { x: action.x, z: action.z });
        break;
      case 'levelUpAbility': {
        if (!p.classId || (p.skillPoints ?? 0) <= 0) return;
        const ab = HERO_CLASSES[p.classId].abilities[action.idx];
        if (!ab) return;
        const cur = p.abilityLevels?.[action.idx] ?? 0;
        if (!canLevelUpHeroSkill(p.level ?? 1, action.idx, cur, ab.maxLevel, p.skillPoints ?? 0)) return;
        p.abilityLevels![action.idx] = cur + 1;
        p.skillPoints = (p.skillPoints ?? 1) - 1;
        this.onAbilityLeveledUp(p, action.idx, cur);
        break;
      }
      case 'levelUpAttr': {
        if ((p.skillPoints ?? 0) <= 0) return;
        const cur = p.attributeBonusLevel ?? 0;
        if (cur >= MAX_ATTRIBUTE_BONUS_LEVEL) return;
        p.attributeBonusLevel = cur + 1;
        p.skillPoints = (p.skillPoints ?? 1) - 1;
        this.recalcHeroStats(p);
        p.hp = Math.min(p.maxHp, p.hp + 38);
        p.mana = Math.min(p.maxMana ?? 0, (p.mana ?? 0) + 26);
        break;
      }
      case 'buy':
        this.buyItemForEntity(p, action.itemId, true);
        break;
      case 'sell':
        this.sellItemForEntity(p, action.slot, true);
        break;
      case 'sellStash':
        this.sellStashSlotForEntity(p, action.slot, true);
        break;
      case 'courierDeliver':
        this.courierDeliverForHero(p);
        break;
      case 'courierReturn':
        this.courierReturnForHero(p);
        break;
      case 'courierBurst':
        this.courierBurstForHero(p);
        break;
      case 'swapInv':
        this.swapInventorySlotsForEntity(p, action.from, action.to, true);
        break;
      case 'stashToInv':
        this.moveStashToInventoryForEntity(p, action.stashSlot, action.invSlot, true);
        break;
      case 'invToStash':
        this.moveInventoryToStashForEntity(p, action.invSlot, true);
        break;
      case 'dropItem':
        this.dropItemForEntity(p, action.slot, true);
        break;
      case 'buyback':
        this.buybackForEntity(p, true);
        break;
      case 'glyph':
        if (p.team === 'radiant' || p.team === 'dire') this.activateGlyphForTeam(p.team, p);
        break;
      case 'useItem': {
        let actor: Entity | undefined = p;
        if (action.casterId && action.casterId !== p.id) {
          const dbl = this.entities.get(action.casterId);
          if (dbl && dbl.alive && dbl.isTempestDouble && dbl.ownerId === p.id) {
            actor = dbl;
          } else {
            return;
          }
        }
        if (!actor || !actor.alive || !actor.inventory) return;
        const slot = actor.inventory[action.slot];
        if (!slot) return;
        const item = ITEMS_BY_ID[slot.itemId];
        if (!item || !item.active) return;
        if ((actor.hexTimer ?? 0) > 0) return;
        if ((actor.rearmTimer ?? 0) > 0 && !item.active.usableDuringRearm) return;
        if ((actor.tpTimer ?? 0) > 0 && !item.active.usableDuringTp) return;
        if (Math.max(slot.cooldownLeft, this.getGlobalItemCooldown(actor, slot.itemId)) > 0) return;
        if (item.id === 'bottle' && slot.storedRune) {
          this.activateStoredRune(actor, slot);
          return;
        }
        const pt =
          action.x !== undefined && action.z !== undefined
            ? { x: action.x, z: action.z }
            : { x: actor.x, z: actor.z };
        if (item.id === 'tango' || item.id === 'quelling_blade') {
          const tree = this.findNearestTree(pt.x, pt.z, 4.5);
          if (tree && Math.hypot(tree.x - actor.x, tree.z - actor.z) <= (item.active.range ?? 16.5)) {
            this.chopTreeWithTango(actor, tree, action.slot);
          }
          return;
        }
        this.executeActiveItem(actor, action.slot, pt, Boolean(action.self));
        break;
      }
    }
  }

  private computeEntityVisibility(
    ent: { kind: Entity['kind']; team: Team | 'neutral'; alive: boolean; smokeTimer?: number },
    x: number,
    z: number,
  ): boolean {
    if (!ent.alive) return false;
    if (this.gameMode === 'demo') return true;
    const viewerTeam = this.getViewerTeam();
    if (ent.team === viewerTeam) return true;
    if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient') return true;
    if (ent.kind === 'ward') return this.isPointInTrueSight(x, z, viewerTeam);
    if (ent.kind === 'hero' && (ent.smokeTimer ?? 0) > 0) return false;
    return this.isPointVisible(x, z);
  }

  private isEntityVisibleToTeam(target: Entity, viewerTeam: EntityTeam): boolean {
    if (!target.alive) return false;
    if (this.gameMode === 'demo') return true;
    if (target.team === viewerTeam) return true;
    if (target.kind === 'tower' || target.kind === 'barracks' || target.kind === 'ancient') return true;
    if (target.kind === 'ward') return this.isPointInTrueSight(target.x, target.z, viewerTeam);
    if (target.kind === 'hero' && (target.smokeTimer ?? 0) > 0) return false;
    if (viewerTeam === this.getViewerTeam()) return this.isPointVisible(target.x, target.z);
    if (viewerTeam === 'neutral') return true;

    const cache = viewerTeam === 'radiant' ? this.visCacheRad : this.visCacheDir;
    const cached = cache.get(target.id);
    if (cached !== undefined) return cached;

    const sources = viewerTeam === 'radiant' ? this.radVisionSources : this.dirVisionSources;
    const tx = target.x;
    const tz = target.z;
    const targetElev = elevationTierAt(tx, tz);
    const targetPit = isInsideRoshanPit(tx, tz);
    let visible = false;
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      const dx = s.x - tx;
      const dz = s.z - tz;
      const dSq = dx * dx + dz * dz;
      if (dSq > s.rSq) continue;
      if (targetPit !== -1 && s.pit !== targetPit) continue;
      if (targetElev > s.elev && dSq > 4.84) continue;
      visible = true;
      break;
    }
    cache.set(target.id, visible);
    return visible;
  }

  private buildOnlineSnapshot(): OnlineSnapshot {
    const isFull = this.netForceFull || this.netTickSeq % 260 === 0;
    this.netTickSeq++;
    this.netForceFull = false;

    const r1 = (v: number) => Math.round(v * 10) / 10;
    const r2 = (v: number) => Math.round(v * 100) / 100;
    const entities: OnlineEntitySnap[] = [];
    const seenIds = new Set<string>();

    for (const e of this.entities.values()) {
      if (e.kind === 'hero') {
        seenIds.add(e.id);
        const isNew = !this.netLastEntitySig.has(e.id);
        this.netLastEntitySig.set(e.id, 'h');

        const snap: OnlineEntitySnap = {
          id: e.id,
          kind: 'hero',
          team: e.team,
          x: r1(e.x),
          z: r1(e.z),
          r: r1(e.rotation),
          hp: Math.round(e.hp),
          maxHp: e.maxHp,
          mana: Math.round(e.mana ?? 0),
          maxMana: e.maxMana ?? 100,
          alive: e.alive,
          lvl: e.level ?? 1,
        };

        const dmg = Math.round(e.damage);
        const arm = r1(e.armor);
        const spd = r1(e.moveSpeed);
        const atkCd = r2(e.attackCooldown);
        const str = Math.round(e.str ?? 0);
        const agi = Math.round(e.agi ?? 0);
        const intVal = Math.round(e.int ?? 0);
        const hpRegen = r1(e.hpRegen ?? 0);
        const mpRegen = r1(e.manaRegen ?? 0);
        const xp = Math.round(e.xp ?? 0);
        const gold = Math.floor(e.gold ?? 0);
        const kills = e.kills ?? 0;
        const deaths = e.deaths ?? 0;
        const assists = e.assists ?? 0;
        const cs = e.cs ?? 0;
        const staticSig = `${dmg}|${arm}|${spd}|${atkCd}|${str}|${agi}|${intVal}|${hpRegen}|${mpRegen}|${xp}|${gold}|${kills}|${deaths}|${assists}|${cs}`;
        if (isFull || isNew || this.netLastHeroStaticSig.get(e.id) !== staticSig) {
          this.netLastHeroStaticSig.set(e.id, staticSig);
          snap.xp = xp;
          snap.gold = gold;
          snap.kills = kills;
          snap.deaths = deaths;
          snap.assists = assists;
          snap.cs = cs;
          snap.dmg = dmg;
          snap.arm = arm;
          snap.spd = spd;
          snap.atkCd = atkCd;
          snap.str = str;
          snap.agi = agi;
          snap.int = intVal;
          snap.hpRegen = hpRegen;
          snap.mpRegen = mpRegen;
        }

        if (isFull || isNew) {
          snap.name = e.name;
          snap.classId = e.classId;
        }
        const respawn = Math.max(0, Math.ceil(e.respawnTimer ?? 0));
        if (respawn > 0) snap.respawn = respawn;
        if (e.skillPoints) snap.skillPts = e.skillPoints;
        if (e.attributeBonusLevel) snap.attrLvl = e.attributeBonusLevel;

        const abLvl: [number, number, number, number] = e.abilityLevels
          ? [e.abilityLevels[0], e.abilityLevels[1], e.abilityLevels[2], e.abilityLevels[3]]
          : [0, 0, 0, 0];
        const abSig = `${abLvl[0]},${abLvl[1]},${abLvl[2]},${abLvl[3]}`;
        if (isFull || isNew || this.netLastHeroAbSig.get(e.id) !== abSig) {
          snap.abLvl = abLvl;
          this.netLastHeroAbSig.set(e.id, abSig);
        }

        if (e.abilityCooldowns) {
          const cd0 = r1(e.abilityCooldowns[0]);
          const cd1 = r1(e.abilityCooldowns[1]);
          const cd2 = r1(e.abilityCooldowns[2]);
          const cd3 = r1(e.abilityCooldowns[3]);
          if (cd0 > 0 || cd1 > 0 || cd2 > 0 || cd3 > 0) {
            snap.abCd = [cd0, cd1, cd2, cd3];
          }
        }

        const shield = Math.round(e.shield ?? 0);
        if (shield > 0) snap.shield = shield;
        if (e.stunTimer && e.stunTimer > 0.05) snap.stun = r1(e.stunTimer);
        if (e.rootTimer && e.rootTimer > 0.05) snap.root = r1(e.rootTimer);
        if (e.hexTimer && e.hexTimer > 0.05) snap.hex = r1(e.hexTimer);
        if (e.blindTimer && e.blindTimer > 0.05) snap.blind = r1(e.blindTimer);
        if (e.silencedTimer && e.silencedTimer > 0.05) snap.sil = r1(e.silencedTimer);
        if (e.rearmTimer && e.rearmTimer > 0.05) snap.rearm = r1(e.rearmTimer);
        if (e.tpTimer && e.tpTimer > 0.05) snap.tp = r1(e.tpTimer);
        if (e.magicBreakerTimer && e.magicBreakerTimer > 0.05) snap.bkb = r1(e.magicBreakerTimer);
        if (e.etherealTimer && e.etherealTimer > 0.05) snap.eth = r1(e.etherealTimer);
        if (e.soulEaterTimer && e.soulEaterTimer > 0.05) snap.soul = r1(e.soulEaterTimer);
        if (e.hasteTimer && e.hasteTimer > 0.05) snap.haste = r1(e.hasteTimer);
        if (e.damageBuffTimer && e.damageBuffTimer > 0.05) snap.dd = r1(e.damageBuffTimer);
        if (e.regenBuffTimer && e.regenBuffTimer > 0.05) snap.regen = r1(e.regenBuffTimer);
        if (e.bottleRegenTimer && e.bottleRegenTimer > 0.05) snap.bottle = r1(e.bottleRegenTimer);
        if (e.salveTimer && e.salveTimer > 0.05) snap.salve = r1(e.salveTimer);
        if (e.klyarikTimer && e.klyarikTimer > 0.05) snap.klyarik = r1(e.klyarikTimer);
        if (e.tangoBuffTimer && e.tangoBuffTimer > 0.05) snap.tango = r1(e.tangoBuffTimer);
        if (e.atkSpeedBuffTimer && e.atkSpeedBuffTimer > 0.05) snap.atkSpd = r1(e.atkSpeedBuffTimer);
        if (e.guardianAngelTimer && e.guardianAngelTimer > 0.05) snap.ga = r1(e.guardianAngelTimer);
        if (e.momTimer && e.momTimer > 0.05) snap.mom = r1(e.momTimer);
        if (e.satanicTimer && e.satanicTimer > 0.05) snap.sat = r1(e.satanicTimer);
        if (e.staticChargeTimer && e.staticChargeTimer > 0.05) snap.stat = r1(e.staticChargeTimer);
        if (e.blurTimer && e.blurTimer > 0.05) snap.blur = r1(e.blurTimer);
        if (e.precisionAuraTimer && e.precisionAuraTimer > 0.05) snap.prec = r1(e.precisionAuraTimer);
        if (e.focusFireTimer && e.focusFireTimer > 0.05) snap.ff = r1(e.focusFireTimer);
        if (e.disarmTimer && e.disarmTimer > 0.05) snap.disarm = r1(e.disarmTimer);
        if (e.armorDebuff) snap.armDeb = e.armorDebuff;
        if (e.armorDebuffTimer && e.armorDebuffTimer > 0.05) snap.armDebT = r1(e.armorDebuffTimer);

        if (e.attackAnim > 0.01) snap.atk = r1(e.attackAnim);
        if (e.moveDest || e.attackMoveDest || Math.hypot(e.vx, e.vz) > 0.25) snap.isMoving = true;

        if (e.inventory) {
          const invSig = e.inventory
            .map((s) => (s ? `${s.itemId}:${s.charges ?? ''}:${Math.ceil(s.cooldownLeft)}:${s.storedRune ?? ''}` : ''))
            .join('|');
          if (isFull || isNew || this.netLastHeroInvSig.get(e.id) !== invSig) {
            snap.inv = e.inventory.map((s) => (s ? { ...s } : null));
            this.netLastHeroInvSig.set(e.id, invSig);
          }
        }

        if (e.isIllusion) snap.isIllusion = true;
        if (e.isTempestDouble) snap.isTempestDouble = true;
        if (e.ownerId) snap.ownerId = e.ownerId;
        if (e.illTint !== undefined) snap.illTint = e.illTint;
        if (e.modelScale && Math.abs(e.modelScale - 1) > 0.01) {
          snap.modelScale = Number(e.modelScale.toFixed(2));
        }
        if (e.pendingCast && e.pendingCast.timer > 0) {
          snap.castT = r2(e.pendingCast.timer);
          snap.castMax = e.pendingCast.duration;
          snap.castAb = e.pendingCast.abId;
        }
        if ((e.smokeTimer ?? 0) > 0.05) snap.smoked = true;
        if ((e.streak ?? 0) >= 3) snap.streak = e.streak;
        if ((e.buybackCooldown ?? 0) > 0.05) snap.bbCd = Math.ceil(e.buybackCooldown!);

        entities.push(snap);
      } else if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient') {
        seenIds.add(e.id);
        const hp = Math.round(e.hp);
        const fort = (e.fortifiedTimer ?? 0) > 0;
        const bd = this.isBackdoorProtected(e);
        const sig = `${hp}|${e.alive ? 1 : 0}|${fort ? 1 : 0}|${bd ? 1 : 0}`;
        const prevSig = this.netLastEntitySig.get(e.id);
        if (!isFull && prevSig === sig) continue;
        this.netLastEntitySig.set(e.id, sig);
        entities.push({
          id: e.id,
          kind: e.kind,
          team: e.team,
          tier: e.tier,
          barracksKind: e.barracksKind,
          x: r1(e.x),
          z: r1(e.z),
          r: r1(e.rotation),
          hp,
          maxHp: e.maxHp,
          alive: e.alive,
          fortified: fort || undefined,
          bdProt: bd || undefined,
        });
      } else if (e.alive && (e.kind === 'creep' || e.kind === 'neutral' || e.kind === 'ward' || e.kind === 'spiderling' || e.kind === 'courier')) {
        seenIds.add(e.id);
        const rx = Math.round(e.x * 5) / 5;
        const rz = Math.round(e.z * 5) / 5;
        const rr = Math.round(e.rotation * 5) / 5;
        const hp = Math.round(e.hp);
        const isMoving = Math.hypot(e.vx, e.vz) > 0.25;
        const ak = e.attackAnim > 0.01 ? r1(e.attackAnim) : 0;
        const wt = e.wardTimer !== undefined ? Math.ceil(e.wardTimer) : -1;
        const sig = `${rx}|${rz}|${rr}|${hp}|${isMoving ? 1 : 0}|${ak}|${wt}`;
        const prevSig = this.netLastEntitySig.get(e.id);
        if (!isFull && prevSig === sig) continue;
        this.netLastEntitySig.set(e.id, sig);

        const snap: OnlineEntitySnap = {
          id: e.id,
          kind: e.kind,
          team: e.team,
          x: rx,
          z: rz,
          r: rr,
          hp,
          maxHp: e.maxHp,
          alive: true,
        };
        if (e.kind === 'creep') {
          snap.role = e.isSiegeCreep ? 'siege' : e.isRangedCreep || e.isRanged ? 'ranged' : 'melee';
          if ((e.fortifiedTimer ?? 0) > 0) snap.fortified = true;
        }
        if (e.ownerId && e.kind === 'courier') snap.ownerId = e.ownerId;
        if (e.campId) snap.campId = e.campId;
        const tierVal =
          e.neutralTier === 'roshan'
            ? 4
            : e.neutralTier === 'ancient'
              ? 3
              : e.neutralTier === 'large'
                ? 2
                : e.neutralTier === 'small'
                  ? 0
                  : e.tier;
        if (tierVal !== undefined) snap.tier = tierVal;
        if (e.wardKind) snap.wardKind = e.wardKind;
        if (wt >= 0) snap.wardTimer = wt;
        if (ak > 0) snap.atk = ak;
        if (isMoving) snap.isMoving = true;
        entities.push(snap);
      }
    }

    // Track vanished transient entities so delta packets stay accurate
    for (const prevId of Array.from(this.netLastEntitySig.keys())) {
      if (!seenIds.has(prevId)) {
        this.netLastEntitySig.delete(prevId);
        this.netLastHeroInvSig.delete(prevId);
        this.netLastHeroAbSig.delete(prevId);
        this.netLastHeroStaticSig.delete(prevId);
        this.netPendingRemoved.add(prevId);
      }
    }

    const removed = this.netPendingRemoved.size > 0 ? Array.from(this.netPendingRemoved) : undefined;
    if (this.netPendingRemoved.size > 0) {
      this.netPendingRemoved.clear();
    }

    const runesSig = this.runes.map((r) => r.id).join(',');
    const sendRunes = isFull || runesSig !== this.netLastRunesSig;
    this.netLastRunesSig = runesSig;
    const runes: OnlineRuneSnap[] | undefined = sendRunes
      ? this.runes.map((r) => ({
          id: r.id,
          type: r.type,
          spotIdx: r.spotIdx,
          x: r1(r.x),
          z: r1(r.z),
        }))
      : undefined;

    const floats = this.pendingNetFloats.splice(0, 16);
    const fx = this.pendingNetFx.splice(0, 16);
    const sfx = this.pendingNetSfx.splice(0, 24);

    return {
      matchTime: r1(this.matchTime),
      waveTimer: r1(this.waveTimer),
      runeTimer: r1(this.runeTimer),
      tomeStock: this.tomeStock,
      tomeRestockIn: this.tomeStock > 0 ? 0 : Math.max(0, Math.ceil(this.tomeNextRestockAt - this.matchTime)),
      isNight: this.isNight,
      phase: this.phase,
      winnerTeam: this.winnerTeam,
      radiantKills: this.radiantKills,
      direKills: this.direKills,
      radiantGlyphCd: Math.max(0, Math.ceil(this.glyphCooldownByTeam.radiant)),
      radiantGlyphActive: Math.max(0, r1(this.glyphActiveByTeam.radiant)),
      direGlyphCd: Math.max(0, Math.ceil(this.glyphCooldownByTeam.dire)),
      direGlyphActive: Math.max(0, r1(this.glyphActiveByTeam.dire)),
      announcement: this.announcement ? { ...this.announcement } : null,
      roshanPitIndex: this.roshanPitIndex,
      entities,
      isFull,
      removed,
      runes,
      floats: floats.length > 0 ? floats : undefined,
      fx: fx.length > 0 ? fx : undefined,
      sfx: sfx.length > 0 ? sfx : undefined,
    };
  }

  public applyOnlineSnapshot(snap: OnlineSnapshot) {
    if (this.onlineRole !== 'guest') return;
    this.matchTime = snap.matchTime;
    this.waveTimer = snap.waveTimer;
    this.runeTimer = snap.runeTimer;
    if (snap.tomeStock !== undefined) this.tomeStock = snap.tomeStock;
    if (snap.tomeRestockIn !== undefined) this.tomeNextRestockAt = this.matchTime + snap.tomeRestockIn;
    this.isNight = snap.isNight;
    this.radiantKills = snap.radiantKills;
    this.direKills = snap.direKills;
    if (snap.radiantGlyphCd !== undefined) this.glyphCooldownByTeam.radiant = snap.radiantGlyphCd;
    if (snap.radiantGlyphActive !== undefined) this.glyphActiveByTeam.radiant = snap.radiantGlyphActive;
    if (snap.direGlyphCd !== undefined) this.glyphCooldownByTeam.dire = snap.direGlyphCd;
    if (snap.direGlyphActive !== undefined) this.glyphActiveByTeam.dire = snap.direGlyphActive;
    if (snap.roshanPitIndex !== undefined) this.roshanPitIndex = snap.roshanPitIndex;
    if (snap.announcement) {
      this.announcement = { ...snap.announcement };
    } else if (!this.announcement || this.announcement.ttl <= 0) {
      this.announcement = null;
    }

    // Sync active river runes (immediately honoring fog of war)
    if (snap.runes) {
      const seenRunes = new Set<string>();
      for (const sr of snap.runes) {
        seenRunes.add(sr.id);
        if (!this.runes.some((r) => r.id === sr.id)) {
          const mesh = buildRuneModel(sr.type);
          const y = Math.max(-0.56, groundHeightAt(sr.x, sr.z)) + 0.25;
          mesh.position.set(sr.x, y, sr.z);
          mesh.visible = this.gameMode === 'demo' || this.isPointVisible(sr.x, sr.z);
          this.scene.add(mesh);
          this.runes.push({
            id: sr.id,
            type: sr.type,
            spotIdx: sr.spotIdx,
            x: sr.x,
            z: sr.z,
            mesh,
          });
        }
      }
      for (let i = this.runes.length - 1; i >= 0; i--) {
        if (!seenRunes.has(this.runes[i].id)) {
          this.scene.remove(this.runes[i].mesh);
          this.runes.splice(i, 1);
        }
      }
    }

    // Replay lightweight host FX and floating combat text on guest
    if (snap.floats && snap.floats.length > 0) {
      for (const fl of snap.floats) {
        if (this.floats.length > 60) this.floats.shift();
        this.floats.push({ ...fl, life: 1.0, maxLife: 1.0 });
      }
    }
    if (snap.fx && snap.fx.length > 0) {
      this.replayingNetFx = true;
      try {
        for (const ev of snap.fx) {
          if (ev.t === 'ring') {
            this.spawnRingFx(ev.x, ev.z, ev.r ?? 2.2, ev.color, ev.dur ?? 0.4);
          } else if (ev.t === 'burst') {
            this.spawnBurst(ev.x, ev.y, ev.z, ev.color, ev.cnt ?? 10, ev.spd ?? 6);
          } else if (ev.t === 'beam' && ev.x2 !== undefined && ev.y2 !== undefined && ev.z2 !== undefined) {
            this.spawnLightningBeam(ev.x, ev.y, ev.z, ev.x2, ev.y2, ev.z2, ev.color);
          } else if (ev.t === 'thickBeam' && ev.x2 !== undefined && ev.y2 !== undefined && ev.z2 !== undefined) {
            this.spawnThickBeam(ev.x, ev.y, ev.z, ev.x2, ev.y2, ev.z2, ev.r ?? 0.35, ev.color, ev.dur ?? 0.35);
          }
        }
      } finally {
        this.replayingNetFx = false;
      }
    }
    if (snap.sfx && snap.sfx.length > 0) {
      const me = this.getPlayer();
      const lx = this.camLocked && me ? me.x : this.camTarget.x;
      const lz = this.camLocked && me ? me.z : this.camTarget.z;
      for (const ev of snap.sfx) {
        if (ev.to && (!me || ev.to !== me.id)) continue;
        const isGlobal = ev.k === 'horn' || ev.k === 'heroKill' || ev.k === 'scepter' || Boolean(ev.to);
        if (isGlobal) {
          soundEngine.playEvent(ev.k, 1, ev.i ?? 1);
        } else {
          const dist = Math.hypot(ev.x - lx, ev.z - lz);
          if (dist <= 48) {
            const scale = Math.max(0.18, Math.min(1, 1 - dist / 52));
            soundEngine.playEvent(ev.k, scale, ev.i ?? 1);
          }
        }
      }
    }

    const seen = new Set<string>();
    for (const se of snap.entities) {
      seen.add(se.id);
      const sy = se.y ?? groundHeightAt(se.x, se.z);
      let ent = this.entities.get(se.id);
      const wasDead = ent ? !ent.alive : false;

      if (!ent) {
        if (se.kind === 'hero' && se.classId && (se.team === 'radiant' || se.team === 'dire')) {
          ent = this.createHeroEntity(se.classId, se.team, false, { x: se.x, z: se.z }, 'mid');
          this.entities.delete(ent.id);
          ent.id = se.id;
          ent.isRemotePlayer = true;
          ent.name = se.name ?? ent.name;
          if (se.isIllusion) {
            ent.isIllusion = true;
            if (se.isTempestDouble) ent.isTempestDouble = true;
            ent.ownerId = se.ownerId;
            ent.illTint = se.illTint;
            // Only tint illusions for allies; enemies must see them identically to the real hero!
            if (ent.team === this.getViewerTeam()) {
              this.applyIllusionTint(ent.model.root, se.illTint ?? 0x22d3ee);
            }
          }
          if (se.modelScale && Math.abs(se.modelScale - 1) > 0.01) {
            ent.modelScale = se.modelScale;
            ent.model.root.scale.setScalar(se.modelScale);
          }
          ent.model.root.visible = this.computeEntityVisibility(ent, se.x, se.z);
          this.entities.set(se.id, ent);
        } else if (se.kind === 'creep' && (se.team === 'radiant' || se.team === 'dire')) {
          const isRanged = se.role === 'ranged' || se.role === 'siege';
          const isSiege = se.role === 'siege';
          const model = buildCreepModel(
            se.team,
            isRanged,
            this.textures.contactShadow,
            'normal',
            se.role ?? 'melee',
          );
          model.root.position.set(se.x, sy, se.z);
          model.root.visible = this.computeEntityVisibility({ kind: 'creep', team: se.team, alive: true }, se.x, se.z);
          this.scene.add(model.root);
          ent = {
            id: se.id,
            kind: 'creep',
            team: se.team,
            name: 'Creep',
            x: se.x,
            y: sy,
            z: se.z,
            vx: 0,
            vz: 0,
            rotation: se.r,
            radius: CREEP_RADIUS,
            hp: se.hp,
            maxHp: se.maxHp,
            armor: 1,
            damage: 20,
            attackRange: isRanged ? 10 : 2.8,
            attackCooldown: 1,
            attackTimer: 0,
            isRanged,
            isRangedCreep: se.role === 'ranged',
            isSiegeCreep: isSiege,
            projectileSpeed: 28,
            moveSpeed: 5.5,
            alive: true,
            targetId: null,
            moveDest: null,
            attackMoveDest: null,
            stunTimer: 0,
            rootTimer: 0,
            slowTimer: 0,
            slowFactor: 1,
            hitFlash: 0,
            walkPhase: 0,
            attackAnim: 0,
            model,
          };
          this.entities.set(se.id, ent);
        } else if (se.kind === 'neutral') {
          const tierStr: NeutralCampTier =
            se.tier === 4
              ? 'roshan'
              : se.tier === 3
                ? 'ancient'
                : se.tier === 2
                  ? 'large'
                  : se.tier === 0
                    ? 'small'
                    : 'medium';
          const model = buildNeutralModel(tierStr, false, this.textures.contactShadow);
          if (tierStr === 'roshan') model.root.scale.setScalar(1.75);
          model.root.position.set(se.x, sy, se.z);
          model.root.visible = this.computeEntityVisibility({ kind: 'neutral', team: 'neutral', alive: true }, se.x, se.z);
          this.scene.add(model.root);
          ent = {
            id: se.id,
            kind: 'neutral',
            team: 'neutral',
            campId: se.campId,
            neutralTier: tierStr,
            name: tierStr === 'roshan' ? 'Рошан' : 'Neutral',
            x: se.x,
            y: sy,
            z: se.z,
            vx: 0,
            vz: 0,
            rotation: se.r,
            radius: 1.3,
            hp: se.hp,
            maxHp: se.maxHp,
            armor: 2,
            damage: 30,
            attackRange: 3,
            attackCooldown: 1.2,
            attackTimer: 0,
            isRanged: false,
            projectileSpeed: 0,
            moveSpeed: 4.5,
            alive: true,
            targetId: null,
            moveDest: null,
            attackMoveDest: null,
            stunTimer: 0,
            rootTimer: 0,
            slowTimer: 0,
            slowFactor: 1,
            hitFlash: 0,
            walkPhase: 0,
            attackAnim: 0,
            model,
          };
          this.entities.set(se.id, ent);
        } else if (se.kind === 'ward' && (se.team === 'radiant' || se.team === 'dire')) {
          const wk = se.wardKind ?? 'observer';
          const model = buildWardModel(wk, se.team);
          model.root.position.set(se.x, sy, se.z);
          model.root.visible = this.computeEntityVisibility({ kind: 'ward', team: se.team, alive: true }, se.x, se.z);
          this.scene.add(model.root);
          ent = {
            id: se.id,
            kind: 'ward',
            team: se.team,
            wardKind: wk,
            wardTimer: se.wardTimer ?? 360,
            name: wk === 'observer' ? 'Observer Ward' : 'Sentry Ward',
            x: se.x,
            y: sy,
            z: se.z,
            vx: 0,
            vz: 0,
            rotation: se.r,
            radius: 0.7,
            hp: se.hp,
            maxHp: se.maxHp,
            armor: 0,
            damage: 0,
            attackRange: 0,
            attackCooldown: 1,
            attackTimer: 0,
            isRanged: false,
            projectileSpeed: 0,
            moveSpeed: 0,
            alive: true,
            targetId: null,
            moveDest: null,
            attackMoveDest: null,
            stunTimer: 0,
            rootTimer: 0,
            slowTimer: 0,
            slowFactor: 1,
            hitFlash: 0,
            walkPhase: 0,
            attackAnim: 0,
            model,
          };
          this.entities.set(se.id, ent);
        } else if (se.kind === 'courier' && (se.team === 'radiant' || se.team === 'dire')) {
          const model = buildCourierModel(se.team, this.textures.contactShadow);
          model.root.position.set(se.x, sy, se.z);
          model.root.visible = this.computeEntityVisibility({ kind: 'courier', team: se.team, alive: true }, se.x, se.z);
          this.scene.add(model.root);
          ent = {
            id: se.id,
            kind: 'courier',
            team: se.team,
            name: se.team === 'radiant' ? 'Курьер Света' : 'Курьер Тьмы',
            x: se.x,
            y: sy,
            z: se.z,
            vx: 0,
            vz: 0,
            rotation: se.r,
            radius: 0.8,
            hp: se.hp,
            maxHp: se.maxHp,
            armor: 0,
            damage: 0,
            attackRange: 0,
            attackCooldown: 1,
            attackTimer: 0,
            isRanged: false,
            projectileSpeed: 0,
            moveSpeed: COURIER_SPEED,
            alive: true,
            targetId: null,
            moveDest: null,
            attackMoveDest: null,
            stunTimer: 0,
            rootTimer: 0,
            slowTimer: 0,
            slowFactor: 1,
            hitFlash: 0,
            walkPhase: 0,
            attackAnim: 0,
            model,
          };
          this.entities.set(se.id, ent);
        } else if (se.kind === 'spiderling' && (se.team === 'radiant' || se.team === 'dire')) {
          const model = buildSpiderlingModel(se.team, this.textures.contactShadow);
          model.root.position.set(se.x, sy, se.z);
          model.root.visible = this.computeEntityVisibility({ kind: 'spiderling', team: se.team, alive: true }, se.x, se.z);
          this.scene.add(model.root);
          ent = {
            id: se.id,
            kind: 'spiderling',
            team: se.team,
            name: 'Паучок',
            x: se.x,
            y: sy,
            z: se.z,
            vx: 0,
            vz: 0,
            rotation: se.r,
            radius: 0.55,
            hp: se.hp,
            maxHp: se.maxHp,
            armor: 0,
            damage: 18,
            attackRange: 2.0,
            attackCooldown: 1.0,
            attackTimer: 0,
            isRanged: false,
            projectileSpeed: 0,
            moveSpeed: 7.4,
            alive: true,
            targetId: null,
            moveDest: null,
            attackMoveDest: null,
            stunTimer: 0,
            rootTimer: 0,
            slowTimer: 0,
            slowFactor: 1,
            hitFlash: 0,
            walkPhase: 0,
            attackAnim: 0,
            model,
          };
          this.entities.set(se.id, ent);
        }
      }

      if (!ent) continue;

      this.netTargets.set(se.id, { x: se.x, y: sy, z: se.z, r: se.r, isMoving: Boolean(se.isMoving) });
      // Snap immediately on respawn or long-range teleport/blink so units don't slide across the map
      if ((wasDead && se.alive) || Math.hypot(ent.x - se.x, ent.z - se.z) > 14) {
        ent.x = se.x;
        ent.y = sy;
        ent.z = se.z;
        ent.rotation = se.r;
        ent.vx = 0;
        ent.vz = 0;
        ent.model.root.position.set(se.x, sy, se.z);
        ent.model.root.rotation.y = se.r;
      }

      ent.hp = se.hp;
      ent.maxHp = se.maxHp;
      ent.alive = se.alive;
      if (se.tier === 1 || se.tier === 2 || se.tier === 3 || se.tier === 4) ent.tier = se.tier;
      if (se.campId !== undefined) ent.campId = se.campId;
      if (se.wardTimer !== undefined) ent.wardTimer = se.wardTimer;
      if (se.walk !== undefined) ent.walkPhase = se.walk;
      if (se.atk !== undefined) ent.attackAnim = se.atk;
      // Always honor fog of war & true sight so creatures never strobe on incoming snapshots
      ent.model.root.visible = this.computeEntityVisibility(ent, se.x, se.z);

      if (se.kind === 'hero') {
        if (se.name) ent.name = se.name;
        ent.mana = se.mana ?? ent.mana;
        ent.maxMana = se.maxMana ?? ent.maxMana;
        ent.level = se.lvl ?? ent.level;
        ent.xp = se.xp ?? ent.xp;
        ent.gold = se.gold ?? ent.gold;
        ent.kills = se.kills ?? ent.kills;
        ent.deaths = se.deaths ?? ent.deaths;
        ent.assists = se.assists ?? ent.assists;
        ent.cs = se.cs ?? ent.cs;
        ent.respawnTimer = se.respawn ?? 0;
        ent.skillPoints = se.skillPts ?? 0;
        if (se.abLvl) ent.abilityLevels = se.abLvl;
        ent.abilityCooldowns = se.abCd ?? [0, 0, 0, 0];
        ent.attributeBonusLevel = se.attrLvl ?? 0;
        ent.shield = se.shield ?? 0;
        ent.stunTimer = se.stun ?? 0;
        ent.rootTimer = se.root ?? 0;
        ent.hexTimer = se.hex ?? 0;
        ent.blindTimer = se.blind ?? 0;
        ent.silencedTimer = se.sil ?? 0;
        ent.rearmTimer = se.rearm ?? 0;
        ent.tpTimer = se.tp ?? 0;
        ent.magicBreakerTimer = se.bkb ?? 0;
        ent.etherealTimer = se.eth ?? 0;
        ent.soulEaterTimer = se.soul ?? 0;
        ent.hasteTimer = se.haste ?? 0;
        ent.damageBuffTimer = se.dd ?? 0;
        ent.regenBuffTimer = se.regen ?? 0;
        ent.bottleRegenTimer = se.bottle ?? 0;
        ent.salveTimer = se.salve ?? 0;
        ent.klyarikTimer = se.klyarik ?? 0;
        ent.tangoBuffTimer = se.tango ?? 0;
        ent.atkSpeedBuffTimer = se.atkSpd ?? 0;
        ent.guardianAngelTimer = se.ga ?? 0;
        ent.momTimer = se.mom ?? 0;
        ent.satanicTimer = se.sat ?? 0;
        ent.staticChargeTimer = se.stat ?? 0;
        ent.blurTimer = se.blur ?? 0;
        ent.precisionAuraTimer = se.prec ?? 0;
        ent.focusFireTimer = se.ff ?? 0;
        ent.disarmTimer = se.disarm ?? 0;
        ent.armorDebuff = se.armDeb ?? 0;
        ent.armorDebuffTimer = se.armDebT ?? 0;
        ent.smokeTimer = se.smoked ? 1 : 0;
        if (se.streak !== undefined) ent.streak = se.streak;
        if (se.bbCd !== undefined) ent.buybackCooldown = se.bbCd;
        if (ent.model.shieldDome) {
          ent.model.shieldDome.visible =
            ent.model.root.visible &&
            ((ent.shield ?? 0) > 0 || (ent.magicBreakerTimer ?? 0) > 0 || (ent.guardianAngelTimer ?? 0) > 0);
        }
        if (se.inv) {
          ent.inventory = se.inv;
          this.syncLegacyItemsArray(ent);
        }
        if (se.dmg !== undefined) ent.damage = se.dmg;
        if (se.arm !== undefined) ent.armor = se.arm;
        if (se.spd !== undefined) ent.moveSpeed = se.spd;
        if (se.atkCd !== undefined) ent.attackCooldown = se.atkCd;
        if (se.str !== undefined) ent.str = se.str;
        if (se.agi !== undefined) ent.agi = se.agi;
        if (se.int !== undefined) ent.int = se.int;
        if (se.hpRegen !== undefined) ent.hpRegen = se.hpRegen;
        if (se.mpRegen !== undefined) ent.manaRegen = se.mpRegen;
        ent.isIllusion = Boolean(se.isIllusion);
        if (se.isTempestDouble !== undefined) ent.isTempestDouble = Boolean(se.isTempestDouble);
        if (se.ownerId !== undefined) ent.ownerId = se.ownerId;
        if (se.modelScale !== undefined) ent.modelScale = se.modelScale;
        else if (ent.modelScale !== undefined && Math.abs(ent.modelScale - 1) > 0.01) ent.modelScale = 1;
        const targetScale = (ent.hexTimer ?? 0) > 0 ? 0.56 : (ent.modelScale ?? 1);
        if (Math.abs(ent.model.root.scale.x - targetScale) > 0.01) {
          ent.model.root.scale.setScalar(targetScale);
        }
        if (se.castT && se.castT > 0 && se.castMax && se.castAb) {
          const CAST_META: Record<string, { label: string; color: string }> = {
            laser: { label: 'Ионный Луч', color: '#38bdf8' },
            march: { label: 'Марш Механизмов', color: '#fbbf24' },
            toss: { label: 'Бросок', color: '#a8a29e' },
            spawn_spiderlings: { label: 'Выводок Пауков', color: '#a855f7' },
            spin_web: { label: 'Паутина', color: '#cbd5e1' },
            sprout: { label: 'Поросль', color: '#4ade80' },
            furion_tp: { label: 'Телепортация', color: '#22c55e' },
            natures_call: { label: 'Зов Природы', color: '#16a34a' },
            wrath_of_nature: { label: 'Гнев Природы', color: '#86efac' },
            electric_vortex: { label: 'Электровихрь', color: '#38bdf8' },
            fire_remnant: { label: 'Огненная Копия', color: '#f97316' },
            boulder_smash: { label: 'Boulder Smash', color: '#34d399' },
            rolling_boulder: { label: 'Rolling Boulder', color: '#10b981' },
            geomagnetic_grip: { label: 'Geomagnetic Grip', color: '#6ee7b7' },
            magnetize: { label: 'Magnetize', color: '#059669' },
            shadowraze_near: { label: 'Shadowraze (ближн.)', color: '#f43f5e' },
            shadowraze_medium: { label: 'Shadowraze (средн.)', color: '#f43f5e' },
            shadowraze_far: { label: 'Shadowraze (дальн.)', color: '#f43f5e' },
            requiem_of_souls: { label: 'Реквием Душ', color: '#e11d48' },
          };
          const meta = CAST_META[se.castAb];
          ent.pendingCast = {
            idx: -1,
            abId: se.castAb,
            name: meta?.label ?? se.castAb,
            targetPt: { x: se.x, z: se.z },
            timer: se.castT,
            duration: se.castMax,
            color: meta?.color ?? '#e2e8f0',
          };
        } else if (!ent.pendingCast || ent.pendingCast.timer <= 0.08) {
          ent.pendingCast = null;
        }
      }
    }

    // Remove explicitly vanished transient entities on delta ticks
    if (snap.removed && snap.removed.length > 0) {
      for (const remId of snap.removed) {
        const remEnt = this.entities.get(remId);
        if (remEnt && (remEnt.kind === 'creep' || remEnt.kind === 'neutral' || remEnt.kind === 'ward' || remEnt.kind === 'courier' || remEnt.kind === 'spiderling' || remEnt.isIllusion)) {
          this.scene.remove(remEnt.model.root);
          this.entities.delete(remId);
          this.netTargets.delete(remId);
        }
      }
    }

    // Full keyframe reconciliation removes any stale transient entities (handles dropped packets safely)
    if (snap.isFull !== false) {
      for (const [id, ent] of this.entities.entries()) {
        if ((ent.kind === 'creep' || ent.kind === 'neutral' || ent.kind === 'ward' || ent.kind === 'courier' || ent.kind === 'spiderling' || ent.isIllusion) && !seen.has(id)) {
          this.scene.remove(ent.model.root);
          this.entities.delete(id);
          this.netTargets.delete(id);
        }
      }
    }

    if ((snap.phase === 'victory' || snap.phase === 'defeat') && this.phase === 'playing') {
      const myTeam = this.getViewerTeam();
      const winnerTeam: Team = snap.winnerTeam ?? (snap.phase === 'victory' ? 'radiant' : 'dire');
      this.winnerTeam = winnerTeam;
      const didWin = winnerTeam === myTeam;
      this.phase = didWin ? 'victory' : 'defeat';
      soundEngine.playEndFanfare(didWin);
      this.emitHud();
    }
  }

  public returnToTitle() {
    if (this.pendingStartVoiceTimeout !== null) {
      clearTimeout(this.pendingStartVoiceTimeout);
      this.pendingStartVoiceTimeout = null;
    }
    this.onlineRole = 'none';
    this.onlinePlayerEntityMap.clear();
    this.netTargets.clear();
    this.netLastEntitySig.clear();
    this.netLastHeroInvSig.clear();
    this.netLastHeroAbSig.clear();
    this.netLastHeroStaticSig.clear();
    this.netPendingRemoved.clear();
    this.netLastRunesSig = '';
    this.netTickSeq = 0;
    this.netForceFull = true;
    this.pendingNetSfx = [];
    voiceEngine.clear();
    this.phase = 'title';
    if (this.fogMesh) this.fogMesh.visible = false;
    this.spawnPreviewWorld(this.selectedClass);
    this.emitHud();
  }

  public toggleMute() {
    soundEngine.setMuted(!soundEngine.isMuted());
    voiceEngine.setMuted(soundEngine.isMuted());
    this.emitHud();
  }

  public toggleCameraLock() {
    this.camLocked = !this.camLocked;
    if (this.camLocked) {
      const p = this.getPlayer();
      if (p) {
        this.camDesiredTarget.set(p.x, 0, p.z);
      }
    }
    this.emitHud();
  }

  public centerCameraOnHero() {
    const p = this.getPlayer();
    if (p) {
      this.camDesiredTarget.set(p.x, 0, p.z);
    }
  }

  public triggerAbilityFromUi(idx: number) {
    if (this.phase !== 'playing') return;
    const p = this.getActivePlayerHero();
    if (!p || !p.alive || !p.classId) return;
    if ((p.hexTimer ?? 0) > 0 || (p.silencedTimer ?? 0) > 0 || (p.rearmTimer ?? 0) > 0) return;
    const cfg = HERO_CLASSES[p.classId];
    const ab = cfg.abilities[idx];
    if (!ab || ab.isPassive) return;
    const lvl = p.abilityLevels?.[idx] ?? 0;
    if (lvl === 0) return;
    const manaCost = ab.manaCost;
    if ((p.abilityCooldowns?.[idx] ?? 0) > 0) return;
    if ((p.mana ?? 0) < manaCost) return;

    if (ab.targetType === 'self') {
      if (this.onlineRole === 'guest') {
        this.netSendInput?.({
          kind: 'cast',
          idx,
          x: p.x,
          z: p.z,
          ...(p.isTempestDouble ? { casterId: p.id } : {}),
        });
      } else {
        this.castAbility(p, idx, { x: p.x, z: p.z });
      }
    } else {
      this.pendingAbilityKey = ab.key;
      this.pendingAttackMove = false;
      this.pendingItemSlot = null;
      this.emitHud();
    }
  }

  public levelUpAbility(idx: number) {
    const p = this.getPlayer();
    if (!p || !p.classId || (p.skillPoints ?? 0) <= 0) return;
    const ab = HERO_CLASSES[p.classId].abilities[idx];
    const cur = p.abilityLevels![idx];
    if (!canLevelUpHeroSkill(p.level ?? 1, idx, cur, ab.maxLevel, p.skillPoints ?? 0)) return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'levelUpAbility', idx });
      soundEngine.playCoin();
      return;
    }
    p.abilityLevels![idx] = cur + 1;
    p.skillPoints = (p.skillPoints ?? 1) - 1;
    this.onAbilityLeveledUp(p, idx, cur);
    soundEngine.playCoin();
    this.emitHud();
  }

  private maxWebChargesForLevel(lvl: number): number {
    return lvl > 0 ? 3 + (lvl - 1) * 2 : 0; // L1: 3, L2: 5, L3: 7, L4: 9
  }

  private onAbilityLeveledUp(h: Entity, idx: number, prevLvl: number) {
    if (!h.classId || !h.abilityLevels) return;
    const ab = HERO_CLASSES[h.classId].abilities[idx];
    if (!ab) return;
    const newLvl = h.abilityLevels[idx];
    if (newLvl <= prevLvl) return;
    if (ab.id === 'grow' && h.classId === 'tiny') {
      this.recalcHeroStats(h);
      this.emitSfx('impact', h.x, h.z, { intensity: 1.2 });
      const scalePct = Math.round((h.modelScale ?? 1) * 100);
      this.spawnShockwaveDome(h.x, h.z, 3.8 + newLvl * 0.9, 0xa8a29e, 0.52);
      this.spawnRuneRing(h.x, h.z, 3.4 + newLvl * 0.8, 0xcbd5e1, 0.65);
      this.spawnBurst(h.x, h.y + 1.0, h.z, 0x94a3b8, 20, 8.5);
      if (h.isPlayer) {
        this.screenShake = Math.max(this.screenShake, 0.24);
        this.addFloat(h.x, h.y + 3.8 + newLvl * 0.4, h.z, `РОСТ Ур.${newLvl}! (${scalePct}%)`, '#e2e8f0', 16);
      }
      return;
    }
    if (ab.id !== 'spin_web') return;
    const maxCh = this.maxWebChargesForLevel(newLvl);
    const added = prevLvl === 0 ? maxCh : (newLvl - prevLvl) * 2;
    h.webMaxCharges = maxCh;
    h.webCharges = Math.min(maxCh, (h.webCharges ?? 0) + added);
    h.webChargeCooldown = 20 * (1 - (h.cooldownReduction ?? 0));
    if (h.webCharges < maxCh && !(h.webChargeTimer && h.webChargeTimer > 0)) {
      h.webChargeTimer = h.webChargeCooldown;
    }
    if (h.isPlayer) {
      this.addFloat(h.x, h.y + 3.2, h.z, `Паутина: +${added} зарядов (${h.webCharges}/${maxCh})`, '#e2e8f0', 12);
    }
  }

  public levelUpAttributeBonus() {
    const p = this.getPlayer();
    if (!p || (p.skillPoints ?? 0) <= 0) return;
    const cur = p.attributeBonusLevel ?? 0;
    if (cur >= MAX_ATTRIBUTE_BONUS_LEVEL) return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'levelUpAttr' });
      soundEngine.playCoin();
      return;
    }
    p.attributeBonusLevel = cur + 1;
    p.skillPoints = (p.skillPoints ?? 1) - 1;
    this.recalcHeroStats(p);
    p.hp = Math.min(p.maxHp, p.hp + 38);
    p.mana = Math.min(p.maxMana!, p.mana! + 26);
    soundEngine.playCoin();
    this.addFloat(p.x, p.y + 3.0, p.z, '+2 All Stats', '#facc15', 13);
    this.emitHud();
  }

  private isNearShop(h: Entity | undefined): boolean {
    if (!h) return false;
    const f = h.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
    if (Math.hypot(h.x - f.x, h.z - f.z) <= SHOP_BUY_RADIUS + 4) return true;
    for (const sh of SHOP_BLUEPRINTS) {
      if (Math.hypot(h.x - sh.pos.x, h.z - sh.pos.z) <= SHOP_BUY_RADIUS) return true;
    }
    return false;
  }

  public getBuildsInto(itemId: string): string[] {
    return ITEMS.filter((it) => it.components && it.components.includes(itemId)).map((it) => it.id);
  }

  private getPrimaryTreadsAttr(h: Entity): 'str' | 'agi' | 'int' {
    return h.primaryAttribute === 'Intelligence'
      ? 'int'
      : h.primaryAttribute === 'Agility'
        ? 'agi'
        : 'str';
  }

  /**
   * Collect owned component slots strictly within a single storage array
   * (never mixing inventory + stash + courier!).
   */
  private collectOwnedComponentSlotsInArray(
    arr: (InventorySlot | null)[],
    itemId: string,
    used: Set<number>,
  ): { discount: number; slots: number[] } {
    const res = this.collectOwnedComponentSlotsAcross(arr, [], itemId, used, new Set<number>(), false);
    return { discount: res.discount, slots: res.invSlots };
  }

  /**
   * Collect owned component slots across inventory (and optionally stash when near shop).
   */
  private collectOwnedComponentSlotsAcross(
    inv: (InventorySlot | null)[],
    stash: (InventorySlot | null)[],
    itemId: string,
    usedInv: Set<number>,
    usedStash: Set<number>,
    allowCrossZone: boolean,
  ): { discount: number; invSlots: number[]; stashSlots: number[] } {
    const item = ITEMS_BY_ID[itemId];
    const invSlots: number[] = [];
    const stashSlots: number[] = [];
    if (!item || !item.components || item.components.length === 0) {
      return { discount: 0, invSlots, stashSlots };
    }
    let discount = 0;
    for (const compId of item.components) {
      const invIdx = inv.findIndex((s, i) => s && s.itemId === compId && !usedInv.has(i));
      if (invIdx !== -1) {
        usedInv.add(invIdx);
        invSlots.push(invIdx);
        discount += ITEMS_BY_ID[compId]?.cost ?? 0;
        continue;
      }
      if (allowCrossZone) {
        const stIdx = stash.findIndex((s, i) => s && s.itemId === compId && !usedStash.has(i));
        if (stIdx !== -1) {
          usedStash.add(stIdx);
          stashSlots.push(stIdx);
          discount += ITEMS_BY_ID[compId]?.cost ?? 0;
          continue;
        }
      }
      const sub = this.collectOwnedComponentSlotsAcross(inv, stash, compId, usedInv, usedStash, allowCrossZone);
      if (sub.discount > 0) {
        discount += sub.discount;
        invSlots.push(...sub.invSlots);
        stashSlots.push(...sub.stashSlots);
      }
    }
    return { discount, invSlots, stashSlots };
  }

  /**
   * Automatically combines any zero-recipe-cost item whose direct components are ALL present
   * inside the given single container (inventory, stash, or courierItems).
   */
  private tryAutoCombineInArray(
    owner: Entity | undefined,
    arr: (InventorySlot | null)[],
    zone: 'inventory' | 'stash' | 'courier',
  ): boolean {
    if (!owner) return false;
    let combinedAny = false;
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of ITEMS) {
        if (!item.components || item.components.length === 0) continue;
        if ((item.recipeCost ?? 0) > 0) continue;
        const used = new Set<number>();
        let allFound = true;
        const matchedIndices: number[] = [];
        for (const compId of item.components) {
          const idx = arr.findIndex((s, i) => s && s.itemId === compId && !used.has(i));
          if (idx === -1) {
            allFound = false;
            break;
          }
          used.add(idx);
          matchedIndices.push(idx);
        }
        if (!allFound || matchedIndices.length === 0) continue;

        let carryCharges = item.charges ?? item.bonuses.bloodstoneCharges;
        let carryCd = this.getGlobalItemCooldown(owner, item.id);
        let targetIdx = matchedIndices[0];
        for (const idx of matchedIndices) {
          const compSlot = arr[idx];
          if (!compSlot) continue;
          if (this.itemCooldownKey(compSlot.itemId) === this.itemCooldownKey(item.id)) {
            carryCd = Math.max(carryCd, compSlot.cooldownLeft);
          }
          if (item.id === 'magic_wand' && compSlot.itemId === 'stick') {
            carryCharges = Math.min(20, compSlot.charges ?? 0);
          }
          if ((item.id === 'hunters_horn' || item.id === 'dark_urn') && compSlot.itemId === 'urn_of_shadows') {
            carryCharges = Math.min(20, Math.max(item.charges ?? 2, compSlot.charges ?? 0));
          }
          arr[idx] = null;
        }
        const baseCd = item.active?.cooldown ?? 0;
        arr[targetIdx] = {
          itemId: item.id,
          charges: carryCharges,
          cooldownLeft: carryCd,
          cooldownTotal: Math.max(baseCd, carryCd),
          storedRune: null,
          storedRuneTimer: 0,
          boughtAt: this.matchTime,
          ...(item.id === 'power_treads' ? { treadsAttr: this.getPrimaryTreadsAttr(owner) } : {}),
        };
        if (carryCd > 0) {
          if (!owner.itemCooldowns) owner.itemCooldowns = {};
          owner.itemCooldowns[this.itemCooldownKey(item.id)] = carryCd;
        }
        if (zone === 'inventory') {
          this.syncLegacyItemsArray(owner);
          this.recalcHeroStats(owner);
          if (item.bonuses.str) owner.hp = Math.min(owner.maxHp, owner.hp + item.bonuses.str * 19);
          if (item.bonuses.int) owner.mana = Math.min((owner.maxMana ?? 0) + (owner.soulEaterBonusMana ?? 0), (owner.mana ?? 0) + item.bonuses.int * 13);
        }
        if (owner.isPlayer) {
          const whereLabel = zone === 'courier' ? ' (в курьере)' : zone === 'stash' ? ' (в тайнике)' : '';
          soundEngine.playCoin();
          if (item.id === 'zhroliks_scepter') {
            this.emitSfx('scepter', owner.x, owner.z, { global: true });
            this.spawnSkyPillar(owner.x, owner.z, 1.5, 16, 0x22d3ee, 0.85);
            this.spawnRuneRing(owner.x, owner.z, 4.4, 0xfacc15, 0.9);
          }
          this.addFloat(owner.x, owner.y + 3.5, owner.z, `Собран: ${item.name}${whereLabel}!`, '#4ade80', 13);
        }
        combinedAny = true;
        changed = true;
        break;
      }
    }
    return combinedAny;
  }

  private getEffectiveItemCostForEntity(
    h: Entity | undefined,
    itemId: string,
  ): { total: number; ownedSlots: number[]; ownedStashSlots: number[]; combineZone?: 'inventory' | 'stash' | 'cross' } {
    const item = ITEMS_BY_ID[itemId];
    if (!item || !h || !item.components || item.components.length === 0) {
      return { total: item?.cost ?? 0, ownedSlots: [], ownedStashSlots: [] };
    }
    const nearShop = !h.isPlayer || this.isNearShop(h) || this.gameMode === 'demo';
    const inv = h.inventory ?? [];
    const stash = h.stash ?? [];

    // Near shop (or demo/bots): smart cross-zone combine across BOTH inventory + stash!
    if (nearShop) {
      const cross = this.collectOwnedComponentSlotsAcross(inv, stash, itemId, new Set<number>(), new Set<number>(), true);
      if (cross.discount > 0) {
        return {
          total: Math.max(0, item.cost - cross.discount),
          ownedSlots: cross.invSlots,
          ownedStashSlots: cross.stashSlots,
          combineZone: cross.invSlots.length > 0 && cross.stashSlots.length > 0 ? 'cross' : cross.invSlots.length > 0 ? 'inventory' : 'stash',
        };
      }
      return { total: item.cost, ownedSlots: [], ownedStashSlots: [] };
    }

    // Away from shop: NEVER charge full price when components are already in inventory OR stash!
    // Upgrades cleanly within whichever single zone holds the bigger component discount (ties favor inventory).
    const invRes = this.collectOwnedComponentSlotsInArray(inv, itemId, new Set<number>());
    const stashRes = this.collectOwnedComponentSlotsInArray(stash, itemId, new Set<number>());
    if (invRes.discount > 0 && invRes.discount >= stashRes.discount) {
      return {
        total: Math.max(0, item.cost - invRes.discount),
        ownedSlots: invRes.slots,
        ownedStashSlots: [],
        combineZone: 'inventory',
      };
    }
    if (stashRes.discount > 0) {
      return {
        total: Math.max(0, item.cost - stashRes.discount),
        ownedSlots: [],
        ownedStashSlots: stashRes.slots,
        combineZone: 'stash',
      };
    }
    return { total: item.cost, ownedSlots: [], ownedStashSlots: [] };
  }

  private getSelectedDemoEnemyHero(): Entity | null {
    if (this.gameMode !== 'demo' || this.demoEnemyAi) return null;
    for (const sid of this.selectedUnitIds) {
      const ent = this.entities.get(sid);
      if (ent && ent.alive && ent.kind === 'hero' && !ent.isPlayer && !ent.isIllusion && ent.team !== (this.getPlayer()?.team ?? 'radiant')) {
        return ent;
      }
    }
    return null;
  }

  public getEffectiveItemCost(itemId: string): { total: number; ownedSlots: number[]; ownedStashSlots: number[] } {
    const shopTarget = this.getSelectedDemoEnemyHero() ?? this.getPlayer();
    const res = this.getEffectiveItemCostForEntity(shopTarget, itemId);
    return { total: res.total, ownedSlots: res.ownedSlots, ownedStashSlots: res.ownedStashSlots };
  }

  private buyItemForEntity(h: Entity, itemId: string, silent = false): boolean {
    if (!h.inventory) return false;
    if (!h.stash) h.stash = [null, null, null, null, null, null];
    const item = ITEMS_BY_ID[itemId];
    if (!item) return false;

    if (itemId === 'tome_of_knowledge' && this.gameMode !== 'demo' && this.tomeStock <= 0) {
      if (!silent && h.isPlayer) {
        const wait = Math.max(1, Math.ceil(this.tomeNextRestockAt - this.matchTime));
        const m = Math.floor(wait / 60);
        const s = wait % 60;
        this.addFloat(h.x, h.y + 3.2, h.z, `Книга знаний появится через ${m}:${String(s).padStart(2, '0')}`, '#c084fc', 12);
      }
      return false;
    }

    const eff = this.getEffectiveItemCostForEntity(h, itemId);
    const total = eff.total;
    const ownedSlots = eff.ownedSlots;
    const ownedStashSlots = eff.ownedStashSlots;
    if ((h.gold ?? 0) < total) {
      if (!silent && h.isPlayer) {
        this.addFloat(h.x, h.y + 3.2, h.z, `Не хватает ${total - Math.floor(h.gold ?? 0)} золота`, '#f87171', 12);
      }
      return false;
    }

    const nearShop = !h.isPlayer || this.isNearShop(h) || this.gameMode === 'demo';

    // Auto-stack Observer wards, Sentry wards & TP scrolls into an existing slot up to maxCharges
    if (itemId === 'observer_ward' || itemId === 'sentry_ward' || itemId === 'tp_scroll') {
      const targetArr = nearShop ? h.inventory : h.stash;
      const existingIdx = targetArr.findIndex((s) => s && s.itemId === itemId);
      if (existingIdx !== -1) {
        const slot = targetArr[existingIdx]!;
        const cap = item.maxCharges ?? (itemId === 'tp_scroll' ? 3 : 6);
        if ((slot.charges ?? 0) >= cap) {
          if (!silent && h.isPlayer) {
            const label = itemId === 'tp_scroll' ? 'свитков ТП' : 'вардов';
            this.addFloat(h.x, h.y + 3.2, h.z, `Макс. ${cap} ${label} в слоте`, '#fde047', 12);
          }
          return false;
        }
        h.gold! -= total;
        slot.charges = Math.min(cap, (slot.charges ?? 0) + (item.charges ?? 1));
        slot.boughtAt = this.matchTime;
        const globalCd = this.getGlobalItemCooldown(h, itemId);
        if (globalCd > slot.cooldownLeft) {
          slot.cooldownLeft = globalCd;
          slot.cooldownTotal = Math.max(slot.cooldownTotal, item.active?.cooldown ?? globalCd);
        }
        if (!silent && h.isPlayer) {
          soundEngine.playCoin();
          const where = nearShop ? '' : ` (в тайник · ${this.keybinds.courierDeliver})`;
          this.addFloat(h.x, h.y + 3.2, h.z, `+1 ${item.name} (${slot.charges})${where}`, item.color, 13);
          this.emitHud();
        }
        return true;
      }
    }

    // Decide destination:
    // - cross / inventory combine -> ALWAYS place upgraded item into inventory (even in lane for inventory-only recipes like Wraith Band!)
    // - stash combine -> place into stash
    // - fresh item -> inventory if near shop & space, else stash
    const useInventory =
      eff.combineZone === 'inventory' || eff.combineZone === 'cross'
        ? true
        : eff.combineZone === 'stash'
          ? false
          : nearShop && h.inventory.some((s) => s === null);

    const emptyInv = h.inventory.findIndex((s) => s === null);
    const emptyStash = h.stash.findIndex((s) => s === null);

    if (useInventory && emptyInv === -1 && ownedSlots.length === 0) {
      if (emptyStash === -1) {
        if (!silent && h.isPlayer) {
          this.addFloat(h.x, h.y + 3.2, h.z, 'Инвентарь и тайник полны!', '#f87171', 12);
        }
        return false;
      }
    }
    if (!useInventory && emptyStash === -1 && ownedStashSlots.length === 0) {
      if (!silent && h.isPlayer) {
        this.addFloat(h.x, h.y + 3.2, h.z, 'Инвентарь и тайник полны!', '#f87171', 12);
      }
      return false;
    }

    h.gold! -= total;
    if (itemId === 'tome_of_knowledge' && this.gameMode !== 'demo') {
      this.tomeStock = Math.max(0, this.tomeStock - 1);
    }
    let carryCharges = item.charges ?? item.bonuses.bloodstoneCharges;
    let targetInvIdx = -1;
    let targetStashIdx = -1;

    let carryCd = this.getGlobalItemCooldown(h, itemId);
    // Consume matched inventory components
    for (const sIdx of ownedSlots) {
      const compSlot = h.inventory[sIdx];
      if (!compSlot) continue;
      if (this.itemCooldownKey(compSlot.itemId) === this.itemCooldownKey(itemId)) {
        carryCd = Math.max(carryCd, compSlot.cooldownLeft);
      }
      if (itemId === 'magic_wand' && compSlot.itemId === 'stick') {
        carryCharges = Math.min(20, compSlot.charges ?? 0);
      }
      if ((itemId === 'hunters_horn' || itemId === 'dark_urn') && compSlot.itemId === 'urn_of_shadows') {
        carryCharges = Math.min(20, Math.max(item.charges ?? 2, compSlot.charges ?? 0));
      }
      if (targetInvIdx === -1) targetInvIdx = sIdx;
      h.inventory[sIdx] = null;
    }
    // Consume matched stash components (either stash-only combine OR cross-zone combine near shop)
    for (const sIdx of ownedStashSlots) {
      const compSlot = h.stash[sIdx];
      if (!compSlot) continue;
      if (this.itemCooldownKey(compSlot.itemId) === this.itemCooldownKey(itemId)) {
        carryCd = Math.max(carryCd, compSlot.cooldownLeft);
      }
      if (itemId === 'magic_wand' && compSlot.itemId === 'stick') {
        carryCharges = Math.min(20, compSlot.charges ?? 0);
      }
      if ((itemId === 'hunters_horn' || itemId === 'dark_urn') && compSlot.itemId === 'urn_of_shadows') {
        carryCharges = Math.min(20, Math.max(item.charges ?? 2, compSlot.charges ?? 0));
      }
      if (targetStashIdx === -1) targetStashIdx = sIdx;
      h.stash[sIdx] = null;
    }

    const baseCd = item.active?.cooldown ?? 0;
    const newSlot: InventorySlot = {
      itemId,
      charges: carryCharges,
      cooldownLeft: carryCd,
      cooldownTotal: Math.max(baseCd, carryCd),
      storedRune: null,
      storedRuneTimer: 0,
      boughtAt: this.matchTime,
      ...(itemId === 'power_treads' ? { treadsAttr: this.getPrimaryTreadsAttr(h) } : {}),
    };
    if (carryCd > 0) {
      if (!h.itemCooldowns) h.itemCooldowns = {};
      h.itemCooldowns[this.itemCooldownKey(itemId)] = carryCd;
    }

    if (useInventory) {
      const slotIdx = targetInvIdx !== -1 ? targetInvIdx : emptyInv !== -1 ? emptyInv : h.inventory.findIndex((s) => s === null);
      if (slotIdx !== -1) h.inventory[slotIdx] = newSlot;
      else h.stash[h.stash.findIndex((s) => s === null)] = newSlot;
    } else {
      const stIdx = targetStashIdx !== -1 ? targetStashIdx : h.stash.findIndex((s) => s === null);
      h.stash[stIdx] = newSlot;
    }

    // Auto-combine within inventory & stash (and cross-zone zero-recipe combine when near shop!)
    this.tryAutoCombineInArray(h, h.inventory, 'inventory');
    this.tryAutoCombineInArray(h, h.stash, 'stash');
    if (nearShop) {
      for (const zItem of ITEMS) {
        if (!zItem.components || zItem.components.length === 0 || (zItem.recipeCost ?? 0) > 0) continue;
        const usedI = new Set<number>();
        const usedS = new Set<number>();
        const invMatched: number[] = [];
        const stMatched: number[] = [];
        let ok = true;
        for (const cid of zItem.components) {
          const ii = h.inventory.findIndex((s, i) => s && s.itemId === cid && !usedI.has(i));
          if (ii !== -1) {
            usedI.add(ii);
            invMatched.push(ii);
            continue;
          }
          const si = h.stash.findIndex((s, i) => s && s.itemId === cid && !usedS.has(i));
          if (si !== -1) {
            usedS.add(si);
            stMatched.push(si);
            continue;
          }
          ok = false;
          break;
        }
        if (ok && invMatched.length > 0 && stMatched.length > 0) {
          const destIdx = invMatched[0];
          for (const ii of invMatched) h.inventory[ii] = null;
          for (const si of stMatched) h.stash[si] = null;
          h.inventory[destIdx] = {
            itemId: zItem.id,
            charges: zItem.charges ?? zItem.bonuses.bloodstoneCharges,
            cooldownLeft: this.getGlobalItemCooldown(h, zItem.id),
            cooldownTotal: zItem.active?.cooldown ?? 0,
            storedRune: null,
            storedRuneTimer: 0,
            boughtAt: this.matchTime,
            ...(zItem.id === 'power_treads' ? { treadsAttr: this.getPrimaryTreadsAttr(h) } : {}),
          };
          if (h.isPlayer && !silent) {
            this.addFloat(h.x, h.y + 3.5, h.z, `Собран: ${zItem.name}!`, '#4ade80', 13);
          }
        }
      }
    }

    this.syncLegacyItemsArray(h);
    this.recalcHeroStats(h);
    if (useInventory) {
      if (item.bonuses.str) h.hp = Math.min(h.maxHp, h.hp + item.bonuses.str * 19);
      if (item.bonuses.int) h.mana = Math.min((h.maxMana ?? 0) + (h.soulEaterBonusMana ?? 0), (h.mana ?? 0) + item.bonuses.int * 13);
    }
    if (!silent && h.isPlayer) {
      if (item.id === 'zhroliks_scepter') {
        this.emitSfx('scepter', h.x, h.z, { global: true });
        this.spawnSkyPillar(h.x, h.z, 1.5, 16, 0x22d3ee, 0.85);
        this.spawnRuneRing(h.x, h.z, 4.4, 0xfacc15, 0.9);
      } else {
        soundEngine.playCoin();
      }
      if (h.classId) voiceEngine.playHeroLine(h.classId, 'buy', 'radiant');
      const suffix = useInventory ? '' : ` (в тайник · ${this.keybinds.courierDeliver} курьер)`;
      this.addFloat(h.x, h.y + 3.2, h.z, `+ ${item.name}${suffix}`, item.id === 'zhroliks_scepter' ? '#22d3ee' : useInventory ? '#facc15' : '#38bdf8', 13);
      this.emitHud();
    }
    return true;
  }

  public buyItem(itemId: string) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'buy', itemId });
      return;
    }
    const demoEnemy = this.getSelectedDemoEnemyHero();
    if (demoEnemy) {
      const eff = this.getEffectiveItemCostForEntity(demoEnemy, itemId);
      if ((demoEnemy.gold ?? 0) < eff.total) {
        demoEnemy.gold = eff.total;
      }
      const ok = this.buyItemForEntity(demoEnemy, itemId, true);
      if (ok) {
        const def = ITEMS_BY_ID[itemId];
        soundEngine.playCoin();
        if (def) this.addFloat(demoEnemy.x, demoEnemy.y + 3.2, demoEnemy.z, `+ ${def.name} (${demoEnemy.name})`, def.color, 13);
        this.emitHud();
      }
      return;
    }
    this.buyItemForEntity(p, itemId, false);
  }

  private sellItemForEntity(p: Entity, slotIdx: number, silent = false) {
    if (!p.inventory) return;
    const slot = p.inventory[slotIdx];
    if (!slot) return;
    const item = ITEMS_BY_ID[slot.itemId];
    if (!item) return;
    if (p.isPlayer && this.gameMode !== 'demo' && !this.isNearShop(p)) {
      if (!silent) {
        this.addFloat(p.x, p.y + 3.2, p.z, 'Продавать можно только у лавки!', '#f87171', 12);
      }
      return;
    }
    const chargeRatio =
      item.charges && item.charges > 0 && slot.charges !== undefined
        ? Math.max(0.25, slot.charges / item.charges)
        : 1;
    const fullRefund = slot.boughtAt !== undefined && this.matchTime - slot.boughtAt <= 10;
    const refundRate = fullRefund ? 1.0 : 0.5;
    // Preserve global cooldown across sell & rebuy so selling cannot reset CD
    if (slot.cooldownLeft > 0) {
      if (!p.itemCooldowns) p.itemCooldowns = {};
      const key = this.itemCooldownKey(slot.itemId);
      p.itemCooldowns[key] = Math.max(p.itemCooldowns[key] ?? 0, slot.cooldownLeft);
    }
    p.inventory[slotIdx] = null;
    if (!silent && this.pendingItemSlot === slotIdx) this.pendingItemSlot = null;
    this.syncLegacyItemsArray(p);
    const refund = Math.floor(item.cost * refundRate * chargeRatio);
    p.gold! += refund;
    this.recalcHeroStats(p);
    if (!silent) {
      soundEngine.playCoin();
      this.addFloat(
        p.x,
        p.y + 3.0,
        p.z,
        `+${refund}g (${fullRefund ? '100%' : '50%'})`,
        fullRefund ? '#4ade80' : '#facc15',
        12,
      );
      this.emitHud();
    }
  }

  private sellStashSlotForEntity(p: Entity, slotIdx: number, silent = false) {
    if (!p.stash) return;
    const slot = p.stash[slotIdx];
    if (!slot) return;
    const item = ITEMS_BY_ID[slot.itemId];
    if (!item) return;
    const fullRefund = slot.boughtAt !== undefined && this.matchTime - slot.boughtAt <= 10;
    const refundRate = fullRefund ? 1.0 : 0.5;
    if (slot.cooldownLeft > 0) {
      if (!p.itemCooldowns) p.itemCooldowns = {};
      const key = this.itemCooldownKey(slot.itemId);
      p.itemCooldowns[key] = Math.max(p.itemCooldowns[key] ?? 0, slot.cooldownLeft);
    }
    p.stash[slotIdx] = null;
    const refund = Math.floor(item.cost * refundRate);
    p.gold! += refund;
    if (!silent) {
      soundEngine.playCoin();
      this.addFloat(
        p.x,
        p.y + 3.0,
        p.z,
        `+${refund}g из тайника (${fullRefund ? '100%' : '50%'})`,
        fullRefund ? '#4ade80' : '#facc15',
        12,
      );
      this.emitHud();
    }
  }

  public sellStashSlot(slotIdx: number) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'sellStash', slot: slotIdx });
      return;
    }
    this.sellStashSlotForEntity(p, slotIdx, false);
  }

  public sellItem(slotIdx: number) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'sell', slot: slotIdx });
      return;
    }
    this.sellItemForEntity(p, slotIdx, false);
  }

  public useItemSlot(slotIdx: number, targetPt?: Vec2, forceSelfCast = false) {
    if (this.phase !== 'playing') return;
    const p = this.getActivePlayerHero() ?? this.getPlayer();
    if (!p || !p.alive || !p.inventory) return;
    const slot = p.inventory[slotIdx];
    if (!slot) return;
    const item = ITEMS_BY_ID[slot.itemId];
    if (!item || !item.active) return;

    // Hex / Fear mutes items; active cast wind-up (e.g., Shadowraze) can only be canceled with Stop
    if ((p.fearTimer ?? 0) > 0) return;
    if (p.pendingCast) return;
    if ((p.hexTimer ?? 0) > 0) {
      this.addFloat(p.x, p.y + 3.0, p.z, 'Muted!', '#f472b6', 12);
      return;
    }
    // Only Shiva's Guard / Magic Armor are usable during Rearm channel or TP channel!
    if ((p.rearmTimer ?? 0) > 0 && !item.active.usableDuringRearm) {
      return;
    }
    if ((p.tpTimer ?? 0) > 0 && !item.active.usableDuringTp) {
      return;
    }
    if (Math.max(slot.cooldownLeft, this.getGlobalItemCooldown(p, slot.itemId)) > 0) return;

    // Stick / Magic Wand / Urn / Hand of Midas / consumables need at least 1 charge
    if (
      (item.id === 'stick' ||
        item.id === 'magic_wand' ||
        item.id === 'urn_of_shadows' ||
        item.id === 'hunters_horn' ||
        item.id === 'dark_urn' ||
        item.id === 'hand_of_midas' ||
        item.id === 'faerie_fire' ||
        item.id === 'mango' ||
        item.category === 'consumable') &&
      slot.charges !== undefined &&
      slot.charges <= 0
    ) {
      if (item.id === 'urn_of_shadows' || item.id === 'hunters_horn' || item.id === 'dark_urn') {
        this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов', '#94a3b8', 12);
      }
      if (item.id === 'hand_of_midas') this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов Мидаса', '#fde047', 12);
      if (item.category === 'consumable' || item.id === 'faerie_fire' || item.id === 'mango') {
        p.inventory[slotIdx] = null;
        this.syncLegacyItemsArray(p);
        this.recalcHeroStats(p);
      }
      return;
    }

    // Bottle with stored rune immediately pops the rune & refills
    if (item.id === 'bottle' && slot.storedRune) {
      if (this.onlineRole === 'guest') {
        this.netSendInput?.({ kind: 'useItem', slot: slotIdx, self: true, ...(p.isTempestDouble ? { casterId: p.id } : {}) });
      } else {
        this.activateStoredRune(p, slot);
        this.emitHud();
      }
      return;
    }
    if (item.id === 'bottle' && (slot.charges ?? 0) <= 0) {
      this.addFloat(p.x, p.y + 3.0, p.z, 'Empty Bottle', '#94a3b8', 12);
      return;
    }

    if ((p.mana ?? 0) < item.active.manaCost) {
      this.addFloat(p.x, p.y + 3.0, p.z, 'No Mana', '#60a5fa', 12);
      return;
    }

    const tType = item.active.targetType;
    const quickcast = this.isItemQuickcast(item.id);

    // Alt + key self-cast for TP / Traveler's Boots -> straight to team fountain!
    if (forceSelfCast && tType === 'tp') {
      const fPos = p.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
      if (this.onlineRole === 'guest') {
        this.netSendInput?.({ kind: 'useItem', slot: slotIdx, x: fPos.x, z: fPos.z, self: true, ...(p.isTempestDouble ? { casterId: p.id } : {}) });
      } else {
        this.executeActiveItem(p, slotIdx, fPos, true);
      }
      return;
    }
    if (forceSelfCast && (tType === 'unit' || tType === 'ally' || tType === 'self' || item.id === 'observer_ward' || item.id === 'sentry_ward')) {
      if (this.onlineRole === 'guest') {
        this.netSendInput?.({ kind: 'useItem', slot: slotIdx, x: p.x, z: p.z, self: true, ...(p.isTempestDouble ? { casterId: p.id } : {}) });
      } else {
        this.executeActiveItem(p, slotIdx, { x: p.x, z: p.z }, true);
      }
      return;
    }

    // Tree targeting items (Tango / Quelling Blade)
    if (tType === 'tree') {
      const hoverPt = targetPt ?? this.mouseWorld;
      const hoverTree = this.findNearestTree(hoverPt.x, hoverPt.z, 4.2);
      if (quickcast && hoverTree && Math.hypot(hoverTree.x - p.x, hoverTree.z - p.z) <= (item.active.range ?? 16.5)) {
        if (this.onlineRole === 'guest') {
          this.netSendInput?.({ kind: 'useItem', slot: slotIdx, x: hoverTree.x, z: hoverTree.z, ...(p.isTempestDouble ? { casterId: p.id } : {}) });
        } else {
          this.chopTreeWithTango(p, hoverTree, slotIdx);
        }
      } else {
        this.pendingItemSlot = this.pendingItemSlot === slotIdx ? null : slotIdx;
        this.pendingAbilityKey = null;
        this.pendingAttackMove = false;
        this.emitHud();
      }
      return;
    }

    // Targeted items: obey per-item quickcast toggle (default Blink ON, Traveler's/TP/Dagon/Hex/Force/Ethereal OFF)
    const isTargeted = tType === 'point' || tType === 'unit' || tType === 'enemy' || tType === 'tp';
    if (isTargeted && !targetPt && !quickcast) {
      this.pendingItemSlot = this.pendingItemSlot === slotIdx ? null : slotIdx;
      this.pendingAbilityKey = null;
      this.pendingAttackMove = false;
      this.emitHud();
      return;
    }

    const finalPt = targetPt ?? this.mouseWorld;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'useItem', slot: slotIdx, x: finalPt.x, z: finalPt.z, self: forceSelfCast, ...(p.isTempestDouble ? { casterId: p.id } : {}) });
      this.pendingItemSlot = null;
      this.emitHud();
      return;
    }
    this.executeActiveItem(p, slotIdx, finalPt, forceSelfCast);
  }

  private activateStoredRune(h: Entity, slot: InventorySlot) {
    if (!slot.storedRune) return;
    const rune = slot.storedRune;
    slot.storedRune = null;
    slot.storedRuneTimer = 0;
    slot.charges = 3;
    if (rune === 'haste') h.hasteTimer = Math.max(h.hasteTimer ?? 0, 14);
    else if (rune === 'damage') h.damageBuffTimer = Math.max(h.damageBuffTimer ?? 0, 18);
    if (h.classId === 'arc_warden' && h.hasScepter && !h.isIllusion) {
      h.arcRuneStacks = (h.arcRuneStacks ?? 0) + 1;
      this.recalcHeroStats(h);
      if (h.isPlayer) {
        this.addFloat(h.x, h.y + 3.9, h.z, `+2 ко всем атрибутам (руна #${h.arcRuneStacks})`, '#22d3ee', 13);
      }
    }
    if (rune === 'bounty') {
      const bountyGold = this.calcBountyRuneGold();
      const bountyXp = this.calcBountyRuneXp();
      h.gold = (h.gold ?? 0) + bountyGold;
      this.grantXp(h, bountyXp);
      soundEngine.playCoin();
      this.spawnBurst(h.x, h.y + 1.5, h.z, RUNE_META.bounty.hex, 18, 7);
      this.addFloat(h.x, h.y + 3.2, h.z, `+${bountyGold} зол. · +${bountyXp} XP`, RUNE_META.bounty.color, 14);
      return;
    } else if (rune !== 'haste' && rune !== 'damage') {
      h.regenBuffTimer = Math.max(h.regenBuffTimer ?? 0, 10);
    }
    soundEngine.playLevelUp();
    this.spawnBurst(h.x, h.y + 1.5, h.z, RUNE_META[rune].hex, 14, 7);
    this.addFloat(h.x, h.y + 3.2, h.z, `Rune: ${RUNE_META[rune].label}!`, RUNE_META[rune].color, 14);
  }

  private executeActiveItem(p: Entity, slotIdx: number, pt: Vec2, selfCast = false) {
    if (p.pendingCast) return;
    const slot = p.inventory?.[slotIdx];
    if (!slot) return;
    const item = ITEMS_BY_ID[slot.itemId];
    if (!item || !item.active) return;

    const isDemoFree = this.gameMode === 'demo' && this.demoFreeSpells && p.isPlayer;
    const isConsumableItem =
      item.category === 'consumable' || item.id === 'faerie_fire' || item.id === 'mango';
    if (isConsumableItem && !isDemoFree && slot.charges !== undefined && slot.charges <= 0) {
      p.inventory![slotIdx] = null;
      this.syncLegacyItemsArray(p);
      this.recalcHeroStats(p);
      return;
    }
    const manaCost = isDemoFree ? 0 : item.active.manaCost;
    if ((p.mana ?? 0) < manaCost) return;

    const consumeCharge = () => {
      if (isDemoFree) return;
      if (slot.charges !== undefined) {
        slot.charges = Math.max(0, slot.charges - 1);
        if (slot.charges <= 0 && isConsumableItem) {
          p.inventory![slotIdx] = null;
          this.syncLegacyItemsArray(p);
          this.recalcHeroStats(p);
        }
      }
    };

    const startCd = () => {
      const effCd = item.active!.cooldown * (1 - (p.cooldownReduction ?? 0));
      this.setGlobalItemCooldown(p, item.id, isDemoFree ? 0 : effCd, effCd);
      p.mana = Math.max(0, (p.mana ?? 0) - manaCost);
    };

    if (item.id === 'tango_wisp') {
      startCd();
      p.hp = Math.min(p.maxHp, p.hp + 50);
      this.spawnBurst(p.x, p.y + 1.2, p.z, 0x86efac, 10, 5);
      this.addFloat(p.x, p.y + 3.0, p.z, '+50 HP', '#86efac', 13);
      this.emitSfx('coin', p.x, p.z, { to: p.id });
    } else if (item.id === 'salve') {
      startCd();
      consumeCharge();
      p.salveTimer = 8.0;
      this.spawnRingFx(p.x, p.z, 2.2, 0x22c55e, 0.45);
      this.addFloat(p.x, p.y + 3.0, p.z, '+35 HP/s Salve', '#4ade80', 13);
    } else if (item.id === 'klyarik') {
      startCd();
      consumeCharge();
      p.klyarikTimer = 6.0;
      this.spawnRingFx(p.x, p.z, 2.2, 0x38bdf8, 0.45);
      this.addFloat(p.x, p.y + 3.0, p.z, '+30 MP/s Klyarik', '#38bdf8', 13);
    } else if (item.id === 'smoke_of_deceit') {
      startCd();
      consumeCharge();
      let count = 0;
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== p.team || ally.kind !== 'hero') continue;
        if (Math.hypot(ally.x - p.x, ally.z - p.z) <= SMOKE_RADIUS) {
          ally.smokeTimer = SMOKE_DURATION;
          this.recalcHeroStats(ally);
          count++;
        }
      }
      this.spawnShockwaveDome(p.x, p.z, SMOKE_RADIUS * 0.65, 0x8b5cf6, 0.65);
      this.spawnRingFx(p.x, p.z, SMOKE_RADIUS * 0.72, 0xc4b5fd, 0.8);
      this.spawnBurst(p.x, p.y + 1.5, p.z, 0xa78bfa, 22, 8);
      this.addFloat(p.x, p.y + 3.3, p.z, `ДЫМ (${count} гер.)`, '#c4b5fd', 14);
      this.emitSfx('spell:dash', p.x, p.z);
    } else if (item.id === 'observer_ward' || item.id === 'sentry_ward') {
      const wardKind: 'observer' | 'sentry' = item.id === 'observer_ward' ? 'observer' : 'sentry';
      const maxRange = item.active.range ?? 16.0;
      const wx = THREE.MathUtils.clamp(pt.x, -MAP_HALF + 4, MAP_HALF - 4);
      const wz = THREE.MathUtils.clamp(pt.z, -MAP_HALF + 4, MAP_HALF - 4);
      if (wardKind === 'observer') {
        let activeObs = 0;
        for (const e of this.entities.values()) {
          if (e.alive && e.kind === 'ward' && e.team === p.team && e.wardKind === 'observer') activeObs++;
        }
        if (activeObs >= 4) {
          if (p.isPlayer) {
            this.pendingItemSlot = null;
            this.addFloat(p.x, p.y + 3.2, p.z, 'Макс. 4 Observer Ward', '#fde047', 12);
            this.emitHud();
          }
          return;
        }
      }
      const dist = Math.hypot(wx - p.x, wz - p.z);
      if (dist > maxRange) {
        // Walk smoothly toward the target point and drop the ward automatically on arrival (Dota 2 behavior)
        p.targetId = null;
        p.attackMoveDest = null;
        p.moveDest = { x: wx, z: wz };
        p.pendingWardDrop = { slotIdx, wardKind, x: wx, z: wz, range: maxRange };
        if (p.isPlayer) {
          this.pendingItemSlot = null;
          this.spawnMoveMarker(wx, wz, wardKind === 'observer' ? 0xfacc15 : 0x38bdf8);
          this.addFloat(wx, groundHeightAt(wx, wz) + 2.4, wz, 'Иду ставить вард...', item.color, 11);
          this.emitHud();
        }
        return;
      }
      p.pendingWardDrop = null;
      startCd();
      consumeCharge();
      this.placeWard(p.team as Team, wardKind, wx, wz);
      const onHg = elevationTierAt(wx, wz) === 2;
      this.emitSfx('ward', p.x, p.z);
      if (p.isPlayer) {
        this.pendingItemSlot = null;
        this.addFloat(
          wx,
          groundHeightAt(wx, wz) + 3.2,
          wz,
          wardKind === 'observer'
            ? onHg
              ? 'Observer Ward (возвышенность!)'
              : 'Observer Ward поставлен'
            : 'Sentry Ward (True Sight)',
          item.color,
          12,
        );
        this.emitHud();
      }
      this.fogUpdateTimer = 0;
      return;
    } else if (item.id === 'stick' || item.id === 'magic_wand') {
      const ch = slot.charges ?? 0;
      if (ch <= 0) return;
      startCd();
      const gain = ch * (item.id === 'magic_wand' ? 15 : 13);
      slot.charges = 0;
      p.hp = Math.min(p.maxHp, p.hp + gain);
      p.mana = Math.min((p.maxMana ?? 0) + (p.soulEaterBonusMana ?? 0), (p.mana ?? 0) + gain);
      this.spawnBurst(p.x, p.y + 1.4, p.z, 0xa3e635, 12, 6);
      this.addFloat(p.x, p.y + 3.0, p.z, `+${gain} HP/MP`, '#a3e635', 13);
      this.emitSfx('levelUp', p.x, p.z, { to: p.id });
    } else if (item.id === 'soul_eater') {
      startCd();
      const sacrificed = Math.min(175, Math.max(0, p.hp - 1));
      p.hp = Math.max(1, p.hp - sacrificed);
      p.soulEaterTimer = 10.0;
      p.soulEaterBonusMana = 175;
      p.mana = Math.min((p.maxMana ?? 0) + 175, (p.mana ?? 0) + 175);
      this.spawnRingFx(p.x, p.z, 2.8, 0xa78bfa, 0.5);
      this.spawnBurst(p.x, p.y + 1.3, p.z, 0xc084fc, 14, 6);
      this.addFloat(p.x, p.y + 3.3, p.z, '-175 HP · +175 MP', '#c084fc', 13);
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'bottle') {
      if ((slot.charges ?? 0) <= 0) return;
      startCd();
      slot.charges = (slot.charges ?? 1) - 1;
      // Non-stacking bottle regen: 120 HP / 100 MP over 3s
      p.bottleRegenTimer = 3.0;
      this.spawnRingFx(p.x, p.z, 2.0, 0x38bdf8, 0.4);
      this.addFloat(p.x, p.y + 3.0, p.z, 'Bottle Regen', '#38bdf8', 12);
    } else if (item.id === 'tp_scroll' || item.id === 'traveler_boots') {
      const fPos = p.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
      const nearSelf = selfCast || Math.hypot(pt.x - p.x, pt.z - p.z) < 6.0 || Math.hypot(pt.x - fPos.x, pt.z - fPos.z) < 15.0;
      let dest: Vec2 | null = null;
      if (nearSelf) {
        dest = { x: fPos.x, z: fPos.z };
      } else {
        // Find closest allied tower/ancient (or creep for Traveler's Boots)
        let best: Entity | null = null;
        let bestD = Infinity;
        const allowCreeps = item.id === 'traveler_boots';
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.team !== p.team) continue;
          if (ent.kind === 'tower' || ent.kind === 'ancient' || (allowCreeps && ent.kind === 'creep')) {
            const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
            if (d < bestD) {
              bestD = d;
              best = ent;
            }
          }
        }
        if (best) dest = { x: best.x + 2.5, z: best.z + 2.5 };
        else dest = { x: fPos.x, z: fPos.z };
      }
      startCd();
      if (item.id === 'tp_scroll') consumeCharge();
      p.tpTimer = 3.0;
      p.tpDest = dest;
      p.moveDest = null;
      p.attackMoveDest = null;
      p.targetId = null;
      this.spawnRingFx(dest.x, dest.z, 3.2, 0x93c5fd, 3.0);
      this.addFloat(p.x, p.y + 3.2, p.z, nearSelf ? 'TP → Fountain' : 'Teleporting...', '#93c5fd', 13);
    } else if (item.id.startsWith('dagon_')) {
      const lvl = Number(item.id.split('_')[1]) || 1;
      const dagonDmg = 300 + lvl * 100; // 400 / 500 / 600 / 700 / 800
      let target: Entity | null = null;
      let bestD = 4.8;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === p.team || (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral')) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      const dagonRange = item.active.range ?? 16;
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Select enemy', '#fde047', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > dagonRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: dagonRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xf43f5e);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      this.spawnLightningBeam(p.x, p.y + 1.8, p.z, target.x, target.y + 1.3, target.z, 0xf43f5e);
      this.spawnBurst(target.x, target.y + 1.3, target.z, 0xfb7185, 16, 8);
      this.dealDamage(target, dagonDmg, p, 'magical', undefined, true);
      if (p.isPlayer) this.addFloat(target.x, target.y + 3.1, target.z, `Dagon ${dagonDmg}!`, '#fb7185', 14);
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'solik_dagger') {
      startCd();
      const range = item.active.range ?? 15;
      const dx = pt.x - p.x;
      const dz = pt.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      const step = Math.min(range, d);
      this.spawnRingFx(p.x, p.z, 2.0, 0x2dd4bf, 0.35);
      p.x = THREE.MathUtils.clamp(p.x + (dx / d) * step, -MAP_HALF + 2, MAP_HALF - 2);
      p.z = THREE.MathUtils.clamp(p.z + (dz / d) * step, -MAP_HALF + 2, MAP_HALF - 2);
      p.y = groundHeightAt(p.x, p.z);
      p.moveDest = null;
      this.spawnRingFx(p.x, p.z, 2.2, 0x5eead4, 0.4);
      this.spawnBurst(p.x, p.y + 1.2, p.z, 0x5eead4, 12, 6);
      this.emitSfx('spell:dash', p.x, p.z);
    } else if (item.id === 'force_stick') {
      // Pick closest hero/creep near cursor, or self if cursor near self
      let target: Entity = p;
      let bestD = 4.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || (ent.kind !== 'hero' && ent.kind !== 'creep')) continue;
        if ((ent.cycloneTimer ?? 0) > 0) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      if ((target.cycloneTimer ?? 0) > 0) return;
      const forceRange = item.active.range ?? 14;
      if (Math.hypot(target.x - p.x, target.z - p.z) > forceRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: forceRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0x67e8f9);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      const fx = Math.sin(target.rotation);
      const fz = Math.cos(target.rotation);
      this.spawnBurst(target.x, target.y + 1.1, target.z, 0x67e8f9, 10, 5);
      target.x = THREE.MathUtils.clamp(target.x + fx * 9.5, -MAP_HALF + 2, MAP_HALF - 2);
      target.z = THREE.MathUtils.clamp(target.z + fz * 9.5, -MAP_HALF + 2, MAP_HALF - 2);
      target.y = groundHeightAt(target.x, target.z);
      target.moveDest = null;
      this.spawnRingFx(target.x, target.z, 2.0, 0x67e8f9, 0.35);
      this.emitSfx('spell:dash', p.x, p.z);
    } else if (item.id === 'magic_breaker') {
      startCd();
      p.magicBreakerTimer = 6.0;
      p.stunTimer = 0;
      p.slowTimer = 0;
      p.silencedTimer = 0;
      p.hexTimer = 0;
      if (p.model.shieldDome) p.model.shieldDome.visible = true;
      this.spawnRingFx(p.x, p.z, 3.6, 0xfbbf24, 0.5);
      this.addFloat(p.x, p.y + 3.4, p.z, 'MAGIC IMMUNE!', '#fbbf24', 15);
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'aether_scythe') {
      let target: Entity | null = null;
      let bestD = 4.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === p.team || (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral')) continue;
        if ((ent.cycloneTimer ?? 0) > 0) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      const hexRange = item.active.range ?? 15;
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Select enemy', '#fde047', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > hexRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: hexRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xc084fc);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      if ((target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      startCd();
      target.hexTimer = 3.5;
      target.silencedTimer = 3.5;
      target.slowTimer = Math.max(target.slowTimer, 3.5);
      target.slowFactor = 0.5;
      this.spawnLightningBeam(p.x, p.y + 1.8, p.z, target.x, target.y + 1.2, target.z, 0xc084fc);
      this.addFloat(target.x, target.y + 3.0, target.z, 'HEXED (Pig!)', '#e879f9', 14);
      this.emitSfx('spell:frost', p.x, p.z);
    } else if (item.id === 'orchid_malevolence') {
      let target: Entity | null = null;
      let bestD = 4.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === p.team || ent.team === 'neutral') continue;
        if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient' || ent.kind === 'ward') continue;
        if ((ent.cycloneTimer ?? 0) > 0) continue;
        if (!this.isEntityVisibleToTeam(ent, p.team)) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      const orchidRange = item.active.range ?? 15.5;
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Выберите врага', '#fde047', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > orchidRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: orchidRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xd946ef);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      if ((target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      startCd();
      target.silencedTimer = Math.max(target.silencedTimer ?? 0, 5.0);
      target.orchidTimer = 5.0;
      target.orchidDmgAccum = 0;
      target.orchidSourceId = p.id;
      this.spawnLightningBeam(p.x, p.y + 1.8, p.z, target.x, target.y + 1.3, target.z, 0xd946ef);
      this.spawnRingFx(target.x, target.z, 2.4, 0xd946ef, 0.55);
      this.spawnBurst(target.x, target.y + 1.5, target.z, 0xf0abfc, 12, 7);
      this.addFloat(target.x, target.y + 3.0, target.z, 'БЕЗМОЛВИЕ (ORCHID)', '#f0abfc', 14);
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'necronomicon_1' || item.id === 'necronomicon_2' || item.id === 'necronomicon_3') {
      const lvl = (Number(item.id.split('_')[1]) || 1) as 1 | 2 | 3;
      startCd();
      this.spawnNecroUnits(p, lvl);
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'magic_armor') {
      startCd();
      this.spawnShivaWave(p, 15.0, 200, 4.0);
      this.emitSfx('shiva', p.x, p.z);
      if (p.isPlayer) {
        this.addFloat(p.x, p.y + 3.2, p.z, 'ВОЛНА ХОЛОДА!', '#7dd3fc', 13);
      }
    } else if (item.id === 'phantom_wand') {
      startCd();
      p.etherealTimer = 4.0;
      this.spawnRingFx(p.x, p.z, 2.6, 0x34d399, 0.45);
      this.addFloat(p.x, p.y + 3.2, p.z, 'ETHEREAL', '#34d399', 13);
      this.emitSfx('spell:frost', p.x, p.z);
    } else if (item.id === 'ethereal_scepter') {
      let target: Entity = p;
      let bestD = 4.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral')) continue;
        if ((ent.cycloneTimer ?? 0) > 0) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      if ((target.cycloneTimer ?? 0) > 0) return;
      const ethRange = item.active.range ?? 15;
      if (Math.hypot(target.x - p.x, target.z - p.z) > ethRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: ethRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0x34d399);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      target.etherealTimer = 4.0;
      if (target.team !== p.team) {
        const prim = computePrimaryStatValue(p.primaryAttribute ?? 'Agility', p.str ?? 20, p.agi ?? 20, p.int ?? 20);
        const blastDmg = 150 + prim * 1.5;
        target.slowTimer = Math.max(target.slowTimer, 4.0);
        target.slowFactor = 0.65;
        this.spawnLightningBeam(p.x, p.y + 1.8, p.z, target.x, target.y + 1.2, target.z, 0x10b981);
        this.dealDamage(target, blastDmg, p, 'magical', undefined, true);
        this.addFloat(target.x, target.y + 3.2, target.z, 'ETHEREAL BLAST!', '#34d399', 14);
      } else {
        this.addFloat(target.x, target.y + 3.2, target.z, 'ETHEREAL', '#34d399', 13);
      }
      this.emitSfx('spell:frost', p.x, p.z);
    } else if (item.id === 'mask_of_madness') {
      startCd();
      p.momTimer = 12.0;
      p.silencedTimer = Math.max(p.silencedTimer ?? 0, 2.0); // Classic risk-reward feel
      this.recalcHeroStats(p);
      this.spawnRingFx(p.x, p.z, 2.8, 0xef4444, 0.45);
      this.spawnBurst(p.x, p.y + 1.3, p.z, 0xf87171, 14, 7);
      this.addFloat(p.x, p.y + 3.1, p.z, 'BERSERK!', '#f87171', 14);
      this.emitSfx('spell:dash', p.x, p.z);
    } else if (item.id === 'storm_mask') {
      startCd();
      p.stormMaskTimer = 7.0;
      p.stormMaskHitCount = 0;
      p.stormShield = 220;
      p.stormShieldTimer = 7.0;
      p.silencedTimer = Math.max(p.silencedTimer ?? 0, 1.5);
      this.recalcHeroStats(p);
      this.spawnRingFx(p.x, p.z, 3.4, 0x38bdf8, 0.55);
      this.spawnBurst(p.x, p.y + 1.4, p.z, 0x7dd3fc, 16, 7.5);
      this.addFloat(p.x, p.y + 3.2, p.z, 'ГРОМОВОЙ БЕРСЕРК! +135 AS', '#38bdf8', 14);
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'satanic') {
      startCd();
      p.satanicTimer = 3.5;
      this.spawnRingFx(p.x, p.z, 3.0, 0xb91c1c, 0.5);
      this.spawnBurst(p.x, p.y + 1.3, p.z, 0xef4444, 16, 8);
      this.addFloat(p.x, p.y + 3.2, p.z, 'UNHOLY RAGE!', '#ef4444', 14);
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'mjollnir') {
      startCd();
      p.staticChargeTimer = 15.0;
      this.spawnRingFx(p.x, p.z, 3.2, 0x22d3ee, 0.5);
      this.addFloat(p.x, p.y + 3.2, p.z, 'STATIC CHARGE', '#22d3ee', 14);
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'diffusal_blade' || item.id === 'diffusal_blade_2') {
      let target: Entity | null = null;
      let bestD = 4.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === p.team || (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral')) continue;
        if ((ent.cycloneTimer ?? 0) > 0) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      const diffRange = item.active.range ?? 14;
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Select enemy', '#fde047', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > diffRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: diffRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0x818cf8);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      if ((target.cycloneTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 3.0, target.z, 'В ЦИКЛОНЕ', '#7dd3fc', 12);
        return;
      }
      if ((target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      startCd();
      const purgedCount = this.purgePositiveBuffs(target);
      target.slowTimer = Math.max(target.slowTimer, 4.0);
      target.slowFactor = 0.4;
      this.spawnLightningBeam(p.x, p.y + 1.6, p.z, target.x, target.y + 1.2, target.z, 0x818cf8);
      this.spawnRingFx(target.x, target.z, 2.5, 0x818cf8, 0.45);
      this.addFloat(
        target.x,
        target.y + 3.0,
        target.z,
        purgedCount > 0 ? `СНЯТО ×${purgedCount}!` : 'PURGED!',
        purgedCount > 0 ? '#a5b4fc' : '#818cf8',
        13,
      );
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'arcane_boots') {
      startCd();
      let restoredCount = 0;
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== p.team || ally.kind !== 'hero') continue;
        if (Math.hypot(ally.x - p.x, ally.z - p.z) <= 14.0) {
          ally.mana = Math.min((ally.maxMana ?? 0) + (ally.soulEaterBonusMana ?? 0), (ally.mana ?? 0) + 175);
          this.spawnBurst(ally.x, ally.y + 1.3, ally.z, 0x38bdf8, 8, 5);
          if (ally.isPlayer || ally.id === p.id) {
            this.addFloat(ally.x, ally.y + 3.1, ally.z, '+175 MP', '#38bdf8', 13);
          }
          restoredCount++;
        }
      }
      this.spawnRingFx(p.x, p.z, 5.5, 0x38bdf8, 0.55);
      if (restoredCount > 0) this.emitSfx('levelUp', p.x, p.z, { to: p.id });
    } else if (item.id === 'phase_boots') {
      startCd();
      p.phaseTimer = 3.0;
      this.recalcHeroStats(p);
      this.spawnRingFx(p.x, p.z, 2.5, 0xc084fc, 0.45);
      this.spawnBurst(p.x, p.y + 1.0, p.z, 0xe9d5ff, 10, 5);
      this.addFloat(p.x, p.y + 3.1, p.z, 'PHASE!', '#e9d5ff', 13);
      this.emitSfx('spell:dash', p.x, p.z);
    } else if (item.id === 'power_treads') {
      startCd();
      const cur = slot.treadsAttr ?? 'str';
      const next: 'str' | 'int' | 'agi' = cur === 'str' ? 'int' : cur === 'int' ? 'agi' : 'str';
      slot.treadsAttr = next;
      this.recalcHeroStats(p);
      const label = next === 'str' ? 'СИЛА +10' : next === 'int' ? 'ИНТ +10' : 'ЛОВ +10';
      const col = next === 'str' ? '#f87171' : next === 'int' ? '#60a5fa' : '#4ade80';
      const hex = next === 'str' ? 0xf87171 : next === 'int' ? 0x60a5fa : 0x4ade80;
      this.spawnBurst(p.x, p.y + 1.1, p.z, hex, 7, 4);
      this.addFloat(p.x, p.y + 3.0, p.z, label, col, 12);
    } else if (item.id === 'bloodstone') {
      startCd();
      this.handleBloodstoneSuicide(p, slot);
    } else if (item.id === 'faerie_fire') {
      startCd();
      consumeCharge();
      p.hp = Math.min(p.maxHp, p.hp + 85);
      this.spawnBurst(p.x, p.y + 1.2, p.z, 0xf472b6, 12, 6);
      this.addFloat(p.x, p.y + 3.1, p.z, '+85 HP', '#f472b6', 14);
      this.emitSfx('coin', p.x, p.z, { to: p.id });
    } else if (item.id === 'mango') {
      startCd();
      consumeCharge();
      p.mana = Math.min((p.maxMana ?? 0) + (p.soulEaterBonusMana ?? 0), (p.mana ?? 0) + 110);
      this.spawnBurst(p.x, p.y + 1.2, p.z, 0x38bdf8, 12, 6);
      this.addFloat(p.x, p.y + 3.1, p.z, '+110 MP', '#38bdf8', 14);
      this.emitSfx('coin', p.x, p.z, { to: p.id });
    } else if (item.id === 'tome_of_knowledge') {
      startCd();
      consumeCharge();
      this.grantXp(p, 700);
      this.spawnRingFx(p.x, p.z, 3.0, 0xc084fc, 0.75);
      this.spawnBurst(p.x, p.y + 1.5, p.z, 0xd8b4fe, 18, 7);
      this.addFloat(p.x, p.y + 3.4, p.z, '+700 XP!', '#d8b4fe', 15);
      this.emitSfx('levelUp', p.x, p.z, { to: p.id });
    } else if (item.id === 'hood_of_defiance') {
      startCd();
      p.hoodBarrier = 325;
      p.hoodBarrierTimer = 12.0;
      this.spawnRingFx(p.x, p.z, 2.6, 0x4ade80, 0.55);
      this.spawnBurst(p.x, p.y + 1.3, p.z, 0x86efac, 14, 6);
      this.addFloat(p.x, p.y + 3.2, p.z, 'БАРЬЕР +325 МАГ.', '#4ade80', 13);
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'iron_talon') {
      const range = item.active.range ?? 14;
      let targetCreep: Entity | null = null;
      let bestD = 3.8;
      for (const e of this.entities.values()) {
        if (!e.alive || e.team === p.team || (e.kind !== 'creep' && e.kind !== 'neutral')) continue;
        if (e.neutralTier === 'roshan') continue;
        const dPt = Math.hypot(e.x - pt.x, e.z - pt.z);
        if (dPt < bestD && Math.hypot(e.x - p.x, e.z - p.z) <= range) {
          bestD = dPt;
          targetCreep = e;
        }
      }
      if (targetCreep) {
        startCd();
        const chopDmg = Math.max(1, Math.round(targetCreep.hp * 0.4));
        this.spawnBurst(targetCreep.x, targetCreep.y + 1.1, targetCreep.z, 0x84cc16, 12, 6);
        this.addFloat(targetCreep.x, targetCreep.y + 2.6, targetCreep.z, `-${chopDmg}`, '#a3e635', 14);
        this.dealDamage(targetCreep, chopDmg, p, 'pure', undefined, true);
        this.emitSfx('treeChop', p.x, p.z);
      } else {
        const tree = this.findNearestTree(pt.x, pt.z, 4.5);
        if (tree && Math.hypot(tree.x - p.x, tree.z - p.z) <= range) {
          this.destroyTree(tree, true);
          this.emitSfx('treeChop', p.x, p.z);
          const effCd = 4.0 * (1 - (p.cooldownReduction ?? 0));
          this.setGlobalItemCooldown(p, item.id, isDemoFree ? 0 : effCd, effCd);
          this.addFloat(tree.x, tree.y + 2.4, tree.z, 'Срублено!', '#84cc16', 12);
        } else {
          this.addFloat(pt.x, 1.5, pt.z, 'Выберите крипа или дерево', '#fde047', 12);
          return;
        }
      }
    } else if (item.id === 'reapers_talon') {
      const range = item.active.range ?? 14;
      let targetCreep: Entity | null = null;
      let bestD = 4.0;
      for (const e of this.entities.values()) {
        if (!e.alive || e.team === p.team || (e.kind !== 'creep' && e.kind !== 'neutral')) continue;
        if (e.neutralTier === 'roshan') continue;
        const dPt = Math.hypot(e.x - pt.x, e.z - pt.z);
        if (dPt < bestD && Math.hypot(e.x - p.x, e.z - p.z) <= range) {
          bestD = dPt;
          targetCreep = e;
        }
      }
      if (targetCreep) {
        startCd();
        const chopDmg = Math.max(1, Math.round(targetCreep.hp * 0.3));
        p.reaperFrenzyTimer = 6.0;
        this.recalcHeroStats(p);
        this.spawnBurst(targetCreep.x, targetCreep.y + 1.1, targetCreep.z, 0xa3e635, 14, 6.5);
        this.addFloat(targetCreep.x, targetCreep.y + 2.6, targetCreep.z, `-${chopDmg}`, '#a3e635', 14);
        this.addFloat(p.x, p.y + 3.2, p.z, 'ЖНЕЦ: +30% ВАМП. (6с)', '#bef264', 13);
        this.dealDamage(targetCreep, chopDmg, p, 'pure', undefined, true);
        this.emitSfx('treeChop', p.x, p.z);
      } else {
        const tree = this.findNearestTree(pt.x, pt.z, 4.5);
        if (tree && Math.hypot(tree.x - p.x, tree.z - p.z) <= range) {
          this.destroyTree(tree, true);
          this.emitSfx('treeChop', p.x, p.z);
          const effCd = 4.0 * (1 - (p.cooldownReduction ?? 0));
          this.setGlobalItemCooldown(p, item.id, isDemoFree ? 0 : effCd, effCd);
          this.addFloat(tree.x, tree.y + 2.4, tree.z, 'Срублено!', '#a3e635', 12);
        } else {
          this.addFloat(pt.x, 1.5, pt.z, 'Выберите крипа или дерево', '#fde047', 12);
          return;
        }
      }
    } else if (item.id === 'medallion_of_courage') {
      const range = item.active.range ?? 16;
      let target: Entity | null = null;
      let bestD = 4.4;
      for (const e of this.entities.values()) {
        if (!e.alive || e.id === p.id || e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward' || e.kind === 'courier') continue;
        if ((e.cycloneTimer ?? 0) > 0) continue;
        const dPt = Math.hypot(e.x - pt.x, e.z - pt.z);
        if (dPt < bestD) {
          bestD = dPt;
          target = e;
        }
      }
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Выберите героя или крипа', '#fde047', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xfbbf24);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      p.armorDebuff = Math.max(p.armorDebuff ?? 0, 7);
      p.armorDebuffTimer = Math.max(p.armorDebuffTimer ?? 0, 7.0);
      if (target.team === p.team) {
        target.armorBuff = Math.max(target.armorBuff ?? 0, 7);
        target.armorBuffTimer = Math.max(target.armorBuffTimer ?? 0, 7.0);
        this.spawnRingFx(target.x, target.z, 2.2, 0xfbbf24, 0.5);
        this.addFloat(target.x, target.y + 3.0, target.z, '+7 ARM (7с)', '#fbbf24', 13);
      } else {
        target.armorDebuff = Math.max(target.armorDebuff ?? 0, 7);
        target.armorDebuffTimer = Math.max(target.armorDebuffTimer ?? 0, 7.0);
        this.spawnRingFx(target.x, target.z, 2.2, 0xf97316, 0.5);
        this.addFloat(target.x, target.y + 3.0, target.z, '-7 ARM (7с)', '#fb923c', 13);
      }
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'manta_style') {
      startCd();
      // Basic dispel + brief dodge + 2 controllable illusions
      p.slowTimer = 0;
      p.rootTimer = 0;
      p.silencedTimer = 0;
      p.blindTimer = 0;
      p.dotTimer = 0;
      p.skadiTimer = 0;
      p.fearTimer = 0;
      p.fearOriginX = undefined;
      p.fearOriginZ = undefined;
      p.invulnTimer = Math.max(p.invulnTimer ?? 0, 0.16);
      this.spawnHeroIllusions(p, 2, 20, 0.4, 2.0, 0x60a5fa);
      this.spawnShockwaveDome(p.x, p.z, 4.2, 0x60a5fa, 0.45);
      this.spawnRingFx(p.x, p.z, 4.0, 0x93c5fd, 0.55);
      this.spawnBurst(p.x, p.y + 1.4, p.z, 0x60a5fa, 18, 7.5);
      this.emitSfx('manta', p.x, p.z);
      if (p.isPlayer) {
        this.addFloat(p.x, p.y + 3.3, p.z, 'MANTA! (2 иллюзии)', '#93c5fd', 14);
      }
    } else if (item.id === 'shivas_guard') {
      startCd();
      this.spawnShivaWave(p, 15.0, 200, 4.0);
      this.emitSfx('shiva', p.x, p.z);
      if (p.isPlayer) {
        this.addFloat(p.x, p.y + 3.3, p.z, 'ВОЛНА ХОЛОДА!', '#7dd3fc', 14);
      }
    } else if (item.id === 'blade_mail') {
      startCd();
      p.bladeMailTimer = 4.5;
      this.spawnRingFx(p.x, p.z, 3.0, 0xef4444, 0.55);
      this.spawnBurst(p.x, p.y + 1.3, p.z, 0xf87171, 14, 7);
      this.addFloat(p.x, p.y + 3.2, p.z, 'BLADE MAIL (4.5с)', '#f87171', 13);
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'radiance') {
      startCd();
      p.radianceOff = !p.radianceOff;
      slot.toggledOn = !p.radianceOff;
      this.spawnRingFx(p.x, p.z, 3.2, 0xfbbf24, 0.4);
      this.addFloat(p.x, p.y + 3.1, p.z, p.radianceOff ? 'RADIANCE: ВЫКЛ' : 'RADIANCE: ВКЛ', '#fde047', 12);
    } else if (item.id === 'armlet') {
      startCd();
      const turningOn = !p.armletActive;
      p.armletActive = turningOn;
      slot.toggledOn = turningOn;
      const hpDelta = 25 * 14;
      this.recalcHeroStats(p);
      if (turningOn) {
        p.hp = Math.min(p.maxHp, p.hp + hpDelta);
        p.armletDrainTick = 0.25;
        this.spawnRingFx(p.x, p.z, 2.4, 0xef4444, 0.45);
        this.addFloat(p.x, p.y + 3.2, p.z, 'ARMLET: ВКЛ', '#f87171', 13);
      } else {
        p.hp = Math.max(1, p.hp - hpDelta);
        this.addFloat(p.x, p.y + 3.2, p.z, 'ARMLET: ВЫКЛ', '#fca5a5', 12);
      }
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'sabatons_of_mordiggian') {
      startCd();
      const turningOn = !p.sabatonsActive;
      p.sabatonsActive = turningOn;
      slot.toggledOn = turningOn;
      const hpDelta = 30 * 14;
      this.recalcHeroStats(p);
      if (turningOn) {
        p.hp = Math.min(p.maxHp, p.hp + hpDelta);
        p.armletDrainTick = 0.25;
        this.spawnRingFx(p.x, p.z, 2.8, 0xf43f5e, 0.5);
        this.addFloat(p.x, p.y + 3.2, p.z, 'МАРШ МОРДИГГИАНА: ВКЛ', '#fb7185', 13);
      } else {
        p.hp = Math.max(1, p.hp - hpDelta);
        this.addFloat(p.x, p.y + 3.2, p.z, 'МАРШ: ВЫКЛ', '#fda4af', 12);
      }
      this.emitSfx('spell:dash', p.x, p.z);
    } else if (item.id === 'spiked_mordiggian') {
      startCd();
      const turningOn = !p.spikedActive;
      p.spikedActive = turningOn;
      slot.toggledOn = turningOn;
      const hpDelta = 28 * 14;
      this.recalcHeroStats(p);
      if (turningOn) {
        p.hp = Math.min(p.maxHp, p.hp + hpDelta);
        p.armletDrainTick = 0.25;
        this.spawnRingFx(p.x, p.z, 3.0, 0xf43f5e, 0.5);
        this.addFloat(p.x, p.y + 3.2, p.z, 'ШИПАСТЫЙ ЖАР: ВКЛ', '#fb7185', 13);
        this.emitSfx('spell:holy', p.x, p.z);
      } else {
        p.hp = Math.max(1, p.hp - hpDelta);
        const burst = Math.max(40, Math.round(p.spikedCharge ?? 0));
        p.spikedCharge = 0;
        const hits = this.findEnemiesInRadius(p.x, p.z, 7.5, p.team);
        for (const e of hits) {
          if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
          this.dealDamage(e, burst, p, 'physical', undefined, true);
          e.slowTimer = Math.max(e.slowTimer, 1.5);
          e.slowFactor = Math.min(e.slowFactor || 1, 0.7);
        }
        this.spawnRingFx(p.x, p.z, 7.5, 0xe11d48, 0.6);
        this.spawnBurst(p.x, p.y + 1.3, p.z, 0xfb7185, 22, 9);
        this.addFloat(p.x, p.y + 3.3, p.z, `ВЗРЫВ ШИПОВ: ${burst}!`, '#fb7185', 15);
        this.emitSfx('impact', p.x, p.z, { intensity: 1.3 });
      }
    } else if (item.id === 'nullifier') {
      const range = (item.active.range ?? 17) + (p.castRangeBonus ?? 0);
      let target: Entity | null = null;
      let bestD = 4.6;
      for (const e of this.entities.values()) {
        if (!e.alive || e.team === p.team) continue;
        if (e.kind !== 'hero' && e.kind !== 'creep' && e.kind !== 'neutral') continue;
        if ((e.cycloneTimer ?? 0) > 0 || !this.isEntityVisibleToTeam(e, p.team)) continue;
        const dPt = Math.hypot(e.x - pt.x, e.z - pt.z);
        if (dPt < bestD) {
          bestD = dPt;
          target = e;
        }
      }
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Выберите врага', '#d8b4fe', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xc084fc);
          this.emitHud();
        }
        return;
      }
      if ((target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      target.nullifyTimer = 5.0;
      target.nullifyTick = 0.05;
      this.purgePositiveBuffs(target);
      target.slowTimer = Math.max(target.slowTimer, 0.5);
      target.slowFactor = Math.min(target.slowFactor || 1, 0.2);
      this.spawnRingFx(target.x, target.z, 2.6, 0xa855f7, 0.55);
      this.spawnBurst(target.x, target.y + 1.3, target.z, 0xe879f9, 14, 6);
      this.addFloat(target.x, target.y + 3.2, target.z, 'NULLIFIED (5с)', '#e879f9', 13);
      this.emitSfx('spell:holy', target.x, target.z);
    } else if (item.id === 'heavens_halberd') {
      const range = (item.active.range ?? 14) + (p.castRangeBonus ?? 0);
      let target: Entity | null = null;
      let bestD = 4.6;
      for (const e of this.entities.values()) {
        if (!e.alive || e.team === p.team) continue;
        if (e.kind !== 'hero' && e.kind !== 'creep' && e.kind !== 'neutral') continue;
        if ((e.cycloneTimer ?? 0) > 0 || !this.isEntityVisibleToTeam(e, p.team)) continue;
        const dPt = Math.hypot(e.x - pt.x, e.z - pt.z);
        if (dPt < bestD) {
          bestD = dPt;
          target = e;
        }
      }
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Выберите врага', '#e2e8f0', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xe2e8f0);
          this.emitHud();
        }
        return;
      }
      if ((target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      const dur = target.isRanged ? 4.5 : 3.0;
      target.disarmTimer = Math.max(target.disarmTimer ?? 0, dur);
      this.spawnRingFx(target.x, target.z, 2.2, 0xe2e8f0, 0.5);
      this.spawnBurst(target.x, target.y + 1.4, target.z, 0xbae6fd, 12, 6);
      this.addFloat(target.x, target.y + 3.1, target.z, `ОБЕЗОРУЖЕН (${dur}с)`, '#e2e8f0', 13);
      this.emitSfx('spell:holy', target.x, target.z);
    } else if (item.id === 'drum_of_endurance') {
      const ch = slot.charges ?? 0;
      if (ch <= 0 && !isDemoFree) {
        this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов', '#fde047', 12);
        return;
      }
      startCd();
      if (!isDemoFree) slot.charges = Math.max(0, ch - 1);
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== p.team || (ally.kind !== 'hero' && ally.kind !== 'creep')) continue;
        if (Math.hypot(ally.x - p.x, ally.z - p.z) <= 15) {
          ally.drumBuffTimer = Math.max(ally.drumBuffTimer ?? 0, 6.0);
          if (ally.kind === 'hero') this.recalcHeroStats(ally);
        }
      }
      this.spawnRingFx(p.x, p.z, 6.0, 0xeab308, 0.65);
      this.spawnBurst(p.x, p.y + 1.2, p.z, 0xfef08a, 16, 7);
      this.addFloat(p.x, p.y + 3.3, p.z, 'БАРАБАНЫ! +45 AS/+15% MS', '#fde047', 13);
      this.emitSfx('horn', p.x, p.z);
    } else if (item.id === 'mekansm') {
      startCd();
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== p.team || (ally.kind !== 'hero' && ally.kind !== 'creep')) continue;
        if (Math.hypot(ally.x - p.x, ally.z - p.z) <= 15) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 275);
          ally.armorBuff = Math.max(ally.armorBuff ?? 0, 3);
          ally.armorBuffTimer = Math.max(ally.armorBuffTimer ?? 0, 2.0);
          if (ally.kind === 'hero') {
            this.spawnBurst(ally.x, ally.y + 1.2, ally.z, 0x4ade80, 10, 5);
            this.addFloat(ally.x, ally.y + 3.1, ally.z, '+275 HP', '#4ade80', 13);
          }
        }
      }
      this.spawnRingFx(p.x, p.z, 7.0, 0x4ade80, 0.65);
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'warden_drum') {
      startCd();
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== p.team || (ally.kind !== 'hero' && ally.kind !== 'creep')) continue;
        if (Math.hypot(ally.x - p.x, ally.z - p.z) <= 16) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 275);
          ally.drumBuffTimer = Math.max(ally.drumBuffTimer ?? 0, 6.0);
          if (ally.kind === 'hero') {
            ally.wardenShield = 260;
            ally.wardenShieldTimer = 6.0;
            this.recalcHeroStats(ally);
            this.spawnBurst(ally.x, ally.y + 1.2, ally.z, 0xfacc15, 12, 6);
            this.addFloat(ally.x, ally.y + 3.1, ally.z, '+275 HP · ЩИТ 260', '#fde047', 13);
          }
        }
      }
      this.spawnRingFx(p.x, p.z, 7.5, 0xfacc15, 0.7);
      this.emitSfx('horn', p.x, p.z);
    } else if (item.id === 'solar_crest') {
      const range = (item.active.range ?? 17) + (p.castRangeBonus ?? 0);
      let target: Entity | null = selfCast ? p : null;
      if (!target) {
        let bestD = 4.5;
        for (const e of this.entities.values()) {
          if (!e.alive || e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward' || e.kind === 'courier') continue;
          if ((e.cycloneTimer ?? 0) > 0) continue;
          if (e.team !== p.team && !this.isEntityVisibleToTeam(e, p.team)) continue;
          const dPt = Math.hypot(e.x - pt.x, e.z - pt.z);
          if (dPt < bestD) {
            bestD = dPt;
            target = e;
          }
        }
      }
      if (!target) {
        this.addFloat(pt.x, 1.5, pt.z, 'Выберите союзника или врага', '#fde047', 12);
        return;
      }
      if (target.id !== p.id && Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xf59e0b);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      if (target.team === p.team) {
        target.solarBuffTimer = 7.0;
        target.solarBarrier = 400;
        target.solarBarrierTimer = 7.0;
        target.armorBuff = Math.max(target.armorBuff ?? 0, 7);
        target.armorBuffTimer = Math.max(target.armorBuffTimer ?? 0, 7.0);
        if (target.kind === 'hero') this.recalcHeroStats(target);
        this.spawnRingFx(target.x, target.z, 2.6, 0xfbbf24, 0.55);
        this.addFloat(target.x, target.y + 3.2, target.z, 'SOLAR +400 ЩИТ', '#fde047', 13);
      } else {
        target.solarDebuffTimer = 7.0;
        target.armorDebuff = Math.max(target.armorDebuff ?? 0, 7);
        target.armorDebuffTimer = Math.max(target.armorDebuffTimer ?? 0, 7.0);
        if (target.kind === 'hero') this.recalcHeroStats(target);
        this.spawnRingFx(target.x, target.z, 2.6, 0xf97316, 0.55);
        this.addFloat(target.x, target.y + 3.2, target.z, 'SOLAR -7 ARM / -55 AS', '#fb923c', 13);
      }
      this.emitSfx('spell:holy', p.x, p.z);
    } else if (item.id === 'euls_scepter') {
      let target: Entity = p;
      if (!selfCast) {
        let best: Entity | null = null;
        let bestD = 4.8;
        for (const ent of this.entities.values()) {
          if (!ent.alive) continue;
          if (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral') continue;
          if ((ent.cycloneTimer ?? 0) > 0) continue;
          if (ent.team !== p.team && !this.isEntityVisibleToTeam(ent, p.team)) continue;
          if (ent.team === p.team && ent.id !== p.id) continue;
          const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
          if (d < bestD) {
            bestD = d;
            best = ent;
          }
        }
        if (!best) {
          this.addFloat(pt.x, 1.5, pt.z, 'Выберите себя или врага', '#7dd3fc', 12);
          return;
        }
        target = best;
      }
      if ((target.cycloneTimer ?? 0) > 0) return;
      const eulRange = (item.active.range ?? 13.5) + (p.castRangeBonus ?? 0);
      if (target.id !== p.id && Math.hypot(target.x - p.x, target.z - p.z) > eulRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: eulRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0x7dd3fc);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      if (target.team !== p.team && (target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      startCd();
      // Basic dispel on self / purge all positive buffs & shields on enemy
      let eulPurgedCount = 0;
      if (target.id === p.id) {
        this.dispelNegativeDebuffs(target);
      } else if (target.team !== p.team) {
        eulPurgedCount = this.purgePositiveBuffs(target);
        if (eulPurgedCount > 0) {
          this.addFloat(target.x, target.y + 4.1, target.z, `СНЯТО ×${eulPurgedCount}!`, '#a5b4fc', 13);
        }
      }
      this.applyCyclone(target, p, 2.5, target.team !== p.team);
      this.emitSfx('spell:frost', p.x, p.z);
    } else if (item.id === 'hand_of_midas') {
      if ((slot.charges ?? 0) <= 0) {
        if (p.isPlayer) this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов Мидаса', '#fde047', 12);
        return;
      }
      let target: Entity | null = null;
      let bestD = 4.8;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === p.team) continue;
        if (ent.kind !== 'creep' && ent.kind !== 'neutral') continue;
        if (ent.isDummy || ent.neutralTier === 'roshan') continue;
        if (!this.isEntityVisibleToTeam(ent, p.team)) continue;
        const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      const midasRange = (item.active.range ?? 14.0) + (p.castRangeBonus ?? 0);
      if (!target) {
        if (p.isPlayer) this.addFloat(pt.x, 1.5, pt.z, 'Выберите крипа', '#fde047', 12);
        return;
      }
      if (Math.hypot(target.x - p.x, target.z - p.z) > midasRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: midasRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xfacc15);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      if (!isDemoFree) {
        slot.charges = Math.max(0, (slot.charges ?? 1) - 1);
        if (slot.charges < 2 && (slot.rechargeTimer ?? 0) <= 0) {
          slot.rechargeTimer = 90;
        }
      }
      const modeGoldMult = this.gameMode === 'turbo' ? 1.75 : 1;
      const goldGain = Math.round(160 * modeGoldMult);
      const xpGain = Math.round((target.xpReward ?? 45) * 2.1);
      p.gold = (p.gold ?? 0) + goldGain;
      p.cs = (p.cs ?? 0) + 1;
      this.grantXp(p, xpGain);
      this.spawnSkyPillar(target.x, target.z, 1.4, 15, 0xfacc15, 0.72);
      this.spawnBurst(target.x, target.y + 1.2, target.z, 0xfde047, 22, 8.5);
      this.spawnRingFx(target.x, target.z, 2.8, 0xfacc15, 0.55);
      this.emitSfx('coin', p.x, p.z, { to: p.id });
      if (p.isPlayer) {
        this.addFloat(target.x, target.y + 2.8, target.z, `MIDAS +${goldGain}✦ +${xpGain}XP`, '#fde047', 15);
      }
      this.scene.remove(target.model.root);
      this.entities.delete(target.id);
    } else if (item.id === 'refresher_orb') {
      startCd();
      for (let i = 0; i < 4; i++) {
        if (p.abilityCooldowns) p.abilityCooldowns[i] = 0;
      }
      p.subCdD = 0;
      p.subCdF = 0;
      if (p.itemCooldowns) {
        for (const k of Object.keys(p.itemCooldowns)) {
          if (k === 'refresher_orb' || k === 'tome_of_knowledge') continue;
          delete p.itemCooldowns[k];
        }
      }
      for (const s of p.inventory ?? []) {
        if (s && s.itemId !== 'refresher_orb' && s.itemId !== 'tome_of_knowledge') s.cooldownLeft = 0;
      }
      for (const s of p.stash ?? []) {
        if (s && s.itemId !== 'refresher_orb' && s.itemId !== 'tome_of_knowledge') s.cooldownLeft = 0;
      }
      this.spawnShockwaveDome(p.x, p.z, 5.2, 0x22c55e, 0.55);
      this.spawnRuneRing(p.x, p.z, 4.2, 0x4ade80, 0.7);
      this.spawnBurst(p.x, p.y + 1.5, p.z, 0x86efac, 20, 9);
      this.addFloat(p.x, p.y + 3.5, p.z, 'ОБНОВЛЕНИЕ!', '#4ade80', 15);
      this.emitSfx('levelUp', p.x, p.z, { to: p.id });
    } else if (item.id === 'aether_kaya') {
      startCd();
      p.aetherKayaTimer = 8.0;
      this.spawnShockwaveDome(p.x, p.z, 4.2, 0x818cf8, 0.5);
      this.spawnRingFx(p.x, p.z, 3.6, 0x6366f1, 0.65);
      this.spawnBurst(p.x, p.y + 1.5, p.z, 0xc7d2fe, 18, 8);
      this.addFloat(p.x, p.y + 3.4, p.z, 'КРИТ СКИЛЛОВ (8с)', '#a5b4fc', 14);
      this.emitSfx('spell:lightning', p.x, p.z);
    } else if (item.id === 'urn_of_shadows') {
      if ((slot.charges ?? 0) <= 0) {
        if (p.isPlayer) this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов урны', '#94a3b8', 12);
        return;
      }
      const range = item.active.range ?? 16.0;
      let target: Entity | null = selfCast ? p : null;
      if (!target) {
        let bestD = 4.6;
        for (const e of this.entities.values()) {
          if (!e.alive || e.kind !== 'hero') continue;
          if ((e.cycloneTimer ?? 0) > 0) continue;
          const d = Math.hypot(e.x - pt.x, e.z - pt.z);
          if (d < bestD) {
            bestD = d;
            target = e;
          }
        }
      }
      if (!target || (target.cycloneTimer ?? 0) > 0) {
        if (p.isPlayer) this.addFloat(pt.x, 1.5, pt.z, 'Выберите героя', '#fde047', 12);
        return;
      }
      if (!selfCast && Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0x4ade80);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      slot.charges = Math.max(0, (slot.charges ?? 1) - 1);
      if (target.team === p.team) {
        target.urnHealTimer = 6.0;
        target.urnTick = 0.5;
        this.spawnRingFx(target.x, target.z, 2.2, 0x4ade80, 0.5);
        this.addFloat(target.x, target.y + 3.1, target.z, '+40 HP/с (Урна)', '#4ade80', 13);
        this.emitSfx('spell:holy', p.x, p.z);
      } else {
        target.urnDmgTimer = 6.0;
        target.urnSourceId = p.id;
        target.urnTick = 0.5;
        this.spawnRingFx(target.x, target.z, 2.2, 0xf97316, 0.5);
        this.addFloat(target.x, target.y + 3.1, target.z, '-25/с (Урна)', '#fb923c', 13);
        this.emitSfx('spell:lightning', p.x, p.z);
      }
    } else if (item.id === 'hunters_horn') {
      if ((slot.charges ?? 0) <= 0) {
        if (p.isPlayer) this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов рога', '#94a3b8', 12);
        return;
      }
      const range = item.active.range ?? 16.0;
      let target: Entity | null = selfCast ? p : null;
      if (!target) {
        let bestD = 4.6;
        for (const e of this.entities.values()) {
          if (!e.alive || e.kind !== 'hero') continue;
          if ((e.cycloneTimer ?? 0) > 0) continue;
          const d = Math.hypot(e.x - pt.x, e.z - pt.z);
          if (d < bestD) {
            bestD = d;
            target = e;
          }
        }
      }
      if (!target || (target.cycloneTimer ?? 0) > 0) {
        if (p.isPlayer) this.addFloat(pt.x, 1.5, pt.z, 'Выберите героя', '#fde047', 12);
        return;
      }
      if (!selfCast && Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xf59e0b);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      slot.charges = Math.max(0, (slot.charges ?? 1) - 1);
      if (target.team === p.team) {
        target.armorBuff = Math.max(target.armorBuff ?? 0, 7);
        target.armorBuffTimer = Math.max(target.armorBuffTimer ?? 0, 8.0);
        target.huntersHornHealTimer = 8.0;
        target.huntersHornTick = 0.5;
        if (target.kind === 'hero') this.recalcHeroStats(target);
        this.spawnRingFx(target.x, target.z, 2.5, 0xfbbf24, 0.55);
        this.addFloat(target.x, target.y + 3.2, target.z, 'РОГ +7 ARM / +40 HP/с', '#fde047', 13);
        this.emitSfx('horn', p.x, p.z);
      } else {
        target.armorDebuff = Math.max(target.armorDebuff ?? 0, 7);
        target.armorDebuffTimer = Math.max(target.armorDebuffTimer ?? 0, 8.0);
        target.huntersHornTimer = 8.0;
        target.huntersHornSourceId = p.id;
        target.huntersHornTick = 0.5;
        if (target.kind === 'hero') this.recalcHeroStats(target);
        this.spawnRingFx(target.x, target.z, 2.5, 0xf97316, 0.55);
        this.addFloat(target.x, target.y + 3.2, target.z, 'ОХОТА −7 ARM / −28/с', '#fb923c', 13);
        this.emitSfx('horn', p.x, p.z);
      }
    } else if (item.id === 'dark_urn') {
      if ((slot.charges ?? 0) <= 0) {
        if (p.isPlayer) this.addFloat(p.x, p.y + 3.0, p.z, 'Нет зарядов урны', '#94a3b8', 12);
        return;
      }
      const range = item.active.range ?? 16.0;
      let target: Entity | null = selfCast ? p : null;
      if (!target) {
        let bestD = 4.6;
        for (const e of this.entities.values()) {
          if (!e.alive || e.kind !== 'hero') continue;
          if ((e.cycloneTimer ?? 0) > 0) continue;
          const d = Math.hypot(e.x - pt.x, e.z - pt.z);
          if (d < bestD) {
            bestD = d;
            target = e;
          }
        }
      }
      if (!target || (target.cycloneTimer ?? 0) > 0) {
        if (p.isPlayer) this.addFloat(pt.x, 1.5, pt.z, 'Выберите героя', '#c084fc', 12);
        return;
      }
      if (!selfCast && Math.hypot(target.x - p.x, target.z - p.z) > range) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xa855f7);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      slot.charges = Math.max(0, (slot.charges ?? 1) - 1);
      const casterInt = p.int ?? 20;
      if (target.team === p.team) {
        const healRate = 32 + casterInt * 0.6;
        target.darkUrnHealTimer = 8.0;
        target.darkUrnHealRate = healRate;
        target.darkUrnTick = 0.5;
        this.spawnRingFx(target.x, target.z, 2.4, 0xc084fc, 0.55);
        this.addFloat(target.x, target.y + 3.2, target.z, `+${Math.round(healRate)} HP/с (Урна)`, '#e879f9', 13);
        this.emitSfx('spell:holy', p.x, p.z);
      } else {
        const dps = 20 + casterInt * 0.85;
        target.darkUrnDmgTimer = 8.0;
        target.darkUrnDps = dps;
        target.darkUrnSourceId = p.id;
        target.darkUrnTick = 0.5;
        this.spawnRingFx(target.x, target.z, 2.4, 0xa855f7, 0.55);
        this.addFloat(target.x, target.y + 3.2, target.z, `−${Math.round(dps)}/с / +15% магия`, '#c084fc', 13);
        this.emitSfx('spell:lightning', p.x, p.z);
      }
    } else if (item.id === 'vital_cyclone') {
      let target: Entity = p;
      if (!selfCast) {
        let best: Entity | null = null;
        let bestD = 4.8;
        for (const ent of this.entities.values()) {
          if (!ent.alive) continue;
          if (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral') continue;
          if ((ent.cycloneTimer ?? 0) > 0) continue;
          if (ent.team !== p.team && !this.isEntityVisibleToTeam(ent, p.team)) continue;
          if (ent.team === p.team && ent.id !== p.id) continue;
          const d = Math.hypot(ent.x - pt.x, ent.z - pt.z);
          if (d < bestD) {
            bestD = d;
            best = ent;
          }
        }
        if (!best) {
          this.addFloat(pt.x, 1.5, pt.z, 'Выберите себя или врага', '#7dd3fc', 12);
          return;
        }
        target = best;
      }
      if ((target.cycloneTimer ?? 0) > 0) return;
      const eulRange = (item.active.range ?? 14.0) + (p.castRangeBonus ?? 0);
      if (target.id !== p.id && Math.hypot(target.x - p.x, target.z - p.z) > eulRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: eulRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0x38bdf8);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      if (target.team !== p.team && (target.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(target.x, target.y + 2.8, target.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      startCd();
      if (target.id === p.id) {
        this.dispelNegativeDebuffs(target);
        target.vitalCycloneSelf = true;
      } else if (target.team !== p.team) {
        const purged = this.purgePositiveBuffs(target);
        if (purged > 0) {
          this.addFloat(target.x, target.y + 4.1, target.z, `СНЯТО ×${purged}!`, '#a5b4fc', 13);
        }
      }
      this.applyCyclone(target, p, 2.5, target.team !== p.team);
      if (target.id === p.id) {
        this.addFloat(target.x, target.y + 4.2, target.z, 'ВИХРЬ ×4 РЕГЕН!', '#4ade80', 13);
        this.spawnRingFx(target.x, target.z, 2.6, 0x4ade80, 0.55);
      }
      this.emitSfx('spell:frost', p.x, p.z);
    } else if (item.id === 'abyssal_blade') {
      const target = this.findNearestEnemy(pt.x, pt.z, p.team, 4.8, true);
      if (!target || target.kind === 'tower' || target.kind === 'barracks' || target.kind === 'ancient') {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        if (p.isPlayer) {
          this.addFloat(p.x, p.y + 3.2, p.z, 'Нет цели!', '#fb7185', 12);
          this.pendingItemSlot = null;
          this.emitHud();
        }
        return;
      }
      const abyssRange = (item.active.range ?? 9.0) + 2.0;
      if (Math.hypot(target.x - p.x, target.z - p.z) > abyssRange) {
        if (p.isPlayer) {
          p.pendingMoveCast = { kind: 'item', idx: slotIdx, targetPt: { x: target.x, z: target.z }, targetId: target.id, range: abyssRange };
          p.moveDest = { x: target.x, z: target.z };
          p.attackMoveDest = null;
          p.targetId = null;
          this.pendingItemSlot = null;
          this.spawnMoveMarker(target.x, target.z, 0xf43f5e);
          this.emitHud();
        }
        return;
      }
      p.pendingMoveCast = null;
      startCd();
      // BKB-piercing 1.8s stun + 100 pure damage
      target.stunTimer = Math.max(target.stunTimer, 1.8);
      this.dealDamage(target, 100, p, 'pure', undefined, true);
      this.spawnSkyPillar(target.x, target.z, 1.3, 14, 0xf43f5e, 0.45);
      this.spawnRingFx(target.x, target.z, 2.8, 0xf43f5e, 0.45);
      this.spawnBurst(target.x, target.y + 1.4, target.z, 0xfb7185, 16, 8);
      this.emitSfx('abyssal', p.x, p.z);
      if (p.isPlayer) {
        this.addFloat(target.x, target.y + 3.3, target.z, 'ОГЛУШЕНИЕ 1.8с!', '#fb7185', 14);
      }
    }

    if (p.isPlayer) {
      this.pendingItemSlot = null;
      this.emitHud();
    }
  }

  private getPlayer(): Entity | undefined {
    return this.entities.get(this.playerHeroId);
  }

  private recalcHeroStats(h: Entity) {
    if (!h.classId || !h.level) return;
    const cfg = HERO_CLASSES[h.classId];
    const lvlMinus = h.level - 1;
    const bonusAttr = (h.attributeBonusLevel ?? 0) * 2;
    const arcRuneBonus = h.classId === 'arc_warden' ? (h.arcRuneStacks ?? 0) * 2 : 0;

    let str = cfg.baseStr + lvlMinus * cfg.strPerLevel + bonusAttr + arcRuneBonus;
    let agi = cfg.baseAgi + lvlMinus * cfg.agiPerLevel + bonusAttr + arcRuneBonus;
    let int = cfg.baseInt + lvlMinus * cfg.intPerLevel + bonusAttr + arcRuneBonus;

    let damageBonus = 0;
    let armorBonus = 0;
    let maxHpBonus = 0;
    let maxManaBonus = 0;
    let moveSpeed = cfg.moveSpeed;
    let hpRegen = cfg.hpRegen;
    let manaRegen = cfg.manaRegen;
    let atkSpeedBonus = 0;
    let cooldownReduction = 0;
    let spellLifesteal = 0;
    let bloodstoneCharges = 0;
    let hasScepter = false;
    let spellAmp = 0;
    let castRangeBonus = 0;

    const inv = h.inventory || [];
    for (const slot of inv) {
      if (!slot) continue;
      const it = ITEMS_BY_ID[slot.itemId];
      if (!it) continue;
      if (it.bonuses.str) str += it.bonuses.str;
      if (it.bonuses.agi) agi += it.bonuses.agi;
      if (it.bonuses.int) int += it.bonuses.int;
      if (it.bonuses.maxHp) maxHpBonus += it.bonuses.maxHp;
      if (it.bonuses.maxMana) maxManaBonus += it.bonuses.maxMana;
      if (it.bonuses.damage) damageBonus += it.bonuses.damage;
      if (it.bonuses.armor) armorBonus += it.bonuses.armor;
      if (it.bonuses.moveSpeed) moveSpeed += it.bonuses.moveSpeed;
      if (it.bonuses.hpRegen) hpRegen += it.bonuses.hpRegen;
      if (it.bonuses.manaRegen) manaRegen += it.bonuses.manaRegen;
      if (it.bonuses.attackSpeed) atkSpeedBonus += it.bonuses.attackSpeed > 1 ? it.bonuses.attackSpeed / 100 : it.bonuses.attackSpeed;
      if (it.bonuses.cooldownReduction) cooldownReduction = Math.max(cooldownReduction, it.bonuses.cooldownReduction);
      if (it.bonuses.spellLifesteal) spellLifesteal = Math.max(spellLifesteal, it.bonuses.spellLifesteal);
      if (it.bonuses.hasScepter) hasScepter = true;
      if (it.bonuses.spellAmp) spellAmp += it.bonuses.spellAmp;
      if (it.bonuses.castRangeBonus) castRangeBonus = Math.max(castRangeBonus, it.bonuses.castRangeBonus);
      if (it.id === 'power_treads') {
        const attr = slot.treadsAttr ?? 'str';
        if (attr === 'str') str += 10;
        else if (attr === 'agi') agi += 10;
        else int += 10;
      }
      if ((it.id === 'tranquil_boots' || it.id === 'pathfinder_boots') && (h.tranquilBreakTimer ?? 0) > 0) {
        moveSpeed -= 0.65;
        hpRegen -= 12;
      }
      if (it.id === 'bloodstone') {
        const ch = Math.max(0, slot.charges ?? it.bonuses.bloodstoneCharges ?? 8);
        bloodstoneCharges += ch;
        manaRegen += ch * 3.0; // +3 MP/s per Bloodstone charge
      }
    }
    if (h.armletActive && inv.some((s) => s?.itemId === 'armlet')) {
      str += 25;
      damageBonus += 35;
      armorBonus += 4;
    }
    if (h.sabatonsActive && inv.some((s) => s?.itemId === 'sabatons_of_mordiggian')) {
      str += 30;
      damageBonus += 40;
      armorBonus += 5;
      moveSpeed *= 1.2;
    }
    if (h.spikedActive && inv.some((s) => s?.itemId === 'spiked_mordiggian')) {
      str += 28;
      damageBonus += 38;
      armorBonus += 7;
    }

    const rStr = Math.round(str);
    const rAgi = Math.round(agi);
    const rInt = Math.round(int);
    const prim = computePrimaryStatValue(cfg.attribute, rStr, rAgi, rInt);

    // Rebalanced lower HP/MP scaling for crisper combat & ~30 min matches
    const maxHp = 110 + rStr * 14 + maxHpBonus;
    const maxMana = 35 + rInt * 9 + maxManaBonus;
    let armor = cfg.baseArmor + rAgi * 0.14 + armorBonus;
    hpRegen += rStr * 0.06;
    manaRegen += rInt * 0.05;
    atkSpeedBonus += rAgi * 0.01;

    if ((h.smokeTimer ?? 0) > 0) {
      moveSpeed *= 1 + SMOKE_MS_BONUS;
    }
    if ((h.atkSpeedBuffTimer ?? 0) > 0) atkSpeedBonus += 0.65;
    if ((h.momTimer ?? 0) > 0) {
      atkSpeedBonus += 1.0;
      moveSpeed *= 1.3;
    }
    if ((h.stormMaskTimer ?? 0) > 0) {
      atkSpeedBonus += 1.35;
      moveSpeed *= 1.28;
      armor -= 5;
    }
    if ((h.reaperFrenzyTimer ?? 0) > 0) {
      atkSpeedBonus += 0.28;
    }
    if ((h.phaseTimer ?? 0) > 0) {
      moveSpeed *= 1.28;
    }
    if ((h.spectralPathTimer ?? 0) > 0) {
      moveSpeed *= 1 + (h.spectralPathBonus ?? 0.22);
    }
    if ((h.precisionAuraTimer ?? 0) > 0) {
      const eLvl = h.abilityLevels?.[2] ?? 1;
      atkSpeedBonus += 0.3 + eLvl * 0.2;
      damageBonus += h.precisionBonusDmg ?? 0;
    }
    if ((h.focusFireTimer ?? 0) > 0) {
      atkSpeedBonus += 2.5;
    }
    if ((h.drumBuffTimer ?? 0) > 0) {
      atkSpeedBonus += 0.45;
      moveSpeed *= 1.15;
    }
    if ((h.solarBuffTimer ?? 0) > 0) {
      atkSpeedBonus += 0.55;
      moveSpeed *= 1.15;
    }
    if ((h.solarDebuffTimer ?? 0) > 0) {
      atkSpeedBonus -= 0.55;
      moveSpeed *= 0.85;
    }
    // Broodmother: Insatiable Hunger bonus damage (Zhrolik's Scepter: +160 DMG, 125% lifesteal, +100% spell dmg!)
    if ((h.broodHungerTimer ?? 0) > 0 && h.classId === 'broodmother') {
      const rLvl = Math.max(1, h.abilityLevels?.[3] ?? 1);
      if (hasScepter) {
        damageBonus += 160;
        spellAmp += 1.0;
      } else {
        damageBonus += 30 + rLvl * 30; // +60 / +90 / +120
      }
    }
    // Broodmother: Spin Web speed & HP regen bonus
    if (h.classId === 'broodmother' && h.inWeb) {
      const wLvl = Math.max(1, h.abilityLevels?.[1] ?? 1);
      moveSpeed *= [1.3, 1.35, 1.4, 1.5][Math.min(3, wLvl - 1)];
      hpRegen += [6, 8, 11, 14][Math.min(3, wLvl - 1)];
    }

    // Tiny: Craggy Exterior (E) bonus armor + Grow! (R) scales damage, armor & size
    let tinyScale = 1.0;
    if (h.classId === 'tiny') {
      const eLvl = h.abilityLevels?.[2] ?? 0;
      if (eLvl > 0) {
        armor += eLvl + 1; // +2 / +3 / +4 / +5 armor (6.85 Craggy Exterior)
      }
      const rLvl = h.abilityLevels?.[3] ?? 0;
      if (rLvl > 0) {
        damageBonus += rLvl * 50;
        armor += rLvl * 8;
        moveSpeed *= 1 + rLvl * 0.08;
        tinyScale = 1 + rLvl * 0.3; // 1.30x / 1.60x / 1.90x Dota-style colossus growth
      }
    }
    // Shadow Fiend: Necromastery (W) bonus damage per soul (max 12/14/16/18, or 26 with Scepter)
    if (h.classId === 'shadow_fiend') {
      const wLvl = h.abilityLevels?.[1] ?? 0;
      const maxSouls = wLvl > 0 ? (hasScepter ? 26 : 10 + wLvl * 2) : 0;
      h.sfMaxSouls = maxSouls;
      if ((h.sfSouls ?? 0) > maxSouls) h.sfSouls = maxSouls;
      if (wLvl > 0) damageBonus += (h.sfSouls ?? 0) * 2;
    }
    if ((h.bloodlustTimer ?? 0) > 0) {
      atkSpeedBonus += h.bloodlustAtkSpeed ?? 0.3;
      moveSpeed *= 1 + (h.bloodlustMoveSpeed ?? 0.1);
    }
    if (h.inMagneticField) {
      atkSpeedBonus += h.magneticFieldAtkSpeed ?? 0.4;
    }
    if ((h.necroSadistTimer ?? 0) > 0) {
      const sadistRegen = h.necroSadistRegen ?? 0;
      hpRegen += sadistRegen;
      manaRegen += sadistRegen;
    }
    if (h.hasSavinAura) {
      armor += 4;
      manaRegen += h.hasReaperAura ? 1.8 : 1.5;
      damageBonus += Math.round((cfg.baseDamage + prim) * (h.hasReaperAura ? 0.16 : 0.15));
    }
    if (h.hasPathfinderAura) {
      armor += 3;
      manaRegen += 1.8;
    }
    const damage = cfg.baseDamage + prim + damageBonus;

    const hpPct = h.maxHp > 0 ? h.hp / h.maxHp : 1;
    const mpPct = (h.maxMana ?? 1) > 0 ? (h.mana ?? 0) / (h.maxMana ?? 1) : 1;

    h.str = rStr;
    h.agi = rAgi;
    h.int = rInt;
    h.primaryAttribute = cfg.attribute;
    h.maxHp = Math.round(maxHp + (h.necroScytheBonus ?? 0));
    h.hp = Math.min(h.maxHp, Math.max(1, hpPct * h.maxHp));
    h.maxMana = Math.round(maxMana + (h.necroScytheBonus ?? 0));
    h.mana = Math.min(h.maxMana + (h.soulEaterBonusMana ?? 0), mpPct * h.maxMana);
    h.damage = Math.round(damage);
    h.armor = Number(armor.toFixed(1));
    h.moveSpeed = moveSpeed;
    h.hpRegen = hpRegen;
    h.manaRegen = manaRegen;
    h.cooldownReduction = cooldownReduction;
    h.spellLifesteal = spellLifesteal;
    h.bloodstoneCharges = bloodstoneCharges;
    h.hasScepter = hasScepter;
    h.spellAmp = spellAmp;
    h.castRangeBonus = castRangeBonus;
    h.attackCooldown = Math.max(0.18, cfg.attackCooldown / (1 + atkSpeedBonus));
    h.modelScale = tinyScale;
    // Scale is smoothly interpolated in updateHero so Tiny visibly grows on every Grow! upgrade.
  }

  private isAncientVulnerable(team: Team): boolean {
    for (const ent of this.entities.values()) {
      if (ent.kind === 'tower' && ent.alive && ent.team === team && ent.tier === 4) {
        return false;
      }
    }
    return true;
  }

  private getHeroCombatStats(h: Entity) {
    let critChance = 0;
    let critMultiplier = 1.75;
    let lifesteal = 0;
    let evasion = 0;
    let cleave = 0;
    let manaBurn = 0;
    let armorShred = 0;
    let magicResist = 0;
    let blockDamage = 0;
    let bashChance = 0;
    let miniBashChance = 0;
    let trueStrike = false;
    let chainChance = 0;
    let chainDamage = 0;
    let chainTargets = 0;
    let skadiSlow = 0;
    let woundChance = 0;
    let witchBlade = false;
    let mageSlayer = false;
    let hexExtendOnBash = false;
    let intCritBonus = false;
    let passiveReflect = 0;

    // Nightblade Coup de Grace passive (E)
    if (h.classId === 'assassin') {
      const eLvl = h.abilityLevels?.[2] ?? 0;
      if (eLvl > 0) {
        critChance = Math.max(critChance, 0.15 + ((h.blurTimer ?? 0) > 0 ? 0.5 : 0));
        critMultiplier = Math.max(critMultiplier, 1.55 + eLvl * 0.75); // 2.3 / 3.05 / 3.8 / 4.55x!
      }
    }
    if ((h.blurTimer ?? 0) > 0) {
      evasion = Math.max(evasion, 0.5);
    }
    // Chaos Knight: Chaos Strike (E) crit + lifesteal passive
    if (h.classId === 'chaos_knight') {
      const eLvl = h.abilityLevels?.[2] ?? 0;
      if (eLvl > 0) {
        critChance = Math.max(critChance, 0.18 + eLvl * 0.04);
        critMultiplier = Math.max(critMultiplier, 1.55 + eLvl * 0.3);
        lifesteal += 0.22 + eLvl * 0.08;
      }
    }
    // Broodmother: Insatiable Hunger (R) massive lifesteal (Scepter: 125%!)
    if (h.classId === 'broodmother' && (h.broodHungerTimer ?? 0) > 0) {
      const rLvl = Math.max(1, h.abilityLevels?.[3] ?? 1);
      lifesteal += h.hasScepter ? 1.25 : 0.4 + rLvl * 0.2;
    }

    for (const slot of h.inventory || []) {
      if (!slot) continue;
      const it = ITEMS_BY_ID[slot.itemId];
      if (!it) continue;
      const b = it.bonuses;
      if (b.critChance) {
        critChance = Math.min(0.8, critChance + b.critChance);
        if (b.critMultiplier) critMultiplier = Math.max(critMultiplier, b.critMultiplier);
      }
      if (b.lifesteal) lifesteal += b.lifesteal;
      if (b.evasion) evasion = 1 - (1 - evasion) * (1 - b.evasion);
      if (b.cleave) cleave += b.cleave;
      if (b.manaBurn) manaBurn = Math.max(manaBurn, b.manaBurn);
      if (b.armorShred) armorShred = Math.max(armorShred, b.armorShred);
      if (b.magicResist) magicResist = 1 - (1 - magicResist) * (1 - b.magicResist);
      if (b.blockDamage) blockDamage = Math.max(blockDamage, b.blockDamage);
      if (b.bashChance) bashChance = Math.max(bashChance, b.bashChance);
      if (b.miniBashChance) miniBashChance = Math.max(miniBashChance, b.miniBashChance);
      if (b.trueStrike) trueStrike = true;
      if (b.chainChance && (b.chainDamage ?? 0) >= chainDamage) {
        chainChance = b.chainChance;
        chainDamage = b.chainDamage ?? 120;
        chainTargets = b.chainTargets ?? 4;
      }
      if (b.skadiSlow) skadiSlow = Math.max(skadiSlow, b.skadiSlow);
      if (b.woundChance) woundChance = Math.max(woundChance, b.woundChance);
      if (b.witchBlade) witchBlade = true;
      if (b.mageSlayer) mageSlayer = true;
      if (b.hexExtendOnBash) hexExtendOnBash = true;
      if (b.intCritBonus) intCritBonus = true;
      if (b.passiveReflect) passiveReflect = Math.max(passiveReflect, b.passiveReflect);
    }
    if (h.hasSavinAura) lifesteal += h.hasReaperAura ? 0.16 : 0.15;
    if ((h.satanicTimer ?? 0) > 0) lifesteal += 1.75;
    return {
      critChance,
      critMultiplier,
      lifesteal: Math.min(2.5, lifesteal),
      evasion: Math.min(0.75, evasion),
      cleave,
      manaBurn,
      armorShred,
      magicResist: Math.min(0.75, magicResist),
      blockDamage,
      bashChance,
      miniBashChance,
      trueStrike,
      chainChance,
      chainDamage,
      chainTargets,
      skadiSlow,
      woundChance,
      witchBlade,
      mageSlayer,
      hexExtendOnBash,
      intCritBonus,
      passiveReflect,
    };
  }

  private spawnCreepWave() {
    this.waveCount++;
    // Strictly 3 melee swordsmen + 1 ranged mage per wave in a neat single-file line
    const unitRoles: ('melee' | 'ranged')[] = ['melee', 'melee', 'melee', 'ranged'];
    const unitCount = unitRoles.length;

    const lanes: LaneId[] =
      this.gameMode === 'allmid' || this.gameMode === 'duel' ? ['mid'] : ['mid', 'top', 'bot'];
    for (const lane of lanes) {
      const wps = LANE_WAYPOINTS[lane];
      (['radiant', 'dire'] as Team[]).forEach((team) => {
        const enemyTeam: Team = team === 'radiant' ? 'dire' : 'radiant';
        let enemyMeleeAlive = false;
        let enemyRangedAlive = false;
        let enemyBarracksTotal = 0;
        for (const ent of this.entities.values()) {
          if (ent.kind === 'barracks' && ent.alive && ent.team === enemyTeam) {
            enemyBarracksTotal++;
            if (ent.lane === lane) {
              if (ent.barracksKind === 'melee') enemyMeleeAlive = true;
              else if (ent.barracksKind === 'ranged') enemyRangedAlive = true;
            }
          }
        }
        const isMega = enemyBarracksTotal === 0;
        const superMelee = !isMega && !enemyMeleeAlive;
        const superRanged = !isMega && !enemyRangedAlive;

        const start = team === 'radiant' ? wps[0] : wps[wps.length - 1];
        const nextPt = team === 'radiant' ? wps[1] : wps[wps.length - 2];
        const ldx = nextPt.x - start.x;
        const ldz = nextPt.z - start.z;
        const lLen = Math.hypot(ldx, ldz) || 1;
        const fwdX = ldx / lLen;
        const fwdZ = ldz / lLen;
        const dir = team === 'radiant' ? 1 : -1;
        for (let i = 0; i < unitCount; i++) {
          const role = unitRoles[i];
          const isSiege = false;
          const isRanged = role === 'ranged';
          const creepTier: CreepTier = isMega
            ? 'mega'
            : isRanged && superRanged
              ? 'super'
              : !isRanged && superMelee
                ? 'super'
                : 'normal';

          // Neat single-file column marching one behind another along the lane vector
          const rankOffset = -i * 2.25;
          const x = start.x + fwdX * rankOffset;
          const z = start.z + fwdZ * rankOffset;
          const y = groundHeightAt(x, z);
          const model = buildCreepModel(
            team,
            isRanged,
            this.textures.contactShadow,
            creepTier,
            isSiege ? 'siege' : isRanged ? 'ranged' : 'melee',
          );
          const scale = isSiege
            ? isMega
              ? 1.18
              : 1.04
            : isMega
              ? isRanged
                ? 1.24
                : 1.34
              : creepTier === 'super'
                ? isRanged
                  ? 1.16
                  : 1.22
                : 1.0;
          if (scale !== 1.0) model.root.scale.setScalar(scale);
          model.root.position.set(x, y, z);
          this.scene.add(model.root);

          const id = `creep-${team}-${lane}-${this.entitySeq++}`;
          const maxHp = isSiege
            ? isMega
              ? 680
              : creepTier === 'super'
                ? 560
                : 430
            : isMega
              ? isRanged
                ? 480
                : 720
              : isRanged
                ? superRanged
                  ? 360
                  : 210
                : superMelee
                  ? 560
                  : 340;
          const damage = isSiege
            ? isMega
              ? 68
              : creepTier === 'super'
                ? 56
                : 44
            : isMega
              ? isRanged
                ? 60
                : 52
              : isRanged
                ? superRanged
                  ? 44
                  : 24
                : superMelee
                  ? 38
                  : 21;
          const armor = isSiege
            ? isMega
              ? 5.0
              : 3.0
            : isMega
              ? isRanged
                ? 3.5
                : 5.5
              : isRanged
                ? superRanged
                  ? 2.5
                  : 1
                : superMelee
                  ? 4.5
                  : 2.5;
          const name = isSiege
            ? isMega
              ? 'Мега-катапульта'
              : 'Катапульта'
            : isMega
              ? isRanged
                ? 'Мега-маг'
                : 'Мега-воин'
              : isRanged
                ? superRanged
                  ? 'Супер-маг'
                  : 'Маг-крип'
                : superMelee
                  ? 'Супер-воин'
                  : 'Воин-крип';

          this.entities.set(id, {
            id,
            kind: 'creep',
            team,
            name,
            x,
            z,
            y,
            vx: 0,
            vz: 0,
            rotation: 0,
            radius: isSiege ? 1.15 : CREEP_RADIUS * (scale > 1.2 ? 1.15 : 1.0),
            hp: maxHp,
            maxHp,
            armor,
            damage,
            attackRange: isSiege ? 13.5 : isRanged ? 9.5 : 2.1,
            attackCooldown: isSiege ? 2.65 : isRanged ? 1.48 : 1.28,
            attackTimer: Math.random() * 0.4,
            isRanged,
            projectileSpeed: isSiege ? 14 : 17,
            moveSpeed: isSiege ? 2.95 : 3.2,
            alive: true,
            targetId: null,
            moveDest: null,
            attackMoveDest: null,
            stunTimer: 0,
            rootTimer: 0,
            slowTimer: 0,
            slowFactor: 1,
            hitFlash: 0,
            walkPhase: Math.random() * 6,
            attackAnim: 0,
            model,
            lane,
            waypointIdx: team === 'radiant' ? 1 : wps.length - 2,
            isRangedCreep: isRanged,
            isSiegeCreep: isSiege,
            goldReward: isSiege ? 105 : isMega ? 40 : superMelee || superRanged ? 52 : isRanged ? 72 : 58,
            xpReward: isSiege ? 115 : isMega ? 48 : superMelee || superRanged ? 60 : isRanged ? 80 : 65,
            creepSlotAngle: ((i * 2.15 + (dir > 0 ? 0 : Math.PI)) % (Math.PI * 2)),
            laneRankOffset: -i * 2.25,
            laneLateralOffset: 0,
            creepAggroTimer: 0,
            creepAggroCooldown: 0,
            lastTowerHitTime: -99,
            stuckTimer: 0,
            sidestepSign: i % 2 === 0 ? 1 : -1,
          });
        }
      });
    }

    // Furion Aghanim (Zhrolik's Scepter): spawn 1 lane treant per wave cycling top -> mid -> bot -> repeat
    // Moves at creep speed (3.2) with 2x HP & 2x damage of a normal treant.
    const cycleLanes: LaneId[] =
      this.gameMode === 'allmid' || this.gameMode === 'duel' ? ['mid'] : ['top', 'mid', 'bot'];
    const treantLane = cycleLanes[this.furionLaneTreantCycleIdx % cycleLanes.length];
    let spawnedAnyFurionTreant = false;
    for (const h of this.entities.values()) {
      if (h.kind !== 'hero' || h.isIllusion || h.classId !== 'furion' || !h.hasScepter) continue;
      if (h.team !== 'radiant' && h.team !== 'dire') continue;
      const wps = LANE_WAYPOINTS[treantLane];
      const spawnPt = h.team === 'radiant' ? wps[0] : wps[wps.length - 1];
      const eLvl = Math.max(1, h.abilityLevels?.[2] ?? 1);
      this.spawnTreants(h, spawnPt.x, spawnPt.z, 1, eLvl, {
        isLane: true,
        lane: treantLane,
        bypassCap: true,
      });
      spawnedAnyFurionTreant = true;
    }
    if (spawnedAnyFurionTreant) {
      this.furionLaneTreantCycleIdx = (this.furionLaneTreantCycleIdx + 1) % cycleLanes.length;
    }
  }

  private spawnRune(spotIdx: number, forcedType?: RuneType) {
    // Replace if spot already has rune
    const existing = this.runes.findIndex((r) => r.spotIdx === spotIdx);
    if (existing !== -1) {
      this.scene.remove(this.runes[existing].mesh);
      this.runes.splice(existing, 1);
    }
    const spot = RUNE_SPOTS[spotIdx];
    const pool: RuneType[] = ['haste', 'damage', 'regen'];
    const type = forcedType ?? pool[Math.floor(Math.random() * pool.length)];
    const mesh = buildRuneModel(type);
    const y = Math.max(-0.56, groundHeightAt(spot.x, spot.z)) + 0.25;
    mesh.position.set(spot.x, y, spot.z);
    this.scene.add(mesh);
    this.runes.push({
      id: `rune-${this.fxSeq++}`,
      type,
      spotIdx,
      x: spot.x,
      z: spot.z,
      mesh,
    });
  }

  // Handle minimap mouse interactions
  public handleMinimapPointer(normX: number, normY: number, isRightClick: boolean) {
    const wx = (normX - 0.5) * MAP_HALF * 2;
    const wz = (normY - 0.5) * MAP_HALF * 2;
    if (isRightClick && this.phase === 'playing') {
      const p = this.getPlayer();
      if (p && p.alive) {
        if (this.onlineRole === 'guest') {
          this.netSendInput?.({ kind: 'move', x: wx, z: wz });
        } else {
          p.targetId = null;
          p.attackMoveDest = null;
          p.moveDest = { x: wx, z: wz };
        }
        this.spawnMoveMarker(wx, wz, 0x34d399);
      }
    } else {
      this.camLocked = false;
      this.camDesiredTarget.set(wx, 0, wz);
    }
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const updateMouseWorld = (clientX: number, clientY: number) => {
      this.mouseClient.x = clientX;
      this.mouseClient.y = clientY;
      const rect = dom.getBoundingClientRect();
      _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNdc, this.camera);
      _groundPlane.constant = 0;
      if (_raycaster.ray.intersectPlane(_groundPlane, _vec3)) {
        const elev = groundHeightAt(_vec3.x, _vec3.z);
        if (Math.abs(elev) > 0.2) {
          _groundPlane.constant = -elev;
          _raycaster.ray.intersectPlane(_groundPlane, _vec3);
          _groundPlane.constant = 0;
        }
        this.mouseWorld.x = THREE.MathUtils.clamp(_vec3.x, -MAP_HALF + 2, MAP_HALF - 2);
        this.mouseWorld.z = THREE.MathUtils.clamp(_vec3.z, -MAP_HALF + 2, MAP_HALF - 2);
      }
    };

    const pickEnemyNearPoint = (wx: number, wz: number, team: EntityTeam): Entity | null => {
      let best: Entity | null = null;
      let bestDist = 3.2;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === team) continue;
        if ((ent.cycloneTimer ?? 0) > 0 || this.isUntargetableByUnits(ent)) continue;
        if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, team)) continue;
        if (!this.isEntityVisibleToTeam(ent, team)) continue;
        const d = Math.hypot(ent.x - wx, ent.z - wz) - ent.radius * 0.65;
        if (d < bestDist) {
          bestDist = d;
          best = ent;
        }
      }
      return best;
    };

    const ensureBoxEl = (): HTMLDivElement => {
      if (this.boxSelectEl && this.boxSelectEl.parentElement) return this.boxSelectEl;
      const el = document.createElement('div');
      el.style.position = 'fixed';
      el.style.pointerEvents = 'none';
      el.style.zIndex = '18';
      el.style.border = '1.5px solid rgba(52, 211, 153, 0.9)';
      el.style.background = 'rgba(16, 185, 129, 0.14)';
      el.style.boxShadow = '0 0 0 1px rgba(0, 0, 0, 0.35), inset 0 0 12px rgba(52, 211, 153, 0.16)';
      el.style.borderRadius = '2px';
      el.style.display = 'none';
      (dom.parentElement ?? document.body).appendChild(el);
      this.boxSelectEl = el;
      return el;
    };

    const projectToScreen = (x: number, y: number, z: number): { sx: number; sy: number } => {
      const rect = dom.getBoundingClientRect();
      _vec3.set(x, y, z).project(this.camera);
      return {
        sx: rect.left + (_vec3.x * 0.5 + 0.5) * rect.width,
        sy: rect.top + (-_vec3.y * 0.5 + 0.5) * rect.height,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      this.pointerInsideWindow = true;
      updateMouseWorld(e.clientX, e.clientY);
      if (this.isMiddleDragging && this.phase === 'playing') {
        const dx = e.clientX - this.lastDrag.x;
        const dy = e.clientY - this.lastDrag.y;
        this.lastDrag.x = e.clientX;
        this.lastDrag.y = e.clientY;
        this.camLocked = false;
        // Direct due-north Dota 2 camera grip drag: right = +X, down = +Z
        const scale = this.camZoom * 0.0024;
        this.camDesiredTarget.x -= dx * scale * 1.15;
        this.camDesiredTarget.z -= dy * scale * 1.45;
      }
      if (this.boxDragStart && this.phase === 'playing') {
        const dx = e.clientX - this.boxDragStart.x;
        const dy = e.clientY - this.boxDragStart.y;
        if (!this.boxDragging && Math.hypot(dx, dy) >= 7) {
          this.boxDragging = true;
        }
        if (this.boxDragging) {
          const el = ensureBoxEl();
          const left = Math.min(this.boxDragStart.x, e.clientX);
          const top = Math.min(this.boxDragStart.y, e.clientY);
          el.style.left = `${left}px`;
          el.style.top = `${top}px`;
          el.style.width = `${Math.abs(dx)}px`;
          el.style.height = `${Math.abs(dy)}px`;
          el.style.display = 'block';
        }
      }
    };

    const onPointerLeave = () => {
      this.pointerInsideWindow = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      voiceEngine.unlock();
      if (this.phase !== 'playing') return;
      updateMouseWorld(e.clientX, e.clientY);

      if (e.button === 1) {
        this.isMiddleDragging = true;
        this.lastDrag.x = e.clientX;
        this.lastDrag.y = e.clientY;
        e.preventDefault();
        return;
      }

      const p = this.getPlayer();
      if (!p) return;
      if (!p.alive) {
        // Dead hero can still select & command living summons (spiderlings, treants, illusions)!
        const livingSummons = this.getSelectedControllableUnits().filter((u) => u.id !== p.id && u.alive);
        if (e.button === 2) {
          this.pendingAbilityKey = null;
          this.pendingAttackMove = false;
          this.pendingItemSlot = null;
          if (livingSummons.length > 0) {
            const enemy = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, p.team);
            if (enemy) {
              for (const u of livingSummons) {
                u.targetId = enemy.id;
                u.moveDest = null;
                u.attackMoveDest = null;
              }
              this.spawnMoveMarker(enemy.x, enemy.z, 0xef4444);
            } else {
              const count = livingSummons.length;
              livingSummons.forEach((u, idx) => {
                u.targetId = null;
                u.attackMoveDest = null;
                const spread = count > 1 ? (idx - (count - 1) / 2) * 1.25 : 0;
                u.moveDest = {
                  x: THREE.MathUtils.clamp(this.mouseWorld.x + spread, -MAP_HALF + 2, MAP_HALF - 2),
                  z: THREE.MathUtils.clamp(this.mouseWorld.z + (idx % 2 === 0 ? 0.6 : -0.6) * (count > 1 ? 1 : 0), -MAP_HALF + 2, MAP_HALF - 2),
                };
              });
              this.spawnMoveMarker(this.mouseWorld.x, this.mouseWorld.z, 0x34d399);
            }
          }
          return;
        }
        if (e.button === 0) {
          if (this.pendingAttackMove) {
            this.pendingAttackMove = false;
            if (livingSummons.length > 0) {
              const enemy = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, p.team);
              for (const u of livingSummons) {
                if (enemy) {
                  u.targetId = enemy.id;
                  u.moveDest = null;
                  u.attackMoveDest = null;
                } else {
                  u.targetId = null;
                  u.moveDest = null;
                  u.attackMoveDest = { x: this.mouseWorld.x, z: this.mouseWorld.z };
                }
              }
              this.spawnMoveMarker(this.mouseWorld.x, this.mouseWorld.z, 0xf87171);
            }
            return;
          }
          const clickedOwn = this.pickControllableNearPoint(this.mouseWorld.x, this.mouseWorld.z, p);
          if (clickedOwn) {
            this.inspectedEntityId = null;
            if (e.shiftKey) {
              if (this.selectedUnitIds.has(clickedOwn.id)) {
                if (this.selectedUnitIds.size > 1) this.selectedUnitIds.delete(clickedOwn.id);
              } else {
                this.selectedUnitIds.add(clickedOwn.id);
              }
            } else {
              this.selectedUnitIds.clear();
              this.selectedUnitIds.add(clickedOwn.id);
            }
            this.emitHud();
            return;
          }
          const enemy = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, p.team);
          if (enemy && this.computeEntityVisibility(enemy, enemy.x, enemy.z)) {
            this.inspectedEntityId = enemy.id;
            this.emitHud();
          } else {
            this.inspectedEntityId = null;
            this.emitHud();
          }
        }
        return;
      }

      // Right-click: Move or Attack selected units (or manually steer your courier when selected!)
      if (e.button === 2) {
        this.pendingAbilityKey = null;
        this.pendingAttackMove = false;
        this.pendingItemSlot = null;
        const myCourier = this.getPlayerCourier(p);
        if (myCourier && myCourier.alive && this.selectedUnitIds.has(myCourier.id)) {
          const dToHero = Math.hypot(p.x - this.mouseWorld.x, p.z - this.mouseWorld.z);
          if (p.alive && dToHero < Math.max(2.6, p.radius + 1.4)) {
            this.courierDeliverForHero(p);
          } else {
            myCourier.courierState = 'manual';
            myCourier.moveDest = {
              x: THREE.MathUtils.clamp(this.mouseWorld.x, -MAP_HALF + 2, MAP_HALF - 2),
              z: THREE.MathUtils.clamp(this.mouseWorld.z, -MAP_HALF + 2, MAP_HALF - 2),
            };
            this.spawnMoveMarker(myCourier.moveDest.x, myCourier.moveDest.z, 0xfacc15);
          }
          this.emitHud();
          return;
        }
        // Right-click move when a training dummy is selected
        for (const sid of this.selectedUnitIds) {
          const selEnt = this.entities.get(sid);
          if (selEnt && selEnt.alive && selEnt.isDummy) {
            selEnt.moveDest = {
              x: THREE.MathUtils.clamp(this.mouseWorld.x, -MAP_HALF + 2, MAP_HALF - 2),
              z: THREE.MathUtils.clamp(this.mouseWorld.z, -MAP_HALF + 2, MAP_HALF - 2),
            };
            this.spawnMoveMarker(selEnt.moveDest.x, selEnt.moveDest.z, 0xfacc15);
            this.emitHud();
            return;
          }
        }
        // Right-click move / attack when an enemy hero is selected in demo mode (AI off)
        const demoEnemy = this.getSelectedDemoEnemyHero();
        if (demoEnemy) {
          const enemyOfDemo = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, demoEnemy.team);
          if (enemyOfDemo) {
            demoEnemy.targetId = enemyOfDemo.id;
            demoEnemy.moveDest = null;
            demoEnemy.attackMoveDest = null;
            this.spawnMoveMarker(enemyOfDemo.x, enemyOfDemo.z, 0xef4444);
          } else {
            demoEnemy.targetId = null;
            demoEnemy.attackMoveDest = null;
            demoEnemy.moveDest = {
              x: THREE.MathUtils.clamp(this.mouseWorld.x, -MAP_HALF + 2, MAP_HALF - 2),
              z: THREE.MathUtils.clamp(this.mouseWorld.z, -MAP_HALF + 2, MAP_HALF - 2),
            };
            this.spawnMoveMarker(demoEnemy.moveDest.x, demoEnemy.moveDest.z, 0xfacc15);
          }
          this.emitHud();
          return;
        }
        // Right-click to pick up a dropped item on the ground
        const groundPick = this.findGroundItemNear(this.mouseWorld.x, this.mouseWorld.z, 2.8);
        if (groundPick) {
          const dPickup = Math.hypot(groundPick.x - p.x, groundPick.z - p.z);
          if (dPickup <= 4.6) {
            this.pickupGroundItem(p, groundPick);
          } else {
            p.moveDest = { x: groundPick.x, z: groundPick.z };
            p.targetId = null;
            p.attackMoveDest = null;
            this.spawnMoveMarker(groundPick.x, groundPick.z, 0x4ade80);
          }
          this.emitHud();
          return;
        }
        const enemy = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, p.team);
        const selUnits = this.getSelectedControllableUnits();
        if (enemy) {
          if (this.onlineRole === 'guest') {
            this.netSendInput?.({ kind: 'attack', targetId: enemy.id });
          } else {
            for (const u of selUnits) {
              if (e.shiftKey && (u.moveDest || u.targetId || u.attackMoveDest || (u.tpTimer ?? 0) > 0 || (u.rearmTimer ?? 0) > 0 || u.pendingCast)) {
                u.commandQueue = u.commandQueue ?? [];
                u.commandQueue.push({ kind: 'attack', targetId: enemy.id });
                continue;
              }
              if (u.pendingCast) continue;
              u.commandQueue = [];
              u.pendingWardDrop = null;
              u.pendingMoveCast = null;
              u.targetId = enemy.id;
              u.moveDest = null;
              u.attackMoveDest = null;
            }
          }
          this.spawnMoveMarker(enemy.x, enemy.z, e.shiftKey ? 0x38bdf8 : 0xef4444);
          if (p.classId && selUnits.some((u) => u.id === p.id)) {
            voiceEngine.playHeroLine(p.classId, 'attack', p.team === 'dire' ? 'dire' : 'radiant');
          }
        } else {
          if (this.onlineRole === 'guest') {
            this.netSendInput?.({ kind: 'move', x: this.mouseWorld.x, z: this.mouseWorld.z });
          } else {
            const count = selUnits.length;
            selUnits.forEach((u, idx) => {
              const spread = count > 1 ? (idx - (count - 1) / 2) * 1.25 : 0;
              const destX = THREE.MathUtils.clamp(this.mouseWorld.x + spread, -MAP_HALF + 2, MAP_HALF - 2);
              const destZ = THREE.MathUtils.clamp(
                this.mouseWorld.z + (idx % 2 === 0 ? 0.6 : -0.6) * (count > 1 ? 1 : 0),
                -MAP_HALF + 2,
                MAP_HALF - 2,
              );
              if (e.shiftKey && (u.moveDest || u.targetId || u.attackMoveDest || (u.tpTimer ?? 0) > 0 || (u.rearmTimer ?? 0) > 0 || u.pendingCast)) {
                u.commandQueue = u.commandQueue ?? [];
                u.commandQueue.push({ kind: 'move', x: destX, z: destZ });
                return;
              }
              if (u.pendingCast) return;
              u.commandQueue = [];
              u.pendingWardDrop = null;
              u.pendingMoveCast = null;
              u.targetId = null;
              u.attackMoveDest = null;
              u.moveDest = { x: destX, z: destZ };
            });
          }
          this.spawnMoveMarker(this.mouseWorld.x, this.mouseWorld.z, e.shiftKey ? 0x38bdf8 : 0x34d399);
          if (p.classId && selUnits.some((u) => u.id === p.id)) {
            voiceEngine.playHeroLine(p.classId, 'move', p.team === 'dire' ? 'dire' : 'radiant');
          }
        }
        return;
      }

      // Left-click: pending item (Tango/Blink/Force/Hex/Ethereal), pending ability, attack-move, or attack enemy
      if (e.button === 0) {
        if (this.pendingItemSlot !== null) {
          const slotIdx = this.pendingItemSlot;
          const itemCaster = this.getActivePlayerHero() ?? p;
          const slot = itemCaster.inventory?.[slotIdx];
          const item = slot ? ITEMS_BY_ID[slot.itemId] : null;
          if (item?.id === 'tango' || item?.id === 'quelling_blade') {
            const tree = this.findNearestTree(this.mouseWorld.x, this.mouseWorld.z, 4.5);
            if (tree) {
              if (Math.hypot(tree.x - itemCaster.x, tree.z - itemCaster.z) <= (item.active?.range ?? 7.5)) {
                if (this.onlineRole === 'guest') {
                  this.netSendInput?.({ kind: 'useItem', slot: slotIdx, x: tree.x, z: tree.z, ...(itemCaster.isTempestDouble ? { casterId: itemCaster.id } : {}) });
                  this.pendingItemSlot = null;
                  this.emitHud();
                } else {
                  this.chopTreeWithTango(itemCaster, tree, slotIdx);
                }
              } else {
                this.addFloat(tree.x, tree.y + 3.0, tree.z, 'Too far!', '#fde047', 13);
              }
            } else {
              this.pendingItemSlot = null;
              this.emitHud();
            }
          } else if (item?.active) {
            if (e.shiftKey && (itemCaster.moveDest || itemCaster.targetId || itemCaster.attackMoveDest || (itemCaster.tpTimer ?? 0) > 0 || (itemCaster.rearmTimer ?? 0) > 0 || itemCaster.pendingCast)) {
              itemCaster.commandQueue = itemCaster.commandQueue ?? [];
              itemCaster.commandQueue.push({ kind: 'item', slot: slotIdx, x: this.mouseWorld.x, z: this.mouseWorld.z });
              this.spawnMoveMarker(this.mouseWorld.x, this.mouseWorld.z, 0x38bdf8);
              this.pendingItemSlot = null;
              this.emitHud();
            } else if (this.onlineRole === 'guest') {
              this.netSendInput?.({ kind: 'useItem', slot: slotIdx, x: this.mouseWorld.x, z: this.mouseWorld.z, ...(itemCaster.isTempestDouble ? { casterId: itemCaster.id } : {}) });
              this.pendingItemSlot = null;
              this.emitHud();
            } else {
              this.executeActiveItem(itemCaster, slotIdx, this.mouseWorld);
            }
          } else {
            this.pendingItemSlot = null;
            this.emitHud();
          }
          return;
        }
        if (this.pendingAbilityKey && p.classId) {
          const idx = ['Q', 'W', 'E', 'R'].indexOf(this.pendingAbilityKey);
          const caster = this.getActivePlayerHero() ?? p;
          if (idx !== -1 && caster.alive) {
            if (!caster.isTempestDouble && e.shiftKey && (caster.moveDest || caster.targetId || caster.attackMoveDest || (caster.tpTimer ?? 0) > 0 || (caster.rearmTimer ?? 0) > 0 || caster.pendingCast)) {
              caster.commandQueue = caster.commandQueue ?? [];
              caster.commandQueue.push({ kind: 'cast', idx, x: this.mouseWorld.x, z: this.mouseWorld.z });
              this.spawnMoveMarker(this.mouseWorld.x, this.mouseWorld.z, 0x38bdf8);
            } else if (this.onlineRole === 'guest') {
              this.netSendInput?.({
                kind: 'cast',
                idx,
                x: this.mouseWorld.x,
                z: this.mouseWorld.z,
                ...(caster.isTempestDouble ? { casterId: caster.id } : {}),
              });
            } else {
              this.castAbility(caster, idx, this.mouseWorld);
            }
          }
          this.pendingAbilityKey = null;
          this.emitHud();
          return;
        }
        if (this.pendingAttackMove) {
          this.pendingAttackMove = false;
          const enemy = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, p.team);
          if (enemy) {
            if (e.shiftKey && (p.moveDest || p.targetId || p.attackMoveDest || (p.tpTimer ?? 0) > 0 || (p.rearmTimer ?? 0) > 0 || p.pendingCast)) {
              p.commandQueue = p.commandQueue ?? [];
              p.commandQueue.push({ kind: 'attack', targetId: enemy.id });
            } else if (this.onlineRole === 'guest') {
              this.netSendInput?.({ kind: 'attack', targetId: enemy.id });
            } else {
              if (p.pendingCast) return;
              p.commandQueue = [];
              p.targetId = enemy.id;
              p.moveDest = null;
              p.attackMoveDest = null;
            }
          } else {
            if (e.shiftKey && (p.moveDest || p.targetId || p.attackMoveDest || (p.tpTimer ?? 0) > 0 || (p.rearmTimer ?? 0) > 0 || p.pendingCast)) {
              p.commandQueue = p.commandQueue ?? [];
              p.commandQueue.push({ kind: 'attackMove', x: this.mouseWorld.x, z: this.mouseWorld.z });
            } else if (this.onlineRole === 'guest') {
              this.netSendInput?.({ kind: 'attackMove', x: this.mouseWorld.x, z: this.mouseWorld.z });
            } else {
              if (p.pendingCast) return;
              p.commandQueue = [];
              p.targetId = null;
              p.moveDest = null;
              p.attackMoveDest = { x: this.mouseWorld.x, z: this.mouseWorld.z };
            }
          }
          this.spawnMoveMarker(this.mouseWorld.x, this.mouseWorld.z, e.shiftKey ? 0x38bdf8 : 0xf87171);
          return;
        }

        // Arm box-selection drag on LMB down (resolved on pointerup if dragged >= 7px)
        this.boxDragStart = { x: e.clientX, y: e.clientY };
        this.boxDragging = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 1) this.isMiddleDragging = false;
      if (e.button === 0 && this.boxDragStart) {
        const start = this.boxDragStart;
        const wasBoxDrag = this.boxDragging;
        this.boxDragStart = null;
        this.boxDragging = false;
        if (this.boxSelectEl) this.boxSelectEl.style.display = 'none';

        const p = this.getPlayer();
        if (!p || this.phase !== 'playing') return;

        if (wasBoxDrag) {
          const minX = Math.min(start.x, e.clientX);
          const maxX = Math.max(start.x, e.clientX);
          const minY = Math.min(start.y, e.clientY);
          const maxY = Math.max(start.y, e.clientY);
          const inside: Entity[] = [];
          for (const u of this.getControllableUnits(p)) {
            if (!u.alive || (u.cycloneTimer ?? 0) > 0) continue;
            const sc = projectToScreen(u.x, u.y + 1.0, u.z);
            if (sc.sx >= minX && sc.sx <= maxX && sc.sy >= minY && sc.sy <= maxY) {
              inside.push(u);
            }
          }
          if (inside.length > 0) {
            this.inspectedEntityId = null;
            if (!e.shiftKey) this.selectedUnitIds.clear();
            for (const u of inside) this.selectedUnitIds.add(u.id);
            this.emitHud();
          }
          return;
        }

        // Plain click: inspect enemy / select own controllable unit / inspect ANY ally (hero, courier, tower, barracks, ancient, creep, spiderling)
        updateMouseWorld(e.clientX, e.clientY);
        const enemy = pickEnemyNearPoint(this.mouseWorld.x, this.mouseWorld.z, p.team);
        const clickedOwn = this.pickControllableNearPoint(this.mouseWorld.x, this.mouseWorld.z, p);

        // Allow clicking allied heroes, couriers, structures, creeps & summons!
        let allyPick: Entity | null = null;
        let bestAllyD = 3.6;
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.id === p.id || ent.team !== p.team) continue;
          if ((ent.cycloneTimer ?? 0) > 0) continue;
          if (ent.kind === 'ward') continue;
          const d = Math.hypot(ent.x - this.mouseWorld.x, ent.z - this.mouseWorld.z) - ent.radius * 0.5;
          const prioBonus = ent.kind === 'hero' ? -0.9 : ent.kind === 'courier' ? -0.5 : 0;
          if (d + prioBonus < bestAllyD && d < Math.max(3.6, ent.radius + 1.2)) {
            bestAllyD = d + prioBonus;
            allyPick = ent;
          }
        }

        // Pick closest among enemy / own / ally (left-clicking your own courier or training dummy selects & controls it!)
        let dummyPick: Entity | null = null;
        let bestDummyD = 3.2;
        for (const ent of this.entities.values()) {
          if (!ent.alive || !ent.isDummy) continue;
          if ((ent.cycloneTimer ?? 0) > 0) continue;
          const d = Math.hypot(ent.x - this.mouseWorld.x, ent.z - this.mouseWorld.z) - ent.radius * 0.5;
          if (d < bestDummyD) {
            bestDummyD = d;
            dummyPick = ent;
          }
        }
        if (dummyPick) {
          this.selectedUnitIds.clear();
          this.selectedUnitIds.add(dummyPick.id);
          this.inspectedEntityId = dummyPick.id;
          this.spawnRingFx(dummyPick.x, dummyPick.z, 1.5, 0xfacc15, 0.35);
          this.emitHud();
          return;
        }
        const myCourier = this.getPlayerCourier(p);
        if (myCourier && myCourier.alive && allyPick?.id === myCourier.id && (!enemy || Math.hypot(myCourier.x - this.mouseWorld.x, myCourier.z - this.mouseWorld.z) < Math.hypot(enemy.x - this.mouseWorld.x, enemy.z - this.mouseWorld.z))) {
          this.selectCourierUnit(false);
          this.spawnRingFx(myCourier.x, myCourier.z, 1.35, 0xfacc15, 0.35);
          return;
        }
        if (clickedOwn && (!enemy || Math.hypot(clickedOwn.x - this.mouseWorld.x, clickedOwn.z - this.mouseWorld.z) <= Math.hypot(enemy.x - this.mouseWorld.x, enemy.z - this.mouseWorld.z))) {
          this.inspectedEntityId = null;
          if (e.shiftKey) {
            if (this.selectedUnitIds.has(clickedOwn.id)) {
              if (this.selectedUnitIds.size > 1) this.selectedUnitIds.delete(clickedOwn.id);
            } else {
              this.selectedUnitIds.add(clickedOwn.id);
            }
          } else {
            this.selectedUnitIds.clear();
            this.selectedUnitIds.add(clickedOwn.id);
          }
          this.emitHud();
        } else if (allyPick && (!enemy || Math.hypot(allyPick.x - this.mouseWorld.x, allyPick.z - this.mouseWorld.z) < Math.hypot(enemy.x - this.mouseWorld.x, enemy.z - this.mouseWorld.z))) {
          this.inspectedEntityId = allyPick.id;
          this.spawnRingFx(allyPick.x, allyPick.z, Math.max(1.2, allyPick.radius * 1.15), 0x4ade80, 0.35);
          this.emitHud();
        } else if (enemy && this.computeEntityVisibility(enemy, enemy.x, enemy.z)) {
          if (this.gameMode === 'demo' && !this.demoEnemyAi && enemy.kind === 'hero' && !enemy.isIllusion) {
            this.selectedUnitIds.clear();
            this.selectedUnitIds.add(enemy.id);
            this.inspectedEntityId = enemy.id;
            this.spawnRingFx(enemy.x, enemy.z, Math.max(1.4, enemy.radius * 1.2), 0xfacc15, 0.35);
          } else {
            this.inspectedEntityId = enemy.id;
            this.spawnRingFx(enemy.x, enemy.z, Math.max(1.2, enemy.radius * 1.15), 0xf87171, 0.35);
          }
          this.emitHud();
        } else if (this.inspectedEntityId) {
          this.inspectedEntityId = null;
          this.emitHud();
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (_e: WheelEvent) => {
      // Camera zoom is controlled via Settings slider instead of mouse wheel
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore hotkeys while typing or rebinding inside an input/modal capture
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.dataset.rebinding === 'true')) {
        return;
      }

      this.keys.add(e.code);
      if (e.code === 'Escape') {
        if (this.pendingAbilityKey || this.pendingAttackMove || this.pendingItemSlot !== null) {
          this.pendingAbilityKey = null;
          this.pendingAttackMove = false;
          this.pendingItemSlot = null;
          this.emitHud();
        } else if (this.phase === 'playing' || this.phase === 'paused') {
          this.togglePause();
        }
        return;
      }

      if (this.phase !== 'playing') return;

      const p = this.getPlayer();
      if (e.code === this.keybinds.selectAllUnits) {
        e.preventDefault();
        this.selectAllUnits();
        return;
      }
      if (e.code === this.keybinds.selectOtherUnits) {
        e.preventDefault();
        this.selectOtherUnits();
        return;
      }
      if (e.code === 'Tab' && p) {
        const hasDouble = this.getControllableUnits(p).some((u) => u.isTempestDouble && u.alive);
        if (hasDouble) {
          e.preventDefault();
          this.cycleControlledHero();
          return;
        }
      }
      if (!p || !p.alive || !p.classId) {
        if (e.code === 'KeyY') {
          this.toggleCameraLock();
          return;
        }
        if (p) {
          // Allow control groups, attack-move, and stop on living summons even while hero is dead
          const cgIdxDead = this.keybinds.controlGroups.indexOf(e.code);
          if (cgIdxDead !== -1 && !e.altKey) {
            const gNum = cgIdxDead + 1;
            e.preventDefault();
            if (e.ctrlKey || e.metaKey) this.assignControlGroup(gNum);
            else this.selectControlGroup(gNum);
            return;
          }
          const livingSummons = this.getSelectedControllableUnits().filter((u) => u.id !== p.id && u.alive);
          if (e.code === 'KeyA' && !e.ctrlKey && !e.altKey && livingSummons.length > 0) {
            this.pendingAttackMove = true;
            this.pendingAbilityKey = null;
            this.pendingItemSlot = null;
            this.emitHud();
            return;
          }
          if (e.code === 'KeyS' && !e.ctrlKey && !e.altKey && livingSummons.length > 0) {
            for (const u of livingSummons) {
              u.moveDest = null;
              u.attackMoveDest = null;
              u.targetId = null;
            }
            return;
          }
        }
        return;
      }

      if (e.code === this.keybinds.selectHero) {
        e.preventDefault();
        this.selectHeroUnit();
        this.centerCameraOnHero();
        return;
      }
      if (e.code === this.keybinds.glyph) {
        e.preventDefault();
        this.activateGlyph();
        return;
      }
      if (e.code === this.keybinds.selectCourier) {
        e.preventDefault();
        this.selectCourierUnit(true);
        return;
      }
      if (e.code === this.keybinds.courierDeliver) {
        e.preventDefault();
        this.courierDeliver();
        return;
      }
      // Control groups: Ctrl+boundKey assigns & persists; boundKey recalls (double-tap centers camera)
      const cgIdx = this.keybinds.controlGroups.indexOf(e.code);
      if (cgIdx !== -1 && !e.altKey) {
        const gNum = cgIdx + 1;
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) {
          this.assignControlGroup(gNum);
        } else {
          this.selectControlGroup(gNum);
        }
        return;
      }
      if (e.code === 'KeyY') {
        this.toggleCameraLock();
        return;
      }
      if (e.code === 'KeyA' && !e.ctrlKey && !e.altKey) {
        this.pendingAttackMove = true;
        this.pendingAbilityKey = null;
        this.pendingItemSlot = null;
        this.emitHud();
        return;
      }
      if (e.code === 'KeyS' && !e.ctrlKey && !e.altKey) {
        // Stop courier if selected, otherwise stop hero & cancel channels
        const myCourier = this.getPlayerCourier(p);
        if (myCourier && myCourier.alive && this.selectedUnitIds.has(myCourier.id)) {
          myCourier.courierState = 'idle';
          myCourier.moveDest = null;
          myCourier.vx = 0;
          myCourier.vz = 0;
          this.emitHud();
          return;
        }
        for (const sid of this.selectedUnitIds) {
          const selEnt = this.entities.get(sid);
          if (selEnt && selEnt.alive && selEnt.isDummy) {
            selEnt.moveDest = null;
            selEnt.vx = 0;
            selEnt.vz = 0;
            return;
          }
        }
        const stopDemoEnemy = this.getSelectedDemoEnemyHero();
        if (stopDemoEnemy) {
          stopDemoEnemy.moveDest = null;
          stopDemoEnemy.attackMoveDest = null;
          stopDemoEnemy.targetId = null;
          stopDemoEnemy.vx = 0;
          stopDemoEnemy.vz = 0;
          return;
        }
        if (this.onlineRole === 'guest') {
          this.netSendInput?.({ kind: 'stop' });
        } else {
          p.pendingCast = null;
          p.pendingMoveCast = null;
          p.pendingWardDrop = null;
          p.moveDest = null;
          p.attackMoveDest = null;
          p.targetId = null;
          if ((p.tpTimer ?? 0) > 0) {
            p.tpTimer = 0;
            p.tpDest = null;
          }
        }
        return;
      }

      // Custom ability hotkeys (default Q W E R)
      // Ctrl + skill key = level up skill; Alt + skill key = self-cast when possible
      const abKeys: ('Q' | 'W' | 'E' | 'R')[] = ['Q', 'W', 'E', 'R'];
      const abIdx = abKeys.findIndex((k) => this.keybinds.abilities[k] === e.code);
      if (abIdx !== -1) {
        if (p.classId === 'shadow_fiend') {
          if (e.ctrlKey) {
            e.preventDefault();
            this.levelUpAbility(abIdx === 1 || abIdx === 2 ? 0 : abIdx);
            return;
          }
          if (abIdx === 1 || abIdx === 2) {
            const qAb = HERO_CLASSES.shadow_fiend.abilities[0];
            if (
              (p.abilityLevels?.[0] ?? 0) === 0 &&
              canLevelUpHeroSkill(p.level ?? 1, 0, 0, qAb.maxLevel, p.skillPoints ?? 0)
            ) {
              this.levelUpAbility(0);
            } else {
              this.castSubAbility(abIdx === 1 ? 'D' : 'F', this.mouseWorld);
            }
            return;
          }
        }
        if (e.ctrlKey) {
          e.preventDefault();
          this.levelUpAbility(abIdx);
          return;
        }
        const caster = this.getActivePlayerHero() ?? p;
        const ab = HERO_CLASSES[caster.classId ?? p.classId].abilities[abIdx];
        if (ab?.isPassive) {
          if (
            (p.abilityLevels?.[abIdx] ?? 0) === 0 &&
            canLevelUpHeroSkill(p.level ?? 1, abIdx, 0, ab.maxLevel, p.skillPoints ?? 0)
          ) {
            this.levelUpAbility(abIdx);
          }
          return;
        }
        if (e.altKey && ab) {
          e.preventDefault();
          if (this.onlineRole === 'guest') {
            this.netSendInput?.({
              kind: 'cast',
              idx: abIdx,
              x: caster.x,
              z: caster.z,
              ...(caster.isTempestDouble ? { casterId: caster.id } : {}),
            });
          } else {
            this.castAbility(caster, abIdx, { x: caster.x, z: caster.z });
          }
          return;
        }
        if (
          !caster.isTempestDouble &&
          (p.abilityLevels?.[abIdx] ?? 0) === 0 &&
          canLevelUpHeroSkill(p.level ?? 1, abIdx, 0, ab.maxLevel, p.skillPoints ?? 0)
        ) {
          this.levelUpAbility(abIdx);
        } else if (ab) {
          const targetPt = ab.targetType === 'self' ? { x: caster.x, z: caster.z } : this.mouseWorld;
          if (this.onlineRole === 'guest') {
            this.netSendInput?.({
              kind: 'cast',
              idx: abIdx,
              x: targetPt.x,
              z: targetPt.z,
              ...(caster.isTempestDouble ? { casterId: caster.id } : {}),
            });
          } else {
            this.castAbility(caster, abIdx, targetPt);
          }
        }
        return;
      }

      // Extra sub-ability slots D/F (Ember Spirit D = Activate Remnant; Shadow Fiend D = Presence passive, F = Necromastery passive)
      if (e.code === 'KeyD') {
        if (p.classId === 'ember_spirit' || p.classId === 'spectre' || p.classId === 'earth_spirit') {
          this.castSubAbility('D', this.mouseWorld);
          return;
        }
        if (p.classId === 'shadow_fiend') {
          const ab2 = HERO_CLASSES.shadow_fiend.abilities[2];
          if (
            e.ctrlKey ||
            ((p.abilityLevels?.[2] ?? 0) === 0 &&
              canLevelUpHeroSkill(p.level ?? 1, 2, 0, ab2.maxLevel, p.skillPoints ?? 0))
          ) {
            e.preventDefault();
            this.levelUpAbility(2);
          }
          return;
        }
      }
      if (e.code === 'KeyF' && p.classId === 'earth_spirit') {
        this.castSubAbility('F', this.mouseWorld);
        return;
      }
      if (e.code === 'KeyF' && p.classId === 'shadow_fiend') {
        const ab1 = HERO_CLASSES.shadow_fiend.abilities[1];
        if (
          e.ctrlKey ||
          ((p.abilityLevels?.[1] ?? 0) === 0 &&
            canLevelUpHeroSkill(p.level ?? 1, 1, 0, ab1.maxLevel, p.skillPoints ?? 0))
        ) {
          e.preventDefault();
          this.levelUpAbility(1);
        }
        return;
      }

      // Custom item slot hotkeys (default Z X C V B N; Space is free to bind!)
      // Alt + item key = self-cast (for Traveler's/TP -> teleports straight to fountain!)
      const itemSlotIdx = this.keybinds.items.indexOf(e.code);
      if (itemSlotIdx !== -1) {
        e.preventDefault();
        if (e.altKey) {
          const itemCaster = this.getActivePlayerHero() ?? p;
          this.useItemSlot(itemSlotIdx, { x: itemCaster.x, z: itemCaster.z }, true);
        } else {
          this.useItemSlot(itemSlotIdx);
        }
        return;
      }

      if (e.code === 'Equal' || (e.ctrlKey && e.code === 'KeyU')) {
        e.preventDefault();
        this.levelUpAttributeBonus();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.resizeOverlay();
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    // Cleanup hook
    this.unbindEvents = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private unbindEvents: () => void = () => {};

  private resizeOverlay() {
    const maxDpr = isSoftwareGl || this.autoPerfDrop
      ? 1
      : this.settings.quality === 'ultra'
        ? 1.75
        : this.settings.quality === 'high'
          ? 1.25
          : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.overlayCanvas.width = Math.max(1, Math.floor(w * dpr));
    this.overlayCanvas.height = Math.max(1, Math.floor(h * dpr));
    this.overlayCanvas.style.width = `${w}px`;
    this.overlayCanvas.style.height = `${h}px`;
    this.overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setHoveredAbility(key: 'Q' | 'W' | 'E' | 'R' | 'D' | 'F' | null) {
    this.hoveredAbilityKey = key;
  }

  public castSubAbility(key: 'D' | 'F', targetPt?: Vec2) {
    const p = this.getPlayer();
    if (!p || !p.classId || !p.alive || p.stunTimer > 0) return;
    if ((p.fearTimer ?? 0) > 0) return;
    if (this.onlineRole === 'guest') {
      const pt = targetPt ?? { x: p.x, z: p.z };
      this.netSendInput?.({ kind: 'castSub', key, x: pt.x, z: pt.z });
      return;
    }
    this.castSubAbilityForEntity(p, key, targetPt);
  }

  private castSubAbilityForEntity(p: Entity, key: 'D' | 'F', _targetPt?: Vec2) {
    if (!p.classId || !p.alive || p.stunTimer > 0) return;
    if ((p.fearTimer ?? 0) > 0) return;
    // Active cast wind-up (e.g. Shadowraze) can only be canceled via Stop action button
    if (p.pendingCast) return;
    if ((p.silencedTimer ?? 0) > 0 || (p.hexTimer ?? 0) > 0 || (p.rearmTimer ?? 0) > 0) {
      this.emitSfx('error', p.x, p.z, { to: p.id });
      return;
    }
    const isDemoFree = this.gameMode === 'demo' && this.demoFreeSpells && p.isPlayer;
    if (key === 'D' && p.classId === 'ember_spirit') {
      if ((p.subCdD ?? 0) > 0 && !isDemoFree) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        return;
      }
      const activeRems = (p.emberRemnants ?? []).filter((r) => this.zones.some((z) => z.id === r.zoneId));
      p.emberRemnants = activeRems;
      if (activeRems.length === 0) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        this.addFloat(p.x, p.y + 3.2, p.z, 'Нет активных копий!', '#fdba74', 12);
        return;
      }
      const rLvl = Math.max(1, p.abilityLevels?.[3] ?? 1);
      const ab = HERO_CLASSES[p.classId].abilities[3];
      const dmgRem = ab.baseDamage + (rLvl - 1) * ab.damagePerLevel;
      const queue = activeRems.map((r) => {
        const z = this.zones.find((zz) => zz.id === r.zoneId);
        return { x: z ? z.x : r.x, z: z ? z.z : r.z, zoneId: r.zoneId };
      });
      p.pendingCast = null;
      p.emberRemnants = [];
      const dashSpeed = p.hasScepter ? Math.max(48, p.moveSpeed * 9.5) : 36;
      p.emberRemnantDash = { queue, dmg: dmgRem, speed: dashSpeed, abDef: ab };
      p.rootTimer = 0;
      p.slowTimer = 0;
      p.slowFactor = 1;
      p.invulnTimer = Math.max(p.invulnTimer ?? 0, 0.25);
      p.moveDest = null;
      p.attackMoveDest = null;
      p.targetId = null;
      this.clearUnitAggroOn(p);
      this.emitSfx('remnant', p.x, p.z);
      this.addFloat(p.x, p.y + 3.4, p.z, 'АКТИВАЦИЯ КОПИЙ!', '#fb923c', 14);
      if (p.isPlayer) this.emitHud();
    } else if (key === 'D' && p.classId === 'spectre') {
      if ((p.subCdD ?? 0) > 0 && !isDemoFree) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        return;
      }
      const hauntIlls: Entity[] = [];
      for (const e of this.entities.values()) {
        if (e.alive && e.isIllusion && e.isHauntIllusion && e.ownerId === p.id) {
          hauntIlls.push(e);
        }
      }
      if (hauntIlls.length === 0) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        this.addFloat(p.x, p.y + 3.2, p.z, 'Нет активных иллюзий Haunt!', '#e879f9', 12);
        return;
      }
      const refX = _targetPt ? _targetPt.x : p.x;
      const refZ = _targetPt ? _targetPt.z : p.z;
      let pick = hauntIlls[0];
      let bestD = Math.hypot(pick.x - refX, pick.z - refZ);
      for (let i = 1; i < hauntIlls.length; i++) {
        const d = Math.hypot(hauntIlls[i].x - refX, hauntIlls[i].z - refZ);
        if (d < bestD) {
          bestD = d;
          pick = hauntIlls[i];
        }
      }
      const oldX = p.x;
      const oldZ = p.z;
      const oldY = p.y;
      const dstX = pick.x;
      const dstZ = pick.z;
      const dstY = pick.y;
      const prevTarget = pick.targetId;
      // Classic Dota Reality swap between Spectre and chosen Haunt illusion
      p.x = dstX;
      p.z = dstZ;
      p.y = dstY;
      p.vx = 0;
      p.vz = 0;
      p.moveDest = null;
      p.attackMoveDest = null;
      p.navPath = null;
      p.navGoal = null;
      if (prevTarget) p.targetId = prevTarget;
      pick.x = oldX;
      pick.z = oldZ;
      pick.y = oldY;
      pick.vx = 0;
      pick.vz = 0;
      p.subCdD = isDemoFree ? 0 : 1.0;
      this.spawnRingFx(oldX, oldZ, 2.8, 0x9333ea, 0.45);
      this.spawnBurst(oldX, oldY + 1.3, oldZ, 0xc084fc, 10, 5.5);
      this.spawnSkyPillar(dstX, dstZ, 1.5, 11, 0xd946ef, 0.45);
      this.spawnBurst(dstX, dstY + 1.4, dstZ, 0xf0abfc, 16, 7.0);
      this.emitSfx('spell:dash', dstX, dstZ);
      if (p.isPlayer) {
        if (this.camLocked) this.camDesiredTarget.set(dstX, 0, dstZ);
        this.addFloat(dstX, dstY + 3.4, dstZ, 'REALITY!', '#e879f9', 14);
        this.emitHud();
      }
    } else if (key === 'D' && p.classId === 'earth_spirit') {
      if ((p.subCdD ?? 0) > 0 && !isDemoFree) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        return;
      }
      if (p.stoneRemnantCharges === undefined) p.stoneRemnantCharges = 6;
      if (p.stoneRemnantCharges <= 0 && !isDemoFree) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        this.addFloat(p.x, p.y + 3.2, p.z, 'Нет каменных остатков!', '#6ee7b7', 12);
        return;
      }
      const pt = _targetPt ?? { x: p.x + Math.sin(p.rotation) * 4, z: p.z + Math.cos(p.rotation) * 4 };
      const dx = pt.x - p.x;
      const dz = pt.z - p.z;
      const dist = Math.hypot(dx, dz);
      const clampDist = Math.min(22, dist);
      const rx = THREE.MathUtils.clamp(dist > 0.01 ? p.x + (dx / dist) * clampDist : p.x, -MAP_HALF + 2, MAP_HALF - 2);
      const rz = THREE.MathUtils.clamp(dist > 0.01 ? p.z + (dz / dist) * clampDist : p.z, -MAP_HALF + 2, MAP_HALF - 2);
      if (!isDemoFree) {
        p.stoneRemnantCharges = Math.max(0, p.stoneRemnantCharges - 1);
        if ((p.stoneRemnantTimer ?? 0) <= 0) p.stoneRemnantTimer = 20;
      }
      p.subCdD = isDemoFree ? 0 : 0.2;
      this.spawnStoneRemnant(p, rx, rz, 45.0);
      this.emitSfx('impact', rx, rz, { intensity: 0.45 });
      if (p.isPlayer) this.emitHud();
    } else if (key === 'F' && p.classId === 'earth_spirit') {
      if (!p.hasScepter) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        return;
      }
      if ((p.subCdF ?? 0) > 0 && !isDemoFree) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        return;
      }
      const pt = _targetPt ?? { x: p.x, z: p.z };
      let best: Entity | null = null;
      let bestD = 5.5;
      for (const e of this.entities.values()) {
        if (!e.alive || e.kind !== 'hero' || e.isIllusion) continue;
        if (Math.hypot(e.x - p.x, e.z - p.z) > 14) continue;
        const d = Math.hypot(e.x - pt.x, e.z - pt.z);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (!best) {
        if (p.isPlayer) this.addFloat(pt.x, 1.5, pt.z, 'Выберите героя рядом!', '#fde047', 12);
        return;
      }
      if (best.team !== p.team && (best.magicBreakerTimer ?? 0) > 0) {
        this.addFloat(best.x, best.y + 3.0, best.z, 'IMMUNE', '#fbbf24', 13);
        return;
      }
      p.subCdF = isDemoFree ? 0 : 32 * (1 - (p.cooldownReduction ?? 0));
      const rz = this.spawnStoneRemnant(p, best.x, best.z, 3.0);
      best.enchantRemnantTimer = 3.0;
      best.enchantRemnantSourceId = p.id;
      best.enchantRemnantZoneId = rz.id;
      best.invulnTimer = Math.max(best.invulnTimer ?? 0, 3.0);
      best.stunTimer = Math.max(best.stunTimer, 3.0);
      best.moveDest = null;
      best.attackMoveDest = null;
      best.targetId = null;
      best.model.root.visible = false;
      this.spawnRingFx(best.x, best.z, 3.5, 0xfde047, 0.55);
      this.addFloat(best.x, best.y + 3.4, best.z, 'ENCHANT REMNANT!', '#fde047', 14);
      this.emitSfx('scepter', best.x, best.z);
      if (p.isPlayer) this.emitHud();
    } else if ((key === 'D' || key === 'F') && p.classId === 'shadow_fiend') {
      const qLvl = p.abilityLevels?.[0] ?? 0;
      if (qLvl <= 0) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        this.addFloat(p.x, p.y + 3.2, p.z, 'Изучите Shadowraze (Q)!', '#fda4af', 12);
        return;
      }
      const cdLeft = key === 'D' ? (p.subCdD ?? 0) : (p.subCdF ?? 0);
      if (cdLeft > 0 && !isDemoFree) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        return;
      }
      const qAb = HERO_CLASSES.shadow_fiend.abilities[0];
      const manaCost = isDemoFree ? 0 : qAb.manaCost;
      if ((p.mana ?? 0) < manaCost) {
        this.emitSfx('error', p.x, p.z, { to: p.id });
        this.addFloat(p.x, p.y + 3.2, p.z, 'No Mana', '#60a5fa', 12);
        return;
      }
      if (qAb.castPoint && qAb.castPoint > 0) {
        p.moveDest = null;
        p.attackMoveDest = null;
        p.targetId = null;
        p.vx = 0;
        p.vz = 0;
        p.pendingCast = {
          idx: 0,
          abId: key === 'D' ? 'shadowraze_medium' : 'shadowraze_far',
          name: key === 'D' ? 'Shadowraze (средн.)' : 'Shadowraze (дальн.)',
          targetPt: { x: p.x, z: p.z },
          timer: qAb.castPoint,
          duration: qAb.castPoint,
          color: qAb.color,
        };
        this.spawnBurst(p.x, p.y + 1.5, p.z, new THREE.Color(qAb.color).getHex(), 8, 4.2);
        return;
      }
      this.finishShadowrazeSub(p, key);
    }
  }

  private finishShadowrazeSub(caster: Entity, key: 'D' | 'F') {
    if (!caster.alive || caster.classId !== 'shadow_fiend') return;
    const qLvl = caster.abilityLevels?.[0] ?? 0;
    if (qLvl <= 0) return;
    const isDemoFree = this.gameMode === 'demo' && this.demoFreeSpells && caster.isPlayer;
    const cdLeft = key === 'D' ? (caster.subCdD ?? 0) : (caster.subCdF ?? 0);
    if (cdLeft > 0 && !isDemoFree) {
      this.emitSfx('error', caster.x, caster.z, { to: caster.id });
      return;
    }
    const qAb = HERO_CLASSES.shadow_fiend.abilities[0];
    const manaCost = isDemoFree ? 0 : qAb.manaCost;
    if ((caster.mana ?? 0) < manaCost) {
      if (caster.isPlayer || caster.isRemotePlayer) {
        this.emitSfx('error', caster.x, caster.z, { to: caster.id });
        this.addFloat(caster.x, caster.y + 3.2, caster.z, 'No Mana', '#60a5fa', 12);
      }
      return;
    }
    caster.mana = Math.max(0, (caster.mana ?? 0) - manaCost);
    const effCd = isDemoFree ? 0 : qAb.cooldown * (1 - (caster.cooldownReduction ?? 0));
    if (key === 'D') caster.subCdD = effCd;
    else caster.subCdF = effCd;
    const distAhead = key === 'D' ? 10.5 : 15.0;
    if (caster.isPlayer && caster.classId) {
      voiceEngine.playHeroLine(caster.classId, 'ability', 'radiant');
    }
    this.executeShadowraze(caster, distAhead, qAb, qLvl);
    if (caster.isPlayer) this.emitHud();
  }

  private getShadowFiendPresenceDebuff(target: Entity): { armor: number; mr: number } {
    if (target.kind === 'tower' || target.kind === 'barracks' || target.kind === 'ancient' || target.kind === 'ward') {
      return { armor: 0, mr: 0 };
    }
    let maxArmor = 0;
    let maxMr = 0;
    for (let i = 0; i < this.aliveHeroes.length; i++) {
      const h = this.aliveHeroes[i];
      if (!h.alive || h.classId !== 'shadow_fiend' || h.team === target.team || h.isIllusion) continue;
      const eLvl = h.abilityLevels?.[2] ?? 0;
      if (eLvl <= 0) continue;
      if (Math.hypot(h.x - target.x, h.z - target.z) <= 18.0) {
        maxArmor = Math.max(maxArmor, 2 + eLvl); // 3 / 4 / 5 / 6
        maxMr = Math.max(maxMr, 0.03 + eLvl * 0.03); // 6% / 9% / 12% / 15%
      }
    }
    return { armor: maxArmor, mr: maxMr };
  }

  private cleanseNegativeDebuffs(target: Entity): number {
    let removed = 0;
    const clear = (cond: boolean, fn: () => void) => {
      if (cond) {
        fn();
        removed++;
      }
    };
    clear(target.stunTimer > 0, () => { target.stunTimer = 0; });
    clear(target.rootTimer > 0, () => { target.rootTimer = 0; });
    clear((target.silencedTimer ?? 0) > 0, () => { target.silencedTimer = 0; });
    clear((target.disarmTimer ?? 0) > 0, () => { target.disarmTimer = 0; });
    clear((target.blindTimer ?? 0) > 0, () => { target.blindTimer = 0; });
    clear((target.fearTimer ?? 0) > 0, () => { target.fearTimer = 0; });
    clear(target.slowTimer > 0, () => { target.slowTimer = 0; target.slowFactor = 1; });
    clear((target.skadiTimer ?? 0) > 0, () => { target.skadiTimer = 0; });
    clear((target.woundTimer ?? 0) > 0, () => { target.woundTimer = 0; });
    clear((target.witchPoisonTimer ?? 0) > 0, () => { target.witchPoisonTimer = 0; });
    clear((target.mageSlayerTimer ?? 0) > 0, () => { target.mageSlayerTimer = 0; });
    clear((target.sdPoisonTimer ?? 0) > 0 || (target.sdPoisonStacks ?? 0) > 0, () => {
      target.sdPoisonTimer = 0;
      target.sdPoisonStacks = 0;
    });
    clear((target.sdPurgeTimer ?? 0) > 0, () => { target.sdPurgeTimer = 0; });
    clear((target.orchidTimer ?? 0) > 0, () => { target.orchidTimer = 0; });
    clear((target.nullifyTimer ?? 0) > 0, () => { target.nullifyTimer = 0; });
    clear((target.fluxTimer ?? 0) > 0, () => {
      target.fluxTimer = 0;
      target.fluxScepter = false;
      target.fluxMuted = false;
    });
    clear((target.armorDebuffTimer ?? 0) > 0, () => {
      target.armorDebuffTimer = 0;
      target.armorDebuff = 0;
    });
    clear((target.radianceBlindTimer ?? 0) > 0, () => { target.radianceBlindTimer = 0; });
    return removed;
  }

  private purgePositiveBuffs(target: Entity): number {
    let removed = 0;
    const clear = (cond: boolean, fn: () => void) => {
      if (cond) {
        removed++;
        fn();
      }
    };
    // Shields & barriers
    clear((target.shield ?? 0) > 0 || (target.shieldTimer ?? 0) > 0, () => {
      target.shield = 0;
      target.shieldTimer = 0;
    });
    clear((target.hoodBarrier ?? 0) > 0 || (target.hoodBarrierTimer ?? 0) > 0, () => {
      target.hoodBarrier = 0;
      target.hoodBarrierTimer = 0;
    });
    clear((target.emberFlameGuardShield ?? 0) > 0 || (target.emberFlameGuardTimer ?? 0) > 0, () => {
      target.emberFlameGuardShield = 0;
      target.emberFlameGuardTimer = 0;
    });
    clear((target.guardianAngelTimer ?? 0) > 0, () => {
      target.guardianAngelTimer = 0;
    });
    clear((target.staticChargeTimer ?? 0) > 0, () => {
      target.staticChargeTimer = 0;
    });
    // Positive buffs & runes
    clear((target.hasteTimer ?? 0) > 0, () => {
      target.hasteTimer = 0;
    });
    clear((target.damageBuffTimer ?? 0) > 0, () => {
      target.damageBuffTimer = 0;
    });
    clear((target.regenBuffTimer ?? 0) > 0, () => {
      target.regenBuffTimer = 0;
    });
    clear((target.atkSpeedBuffTimer ?? 0) > 0, () => {
      target.atkSpeedBuffTimer = 0;
    });
    clear((target.armorBuffTimer ?? 0) > 0 || (target.armorBuff ?? 0) > 0, () => {
      target.armorBuff = 0;
      target.armorBuffTimer = 0;
    });
    clear((target.etherealTimer ?? 0) > 0, () => {
      target.etherealTimer = 0;
    });
    clear((target.momTimer ?? 0) > 0, () => {
      target.momTimer = 0;
    });
    clear((target.blurTimer ?? 0) > 0, () => {
      target.blurTimer = 0;
    });
    clear((target.focusFireTimer ?? 0) > 0, () => {
      target.focusFireTimer = 0;
    });
    clear((target.precisionAuraTimer ?? 0) > 0, () => {
      target.precisionAuraTimer = 0;
      target.precisionBonusDmg = 0;
    });
    clear((target.phaseTimer ?? 0) > 0, () => {
      target.phaseTimer = 0;
    });
    clear((target.smokeTimer ?? 0) > 0, () => {
      target.smokeTimer = 0;
    });
    clear((target.salveTimer ?? 0) > 0, () => {
      target.salveTimer = 0;
    });
    clear((target.klyarikTimer ?? 0) > 0, () => {
      target.klyarikTimer = 0;
    });
    clear((target.tangoBuffTimer ?? 0) > 0, () => {
      target.tangoBuffTimer = 0;
    });
    clear((target.bottleRegenTimer ?? 0) > 0, () => {
      target.bottleRegenTimer = 0;
    });
    clear((target.urnHealTimer ?? 0) > 0, () => {
      target.urnHealTimer = 0;
    });
    clear((target.huntersHornHealTimer ?? 0) > 0, () => {
      target.huntersHornHealTimer = 0;
    });
    clear((target.darkUrnHealTimer ?? 0) > 0, () => {
      target.darkUrnHealTimer = 0;
    });
    clear((target.aetherKayaTimer ?? 0) > 0, () => {
      target.aetherKayaTimer = 0;
    });
    clear((target.soulEaterTimer ?? 0) > 0, () => {
      target.soulEaterTimer = 0;
      target.soulEaterBonusMana = 0;
    });
    clear((target.solarBuffTimer ?? 0) > 0, () => {
      target.solarBuffTimer = 0;
    });
    clear((target.solarBarrier ?? 0) > 0 || (target.solarBarrierTimer ?? 0) > 0, () => {
      target.solarBarrier = 0;
      target.solarBarrierTimer = 0;
    });
    clear((target.drumBuffTimer ?? 0) > 0, () => {
      target.drumBuffTimer = 0;
    });
    if (removed > 0) {
      if (target.model.shieldDome) {
        target.model.shieldDome.visible = (target.magicBreakerTimer ?? 0) > 0;
      }
      if (target.kind === 'hero') {
        this.recalcHeroStats(target);
      }
    }
    return removed;
  }

  private dispelNegativeDebuffs(target: Entity) {
    target.slowTimer = 0;
    target.slowFactor = 1;
    target.rootTimer = 0;
    target.silencedTimer = 0;
    target.blindTimer = 0;
    target.armorDebuff = 0;
    target.armorDebuffTimer = 0;
    target.dotTimer = 0;
    target.dotDps = 0;
    target.dotSourceId = undefined;
    target.orchidTimer = 0;
    target.orchidDmgAccum = 0;
    target.orchidSourceId = undefined;
    target.woundTimer = 0;
    target.woundSourceId = undefined;
    target.disarmTimer = 0;
    target.fearTimer = 0;
    target.fearOriginX = undefined;
    target.fearOriginZ = undefined;
    target.skadiTimer = 0;
    target.shivaSlowTimer = 0;
    target.urnDmgTimer = 0;
    target.urnSourceId = undefined;
    target.huntersHornTimer = 0;
    target.huntersHornSourceId = undefined;
    target.darkUrnDmgTimer = 0;
    target.darkUrnSourceId = undefined;
    target.magnetizeTimer = 0;
    target.magnetizeSourceId = undefined;
    target.broodBiteSlowTimer = 0;
    target.broodBiteMissChance = 0;
    target.spawnSpiderDebuffTimer = 0;
    target.spawnSpiderDebuffOwnerId = undefined;
    target.spawnSpiderDebuffLvl = 0;
    if (target.kind === 'hero') {
      this.recalcHeroStats(target);
    }
  }

  private applyFear(target: Entity, duration: number, originX: number, originZ: number) {
    if (!target.alive) return;
    if ((target.cycloneTimer ?? 0) > 0 || (target.magicBreakerTimer ?? 0) > 0) return;
    if (target.kind === 'tower' || target.kind === 'barracks' || target.kind === 'ancient' || target.kind === 'ward' || target.kind === 'courier') {
      return;
    }
    const wasFeared = (target.fearTimer ?? 0) > 0;
    target.fearTimer = Math.max(target.fearTimer ?? 0, duration);
    target.fearOriginX = originX;
    target.fearOriginZ = originZ;
    target.pendingCast = null;
    target.pendingMoveCast = null;
    target.tpTimer = 0;
    target.tpDest = null;
    target.rearmTimer = 0;
    target.moveDest = null;
    target.attackMoveDest = null;
    target.targetId = null;
    if (!wasFeared && (target.kind === 'hero' || target.isDummy)) {
      this.addFloat(target.x, target.y + 3.4, target.z, 'СТРАХ!', '#fb7185', 14);
    }
  }

  private applyCyclone(target: Entity, source: Entity, duration: number, isEnemy: boolean) {
    target.cycloneTimer = duration;
    target.cycloneDuration = duration;
    target.cycloneSourceId = source.id;
    target.cycloneIsEnemy = isEnemy;
    target.invulnTimer = Math.max(target.invulnTimer ?? 0, duration);
    target.stunTimer = Math.max(target.stunTimer, duration);
    target.moveDest = null;
    target.attackMoveDest = null;
    target.targetId = null;
    target.pendingCast = null;
    target.pendingMoveCast = null;
    target.tpTimer = 0;
    target.tpDest = null;
    target.rearmTimer = 0;
    target.vx = 0;
    target.vz = 0;
    if (target.cycloneMesh) {
      this.scene.remove(target.cycloneMesh);
      this.disposeTransientObj(target.cycloneMesh);
    }
    const g = new THREE.Group();
    g.position.set(target.x, target.y, target.z);
    for (let i = 0; i < 4; i++) {
      const r = 0.75 + i * 0.28;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.09, 6, 20),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xe0f2fe : 0x7dd3fc,
          transparent: true,
          opacity: 0.72 - i * 0.09,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.4 + i * 0.9;
      g.add(ring);
    }
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 3.8, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    cone.rotation.x = Math.PI;
    cone.position.y = 2.0;
    g.add(cone);
    this.scene.add(g);
    target.cycloneMesh = g;
    this.addFloat(target.x, target.y + 3.4, target.z, isEnemy ? 'ЦИКЛОН!' : 'ДИСПЕЛ / ЦИКЛОН!', '#7dd3fc', 14);
  }

  private tickCyclone(ent: Entity, dt: number, elapsed: number) {
    if ((ent.cycloneTimer ?? 0) <= 0) return;
    ent.cycloneTimer = Math.max(0, ent.cycloneTimer! - dt);
    if (ent.cycloneMesh) {
      ent.cycloneMesh.position.set(ent.x, ent.y, ent.z);
      ent.cycloneMesh.rotation.y = elapsed * 8.5;
    }
    if (ent.cycloneTimer <= 0) {
      if (ent.cycloneMesh) {
        this.scene.remove(ent.cycloneMesh);
        this.disposeTransientObj(ent.cycloneMesh);
        ent.cycloneMesh = undefined;
      }
      const wasEnemy = Boolean(ent.cycloneIsEnemy);
      const src = ent.cycloneSourceId ? (this.entities.get(ent.cycloneSourceId) ?? null) : null;
      ent.cycloneIsEnemy = false;
      ent.cycloneSourceId = undefined;
      ent.vitalCycloneSelf = false;
      ent.invulnTimer = 0;
      ent.stunTimer = 0;
      this.spawnRingFx(ent.x, ent.z, 2.2, 0x7dd3fc, 0.35);
      if (wasEnemy && ent.alive) {
        this.dealDamage(ent, 50, src, 'magical', undefined, true);
      }
    }
  }

  private findNearestStoneRemnant(
    team: EntityTeam,
    x: number,
    z: number,
    radius: number,
    maxRangeFrom?: Entity,
    maxDist?: number,
  ): SpellZone | null {
    let best: SpellZone | null = null;
    let bestD = radius;
    for (const zItem of this.zones) {
      if (zItem.kind !== 'stone_remnant' || zItem.team !== team || zItem.triggered) continue;
      if (maxRangeFrom && maxDist !== undefined) {
        if (Math.hypot(zItem.x - maxRangeFrom.x, zItem.z - maxRangeFrom.z) > maxDist) continue;
      }
      const d = Math.hypot(zItem.x - x, zItem.z - z);
      if (d <= bestD) {
        bestD = d;
        best = zItem;
      }
    }
    return best;
  }

  private spawnStoneRemnant(owner: Entity, x: number, z: number, duration: number): SpellZone {
    const group = new THREE.Group();
    const jadeMat = new THREE.MeshLambertMaterial({
      color: 0x2dd4bf,
      emissive: 0x064e3b,
      emissiveIntensity: 0.45,
      flatShading: true,
    });
    const darkJadeMat = new THREE.MeshLambertMaterial({
      color: 0x115e59,
      emissive: 0x042f2e,
      emissiveIntensity: 0.3,
      flatShading: true,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0 });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Low-poly WC3 carved jade statue base & pillar
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.35, 6), darkJadeMat);
    plinth.position.y = 0.18;
    group.add(plinth);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.72), jadeMat);
    torso.position.y = 1.05;
    group.add(torso);

    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.8), darkJadeMat);
    shoulders.position.y = 1.62;
    group.add(shoulders);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), jadeMat);
    head.position.y = 2.15;
    group.add(head);

    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 5), darkJadeMat);
    crest.position.y = 2.65;
    group.add(crest);

    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), eyeMat);
    leftEye.position.set(-0.14, 2.17, 0.36);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), eyeMat);
    rightEye.position.set(0.14, 2.17, 0.36);
    group.add(rightEye);

    const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.38, 12), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    const gy = groundHeightAt(x, z);
    group.position.set(x, gy, z);
    group.rotation.y = Math.atan2(owner.x - x, owner.z - z) + Math.PI;
    this.scene.add(group);

    const zone: SpellZone = {
      id: this.entitySeq++,
      team: owner.team,
      sourceId: owner.id,
      x,
      z,
      radius: 2.2,
      mesh: group,
      kind: 'stone_remnant',
      timer: 0,
      duration,
      tickTimer: 0.5,
      damage: 0,
      remnantMode: null,
    };
    this.zones.push(zone);
    this.spawnRingFx(x, z, 2.1, 0x34d399, 0.35);
    this.spawnBurst(x, gy + 1.1, z, 0x6ee7b7, 10, 5.5);
    return zone;
  }

  private executeShadowraze(caster: Entity, distAhead: number, ab: AbilityDef, lvl: number) {
    caster.castAnim = 0.44;
    caster.castAnimDuration = 0.44;
    caster.castAnimAbId = distAhead >= 14 ? 'shadowraze_far' : distAhead >= 9 ? 'shadowraze_medium' : ab.id;
    caster.castAnimSlot = 0;

    const dirX = Math.sin(caster.rotation);
    const dirZ = Math.cos(caster.rotation);
    const cx = caster.x + dirX * distAhead;
    const cz = caster.z + dirZ * distAhead;
    const rad = ab.radius || 4.5;
    const baseDmg = ab.baseDamage + (lvl - 1) * ab.damagePerLevel; // 90/160/230/300
    const stackBonus = 40 + lvl * 10; // 50/60/70/80
    const gy = groundHeightAt(cx, cz);

    this.spawnSkyPillar(cx, cz, rad * 0.52, 13.5, 0xe11d48, 0.42);
    this.spawnShockwaveDome(cx, cz, rad * 0.88, 0x881337, 0.38);
    this.spawnRingFx(cx, cz, rad, 0xf43f5e, 0.48);
    this.spawnBurst(cx, gy + 1.2, cz, 0xbe123c, 22, 9.5);
    this.spawnBurst(cx, gy + 0.6, cz, 0x09090b, 14, 7.5);
    this.emitSfx('impact', cx, cz, { intensity: 1.0 });
    this.screenShake = Math.max(this.screenShake, 0.16);

    const targets = this.findEnemiesInRadius(cx, cz, rad, caster.team);
    for (const t of targets) {
      if (t.kind === 'tower' || t.kind === 'barracks' || t.kind === 'ancient' || t.kind === 'ward') continue;
      if ((t.magicBreakerTimer ?? 0) > 0) continue;
      const curStacks = (t.sfRazeTimer ?? 0) > 0 ? (t.sfRazeStacks ?? 0) : 0;
      const totalDmg = baseDmg + curStacks * stackBonus;
      t.sfRazeStacks = curStacks + 1;
      t.sfRazeTimer = 8.0;
      this.dealDamage(t, totalDmg, caster, 'magical', ab, true);
      if (curStacks > 0 && (t.kind === 'hero' || t.isDummy)) {
        this.addFloat(t.x, t.y + 3.2, t.z, `RAZE ×${t.sfRazeStacks}`, '#fb7185', 13);
      }
    }
  }

  private spawnShivaWave(caster: Entity, maxRadius: number, damage: number, slowDuration: number) {
    const g = new THREE.Group();
    const gy = groundHeightAt(caster.x, caster.z) + 0.25;
    g.position.set(caster.x, gy, caster.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.0, 42),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 36),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide, transparent: true, opacity: 0.22 }),
    );
    inner.rotation.x = -Math.PI / 2;
    g.add(inner);
    this.scene.add(g);
    this.zones.push({
      id: this.entitySeq++,
      team: caster.team,
      sourceId: caster.id,
      x: caster.x,
      z: caster.z,
      radius: maxRadius,
      mesh: g,
      kind: 'shiva_wave',
      timer: 0,
      duration: 0.85,
      tickTimer: 0,
      damage,
      damageType: 'magical',
      followHeroId: caster.id,
      hitIds: new Set<string>(),
      spinSpeed: slowDuration,
    });
    this.spawnBurst(caster.x, caster.y + 1.5, caster.z, 0xbae6fd, 20, 10);
  }

  private spawnStaticRemnantAt(caster: Entity, rx: number, rz: number, dmg: number, ab: AbilityDef) {
    const g = new THREE.Group();
    const ry = groundHeightAt(rx, rz);
    g.position.set(rx, ry, rz);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.72, 2.2, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
    );
    body.position.y = 1.1;
    g.add(body);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 }),
    );
    orb.position.y = 2.45;
    g.add(orb);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);
    this.scene.add(g);
    this.zones.push({
      id: this.entitySeq++,
      team: caster.team,
      sourceId: caster.id,
      x: rx,
      z: rz,
      radius: 5.0,
      mesh: g,
      kind: 'static_remnant',
      timer: 0,
      duration: 12.0,
      tickTimer: 0.35,
      damage: dmg,
      damageType: 'magical',
      abilityDef: ab,
    });
    this.spawnBurst(rx, ry + 1.4, rz, 0x38bdf8, 12, 6);
  }

  // Abilities execution
  private castAbility(caster: Entity, idx: number, targetPt: Vec2, skipCastPoint = false, forcedTargetId?: string | null) {
    if (!caster.classId || !caster.alive || caster.stunTimer > 0) return;
    if ((caster.fearTimer ?? 0) > 0) return;
    if ((caster.hexTimer ?? 0) > 0 || (caster.silencedTimer ?? 0) > 0) {
      if (caster.isPlayer || caster.isRemotePlayer) {
        this.emitSfx('error', caster.x, caster.z, { to: caster.id });
        this.addFloat(caster.x, caster.y + 3.0, caster.z, 'Silenced!', '#e879f9', 12);
      }
      return;
    }
    if ((caster.rearmTimer ?? 0) > 0) return;
    // Active cast animation cannot be canceled or restarted by pressing another skill (only Stop/S cancels)
    if (!skipCastPoint && caster.pendingCast) return;

    const cfg = HERO_CLASSES[caster.classId];
    const ab: AbilityDef = cfg.abilities[idx];
    if (!ab || ab.isPassive) return;
    const lvl = caster.abilityLevels?.[idx] ?? 0;
    if (lvl <= 0) return;
    const isDemoFree = this.gameMode === 'demo' && this.demoFreeSpells && caster.isPlayer;
    if (ab.id === 'fire_remnant') {
      // Activate all active Fire Remnants when self-casting (Alt+R or clicking near self) — free mana & no charge cost!
      const activeRems = (caster.emberRemnants ?? []).filter((r) => this.zones.some((z) => z.id === r.zoneId));
      caster.emberRemnants = activeRems;
      if (activeRems.length > 0 && Math.hypot(targetPt.x - caster.x, targetPt.z - caster.z) < 4.5) {
        caster.pendingCast = null;
        const dmgRem = ab.baseDamage + (lvl - 1) * ab.damagePerLevel;
        const queue = activeRems.map((r) => ({ x: r.x, z: r.z, zoneId: r.zoneId }));
        caster.emberRemnants = [];
        caster.emberRemnantDash = { queue, dmg: dmgRem, abDef: ab };
        caster.rootTimer = 0;
        caster.slowTimer = 0;
        caster.slowFactor = 1;
        caster.invulnTimer = Math.max(caster.invulnTimer ?? 0, 0.25);
        caster.moveDest = null;
        caster.attackMoveDest = null;
        caster.targetId = null;
        this.clearUnitAggroOn(caster);
        this.emitSfx('remnant', caster.x, caster.z);
        if (caster.isPlayer || caster.isRemotePlayer) {
          this.addFloat(caster.x, caster.y + 3.4, caster.z, 'АКТИВАЦИЯ КОПИЙ!', '#fb923c', 14);
        }
        return;
      }
      const maxCh = caster.hasScepter ? 5 : 3;
      caster.emberRemnantMaxCharges = maxCh;
      if (caster.emberRemnantCharges === undefined) caster.emberRemnantCharges = maxCh;
      if (!isDemoFree) {
        if (caster.emberRemnantCharges <= 0) {
          if (caster.isPlayer || caster.isRemotePlayer) {
            this.emitSfx('error', caster.x, caster.z, { to: caster.id });
            this.addFloat(caster.x, caster.y + 3.2, caster.z, 'Нет зарядов копии', '#fdba74', 12);
          }
          return;
        }
        if ((caster.abilityCooldowns?.[idx] ?? 0) > 0) return;
      }
    } else if (ab.id === 'spin_web') {
      const maxCh = this.maxWebChargesForLevel(lvl);
      if (caster.webMaxCharges !== maxCh) {
        caster.webMaxCharges = maxCh;
        if (caster.webCharges === undefined) caster.webCharges = maxCh;
      }
      if (!isDemoFree) {
        if ((caster.webCharges ?? 0) <= 0) {
          if (caster.isPlayer || caster.isRemotePlayer) {
            this.emitSfx('error', caster.x, caster.z, { to: caster.id });
            this.addFloat(caster.x, caster.y + 3.2, caster.z, 'Нет зарядов паутины', '#cbd5e1', 12);
          }
          return;
        }
        if ((caster.abilityCooldowns?.[idx] ?? 0) > 0) return;
      }
    } else if (!isDemoFree && (caster.abilityCooldowns?.[idx] ?? 0) > 0) {
      return;
    }

    // Walk into cast range instead of clamping/casting short!
    const effRange = ab.range + (caster.castRangeBonus ?? 0);
    const isGlobalOrFreeDirSpell =
      ab.targetType === 'self' ||
      ab.range <= 0 ||
      ab.id === 'fire_remnant' ||
      ab.id === 'boulder_smash' ||
      ab.id === 'rolling_boulder' ||
      ab.id === 'geomagnetic_grip' ||
      ab.id === 'wrath_of_nature' ||
      ab.id === 'teleport' ||
      ab.id === 'ball_lightning';
    let resolvedTargetId: string | null = forcedTargetId ?? null;
    let forcedTarget: Entity | null = null;

    if (skipCastPoint && forcedTargetId && UNIT_TARGET_SPELLS.has(ab.id)) {
      const locked = this.entities.get(forcedTargetId);
      if (!locked || !locked.alive) {
        if (caster.isPlayer || caster.isRemotePlayer) {
          this.addFloat(caster.x, caster.y + 3.2, caster.z, 'Цель погибла', '#fb7185', 12);
        }
        return;
      }
      forcedTarget = locked;
      targetPt = { x: locked.x, z: locked.z };
    }

    // Strict unit-target validation: single-target spells cannot be cast onto empty ground!
    if (!skipCastPoint && UNIT_TARGET_SPELLS.has(ab.id)) {
      let found: Entity | null = null;
      let bestD = 5.6;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === caster.team || ent.team === 'neutral') continue;
        if ((ent.cycloneTimer ?? 0) > 0) continue;
        if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, caster.team)) continue;
        if (ab.id !== 'laser' && (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient')) continue;
        const d = Math.hypot(ent.x - targetPt.x, ent.z - targetPt.z);
        if (d < bestD) {
          bestD = d;
          found = ent;
        }
      }
      if (!found) {
        if (caster.isPlayer || caster.isRemotePlayer) {
          this.emitSfx('error', caster.x, caster.z, { to: caster.id });
          this.addFloat(caster.x, caster.y + 3.2, caster.z, 'Нужна цель!', '#fb7185', 12);
        }
        return;
      }
      targetPt = { x: found.x, z: found.z };
      resolvedTargetId = found.id;
    }

    if (!skipCastPoint && (caster.isPlayer || caster.isRemotePlayer) && !isGlobalOrFreeDirSpell) {
      const castDist = Math.hypot(targetPt.x - caster.x, targetPt.z - caster.z);
      if (castDist > effRange) {
        caster.pendingMoveCast = {
          kind: 'ability',
          idx,
          targetPt: { x: targetPt.x, z: targetPt.z },
          targetId: resolvedTargetId,
          range: effRange,
        };
        caster.moveDest = { x: targetPt.x, z: targetPt.z };
        caster.attackMoveDest = null;
        caster.targetId = null;
        if (caster.isPlayer) this.spawnMoveMarker(targetPt.x, targetPt.z, 0x38bdf8);
        return;
      }
    }
    caster.pendingMoveCast = null;

    const ballBaseCost = ab.id === 'ball_lightning' ? 20 + (caster.maxMana ?? 300) * 0.04 : ab.manaCost;
    const manaCost = isDemoFree ? 0 : Math.round(ballBaseCost);
    if ((caster.mana ?? 0) < manaCost) {
      if (caster.isPlayer || caster.isRemotePlayer) {
        this.emitSfx('error', caster.x, caster.z, { to: caster.id });
        this.addFloat(caster.x, caster.y + 3.2, caster.z, 'No Mana', '#60a5fa', 13);
      }
      return;
    }

    // Dota-style cast point wind-up animation (cancels cleanly without spending mana/CD)
    if (!skipCastPoint && ab.castPoint && ab.castPoint > 0) {
      const dxC = targetPt.x - caster.x;
      const dzC = targetPt.z - caster.z;
      if (ab.targetType !== 'self' && Math.hypot(dxC, dzC) > 0.01) {
        caster.rotation = Math.atan2(dxC, dzC);
      }
      caster.moveDest = null;
      caster.attackMoveDest = null;
      caster.targetId = null;
      caster.vx = 0;
      caster.vz = 0;
      caster.pendingCast = {
        idx,
        abId: ab.id,
        name: ab.name,
        targetPt: { x: targetPt.x, z: targetPt.z },
        targetId: resolvedTargetId,
        timer: ab.castPoint,
        duration: ab.castPoint,
        color: ab.color,
      };
      // Small charging spark cue during cast animation
      this.spawnBurst(caster.x, caster.y + 1.5, caster.z, new THREE.Color(ab.color).getHex(), 8, 4.2);
      return;
    }

    caster.pendingCast = null;
    caster.mana! -= manaCost;
    const cdr = caster.cooldownReduction ?? 0;
    if (ab.id === 'fire_remnant') {
      const maxCh = caster.hasScepter ? 5 : 3;
      const chargeCd = 30 * (1 - cdr);
      caster.emberRemnantMaxCharges = maxCh;
      if (!isDemoFree) {
        caster.emberRemnantCharges = Math.max(0, (caster.emberRemnantCharges ?? maxCh) - 1);
        caster.abilityCooldowns![idx] = 0.25;
        if (caster.emberRemnantCharges < maxCh && (caster.emberRemnantTimer ?? 0) <= 0) {
          caster.emberRemnantTimer = chargeCd;
        }
      } else {
        caster.abilityCooldowns![idx] = 0;
      }
    } else if (ab.id === 'spin_web') {
      const chargeCd = 20 * (1 - cdr);
      caster.webChargeCooldown = chargeCd;
      caster.webMaxCharges = this.maxWebChargesForLevel(lvl);
      if (!isDemoFree) {
        caster.webCharges = Math.max(0, (caster.webCharges ?? caster.webMaxCharges) - 1);
        caster.abilityCooldowns![idx] = 0.5;
        if (caster.webCharges < caster.webMaxCharges && (caster.webChargeTimer ?? 0) <= 0) {
          caster.webChargeTimer = chargeCd;
        }
      } else {
        caster.abilityCooldowns![idx] = 0;
      }
    } else {
      let effCd = ab.cooldown;
      if (ab.id === 'insatiable_hunger' && caster.hasScepter) effCd = 40;
      else if (ab.id === 'shadowstep' && caster.hasScepter) effCd = Math.max(2, effCd - 2);
      else if (ab.id === 'storm' && caster.hasScepter) effCd = Math.max(8, effCd - 8);
      else if (ab.id === 'time_rift' && caster.hasScepter) effCd = Math.max(2, effCd - 2);
      else if (ab.id === 'rip_tide' && caster.hasScepter) effCd = Math.max(2, effCd - 2);
      else if (ab.id === 'ghost_shroud' && caster.hasScepter) effCd = Math.max(4, effCd - 5);
      else if (ab.id === 'reapers_scythe' && caster.hasScepter) effCd = Math.max(20, effCd - 20);
      else if (ab.id === 'demonic_purge' && caster.hasScepter) effCd = Math.max(20, effCd - 25);
      else if (ab.id === 'haunt' && caster.hasScepter) effCd = Math.max(40, effCd - 25);
      else if (ab.id === 'tempest_double' && caster.hasScepter) effCd = Math.max(15, effCd - 15);
      caster.abilityCooldowns![idx] = isDemoFree ? 0 : effCd * (1 - cdr);
    }
    const baseDmg = ab.baseDamage + (lvl - 1) * ab.damagePerLevel;
    const dmg =
      baseDmg +
      (caster.hasScepter
        ? ab.id === 'hammer' ? 80
          : ab.id === 'earth_stomp' ? 80
          : ab.id === 'rock_fissure' ? 100
          : ab.id === 'chaos_bolt' ? 75
          : ab.id === 'toss' ? 120
          : ab.id === 'avalanche' ? 100
          : ab.id === 'wrath_of_nature' ? 80
          : ab.id === 'toxic_nova' ? 140
          : ab.id === 'poison_spit' ? 30
          : ab.id === 'rip_tide' ? 80
          : ab.id === 'meteor' ? 150
          : ab.id === 'stasis_collapse' ? 140
          : 0
        : 0);
    // Storm Spirit passive: casting ANY spell charges Overload
    if (caster.classId === 'storm_spirit' && (caster.abilityLevels?.[2] ?? 0) > 0) {
      caster.stormOverloadReady = true;
      this.spawnRingFx(caster.x, caster.z, 2.0, 0x38bdf8, 0.32);
    }

    // Stick / Magic Wand charge gain for nearby enemy heroes (range 14.5)
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.kind !== 'hero' || ent.team === caster.team || !ent.inventory) continue;
      if (Math.hypot(ent.x - caster.x, ent.z - caster.z) <= 14.5) {
        for (const s of ent.inventory) {
          if (s && s.itemId === 'stick' && (s.charges ?? 0) < 17) {
            s.charges = (s.charges ?? 0) + 1;
          } else if (s && s.itemId === 'magic_wand' && (s.charges ?? 0) < 20) {
            s.charges = (s.charges ?? 0) + 1;
          }
        }
      }
    }

    const dx = targetPt.x - caster.x;
    const dz = targetPt.z - caster.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const clampedDist = ab.targetType === 'self' ? 0 : Math.min(ab.range, dist);
    const tx = caster.x + (dx / dist) * clampedDist;
    const tz = caster.z + (dz / dist) * clampedDist;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    if (ab.targetType !== 'self') {
      caster.rotation = Math.atan2(dirX, dirZ);
    }
    caster.castAnim = idx === 3 ? 0.58 : 0.44;
    caster.castAnimDuration = caster.castAnim;
    caster.castAnimAbId = ab.id;
    caster.castAnimSlot = idx;
    if (caster.isPlayer && caster.classId) {
      voiceEngine.playHeroLine(caster.classId, idx === 3 ? 'ult' : 'ability', 'radiant');
    }

    // === PALADIN (Dawnbreaker Knight) ===
    if (ab.id === 'hammer') {
      // Копьё Зари: piercing holy beam healing allies + 3 erupting pillars of dawn along the line
      this.emitSfx('spell:holy', caster.x, caster.z);
      const endX = caster.x + dirX * ab.range;
      const endZ = caster.z + dirZ * ab.range;
      const endY = groundHeightAt(endX, endZ) + 1.2;
      this.spawnThickBeam(caster.x, caster.y + 1.5, caster.z, endX, endY, endZ, 0.42, 0xfef08a, 0.36);
      this.spawnLightningBeam(caster.x, caster.y + 1.5, caster.z, endX, endY, endZ, 0xfacc15);
      for (const distFrac of [0.33, 0.66, 1.0]) {
        const px = caster.x + dirX * ab.range * distFrac;
        const pz = caster.z + dirZ * ab.range * distFrac;
        this.spawnSkyPillar(px, pz, 1.35, 13, 0xfde047, 0.45);
        this.spawnRingFx(px, pz, 2.8, 0xfacc15, 0.48);
        this.spawnBurst(px, groundHeightAt(px, pz) + 0.9, pz, 0xfef08a, 9, 6.5);
      }
      const healAmt = 95 + (lvl - 1) * 45;
      caster.hp = Math.min(caster.maxHp, caster.hp + healAmt);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.1, caster.z, `+${healAmt} HP`, '#86efac', 13);
      for (const ent of this.entities.values()) {
        if (!ent.alive) continue;
        const rx = ent.x - caster.x;
        const rz = ent.z - caster.z;
        const proj = rx * dirX + rz * dirZ;
        if (proj < -1 || proj > ab.range + 1.2) continue;
        const perp = Math.abs(rx * -dirZ + rz * dirX);
        if (perp > ab.radius + ent.radius * 0.5) continue;
        if (ent.team === caster.team && ent.kind === 'hero' && ent.id !== caster.id) {
          ent.hp = Math.min(ent.maxHp, ent.hp + healAmt);
          this.addFloat(ent.x, ent.y + 3.0, ent.z, `+${healAmt} HP`, '#86efac', 12);
          this.spawnBurst(ent.x, ent.y + 1.3, ent.z, 0x86efac, 10, 5.5);
        } else if (ent.team !== caster.team) {
          if (ent.kind !== 'tower' && ent.kind !== 'barracks' && ent.kind !== 'ancient' && (ent.magicBreakerTimer ?? 0) <= 0) {
            ent.slowTimer = Math.max(ent.slowTimer, 2.2);
            ent.slowFactor = 0.65;
          }
          this.dealDamage(ent, dmg, caster, ab.damageType, ab, true);
        }
      }
      this.screenShake = Math.max(this.screenShake, 0.14);
    } else if (ab.id === 'aegis') {
      // Священный Эгида: holy dome barrier, haste & double shockwave pulse
      this.emitSfx('spell:holy', caster.x, caster.z);
      caster.shield = 190 + lvl * 75 + (caster.hasScepter ? 150 : 0);
      caster.shieldTimer = 4.4;
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 2.2);
      if (caster.model.shieldDome) caster.model.shieldDome.visible = true;
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius, 0x67e8f9, 0.5);
      this.spawnRuneRing(caster.x, caster.z, ab.radius, 0xfef08a, 0.6);
      this.spawnRingFx(caster.x, caster.z, ab.radius * 0.72, 0x67e8f9, 0.36);
      this.applyAoEDamage(caster, caster.x, caster.z, ab.radius, dmg, 0, 0.7, ab.damageType, ab);
      this.spawnBurst(caster.x, caster.y + 1.5, caster.z, 0x67e8f9, 18, 8);
    } else if (ab.id === 'charge') {
      // Освящение: holy zone with initial mini-stun, -4 armor shred, DoT & ally heal
      this.emitSfx('spell:holy', caster.x, caster.z);
      this.spawnSpellZone(caster, tx, tz, ab.radius, 5.0, 'consecration', dmg, 0xfbbf24, 'magical', ab);
      this.spawnRuneRing(tx, tz, ab.radius, 0xfde047, 1.0);
      this.spawnShockwaveDome(tx, tz, ab.radius * 0.9, 0xfbbf24, 0.48);
      this.spawnSkyPillar(tx, tz, ab.radius * 0.42, 16, 0xfef08a, 0.55);
      for (const t of this.findEnemiesInRadius(tx, tz, ab.radius, caster.team)) {
        if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
          t.stunTimer = Math.max(t.stunTimer, 0.4);
          t.armorDebuff = Math.max(t.armorDebuff ?? 0, 4);
          t.armorDebuffTimer = Math.max(t.armorDebuffTimer ?? 0, 2.5);
        }
      }
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.0, tz, 0xfde047, 16, 7.5);
    } else if (ab.id === 'wrath') {
      // Ангел-Хранитель: sky pillars on all nearby allies + massive shield, armor & damaging holy burst
      this.emitSfx('spell:ult', caster.x, caster.z);
      const dur = 3.2 + lvl * 0.9;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team !== caster.team || ent.kind !== 'hero') continue;
        if (Math.hypot(ent.x - caster.x, ent.z - caster.z) <= ab.radius) {
          ent.armorBuff = Math.max(ent.armorBuff ?? 0, 35);
          ent.armorBuffTimer = Math.max(ent.armorBuffTimer ?? 0, dur);
          ent.guardianAngelTimer = Math.max(ent.guardianAngelTimer ?? 0, dur);
          ent.shield = Math.max(ent.shield ?? 0, 240 + lvl * 110);
          ent.shieldTimer = Math.max(ent.shieldTimer ?? 0, dur);
          if (ent.model.shieldDome) ent.model.shieldDome.visible = true;
          this.spawnSkyPillar(ent.x, ent.z, 2.1, 20, 0xfef08a, 0.9);
          this.spawnShockwaveDome(ent.x, ent.z, 5.2, 0xfde047, 0.65);
          this.spawnRuneRing(ent.x, ent.z, 4.4, 0xfef08a, 0.8);
          this.spawnBurst(ent.x, ent.y + 1.8, ent.z, 0xfde047, 18, 8.5);
          this.applyAoEDamage(caster, ent.x, ent.z, 5.2, dmg, 0, 0, ab.damageType, ab);
          this.addFloat(ent.x, ent.y + 3.4, ent.z, 'АНГЕЛ-ХРАНИТЕЛЬ!', '#fef08a', 14);
        }
      }
      this.screenShake = Math.max(this.screenShake, 0.22);
    }
    // === MAGE (Tempest Archmage) ===
    else if (ab.id === 'frost') {
      // Ледяная Нова: crystal pillar, frost dome & 55% slow
      this.emitSfx('spell:frost', caster.x, caster.z);
      this.applyAoEDamage(caster, tx, tz, ab.radius, dmg, 0, 3.5, ab.damageType, ab);
      for (const t of this.findEnemiesInRadius(tx, tz, ab.radius, caster.team)) {
        if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
          t.slowFactor = Math.min(t.slowFactor, 0.45);
        }
      }
      this.spawnShockwaveDome(tx, tz, ab.radius, 0x38bdf8, 0.56);
      this.spawnSkyPillar(tx, tz, ab.radius * 0.35, 14, 0xbae6fd, 0.46);
      this.spawnRuneRing(tx, tz, ab.radius, 0x7dd3fc, 0.62);
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.2, tz, 0xbae6fd, 24, 10.5);
      this.screenShake = Math.max(this.screenShake, 0.14);
    } else if (ab.id === 'chain') {
      // Цепь Мороза: encases primary target (root + disarm + DoT) & chains frost lightning to 2 extra enemies!
      this.emitSfx('spell:frost', caster.x, caster.z);
      let target: Entity | null = null;
      let bestD = ab.radius + 1.8;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === caster.team || (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral')) continue;
        const d = Math.hypot(ent.x - tx, ent.z - tz);
        if (d < bestD) {
          bestD = d;
          target = ent;
        }
      }
      if (target) {
        if ((target.magicBreakerTimer ?? 0) > 0) {
          this.addFloat(target.x, target.y + 2.8, target.z, 'ИММУН', '#fbbf24', 12);
        } else {
          const dur = 1.0 + lvl * 0.5;
          target.rootTimer = Math.max(target.rootTimer, dur);
          target.disarmTimer = Math.max(target.disarmTimer ?? 0, dur);
          target.dotTimer = dur;
          target.dotTick = 0.25;
          target.dotDps = dmg * 2;
          target.dotSourceId = caster.id;
          this.spawnThickBeam(caster.x, caster.y + 1.8, caster.z, target.x, target.y + 1.3, target.z, 0.22, 0x7dd3fc, 0.32);
          this.spawnLightningBeam(caster.x, caster.y + 1.8, caster.z, target.x, target.y + 1.3, target.z, 0xe0f2fe);
          this.spawnShockwaveDome(target.x, target.z, 2.8, 0x38bdf8, 0.45);
          this.spawnSkyPillar(target.x, target.z, 0.9, 9.5, 0x7dd3fc, 0.42);
          this.spawnBurst(target.x, target.y + 1.4, target.z, 0xe0f2fe, 16, 8);
          this.addFloat(target.x, target.y + 3.1, target.z, `ОКОВЫ ${dur.toFixed(1)}с`, '#7dd3fc', 13);

          // Chain lightning jump to up to 2 nearby enemies
          const secondary = this.findEnemiesInRadius(target.x, target.z, 8.5, caster.team)
            .filter((e) => e.id !== target!.id && (e.kind === 'hero' || e.kind === 'creep' || e.kind === 'neutral'))
            .slice(0, 2);
          let prev = target;
          for (const next of secondary) {
            this.spawnLightningBeam(prev.x, prev.y + 1.3, prev.z, next.x, next.y + 1.3, next.z, 0x818cf8);
            this.spawnThickBeam(prev.x, prev.y + 1.3, prev.z, next.x, next.y + 1.3, next.z, 0.14, 0x38bdf8, 0.25);
            this.dealDamage(next, dmg * 1.65, caster, ab.damageType, ab, true);
            if ((next.magicBreakerTimer ?? 0) <= 0) {
              next.slowTimer = Math.max(next.slowTimer, 1.8);
              next.slowFactor = Math.min(next.slowFactor, 0.55);
            }
            this.spawnBurst(next.x, next.y + 1.3, next.z, 0x818cf8, 10, 6);
            prev = next;
          }
        }
      } else {
        this.spawnRingFx(tx, tz, 2.2, 0x38bdf8, 0.35);
      }
    } else if (ab.id === 'arcane_surge') {
      // Сияние Тайны: restores mana to allies, silences enemies, star dome + sky pillar
      this.emitSfx('spell:lightning', caster.x, caster.z);
      const mpGain = 70 + lvl * 40;
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== caster.team || ally.kind !== 'hero') continue;
        if (Math.hypot(ally.x - caster.x, ally.z - caster.z) <= ab.radius) {
          ally.mana = Math.min((ally.maxMana ?? 0) + (ally.soulEaterBonusMana ?? 0), (ally.mana ?? 0) + mpGain);
          this.addFloat(ally.x, ally.y + 3.0, ally.z, `+${mpGain} MP`, '#60a5fa', 13);
          this.spawnSkyPillar(ally.x, ally.z, 0.9, 10, 0x60a5fa, 0.45);
          this.spawnBurst(ally.x, ally.y + 1.3, ally.z, 0x60a5fa, 10, 6);
        }
      }
      for (const t of this.findEnemiesInRadius(caster.x, caster.z, ab.radius, caster.team)) {
        if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
          t.silencedTimer = Math.max(t.silencedTimer ?? 0, 2.5);
        }
        this.dealDamage(t, dmg, caster, ab.damageType, ab, true);
      }
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius, 0xa78bfa, 0.56);
      this.spawnRuneRing(caster.x, caster.z, ab.radius, 0x818cf8, 0.72);
    } else if (ab.id === 'meteor') {
      // Ледяной Буран: massive blizzard zone with falling frost shards & domes
      this.emitSfx('spell:ult', caster.x, caster.z);
      this.spawnSpellZone(caster, tx, tz, ab.radius, 4.5, 'meteor', dmg, 0x7dd3fc, 'magical', ab);
      this.spawnRuneRing(tx, tz, ab.radius, 0x38bdf8, 4.2);
      this.spawnShockwaveDome(tx, tz, ab.radius * 0.92, 0x7dd3fc, 0.65);
    }
    // === RANGER (Gale Ranger) ===
    else if (ab.id === 'volley') {
      // Град Мороза: 7 piercing frost arrows scaling with hero attack damage (shared hitIds: max 1 hit per enemy!)
      this.emitSfx('spell:arrow', caster.x, caster.z);
      const totalDmg = dmg + Math.round(caster.damage * 0.45);
      const baseAngle = Math.atan2(dirZ, dirX);
      const sharedVolleyHits = new Set<string>();
      for (let i = -3; i <= 3; i++) {
        const a = baseAngle + i * 0.115;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 1.35,
          z: caster.z,
          vx: Math.cos(a) * 37,
          vz: Math.sin(a) * 37,
          speed: 37,
          damage: totalDmg,
          color: i % 2 === 0 ? 0x38bdf8 : 0x34d399,
          radius: 0.44,
          pierce: true,
          slowDuration: 3.0,
          hitIds: sharedVolleyHits,
          life: 0.52,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnSlashArc(caster.x, caster.z, Math.atan2(dirX, dirZ), 3.4, 0x7dd3fc, 0.28);
      this.spawnBurst(caster.x + dirX * 1.4, caster.y + 1.3, caster.z + dirZ * 1.4, 0x7dd3fc, 10, 6);
    } else if (ab.id === 'snare') {
      // Штормовой Шквал: knockback + silence + lingering swirling wind vortex (2s)
      this.emitSfx('spell:dash', caster.x, caster.z);
      const silDur = 2.0 + lvl * 0.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === caster.team) continue;
        const rx = ent.x - caster.x;
        const rz = ent.z - caster.z;
        const proj = rx * dirX + rz * dirZ;
        if (proj < -1 || proj > ab.range) continue;
        const perp = Math.abs(rx * -dirZ + rz * dirX);
        if (perp > ab.radius + ent.radius * 0.5) continue;
        if (ent.kind !== 'tower' && ent.kind !== 'barracks' && ent.kind !== 'ancient' && (ent.magicBreakerTimer ?? 0) <= 0) {
          ent.silencedTimer = Math.max(ent.silencedTimer ?? 0, silDur);
          ent.x = THREE.MathUtils.clamp(ent.x + dirX * 5.2, -MAP_HALF + 2, MAP_HALF - 2);
          ent.z = THREE.MathUtils.clamp(ent.z + dirZ * 5.2, -MAP_HALF + 2, MAP_HALF - 2);
          ent.y = groundHeightAt(ent.x, ent.z);
          ent.moveDest = null;
          this.addFloat(ent.x, ent.y + 3.0, ent.z, `БЕЗМОЛВИЕ ${silDur.toFixed(1)}с`, '#2dd4bf', 12);
        }
        this.dealDamage(ent, dmg, caster, ab.damageType, ab, true);
      }
      const vx = caster.x + dirX * 7.5;
      const vz = caster.z + dirZ * 7.5;
      this.spawnSpellZone(caster, vx, vz, ab.radius, 2.0, 'wind_vortex', dmg * 0.25, 0x2dd4bf, 'magical', ab);
      this.spawnSlashArc(caster.x, caster.z, Math.atan2(dirX, dirZ), 5.2, 0x5eead4, 0.34);
      this.spawnBurst(vx, groundHeightAt(vx, vz) + 1.3, vz, 0x5eead4, 20, 9);
    } else if (ab.id === 'wind_focus') {
      // Зов Ветра: bonus DMG from AGI, AS, haste & emerald gale ring
      this.emitSfx('spell:dash', caster.x, caster.z);
      const bonusDmg = Math.round((caster.agi ?? 20) * (0.1 + lvl * 0.1));
      caster.precisionBonusDmg = bonusDmg;
      caster.precisionAuraTimer = 5.0;
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 4.0);
      this.recalcHeroStats(caster);
      this.spawnRuneRing(caster.x, caster.z, 4.5, 0x6ee7b7, 0.65);
      this.spawnShockwaveDome(caster.x, caster.z, 3.8, 0x34d399, 0.42);
      this.spawnBurst(caster.x, caster.y + 1.2, caster.z, 0x6ee7b7, 14, 7);
      this.addFloat(caster.x, caster.y + 3.1, caster.z, `+${bonusDmg} УРОН · ВЕТЕР`, '#6ee7b7', 13);
    } else if (ab.id === 'storm') {
      // Шквальный Огонь: +250% attack speed, split-shot arrows & luminous storm pillar
      this.emitSfx('spell:ult', caster.x, caster.z);
      const dur = 4.0 + lvl * 1.0;
      caster.focusFireTimer = dur;
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, dur * 0.6);
      this.recalcHeroStats(caster);
      this.spawnSkyPillar(caster.x, caster.z, 1.9, 18, 0xa7f3d0, 0.72);
      this.spawnShockwaveDome(caster.x, caster.z, 5.2, 0x34d399, 0.55);
      this.spawnRuneRing(caster.x, caster.z, 4.4, 0xfef08a, 0.8);
      this.addFloat(caster.x, caster.y + 3.3, caster.z, 'ШКВАЛЬНЫЙ ОГОНЬ!', '#a7f3d0', 14);
    }
    // === BERSERKER (Iron Berserker) ===
    else if (ab.id === 'whirlwind') {
      // Спираль Топора: double spinning crimson slash arcs, pull taunt, +12 ARM & 3s bleed DoT
      this.emitSfx('spell:dash', caster.x, caster.z);
      caster.attackAnim = 1.2;
      caster.armorBuff = Math.max(caster.armorBuff ?? 0, 12);
      caster.armorBuffTimer = Math.max(caster.armorBuffTimer ?? 0, 3.0);
      for (const t of this.findEnemiesInRadius(caster.x, caster.z, ab.radius, caster.team)) {
        if (t.kind === 'hero' || t.kind === 'creep' || t.kind === 'neutral') {
          if ((t.magicBreakerTimer ?? 0) <= 0) {
            t.targetId = caster.id;
            const pdx = caster.x - t.x;
            const pdz = caster.z - t.z;
            const pd = Math.hypot(pdx, pdz) || 1;
            if (pd > 2.8) {
              t.x += (pdx / pd) * Math.min(2.6, pd - 2.2);
              t.z += (pdz / pd) * Math.min(2.6, pd - 2.2);
              t.y = groundHeightAt(t.x, t.z);
            }
            t.dotTimer = Math.max(t.dotTimer ?? 0, 3.0);
            t.dotTick = 0.5;
            t.dotDps = 22 + lvl * 10;
            t.dotSourceId = caster.id;
          }
        }
        this.dealDamage(t, dmg, caster, 'pure', ab, true);
      }
      this.spawnSlashArc(caster.x, caster.z, caster.rotation, ab.radius * 0.92, 0xef4444, 0.38);
      this.spawnSlashArc(caster.x, caster.z, caster.rotation + Math.PI, ab.radius * 0.72, 0xfb923c, 0.42);
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius * 0.85, 0xef4444, 0.38);
      this.spawnBurst(caster.x, caster.y + 1.3, caster.z, 0xf87171, 22, 10);
      this.screenShake = Math.max(this.screenShake, 0.24);
    } else if (ab.id === 'bloodroar') {
      // Жажда Битвы: crimson wave curse (5s DoT, slow) + haste/AS on self
      this.emitSfx('spell:holy', caster.x, caster.z);
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 4.0);
      caster.atkSpeedBuffTimer = Math.max(caster.atkSpeedBuffTimer ?? 0, 4.0);
      this.recalcHeroStats(caster);
      const targets = this.findEnemiesInRadius(tx, tz, ab.radius, caster.team);
      for (const t of targets) {
        if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
          t.dotTimer = 5.0;
          t.dotTick = 0.5;
          t.dotDps = dmg;
          t.dotSourceId = caster.id;
          t.slowTimer = Math.max(t.slowTimer, 5.0);
          t.slowFactor = 0.65;
          this.addFloat(t.x, t.y + 3.0, t.z, 'ЖАЖДА БИТВЫ', '#fb7185', 12);
        }
      }
      this.spawnThickBeam(caster.x, caster.y + 1.4, caster.z, tx, groundHeightAt(tx, tz) + 1.0, tz, 0.22, 0xfb7185, 0.24);
      this.spawnShockwaveDome(tx, tz, ab.radius, 0xfb7185, 0.45);
      this.spawnRuneRing(tx, tz, ab.radius, 0xef4444, 0.65);
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.1, tz, 0xfb7185, 18, 8.5);
    } else if (ab.id === 'cleave_slam') {
      // Прыжок Палача: leaps to target point & slams the earth (-6 ARM, 1.6s stun, shock dome)
      this.emitSfx('spell:dash', caster.x, caster.z);
      const startX = caster.x;
      const startZ = caster.z;
      this.spawnBurst(startX, caster.y + 0.8, startZ, 0xf97316, 12, 6);
      const leapDist = Math.min(10.5, clampedDist);
      const lx = THREE.MathUtils.clamp(caster.x + dirX * leapDist, -MAP_HALF + 2, MAP_HALF - 2);
      const lz = THREE.MathUtils.clamp(caster.z + dirZ * leapDist, -MAP_HALF + 2, MAP_HALF - 2);
      caster.x = lx;
      caster.z = lz;
      caster.y = groundHeightAt(lx, lz);
      caster.moveDest = null;
      this.spawnThickBeam(startX, groundHeightAt(startX, startZ) + 1.1, startZ, lx, caster.y + 1.0, lz, 0.2, 0xfb923c, 0.24);
      for (const t of this.findEnemiesInRadius(lx, lz, ab.radius, caster.team)) {
        if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
          t.armorDebuff = Math.max(t.armorDebuff ?? 0, 6);
          t.armorDebuffTimer = Math.max(t.armorDebuffTimer ?? 0, 6.0);
        }
      }
      this.applyAoEDamage(caster, lx, lz, ab.radius, dmg, 1.6, 0, 'physical', ab);
      this.spawnShockwaveDome(lx, lz, ab.radius, 0xf97316, 0.48);
      this.spawnSlashArc(lx, lz, caster.rotation, ab.radius * 0.9, 0xfb923c, 0.34);
      this.spawnBurst(lx, caster.y + 0.8, lz, 0xfb923c, 22, 10);
      this.screenShake = Math.max(this.screenShake, 0.28);
    } else if (ab.id === 'earthquake') {
      // Карающий Клинок: execute with crimson sky pillar & knockback shockwave on kill
      this.emitSfx('spell:ult', caster.x, caster.z);
      let victim: Entity | null = null;
      let bestD = ab.radius + 2.5;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === caster.team || (ent.kind !== 'hero' && ent.kind !== 'creep' && ent.kind !== 'neutral')) continue;
        const d = Math.hypot(ent.x - tx, ent.z - tz);
        if (d < bestD) {
          bestD = d;
          victim = ent;
        }
      }
      if (victim) {
        const threshold = 125 + lvl * 125;
        if (victim.hp <= threshold) {
          const vx = victim.x;
          const vz = victim.z;
          this.dealDamage(victim, Math.max(9999, victim.hp + 500), caster, 'pure', ab, true);
          caster.abilityCooldowns![3] = 0;
          caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 6.0);
          caster.atkSpeedBuffTimer = Math.max(caster.atkSpeedBuffTimer ?? 0, 6.0);
          this.recalcHeroStats(caster);
          // Knockback nearby enemies on execute!
          for (const near of this.findEnemiesInRadius(vx, vz, 6.5, caster.team)) {
            if (near.kind !== 'hero' && near.kind !== 'creep' && near.kind !== 'neutral') continue;
            if ((near.magicBreakerTimer ?? 0) > 0) continue;
            const ndx = near.x - vx;
            const ndz = near.z - vz;
            const nd = Math.hypot(ndx, ndz) || 1;
            near.x = THREE.MathUtils.clamp(near.x + (ndx / nd) * 3.8, -MAP_HALF + 2, MAP_HALF - 2);
            near.z = THREE.MathUtils.clamp(near.z + (ndz / nd) * 3.8, -MAP_HALF + 2, MAP_HALF - 2);
            near.y = groundHeightAt(near.x, near.z);
          }
          this.spawnSkyPillar(vx, vz, 2.2, 22, 0xef4444, 0.72);
          this.spawnShockwaveDome(vx, vz, 6.8, 0xef4444, 0.62);
          this.spawnRuneRing(vx, vz, 5.4, 0xfca5a5, 0.75);
          this.spawnBurst(vx, groundHeightAt(vx, vz) + 1.5, vz, 0xef4444, 34, 13.5);
          this.addFloat(vx, groundHeightAt(vx, vz) + 3.5, vz, 'КАЗНЬ!!', '#ef4444', 19);
          this.screenShake = Math.max(this.screenShake, 0.36);
        } else {
          this.dealDamage(victim, dmg * 0.72, caster, 'pure', ab, true);
          this.spawnSkyPillar(victim.x, victim.z, 1.1, 12, 0xfca5a5, 0.35);
          this.spawnShockwaveDome(victim.x, victim.z, 3.2, 0xfca5a5, 0.38);
        }
      } else {
        this.spawnRingFx(tx, tz, 2.5, 0xef4444, 0.35);
      }
    }
    // === ASSASSIN (Nightblade) ===
    else if (ab.id === 'shuriken') {
      // Веер Тьмы: 5 piercing violet dusk blades with slow (shared hitIds: max 1 hit per enemy!)
      this.emitSfx('spell:arrow', caster.x, caster.z);
      const baseAngle = Math.atan2(dirZ, dirX);
      const sharedShurikenHits = new Set<string>();
      for (let i = -2; i <= 2; i++) {
        const a = baseAngle + i * 0.145;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 1.35,
          z: caster.z,
          vx: Math.cos(a) * 38,
          vz: Math.sin(a) * 38,
          speed: 38,
          damage: dmg,
          color: i === 0 ? 0xf0abfc : 0xc084fc,
          radius: 0.44,
          pierce: true,
          slowDuration: 1.5,
          hitIds: sharedShurikenHits,
          life: 0.46,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnSlashArc(caster.x, caster.z, Math.atan2(dirX, dirZ), 3.6, 0xc084fc, 0.28);
    } else if (ab.id === 'shadowstep') {
      // Мерцающий Скачок: bursts at BOTH origin & destination + violet lightning tether
      this.emitSfx('spell:dash', caster.x, caster.z);
      const sx = caster.x;
      const sz = caster.z;
      this.applyAoEDamage(caster, sx, sz, ab.radius * 0.78, dmg * 0.65, 0, 1.2, ab.damageType, ab);
      this.spawnShockwaveDome(sx, sz, ab.radius * 0.72, 0x7e22ce, 0.4);
      this.spawnBurst(sx, caster.y + 1.2, sz, 0x7e22ce, 16, 7);
      caster.x = THREE.MathUtils.clamp(tx, -MAP_HALF + 2, MAP_HALF - 2);
      caster.z = THREE.MathUtils.clamp(tz, -MAP_HALF + 2, MAP_HALF - 2);
      caster.y = groundHeightAt(caster.x, caster.z);
      caster.moveDest = null;
      this.spawnThickBeam(sx, groundHeightAt(sx, sz) + 1.3, sz, caster.x, caster.y + 1.3, caster.z, 0.22, 0xe879f9, 0.28);
      this.spawnLightningBeam(sx, groundHeightAt(sx, sz) + 1.3, sz, caster.x, caster.y + 1.3, caster.z, 0xf0abfc);
      this.applyAoEDamage(caster, caster.x, caster.z, ab.radius, dmg, 0, 1.6, ab.damageType, ab);
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius, 0xc084fc, 0.48);
      this.spawnBurst(caster.x, caster.y + 1.2, caster.z, 0xe879f9, 20, 8.5);
    } else if (ab.id === 'mark') {
      // Танец Теней: Blur + launches 4 dusk blades radially!
      this.emitSfx('spell:holy', caster.x, caster.z);
      caster.blurTimer = 4.0;
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 2.5);
      for (let i = 0; i < 4; i++) {
        const a = caster.rotation + (i / 4) * Math.PI * 2;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 1.3,
          z: caster.z,
          vx: Math.sin(a) * 32,
          vz: Math.cos(a) * 32,
          speed: 32,
          damage: dmg,
          color: 0xe879f9,
          radius: 0.42,
          pierce: true,
          hitIds: new Set(),
          life: 0.36,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnRuneRing(caster.x, caster.z, 3.8, 0xe879f9, 0.56);
      this.spawnShockwaveDome(caster.x, caster.z, 3.2, 0xc084fc, 0.4);
      this.addFloat(caster.x, caster.y + 3.2, caster.z, 'РАЗМЫТИЕ И КРИТ!', '#e879f9', 14);
    } else if (ab.id === 'bladestorm') {
      // Омнислеш: invulnerable dash flurry
      this.emitSfx('spell:ult', caster.x, caster.z);
      const hits = 2 + lvl * 2;
      caster.omnislashHits = hits;
      caster.omnislashTimer = 0.02;
      caster.omnislashDmg = dmg + Math.round(caster.damage * 0.7);
      caster.invulnTimer = hits * 0.22 + 0.3;
      caster.x = THREE.MathUtils.clamp(tx, -MAP_HALF + 2, MAP_HALF - 2);
      caster.z = THREE.MathUtils.clamp(tz, -MAP_HALF + 2, MAP_HALF - 2);
      caster.y = groundHeightAt(caster.x, caster.z);
      this.spawnSkyPillar(caster.x, caster.z, 1.8, 16, 0xf0abfc, 0.5);
      this.spawnShockwaveDome(caster.x, caster.z, 4.6, 0xe879f9, 0.5);
      this.addFloat(caster.x, caster.y + 3.4, caster.z, 'ОМНИСЛЕШ!', '#f0abfc', 16);
    }
    // === ENGINEER (Clockwork Engineer) ===
    else if (ab.id === 'laser') {
      // Ионный Луч: single-target beam + blind. With Zhrolik's Scepter, bounces infinitely within 14.5 radius!
      this.emitSfx('spell:lightning', caster.x, caster.z);
      let target: Entity | null = forcedTarget;
      let bestD = 5.5;
      const maxLaserDist = ab.range + (caster.castRangeBonus ?? 0) + 3.0;
      if (!target) {
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.team === caster.team) continue;
          if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, caster.team)) continue;
          if (Math.hypot(ent.x - caster.x, ent.z - caster.z) > maxLaserDist) continue;
          const d = Math.hypot(ent.x - tx, ent.z - tz);
          if (d < bestD) {
            bestD = d;
            target = ent;
          }
        }
      }
      if (target) {
        const hitIds = new Set<string>();
        let prevX = caster.x;
        let prevY = caster.y + 1.7;
        let prevZ = caster.z;
        let cur: Entity | null = target;
        let bounceCount = 0;
        while (cur) {
          hitIds.add(cur.id);
          const endY = cur.y + 1.3;
          this.spawnThickBeam(prevX, prevY, prevZ, cur.x, endY, cur.z, bounceCount === 0 ? 0.36 : 0.28, 0x38bdf8, 0.34);
          this.spawnLightningBeam(prevX, prevY, prevZ, cur.x, endY, cur.z, 0xe0f2fe);
          this.spawnBurst(cur.x, endY, cur.z, 0x38bdf8, bounceCount === 0 ? 16 : 10, 7.5);
          if (cur.kind !== 'tower' && cur.kind !== 'barracks' && cur.kind !== 'ancient') {
            cur.blindTimer = 3.0;
            this.addFloat(cur.x, cur.y + 3.0, cur.z, 'СЛЕПОТА 3с!', '#7dd3fc', 12);
          }
          this.dealDamage(cur, dmg, caster, 'pure', ab, true);
          if (!caster.hasScepter) break;
          // Infinite Scepter bounce to nearest unhit enemy within 14.5 radius!
          prevX = cur.x;
          prevY = endY;
          prevZ = cur.z;
          let next: Entity | null = null;
          let minD = 14.5;
          for (const e of this.entities.values()) {
            if (!e.alive || e.team === caster.team || e.team === 'neutral' || hitIds.has(e.id)) continue;
            if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
            const d = Math.hypot(e.x - prevX, e.z - prevZ);
            if (d < minD) {
              minD = d;
              next = e;
            }
          }
          cur = next;
          if (cur) {
            bounceCount++;
            if (bounceCount <= 6) this.emitSfx('laserBounce', cur.x, cur.z);
          }
        }
        if (caster.isPlayer && bounceCount > 0) {
          this.addFloat(caster.x, caster.y + 3.5, caster.z, `ЛАЗЕР ×${bounceCount + 1}!`, '#7dd3fc', 14);
        }
      }
      this.screenShake = Math.max(this.screenShake, 0.14);
    } else if (ab.id === 'missile') {
      // Ракетный Залп: 2 rockets (4 with Zhrolik's Scepter + 0.25s micro-stun, NO default stun!)
      this.emitSfx('spell:arrow', caster.x, caster.z);
      const maxRockets = caster.hasScepter ? 4 : 2;
      const enemyHeroes = Array.from(this.entities.values())
        .filter(
          (e) =>
            e.alive &&
            (e.kind === 'hero' || e.isDummy) &&
            e.team !== caster.team &&
            Math.hypot(e.x - caster.x, e.z - caster.z) <= ab.range,
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - caster.x, a.z - caster.z) - Math.hypot(b.x - caster.x, b.z - caster.z),
        )
        .slice(0, maxRockets);
      if (enemyHeroes.length === 0) {
        if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.0, caster.z, 'Нет героев в радиусе', '#94a3b8', 12);
      } else {
        enemyHeroes.forEach((eh) => {
          this.spawnProjectile({
            team: caster.team,
            sourceId: caster.id,
            x: caster.x,
            y: caster.y + 2.2,
            z: caster.z,
            vx: 0,
            vz: 0,
            targetId: eh.id,
            speed: 28,
            damage: dmg,
            color: caster.hasScepter ? 0x38bdf8 : 0xfb923c,
            radius: 0.38,
            life: 3.6,
            isSpell: true,
            damageType: 'magical',
            abilityDef: ab,
            homingMissile: true,
            scepterMicroStun: Boolean(caster.hasScepter),
          });
        });
        this.spawnBurst(caster.x, caster.y + 2.1, caster.z, 0xfb923c, 16, 6.5);
        this.spawnRingFx(caster.x, caster.z, 3.2, 0xfb923c, 0.35);
      }
    } else if (ab.id === 'march') {
      this.emitSfx('spell:ult', caster.x, caster.z);
      this.spawnSpellZone(caster, tx, tz, ab.radius, 6.0, 'march', dmg, 0xfbbf24, 'magical', ab, dirX, dirZ);
      this.spawnRuneRing(tx, tz, ab.radius, 0xfbbf24, 0.95);
    } else if (ab.id === 'rearm') {
      this.emitSfx('spell:holy', caster.x, caster.z);
      const dur = Math.max(1, 4 - lvl);
      caster.rearmTimer = dur;
      caster.rearmLevel = lvl;
      caster.moveDest = null;
      caster.attackMoveDest = null;
      caster.targetId = null;
      this.spawnSkyPillar(caster.x, caster.z, 1.5, 16, 0x2dd4bf, dur);
      this.spawnRuneRing(caster.x, caster.z, 3.4, 0x5eead4, dur);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.3, caster.z, `ПЕРЕЗАРЯДКА (${dur}с)...`, '#2dd4bf', 14);
    }
    // === OBSIDIAN TITAN ===
    else if (ab.id === 'earth_stomp') {
      // Сейсмический Топот: double shock ring, magma dome, 1.5s stun & 4 flying rock shards
      this.emitSfx('spell:dash', caster.x, caster.z);
      this.applyAoEDamage(caster, caster.x, caster.z, ab.radius, dmg, 1.5, 0, ab.damageType, ab);
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius, 0xf97316, 0.52);
      this.spawnRuneRing(caster.x, caster.z, ab.radius, 0xfdba74, 0.58);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 0.9,
          z: caster.z,
          vx: Math.cos(a) * 24,
          vz: Math.sin(a) * 24,
          speed: 24,
          damage: dmg * 0.45,
          color: 0xea580c,
          radius: 0.48,
          pierce: true,
          hitIds: new Set(),
          slowDuration: 1.5,
          life: 0.34,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnBurst(caster.x, caster.y + 1.0, caster.z, 0xfb923c, 24, 10.5);
      this.screenShake = Math.max(this.screenShake, 0.3);
    } else if (ab.id === 'obsidian_shell') {
      // Панцирь Магмы: shield, haste, molten dome & knockback!
      this.emitSfx('spell:holy', caster.x, caster.z);
      caster.shield = 270 + lvl * 98;
      caster.shieldTimer = 4.8;
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 2.8);
      if (caster.model.shieldDome) caster.model.shieldDome.visible = true;
      for (const near of this.findEnemiesInRadius(caster.x, caster.z, ab.radius, caster.team)) {
        if ((near.kind === 'hero' || near.kind === 'creep' || near.kind === 'neutral') && (near.magicBreakerTimer ?? 0) <= 0) {
          const ndx = near.x - caster.x;
          const ndz = near.z - caster.z;
          const nd = Math.hypot(ndx, ndz) || 1;
          near.x = THREE.MathUtils.clamp(near.x + (ndx / nd) * 3.4, -MAP_HALF + 2, MAP_HALF - 2);
          near.z = THREE.MathUtils.clamp(near.z + (ndz / nd) * 3.4, -MAP_HALF + 2, MAP_HALF - 2);
          near.y = groundHeightAt(near.x, near.z);
        }
      }
      this.applyAoEDamage(caster, caster.x, caster.z, ab.radius, dmg, 0, 1.5, ab.damageType, ab);
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius, 0xfb923c, 0.5);
      this.spawnRuneRing(caster.x, caster.z, ab.radius * 0.85, 0xea580c, 0.58);
      this.spawnBurst(caster.x, caster.y + 1.4, caster.z, 0xea580c, 18, 8.5);
    } else if (ab.id === 'rock_fissure') {
      // Вулканический Разлом: fan of 3 obsidian shockwaves!
      this.emitSfx('spell:dash', caster.x, caster.z);
      const baseAngle = Math.atan2(dirZ, dirX);
      for (let i = -1; i <= 1; i++) {
        const a = baseAngle + i * 0.24;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 1.0,
          z: caster.z,
          vx: Math.cos(a) * 28,
          vz: Math.sin(a) * 28,
          speed: 28,
          damage: dmg,
          color: i === 0 ? 0xfb923c : 0xea580c,
          radius: ab.radius * 0.58,
          pierce: true,
          hitIds: new Set(),
          slowDuration: 2.5,
          life: ab.range / 28,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnSlashArc(caster.x, caster.z, Math.atan2(dirX, dirZ), 4.0, 0xf97316, 0.34);
      this.spawnBurst(caster.x, caster.y + 0.9, caster.z, 0xf97316, 16, 7.5);
    } else if (ab.id === 'titan_rift') {
      // Катаклизм Магмы: giant molten crater pillar + 4 fissure bursts around rim
      this.emitSfx('spell:ult', caster.x, caster.z);
      this.spawnSpellZone(caster, tx, tz, ab.radius, 1.2, 'wrath', dmg, 0xf97316, ab.damageType, ab);
      this.spawnSkyPillar(tx, tz, ab.radius * 0.42, 24, 0xfb923c, 1.0);
      this.spawnRuneRing(tx, tz, ab.radius, 0xfdba74, 1.15);
    }
    // === VENOM LANCER ===
    else if (ab.id === 'poison_spit') {
      // Ядовитый Залп: launches 2 fanning venom globs (shared hitIds to prevent double-shotgun!)
      this.emitSfx('spell:arrow', caster.x, caster.z);
      const baseAngle = Math.atan2(dirZ, dirX);
      const sharedPoisonHits = new Set<string>();
      for (const spread of [-0.14, 0.14]) {
        const a = baseAngle + spread;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 1.45,
          z: caster.z,
          vx: Math.cos(a) * 29,
          vz: Math.sin(a) * 29,
          speed: 29,
          damage: dmg,
          color: 0x84cc16,
          radius: 0.54,
          aoeRadius: ab.radius * 0.85,
          slowDuration: 3.4,
          hitIds: sharedPoisonHits,
          life: clampedDist / 29 + 0.25,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnBurst(caster.x + dirX * 1.1, caster.y + 1.4, caster.z + dirZ * 1.1, 0xa3e635, 10, 5.5);
    } else if (ab.id === 'corrosive_spray') {
      // Кислотное Болото (ослаблен): 3.2с, -2 брони, 50% урона крипам
      this.emitSfx('spell:frost', caster.x, caster.z);
      this.spawnSpellZone(caster, tx, tz, ab.radius, 3.2, 'storm', dmg, 0xa3e635, ab.damageType, ab);
      this.spawnShockwaveDome(tx, tz, ab.radius * 0.88, 0x84cc16, 0.45);
      this.spawnRuneRing(tx, tz, ab.radius, 0xa3e635, 3.2);
    } else if (ab.id === 'viper_reflex') {
      // Токсичный Панцирь: shield + AS + pulsing venom burst around hero
      this.emitSfx('spell:dash', caster.x, caster.z);
      caster.shield = 135 + lvl * 42;
      caster.shieldTimer = 3.8;
      caster.atkSpeedBuffTimer = Math.max(caster.atkSpeedBuffTimer ?? 0, 3.8);
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 2.8);
      this.recalcHeroStats(caster);
      if (caster.model.shieldDome) caster.model.shieldDome.visible = true;
      this.applyAoEDamage(caster, caster.x, caster.z, ab.radius, dmg, 0, 1.8, ab.damageType, ab);
      this.spawnShockwaveDome(caster.x, caster.z, ab.radius, 0xbef264, 0.46);
      this.spawnBurst(caster.x, caster.y + 1.3, caster.z, 0x84cc16, 14, 7.0);
    } else if (ab.id === 'toxic_nova') {
      // Токсичная Сверхновая (ослаблена): 0.9с стан, 6 игл по 25% урона
      this.emitSfx('spell:ult', caster.x, caster.z);
      this.applyAoEDamage(caster, tx, tz, ab.radius, dmg, 0.9, 2.6, ab.damageType, ab);
      this.spawnSkyPillar(tx, tz, 1.8, 14, 0x4ade80, 0.5);
      this.spawnShockwaveDome(tx, tz, ab.radius, 0x4ade80, 0.6);
      this.spawnRuneRing(tx, tz, ab.radius, 0xa3e635, 0.7);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: tx,
          y: groundHeightAt(tx, tz) + 1.15,
          z: tz,
          vx: Math.cos(a) * 24,
          vz: Math.sin(a) * 24,
          speed: 24,
          damage: dmg * 0.25,
          color: 0xa3e635,
          radius: 0.4,
          pierce: true,
          hitIds: new Set(),
          slowDuration: 2.0,
          life: 0.42,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
      }
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.2, tz, 0x84cc16, 22, 10.5);
      this.screenShake = Math.max(this.screenShake, 0.2);
    }
    // === RIFT ORACLE / CHRONOMANCER ===
    else if (ab.id === 'time_rift') {
      // Разлом Времени: pulls enemies toward center + vertical pillar + pure burst
      this.emitSfx('spell:lightning', caster.x, caster.z);
      for (const near of this.findEnemiesInRadius(tx, tz, ab.radius + 1.8, caster.team)) {
        if ((near.kind === 'hero' || near.kind === 'creep' || near.kind === 'neutral') && (near.magicBreakerTimer ?? 0) <= 0) {
          const pdx = tx - near.x;
          const pdz = tz - near.z;
          const pd = Math.hypot(pdx, pdz) || 1;
          if (pd > 1.2) {
            near.x += (pdx / pd) * Math.min(2.8, pd - 0.9);
            near.z += (pdz / pd) * Math.min(2.8, pd - 0.9);
            near.y = groundHeightAt(near.x, near.z);
          }
        }
      }
      this.applyAoEDamage(caster, tx, tz, ab.radius, dmg, 0, 2.4, ab.damageType, ab);
      this.spawnSkyPillar(tx, tz, 1.5, 16, 0xe879f9, 0.48);
      this.spawnShockwaveDome(tx, tz, ab.radius, 0xe879f9, 0.52);
      this.spawnRuneRing(tx, tz, ab.radius, 0xf5d0fe, 0.65);
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.1, tz, 0xf0abfc, 22, 9.5);
    } else if (ab.id === 'temporal_lock') {
      // Временная Петля: root + silence + delayed second echo blast (0.9s)!
      this.emitSfx('spell:frost', caster.x, caster.z);
      const targets = this.findEnemiesInRadius(tx, tz, ab.radius, caster.team);
      for (const t of targets) {
        if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
          t.rootTimer = Math.max(t.rootTimer, 1.9);
          t.silencedTimer = Math.max(t.silencedTimer ?? 0, 2.0);
        }
        this.dealDamage(t, dmg, caster, ab.damageType, ab, true);
      }
      this.spawnSpellZone(caster, tx, tz, ab.radius, 0.95, 'delay_burst', dmg * 0.72, 0xc084fc, ab.damageType, ab);
      this.spawnRuneRing(tx, tz, ab.radius, 0xa855f7, 0.95);
      this.spawnShockwaveDome(tx, tz, ab.radius * 0.85, 0xa855f7, 0.45);
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.0, tz, 0xc084fc, 16, 7.5);
    } else if (ab.id === 'chronos_surge') {
      // Импульс Вечности: mana + shield + haste + trims 1.5s off other ability cooldowns!
      this.emitSfx('spell:holy', caster.x, caster.z);
      const mpGain = 105 + lvl * 28;
      caster.mana = Math.min((caster.maxMana ?? 0) + (caster.soulEaterBonusMana ?? 0), (caster.mana ?? 0) + mpGain);
      caster.shield = 185 + lvl * 65;
      caster.shieldTimer = 4.2;
      caster.hasteTimer = Math.max(caster.hasteTimer ?? 0, 3.2);
      if (caster.abilityCooldowns) {
        for (let ci = 0; ci < 4; ci++) {
          if (ci !== idx && caster.abilityCooldowns[ci] > 0) {
            caster.abilityCooldowns[ci] = Math.max(0, caster.abilityCooldowns[ci] - 1.5);
          }
        }
      }
      if (caster.model.shieldDome) caster.model.shieldDome.visible = true;
      this.spawnSkyPillar(caster.x, caster.z, 1.3, 14, 0xf5d0fe, 0.5);
      this.spawnRuneRing(caster.x, caster.z, 4.0, 0xfacc15, 0.65);
      this.spawnShockwaveDome(caster.x, caster.z, 3.6, 0xe879f9, 0.42);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.0, caster.z, `+${mpGain} MP · −1.5с КД`, '#e879f9', 13);
    } else if (ab.id === 'stasis_collapse') {
      // Коллапс Времени: massive golden-violet dome, towering pillar, 2.3s stun & 3 concentric rings
      this.emitSfx('spell:ult', caster.x, caster.z);
      this.applyAoEDamage(caster, tx, tz, ab.radius, dmg, 2.3, 2.6, ab.damageType, ab);
      this.spawnSkyPillar(tx, tz, ab.radius * 0.46, 26, 0xfacc15, 0.9);
      this.spawnShockwaveDome(tx, tz, ab.radius, 0xe879f9, 0.85);
      this.spawnShockwaveDome(tx, tz, ab.radius * 0.68, 0xfacc15, 0.62);
      this.spawnRuneRing(tx, tz, ab.radius, 0xfacc15, 0.95);
      this.spawnRingFx(tx, tz, ab.radius * 0.52, 0xf5d0fe, 0.55);
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.5, tz, 0xe879f9, 32, 13);
      this.screenShake = Math.max(this.screenShake, 0.34);
    } else if (ab.id === 'chaos_bolt') {
      // Chaos Knight Q: unpredictable stun (1.4–3.2s) & damage roll (0.85x–1.6x)
      this.emitSfx('spell:lightning', caster.x, caster.z);
      const target = forcedTarget ?? this.findNearestEnemy(tx, tz, caster.team, 6.5, true);
      if (target) {
        const stunRoll = 1.4 + Math.random() * (0.9 + lvl * 0.3);
        const dmgRoll = Math.round(dmg * (0.85 + Math.random() * 0.75));
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x,
          y: caster.y + 1.5,
          z: caster.z,
          vx: 0,
          vz: 0,
          targetId: target.id,
          speed: 26,
          damage: dmgRoll,
          color: 0xff2a1a,
          radius: 0.68,
          stunDuration: stunRoll,
          slowDuration: 1.5,
          life: 2.2,
          isSpell: true,
          damageType: ab.damageType,
          abilityDef: ab,
        });
        this.spawnBurst(caster.x, caster.y + 1.5, caster.z, 0xff2a1a, 10, 6);
        this.addFloat(target.x, target.y + 3.2, target.z, `СТАН ${stunRoll.toFixed(1)}с!`, '#fb7185', 14);
      } else {
        this.spawnRingFx(tx, tz, 3.0, 0xff2a1a, 0.45);
      }
    } else if (ab.id === 'reality_rift') {
      // Chaos Knight W: pulls caster + ALL illusions + target enemy together with -armor debuff!
      this.emitSfx('spell:dash', caster.x, caster.z);
      const target = forcedTarget ?? this.findNearestEnemy(tx, tz, caster.team, 7.5, true);
      const midX = target ? THREE.MathUtils.clamp((caster.x + target.x) * 0.5, -MAP_HALF + 2, MAP_HALF - 2) : THREE.MathUtils.clamp(tx, -MAP_HALF + 2, MAP_HALF - 2);
      const midZ = target ? THREE.MathUtils.clamp((caster.z + target.z) * 0.5, -MAP_HALF + 2, MAP_HALF - 2) : THREE.MathUtils.clamp(tz, -MAP_HALF + 2, MAP_HALF - 2);
      const ang = target ? Math.atan2(target.x - caster.x, target.z - caster.z) : caster.rotation;
      this.spawnThickBeam(caster.x, caster.y + 1.4, caster.z, midX, groundHeightAt(midX, midZ) + 1.4, midZ, 0.35, 0xdc2626, 0.4);
      caster.x = THREE.MathUtils.clamp(midX - Math.sin(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
      caster.z = THREE.MathUtils.clamp(midZ - Math.cos(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
      caster.y = groundHeightAt(caster.x, caster.z);
      caster.rotation = ang;
      caster.moveDest = null;

      // Teleport every active Phantasm illusion to surround the pulled enemy!
      let illIdx = 0;
      for (const e of this.entities.values()) {
        if (e.alive && e.isIllusion && e.ownerId === caster.id) {
          const ringA = ang + (illIdx - 1) * 1.1 + Math.PI * 0.35;
          e.x = THREE.MathUtils.clamp(midX + Math.sin(ringA) * 2.0, -MAP_HALF + 2, MAP_HALF - 2);
          e.z = THREE.MathUtils.clamp(midZ + Math.cos(ringA) * 2.0, -MAP_HALF + 2, MAP_HALF - 2);
          e.y = groundHeightAt(e.x, e.z);
          e.rotation = Math.atan2(midX - e.x, midZ - e.z);
          if (target) e.targetId = target.id;
          illIdx++;
        }
      }
      if (target && target.kind !== 'tower' && target.kind !== 'barracks' && target.kind !== 'ancient') {
        target.x = THREE.MathUtils.clamp(midX + Math.sin(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
        target.z = THREE.MathUtils.clamp(midZ + Math.cos(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
        target.y = groundHeightAt(target.x, target.z);
        target.armorDebuff = Math.max(target.armorDebuff ?? 0, 2 + lvl * 1.5);
        target.armorDebuffTimer = Math.max(target.armorDebuffTimer ?? 0, 6.0);
        target.stunTimer = Math.max(target.stunTimer, 0.35);
        this.dealDamage(target, dmg, caster, ab.damageType, ab, true);
        caster.targetId = target.id;
      }
      this.spawnRuneRing(midX, midZ, 3.8, 0xdc2626, 0.6);
      this.spawnShockwaveDome(midX, midZ, 4.2, 0xf59e0b, 0.45);
      this.spawnBurst(midX, groundHeightAt(midX, midZ) + 1.4, midZ, 0xff2a1a, 20, 9);
      this.screenShake = Math.max(this.screenShake, 0.16);
      if (caster.isPlayer && this.camLocked) this.camDesiredTarget.set(caster.x, 0, caster.z);
    } else if (ab.id === 'chaos_strike') {
      // Chaos Knight E active surge: attack speed burst + crimson shockwave hit
      this.emitSfx('spell:holy', caster.x, caster.z);
      caster.atkSpeedBuffTimer = Math.max(caster.atkSpeedBuffTimer ?? 0, 5.0);
      this.recalcHeroStats(caster);
      this.applyAoEDamage(caster, caster.x, caster.z, Math.max(4.5, ab.radius), dmg, 0.5, 1.8, ab.damageType, ab);
      this.spawnSlashArc(caster.x, caster.z, caster.rotation, 4.2, 0xff2a1a, 0.36);
      this.spawnRingFx(caster.x, caster.z, 4.5, 0xf97316, 0.5);
      this.spawnBurst(caster.x, caster.y + 1.4, caster.z, 0xdc2626, 16, 7.5);
    } else if (ab.id === 'phantasm') {
      // Chaos Knight R: summons 2/3/4 fiery mounted illusions that deal heavy damage!
      this.emitSfx('spell:ult', caster.x, caster.z);
      const count = 1 + lvl; // 2 / 3 / 4
      this.spawnHeroIllusions(caster, count, 24, 0.55 + lvl * 0.12, 2.5, 0xff2a1a);
      this.spawnShockwaveDome(caster.x, caster.z, 6.2, 0xdc2626, 0.65);
      this.spawnRuneRing(caster.x, caster.z, 5.0, 0xf59e0b, 0.85);
      this.spawnSkyPillar(caster.x, caster.z, 2.0, 18, 0xff2a1a, 0.72);
      this.screenShake = Math.max(this.screenShake, 0.25);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.6, caster.z, `ФАНТАЗМА ×${count}!`, '#fb7185', 16);
    } else if (ab.id === 'avalanche') {
      // Tiny Q: buffed boulder avalanche AoE + cast animation burst + stun (x2 vs tossed!)
      this.emitSfx('impact', caster.x, caster.z, { intensity: 1.25 });
      const rad = Math.max(5.8, ab.radius);
      const baseY = groundHeightAt(tx, tz);
      for (let b = 0; b < 6; b++) {
        const ba = (b / 6) * Math.PI * 2 + Math.random() * 0.4;
        const br = 1.4 + Math.random() * (rad * 0.68);
        this.spawnBurst(tx + Math.cos(ba) * br, baseY + 1.6 + Math.random() * 1.4, tz + Math.sin(ba) * br, b % 2 === 0 ? 0xa8a29e : 0x57534e, 8, 8.2);
      }
      const targets = this.findEnemiesInRadius(tx, tz, rad, caster.team);
      for (const t of targets) {
        const isBldg = t.kind === 'tower' || t.kind === 'barracks' || t.kind === 'ancient';
        if (!isBldg && (t.magicBreakerTimer ?? 0) <= 0) {
          t.stunTimer = Math.max(t.stunTimer, 1.4 + lvl * 0.25);
          t.slowTimer = Math.max(t.slowTimer, 2.4);
          t.slowFactor = 0.5;
        }
        const mult = (t.tossedTimer ?? 0) > 0 || Boolean(t.tossAir) ? 2.0 : 1.0;
        if (mult > 1.5 && caster.isPlayer) {
          this.addFloat(t.x, t.y + 3.2, t.z, '×2 ЛАВИНА!', '#fde047', 16);
        }
        this.dealDamage(t, Math.round(dmg * mult), caster, ab.damageType, ab, true);
      }
      this.spawnShockwaveDome(tx, tz, rad, 0xa8a29e, 0.58);
      this.spawnRuneRing(tx, tz, rad, 0xd6d3d1, 0.72);
      this.spawnRingFx(tx, tz, rad * 0.6, 0x78716c, 0.48);
      this.spawnBurst(tx, baseY + 1.1, tz, 0x78716c, 28, 11.0);
      this.screenShake = Math.max(this.screenShake, 0.26);
    } else if (ab.id === 'toss') {
      // Tiny W: smooth Dota-style parabolic throw arc with airborne slam damage on landing!
      this.emitSfx('impact', caster.x, caster.z, { intensity: 1.2 });
      caster.attackAnim = 1.0;
      let thrown: Entity | null = null;
      let bestD = 6.2;
      for (const e of this.entities.values()) {
        if (!e.alive || e.id === caster.id || e.isIllusion) continue;
        if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
        const d = Math.hypot(e.x - caster.x, e.z - caster.z);
        if (d < bestD) {
          bestD = d;
          thrown = e;
        }
      }
      const rLvl = caster.abilityLevels?.[3] ?? 0;
      const landX = THREE.MathUtils.clamp(tx, -MAP_HALF + 2, MAP_HALF - 2);
      const landZ = THREE.MathUtils.clamp(tz, -MAP_HALF + 2, MAP_HALF - 2);
      const tossDmg = Math.round(dmg * (1 + rLvl * 0.3));
      const rad = Math.max(5.4, ab.radius);
      this.spawnRingFx(landX, landZ, rad, 0xf59e0b, 0.65);
      if (thrown) {
        thrown.tossedTimer = 2.4;
        thrown.moveDest = null;
        thrown.targetId = null;
        thrown.tossAir = {
          startX: thrown.x,
          startZ: thrown.z,
          endX: landX,
          endZ: landZ,
          elapsed: 0,
          duration: 0.62,
          peakH: 8.8,
          impactDmg: tossDmg,
          casterId: caster.id,
          radius: rad,
          abDef: ab,
        };
        if (thrown.team !== caster.team && (thrown.magicBreakerTimer ?? 0) <= 0) {
          thrown.stunTimer = Math.max(thrown.stunTimer, 1.15);
        }
        this.spawnBurst(thrown.x, thrown.y + 1.5, thrown.z, 0xd6d3d1, 14, 7);
        if (caster.isPlayer) this.addFloat(thrown.x, thrown.y + 3.4, thrown.z, 'БРОСОК!', '#fde047', 15);
      } else {
        // No unit nearby — hurl a boulder directly to target point
        this.spawnThickBeam(caster.x, caster.y + 2.2, caster.z, landX, groundHeightAt(landX, landZ) + 1.0, landZ, 0.42, 0xa8a29e, 0.35);
        const victims = this.findEnemiesInRadius(landX, landZ, rad, caster.team);
        for (const v of victims) {
          const isBldg = v.kind === 'tower' || v.kind === 'barracks' || v.kind === 'ancient';
          if (!isBldg && (v.magicBreakerTimer ?? 0) <= 0) v.stunTimer = Math.max(v.stunTimer, 0.9);
          this.dealDamage(v, Math.round(tossDmg * (isBldg ? 1.3 : 1.0)), caster, ab.damageType, ab, true);
        }
        this.spawnShockwaveDome(landX, landZ, rad, 0xa8a29e, 0.56);
        this.spawnBurst(landX, groundHeightAt(landX, landZ) + 1.2, landZ, 0x78716c, 24, 10.5);
        this.screenShake = Math.max(this.screenShake, 0.24);
      }
    } else if (ab.id === 'craggy_exterior') {
      // Passive 6.85 Craggy Exterior — bonus armor & counter-stun vs melee attackers
    } else if (ab.id === 'grow') {
      // Pure passive (Dota-style Grow!) — size, damage, armor, moveSpeed & Toss bonus applied in recalcHeroStats and toss
    } else if (ab.id === 'mirror_image') {
      // Naga Siren Q (ослаблена): 2/2/3/3 клонов на 20с, 22-40% урона
      this.emitSfx('spell:lightning', caster.x, caster.z);
      caster.invulnTimer = Math.max(caster.invulnTimer ?? 0, 0.28);
      const count = lvl >= 3 ? 3 : 2;
      this.spawnHeroIllusions(caster, count, 20, 0.16 + lvl * 0.06, 3.3, 0x22d3ee);
      this.spawnShockwaveDome(caster.x, caster.z, 4.8, 0x06b6d4, 0.52);
      this.spawnRingFx(caster.x, caster.z, 4.4, 0x67e8f9, 0.65);
      this.spawnBurst(caster.x, caster.y + 1.5, caster.z, 0x22d3ee, 20, 8.5);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.4, caster.z, `КЛОНЫ ×${count}!`, '#67e8f9', 15);
    } else if (ab.id === 'ensnare') {
      // Naga Siren W (ослаблена): 1.8-3.0с сеть
      this.emitSfx('spell:lightning', caster.x, caster.z);
      const target = forcedTarget ?? this.findNearestEnemy(tx, tz, caster.team, 6.2, true);
      if (target && target.kind !== 'tower' && target.kind !== 'barracks' && target.kind !== 'ancient') {
        target.rootTimer = Math.max(target.rootTimer, 1.4 + lvl * 0.4);
        target.slowTimer = Math.max(target.slowTimer, 1.6 + lvl * 0.4);
        target.slowFactor = 0.52;
        this.dealDamage(target, dmg, caster, ab.damageType, ab, true);
        this.spawnRuneRing(target.x, target.z, 2.4, 0x22d3ee, 1.0);
        this.spawnBurst(target.x, target.y + 1.2, target.z, 0xfbbf24, 12, 5.5);
        this.addFloat(target.x, target.y + 3.0, target.z, 'СЕТЬ!', '#67e8f9', 14);
      } else {
        this.spawnRingFx(tx, tz, 2.8, 0x22d3ee, 0.45);
      }
    } else if (ab.id === 'rip_tide') {
      // Naga Siren E (ослаблена): радиус 4.8, -2..-4 брони на 4с
      this.emitSfx('spell:frost', caster.x, caster.z);
      const sources: Entity[] = [caster];
      for (const e of this.entities.values()) {
        if (e.alive && e.isIllusion && e.ownerId === caster.id) sources.push(e);
      }
      const hitOnce = new Set<string>();
      const rad = Math.max(4.8, ab.radius);
      for (const src of sources) {
        this.spawnRingFx(src.x, src.z, rad, 0x22d3ee, 0.48);
        this.spawnShockwaveDome(src.x, src.z, rad * 0.8, 0x06b6d4, 0.38);
        const near = this.findEnemiesInRadius(src.x, src.z, rad, caster.team);
        for (const t of near) {
          if (hitOnce.has(t.id)) continue;
          hitOnce.add(t.id);
          const isBldg = t.kind === 'tower' || t.kind === 'barracks' || t.kind === 'ancient';
          if (!isBldg) {
            t.armorDebuff = Math.max(t.armorDebuff ?? 0, 1 + Math.ceil(lvl * 0.75));
            t.armorDebuffTimer = Math.max(t.armorDebuffTimer ?? 0, 4.0);
          }
          this.dealDamage(t, dmg, caster, ab.damageType, ab, true);
        }
      }
    } else if (ab.id === 'song_of_siren') {
      // Naga Siren R (ослаблена): сон 3.5-5.5с, хил 9-15%
      this.emitSfx('spell:ult', caster.x, caster.z);
      const rad = Math.max(10.5, ab.radius);
      const sleepDur = 2.5 + lvl;
      const enemies = this.findEnemiesInRadius(caster.x, caster.z, rad, caster.team);
      for (const t of enemies) {
        const isBldg = t.kind === 'tower' || t.kind === 'barracks' || t.kind === 'ancient';
        if (!isBldg && (t.magicBreakerTimer ?? 0) <= 0) {
          t.stunTimer = Math.max(t.stunTimer, sleepDur);
          t.slowTimer = Math.max(t.slowTimer, sleepDur + 0.6);
          t.slowFactor = 0.45;
          this.addFloat(t.x, t.y + 3.2, t.z, 'СОН', '#a5f3fc', 13);
        }
        this.dealDamage(t, dmg, caster, ab.damageType, ab, true);
      }
      const healPct = 0.06 + lvl * 0.03;
      for (const a of this.entities.values()) {
        if (!a.alive || a.team !== caster.team) continue;
        if (Math.hypot(a.x - caster.x, a.z - caster.z) <= rad) {
          const heal = Math.round(a.maxHp * healPct);
          a.hp = Math.min(a.maxHp, a.hp + heal);
          a.mana = Math.min(a.maxMana ?? 200, (a.mana ?? 0) + Math.round((a.maxMana ?? 100) * 0.1));
          this.spawnBurst(a.x, a.y + 1.5, a.z, 0x67e8f9, 8, 5);
        }
      }
      this.spawnShockwaveDome(caster.x, caster.z, rad, 0x22d3ee, 0.95);
      this.spawnRuneRing(caster.x, caster.z, rad, 0xfbbf24, 1.15);
      this.spawnSkyPillar(caster.x, caster.z, 2.2, 20, 0x67e8f9, 0.85);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.8, caster.z, 'ПЕСНЬ СИРЕНЫ!', '#67e8f9', 16);
    }
    // === BROODMOTHER (Black Widow) ===
    else if (ab.id === 'spawn_spiderlings') {
      this.emitSfx('spell:dash', caster.x, caster.z);
      let target: Entity | null = forcedTarget;
      let bestD = 5.5;
      if (!target) {
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.team === caster.team) continue;
          if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, caster.team)) continue;
          if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient') continue;
          if (Math.hypot(ent.x - caster.x, ent.z - caster.z) > ab.range + 2.5) continue;
          const d = Math.hypot(ent.x - tx, ent.z - tz);
          if (d < bestD) {
            bestD = d;
            target = ent;
          }
        }
      }
      const spX = target ? target.x : tx;
      const spZ = target ? target.z : tz;
      const spY = (target?.y ?? groundHeightAt(spX, spZ)) + 1.0;
      this.spawnThickBeam(caster.x, caster.y + 1.2, caster.z, spX, spY, spZ, 0.24, 0xa855f7, 0.32);
      this.spawnBurst(spX, spY, spZ, 0xdc2626, 14, 7);
      if (target) {
        this.dealDamage(target, dmg, caster, ab.damageType, ab, true);
        target.spawnSpiderDebuffTimer = 2.5;
        target.spawnSpiderDebuffOwnerId = caster.id;
        target.spawnSpiderDebuffLvl = lvl;
      }
      const spiderCount = 2 + Math.floor(lvl / 2); // 2 / 3 / 3 / 4
      this.spawnSpiderlings(caster, spX, spZ, spiderCount);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.2, caster.z, `+${spiderCount} паучка!`, '#ef4444', 13);
    } else if (ab.id === 'spin_web') {
      this.emitSfx('spell:dash', caster.x, caster.z);
      this.placeBroodWeb(caster, tx, tz, ab.radius, lvl);
      if (caster.isPlayer) this.addFloat(tx, groundHeightAt(tx, tz) + 2.4, tz, 'ПАУТИНА', '#e2e8f0', 12);
    } else if (ab.id === 'insatiable_hunger') {
      this.emitSfx('spell:ult', caster.x, caster.z);
      caster.broodHungerTimer = 14.0;
      this.recalcHeroStats(caster);
      this.spawnRingFx(caster.x, caster.z, 3.6, 0xef4444, 0.55);
      this.spawnBurst(caster.x, caster.y + 1.4, caster.z, 0xdc2626, 16, 7);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.4, caster.z, 'НЕУТОЛИМЫЙ ГОЛОД!', '#f87171', 15);
    } else if (ab.id === 'sprout') {
      // === NATURE'S PROPHET (FURION) ===
      this.emitSfx('spell:holy', caster.x, caster.z);
      const dur = [3.0, 3.75, 4.5, 5.25][Math.min(3, lvl - 1)];
      const ringR = 3.6;
      const g = new THREE.Group();
      const baseH = groundHeightAt(tx, tz);
      g.position.set(tx, baseH, tz);
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3d22, flatShading: true });
      const crownMat = new THREE.MeshLambertMaterial({ color: 0x2f7d32, emissive: 0x14532d, emissiveIntensity: 0.25, flatShading: true });
      const treeGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 4);
      const crownGeo = new THREE.ConeGeometry(1.15, 2.7, 4);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const treeG = new THREE.Group();
        treeG.position.set(Math.cos(ang) * ringR, 0, Math.sin(ang) * ringR);
        const tr = new THREE.Mesh(treeGeo, trunkMat);
        tr.position.y = 1.1;
        treeG.add(tr);
        const cr = new THREE.Mesh(crownGeo, crownMat);
        cr.position.y = 3.1;
        treeG.add(cr);
        g.add(treeG);
      }
      this.scene.add(g);
      this.zones.push({
        id: this.entitySeq++,
        team: caster.team,
        sourceId: caster.id,
        x: tx,
        z: tz,
        radius: ringR,
        mesh: g,
        kind: 'sprout',
        timer: 0,
        duration: dur,
        tickTimer: 0.2,
        damage: 0,
        abilityDef: ab,
      });
      this.spawnRingFx(tx, tz, ringR + 0.5, 0x4ade80, 0.55);
      this.spawnBurst(tx, baseH + 1.5, tz, 0x4ade80, 14, 6);
    } else if (ab.id === 'furion_tp') {
      this.emitSfx('spell:dash', caster.x, caster.z);
      const dstX = THREE.MathUtils.clamp(targetPt.x, -MAP_HALF + 2, MAP_HALF - 2);
      const dstZ = THREE.MathUtils.clamp(targetPt.z, -MAP_HALF + 2, MAP_HALF - 2);
      this.spawnSkyPillar(caster.x, caster.z, 1.4, 14, 0x4ade80, 0.5);
      this.spawnBurst(caster.x, caster.y + 1.2, caster.z, 0x4ade80, 14, 6);
      caster.x = dstX;
      caster.z = dstZ;
      caster.y = groundHeightAt(dstX, dstZ);
      caster.moveDest = null;
      caster.attackMoveDest = null;
      caster.targetId = null;
      this.spawnSkyPillar(dstX, dstZ, 1.6, 16, 0x86efac, 0.65);
      this.spawnRingFx(dstX, dstZ, 3.2, 0x4ade80, 0.6);
      this.spawnBurst(dstX, caster.y + 1.3, dstZ, 0x4ade80, 18, 7.5);
      if (caster.isPlayer && this.camLocked) this.camDesiredTarget.set(dstX, 0, dstZ);
    } else if (ab.id === 'natures_call') {
      this.emitSfx('spell:holy', caster.x, caster.z);
      const cutRad = Math.max(4.5, ab.radius || 4.5);
      this.destroyTreesInRadius(tx, tz, cutRad);
      // Also chop through any Sprout ring touched by Nature's Call
      for (let zi = this.zones.length - 1; zi >= 0; zi--) {
        const z = this.zones[zi];
        if (z.kind !== 'sprout') continue;
        if (Math.hypot(z.x - tx, z.z - tz) <= cutRad + z.radius) {
          this.spawnBurst(z.x, groundHeightAt(z.x, z.z) + 1.5, z.z, 0x4ade80, 14, 6.5);
          this.scene.remove(z.mesh);
          this.zones.splice(zi, 1);
        }
      }
      const count = 1 + lvl; // 2 / 3 / 4 / 5 treants
      this.spawnTreants(caster, tx, tz, count, lvl);
      this.spawnRingFx(tx, tz, cutRad, 0x4ade80, 0.55);
      this.spawnBurst(tx, groundHeightAt(tx, tz) + 1.2, tz, 0x22c55e, 16, 7);
      if (caster.isPlayer) this.addFloat(tx, groundHeightAt(tx, tz) + 2.8, tz, `+${count} энтов!`, '#86efac', 13);
    } else if (ab.id === 'wrath_of_nature') {
      this.emitSfx('spell:ult', caster.x, caster.z);
      const targets: Entity[] = [];
      const isViewerCaster = caster.team === this.getViewerTeam();
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === caster.team || ent.team === 'neutral') continue;
        if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient' || ent.kind === 'ward') continue;
        const visible = isViewerCaster
          ? this.computeEntityVisibility(ent, ent.x, ent.z)
          : Array.from(this.entities.values()).some(
              (ally) => ally.alive && ally.team === caster.team && Math.hypot(ally.x - ent.x, ally.z - ent.z) <= 22,
            );
        if (!visible) continue;
        targets.push(ent);
      }
      targets.sort((a, b) => Math.hypot(a.x - targetPt.x, a.z - targetPt.z) - Math.hypot(b.x - targetPt.x, b.z - targetPt.z));
      // Aghanim (Zhrolik's Scepter): removes bounce limit on Wrath of Nature!
      const maxBounces = caster.hasScepter ? targets.length : 12 + lvl * 2;
      const chain = targets.slice(0, maxBounces);
      let prevX = caster.x;
      let prevY = caster.y + 2.2;
      let prevZ = caster.z;
      const eLvl = Math.max(1, caster.abilityLevels?.[2] ?? 1);
      chain.forEach((tgt, i) => {
        const bDmg = dmg * Math.pow(1.08, i);
        this.spawnLightningBeam(prevX, prevY, prevZ, tgt.x, tgt.y + 1.4, tgt.z, 0x4ade80);
        this.spawnBurst(tgt.x, tgt.y + 1.3, tgt.z, 0x86efac, 8, 5.5);
        const wasAlive = tgt.alive;
        const txKill = tgt.x;
        const tzKill = tgt.z;
        this.dealDamage(tgt, bDmg, caster, ab.damageType, ab, true);
        if (caster.hasScepter && wasAlive && !tgt.alive) {
          if (tgt.kind === 'hero' && !tgt.isIllusion) {
            this.spawnTreants(caster, txKill, tzKill, 1, eLvl, { isMega: true, bypassCap: true });
            this.spawnSkyPillar(txKill, tzKill, 1.8, 12, 0x4ade80, 0.7);
            this.addFloat(txKill, groundHeightAt(txKill, tzKill) + 3.4, tzKill, 'МЕГА-ЭНТ (×4)!', '#4ade80', 14);
          } else if (tgt.kind === 'creep' || (tgt.kind === 'neutral' && !tgt.isDummy && tgt.neutralTier !== 'roshan')) {
            this.spawnTreants(caster, txKill, tzKill, 1, eLvl, { bypassCap: true });
          }
        }
        prevX = tgt.x;
        prevY = tgt.y + 1.4;
        prevZ = tgt.z;
      });
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.5, caster.z, `ГНЕВ ПРИРОДЫ (${chain.length})`, '#4ade80', 14);
    } else if (ab.id === 'static_remnant') {
      // === STORM SPIRIT ===
      this.emitSfx('spell:lightning', caster.x, caster.z);
      this.spawnStaticRemnantAt(caster, caster.x, caster.z, dmg, ab);
    } else if (ab.id === 'electric_vortex') {
      this.emitSfx('spell:lightning', caster.x, caster.z);
      let best: Entity | null = forcedTarget;
      let bestD = 3.8;
      if (!best) {
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.team === caster.team || ent.team === 'neutral') continue;
          if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient' || ent.kind === 'ward') continue;
          if (Math.hypot(ent.x - caster.x, ent.z - caster.z) > ab.range + 2.5) continue;
          const d = Math.hypot(ent.x - tx, ent.z - tz);
          if (d < bestD) {
            bestD = d;
            best = ent;
          }
        }
      }
      if (best) {
        const stunDur = [1.4, 1.8, 2.2, 2.6][Math.min(3, lvl - 1)];
        if ((best.magicBreakerTimer ?? 0) <= 0) {
          best.stunTimer = Math.max(best.stunTimer, stunDur);
          // Pull halfway toward Storm Spirit
          best.x = THREE.MathUtils.lerp(best.x, caster.x, 0.45);
          best.z = THREE.MathUtils.lerp(best.z, caster.z, 0.45);
          best.y = groundHeightAt(best.x, best.z);
        }
        this.spawnLightningBeam(caster.x, caster.y + 1.5, caster.z, best.x, best.y + 1.3, best.z, 0x38bdf8);
        this.spawnRingFx(best.x, best.z, 2.6, 0x0ea5e9, 0.45);
        this.dealDamage(best, dmg, caster, 'magical', ab, true);
      } else {
        this.spawnRingFx(tx, tz, 2.2, 0x38bdf8, 0.35);
      }
    } else if (ab.id === 'ball_lightning') {
      this.emitSfx('stormZip', caster.x, caster.z);
      const zx = THREE.MathUtils.clamp(targetPt.x, -MAP_HALF + 2, MAP_HALF - 2);
      const zz = THREE.MathUtils.clamp(targetPt.z, -MAP_HALF + 2, MAP_HALF - 2);
      const manaPerUnit = isDemoFree ? 0 : Math.max(0.25, (caster.maxMana ?? 300) * 0.0032);
      caster.stormZip = {
        tx: zx,
        tz: zz,
        speed: 34,
        dmgBase: dmg,
        lvl,
        hitIds: new Set<string>(),
        distTraveled: 0,
        lastRemnantDist: 0,
        manaPerUnit,
        isFree: isDemoFree,
        abDef: ab,
      };
      caster.rootTimer = 0;
      caster.slowTimer = 0;
      caster.slowFactor = 1;
      caster.invulnTimer = Math.max(caster.invulnTimer ?? 0, 0.3);
      caster.moveDest = null;
      caster.attackMoveDest = null;
      caster.targetId = null;
      this.clearUnitAggroOn(caster);
      this.spawnRingFx(caster.x, caster.z, 3.0, 0x38bdf8, 0.45);
    } else if (ab.id === 'searing_chains') {
      // === EMBER SPIRIT ===
      this.emitSfx('spell:holy', caster.x, caster.z);
      const maxTargets = lvl <= 2 ? 2 : 3;
      const rootDur = [1.5, 2.0, 2.5, 3.0][Math.min(3, lvl - 1)];
      const near = this.findEnemiesInRadius(caster.x, caster.z, 7.2, caster.team).filter(
        (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
      );
      near.sort((a, b) => Math.hypot(a.x - caster.x, a.z - caster.z) - Math.hypot(b.x - caster.x, b.z - caster.z));
      const picked = near.slice(0, maxTargets);
      this.spawnRingFx(caster.x, caster.z, 7.0, 0xf97316, 0.45);
      for (const tgt of picked) {
        this.spawnThickBeam(caster.x, caster.y + 1.3, caster.z, tgt.x, tgt.y + 1.2, tgt.z, 0.22, 0xfb923c, 0.35);
        this.spawnBurst(tgt.x, tgt.y + 1.2, tgt.z, 0xf97316, 12, 6);
        if ((tgt.magicBreakerTimer ?? 0) <= 0) {
          tgt.rootTimer = Math.max(tgt.rootTimer, rootDur);
          tgt.dotTimer = Math.max(tgt.dotTimer ?? 0, rootDur);
          tgt.dotTick = 0.25;
          tgt.dotDps = Math.max(tgt.dotDps ?? 0, dmg);
          tgt.dotSourceId = caster.id;
        }
        this.dealDamage(tgt, dmg * 0.5, caster, 'magical', ab, true);
      }
    } else if (ab.id === 'sleight_of_fist') {
      this.emitSfx('spell:dash', caster.x, caster.z);
      const enemies = this.findEnemiesInRadius(tx, tz, 6.8, caster.team).filter(
        (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
      );
      this.spawnRingFx(tx, tz, 6.8, 0xf97316, 0.55);
      if (enemies.length > 0) {
        caster.emberSleight = {
          targets: enemies.map((e) => e.id),
          idx: 0,
          timer: 0.02,
          originX: caster.x,
          originZ: caster.z,
          bonusDmg: dmg,
          abDef: ab,
        };
        caster.rootTimer = 0;
        caster.slowTimer = 0;
        caster.slowFactor = 1;
        caster.invulnTimer = Math.max(caster.invulnTimer ?? 0, 0.25);
        caster.moveDest = null;
        caster.attackMoveDest = null;
        caster.targetId = null;
        this.clearUnitAggroOn(caster);
      } else {
        this.spawnSlashArc(tx, tz, caster.rotation, 4.0, 0xf97316, 0.35);
      }
    } else if (ab.id === 'flame_guard') {
      this.emitSfx('spell:holy', caster.x, caster.z);
      caster.emberFlameGuardTimer = 12.0;
      caster.emberFlameGuardShield = 20 + lvl * 100; // 120 / 220 / 320 / 420 magic shield
      caster.emberFlameGuardDmg = dmg; // 30 / 40 / 50 / 60 DPS
      caster.emberFlameGuardTick = 0.25;
      this.spawnRingFx(caster.x, caster.z, 5.8, 0xf97316, 0.55);
      this.spawnBurst(caster.x, caster.y + 1.4, caster.z, 0xfb923c, 16, 7);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.4, caster.z, 'ЩИТ ОГНЯ!', '#fb923c', 14);
    } else if (ab.id === 'fire_remnant') {
      this.emitSfx('remnant', caster.x, caster.z);
      const maxRemDist = caster.hasScepter ? 60.0 : 24.0;
      const rDist = Math.min(maxRemDist, dist);
      const rX = THREE.MathUtils.clamp(caster.x + dirX * rDist, -MAP_HALF + 2, MAP_HALF - 2);
      const rZ = THREE.MathUtils.clamp(caster.z + dirZ * rDist, -MAP_HALF + 2, MAP_HALF - 2);
      const startY = groundHeightAt(caster.x, caster.z);
      const g = new THREE.Group();
      g.position.set(caster.x, startY, caster.z);
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 2.3, 7),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 }),
      );
      body.position.y = 1.15;
      g.add(body);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 }),
      );
      core.position.y = 2.0;
      g.add(core);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.55, 20),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.6 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);
      this.scene.add(g);
      const zId = this.entitySeq++;
      const travelSpeed = caster.moveSpeed * (caster.hasScepter ? 2.5 : 1.35);
      this.zones.push({
        id: zId,
        team: caster.team,
        sourceId: caster.id,
        x: caster.x,
        z: caster.z,
        radius: 6.2,
        mesh: g,
        kind: 'fire_remnant',
        timer: 0,
        duration: 45.0,
        tickTimer: 0.5,
        damage: dmg,
        damageType: 'magical',
        abilityDef: ab,
        travel: { tx: rX, tz: rZ, speed: travelSpeed },
      });
      if (!caster.emberRemnants) caster.emberRemnants = [];
      caster.emberRemnants.push({ x: caster.x, z: caster.z, timer: 45.0, zoneId: zId });
      this.spawnBurst(caster.x, startY + 1.2, caster.z, 0xf97316, 12, 6.0);
      if (caster.isPlayer) this.addFloat(caster.x, startY + 2.8, caster.z, 'КОПИЯ ВЫШЛА (D — рывок)', '#fdba74', 12);
    }
    // === EARTH SPIRIT (Kaolin) ===
    else if (ab.id === 'boulder_smash') {
      const stunDur = 0.7 + lvl * 0.3; // 1.0 / 1.3 / 1.6 / 1.9
      const rem = this.findNearestStoneRemnant(caster.team, caster.x, caster.z, 6.8)
        ?? this.findNearestStoneRemnant(caster.team, tx, tz, 6.5, caster, 9.5);
      if (rem) {
        const kickLen = Math.min(24, Math.max(12, Math.hypot(tx - rem.x, tz - rem.z)));
        const kdx = Math.hypot(tx - rem.x, tz - rem.z) > 0.2 ? (tx - rem.x) / Math.hypot(tx - rem.x, tz - rem.z) : dirX;
        const kdz = Math.hypot(tx - rem.x, tz - rem.z) > 0.2 ? (tz - rem.z) / Math.hypot(tx - rem.x, tz - rem.z) : dirZ;
        const dstX = THREE.MathUtils.clamp(rem.x + kdx * kickLen, -MAP_HALF + 2, MAP_HALF - 2);
        const dstZ = THREE.MathUtils.clamp(rem.z + kdz * kickLen, -MAP_HALF + 2, MAP_HALF - 2);
        rem.travel = { tx: dstX, tz: dstZ, speed: 38 };
        rem.remnantMode = 'kick';
        rem.remnantCcDur = stunDur;
        rem.damage = dmg;
        rem.abilityDef = ab;
        rem.hitIds = new Set<string>();
        rem.timer = 0;
        rem.duration = Math.max(rem.duration, 10);
        this.spawnBurst(rem.x, groundHeightAt(rem.x, rem.z) + 1.0, rem.z, 0x34d399, 12, 7);
        this.spawnRingFx(rem.x, rem.z, 3.0, 0x10b981, 0.35);
        this.emitSfx('impact', rem.x, rem.z, { intensity: 0.9 });
        if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.2, caster.z, 'BOULDER SMASH!', '#34d399', 13);
      } else {
        // Fallback: smash nearest enemy within 6.2 units directly
        const enemies = this.findEnemiesInRadius(caster.x, caster.z, 6.2, caster.team).filter(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
        );
        const victim = enemies[0];
        if (!victim) {
          if (caster.abilityCooldowns) caster.abilityCooldowns[0] = 0;
          caster.mana = Math.min(caster.maxMana ?? 200, (caster.mana ?? 0) + ab.manaCost);
          if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.2, caster.z, 'Нет цели или камня (D)!', '#6ee7b7', 12);
          return;
        }
        const pushLen = 8.5;
        const px = THREE.MathUtils.clamp(victim.x + dirX * pushLen, -MAP_HALF + 2, MAP_HALF - 2);
        const pz = THREE.MathUtils.clamp(victim.z + dirZ * pushLen, -MAP_HALF + 2, MAP_HALF - 2);
        if (victim.kind === 'hero' || victim.kind === 'creep' || victim.kind === 'neutral') {
          victim.x = px;
          victim.z = pz;
          victim.y = groundHeightAt(px, pz);
          if ((victim.magicBreakerTimer ?? 0) <= 0) {
            victim.stunTimer = Math.max(victim.stunTimer, Math.max(0.6, stunDur - 0.3));
          }
        }
        this.dealDamage(victim, dmg, caster, 'magical', ab, true);
        this.spawnBurst(victim.x, victim.y + 1.2, victim.z, 0x34d399, 14, 7);
        this.spawnRingFx(victim.x, victim.z, 3.2, 0x10b981, 0.4);
        this.emitSfx('impact', victim.x, victim.z, { intensity: 1.0 });
      }
    } else if (ab.id === 'rolling_boulder') {
      const stunDur = 1.0 + lvl * 0.2; // 1.2 / 1.4 / 1.6 / 1.8
      caster.esRollingBoulder = {
        dirX,
        dirZ,
        distLeft: 16.0,
        speed: 26,
        dmg,
        slowDur: 2.0,
        stunDur,
        empowered: false,
        hitIds: new Set<string>(),
        abDef: ab,
      };
      caster.moveDest = null;
      caster.attackMoveDest = null;
      caster.targetId = null;
      caster.rootTimer = 0;
      this.clearUnitAggroOn(caster);
      this.spawnBurst(caster.x, caster.y + 1.0, caster.z, 0x10b981, 12, 6);
      this.emitSfx('spell:dash', caster.x, caster.z);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.2, caster.z, 'ROLLING BOULDER!', '#10b981', 13);
    } else if (ab.id === 'geomagnetic_grip') {
      const silDur = 2.0 + lvl * 0.5; // 2.5 / 3.0 / 3.5 / 4.0
      const rem = this.findNearestStoneRemnant(caster.team, tx, tz, 7.5, caster, 22);
      if (!rem) {
        if (caster.abilityCooldowns) caster.abilityCooldowns[2] = 0;
        caster.mana = Math.min(caster.maxMana ?? 200, (caster.mana ?? 0) + ab.manaCost);
        if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.2, caster.z, 'Поставьте Остаток (D)!', '#6ee7b7', 12);
        return;
      }
      rem.travel = { tx: caster.x, tz: caster.z, speed: 44 };
      rem.remnantMode = 'grip';
      rem.remnantCcDur = silDur;
      rem.damage = dmg;
      rem.abilityDef = ab;
      rem.hitIds = new Set<string>();
      rem.timer = 0;
      rem.duration = Math.max(rem.duration, 10);
      this.spawnLightningBeam(caster.x, caster.y + 1.4, caster.z, rem.x, groundHeightAt(rem.x, rem.z) + 1.2, rem.z, 0x6ee7b7);
      this.spawnRingFx(rem.x, rem.z, 3.0, 0x6ee7b7, 0.35);
      this.emitSfx('spell:lightning', rem.x, rem.z);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.2, caster.z, 'GEOMAGNETIC GRIP!', '#6ee7b7', 13);
    } else if (ab.id === 'magnetize') {
      const rad = caster.hasScepter ? 10.0 : 8.5;
      const dps = dmg + (caster.hasScepter ? 20 : 0);
      const targets = this.findEnemiesInRadius(caster.x, caster.z, rad, caster.team).filter(
        (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
      );
      for (const t of targets) {
        if ((t.magicBreakerTimer ?? 0) > 0) continue;
        t.magnetizeTimer = 6.0;
        t.magnetizeDps = dps;
        t.magnetizeSourceId = caster.id;
        t.magnetizeTick = 0.5;
        this.spawnRingFx(t.x, t.z, 2.2, 0x34d399, 0.45);
      }
      this.spawnShockwaveDome(caster.x, caster.z, rad, 0x10b981, 0.55);
      this.spawnBurst(caster.x, caster.y + 1.4, caster.z, 0x6ee7b7, 20, 8.5);
      this.emitSfx('impact', caster.x, caster.z, { intensity: 1.25 });
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.5, caster.z, `MAGNETIZE ×${targets.length}!`, '#34d399', 15);
    }
    // === SHADOW FIEND (Nevermore) ===
    else if (ab.id === 'shadowraze_near') {
      this.executeShadowraze(caster, 6.0, ab, lvl);
    } else if (ab.id === 'requiem_of_souls') {
      this.emitSfx('impact', caster.x, caster.z, { intensity: 1.45 });
      const maxLines = caster.hasScepter ? 26 : 18;
      const lines = Math.max(1, Math.min(maxLines, caster.sfSouls ?? 0));
      const reqSpeed = 19.5;
      const maxDist = 16.5;
      const waveLife = maxDist / reqSpeed;
      for (let i = 0; i < lines; i++) {
        const ang = (i / lines) * Math.PI * 2;
        const wvx = Math.sin(ang) * reqSpeed;
        const wvz = Math.cos(ang) * reqSpeed;
        this.spawnProjectile({
          team: caster.team,
          sourceId: caster.id,
          x: caster.x + Math.sin(ang) * 0.9,
          y: caster.y + 1.2,
          z: caster.z + Math.cos(ang) * 0.9,
          vx: wvx,
          vz: wvz,
          speed: reqSpeed,
          damage: dmg,
          color: caster.hasScepter ? 0xfb7185 : 0xbe123c,
          radius: 0.72,
          pierce: true,
          hitIds: new Set<string>(),
          life: caster.hasScepter ? waveLife * 2.15 : waveLife,
          isSpell: true,
          damageType: 'magical',
          abilityDef: ab,
          isRequiemWave: true,
          reqReturning: false,
          reqOriginX: caster.x,
          reqOriginZ: caster.z,
          reqMaxDist: maxDist,
          reqMaxLife: waveLife,
          reqSourceId: caster.id,
          reqScepter: Boolean(caster.hasScepter),
        });
      }
      this.spawnShockwaveDome(caster.x, caster.z, 8.5, 0xbe123c, 0.72);
      this.spawnSkyPillar(caster.x, caster.z, 2.5, 22, 0xe11d48, 0.85);
      this.spawnRuneRing(caster.x, caster.z, 10.0, 0xfb7185, 0.95);
      this.spawnBurst(caster.x, caster.y + 1.5, caster.z, 0x9f1239, 28, 12);
      this.screenShake = Math.max(this.screenShake, 0.34);
      if (caster.isPlayer) {
        this.addFloat(
          caster.x,
          caster.y + 3.8,
          caster.z,
          caster.hasScepter ? `REQUIEM ×${lines} (АГАНИМ)!` : `REQUIEM ×${lines}!`,
          '#fb7185',
          16,
        );
      }
    }
    // === OGRE MAGI ===
    else if (ab.id === 'fireblast') {
      const target =
        forcedTarget ??
        this.findEnemiesInRadius(targetPt.x, targetPt.z, 5.5, caster.team).find(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
        );
      if (target) {
        const mult = this.rollOgreMulticast(caster);
        this.emitSfx('impact', target.x, target.z, { intensity: 0.7 + mult * 0.2 });
        if (mult > 1) {
          this.addFloat(caster.x, caster.y + 3.8, caster.z, `MULTICAST ×${mult}!`, '#facc15', 16 + mult);
        }
        for (let i = 0; i < mult; i++) {
          this.spawnSkyPillar(target.x, target.z, 1.4 + i * 0.22, 10 + i * 2, i % 2 === 0 ? 0xf97316 : 0xfacc15, 0.42);
          this.spawnBurst(target.x, target.y + 1.3, target.z, 0xfb923c, 12, 7.5);
          this.dealDamage(target, dmg, caster, 'magical', ab, true);
        }
        if ((target.magicBreakerTimer ?? 0) <= 0 && !this.isEntityInvulnerable(target)) {
          target.stunTimer = Math.max(target.stunTimer, 1.5);
        }
        if (caster.hasScepter) {
          this.applyAoEDamage(caster, target.x, target.z, 4.6, dmg * 0.55, 0.35, 0.6, 'magical', ab);
          this.spawnShockwaveDome(target.x, target.z, 4.6, 0xf97316, 0.42);
        }
      }
    } else if (ab.id === 'ignite') {
      const primary =
        forcedTarget ??
        this.findEnemiesInRadius(targetPt.x, targetPt.z, 5.5, caster.team).find(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
        );
      if (primary) {
        const mult = this.rollOgreMulticast(caster);
        const igniteDur = 4 + lvl; // 5 / 6 / 7 / 8s
        this.emitSfx('spell:holy', caster.x, caster.z);
        if (mult > 1) {
          this.addFloat(caster.x, caster.y + 3.8, caster.z, `MULTICAST ×${mult}!`, '#facc15', 16 + mult);
        }
        const candidates = this.findEnemiesInRadius(primary.x, primary.z, 14.0, caster.team)
          .filter((e) => e.id !== primary.id && e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward')
          .sort((a, b) => Math.hypot(a.x - primary.x, a.z - primary.z) - Math.hypot(b.x - primary.x, b.z - primary.z));
        const targets = [primary, ...candidates.slice(0, Math.max(0, mult - 1))];
        for (const t of targets) {
          this.spawnThickBeam(caster.x, caster.y + 1.5, caster.z, t.x, t.y + 1.2, t.z, 0.24, 0xfb923c, 0.28);
          this.spawnBurst(t.x, t.y + 1.2, t.z, 0xf97316, 10, 6);
          if ((t.magicBreakerTimer ?? 0) <= 0 && !this.isEntityInvulnerable(t)) {
            t.dotTimer = Math.max(t.dotTimer ?? 0, igniteDur);
            t.dotTick = 0.25;
            t.dotDps = Math.max(t.dotDps ?? 0, dmg);
            t.dotSourceId = caster.id;
            t.slowTimer = Math.max(t.slowTimer, igniteDur);
            t.slowFactor = Math.min(t.slowFactor || 1, 0.75);
          }
        }
      }
    } else if (ab.id === 'bloodlust') {
      const mult = this.rollOgreMulticast(caster);
      const asBonus = [0.3, 0.45, 0.6, 0.75][Math.min(3, lvl - 1)];
      const msBonus = [0.1, 0.13, 0.16, 0.19][Math.min(3, lvl - 1)];
      this.emitSfx('spell:holy', caster.x, caster.z);
      if (mult > 1) {
        this.addFloat(caster.x, caster.y + 3.8, caster.z, `MULTICAST ×${mult}!`, '#facc15', 16 + mult);
      }
      const allies: Entity[] = [caster];
      if (mult > 1) {
        const extra = [...this.entities.values()]
          .filter(
            (e) =>
              e.alive &&
              e.team === caster.team &&
              e.kind === 'hero' &&
              e.id !== caster.id &&
              Math.hypot(e.x - caster.x, e.z - caster.z) <= 12.0,
          )
          .sort((a, b) => Math.hypot(a.x - caster.x, a.z - caster.z) - Math.hypot(b.x - caster.x, b.z - caster.z));
        allies.push(...extra.slice(0, mult - 1));
      }
      for (const ally of allies) {
        ally.bloodlustTimer = 30.0;
        ally.bloodlustAtkSpeed = asBonus;
        ally.bloodlustMoveSpeed = msBonus;
        this.recalcHeroStats(ally);
        this.spawnRingFx(ally.x, ally.z, 2.8, 0xef4444, 0.5);
        this.spawnBurst(ally.x, ally.y + 1.4, ally.z, 0xf87171, 10, 6);
        if (ally.isPlayer) this.addFloat(ally.x, ally.y + 3.2, ally.z, 'BLOODLUST!', '#f87171', 13);
      }
    }
    // === ARC WARDEN ===
    else if (ab.id === 'flux') {
      const target =
        forcedTarget ??
        this.findEnemiesInRadius(targetPt.x, targetPt.z, 5.5, caster.team).find(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
        );
      if (target) {
        this.emitSfx('spell:lightning', target.x, target.z);
        this.spawnLightningBeam(caster.x, caster.y + 1.5, caster.z, target.x, target.y + 1.3, target.z, 0x38bdf8);
        this.spawnRingFx(target.x, target.z, 3.0, 0x22d3ee, 0.55);
        if ((target.magicBreakerTimer ?? 0) <= 0 && !this.isEntityInvulnerable(target)) {
          let alone = true;
          for (const ally of this.entities.values()) {
            if (!ally.alive || ally.id === target.id || ally.team !== target.team) continue;
            if (ally.kind === 'tower' || ally.kind === 'barracks' || ally.kind === 'ancient' || ally.kind === 'ward') continue;
            if (Math.hypot(ally.x - target.x, ally.z - target.z) <= 7.5) {
              alone = false;
              break;
            }
          }
          target.fluxTimer = 6.0;
          target.fluxDps = dmg;
          target.fluxSourceId = caster.id;
          target.fluxTick = 0.2;
          target.fluxScepter = Boolean(caster.hasScepter);
          target.fluxMuted = !alone;
          if (alone) {
            target.slowTimer = Math.max(target.slowTimer, 0.35);
            target.slowFactor = Math.min(target.slowFactor || 1, 0.55);
            if (caster.hasScepter) {
              target.silencedTimer = Math.max(target.silencedTimer ?? 0, 0.35);
              if (caster.isPlayer || target.isPlayer) {
                this.addFloat(target.x, target.y + 3.4, target.z, 'FLUX: БЕЗМОЛВИЕ 6с!', '#67e8f9', 13);
              }
            }
          } else if (caster.isPlayer) {
            this.addFloat(target.x, target.y + 3.2, target.z, 'Flux подавлен (рядом союзник)', '#94a3b8', 11);
          }
        }
      }
    } else if (ab.id === 'magnetic_field') {
      this.emitSfx('spell:holy', tx, tz);
      const asBonus = [0.4, 0.6, 0.8, 1.0][Math.min(3, lvl - 1)];
      this.spawnMagneticFieldZone(caster, tx, tz, ab.radius || 6.0, 5.0, asBonus);
    } else if (ab.id === 'spark_wraith') {
      this.emitSfx('spell:lightning', tx, tz);
      this.spawnSparkWraithZone(caster, tx, tz, ab.radius || 6.5, dmg, ab);
    } else if (ab.id === 'tempest_double') {
      this.emitSfx('impact', caster.x, caster.z, { intensity: 1.05 });
      const dur = [16, 20, 24][Math.min(2, lvl - 1)] + (caster.hasScepter ? 8 : 0);
      // Clear any previous Tempest Double from this owner
      for (const e of [...this.entities.values()]) {
        if (e.isTempestDouble && e.ownerId === caster.id) {
          this.scene.remove(e.model.root);
          this.entities.delete(e.id);
        }
      }
      const clones = this.spawnHeroIllusions(caster, 1, dur, 1.0, 1.0, 0x22d3ee);
      const dbl = clones[0];
      if (dbl) {
        dbl.isTempestDouble = true;
        dbl.hp = Math.max(1, dbl.maxHp);
        dbl.mana = dbl.maxMana ?? 200;
        dbl.abilityLevels = [...(caster.abilityLevels ?? [0, 0, 0, 0])];
        dbl.abilityLevels[3] = 0; // Double cannot cast Tempest Double
        dbl.abilityCooldowns = [0, 0, 0, 0];
        dbl.pendingCast = null;
        dbl.pendingMoveCast = null;
        dbl.itemCooldowns = {};
        if (dbl.inventory) {
          for (const sl of dbl.inventory) {
            if (sl) sl.cooldownLeft = 0;
          }
        }
        dbl.hasScepter = caster.hasScepter;
        this.spawnShockwaveDome(dbl.x, dbl.z, 5.5, 0x22d3ee, 0.55);
        const wLvl = Math.max(1, caster.abilityLevels?.[1] ?? 1);
        const asBonus = [0.4, 0.6, 0.8, 1.0][Math.min(3, wLvl - 1)];
        this.spawnMagneticFieldZone(dbl, dbl.x, dbl.z, 6.0, 4.5, asBonus);
        if (caster.hasScepter) {
          const eLvl = Math.max(1, caster.abilityLevels?.[2] ?? 1);
          const eAb = HERO_CLASSES.arc_warden.abilities[2];
          const eDmg = eAb.baseDamage + (eLvl - 1) * eAb.damagePerLevel;
          for (let i = 0; i < 3; i++) {
            const ang = (i / 3) * Math.PI * 2;
            const wx = THREE.MathUtils.clamp(dbl.x + Math.cos(ang) * 4.5, -MAP_HALF + 2, MAP_HALF - 2);
            const wz = THREE.MathUtils.clamp(dbl.z + Math.sin(ang) * 4.5, -MAP_HALF + 2, MAP_HALF - 2);
            this.spawnSparkWraithZone(dbl, wx, wz, 6.5, eDmg, eAb);
          }
        }
        if (caster.isPlayer) {
          this.addFloat(dbl.x, dbl.y + 3.4, dbl.z, 'TEMPEST DOUBLE! (Tab — управление)', '#67e8f9', 15);
        }
      }
    }
    // === NECROPHOS ===
    else if (ab.id === 'death_pulse') {
      this.emitSfx('spell:holy', caster.x, caster.z);
      const pulseR = ab.radius || 10.5;
      const healAmt = [70, 100, 130, 160][Math.min(3, lvl - 1)];
      this.spawnShockwaveDome(caster.x, caster.z, pulseR, 0x4ade80, 0.48);
      this.spawnRingFx(caster.x, caster.z, pulseR, 0x22c55e, 0.55);
      for (const e of this.findEnemiesInRadius(caster.x, caster.z, pulseR, caster.team)) {
        if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
        this.spawnThickBeam(caster.x, caster.y + 1.4, caster.z, e.x, e.y + 1.1, e.z, 0.16, 0x16a34a, 0.24);
        this.dealDamage(e, dmg, caster, 'magical', ab, true);
      }
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.team !== caster.team || ally.kind !== 'hero') continue;
        if (Math.hypot(ally.x - caster.x, ally.z - caster.z) <= pulseR + ally.radius * 0.5) {
          const effHeal = Math.round(healAmt * ((ally.ghostShroudTimer ?? 0) > 0 ? 1.55 : 1));
          ally.hp = Math.min(ally.maxHp, ally.hp + effHeal);
          this.spawnBurst(ally.x, ally.y + 1.3, ally.z, 0x86efac, 6, 4.5);
          if (ally.isPlayer || caster.isPlayer) {
            this.addFloat(ally.x, ally.y + 2.9, ally.z, `+${effHeal}`, '#4ade80', 13);
          }
        }
      }
    } else if (ab.id === 'ghost_shroud') {
      this.emitSfx('spell:holy', caster.x, caster.z);
      const dur = [3.0, 3.5, 4.0, 4.5][Math.min(3, lvl - 1)];
      caster.ghostShroudTimer = dur;
      caster.etherealTimer = Math.max(caster.etherealTimer ?? 0, dur);
      this.spawnRingFx(caster.x, caster.z, 9.0, 0x86efac, 0.65);
      this.spawnBurst(caster.x, caster.y + 1.4, caster.z, 0x4ade80, 14, 6);
      if (caster.isPlayer) this.addFloat(caster.x, caster.y + 3.4, caster.z, 'GHOST SHROUD!', '#86efac', 14);
    } else if (ab.id === 'reapers_scythe') {
      const target =
        forcedTarget ??
        this.findEnemiesInRadius(targetPt.x, targetPt.z, 5.5, caster.team).find(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
        );
      if (target) {
        this.emitSfx('impact', target.x, target.z, { intensity: 1.45 });
        const scytheAb: AbilityDef = caster.hasScepter ? { ...ab, piercesSpellImmunity: true } : ab;
        const mult = [0.6, 0.75, 0.9][Math.min(2, lvl - 1)] + (caster.hasScepter ? 0.2 : 0);
        const missingHp = Math.max(0, target.maxHp - target.hp);
        const scytheDmg = missingHp * mult;
        this.spawnSkyPillar(target.x, target.z, 2.2, 22, 0x16a34a, 1.35);
        this.spawnReapersScytheFx(target.x, target.z, 1.55);
        this.spawnShockwaveDome(target.x, target.z, 5.2, 0x4ade80, 0.72);
        this.spawnRuneRing(target.x, target.z, 4.5, 0x86efac, 1.35);
        this.screenShake = Math.max(this.screenShake, 0.34);
        const immune = (target.magicBreakerTimer ?? 0) > 0 && !scytheAb.piercesSpellImmunity;
        if (!immune && !this.isEntityInvulnerable(target)) {
          target.stunTimer = Math.max(target.stunTimer, 1.5);
          target.lastScytheCasterId = caster.id;
          target.lastScytheTime = this.matchTime;
        }
        this.dealDamage(target, scytheDmg, caster, 'magical', scytheAb, true);
        if (caster.isPlayer) {
          this.addFloat(target.x, target.y + 4.2, target.z, "REAPER'S SCYTHE!", '#4ade80', 16);
        }
      }
    } else if (ab.id === 'disruption') {
      const target =
        forcedTarget ??
        this.findEnemiesInRadius(targetPt.x, targetPt.z, 6.0, caster.team).find(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward' && e.neutralTier !== 'roshan',
        ) ??
        Array.from(this.entities.values()).find(
          (e) => e.alive && e.team === caster.team && e.kind === 'hero' && Math.hypot(e.x - targetPt.x, e.z - targetPt.z) < 4.5,
        );
      if (target && target.neutralTier !== 'roshan') {
        const immune = target.team !== caster.team && (target.magicBreakerTimer ?? 0) > 0;
        if (!immune) {
          this.emitSfx('impact', target.x, target.z, { intensity: 1.05 });
          target.sdDisruptTimer = 2.0;
          target.sdDisruptCasterId = caster.id;
          target.sdDisruptIllDmg = [0.3, 0.45, 0.6, 0.75][Math.min(3, lvl - 1)];
          target.invulnTimer = Math.max(target.invulnTimer ?? 0, 2.0);
          target.model.root.visible = false;
          this.spawnShockwaveDome(target.x, target.z, 3.8, 0xa855f7, 0.65);
          this.spawnRuneRing(target.x, target.z, 3.6, 0xe879f9, 1.9);
          this.spawnBurst(target.x, target.y + 1.5, target.z, 0xc084fc, 16, 6.5);
          this.addFloat(target.x, target.y + 3.4, target.z, 'ИЗГНАНИЕ!', '#d8b4fe', 14);
        }
      }
    } else if (ab.id === 'soul_catcher') {
      const r = ab.radius || 6.2;
      const pct = [0.2, 0.25, 0.3, 0.35][Math.min(3, lvl - 1)];
      this.emitSfx('impact', targetPt.x, targetPt.z, { intensity: 1.25 });
      this.spawnRingFx(targetPt.x, targetPt.z, r, 0xe879f9, 0.75);
      this.spawnRuneRing(targetPt.x, targetPt.z, r * 0.85, 0xa855f7, 0.9);
      this.spawnBurst(targetPt.x, 1.5, targetPt.z, 0xd946ef, 20, 8);
      for (const e of this.findEnemiesInRadius(targetPt.x, targetPt.z, r, caster.team)) {
        if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
        if ((e.magicBreakerTimer ?? 0) > 0 || this.isEntityInvulnerable(e)) continue;
        const scDmg = Math.max(15, e.hp * pct);
        this.dealDamage(e, scDmg, caster, 'pure', ab, true);
        this.spawnBurst(e.x, e.y + 1.5, e.z, 0xf0abfc, 8, 5);
      }
      if (caster.isPlayer) {
        this.addFloat(targetPt.x, 3.0, targetPt.z, `SOUL CATCHER -${Math.round(pct * 100)}%`, '#f0abfc', 14);
      }
    } else if (ab.id === 'demonic_cleanse') {
      const target =
        (forcedTarget && forcedTarget.team === caster.team ? forcedTarget : null) ??
        Array.from(this.entities.values())
          .filter((e) => e.alive && e.team === caster.team && (e.kind === 'hero' || e.kind === 'creep'))
          .filter((e) => Math.hypot(e.x - targetPt.x, e.z - targetPt.z) <= 5.5)
          .sort((a, b) => Math.hypot(a.x - targetPt.x, a.z - targetPt.z) - Math.hypot(b.x - targetPt.x, b.z - targetPt.z))[0] ??
        caster;
      const healAmt = [200, 280, 360, 440][Math.min(3, lvl - 1)] + (caster.hasScepter ? 120 : 0);
      this.cleanseNegativeDebuffs(target);
      target.sdCleanseTimer = 4.0;
      target.sdCleanseTick = 0.8;
      target.sdCleanseHeal = healAmt;
      target.sdCleanseCasterId = caster.id;
      target.sdCleanseScepter = Boolean(caster.hasScepter);
      this.emitSfx('impact', target.x, target.z, { intensity: 0.9 });
      this.spawnRingFx(target.x, target.z, 3.2, 0xf43f5e, 0.55);
      this.spawnRuneRing(target.x, target.z, 3.0, 0xf0abfc, 0.85);
      this.spawnBurst(target.x, target.y + 1.6, target.z, 0xfda4af, 12, 5.5);
      this.addFloat(target.x, target.y + 3.4, target.z, 'ОЧИЩЕНИЕ!', '#fda4af', 14);
    } else if (ab.id === 'demonic_purge') {
      const target =
        forcedTarget ??
        this.findEnemiesInRadius(targetPt.x, targetPt.z, 5.5, caster.team).find(
          (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
        );
      if (target) {
        this.emitSfx('impact', target.x, target.z, { intensity: 1.4 });
        const burst = [300, 450, 600][Math.min(2, lvl - 1)] + (caster.hasScepter ? 220 : 0);
        this.purgePositiveBuffs(target);
        target.sdPurgeTimer = 4.0;
        target.sdPurgeTick = 0.8;
        target.sdPurgeBurstDmg = burst;
        target.sdPurgeCasterId = caster.id;
        target.sdPurgeScepter = Boolean(caster.hasScepter);
        target.slowTimer = Math.max(target.slowTimer, 1.2);
        target.slowFactor = Math.min(target.slowFactor || 1, 0.2);
        if (caster.hasScepter && (target.magicBreakerTimer ?? 0) <= 0) {
          target.disarmTimer = Math.max(target.disarmTimer ?? 0, 2.5);
        }
        this.spawnSkyPillar(target.x, target.z, 2.0, 18, 0xd946ef, 0.85);
        this.spawnRuneRing(target.x, target.z, 4.2, 0xe879f9, 1.1);
        this.spawnShockwaveDome(target.x, target.z, 4.8, 0xa855f7, 0.55);
        this.screenShake = Math.max(this.screenShake, 0.24);
        if (caster.isPlayer) {
          this.addFloat(target.x, target.y + 4.0, target.z, 'DEMONIC PURGE!', '#f0abfc', 16);
        }
      }
    } else if (ab.id === 'spectral_dagger') {
      const dx = targetPt.x - caster.x;
      const dz = targetPt.z - caster.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = dx / len;
      const nz = dz / len;
      const waveLen = ab.range || 24.0;
      const waveRad = ab.radius || 3.0;
      const daggerDmg = [90, 140, 190, 240][Math.min(3, lvl - 1)];
      const slowPct = [0.1, 0.14, 0.18, 0.22][Math.min(3, lvl - 1)];
      const msBonus = [0.18, 0.22, 0.26, 0.3][Math.min(3, lvl - 1)];
      caster.spectralPathTimer = 5.0;
      caster.spectralPathBonus = msBonus;
      this.recalcHeroStats(caster);
      this.emitSfx('impact', caster.x, caster.z, { intensity: 0.8 });
      for (let step = 1; step <= 8; step++) {
        const sx = caster.x + nx * (waveLen * (step / 8));
        const sz = caster.z + nz * (waveLen * (step / 8));
        this.spawnRingFx(sx, sz, waveRad * 0.65, step % 2 === 0 ? 0x6b21a8 : 0xc084fc, 0.65);
        this.spawnBurst(sx, 1.0, sz, 0x9333ea, 4, 3.8);
      }
      const hitSet = new Set<string>();
      for (const e of this.entities.values()) {
        if (!e.alive || e.team === caster.team) continue;
        if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
        if ((e.magicBreakerTimer ?? 0) > 0 || this.isEntityInvulnerable(e)) continue;
        const vx = e.x - caster.x;
        const vz = e.z - caster.z;
        const proj = vx * nx + vz * nz;
        if (proj < -1 || proj > waveLen + 1.5) continue;
        const perp = Math.abs(vx * -nz + vz * nx);
        if (perp > waveRad + 0.6 || hitSet.has(e.id)) continue;
        hitSet.add(e.id);
        this.dealDamage(e, daggerDmg, caster, 'magical', ab, true);
        e.slowTimer = Math.max(e.slowTimer, 4.0);
        e.slowFactor = Math.min(e.slowFactor || 1, 1 - slowPct);
        this.spawnBurst(e.x, e.y + 1.4, e.z, 0xd8b4fe, 7, 4.8);
      }
      if (caster.isPlayer) {
        this.addFloat(caster.x, caster.y + 3.2, caster.z, 'SPECTRAL DAGGER', '#d8b4fe', 14);
      }
    } else if (ab.id === 'haunt') {
      const dur = [5.0, 6.0, 7.0][Math.min(2, lvl - 1)] + (caster.hasScepter ? 1.5 : 0);
      const illDmg = [0.45, 0.6, 0.75][Math.min(2, lvl - 1)];
      const desoLvl = caster.abilityLevels?.[1] ?? 0;
      const enemies = Array.from(this.entities.values()).filter(
        (e) => e.alive && e.kind === 'hero' && !e.isIllusion && e.team !== caster.team,
      );
      this.emitSfx('horn', caster.x, caster.z, { global: true, intensity: 0.9 });
      this.spawnShockwaveDome(caster.x, caster.z, 6.5, 0x9333ea, 0.65);
      this.screenShake = Math.max(this.screenShake, 0.25);
      for (const eh of enemies) {
        const ang = Math.random() * Math.PI * 2;
        const sx = THREE.MathUtils.clamp(eh.x + Math.cos(ang) * 2.4, -MAP_HALF + 2, MAP_HALF - 2);
        const sz = THREE.MathUtils.clamp(eh.z + Math.sin(ang) * 2.4, -MAP_HALF + 2, MAP_HALF - 2);
        const ill = this.createHeroEntity('spectre', caster.team as Team, false, { x: sx, z: sz }, caster.aiLane ?? 'bot');
        ill.name = `${caster.name} (Haunt)`;
        ill.isIllusion = true;
        ill.isHauntIllusion = true;
        ill.hasScepter = caster.hasScepter;
        ill.ownerId = caster.id;
        ill.illusionTimer = dur;
        ill.illusionDmgDeal = illDmg;
        ill.illusionDmgTake = 2.2;
        ill.illTint = 0x7e22ce;
        ill.desolateLevel = desoLvl;
        ill.level = caster.level ?? 1;
        ill.str = caster.str;
        ill.agi = caster.agi;
        ill.int = caster.int;
        ill.maxHp = Math.max(300, caster.maxHp);
        ill.hp = Math.max(200, caster.hp);
        ill.damage = caster.damage;
        ill.armor = caster.armor;
        ill.moveSpeed = caster.moveSpeed * 1.15;
        ill.attackCooldown = caster.attackCooldown;
        ill.attackRange = caster.attackRange;
        ill.skillPoints = 0;
        ill.abilityLevels = [0, 0, 0, 0];
        ill.abilityCooldowns = [0, 0, 0, 0];
        ill.targetId = eh.id;
        this.applyIllusionTint(ill.model.root, 0x7e22ce);
        this.spawnSkyPillar(sx, sz, 1.4, 13, 0xa855f7, 0.55);
        this.spawnBurst(sx, ill.y + 1.4, sz, 0xe879f9, 12, 5.5);
        if (caster.hasScepter && (eh.magicBreakerTimer ?? 0) <= 0) {
          eh.slowTimer = Math.max(eh.slowTimer, 3.0);
          eh.slowFactor = Math.min(eh.slowFactor || 1, 0.78);
        }
      }
      this.addFloat(caster.x, caster.y + 4.0, caster.z, `HAUNT! (${enemies.length})`, '#e879f9', 16);
    }
  }

  private tickShadowDemonEffects(e: Entity, dt: number) {
    if (!e.alive) return;
    if ((e.sdDisruptTimer ?? 0) > 0) {
      e.sdDisruptTimer = Math.max(0, e.sdDisruptTimer! - dt);
      e.model.root.visible = false;
      if (e.sdDisruptTimer === 0) {
        e.model.root.visible = true;
        const caster = e.sdDisruptCasterId ? (this.entities.get(e.sdDisruptCasterId) ?? null) : null;
        const illDmg = e.sdDisruptIllDmg ?? 0.45;
        this.spawnRingFx(e.x, e.z, 3.8, 0xa855f7, 0.65);
        this.spawnBurst(e.x, e.y + 1.5, e.z, 0xe879f9, 16, 6.5);
        if (caster && caster.alive) {
          const copyClass = e.kind === 'hero' && e.classId ? e.classId : caster.classId;
          if (copyClass) {
            for (let i = 0; i < 2; i++) {
              const ang = (i === 0 ? 1 : -1) * 1.4;
              const sx = THREE.MathUtils.clamp(e.x + Math.cos(ang) * 2.1, -MAP_HALF + 2, MAP_HALF - 2);
              const sz = THREE.MathUtils.clamp(e.z + Math.sin(ang) * 2.1, -MAP_HALF + 2, MAP_HALF - 2);
              const ill = this.createHeroEntity(copyClass, caster.team as Team, false, { x: sx, z: sz }, caster.aiLane ?? 'mid');
              const base = e.kind === 'hero' ? e : caster;
              ill.name = `${base.name} (Тень)`;
              ill.isIllusion = true;
              ill.ownerId = caster.id;
              ill.illusionTimer = 10.0;
              ill.illusionDmgDeal = illDmg;
              ill.illusionDmgTake = 2.6;
              ill.illTint = 0xa855f7;
              ill.level = base.level ?? 1;
              ill.str = base.str;
              ill.agi = base.agi;
              ill.int = base.int;
              ill.maxHp = Math.max(250, base.maxHp);
              ill.hp = Math.max(120, base.hp);
              ill.damage = base.damage;
              ill.armor = base.armor;
              ill.moveSpeed = base.moveSpeed;
              ill.attackCooldown = base.attackCooldown;
              ill.attackRange = base.attackRange;
              ill.skillPoints = 0;
              ill.abilityLevels = [0, 0, 0, 0];
              ill.abilityCooldowns = [0, 0, 0, 0];
              ill.model.root.scale.setScalar(base.modelScale ?? 1);
              this.applyIllusionTint(ill.model.root, 0xa855f7);
              if (e.team !== caster.team) {
                ill.targetId = e.id;
              }
              this.spawnBurst(sx, ill.y + 1.3, sz, 0xc084fc, 10, 5.5);
            }
          }
        }
        e.sdDisruptCasterId = undefined;
      }
    }
    if ((e.sdPoisonTimer ?? 0) > 0 && (e.sdPoisonStacks ?? 0) > 0) {
      e.sdPoisonTimer = Math.max(0, e.sdPoisonTimer! - dt);
      if (e.sdPoisonTimer === 0) {
        const stacks = e.sdPoisonStacks!;
        const base = e.sdPoisonBaseDmg ?? 40;
        const burst = base * Math.pow(2, stacks - 1);
        const src = e.sdPoisonSourceId ? (this.entities.get(e.sdPoisonSourceId) ?? null) : null;
        e.sdPoisonStacks = 0;
        e.sdPoisonSourceId = undefined;
        if (!this.isEntityInvulnerable(e) && (e.magicBreakerTimer ?? 0) <= 0) {
          this.dealDamage(e, burst, src, 'magical', undefined, true);
          this.spawnShockwaveDome(e.x, e.z, 3.0, 0x9333ea, 0.5);
          this.addFloat(e.x, e.y + 3.0, e.z, `ЯД ×${stacks}: ${Math.round(burst)}`, '#e879f9', 14);
        }
      }
    }
    if ((e.sdPurgeTimer ?? 0) > 0) {
      e.sdPurgeTimer = Math.max(0, e.sdPurgeTimer! - dt);
      // Decaying slow from 80% down to 20% over 4s
      const slowPct = 0.2 + 0.6 * (e.sdPurgeTimer / 4.0);
      e.slowTimer = Math.max(e.slowTimer, 0.35);
      e.slowFactor = Math.min(e.slowFactor || 1, Math.max(0.2, 1 - slowPct));
      e.sdPurgeTick = (e.sdPurgeTick ?? 0.9) - dt;
      if (e.sdPurgeTick <= 0) {
        e.sdPurgeTick = 0.95;
        this.purgePositiveBuffs(e);
        this.spawnRingFx(e.x, e.z, 2.4, 0xd946ef, 0.38);
      }
      if (e.sdPurgeTimer === 0) {
        const src = e.sdPurgeCasterId ? (this.entities.get(e.sdPurgeCasterId) ?? null) : null;
        const burst = e.sdPurgeBurstDmg ?? 300;
        e.sdPurgeCasterId = undefined;
        e.sdPurgeBurstDmg = 0;
        if (!this.isEntityInvulnerable(e)) {
          this.dealDamage(e, burst, src, 'magical', undefined, true);
          this.spawnShockwaveDome(e.x, e.z, 4.4, 0xd946ef, 0.58);
          this.spawnBurst(e.x, e.y + 1.5, e.z, 0xf0abfc, 16, 6.5);
          this.addFloat(e.x, e.y + 3.5, e.z, `ОЧИЩЕНИЕ: ${Math.round(burst)}!`, '#f0abfc', 15);
        }
      }
    }
    // Shadow Demon Aghanim's Shard: Demonic Cleanse (continuous dispel + end heal)
    if ((e.sdCleanseTimer ?? 0) > 0) {
      e.sdCleanseTimer = Math.max(0, e.sdCleanseTimer! - dt);
      e.sdCleanseTick = (e.sdCleanseTick ?? 0.8) - dt;
      if (e.sdCleanseTick <= 0) {
        e.sdCleanseTick = 0.8;
        this.cleanseNegativeDebuffs(e);
        this.spawnRingFx(e.x, e.z, 2.2, 0xf43f5e, 0.35);
      }
      if (e.sdCleanseTimer === 0) {
        const heal = e.sdCleanseHeal ?? 280;
        e.sdCleanseHeal = 0;
        e.sdCleanseCasterId = undefined;
        e.hp = Math.min(e.maxHp, e.hp + heal);
        this.spawnBurst(e.x, e.y + 1.6, e.z, 0xfda4af, 16, 6.0);
        this.spawnRingFx(e.x, e.z, 3.0, 0x4ade80, 0.55);
        this.addFloat(e.x, e.y + 3.4, e.z, `+${Math.round(heal)} HP`, '#86efac', 15);
      }
    }
    // Spectre Spectral Dagger path haste timer
    if ((e.spectralPathTimer ?? 0) > 0) {
      e.spectralPathTimer = Math.max(0, e.spectralPathTimer! - dt);
      if (e.spectralPathTimer === 0) {
        e.spectralPathBonus = 0;
        if (e.kind === 'hero') this.recalcHeroStats(e);
      }
    }
  }

  private isEntityInvulnerable(e: Entity): boolean {
    return (
      (e.invulnTimer ?? 0) > 0 ||
      (e.sdDisruptTimer ?? 0) > 0 ||
      (e.cycloneTimer ?? 0) > 0 ||
      Boolean(e.stormZip) ||
      Boolean(e.emberSleight) ||
      Boolean(e.emberRemnantDash)
    );
  }

  private isUntargetableByUnits(e: Entity): boolean {
    return (
      Boolean(e.stormZip) ||
      Boolean(e.emberSleight) ||
      Boolean(e.emberRemnantDash) ||
      Boolean(e.esRollingBoulder)
    );
  }

  private clearUnitAggroOn(target: Entity) {
    const tid = target.id;
    for (const ent of this.entities.values()) {
      if (ent.targetId === tid) {
        ent.targetId = null;
      }
    }
  }

  private rollOgreMulticast(caster: Entity): number {
    const rLvl = caster.abilityLevels?.[3] ?? 0;
    if (rLvl <= 0) return 1;
    const roll = Math.random();
    const scepter = Boolean(caster.hasScepter);
    if (rLvl >= 3 && roll < (scepter ? 0.25 : 0.15)) return 4;
    if (rLvl >= 2 && roll < (scepter ? 0.45 : 0.30)) return 3;
    if (roll < (scepter ? 0.85 : 0.75)) return 2;
    return 1;
  }

  private spawnMagneticFieldZone(caster: Entity, x: number, z: number, radius: number, duration: number, atkSpeed: number) {
    const y = groundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    );
    g.add(dome);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.35, radius, 32),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);
    this.scene.add(g);
    this.zones.push({
      id: this.entitySeq++,
      team: caster.team,
      sourceId: caster.id,
      x,
      z,
      radius,
      mesh: g,
      kind: 'magnetic_field',
      timer: 0,
      duration,
      tickTimer: 0.2,
      damage: atkSpeed,
    });
    this.spawnRingFx(x, z, radius, 0x22d3ee, 0.45);
  }

  private spawnSparkWraithZone(caster: Entity, x: number, z: number, radius: number, dmg: number, ab: AbilityDef) {
    const y = groundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 1),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 }),
    );
    core.position.y = 1.25;
    g.add(core);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.35, 20),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);
    this.scene.add(g);
    this.zones.push({
      id: this.entitySeq++,
      team: caster.team,
      sourceId: caster.id,
      x,
      z,
      radius,
      mesh: g,
      kind: 'spark_wraith',
      timer: 0,
      duration: 30.0,
      tickTimer: 0.2,
      damage: dmg,
      damageType: 'magical',
      abilityDef: ab,
    });
    this.spawnBurst(x, y + 1.2, z, 0x38bdf8, 8, 5);
  }

  private findEnemiesInRadius(x: number, z: number, radius: number, team: EntityTeam): Entity[] {
    const res: Entity[] = [];
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.team === team) continue;
      if ((ent.cycloneTimer ?? 0) > 0) continue;
      // Never hit or aggro invisible wards outside True Sight!
      if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, team)) continue;
      if (Math.hypot(ent.x - x, ent.z - z) <= radius + ent.radius * 0.5) {
        res.push(ent);
      }
    }
    return res;
  }

  private applyAoEDamage(
    caster: Entity,
    x: number,
    z: number,
    radius: number,
    damage: number,
    stunDuration: number,
    slowDuration: number,
    damageType: DamageType = 'magical',
    abilityDef?: AbilityDef,
  ) {
    if (radius >= 3.4) {
      this.destroyTreesInRadius(x, z, radius * 0.85);
    }
    const targets = this.findEnemiesInRadius(x, z, radius, caster.team);
    for (const t of targets) {
      const isBldg = t.kind === 'tower' || t.kind === 'barracks' || t.kind === 'ancient';
      const magicImmune = (t.magicBreakerTimer ?? 0) > 0 && !abilityDef?.piercesSpellImmunity;
      if (!isBldg && !magicImmune && !this.isEntityInvulnerable(t)) {
        if (stunDuration > 0) {
          t.stunTimer = Math.max(t.stunTimer, stunDuration);
        }
        if (slowDuration > 0) {
          t.slowTimer = Math.max(t.slowTimer, slowDuration);
          t.slowFactor = 0.6;
        }
      }
      this.dealDamage(t, damage, caster, damageType, abilityDef, true);
    }
  }

  private dealDamage(
    target: Entity,
    rawDamage: number,
    attacker: Entity | null,
    damageType: DamageType = 'physical',
    ability?: AbilityDef,
    isSpell = false,
  ) {
    if (!target.alive) return;

    // Ancient is INVULNERABLE while its T4 towers are alive (Dota-style!)
    if (target.kind === 'ancient' && !this.isAncientVulnerable(target.team as Team)) {
      if (this.matchTime - (target.lastInvulnFloatTime ?? -99) > 1.2) {
        target.lastInvulnFloatTime = this.matchTime;
        this.addFloat(target.x, target.y + 6.5, target.z, 'INVULNERABLE (Destroy T4!)', '#fde047', 13);
      }
      return;
    }

    // Glyph of Fortification invulnerability (8s buildings / 4s creeps)
    if ((target.fortifiedTimer ?? 0) > 0) {
      if (this.matchTime - (target.lastInvulnFloatTime ?? -99) > 0.9) {
        target.lastInvulnFloatTime = this.matchTime;
        this.addFloat(target.x, target.y + (target.kind === 'creep' ? 2.2 : 6.0), target.z, 'УКРЕПЛЁН!', '#fde047', 12);
      }
      return;
    }

    // Invulnerability (Omnislash / Eul's Cyclone / Ball Lightning / Sleight of Fist / Fire Remnant dash)
    if (this.isEntityInvulnerable(target)) {
      if (
        attacker &&
        attacker.team !== target.team &&
        (target.stormZip || target.emberSleight || target.emberRemnantDash) &&
        this.matchTime - (target.lastInvulnFloatTime ?? -99) > 1.0
      ) {
        target.lastInvulnFloatTime = this.matchTime;
        this.addFloat(target.x, target.y + 3.0, target.z, 'НЕУЯЗВИМ', '#7dd3fc', 12);
      }
      return;
    }

    // Wards break in 2 auto-attacks from heroes ONLY (creeps/neutrals/spells cannot hit them; must be revealed by Sentry!)
    if (target.kind === 'ward') {
      if (isSpell || ability) return;
      if (attacker && (attacker.kind === 'creep' || attacker.kind === 'neutral' || attacker.kind === 'tower')) return;
      if (attacker && attacker.team !== target.team && !this.isPointInTrueSight(target.x, target.z, attacker.team)) {
        return;
      }
      target.hp = Math.max(0, target.hp - 1);
      target.hitFlash = 0.14;
      if (target.hp <= 0) {
        target.alive = false;
        this.handleEntityDeath(target, attacker);
      }
      return;
    }

    const isBuilding = target.kind === 'tower' || target.kind === 'barracks' || target.kind === 'ancient';
    // Buildings ignore ability damage unless ability explicitly sets targetBuildings: true
    if (isBuilding && ability && !ability.targetBuildings) {
      return;
    }

    const attackerStats =
      attacker && attacker.kind === 'hero' && !isSpell && damageType === 'physical'
        ? this.getHeroCombatStats(attacker)
        : null;

    // Blind or Broodmother Incapacitating Bite miss chance on physical auto-attacks (True Strike bypasses!)
    if (
      attacker &&
      !isSpell &&
      damageType === 'physical' &&
      !attackerStats?.trueStrike &&
      ((attacker.blindTimer ?? 0) > 0 ||
        ((attacker.radianceBlindTimer ?? 0) > 0 && Math.random() < 0.15) ||
        ((attacker.broodBiteMissChance ?? 0) > 0 && Math.random() < (attacker.broodBiteMissChance ?? 0)))
    ) {
      this.addFloat(target.x, target.y + 2.4, target.z, 'MISS', '#cbd5e1', 12);
      return;
    }

    // Evasion (Butterfly, Talisman of Evasion, Nightblade Blur, Arc Warden Magnetic Field) — True Strike bypasses!
    if (target.kind === 'hero' && attacker && !isSpell && damageType === 'physical' && !attackerStats?.trueStrike) {
      if (target.inMagneticField) {
        this.addFloat(target.x, target.y + 2.5, target.z, 'УКЛОНЕНИЕ', '#67e8f9', 12);
        return;
      }
      const targetStats = this.getHeroCombatStats(target);
      if (targetStats.evasion > 0 && Math.random() < targetStats.evasion) {
        this.addFloat(target.x, target.y + 2.4, target.z, 'EVADE', '#a7f3d0', 12);
        return;
      }
    }

    // Magic Breaker: blocks magical damage & debuffs unless ability piercesSpellImmunity
    if ((target.magicBreakerTimer ?? 0) > 0 && damageType === 'magical' && !ability?.piercesSpellImmunity) {
      this.addFloat(target.x, target.y + 2.6, target.z, 'IMMUNE', '#fbbf24', 12);
      return;
    }

    // Ethereal form: blocks physical auto-attacks & amplifies incoming magical damage by +35%
    let dmg = rawDamage;
    if (isSpell && attacker && (attacker.spellAmp ?? 0) > 0) {
      dmg *= 1 + (attacker.spellAmp ?? 0);
    }
    if (isSpell && (target.darkUrnDmgTimer ?? 0) > 0) {
      dmg *= 1.15;
    }
    if (isSpell && attacker && (attacker.mageSlayerTimer ?? 0) > 0) {
      dmg *= 0.6;
    }
    let isSpellCrit = false;
    if (isSpell && attacker && (attacker.aetherKayaTimer ?? 0) > 0 && !isBuilding && Math.random() < 0.25) {
      dmg *= 2.0;
      isSpellCrit = true;
    }
    if ((target.etherealTimer ?? 0) > 0) {
      if (damageType === 'physical' && !isSpell) {
        this.addFloat(target.x, target.y + 2.5, target.z, 'ETHEREAL', '#34d399', 12);
        return;
      }
      if (damageType === 'magical') {
        dmg *= 1.35;
      }
    }

    // Mask of Madness: +30% incoming damage while Berserk is active
    if ((target.momTimer ?? 0) > 0) {
      dmg *= 1.3;
    }

    // Guardian Angel: extra 60% physical damage reduction on top of +45 armor
    if ((target.guardianAngelTimer ?? 0) > 0 && damageType === 'physical') {
      dmg *= 0.4;
    }

    // 3 Damage Type mitigation (with armor buffs/debuffs from Desolator, Medallion, Blight Stone, Consecration, Guardian Angel, Counter Helix)
    if (damageType === 'physical') {
      if (target.kind === 'hero' && attacker && !isSpell && (attacker.kind === 'hero' || attacker.kind === 'creep' || attacker.kind === 'neutral')) {
        const tStats = this.getHeroCombatStats(target);
        if (tStats.blockDamage > 0) {
          const isRangedHero = Boolean(target.classId && HERO_CLASSES[target.classId]?.isRanged);
          const blocked = isRangedHero ? Math.round(tStats.blockDamage * 0.5) : tStats.blockDamage;
          dmg = Math.max(1, dmg - blocked);
        }
      }
      const presenceDebuff = this.getShadowFiendPresenceDebuff(target);
      const effArmor = target.armor + (target.armorBuff ?? 0) - (target.armorDebuff ?? 0) - presenceDebuff.armor;
      const reduction = (0.045 * effArmor) / (1 + 0.045 * Math.abs(effArmor));
      dmg *= 1 - reduction;
    } else if (damageType === 'magical') {
      // Classic 25% hero magic resistance + multiplicative item magic resist - Shadow Fiend Presence aura
      if (target.kind === 'hero' || target.isDummy) {
        const tStats = this.getHeroCombatStats(target);
        const presence = this.getShadowFiendPresenceDebuff(target);
        const baseResist = 1 - 0.75 * (1 - tStats.magicResist);
        dmg *= Math.max(0.1, 1 - baseResist + presence.mr);
      }
    }
    // 'pure' bypasses both armor and magic resistance

    // Double damage rune on attacker
    if (attacker && attacker.kind === 'hero' && (attacker.damageBuffTimer ?? 0) > 0 && !isSpell) {
      dmg *= 1.65;
    }

    // Quelling Blade / Iron Talon bonus damage vs creeps and neutrals
    if (
      attacker &&
      attacker.kind === 'hero' &&
      !isSpell &&
      (target.kind === 'creep' || target.kind === 'neutral') &&
      attacker.inventory?.some((s) => s && (s.itemId === 'quelling_blade' || s.itemId === 'iron_talon'))
    ) {
      dmg += 12;
    }

    // Siege catapult bonus vs buildings
    if (attacker?.isSiegeCreep && isBuilding) {
      dmg *= 1.8;
    }

    // Backdoor Protection on T2/T3/T4/barracks/ancient
    if (isBuilding && this.isBackdoorProtected(target)) {
      dmg *= BACKDOOR_DAMAGE_MULT;
      if (this.matchTime - (target.lastInvulnFloatTime ?? -99) > 1.3) {
        target.lastInvulnFloatTime = this.matchTime;
        this.addFloat(target.x, target.y + 6.4, target.z, 'BACKDOOR!', '#fbbf24', 12);
      }
    }

    // Illusion outgoing / incoming damage scaling (Tempest Double deals & takes 100%)
    if (attacker?.isIllusion && !attacker.isTempestDouble) {
      dmg *= attacker.illusionDmgDeal ?? 0.4;
    }
    if (target.isIllusion && !target.isTempestDouble) {
      dmg *= target.illusionDmgTake ?? 2.8;
    }

    // Spectre passive: Dispersion (reduces incoming damage by 8/12/16/20% & reflects it to nearby enemies!)
    if (
      target.classId === 'spectre' &&
      !target.isIllusion &&
      ability?.id !== 'dispersion' &&
      dmg > 0 &&
      target.alive
    ) {
      const dispLvl = target.abilityLevels?.[2] ?? 0;
      if (dispLvl > 0) {
        const pct = [0.08, 0.12, 0.16, 0.2][Math.min(3, dispLvl - 1)];
        const reflected = dmg * pct;
        dmg -= reflected;
        if (reflected >= 2) {
          const dispAb = HERO_CLASSES.spectre.abilities[2];
          for (const enemy of this.findEnemiesInRadius(target.x, target.z, 10.5, target.team)) {
            if (enemy.kind === 'tower' || enemy.kind === 'barracks' || enemy.kind === 'ancient' || enemy.kind === 'ward') continue;
            const d = Math.hypot(enemy.x - target.x, enemy.z - target.z);
            const falloff = d <= 4.5 ? 1 : Math.max(0.25, 1 - (d - 4.5) / 6.0);
            this.dealDamage(enemy, Math.max(1, reflected * falloff), target, damageType, dispAb, true);
          }
          if (reflected >= 18) {
            this.spawnRingFx(target.x, target.z, 5.2, 0xa855f7, 0.28);
          }
        }
      }
    }

    // Critical strike (Crystalys 1.75x, Daedalus 2.4x, Nightblade Coup de Grace 2.3–4.55x!)
    let isCrit = isSpellCrit;
    if (attackerStats && attackerStats.critChance > 0 && Math.random() < attackerStats.critChance) {
      dmg *= attackerStats.critMultiplier;
      isCrit = true;
      // Cursed Crit: bonus magic dmg based on target's INT!
      if (attackerStats.intCritBonus && !isBuilding && attacker && target.alive) {
        const bonusIntDmg = target.kind === 'hero' ? Math.max(40, Math.round((target.int ?? 16) * 2.5)) : 55;
        this.dealDamage(target, bonusIntDmg, attacker, 'magical', undefined, true);
        if (attacker.isPlayer || target.isPlayer) {
          this.addFloat(target.x, target.y + 3.4, target.z, `ПРОКЛЯТЫЙ КРИТ +${bonusIntDmg}`, '#22d3ee', 12);
        }
      }
    }

    // Desolator armor corruption (-7 armor for 7s)
    if (attackerStats && attackerStats.armorShred > 0 && !isBuilding) {
      target.armorDebuff = Math.max(target.armorDebuff ?? 0, attackerStats.armorShred);
      target.armorDebuffTimer = Math.max(target.armorDebuffTimer ?? 0, 7.0);
    }

    // Diffusal Blade mana burn (Feedback!)
    if (attackerStats && attackerStats.manaBurn > 0 && !isBuilding && target.kind === 'hero' && (target.mana ?? 0) > 0 && (target.magicBreakerTimer ?? 0) <= 0) {
      const burned = Math.min(target.mana ?? 0, attackerStats.manaBurn);
      target.mana = Math.max(0, (target.mana ?? 0) - burned);
      dmg += burned;
      if (attacker?.isPlayer && burned >= 10) {
        this.addFloat(target.x, target.y + 3.2, target.z, `-${Math.round(burned)} MP`, '#818cf8', 11);
      }
    }

    dmg = Math.max(1, Math.round(dmg));

    // Absorb magical damage with Hood of Defiance barrier
    if (damageType === 'magical' && (target.hoodBarrier ?? 0) > 0 && (target.hoodBarrierTimer ?? 0) > 0) {
      const absorbed = Math.min(target.hoodBarrier!, dmg);
      target.hoodBarrier! -= absorbed;
      dmg -= absorbed;
      if (target.hoodBarrier! <= 0) {
        target.hoodBarrier = 0;
        target.hoodBarrierTimer = 0;
        if (target.isPlayer) this.addFloat(target.x, target.y + 3.0, target.z, 'Барьер сломан!', '#86efac', 11);
      }
    }

    // Absorb magical damage with Ember Spirit Flame Guard shield first
    if (damageType === 'magical' && (target.emberFlameGuardShield ?? 0) > 0 && (target.emberFlameGuardTimer ?? 0) > 0) {
      const absorbed = Math.min(target.emberFlameGuardShield!, dmg);
      target.emberFlameGuardShield! -= absorbed;
      dmg -= absorbed;
      if (target.emberFlameGuardShield! <= 0) {
        target.emberFlameGuardShield = 0;
        target.emberFlameGuardTimer = 0;
        if (target.isPlayer) this.addFloat(target.x, target.y + 3.0, target.z, 'Щит огня сломан!', '#fdba74', 11);
      }
    }

    // Absorb any damage with Solar Crest barrier
    if ((target.solarBarrier ?? 0) > 0 && (target.solarBarrierTimer ?? 0) > 0) {
      const absorbed = Math.min(target.solarBarrier!, dmg);
      target.solarBarrier! -= absorbed;
      dmg -= absorbed;
      if (target.solarBarrier! <= 0) {
        target.solarBarrier = 0;
        target.solarBarrierTimer = 0;
        if (target.isPlayer) this.addFloat(target.x, target.y + 3.0, target.z, 'Щит Solar сломан!', '#fde047', 11);
      }
    }

    // Storm Mask static shield: absorbs up to 220 dmg and zaps attacker for 55 magic dmg
    if ((target.stormShield ?? 0) > 0 && (target.stormShieldTimer ?? 0) > 0) {
      const absorbed = Math.min(target.stormShield!, dmg);
      target.stormShield! -= absorbed;
      dmg -= absorbed;
      if (attacker && attacker.alive && attacker.team !== target.team && !isBuilding && Math.hypot(attacker.x - target.x, attacker.z - target.z) <= 10) {
        this.spawnLightningBeam(target.x, target.y + 1.5, target.z, attacker.x, attacker.y + 1.3, attacker.z, 0x38bdf8);
        this.dealDamage(attacker, 55, target, 'magical', undefined, true);
      }
      if (target.stormShield! <= 0) {
        target.stormShield = 0;
        target.stormShieldTimer = 0;
        if (target.isPlayer) this.addFloat(target.x, target.y + 3.0, target.z, 'Электрощит сломан!', '#38bdf8', 11);
      }
    }

    // Warden Drum Guard Shield: absorbs up to 260 dmg, EXPLODES & knocks back enemies on break!
    if ((target.wardenShield ?? 0) > 0 && (target.wardenShieldTimer ?? 0) > 0) {
      const absorbed = Math.min(target.wardenShield!, dmg);
      target.wardenShield! -= absorbed;
      dmg -= absorbed;
      if (target.wardenShield! <= 0) {
        target.wardenShield = 0;
        target.wardenShieldTimer = 0;
        const enemies = this.findEnemiesInRadius(target.x, target.z, 7.5, target.team);
        for (const e of enemies) {
          if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
          this.dealDamage(e, 145, target, 'magical', undefined, true);
          const dx = e.x - target.x;
          const dz = e.z - target.z;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          e.x = THREE.MathUtils.clamp(e.x + (dx / len) * 3.2, -MAP_HALF + 4, MAP_HALF - 4);
          e.z = THREE.MathUtils.clamp(e.z + (dz / len) * 3.2, -MAP_HALF + 4, MAP_HALF - 4);
          e.y = groundHeightAt(e.x, e.z);
        }
        this.spawnRingFx(target.x, target.z, 7.5, 0xfacc15, 0.55);
        this.spawnBurst(target.x, target.y + 1.4, target.z, 0xfef08a, 18, 8);
        this.addFloat(target.x, target.y + 3.3, target.z, 'ВЗРЫВ ЩИТА СТРАЖА!', '#fde047', 14);
        this.emitSfx('impact', target.x, target.z, { intensity: 1.15 });
      }
    }

    // Absorb with shield first
    if ((target.shield ?? 0) > 0) {
      const absorbed = Math.min(target.shield!, dmg);
      target.shield! -= absorbed;
      dmg -= absorbed;
      if (target.shield! <= 0 && target.model.shieldDome && (target.magicBreakerTimer ?? 0) <= 0) {
        target.model.shieldDome.visible = false;
      }
    }

    if (dmg > 0) {
      // Break Salve, Klyarik, Bottle regen on ANY damage
      if ((target.salveTimer ?? 0) > 0) target.salveTimer = 0;
      if ((target.klyarikTimer ?? 0) > 0) target.klyarikTimer = 0;
      if ((target.bottleRegenTimer ?? 0) > 0) target.bottleRegenTimer = 0;

      // Solik's Dagger goes on 3s global cooldown when damaged by enemy hero or tower
      if (
        target.kind === 'hero' &&
        target.inventory &&
        attacker &&
        attacker.team !== target.team &&
        (attacker.kind === 'hero' || attacker.kind === 'tower')
      ) {
        const curSolik = this.getGlobalItemCooldown(target, 'solik_dagger');
        if (curSolik < 3.0) {
          this.setGlobalItemCooldown(target, 'solik_dagger', 3.0, 3.0);
        }
      }

      // Tranquil Boots break on damage from enemy heroes, towers, or creeps (8s)
      if (
        target.kind === 'hero' &&
        target.inventory &&
        attacker &&
        attacker.team !== target.team &&
        (
          (target.inventory.some((s) => s?.itemId === 'tranquil_boots') &&
            (attacker.kind === 'hero' || attacker.kind === 'tower' || attacker.kind === 'creep' || attacker.kind === 'neutral')) ||
          (target.inventory.some((s) => s?.itemId === 'pathfinder_boots') && attacker.kind === 'hero')
        )
      ) {
        const wasBroken = (target.tranquilBreakTimer ?? 0) > 0;
        target.tranquilBreakTimer = 8.0;
        if (!wasBroken) this.recalcHeroStats(target);
      }

      // Mjollnir Active: Static Charge counter-lightning (20% chance on hit!)
      if (target.kind === 'hero' && (target.staticChargeTimer ?? 0) > 0 && attacker && attacker.team !== target.team && Math.random() < 0.2) {
        const zaps = this.findEnemiesInRadius(target.x, target.z, 12, target.team).slice(0, 4);
        for (const zv of zaps) {
          this.spawnLightningBeam(target.x, target.y + 1.6, target.z, zv.x, zv.y + 1.2, zv.z, 0x22d3ee);
          this.dealDamage(zv, 200, target, 'magical', undefined, true);
        }
      }

      // Tiny 6.85 passive Craggy Exterior: chance to stun & deal magic damage to melee attackers
      if (
        target.classId === 'tiny' &&
        !target.isIllusion &&
        !isSpell &&
        attacker &&
        !attacker.isRanged &&
        attacker.kind !== 'tower' &&
        attacker.team !== target.team
      ) {
        const eLvl = target.abilityLevels?.[2] ?? 0;
        if (eLvl > 0) {
          const proc = [0.1, 0.15, 0.2, 0.25][Math.min(3, eLvl - 1)];
          if (Math.random() < proc) {
            const stunDur = [1.0, 1.2, 1.4, 1.6][Math.min(3, eLvl - 1)];
            const magicDmg = [25, 35, 45, 55][Math.min(3, eLvl - 1)];
            if ((attacker.magicBreakerTimer ?? 0) <= 0) {
              attacker.stunTimer = Math.max(attacker.stunTimer, stunDur);
            }
            this.dealDamage(attacker, magicDmg, target, 'magical', undefined, true);
            this.spawnBurst(attacker.x, attacker.y + 1.2, attacker.z, 0xd6d3d1, 8, 5);
            this.addFloat(attacker.x, attacker.y + 2.8, attacker.z, `ПАНЦИРЬ! ${stunDur.toFixed(1)}с`, '#d6d3d1', 12);
          }
        }
      }
    }

    if (target.isPlayer && this.gameMode === 'demo' && this.demoInvulnerable) {
      target.hp = Math.max(1, target.hp);
      return;
    }

    target.hp -= dmg;
    target.hitFlash = 0.14;
    if ((target.orchidTimer ?? 0) > 0 && dmg > 0) {
      target.orchidDmgAccum = (target.orchidDmgAccum ?? 0) + dmg;
    }
    // Blade Mail active reflection & Spiked Mordiggian active (80%) / passive (20%) reflection
    const bmActive = (target.bladeMailTimer ?? 0) > 0;
    const spikedOn = Boolean(target.spikedActive);
    const passiveRefl = !isSpell && target.kind === 'hero' ? this.getHeroCombatStats(target).passiveReflect : 0;
    const reflMult = bmActive ? 1.0 : spikedOn ? 0.8 : passiveRefl;
    if (
      dmg > 0 &&
      reflMult > 0 &&
      ability?.id !== 'blade_mail_reflect' &&
      attacker &&
      attacker.alive &&
      attacker.id !== target.id &&
      !isBuilding &&
      attacker.kind !== 'tower' &&
      attacker.kind !== 'barracks' &&
      attacker.kind !== 'ancient'
    ) {
      this.dealDamage(
        attacker,
        dmg * reflMult,
        target,
        damageType,
        { id: 'blade_mail_reflect', key: 'Q', name: 'Blade Mail', description: '', manaCost: 0, cooldown: 0, range: 0, radius: 0, targetType: 'self', maxLevel: 1, baseDamage: 0, damagePerLevel: 0, damageType, color: '#ef4444' },
        true,
      );
    }

    if (target.isDummy) {
      if (this.matchTime - this.demoDummyLastHitTime > 2.6) {
        this.demoDummyTotalDmg = 0;
        this.demoDummyDpsStart = this.matchTime;
      }
      this.demoDummyLastDmg = dmg;
      this.demoDummyTotalDmg += dmg;
      this.demoDummyLastHitTime = this.matchTime;
      if (target.hp < target.maxHp * 0.15) {
        target.hp = target.maxHp;
      }
    }

    // Lifesteal (Morbid Mask / MoM / Satanic / Reaper's Talon frenzy vs creeps) — reduced by Skadi debuff
    if (attacker && !isBuilding) {
      const skadiHealCut = (attacker.skadiTimer ?? 0) > 0 ? 0.6 : 1;
      const baseLs = attackerStats ? attackerStats.lifesteal : 0;
      const reaperBonus =
        (attacker.reaperFrenzyTimer ?? 0) > 0 && (target.kind === 'creep' || target.kind === 'neutral') ? 0.3 : 0;
      if (baseLs + reaperBonus > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * (baseLs + reaperBonus) * skadiHealCut);
      }
    }
    // Octarine Core 6.85 Spell Lifesteal (25% vs heroes/dummies, 5% vs creeps/neutrals)
    if (isSpell && attacker && !isBuilding && (attacker.spellLifesteal ?? 0) > 0 && attacker.alive) {
      const slRate = target.kind === 'hero' || target.isDummy ? attacker.spellLifesteal! : attacker.spellLifesteal! * 0.2;
      const healAmt = dmg * slRate * ((attacker.skadiTimer ?? 0) > 0 ? 0.6 : 1);
      if (healAmt >= 1) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
      }
    }
    // Eye of Skadi cold slow & heal reduction on physical auto-attacks (pierces BKB)
    if (attacker && attackerStats && (attackerStats.skadiSlow ?? 0) > 0 && !isBuilding && target.alive) {
      const skSlow = attackerStats.skadiSlow;
      target.skadiTimer = 3.0;
      target.skadiSlowFactor = skSlow;
      target.slowTimer = Math.max(target.slowTimer, 3.0);
      target.slowFactor = Math.min(target.slowFactor || 1, 1 - skSlow);
      if ((attacker.isPlayer || target.isPlayer) && this.matchTime - (attacker.lastSkadiSoundAt ?? -1) > 0.18) {
        attacker.lastSkadiSoundAt = this.matchTime;
        this.emitSfx('skadi', target.x, target.z);
      }
    }
    // DesoYasha wound proc: 22% chance to slow -35% MS and deal 1.5% max HP/sec for 4s
    if (attacker && attackerStats && (attackerStats.woundChance ?? 0) > 0 && !isBuilding && target.alive && Math.random() < attackerStats.woundChance) {
      target.woundTimer = 4.0;
      target.woundSourceId = attacker.id;
      target.woundTick = 0.5;
      target.slowTimer = Math.max(target.slowTimer, 4.0);
      target.slowFactor = Math.min(target.slowFactor || 1, 0.65);
      if (attacker.isPlayer || target.isPlayer) {
        this.addFloat(target.x, target.y + 3.1, target.z, 'РАНА! -35%', '#fb7185', 12);
      }
    }
    // Witch Blade: every 9s poison target for 0.75 * INT mag DPS and -25% MS for 4s
    if (attacker && attackerStats?.witchBlade && (attacker.witchBladeCd ?? 0) <= 0 && !isBuilding && target.alive) {
      attacker.witchBladeCd = 9.0;
      target.witchPoisonTimer = 4.0;
      target.witchPoisonDmg = Math.max(12, Math.round((attacker.int ?? 16) * 0.75));
      target.witchPoisonSourceId = attacker.id;
      target.witchPoisonTick = 0.5;
      target.slowTimer = Math.max(target.slowTimer, 4.0);
      target.slowFactor = Math.min(target.slowFactor || 1, 0.75);
      this.spawnBurst(target.x, target.y + 1.2, target.z, 0x34d399, 8, 4.5);
      if (attacker.isPlayer || target.isPlayer) {
        this.addFloat(target.x, target.y + 3.2, target.z, 'ЯД ВЕДЬМЫ!', '#34d399', 12);
      }
    }
    // Mage Slayer: attacks apply 4s debuff reducing enemy spell damage by 40% + 20 mag DPS
    if (attacker && attackerStats?.mageSlayer && !isBuilding && target.alive) {
      target.mageSlayerTimer = 4.0;
      target.mageSlayerSourceId = attacker.id;
      if ((target.mageSlayerTick ?? 0) <= 0) target.mageSlayerTick = 0.5;
      if (attacker.isPlayer || target.isPlayer) {
        this.addFloat(target.x, target.y + 3.0, target.z, '-40% СКИЛЛЫ', '#22d3ee', 11);
      }
    }
    // Shadow Demon auto-attacks apply Shadow Poison stacks (damage reduced by 1.2x: 21/33/46/58!)
    if (
      attacker &&
      attacker.classId === 'shadow_demon' &&
      !attacker.isIllusion &&
      !isSpell &&
      damageType === 'physical' &&
      !isBuilding &&
      target.alive &&
      (target.magicBreakerTimer ?? 0) <= 0
    ) {
      const tier = Math.min(3, Math.floor(((attacker.level ?? 1) - 1) / 3));
      const poisonBase = [21, 33, 46, 58][tier]; // 25/40/55/70 divided by 1.2
      const nextStacks = Math.min(5, (target.sdPoisonStacks ?? 0) + 1);
      target.sdPoisonStacks = nextStacks;
      target.sdPoisonBaseDmg = poisonBase;
      target.sdPoisonSourceId = attacker.id;
      target.sdPoisonTimer = 4.5;
      this.spawnBurst(target.x, target.y + 1.3, target.z, 0xc026d3, 5, 3.8);
      if (nextStacks >= 5) {
        const burst = poisonBase * Math.pow(2, nextStacks - 1);
        target.sdPoisonStacks = 0;
        target.sdPoisonTimer = 0;
        this.dealDamage(target, burst, attacker, 'magical', undefined, true);
        this.spawnShockwaveDome(target.x, target.z, 3.6, 0x9333ea, 0.55);
        this.addFloat(target.x, target.y + 3.4, target.z, `ЯД ×5: ${Math.round(burst)}!`, '#e879f9', 15);
      } else if (attacker.isPlayer || target.isPlayer) {
        this.addFloat(target.x, target.y + 2.8, target.z, `Яд ×${nextStacks}`, '#c084fc', 11);
      }
    }
    // Spectre passive: Desolate (bonus pure damage on isolated targets for real Spectre & her Haunt illusions!)
    if (
      attacker &&
      attacker.classId === 'spectre' &&
      !isSpell &&
      damageType === 'physical' &&
      !isBuilding &&
      target.alive
    ) {
      const desoLvl = attacker.isIllusion ? (attacker.desolateLevel ?? 0) : (attacker.abilityLevels?.[1] ?? 0);
      if (desoLvl > 0) {
        let nearbyAllies = 0;
        for (const ally of this.entities.values()) {
          if (!ally.alive || ally.id === target.id || ally.team !== target.team) continue;
          if (ally.kind === 'tower' || ally.kind === 'barracks' || ally.kind === 'ancient' || ally.kind === 'ward') continue;
          if (Math.hypot(ally.x - target.x, ally.z - target.z) <= 4.5) {
            nearbyAllies++;
            if (nearbyAllies >= 2) break;
          }
        }
        const ownerHasScepter = Boolean(
          attacker.hasScepter || (attacker.ownerId && this.entities.get(attacker.ownerId)?.hasScepter),
        );
        // Base: 0 allies -> 100%, 1+ -> 0% (-100%).
        // Zhrolik's Scepter: 0 allies -> 100%, 1 ally -> 80% (-20%), 2+ -> 0%.
        const desoMult = nearbyAllies === 0 ? 1.0 : nearbyAllies === 1 && ownerHasScepter ? 0.8 : 0;
        if (desoMult > 0) {
          const baseDeso = [22, 34, 46, 58][Math.min(3, desoLvl - 1)];
          const desoDmg = Math.round(baseDeso * desoMult);
          this.dealDamage(target, desoDmg, attacker, 'pure', HERO_CLASSES.spectre.abilities[1], true);
          this.spawnBurst(target.x, target.y + 1.4, target.z, 0xe879f9, 7, 4.8);
          if (attacker.isPlayer || target.isPlayer) {
            const label = desoMult < 1 ? `DESOLATE +${desoDmg} (−20%)` : `DESOLATE +${desoDmg}`;
            this.addFloat(target.x, target.y + 3.2, target.z, label, '#e879f9', 12);
          }
        }
      }
    }

    // Old Dota 1 Carry On-Hit Procs (Battle Fury cleave, Maelstrom/Mjollnir lightning, Basher, MKB)
    if (attacker && attackerStats && !isBuilding && target.alive) {
      // Battle Fury: 35% Cleave around hit target (melee only!)
      if (attackerStats.cleave > 0 && !attacker.isRanged) {
        const cleaveDmg = Math.round(rawDamage * attackerStats.cleave);
        for (const other of this.entities.values()) {
          if (other.id === target.id || !other.alive || other.team === attacker.team) continue;
          if (other.kind === 'tower' || other.kind === 'barracks' || other.kind === 'ancient') continue;
          if (Math.hypot(other.x - target.x, other.z - target.z) <= 4.6) {
            this.dealDamage(other, cleaveDmg, attacker, 'physical', undefined, true);
          }
        }
        this.spawnRingFx(target.x, target.z, 3.2, 0xf59e0b, 0.25);
      }

      // Maelstrom / Mjollnir / Storm Mask (guaranteed every 2nd hit during active!) Chain Lightning
      let forceStormZap = false;
      if ((attacker.stormMaskTimer ?? 0) > 0 && !isSpell) {
        attacker.stormMaskHitCount = (attacker.stormMaskHitCount ?? 0) + 1;
        if (attacker.stormMaskHitCount % 2 === 0) forceStormZap = true;
      }
      if (attackerStats.chainChance > 0 && (forceStormZap || Math.random() < attackerStats.chainChance)) {
        const hitSet = new Set<string>([target.id]);
        let prevX = target.x;
        let prevY = target.y + 1.3;
        let prevZ = target.z;
        this.dealDamage(target, attackerStats.chainDamage, attacker, 'magical', undefined, true);
        for (let b = 1; b < attackerStats.chainTargets; b++) {
          let next: Entity | null = null;
          let bestD = 9.5;
          for (const e of this.entities.values()) {
            if (!e.alive || e.team === attacker.team || hitSet.has(e.id)) continue;
            if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient') continue;
            const d = Math.hypot(e.x - prevX, e.z - prevZ);
            if (d < bestD) {
              bestD = d;
              next = e;
            }
          }
          if (!next) break;
          hitSet.add(next.id);
          this.spawnLightningBeam(prevX, prevY, prevZ, next.x, next.y + 1.3, next.z, 0x38bdf8);
          this.dealDamage(next, attackerStats.chainDamage, attacker, 'magical', undefined, true);
          prevX = next.x;
          prevY = next.y + 1.3;
          prevZ = next.z;
        }
        this.emitSfx('spell:lightning', target.x, target.z);
      }

      // Skull Basher / Witch Hammer (25% 1.2s stun + extends ALL active debuffs by +0.8s!)
      if (attackerStats.bashChance > 0 && (target.magicBreakerTimer ?? 0) <= 0 && Math.random() < attackerStats.bashChance) {
        target.stunTimer = Math.max(target.stunTimer, 1.2);
        if (attackerStats.hexExtendOnBash) {
          const ext = 0.8;
          if ((target.slowTimer ?? 0) > 0) target.slowTimer += ext;
          if ((target.rootTimer ?? 0) > 0) target.rootTimer += ext;
          if ((target.silencedTimer ?? 0) > 0) target.silencedTimer! += ext;
          if ((target.hexTimer ?? 0) > 0) target.hexTimer! += ext;
          if ((target.disarmTimer ?? 0) > 0) target.disarmTimer! += ext;
          if ((target.blindTimer ?? 0) > 0) target.blindTimer! += ext;
          if ((target.fearTimer ?? 0) > 0) target.fearTimer! += ext;
          if ((target.armorDebuffTimer ?? 0) > 0) target.armorDebuffTimer! += ext;
          if ((target.skadiTimer ?? 0) > 0) target.skadiTimer! += ext;
          if ((target.shivaSlowTimer ?? 0) > 0) target.shivaSlowTimer! += ext;
          if ((target.woundTimer ?? 0) > 0) target.woundTimer! += ext;
          if ((target.urnDmgTimer ?? 0) > 0) target.urnDmgTimer! += ext;
          if ((target.huntersHornTimer ?? 0) > 0) target.huntersHornTimer! += ext;
          if ((target.darkUrnDmgTimer ?? 0) > 0) target.darkUrnDmgTimer! += ext;
          if ((target.nullifyTimer ?? 0) > 0) target.nullifyTimer! += ext;
          if ((target.witchPoisonTimer ?? 0) > 0) target.witchPoisonTimer! += ext;
          if ((target.mageSlayerTimer ?? 0) > 0) target.mageSlayerTimer! += ext;
          if ((target.solarDebuffTimer ?? 0) > 0) target.solarDebuffTimer! += ext;
          if ((target.radianceBlindTimer ?? 0) > 0) target.radianceBlindTimer! += ext;
          if ((target.fluxTimer ?? 0) > 0) target.fluxTimer! += ext;
          if ((target.sdPoisonTimer ?? 0) > 0) target.sdPoisonTimer! += ext;
          this.spawnBurst(target.x, target.y + 1.3, target.z, 0x34d399, 10, 5.5);
          this.addFloat(target.x, target.y + 2.9, target.z, 'МОЛОТ +0.8с!', '#34d399', 13);
        } else {
          this.addFloat(target.x, target.y + 2.9, target.z, 'BASH!', '#fb923c', 12);
        }
      }
      // Monkey King Bar / Javelin (Mini-Bash +100/+40 magic)
      else if (attackerStats.miniBashChance > 0 && Math.random() < attackerStats.miniBashChance) {
        const bonus = attackerStats.trueStrike ? 100 : 40;
        if ((target.magicBreakerTimer ?? 0) <= 0) target.stunTimer = Math.max(target.stunTimer, 0.15);
        this.dealDamage(target, bonus, attacker, 'magical', undefined, true);
        if (attacker.isPlayer) this.addFloat(target.x, target.y + 2.9, target.z, `+${bonus}`, '#fbbf24', 11);
      }
    }

    // Alert neutral camp pack when attacked
    if (target.kind === 'neutral' && attacker && attacker.alive && attacker.team !== 'neutral' && !this.isUntargetableByUnits(attacker)) {
      target.aggro = true;
      target.targetId = attacker.id;
      if (target.campId) {
        for (const mate of this.entities.values()) {
          if (mate.kind === 'neutral' && mate.alive && mate.campId === target.campId) {
            mate.aggro = true;
            if (!mate.targetId) mate.targetId = attacker.id;
          }
        }
      }
    }

    // Track last tower hit so low-HP creeps can tactically yield aggro
    if (attacker && attacker.kind === 'tower' && target.kind === 'creep') {
      target.lastTowerHitTime = this.matchTime;
    }

    // Tower aggro switch & Dota 2 allied creep call-for-help when enemy hero hits allied hero
    if (
      attacker &&
      attacker.kind === 'hero' &&
      target.kind === 'hero' &&
      target.team !== attacker.team &&
      !this.isUntargetableByUnits(attacker)
    ) {
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team !== target.team) continue;
        if (ent.kind === 'tower') {
          if (Math.hypot(ent.x - attacker.x, ent.z - attacker.z) <= ent.attackRange) {
            ent.targetId = attacker.id;
          }
        } else if (ent.kind === 'creep' && (ent.creepAggroCooldown ?? 0) <= 0) {
          if (Math.hypot(ent.x - target.x, ent.z - target.z) <= 11.5) {
            ent.targetId = attacker.id;
            ent.creepAggroTimer = 2.6;
            ent.creepAggroCooldown = 3.4;
          }
        }
      }
    }

    // Track last hero hitter for assists & kills
    if (attacker && attacker.kind === 'hero' && target.kind === 'hero') {
      target.lastDamagedByHeroId = attacker.id;
      target.lastDamagedByTime = this.matchTime;
      target.assistHeroIds?.set(attacker.id, this.matchTime);
    }

    // Show crisp damage float & visceral hit VFX near player camera action
    const player = this.getPlayer();
    const nearPlayer =
      (player && Math.hypot(target.x - player.x, target.z - player.z) < 28) ||
      attacker?.isPlayer ||
      target.isPlayer;
    if (nearPlayer && (isCrit || isSpell || attacker?.isPlayer || target.isPlayer)) {
      if (this.settings.showDamageNumbers) {
        this.addFloat(
          target.x + (Math.random() - 0.5) * 0.9,
          target.y + (target.kind === 'hero' ? 2.8 : 1.7),
          target.z,
          isCrit ? `КРИТ ${dmg}!` : `${dmg}`,
          isCrit ? '#fb7185' : target.isPlayer ? '#f87171' : isSpell ? '#fde047' : '#f3f4f6',
          isCrit ? 18 : isSpell ? 14 : 12,
        );
      }
      if (isCrit) {
        this.spawnBurst(target.x, target.y + 1.35, target.z, 0xfb7185, 11, 8.2);
        this.spawnRingFx(target.x, target.z, 2.2, 0xf43f5e, 0.28);
        if (attacker?.isPlayer) this.screenShake = Math.max(this.screenShake, 0.14);
      } else if (isSpell && dmg >= 35) {
        this.spawnBurst(target.x, target.y + 1.25, target.z, 0xfde047, 5, 5.5);
      } else if (attacker?.isPlayer) {
        this.spawnBurst(target.x, target.y + 1.15, target.z, 0xfef3c7, 3, 4.2);
      }
    }
    if (target.isPlayer && dmg > 0) {
      this.damageFlash = Math.min(0.85, this.damageFlash + Math.min(0.55, (dmg / Math.max(1, target.maxHp)) * 2.2));
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      this.handleEntityDeath(target, attacker);
    }
  }

  private handleEntityDeath(victim: Entity, killer: Entity | null) {
    this.spawnBurst(
      victim.x,
      victim.y + (victim.kind === 'tower' ? 3.5 : victim.neutralTier === 'ancient' ? 2.1 : 1.2),
      victim.z,
      victim.team === 'neutral' ? 0xf59e0b : victim.team === 'radiant' ? 0x34d399 : 0xef4444,
      victim.kind === 'creep' ? 8 : victim.kind === 'neutral' ? (victim.neutralTier === 'ancient' ? 20 : 12) : victim.kind === 'hero' ? 22 : 34,
      victim.kind === 'creep' ? 5 : 9,
    );

    if (victim.kind === 'ward') {
      this.scene.remove(victim.model.root);
      this.entities.delete(victim.id);
      if (killer && killer.kind === 'hero' && killer.team !== victim.team) {
        const isObs = victim.wardKind === 'observer';
        const reward = isObs ? 100 : 50;
        killer.gold = (killer.gold ?? 0) + reward;
        this.grantXp(killer, isObs ? 50 : 25);
        if (killer.isPlayer || killer.isRemotePlayer) {
          this.emitSfx('coin', victim.x, victim.z, { to: killer.id });
        }
        if (killer.isPlayer) {
          this.addFloat(
            victim.x,
            victim.y + 2.8,
            victim.z,
            isObs ? `+${reward} ✦ Девард!` : `+${reward} ✦`,
            isObs ? '#facc15' : '#38bdf8',
            14,
          );
        }
      }
      this.fogUpdateTimer = 0;
      return;
    }

    if (victim.kind === 'courier') {
      const cTeam = victim.team as Team;
      const ownerId = victim.ownerId ?? victim.courierTargetHeroId;
      const ownerHero = ownerId ? this.entities.get(ownerId) : undefined;
      // Safely return carried items back to owner's stash
      if (victim.courierItems && ownerHero && ownerHero.stash) {
        for (const it of victim.courierItems) {
          if (!it) continue;
          const empty = ownerHero.stash.findIndex((s) => s === null);
          if (empty !== -1) ownerHero.stash[empty] = { ...it };
        }
      }
      victim.courierItems = [null, null, null, null, null, null];
      this.scene.remove(victim.model.root);
      this.entities.delete(victim.id);
      if (ownerId) {
        if (this.courierByHero.get(ownerId) === victim.id) {
          this.courierByHero.delete(ownerId);
        }
        this.courierRespawnByHero.set(ownerId, COURIER_RESPAWN_TIME);
      }
      const enemyTeam: Team = cTeam === 'radiant' ? 'dire' : 'radiant';
      for (const h of this.entities.values()) {
        if (h.kind === 'hero' && !h.isIllusion && h.team === enemyTeam) {
          h.gold = (h.gold ?? 0) + COURIER_BOUNTY_TEAM;
        }
      }
      if (killer && killer.kind === 'hero' && killer.team === enemyTeam) {
        const credit = killer.isIllusion && killer.ownerId ? (this.entities.get(killer.ownerId) ?? null) : killer;
        if (credit) {
          credit.gold = (credit.gold ?? 0) + COURIER_BOUNTY_KILLER;
          if (credit.isPlayer || credit.isRemotePlayer) {
            this.emitSfx('coin', victim.x, victim.z, { to: credit.id });
          }
          if (credit.isPlayer) {
            this.addFloat(victim.x, victim.y + 2.8, victim.z, `+${COURIER_BOUNTY_KILLER + COURIER_BOUNTY_TEAM} ✦ Курьер!`, '#facc15', 15);
          }
        }
      }
      const courierLabel = ownerHero
        ? `КУРЬЕР ${ownerHero.name.toUpperCase()} УБИТ!`
        : cTeam === 'radiant'
          ? 'КУРЬЕР СВЕТА УБИТ!'
          : 'КУРЬЕР ТЬМЫ УБИТ!';
      this.showAnnouncement(
        courierLabel,
        `Возродится через ${COURIER_RESPAWN_TIME}с · предметы возвращены в тайник`,
        enemyTeam,
        3.4,
      );
      this.emitSfx('impact', victim.x, victim.z, { intensity: 1.0, global: true });
      this.emitHud();
      return;
    }

    if (victim.kind === 'spiderling') {
      const isNecro = Boolean(victim.necroKind);
      const necroLvl = (victim.necroLevel ?? 1) as 1 | 2 | 3;
      const isWarrior = victim.necroKind === 'warrior';
      this.selectedUnitIds.delete(victim.id);
      this.scene.remove(victim.model.root);
      this.entities.delete(victim.id);
      // Necronomicon Warrior Last Will (6.85): 400/550/700 pure damage to killer
      if (
        isWarrior &&
        killer &&
        killer.alive &&
        killer.team !== victim.team &&
        killer.kind !== 'tower' &&
        killer.kind !== 'barracks' &&
        killer.kind !== 'ancient'
      ) {
        const lwDmg = [400, 550, 700][necroLvl - 1] ?? 400;
        const owner = victim.ownerId ? (this.entities.get(victim.ownerId) ?? null) : null;
        this.spawnBurst(victim.x, victim.y + 1.2, victim.z, 0xef4444, 18, 9);
        this.spawnRingFx(victim.x, victim.z, 3.2, 0xf97316, 0.5);
        this.addFloat(killer.x, killer.y + 3.0, killer.z, `ПОСЛЕДНЯЯ ВОЛЯ -${lwDmg}!`, '#f87171', 15);
        this.dealDamage(killer, lwDmg, owner ?? victim, 'pure', undefined, true);
      }
      if (killer && killer.kind === 'hero' && killer.team !== victim.team) {
        const gBounty = isNecro ? [100, 150, 200][necroLvl - 1] : 14;
        const xpBounty = isNecro ? [100, 150, 200][necroLvl - 1] : 20;
        killer.gold = (killer.gold ?? 0) + gBounty;
        this.grantXp(killer, xpBounty);
      }
      return;
    }

    // Broodmother Spawn Spiderlings debuff bonus spiderling on death!
    if ((victim.spawnSpiderDebuffTimer ?? 0) > 0 && victim.spawnSpiderDebuffOwnerId) {
      const bm = this.entities.get(victim.spawnSpiderDebuffOwnerId);
      if (bm && bm.classId === 'broodmother') {
        this.spawnSpiderlings(bm, victim.x, victim.z, 1);
      }
    }

    if (victim.kind === 'creep' || victim.kind === 'neutral') {
      const isNeutral = victim.kind === 'neutral';
      this.scene.remove(victim.model.root);
      this.entities.delete(victim.id);
      if (isNeutral && victim.neutralTier === 'ancient') {
        this.emitSfx('impact', victim.x, victim.z, { intensity: 1.0 });
        this.screenShake = Math.max(this.screenShake, 0.2);
      }
      if (isNeutral && victim.neutralTier === 'roshan') {
        this.emitSfx('impact', victim.x, victim.z, { intensity: 1.6, global: true });
        this.screenShake = Math.max(this.screenShake, 0.38);
        this.spawnShockwaveDome(victim.x, victim.z, 11.0, 0xf97316, 0.72);
        this.spawnSkyPillar(victim.x, victim.z, 2.8, 22, 0xfbbf24, 0.95);
        this.spawnRuneRing(victim.x, victim.z, 8.5, 0xf59e0b, 1.0);
        if (killer && killer.team !== 'neutral') {
          const winners: Team = killer.team;
          // Roshan's spoils: gold for the whole team and a protective "Aegis" shield for the slayer
          for (const h of this.entities.values()) {
            if (h.kind === 'hero' && !h.isIllusion && h.team === winners) h.gold = (h.gold ?? 0) + 250;
          }
          if (killer.kind === 'hero' && !killer.isIllusion) {
            killer.shield = Math.max(killer.shield ?? 0, 650);
            killer.shieldTimer = Math.max(killer.shieldTimer ?? 0, 120);
          }
          const who = winners === 'radiant' ? 'Силы Света' : 'Силы Тьмы';
          this.showAnnouncement('РОШАН ПОВЕРЖЕН!', `${who} получают +250 золота, убийца — Эгиду`, winners, 4.2);
          voiceEngine.playAnnouncer('Рошан повержен!', winners);
        }
      }
      // Grant XP to nearby opposing heroes
      for (const h of this.entities.values()) {
        if (h.kind === 'hero' && !h.isIllusion && h.alive && h.team !== victim.team) {
          if (Math.hypot(h.x - victim.x, h.z - victim.z) <= (isNeutral ? 20 : 18)) {
            this.grantXp(h, victim.xpReward ?? 40);
          }
        }
      }
      // Last-hit gold! (Illusions credit their owner)
      if (killer && killer.kind === 'hero') {
        const credit = killer.isIllusion && killer.ownerId ? (this.entities.get(killer.ownerId) ?? null) : killer;
        if (credit && !credit.isIllusion) {
          const modeGoldMult = this.gameMode === 'turbo' ? 1.75 : 1;
          const reward = Math.round((victim.goldReward ?? 38) * modeGoldMult);
          credit.gold = (credit.gold ?? 0) + reward;
          credit.cs = (credit.cs ?? 0) + 1;
          if (credit.classId === 'shadow_fiend' && (credit.abilityLevels?.[1] ?? 0) > 0) {
            const maxS = credit.sfMaxSouls ?? (credit.hasScepter ? 26 : 10 + credit.abilityLevels![1] * 2);
            if ((credit.sfSouls ?? 0) < maxS) {
              credit.sfSouls = Math.min(maxS, (credit.sfSouls ?? 0) + 1);
              this.recalcHeroStats(credit);
            }
          }
          if (credit.classId === 'necrophos' && (credit.abilityLevels?.[2] ?? 0) > 0) {
            const eLvl = credit.abilityLevels![2];
            const regen = [14, 22, 30, 38][Math.min(3, eLvl - 1)];
            credit.necroSadistTimer = 6.0;
            credit.necroSadistRegen = regen;
            this.recalcHeroStats(credit);
          }
          if (credit.isPlayer || credit.isRemotePlayer) {
            this.emitSfx('coin', victim.x, victim.z, { to: credit.id });
          }
          if (credit.isPlayer) {
            this.addFloat(
              victim.x,
              victim.y + (victim.neutralTier === 'ancient' ? 3.0 : 1.8),
              victim.z,
              `+${reward} ✦`,
              isNeutral ? '#fbbf24' : '#facc15',
              victim.neutralTier === 'ancient' ? 16 : 14,
            );
          }
        }
      }
    } else if (victim.kind === 'tower') {
      victim.model.root.visible = false;
      this.emitSfx('impact', victim.x, victim.z, { intensity: 1.4, global: true });
      this.screenShake = Math.max(this.screenShake, 0.28);
      const tCol = victim.team === 'radiant' ? 0x34d399 : 0xef4444;
      this.spawnShockwaveDome(victim.x, victim.z, 8.5, tCol, 0.65);
      this.spawnSkyPillar(victim.x, victim.z, 2.2, 20, 0xfef08a, 0.85);
      this.spawnRuneRing(victim.x, victim.z, 6.2, tCol, 0.9);
      // Team gold reward for destroying tower
      for (const h of this.entities.values()) {
        if (h.kind === 'hero' && !h.isIllusion && h.team !== victim.team) {
          h.gold = (h.gold ?? 0) + 340;
          this.grantXp(h, 240);
        }
      }
      const towerText = victim.team === 'dire' ? 'Башня Тьмы разрушена!' : 'Башня Света разрушена!';
      this.showAnnouncement(
        towerText.toUpperCase(),
        '+340 золота команде',
        victim.team === 'dire' ? 'radiant' : 'dire',
        3.2,
      );
      voiceEngine.playAnnouncer(towerText, victim.team === 'dire' ? 'radiant' : 'dire');
      this.entities.delete(victim.id);
      this.navStructuresDirty = true;
    } else if (victim.kind === 'barracks') {
      victim.model.root.visible = false;
      this.emitSfx('impact', victim.x, victim.z, { intensity: 1.55, global: true });
      this.screenShake = Math.max(this.screenShake, 0.3);
      const bCol = victim.team === 'radiant' ? 0x2dd4bf : 0xf97316;
      this.spawnShockwaveDome(victim.x, victim.z, 7.6, bCol, 0.62);
      this.spawnSkyPillar(victim.x, victim.z, 2.0, 18, bCol, 0.78);
      for (const h of this.entities.values()) {
        if (h.kind === 'hero' && !h.isIllusion && h.team !== victim.team) {
          h.gold = (h.gold ?? 0) + 260;
          this.grantXp(h, 190);
        }
      }
      this.entities.delete(victim.id);
      this.navStructuresDirty = true;
      let remaining = 0;
      for (const ent of this.entities.values()) {
        if (ent.kind === 'barracks' && ent.alive && ent.team === victim.team) remaining++;
      }
      const attackerTeam: Team = victim.team === 'dire' ? 'radiant' : 'dire';
      if (remaining === 0) {
        const megaText =
          victim.team === 'dire' ? 'Мега-крипы Сил Света!' : 'Мега-крипы Сил Тьмы!';
        this.showAnnouncement(
          megaText.toUpperCase(),
          'Все вражеские казармы разрушены!',
          attackerTeam,
          4.2,
        );
        voiceEngine.playAnnouncer(megaText, attackerTeam);
      } else {
        const raxText =
          victim.team === 'dire'
            ? victim.barracksKind === 'melee'
              ? 'Казармы мечников Тьмы пали!'
              : 'Казармы магов Тьмы пали!'
            : victim.barracksKind === 'melee'
              ? 'Казармы мечников Света пали!'
              : 'Казармы магов Света пали!';
        this.showAnnouncement(raxText.toUpperCase(), 'Усиленные крипы выходят на линию!', attackerTeam, 3.6);
        voiceEngine.playAnnouncer(raxText, attackerTeam);
      }
    } else if (victim.kind === 'ancient') {
      victim.model.root.visible = false;
      this.emitSfx('impact', victim.x, victim.z, { intensity: 1.8, global: true });
      this.screenShake = 0.48;
      const aCol = victim.team === 'radiant' ? 0x34d399 : 0xef4444;
      this.spawnShockwaveDome(victim.x, victim.z, 16, aCol, 0.95);
      this.spawnShockwaveDome(victim.x, victim.z, 10, 0xfef08a, 0.72);
      this.spawnSkyPillar(victim.x, victim.z, 3.8, 28, 0xfde047, 1.3);
      const winnerTeam: Team = victim.team === 'dire' ? 'radiant' : 'dire';
      this.winnerTeam = winnerTeam;
      const myTeam = this.getViewerTeam();
      const victory = winnerTeam === myTeam;
      this.phase = victory ? 'victory' : 'defeat';
      soundEngine.playEndFanfare(victory);
      voiceEngine.playAnnouncer(
        winnerTeam === 'radiant' ? 'Трон Тьмы пал! Победа Сил Света!' : 'Трон Света пал! Победа Сил Тьмы!',
        winnerTeam,
      );
      this.emitHud();
    } else if (victim.kind === 'hero') {
      // Illusions simply pop in a burst of light — no death count, no bounty, no announcer!
      if (victim.isIllusion) {
        const popCol = victim.illTint ?? 0x22d3ee;
        this.spawnBurst(victim.x, victim.y + 1.3, victim.z, popCol, 14, 7);
        this.spawnRingFx(victim.x, victim.z, 2.0, popCol, 0.35);
        this.scene.remove(victim.model.root);
        this.entities.delete(victim.id);
        return;
      }
      victim.model.root.visible = false;
      victim.pendingCast = null;
      victim.pendingMoveCast = null;
      victim.pendingWardDrop = null;
      const hCol = victim.team === 'radiant' ? 0x34d399 : 0xef4444;
      this.spawnShockwaveDome(victim.x, victim.z, 5.2, hCol, 0.52);
      this.spawnSkyPillar(victim.x, victim.z, 1.3, 15, hCol, 0.62);
      this.spawnRuneRing(victim.x, victim.z, 4.0, 0xfbbf24, 0.75);
      victim.deaths = (victim.deaths ?? 0) + 1;
      const respawnMult = this.gameMode === 'turbo' ? 0.55 : this.gameMode === 'duel' ? 0.65 : 1;
      const minElapsed = Math.floor(this.matchTime / 60);
      let baseRespawn = Math.max(8, Math.min(95, 12 + (victim.level ?? 1) * 2.8 + minElapsed * 0.6) * respawnMult);
      // Dota 2 6.85 Bloodstone death effect: -4s respawn/charge, heal nearby allies, lose 1/3 charges
      if (victim.inventory) {
        const bsSlot = victim.inventory.find((s) => s && s.itemId === 'bloodstone');
        if (bsSlot) {
          const ch = Math.max(0, bsSlot.charges ?? 8);
          baseRespawn = Math.max(4, baseRespawn - ch * 4);
          const healAmt = 500 + ch * 30;
          this.spawnRingFx(victim.x, victim.z, 14, 0xef4444, 0.8);
          for (const ally of this.entities.values()) {
            if (!ally.alive || ally.team !== victim.team || ally.kind !== 'hero' || ally.id === victim.id) continue;
            if (Math.hypot(ally.x - victim.x, ally.z - victim.z) <= 20) {
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              ally.mana = Math.min(ally.maxMana ?? 200, (ally.mana ?? 0) + Math.round(healAmt * 0.6));
              this.addFloat(ally.x, ally.y + 3.0, ally.z, `+${healAmt} ♥`, '#f87171', 14);
            }
          }
          bsSlot.charges = Math.max(0, ch - Math.floor(ch / 3));
          this.recalcHeroStats(victim);
        }
      }
      if (victim.lastScytheCasterId && this.matchTime - (victim.lastScytheTime ?? -999) <= 2.2) {
        baseRespawn += 12;
        const scytheCaster = this.entities.get(victim.lastScytheCasterId);
        if (scytheCaster && scytheCaster.kind === 'hero' && !scytheCaster.isIllusion) {
          scytheCaster.necroScytheBonus = (scytheCaster.necroScytheBonus ?? 0) + 15;
          this.recalcHeroStats(scytheCaster);
          if (scytheCaster.isPlayer) {
            this.addFloat(scytheCaster.x, scytheCaster.y + 3.8, scytheCaster.z, '+15 MAX HP/MP!', '#4ade80', 14);
          }
        }
        victim.lastScytheCasterId = undefined;
      }
      victim.respawnTimer = baseRespawn;
      // Grant +1 Bloodstone charge and Urn of Shadows charge to nearby opposing heroes
      for (const eh of this.entities.values()) {
        if (!eh.alive || eh.kind !== 'hero' || eh.isIllusion || eh.team === victim.team || !eh.inventory) continue;
        const distDeath = Math.hypot(eh.x - victim.x, eh.z - victim.z);
        if (distDeath <= 26) {
          const bs = eh.inventory.find((s) => s && s.itemId === 'bloodstone');
          if (bs) {
            bs.charges = Math.min(40, (bs.charges ?? 8) + 1);
            this.recalcHeroStats(eh);
            if (eh.isPlayer) {
              this.addFloat(eh.x, eh.y + 3.2, eh.z, `Bloodstone +1 (${bs.charges})`, '#ef4444', 12);
            }
          }
        }
        if (distDeath <= 22) {
          const urn = eh.inventory.find((s) => s && s.itemId === 'urn_of_shadows');
          if (urn) {
            const cur = urn.charges ?? 0;
            const gain = cur === 0 ? 2 : 1;
            urn.charges = Math.min(20, cur + gain);
            if (eh.isPlayer) {
              this.addFloat(eh.x, eh.y + 3.4, eh.z, `Урна +${gain} (${urn.charges})`, '#4ade80', 12);
            }
          }
          const horn = eh.inventory.find((s) => s && s.itemId === 'hunters_horn');
          if (horn) {
            const cur = horn.charges ?? 0;
            horn.charges = Math.min(20, cur + 2);
            if (eh.isPlayer) {
              this.addFloat(eh.x, eh.y + 3.6, eh.z, `Рог +2 (${horn.charges})`, '#fbbf24', 12);
            }
          }
          const darkUrn = eh.inventory.find((s) => s && s.itemId === 'dark_urn');
          if (darkUrn) {
            const cur = darkUrn.charges ?? 0;
            darkUrn.charges = Math.min(20, cur + 2);
            if (eh.isPlayer) {
              this.addFloat(eh.x, eh.y + 3.6, eh.z, `Чёрная урна +2 (${darkUrn.charges})`, '#c084fc', 12);
            }
          }
        } else if ((victim.huntersHornTimer ?? 0) > 0 && victim.huntersHornSourceId === eh.id) {
          const horn = eh.inventory.find((s) => s && s.itemId === 'hunters_horn');
          if (horn) {
            const cur = horn.charges ?? 0;
            horn.charges = Math.min(20, cur + 2);
            if (eh.isPlayer) {
              this.addFloat(eh.x, eh.y + 3.6, eh.z, `Рог (метка) +2 (${horn.charges})`, '#fbbf24', 12);
            }
          }
        }
      }
      victim.streak = 0;
      if (victim.classId === 'shadow_fiend' && (victim.sfSouls ?? 0) > 0) {
        victim.sfSouls = Math.floor((victim.sfSouls ?? 0) * 0.6);
        this.recalcHeroStats(victim);
      }
      victim.targetId = null;
      victim.moveDest = null;
      victim.attackMoveDest = null;

      if (victim.team === 'radiant') this.direKills++;
      else this.radiantKills++;

      // Credit killer hero (or illusion's owner, or last hero hitter within 8s)
      let creditHero: Entity | null = null;
      if (killer && killer.kind === 'hero') {
        creditHero = killer.isIllusion && killer.ownerId ? (this.entities.get(killer.ownerId) ?? null) : killer;
      } else if (victim.lastDamagedByHeroId && this.matchTime - (victim.lastDamagedByTime ?? -999) < 8) {
        const lh = this.entities.get(victim.lastDamagedByHeroId) ?? null;
        creditHero = lh?.isIllusion && lh.ownerId ? (this.entities.get(lh.ownerId) ?? null) : lh;
      }

      if (creditHero) {
        const victimLvl = victim.level ?? 1;
        const fbBonus = !this.firstBloodTaken ? 60 : 0;
        const streakBonus = Math.min(200, Math.max(0, (victim.streak ?? 0) - 2) * 35);
        const killGold = Math.round(
          (this.gameMode === 'turbo' ? 280 : 165) +
            victimLvl * (this.gameMode === 'turbo' ? 14 : 9) +
            streakBonus +
            fbBonus,
        );
        const killXp = Math.round(70 + victimLvl * 26);
        creditHero.kills = (creditHero.kills ?? 0) + 1;
        creditHero.gold = (creditHero.gold ?? 0) + killGold;
        if (creditHero.classId === 'shadow_fiend' && (creditHero.abilityLevels?.[1] ?? 0) > 0) {
          const maxS = creditHero.sfMaxSouls ?? (creditHero.hasScepter ? 26 : 10 + creditHero.abilityLevels![1] * 2);
          creditHero.sfSouls = Math.min(maxS, (creditHero.sfSouls ?? 0) + 6);
          this.recalcHeroStats(creditHero);
          if (creditHero.isPlayer) {
            this.addFloat(creditHero.x, creditHero.y + 3.6, creditHero.z, `+6 ДУШ (${creditHero.sfSouls})`, '#fb7185', 13);
          }
        }
        if (creditHero.classId === 'necrophos' && (creditHero.abilityLevels?.[2] ?? 0) > 0) {
          const eLvl = creditHero.abilityLevels![2];
          const regen = [14, 22, 30, 38][Math.min(3, eLvl - 1)] * 6;
          creditHero.necroSadistTimer = 6.0;
          creditHero.necroSadistRegen = regen;
          this.recalcHeroStats(creditHero);
          if (creditHero.isPlayer) {
            this.addFloat(creditHero.x, creditHero.y + 3.6, creditHero.z, `SADIST +${regen}/с!`, '#4ade80', 13);
          }
        }
        this.grantXp(creditHero, killXp);
        creditHero.streak = (creditHero.streak ?? 0) + 1;
        if (this.matchTime - (creditHero.lastKillTime ?? -999) < 18) {
          creditHero.multiKillCount = (creditHero.multiKillCount ?? 1) + 1;
        } else {
          creditHero.multiKillCount = 1;
        }
        creditHero.lastKillTime = this.matchTime;

        // Assists
        const assistGold = Math.round((this.gameMode === 'turbo' ? 95 : 55) + victimLvl * 4);
        const assistXp = Math.round(35 + victimLvl * 12);
        victim.assistHeroIds?.forEach((time, aid) => {
          if (aid !== creditHero!.id && this.matchTime - time < 10) {
            const ah = this.entities.get(aid);
            if (ah && ah.team === creditHero!.team) {
              ah.assists = (ah.assists ?? 0) + 1;
              ah.gold = (ah.gold ?? 0) + assistGold;
              this.grantXp(ah, assistXp);
            }
          }
        });

        let banner = `${creditHero.name} поверг ${victim.name}`;
        let sub: string | undefined = `${creditHero.name} +${killGold} золота`;
        let announcerLine: string | null = null;
        let bannerTtl = 3.4;
        const streakLabels: Record<number, { banner: string; voice: string }> = {
          3: { banner: 'СЕРИЯ УБИЙСТВ!', voice: 'Серия убийств!' },
          4: { banner: 'ДОМИНИРОВАНИЕ!', voice: 'Доминирование!' },
          5: { banner: 'МЕГА-УБИЙСТВО!', voice: 'Мега-убийство!' },
          6: { banner: 'НЕУДЕРЖИМЫЙ!', voice: 'Неудержимый!' },
          7: { banner: 'БЕСПОЩАДНЫЙ!', voice: 'Беспощадный!' },
          8: { banner: 'МОНСТР!', voice: 'Монстр!' },
          9: { banner: 'БОГОПОДОБНЫЙ!', voice: 'Богоподобный!' },
        };
        const mk = creditHero.multiKillCount ?? 1;
        const st = creditHero.streak ?? 0;
        if (!this.firstBloodTaken) {
          this.firstBloodTaken = true;
          banner = 'ПЕРВАЯ КРОВЬ!';
          announcerLine = 'Первая кровь!';
          sub = `${creditHero.name} открыл счёт! +${killGold} золота`;
        } else if (mk >= 5) {
          banner = 'RAMPAGE! · БУЙСТВО!';
          sub = `${creditHero.name} — ${mk} убийств подряд! +${killGold} золота`;
          announcerLine = 'Буйство!';
          bannerTtl = 5.0;
        } else if (mk === 4) {
          banner = 'ULTRA KILL! · УЛЬТРА-УБИЙСТВО!';
          sub = `${creditHero.name} — 4 убийства! +${killGold} золота`;
          announcerLine = 'Ультра-убийство!';
          bannerTtl = 4.6;
        } else if (mk === 3) {
          banner = 'ТРОЙНОЕ УБИЙСТВО!';
          sub = `${creditHero.name} — 3 убийства! +${killGold} золота`;
          announcerLine = 'Тройное убийство!';
          bannerTtl = 3.8;
        } else if (mk === 2) {
          banner = 'ДВОЙНОЕ УБИЙСТВО!';
          sub = `${creditHero.name} — 2 убийства! +${killGold} золота`;
          announcerLine = 'Двойное убийство!';
        } else if (st >= 10) {
          banner = 'ЗА ГРАНЬЮ БОГОВ!';
          announcerLine = 'За гранью богов!';
          sub = `${creditHero.name}: ${st} убийств подряд!`;
        } else if (streakLabels[st]) {
          banner = streakLabels[st].banner;
          announcerLine = streakLabels[st].voice;
          sub = `${creditHero.name}: ${st} убийств подряд!`;
        }
        this.showAnnouncement(banner, sub, creditHero.team, bannerTtl);
        if (creditHero.isPlayer) {
          this.addFloat(victim.x, victim.y + 3.0, victim.z, `+${killGold} ✦`, '#facc15', 16);
        }
        this.emitSfx('heroKill', victim.x, victim.z, { global: true });
        if (victim.isPlayer && victim.classId) {
          voiceEngine.playHeroLine(victim.classId, 'death', 'radiant', true);
        } else if (announcerLine) {
          voiceEngine.playAnnouncer(announcerLine, creditHero.team);
        } else if (creditHero.isPlayer && creditHero.classId) {
          voiceEngine.playHeroLine(creditHero.classId, 'kill', 'radiant', true);
        }
      } else {
        this.showAnnouncement(`${victim.name} пал`, undefined, victim.team === 'radiant' ? 'dire' : 'radiant', 2.4);
        if (victim.isPlayer && victim.classId) {
          voiceEngine.playHeroLine(victim.classId, 'death', 'radiant', true);
        }
      }

      victim.assistHeroIds?.clear();
      if (victim.isPlayer) this.screenShake = Math.max(this.screenShake, 0.5);
    }
  }

  private grantXp(h: Entity, amount: number) {
    if (!h.level || h.level >= MAX_HERO_LEVEL) return;
    const xpMult = this.gameMode === 'turbo' ? 1.8 : 1;
    h.xp = (h.xp ?? 0) + amount * xpMult;
    while (h.level < MAX_HERO_LEVEL && h.xp >= (XP_TABLE[h.level] ?? Infinity)) {
      h.xp -= XP_TABLE[h.level];
      h.level++;
      h.skillPoints = (h.skillPoints ?? 0) + 1;
      this.recalcHeroStats(h);
      h.hp = Math.min(h.maxHp, h.hp + 95);
      h.mana = Math.min(h.maxMana!, h.mana! + 55);
      if (h.isPlayer || h.isRemotePlayer) {
        this.emitSfx('levelUp', h.x, h.z, { to: h.id });
      }
      if (h.isPlayer) {
        if (h.classId) voiceEngine.playHeroLine(h.classId, 'levelUp', 'radiant');
        this.addFloat(h.x, h.y + 3.6, h.z, `УРОВЕНЬ ${h.level}!`, '#fde047', 19);
        this.levelFlash = 0.65;
      } else if (h.classId && h.abilityLevels) {
        // Hero-specific optimal Dota-style skill build respecting level gating
        const skillOrderMap: Record<HeroClassId, number[]> = {
          paladin: [3, 0, 1, 2],
          berserker: [3, 0, 2, 1],
          titan: [3, 2, 0, 1],
          assassin: [3, 0, 1, 2],
          ranger: [3, 0, 2, 1],
          viper: [3, 0, 1, 2],
          mage: [3, 0, 1, 2],
          engineer: [3, 0, 1, 2],
          chronomancer: [3, 1, 0, 2],
          chaos_knight: [3, 0, 1, 2],
          tiny: [3, 0, 1, 2],
          naga_siren: [3, 2, 0, 1],
          broodmother: [3, 0, 1, 2],
          furion: [3, 2, 0, 1],
          storm_spirit: [3, 0, 2, 1],
          ember_spirit: [3, 1, 2, 0],
          shadow_fiend: [3, 0, 1, 2],
          ogre_magi: [3, 0, 1, 2],
          arc_warden: [3, 0, 2, 1],
          necrophos: [3, 0, 2, 1],
          shadow_demon: [3, 0, 1, 2],
          spectre: [3, 0, 1, 2],
          earth_spirit: [3, 1, 0, 2],
        };
        const idxOrder = skillOrderMap[h.classId] ?? [3, 0, 1, 2];
        let spent = false;
        for (const i of idxOrder) {
          const ab = HERO_CLASSES[h.classId].abilities[i];
          if (canLevelUpHeroSkill(h.level, i, h.abilityLevels[i], ab.maxLevel, h.skillPoints ?? 0)) {
            const prev = h.abilityLevels[i];
            h.abilityLevels[i]++;
            h.skillPoints = Math.max(0, (h.skillPoints ?? 1) - 1);
            this.onAbilityLeveledUp(h, i, prev);
            spent = true;
            break;
          }
        }
        if (!spent && (h.attributeBonusLevel ?? 0) < MAX_ATTRIBUTE_BONUS_LEVEL && (h.skillPoints ?? 0) > 0) {
          h.attributeBonusLevel = (h.attributeBonusLevel ?? 0) + 1;
          h.skillPoints = Math.max(0, (h.skillPoints ?? 1) - 1);
          this.recalcHeroStats(h);
        }
      }
      this.spawnRingFx(h.x, h.z, 3.2, 0xfde047, 0.8);
      this.spawnSkyPillar(h.x, h.z, 1.4, 16, 0xfef08a, 0.72);
      this.spawnShockwaveDome(h.x, h.z, 4.2, 0xfde047, 0.56);
    }
  }

  // VFX spawners
  private getCachedProjMat(color: number, opacity: number, additive: boolean): THREE.MeshBasicMaterial {
    const key = `${color}_${opacity}_${additive ? 1 : 0}`;
    let mat = this.projMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity >= 1,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      mat.userData.cachedFxMat = true;
      this.projMatCache.set(key, mat);
    }
    return mat;
  }

  private spawnProjectile(opts: Omit<Projectile, 'id' | 'mesh'>) {
    const mat = this.getCachedProjMat(opts.isSpell ? 0xffffff : opts.color, 1, false);
    const mesh = new THREE.Mesh(this.sharedSphereGeo, mat);
    const baseScale = (opts.radius / 0.32) * (opts.isSpell ? 0.61 : 1);
    mesh.scale.setScalar(baseScale);
    // Additive outer glow halo for Dota-style vivid readability (skipped on Low quality)
    if (this.settings.quality !== 'low' && !this.autoPerfDrop) {
      const haloMat = this.getCachedProjMat(opts.color, opts.isSpell ? 0.56 : 0.34, true);
      const halo = new THREE.Mesh(this.sharedSphereGeo, haloMat);
      halo.scale.setScalar(opts.isSpell ? 2.15 : 1.45);
      mesh.add(halo);
    }
    mesh.position.set(opts.x, opts.y, opts.z);
    this.scene.add(mesh);
    this.projectiles.push({ id: this.fxSeq++, ...opts, mesh });
  }

  private spawnRingFx(x: number, z: number, radius: number, color: number, duration: number) {
    if (!this.replayingNetFx && this.onlineRole === 'host' && this.pendingNetFx.length < 30) {
      this.pendingNetFx.push({ t: 'ring', x, y: 0, z, r: radius, color, dur: duration });
    }
    const g = new THREE.Group();
    const y = groundHeightAt(x, z) + 0.14;
    g.position.set(x, y, z);
    const outer = new THREE.Mesh(
      this.sharedRingOuterGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.scale.setScalar(radius);
    g.add(outer);
    const inner = new THREE.Mesh(
      this.sharedRingInnerGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.scale.setScalar(radius);
    inner.position.y = 0.02;
    g.add(inner);
    this.scene.add(g);
    this.zones.push({
      id: this.fxSeq++,
      team: 'radiant',
      sourceId: '',
      x,
      z,
      radius,
      mesh: g,
      kind: 'ring_fx',
      timer: 0,
      duration,
      tickTimer: 0,
      damage: 0,
    });
  }

  private spawnMoveMarker(x: number, z: number, color: number) {
    this.spawnRingFx(x, z, 1.35, color, 0.42);
  }

  private spawnSpellZone(
    caster: Entity,
    x: number,
    z: number,
    radius: number,
    duration: number,
    kind: SpellZone['kind'],
    damage: number,
    color: number,
    damageType: DamageType = 'magical',
    abilityDef?: AbilityDef,
    dirX = 0,
    dirZ = 1,
  ) {
    const g = new THREE.Group();
    const y = groundHeightAt(x, z) + 0.14;
    g.position.set(x, y, z);

    const disc = new THREE.Mesh(
      this.sharedCircleGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: kind === 'march' ? 0.11 : 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.scale.setScalar(radius);
    g.add(disc);

    const edge = new THREE.Mesh(
      this.sharedRingEdgeGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    edge.rotation.x = -Math.PI / 2;
    edge.scale.setScalar(radius);
    edge.position.y = 0.02;
    g.add(edge);

    if (kind === 'wrath') {
      // Rising warning sunbeam shaft
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.35, radius * 0.82, 22, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xe6d38a,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      beam.position.y = 11;
      g.add(beam);
    }

    this.scene.add(g);
    this.zones.push({
      id: this.fxSeq++,
      team: caster.team,
      sourceId: caster.id,
      x,
      z,
      radius,
      mesh: g,
      kind,
      timer: 0,
      duration,
      tickTimer: 0,
      damage,
      damageType,
      abilityDef,
      meteorCount: 5,
      dirX,
      dirZ,
    });
  }

  private spawnShockwaveDome(x: number, z: number, radius: number, color: number, duration: number, yOffset = 0.1) {
    const g = new THREE.Group();
    g.position.set(x, groundHeightAt(x, z) + yOffset, z);
    const dome = new THREE.Mesh(
      this.sharedDomeGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    dome.scale.setScalar(radius * 0.35);
    g.add(dome);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.0, 28),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    rim.rotation.x = -Math.PI / 2;
    rim.scale.setScalar(radius * 0.35);
    g.add(rim);
    this.scene.add(g);
    this.zones.push({
      id: this.fxSeq++,
      team: 'radiant',
      sourceId: '',
      x,
      z,
      radius,
      mesh: g,
      kind: 'shock_dome',
      timer: 0,
      duration,
      tickTimer: 0,
      damage: 0,
      colorHex: color,
    });
  }

  private spawnSkyPillar(x: number, z: number, radius: number, height: number, color: number, duration: number) {
    const g = new THREE.Group();
    g.position.set(x, groundHeightAt(x, z), z);
    const shaft = new THREE.Mesh(
      this.sharedPillarGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    shaft.scale.set(radius, height, radius);
    shaft.position.y = height * 0.5;
    g.add(shaft);
    const core = new THREE.Mesh(
      this.sharedPillarGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    core.scale.set(radius * 0.42, height, radius * 0.42);
    core.position.y = height * 0.5;
    g.add(core);
    this.scene.add(g);
    this.zones.push({
      id: this.fxSeq++,
      team: 'radiant',
      sourceId: '',
      x,
      z,
      radius,
      mesh: g,
      kind: 'sky_pillar',
      timer: 0,
      duration,
      tickTimer: 0,
      damage: 0,
      colorHex: color,
    });
  }

  private spawnReapersScytheFx(x: number, z: number, duration = 1.55) {
    const gy = groundHeightAt(x, z);
    const root = new THREE.Group();
    root.position.set(x, gy, z);

    // Pivot sits high above the victim and descends & cleaves straight through
    const pivot = new THREE.Group();
    pivot.position.set(0, 11.2, 0);
    pivot.rotation.y = this.camera ? Math.atan2(this.camera.position.x - x, this.camera.position.z - z) : 0;
    pivot.rotation.z = -0.95;

    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x3b2c1a,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.6, 5), shaftMat);
    shaft.position.set(0, 0.8, 0);
    pivot.add(shaft);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(3.6, 1.35, 6.4, -2.2);
    bladeShape.quadraticCurveTo(3.1, -0.3, 0, -1.25);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 1,
      curveSegments: 4,
    });
    bladeGeo.center();
    const bladeMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(2.5, 4.9, 0);
    blade.rotation.z = -0.22;
    pivot.add(blade);

    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0xecfccb,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const edgeGlow = new THREE.Mesh(bladeGeo, edgeMat);
    edgeGlow.position.set(2.5, 4.9, 0);
    edgeGlow.rotation.z = -0.22;
    edgeGlow.scale.set(1.06, 1.12, 1.4);
    pivot.add(edgeGlow);

    const skullCap = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshBasicMaterial({
        color: 0xd9f99d,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    skullCap.position.set(0, 5.4, 0);
    pivot.add(skullCap);

    // Expanding ground execution ring directly beneath target
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 18), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.22;

    root.add(pivot, ring);
    this.scene.add(root);
    this.zones.push({
      id: this.fxSeq++,
      team: 'radiant',
      sourceId: '',
      x,
      z,
      radius: 4.5,
      kind: 'reaper_scythe_fx',
      mesh: root,
      timer: 0,
      duration,
      tickTimer: 0,
      damage: 0,
      colorHex: 0x4ade80,
    });
  }

  private spawnSlashArc(x: number, z: number, angle: number, radius: number, color: number, duration: number) {
    const g = new THREE.Group();
    g.position.set(x, groundHeightAt(x, z) + 1.25, z);
    g.rotation.y = angle;
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.22, 6, 22, Math.PI * 1.15),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = -Math.PI * 0.58;
    g.add(arc);
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, 0.1, 6, 20, Math.PI * 1.0),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    inner.rotation.x = Math.PI * 0.5;
    inner.rotation.z = -Math.PI * 0.5;
    g.add(inner);
    this.scene.add(g);
    this.zones.push({
      id: this.fxSeq++,
      team: 'radiant',
      sourceId: '',
      x,
      z,
      radius,
      mesh: g,
      kind: 'slash_arc',
      timer: 0,
      duration,
      tickTimer: 0,
      damage: 0,
      spinSpeed: 8.5,
    });
  }

  private spawnRuneRing(x: number, z: number, radius: number, color: number, duration: number) {
    const g = new THREE.Group();
    g.position.set(x, groundHeightAt(x, z) + 0.18, z);
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.88, radius, 32),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    outer.rotation.x = -Math.PI / 2;
    g.add(outer);
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.58, radius * 0.65, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.04;
    g.add(inner);
    this.scene.add(g);
    this.zones.push({
      id: this.fxSeq++,
      team: 'radiant',
      sourceId: '',
      x,
      z,
      radius,
      mesh: g,
      kind: 'rune_ring',
      timer: 0,
      duration,
      tickTimer: 0,
      damage: 0,
      spinSpeed: 2.2,
    });
  }

  private spawnThickBeam(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    radius: number,
    color: number,
    duration: number,
    skipNetQueue = false,
  ) {
    if (!skipNetQueue && !this.replayingNetFx && this.onlineRole === 'host' && this.pendingNetFx.length < 30) {
      this.pendingNetFx.push({ t: 'thickBeam', x: x1, y: y1, z: z1, x2, y2, z2, r: radius, color, dur: duration });
    }
    _vec3.set(x1, y1, z1);
    _vec3b.set(x2, y2, z2);
    _vec3c.subVectors(_vec3b, _vec3);
    const len = Math.max(0.1, _vec3c.length());
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.sharedBeamGeo, mat);
    mesh.scale.set(radius, len, radius);
    mesh.position.addVectors(_vec3, _vec3b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(_upVec, _vec3c.multiplyScalar(1 / len));
    this.scene.add(mesh);
    this.beams.push({ mesh, life: duration, maxLife: duration });
  }

  private acquireParticleMesh(geo: THREE.BufferGeometry, color: number, opacity: number): THREE.Mesh {
    let mesh = this.particlePool.pop();
    if (!mesh) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      mesh = new THREE.Mesh(geo, mat);
      this.scene.add(mesh);
    } else {
      if (mesh.geometry !== geo) mesh.geometry = geo;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = opacity;
      mesh.visible = true;
    }
    return mesh;
  }

  private spawnTrailPuff(x: number, y: number, z: number, color: number, scale = 0.55) {
    if (this.particles.length > 220) return;
    const mesh = this.acquireParticleMesh(this.sharedDiamondGeo, color, 0.72);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    mesh.rotation.set(0, 0, 0);
    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 0.6 + Math.random() * 1.2,
      vz: (Math.random() - 0.5) * 1.4,
      life: 0.22 + Math.random() * 0.14,
      maxLife: 0.36,
      scale0: scale,
      gravity: 0.5,
    });
  }

  private spawnLightningBeam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color: number) {
    if (!this.replayingNetFx && this.onlineRole === 'host' && this.pendingNetFx.length < 30) {
      this.pendingNetFx.push({ t: 'beam', x: x1, y: y1, z: z1, x2, y2, z2, color });
    }
    const pts: THREE.Vector3[] = [];
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const jitter = i === 0 || i === steps ? 0 : 0.82;
      pts.push(
        new THREE.Vector3(
          THREE.MathUtils.lerp(x1, x2, t) + (Math.random() - 0.5) * jitter,
          THREE.MathUtils.lerp(y1, y2, t) + (Math.random() - 0.5) * jitter,
          THREE.MathUtils.lerp(z1, z2, t) + (Math.random() - 0.5) * jitter,
        ),
      );
    }
    // Thick glowing volumetric bolt segments
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      this.spawnThickBeam(a.x, a.y, a.z, b.x, b.y, b.z, 0.12, color, 0.24, true);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.beams.push({ line, life: 0.22, maxLife: 0.22 });
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number, speed: number) {
    if (!this.replayingNetFx && this.onlineRole === 'host' && this.pendingNetFx.length < 30) {
      this.pendingNetFx.push({ t: 'burst', x, y, z, color, cnt: Math.min(count, 16), spd: speed });
    }
    const cap = this.getParticleCap();
    const scaled =
      this.settings.quality === 'low'
        ? Math.ceil(count * 0.45)
        : this.settings.quality === 'medium'
          ? Math.ceil(count * 0.72)
          : this.settings.quality === 'ultra'
            ? Math.ceil(count * 1.25)
            : count;
    const limit = Math.min(scaled, 48);
    for (let i = 0; i < limit; i++) {
      if (this.particles.length >= cap) break;
      const hotCore = i % 4 === 0;
      const geo = i % 3 === 0 ? this.sharedDiamondGeo : i % 2 === 0 ? this.sharedSphereGeo : this.sharedBoxGeo;
      const mesh = this.acquireParticleMesh(geo, hotCore ? 0xffffff : color, 1);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.34 + Math.random() * 0.78);
      const scale0 = (hotCore ? 0.36 : 0.48) + Math.random() * 0.85;
      mesh.scale.setScalar(scale0);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * sp,
        vy: 3.4 + Math.random() * 7.2,
        vz: Math.sin(a) * sp,
        life: 0.42 + Math.random() * 0.44,
        maxLife: 0.86,
        scale0,
        gravity: 15.5,
        spinX: (Math.random() - 0.5) * 14,
        spinY: (Math.random() - 0.5) * 14,
      });
    }
  }

  private addFloat(x: number, y: number, z: number, text: string, color: string, size: number) {
    if (!this.replayingNetFx && this.onlineRole === 'host' && this.pendingNetFloats.length < 30) {
      this.pendingNetFloats.push({
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        z: Math.round(z * 100) / 100,
        text,
        color,
        size,
      });
    }
    if (this.floats.length > 60) this.floats.shift();
    this.floats.push({ x, y, z, text, color, life: 1.0, maxLife: 1.0, size });
  }

  private showAnnouncement(text: string, subtext: string | undefined, team: Team | 'neutral', ttl: number) {
    this.announcement = { id: this.announcementSeq++, text, subtext, team, ttl };
  }

  // Main per-frame simulation loop
  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.phase === 'title') {
      this.updateTitleCamera(dt);
      this.animateAmbientProps(dt, now * 0.001);
    } else if (this.phase === 'playing') {
      if (this.onlineRole === 'guest') {
        // Guest smoothly interpolates authoritative host entities, animations, lighting & FX
        this.animateAmbientProps(dt, now * 0.001);
        voiceEngine.tick(dt);
        if (this.announcement) {
          this.announcement.ttl -= dt;
          if (this.announcement.ttl <= 0) this.announcement = null;
        }
        const nightLerp = this.isNight ? 1 : 0;
        const envOffGuest = !this.scene.environment;
        if (this.hemiLight) {
          const targetHemiG = this.isNight ? (envOffGuest ? 0.54 : 0.42) : (envOffGuest ? 0.84 : 0.68);
          this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, targetHemiG, Math.min(1, dt * 1.4));
        }
        if (this.sunLight) {
          this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, this.isNight ? 0.78 : 1.48, Math.min(1, dt * 1.4));
          this.sunLight.color.lerp(this.isNight ? NIGHT_SUN_COLOR : DAY_SUN_COLOR, Math.min(1, dt * 1.4));
        }
        if (this.scene.background instanceof THREE.Color) {
          this.scene.background.lerp(this.isNight ? NIGHT_BG_COLOR : DAY_BG_COLOR, Math.min(1, dt * 1.2));
        }
        if (this.scene.fog instanceof THREE.FogExp2) {
          this.scene.fog.color.lerp(this.isNight ? NIGHT_FOG_COLOR : DAY_FOG_COLOR, Math.min(1, dt * 1.2));
          this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, 0.0028 + nightLerp * 0.0014, Math.min(1, dt * 1.2));
        }
        const lerpAlpha = Math.min(1, dt * 16);
        for (const [id, tgt] of this.netTargets.entries()) {
          const ent = this.entities.get(id);
          if (!ent || !ent.alive) continue;
          const prevX = ent.x;
          const prevZ = ent.z;
          ent.x = THREE.MathUtils.lerp(ent.x, tgt.x, lerpAlpha);
          ent.y = THREE.MathUtils.lerp(ent.y, tgt.y, lerpAlpha);
          ent.z = THREE.MathUtils.lerp(ent.z, tgt.z, lerpAlpha);
          // Shortest-angle rotation interpolation
          let dRot = tgt.r - ent.rotation;
          while (dRot > Math.PI) dRot -= Math.PI * 2;
          while (dRot < -Math.PI) dRot += Math.PI * 2;
          ent.rotation += dRot * lerpAlpha;
          // Compute estimated velocity so walk animations play on guest
          ent.vx = (ent.x - prevX) / Math.max(0.001, dt);
          ent.vz = (ent.z - prevZ) / Math.max(0.001, dt);
          const moveSpd = Math.hypot(ent.vx, ent.vz);
          if (tgt.isMoving && moveSpd < 0.35) {
            ent.vx = Math.sin(ent.rotation) * 1.0;
            ent.vz = Math.cos(ent.rotation) * 1.0;
          }
          if (tgt.isMoving || moveSpd > 0.35) {
            ent.walkPhase += dt * Math.max(3.8, moveSpd) * 1.4;
          }
          if (ent.pendingCast) {
            ent.pendingCast.timer = Math.max(0, ent.pendingCast.timer - dt);
            if (ent.pendingCast.timer <= 0) ent.pendingCast = null;
          }
          this.syncModelTransform(ent, dt, now * 0.001);
        }
        this.updateZones(dt);
        this.updateParticles(dt);
        this.updateBeams(dt);
        this.updateFloats(dt);
        this.updateFogOfWar(dt);
        this.updateGameCamera(dt);
      } else {
        this.updateSimulation(dt, now * 0.001);
        this.updateGameCamera(dt);
        if (this.onlineRole === 'host' && this.netSendSnapshot) {
          this.netSnapAccum += dt;
          if (this.netSnapAccum >= 0.075) {
            this.netSnapAccum = 0;
            this.netSendSnapshot(this.buildOnlineSnapshot());
          }
        }
      }
    } else {
      // Paused / Victory / Defeat keep gentle ambient crystals rotating
      this.animateAmbientProps(dt * 0.5, now * 0.001);
    }

    if (this.renderer.shadowMap.enabled) {
      this.shadowFrameCounter++;
      const interval = this.autoPerfDrop ? 6 : this.settings.quality === 'ultra' ? 2 : 3;
      if (this.shadowFrameCounter % interval === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
    this.drawOverlay2D();

    this.minimapAccum += dt;
    if (this.minimapAccum >= 0.14 && this.minimapCanvas) {
      this.minimapAccum = 0;
      this.drawMinimap();
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.125) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.45) {
      this.currentFps = Math.max(1, Math.round(this.fpsFrames / this.fpsAccum));
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      if (this.phase === 'playing' && !isSoftwareGl && this.autoPerfTier < 2) {
        const threshold = this.autoPerfTier === 0 ? 40 : 30;
        if (this.currentFps < threshold) {
          this.lowFpsAccum += 0.45;
          if (this.lowFpsAccum >= 1.35) {
            this.lowFpsAccum = 0;
            this.autoPerfDrop = true;
            this.autoPerfTier = this.autoPerfTier === 0 ? 1 : 2;
            this.applySettings();
          }
        } else {
          this.lowFpsAccum = Math.max(0, this.lowFpsAccum - 0.3);
        }
      }
    }

    if (isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleCamera(dt: number) {
    this.titleAngle += dt * 0.1;
    const r = 68;
    this.camera.position.set(
      Math.cos(this.titleAngle) * r - 6,
      36 + Math.sin(this.titleAngle * 1.4) * 3.5,
      Math.sin(this.titleAngle) * r + 6,
    );
    this.camera.lookAt(0, 1.5, 0);
  }

  private animateAmbientProps(dt: number, elapsed: number) {
    if (this.waterMesh) {
      this.textures.waterTexture.offset.x += dt * 0.08;
      this.textures.waterTexture.offset.y += dt * 0.03;
    }
    if (this.ambientPoints) {
      this.ambientPoints.position.y = Math.sin(elapsed * 0.6) * 0.65;
      this.ambientPoints.rotation.y = Math.sin(elapsed * 0.08) * 0.025;
    }
    for (const ent of this.entities.values()) {
      if (
        ent.model.floatingCrystal &&
        (ent.kind === 'ancient' || ent.kind === 'tower' || ent.kind === 'barracks')
      ) {
        const fc = ent.model.floatingCrystal;
        fc.rotation.y += dt * (ent.kind === 'ancient' ? 0.65 : 1.1);
        if (ent.kind === 'barracks') {
          if (typeof fc.userData.baseY !== 'number') fc.userData.baseY = fc.position.y;
          fc.position.y = fc.userData.baseY + Math.sin(elapsed * 2.4 + ent.x * 0.13) * 0.18;
        } else {
          fc.position.y =
            (ent.kind === 'ancient' ? 4.6 : 1.65 + (3.8 + towerHeightBoost(ent.tier)) + 1.85) +
            Math.sin(elapsed * 2.2 + ent.x * 0.1) * 0.25;
        }
      }
    }
    for (const r of this.runes) {
      r.mesh.rotation.y += dt * 1.8;
      r.mesh.children[0].position.y = 1.45 + Math.sin(elapsed * 3.2 + r.spotIdx) * 0.22;
    }
    for (let i = 0; i < this.lotusVisuals.length; i++) {
      const lv = this.lotusVisuals[i];
      for (let b = 0; b < lv.blossoms.length; b++) {
        const bl = lv.blossoms[b];
        if (!bl.visible) continue;
        bl.rotation.y += dt * 0.9;
        bl.position.y = 0.72 + Math.sin(elapsed * 2.6 + b * 1.9 + i) * 0.1;
      }
    }
    for (let i = 0; i < this.portalVisuals.length; i++) {
      const pv = this.portalVisuals[i];
      pv.vortex.rotation.z += dt * (i === 0 ? 1.6 : -1.6);
      pv.ring.rotation.z -= dt * 1.1;
      const pulse = 1 + Math.sin(elapsed * 3.4 + i * Math.PI) * 0.05;
      pv.vortex.scale.set(pulse, pulse, 1);
    }
  }

  private updateGameCamera(dt: number) {
    const p = this.getPlayer();
    const panSpeed = 46 * dt;
    let panX = 0;
    let panZ = 0;

    // Arrow keys pan straight north/south/east/west
    if (this.keys.has('ArrowUp')) panZ -= 1;
    if (this.keys.has('ArrowDown')) panZ += 1;
    if (this.keys.has('ArrowLeft')) panX -= 1;
    if (this.keys.has('ArrowRight')) panX += 1;

    // Classic Dota 2 edge panning when pointer is near viewport edges
    if (this.settings.edgePan && this.pointerInsideWindow && !this.isMiddleDragging) {
      const margin = 32;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mx = this.mouseClient.x;
      const my = this.mouseClient.y;
      if (mx <= margin) panX -= 1;
      else if (mx >= vw - margin) panX += 1;
      if (my <= margin) panZ -= 1;
      else if (my >= vh - margin) panZ += 1;
    }

    if (panX !== 0 || panZ !== 0) {
      const len = Math.hypot(panX, panZ);
      this.camLocked = false;
      this.camDesiredTarget.x += (panX / len) * panSpeed;
      this.camDesiredTarget.z += (panZ / len) * panSpeed;
    }

    // Holding F1 or having Camera Lock enabled follows the hero smoothly (Space is free for binds!)
    if ((this.camLocked || this.keys.has('F1')) && p && p.alive) {
      this.camDesiredTarget.set(p.x, 0, p.z);
    }

    this.camDesiredTarget.x = THREE.MathUtils.clamp(this.camDesiredTarget.x, -MAP_HALF + 8, MAP_HALF - 8);
    this.camDesiredTarget.z = THREE.MathUtils.clamp(this.camDesiredTarget.z, -MAP_HALF + 8, MAP_HALF - 8);

    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, this.camDesiredTarget.x, 9, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, this.camDesiredTarget.z, 9, dt);
    this.camZoom = THREE.MathUtils.damp(this.camZoom, this.camDesiredZoom, 10, dt);

    // Subtle screen shake & screen-edge combat flash decay
    let sx = 0;
    let sz = 0;
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 1.8);
      if (this.settings.screenShake) {
        sx = (Math.random() - 0.5) * this.screenShake * 1.4;
        sz = (Math.random() - 0.5) * this.screenShake * 1.4;
      }
    }
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.9);
    if (this.levelFlash > 0) this.levelFlash = Math.max(0, this.levelFlash - dt * 1.15);

    // Authentic Dota 2 straight-on perspective: due south looking north at ~58° downward pitch
    // Matches minimap 1:1 (Radiant bottom-left, Dire top-right, river top-left to bottom-right)
    this.camera.position.set(
      this.camTarget.x + sx,
      this.camZoom * 0.88,
      this.camTarget.z + this.camZoom * 0.56 + sz,
    );
    this.camera.lookAt(this.camTarget.x + sx * 0.4, 0.2, this.camTarget.z + sz * 0.4);

    // Snap shadow camera to a 2-unit grid so shadows stay crisp & avoid constant frustum churn
    if (this.sunLight && !isSoftwareGl && this.renderer.shadowMap.enabled) {
      const snapX = Math.round(this.camTarget.x * 0.5) * 2;
      const snapZ = Math.round(this.camTarget.z * 0.5) * 2;
      if (snapX !== this.lastShadowSnapX || snapZ !== this.lastShadowSnapZ) {
        this.lastShadowSnapX = snapX;
        this.lastShadowSnapZ = snapZ;
        this.sunLight.position.set(snapX - 28, 66, snapZ + 36);
        this.sunLight.target.position.set(snapX, 0, snapZ);
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
  }

  private updateSimulation(dt: number, elapsed: number) {
    this.matchTime += dt;
    if (this.navStructuresDirty) {
      this.rebuildNavStructures();
    }
    this.animateAmbientProps(dt, elapsed);
    voiceEngine.tick(dt);

    if (this.announcement) {
      this.announcement.ttl -= dt;
      if (this.announcement.ttl <= 0) this.announcement = null;
    }

    // Match horn at 0:00 — spawn both river Bounty Runes & first creep wave!
    if (!this.preGameHornPlayed && this.matchTime >= 0) {
      this.preGameHornPlayed = true;
      this.waveTimer = CREEP_WAVE_INTERVAL;
      this.runeTimer = RUNE_SPAWN_INTERVAL;
      if (this.gameMode !== 'demo') {
        this.spawnRune(0, 'bounty');
        this.spawnRune(1, 'bounty');
        this.spawnCreepWave();
        this.showAnnouncement('БИТВА НАЧАЛАСЬ!', 'Руны богатства появились на реке · Следующая активная руна в 2:00', 'neutral', 3.6);
        this.emitSfx('horn', 0, 0, { global: true });
        voiceEngine.playAnnouncer('Битва началась! Руны богатства на реке!', 'neutral');
      }
    }

    // Tome of Knowledge restock (starts out of stock until 5:00, then +1 every 5 minutes)
    if (this.gameMode !== 'demo' && this.matchTime >= this.tomeNextRestockAt) {
      this.tomeStock += 1;
      this.tomeNextRestockAt += TOME_RESTOCK_INTERVAL;
      this.addFloat(RADIANT_FOUNTAIN.x, 3.0, RADIANT_FOUNTAIN.z, 'Tome of Knowledge в лавке!', '#c084fc', 13);
    }

    // Creep wave & rune spawners (on demand in Demo Hero unless auto-waves toggled on)
    if ((this.matchTime >= 0 && this.gameMode !== 'demo') || this.demoAutoWaves) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.waveTimer = CREEP_WAVE_INTERVAL;
        this.spawnCreepWave();
      }
      this.runeTimer -= dt;
      if (this.runeTimer <= 0) {
        this.runeTimer = RUNE_SPAWN_INTERVAL;
        // Every 2 minutes: spawn 1 active power rune on either top (0) or bottom (1),
        // and a Bounty Rune on the opposite river spawner.
        const powerSpot = Math.random() < 0.5 ? 0 : 1;
        this.spawnRune(powerSpot);
        this.spawnRune(1 - powerSpot, 'bounty');
      }
    }

    // Day/Night cycle (240s per phase; always day during pre-game)
    const phaseIndex = Math.floor(Math.max(0, this.matchTime) / DAY_NIGHT_DURATION);
    this.isNight = phaseIndex % 2 === 1;
    if (this.isNight !== this.lastAnnouncedNight) {
      this.lastAnnouncedNight = this.isNight;
      // Roshan migrates between the SE pit (day) and NW pit (night)
      this.relocateRoshanPit(this.isNight ? 0 : 1);
      this.showAnnouncement(
        this.isNight ? 'Nightfall' : 'Dawn Breaks',
        this.isNight ? 'Vision reduced · Roshan moves to NW pit' : 'Daylight restored · Roshan moves to SE pit',
        'neutral',
        3.5,
      );
    }
    if (
      !this.squadPhaseAnnounced &&
      this.matchTime >= 240 &&
      this.gameMode !== 'demo' &&
      this.gameMode !== 'duel'
    ) {
      this.squadPhaseAnnounced = true;
      this.showAnnouncement(
        '4:00 · КОМАНДНЫЙ ПУШ',
        'Отряды собираются вместе и идут ломать вышки!',
        'neutral',
        4.2,
      );
      this.emitSfx('horn', 0, 0, { global: true });
    }
    const nightLerp = this.isNight ? 1 : 0;
    const envOff = !this.scene.environment;
    if (this.hemiLight) {
      const targetHemi = this.isNight ? (envOff ? 0.54 : 0.42) : (envOff ? 0.84 : 0.68);
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, targetHemi, Math.min(1, dt * 1.4));
    }
    if (this.sunLight) {
      this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, this.isNight ? 0.78 : 1.48, Math.min(1, dt * 1.4));
      this.sunLight.color.lerp(this.isNight ? NIGHT_SUN_COLOR : DAY_SUN_COLOR, Math.min(1, dt * 1.4));
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this.isNight ? NIGHT_BG_COLOR : DAY_BG_COLOR, Math.min(1, dt * 1.2));
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(this.isNight ? NIGHT_FOG_COLOR : DAY_FOG_COLOR, Math.min(1, dt * 1.2));
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, 0.0028 + nightLerp * 0.0014, Math.min(1, dt * 1.2));
    }

    // Neutral jungle camps respawn timer (throttled to 0.5s), tree regrowth & Dota-style Fog of War
    this.neutralCampAccum += dt;
    if (this.neutralCampAccum >= 0.5) {
      this.updateNeutralCamps(this.neutralCampAccum);
      this.neutralCampAccum = 0;
    }
    this.updateTrees(dt);
    this.updateBroodWebs(dt);
    this.updateFogOfWar(dt);

    // Update team Glyph timers & per-hero courier respawns
    let towerTargetForPlayer: { tower: Entity; player: Entity } | null = null;
    for (const t of ['radiant', 'dire'] as Team[]) {
      if (this.glyphCooldownByTeam[t] > 0) this.glyphCooldownByTeam[t] = Math.max(0, this.glyphCooldownByTeam[t] - dt);
      if (this.glyphActiveByTeam[t] > 0) this.glyphActiveByTeam[t] = Math.max(0, this.glyphActiveByTeam[t] - dt);
    }
    for (const [heroId, rt] of this.courierRespawnByHero.entries()) {
      if (rt > 0) {
        const nextRt = rt - dt;
        if (nextRt <= 0) {
          this.courierRespawnByHero.set(heroId, 0);
          const owner = this.entities.get(heroId);
          if (owner && owner.kind === 'hero' && !owner.isIllusion) {
            this.spawnCourier(owner);
            if (owner.isPlayer) {
              const cKey = this.keybinds.courierDeliver === 'Backquote' ? '`' : this.keybinds.courierDeliver.replace(/^Key|^Digit/, '');
              this.showAnnouncement('Ваш курьер возродился', `Готов к доставке предметов (${cKey})`, owner.team as Team, 2.4);
            }
          }
        } else {
          this.courierRespawnByHero.set(heroId, nextRt);
        }
      }
    }

    // Rebuild per-tick caches: structures, heroes, creeps, vision sources & spatial hash grid
    this.hasMagneticFieldZone = this.zones.some((z) => z.kind === 'magnetic_field');
    this.aliveTowers.length = 0;
    this.aliveStructures.length = 0;
    this.aliveHeroes.length = 0;
    this.aliveCreepsRad.length = 0;
    this.aliveCreepsDir.length = 0;
    this.radVisionSources.length = 0;
    this.dirVisionSources.length = 0;
    this.radTrueSightSources.length = 0;
    this.dirTrueSightSources.length = 0;
    this.visCacheRad.clear();
    this.visCacheDir.clear();
    for (const bucket of this.spatialGrid.values()) bucket.length = 0;
    const cs = this.spatialCellSize;
    for (const ent of this.entities.values()) {
      if (!ent.alive) continue;
      if (ent.kind === 'tower') {
        this.aliveTowers.push(ent);
        this.aliveStructures.push(ent);
      } else if (ent.kind === 'barracks' || ent.kind === 'ancient') {
        this.aliveStructures.push(ent);
      } else if (ent.kind === 'hero' && !ent.isIllusion) {
        this.aliveHeroes.push(ent);
      } else if (ent.kind === 'creep') {
        if (ent.team === 'radiant') this.aliveCreepsRad.push(ent);
        else if (ent.team === 'dire') this.aliveCreepsDir.push(ent);
      }
      if (ent.team === 'radiant' || ent.team === 'dire') {
        if (ent.kind === 'ward' && ent.wardKind === 'sentry') {
          const ts = { x: ent.x, z: ent.z, rSq: SENTRY_TRUE_SIGHT * SENTRY_TRUE_SIGHT };
          if (ent.team === 'radiant') this.radTrueSightSources.push(ts);
          else this.dirTrueSightSources.push(ts);
        } else if (ent.kind === 'spiderling' && ent.necroKind === 'warrior' && (ent.necroLevel ?? 1) >= 3) {
          const ts = { x: ent.x, z: ent.z, rSq: 324 };
          if (ent.team === 'radiant') this.radTrueSightSources.push(ts);
          else this.dirTrueSightSources.push(ts);
        } else if (ent.kind === 'hero' && ent.inventory?.some((s) => s?.itemId === 'gem_of_true_sight')) {
          const ts = { x: ent.x, z: ent.z, rSq: 144 };
          if (ent.team === 'radiant') this.radTrueSightSources.push(ts);
          else this.dirTrueSightSources.push(ts);
        }
      }
      if ((ent.team === 'radiant' || ent.team === 'dire') && !(ent.kind === 'ward' && ent.wardKind !== 'observer')) {
        const vr =
          ent.kind === 'ward'
            ? OBSERVER_WARD_VISION
            : ent.kind === 'tower' || ent.kind === 'hero'
              ? 16
              : ent.kind === 'barracks' || ent.kind === 'ancient'
                ? 12.5
                : 11;
        const src = {
          x: ent.x,
          z: ent.z,
          rSq: vr * vr,
          elev: ent.kind === 'tower' || ent.kind === 'ancient' ? 2 : elevationTierAt(ent.x, ent.z),
          pit: ent.kind === 'hero' || ent.kind === 'creep' || ent.kind === 'spiderling' || ent.kind === 'ward'
            ? isInsideRoshanPit(ent.x, ent.z)
            : -1,
        };
        if (ent.team === 'radiant') this.radVisionSources.push(src);
        else this.dirVisionSources.push(src);
      }
      if (ent.kind !== 'ward') {
        const key = this.treeCellKey(Math.floor(ent.x / cs), Math.floor(ent.z / cs));
        let bucket = this.spatialGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.spatialGrid.set(key, bucket);
        }
        bucket.push(ent);
      }
      if ((ent.fortifiedTimer ?? 0) > 0) ent.fortifiedTimer = Math.max(0, ent.fortifiedTimer! - dt);
    }

    // Throttled backdoor protection check (every 0.25s instead of every frame)
    this.backdoorAccum += dt;
    const doBdCheck = this.backdoorAccum >= 0.25;
    const bdDt = doBdCheck ? this.backdoorAccum : 0;
    if (doBdCheck) this.backdoorAccum = 0;
    if (doBdCheck) {
      for (let i = 0; i < this.aliveStructures.length; i++) {
        const ent = this.aliveStructures[i];
        const isBdStruct = ent.kind === 'ancient' || ent.kind === 'barracks' || (ent.kind === 'tower' && (ent.tier ?? 1) >= 2);
        if (isBdStruct && (ent.team === 'radiant' || ent.team === 'dire')) {
          const enemyTeam: Team = ent.team === 'radiant' ? 'dire' : 'radiant';
          if (this.countAlliedCreepsNear(ent.x, ent.z, enemyTeam, BACKDOOR_RADIUS) > 0) {
            ent.lastEnemyCreepNearTime = this.matchTime;
          } else if (ent.hp < ent.maxHp && this.isBackdoorProtected(ent)) {
            ent.hp = Math.min(ent.maxHp, ent.hp + BACKDOOR_REGEN_PER_SEC * bdDt);
          }
        }
      }
    }

    // Throttled bot team Glyph defense check (every 0.5s instead of every bot tick)
    this.glyphCheckAccum += dt;
    if (this.glyphCheckAccum >= 0.5 && this.matchTime > 120) {
      this.glyphCheckAccum = 0;
      for (const bTeam of ['radiant', 'dire'] as Team[]) {
        if (this.glyphCooldownByTeam[bTeam] > 0) continue;
        const botOnTeam = this.aliveHeroes.find((hh) => hh.team === bTeam && !hh.isPlayer);
        if (!botOnTeam) continue;
        const enemyTeam: Team = bTeam === 'radiant' ? 'dire' : 'radiant';
        const threat = this.aliveTowers.some(
          (tw) =>
            tw.team === bTeam &&
            (tw.tier ?? 1) >= 2 &&
            tw.hp / tw.maxHp < 0.48 &&
            (this.countAlliedCreepsNear(tw.x, tw.z, enemyTeam, 14) > 0 ||
              this.countHeroesNear(tw.x, tw.z, enemyTeam, 14) > 0),
        );
        if (threat) this.activateGlyphForTeam(bTeam, botOnTeam);
      }
    }

    for (const ent of this.entities.values()) {
      if (ent.kind === 'hero') {
        this.updateHero(ent, dt, elapsed);
      } else if (ent.kind === 'creep') {
        this.updateCreep(ent, dt);
      } else if (ent.kind === 'spiderling') {
        this.updateSpiderling(ent, dt, elapsed);
      } else if (ent.kind === 'courier') {
        this.updateCourier(ent, dt, elapsed);
      } else if (ent.kind === 'neutral') {
        this.updateNeutral(ent, dt, elapsed);
      } else if (ent.kind === 'tower') {
        const hitPlayer = this.updateTower(ent, dt);
        if (hitPlayer) towerTargetForPlayer = { tower: ent, player: hitPlayer };
      } else if (ent.kind === 'ward') {
        this.updateWard(ent, dt, elapsed);
      }
    }
    this.updateDireWards(dt);

    // Render tower targeting beam warning when targeting player
    if (this.towerTargetLine) {
      if (towerTargetForPlayer) {
        const { tower, player } = towerTargetForPlayer;
        const pos = this.towerTargetLine.geometry.attributes.position as THREE.BufferAttribute;
        pos.setXYZ(0, tower.x, tower.y + 6.7 + towerHeightBoost(tower.tier), tower.z);
        pos.setXYZ(1, player.x, player.y + 1.4, player.z);
        pos.needsUpdate = true;
        this.towerTargetLine.visible = true;
      } else {
        this.towerTargetLine.visible = false;
      }
    }

    this.updateRunes();
    this.updateGroundItems(dt, this.matchTime);
    this.updateLotusPools(dt);
    this.updatePortals(dt);
    this.updateFountainDefense(dt);
    this.updateProjectiles(dt);
    this.updateZones(dt);
    this.updateParticles(dt);
    this.updateBeams(dt);
    this.updateFloats(dt);
  }

  private updateHero(h: Entity, dt: number, elapsed: number) {
    if ((h.buybackCooldown ?? 0) > 0) h.buybackCooldown = Math.max(0, h.buybackCooldown! - dt);
    if ((h.tossedTimer ?? 0) > 0) h.tossedTimer = Math.max(0, h.tossedTimer! - dt);
    if ((h.smokeTimer ?? 0) > 0) {
      h.smokeTimer = Math.max(0, h.smokeTimer! - dt);
      let broken = false;
      if (h.smokeTimer > 0) {
        h.smokeFxTimer = (h.smokeFxTimer ?? 0) - dt;
        if (h.smokeFxTimer <= 0) {
          h.smokeFxTimer = 0.12;
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.4 + Math.random() * 0.9;
          this.spawnTrailPuff(h.x + Math.cos(ang) * rad, h.y + 0.7 + Math.random() * 1.1, h.z + Math.sin(ang) * rad, 0x8b5cf6, 0.92);
          this.spawnTrailPuff(h.x - Math.cos(ang) * rad * 0.6, h.y + 1.0 + Math.random() * 0.8, h.z - Math.sin(ang) * rad * 0.6, 0xc4b5fd, 0.72);
        }
        for (const other of this.entities.values()) {
          if (!other.alive || other.team === h.team || other.team === 'neutral') continue;
          if (other.kind !== 'hero' && other.kind !== 'tower') continue;
          if (Math.hypot(other.x - h.x, other.z - h.z) <= SMOKE_BREAK_DIST) {
            broken = true;
            break;
          }
        }
      }
      if (broken || h.smokeTimer <= 0) {
        h.smokeTimer = 0;
        this.recalcHeroStats(h);
        if (broken && h.isPlayer) this.addFloat(h.x, h.y + 3.1, h.z, 'ДЫМ РАССЕЯЛСЯ!', '#cbd5e1', 12);
      }
    }
    // Tick Turn 5 buffs/debuffs (Blade Mail, Aether Kaya, Shiva slow, DesoYasha wound, Urn heal/burn, Savin's Offering aura)
    if ((h.bladeMailTimer ?? 0) > 0) h.bladeMailTimer = Math.max(0, h.bladeMailTimer! - dt);
    if ((h.aetherKayaTimer ?? 0) > 0) h.aetherKayaTimer = Math.max(0, h.aetherKayaTimer! - dt);
    if ((h.shivaSlowTimer ?? 0) > 0) h.shivaSlowTimer = Math.max(0, h.shivaSlowTimer! - dt);
    if ((h.woundTimer ?? 0) > 0) {
      h.woundTimer = Math.max(0, h.woundTimer! - dt);
      h.woundTick = (h.woundTick ?? 0.5) - dt;
      if (h.woundTick <= 0 && h.alive) {
        h.woundTick = 0.5;
        const src = h.woundSourceId ? (this.entities.get(h.woundSourceId) ?? null) : null;
        this.dealDamage(h, Math.max(1, Math.round(h.maxHp * 0.015 * 0.5)), src, 'magical', undefined, true);
      }
    }
    // Tick new classic items (Radiance Burn, Armlet/Sabatons drain, Witch Blade, Mage Slayer, Nullifier, Drum, Solar Crest)
    if ((h.witchBladeCd ?? 0) > 0) h.witchBladeCd = Math.max(0, h.witchBladeCd! - dt);
    if ((h.radianceBlindTimer ?? 0) > 0) h.radianceBlindTimer = Math.max(0, h.radianceBlindTimer! - dt);
    if ((h.witchPoisonTimer ?? 0) > 0) {
      h.witchPoisonTimer = Math.max(0, h.witchPoisonTimer! - dt);
      h.witchPoisonTick = (h.witchPoisonTick ?? 0.5) - dt;
      if (h.witchPoisonTick <= 0 && h.alive) {
        h.witchPoisonTick = 0.5;
        const src = h.witchPoisonSourceId ? (this.entities.get(h.witchPoisonSourceId) ?? null) : null;
        this.dealDamage(h, Math.max(1, Math.round((h.witchPoisonDmg ?? 15) * 0.5)), src, 'magical', undefined, true);
      }
    }
    if ((h.mageSlayerTimer ?? 0) > 0) {
      h.mageSlayerTimer = Math.max(0, h.mageSlayerTimer! - dt);
      h.mageSlayerTick = (h.mageSlayerTick ?? 0.5) - dt;
      if (h.mageSlayerTick <= 0 && h.alive) {
        h.mageSlayerTick = 0.5;
        const src = h.mageSlayerSourceId ? (this.entities.get(h.mageSlayerSourceId) ?? null) : null;
        this.dealDamage(h, 10, src, 'magical', undefined, true);
      }
    }
    if ((h.nullifyTimer ?? 0) > 0) {
      h.nullifyTimer = Math.max(0, h.nullifyTimer! - dt);
      h.nullifyTick = (h.nullifyTick ?? 1.0) - dt;
      if (h.nullifyTick <= 0 && h.alive) {
        h.nullifyTick = 1.0;
        this.purgePositiveBuffs(h);
        h.slowTimer = Math.max(h.slowTimer, 0.5);
        h.slowFactor = Math.min(h.slowFactor || 1, 0.2);
      }
    }
    if ((h.drumBuffTimer ?? 0) > 0) {
      h.drumBuffTimer = Math.max(0, h.drumBuffTimer! - dt);
      if (h.drumBuffTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.solarBuffTimer ?? 0) > 0) {
      h.solarBuffTimer = Math.max(0, h.solarBuffTimer! - dt);
      if (h.solarBuffTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.solarDebuffTimer ?? 0) > 0) {
      h.solarDebuffTimer = Math.max(0, h.solarDebuffTimer! - dt);
      if (h.solarDebuffTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.solarBarrierTimer ?? 0) > 0) {
      h.solarBarrierTimer = Math.max(0, h.solarBarrierTimer! - dt);
      if (h.solarBarrierTimer <= 0) h.solarBarrier = 0;
    }
    if (!h.radianceOff && h.alive && h.inventory?.some((s) => s?.itemId === 'radiance')) {
      h.radianceTick = (h.radianceTick ?? 0.5) - dt;
      if (h.radianceTick <= 0) {
        h.radianceTick = 0.5;
        for (const e of this.entities.values()) {
          if (!e.alive || e.team === h.team) continue;
          if (e.kind !== 'hero' && e.kind !== 'creep' && e.kind !== 'neutral') continue;
          if (Math.hypot(e.x - h.x, e.z - h.z) <= 7.0) {
            this.dealDamage(e, 30, h, 'magical', undefined, true);
            e.radianceBlindTimer = 0.85;
          }
        }
      }
    }
    if (h.armletActive && !h.inventory?.some((s) => s?.itemId === 'armlet')) {
      h.armletActive = false;
      this.recalcHeroStats(h);
    }
    if (h.sabatonsActive && !h.inventory?.some((s) => s?.itemId === 'sabatons_of_mordiggian')) {
      h.sabatonsActive = false;
      this.recalcHeroStats(h);
    }
    if (h.spikedActive && !h.inventory?.some((s) => s?.itemId === 'spiked_mordiggian')) {
      h.spikedActive = false;
      h.spikedCharge = 0;
      this.recalcHeroStats(h);
    }
    if ((h.stormMaskTimer ?? 0) > 0) {
      h.stormMaskTimer = Math.max(0, h.stormMaskTimer! - dt);
      if (h.stormMaskTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.stormShieldTimer ?? 0) > 0) {
      h.stormShieldTimer = Math.max(0, h.stormShieldTimer! - dt);
      if (h.stormShieldTimer <= 0) h.stormShield = 0;
    }
    if ((h.wardenShieldTimer ?? 0) > 0) {
      h.wardenShieldTimer = Math.max(0, h.wardenShieldTimer! - dt);
      if (h.wardenShieldTimer <= 0) h.wardenShield = 0;
    }
    if ((h.reaperFrenzyTimer ?? 0) > 0) {
      h.reaperFrenzyTimer = Math.max(0, h.reaperFrenzyTimer! - dt);
      if (h.reaperFrenzyTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.armletActive || h.sabatonsActive || h.spikedActive) && h.alive) {
      h.armletDrainTick = (h.armletDrainTick ?? 0.25) - dt;
      if (h.armletDrainTick <= 0) {
        h.armletDrainTick = 0.25;
        const drain = (h.sabatonsActive || h.spikedActive ? 38 : 40) * 0.25;
        const prevHp = h.hp;
        h.hp = Math.max(1, h.hp - drain);
        if (h.spikedActive) {
          h.spikedCharge = Math.min(450, (h.spikedCharge ?? 0) + Math.max(0, prevHp - h.hp));
        }
      }
    }
    if ((h.urnHealTimer ?? 0) > 0) {
      h.urnHealTimer = Math.max(0, h.urnHealTimer! - dt);
      h.urnTick = (h.urnTick ?? 0.5) - dt;
      if (h.urnTick <= 0 && h.alive) {
        h.urnTick = 0.5;
        h.hp = Math.min(h.maxHp, h.hp + 20);
      }
    }
    if ((h.urnDmgTimer ?? 0) > 0) {
      h.urnDmgTimer = Math.max(0, h.urnDmgTimer! - dt);
      h.urnTick = (h.urnTick ?? 0.5) - dt;
      if (h.urnTick <= 0 && h.alive) {
        h.urnTick = 0.5;
        const src = h.urnSourceId ? (this.entities.get(h.urnSourceId) ?? null) : null;
        this.dealDamage(h, 12.5, src, 'pure', undefined, true);
      }
    }
    if ((h.huntersHornHealTimer ?? 0) > 0) {
      h.huntersHornHealTimer = Math.max(0, h.huntersHornHealTimer! - dt);
      h.huntersHornTick = (h.huntersHornTick ?? 0.5) - dt;
      if (h.huntersHornTick <= 0 && h.alive) {
        h.huntersHornTick = 0.5;
        h.hp = Math.min(h.maxHp, h.hp + 20);
      }
    }
    if ((h.huntersHornTimer ?? 0) > 0) {
      h.huntersHornTimer = Math.max(0, h.huntersHornTimer! - dt);
      h.huntersHornTick = (h.huntersHornTick ?? 0.5) - dt;
      if (h.huntersHornTick <= 0 && h.alive) {
        h.huntersHornTick = 0.5;
        const src = h.huntersHornSourceId ? (this.entities.get(h.huntersHornSourceId) ?? null) : null;
        this.dealDamage(h, 14, src, 'pure', undefined, true);
      }
    }
    if ((h.darkUrnHealTimer ?? 0) > 0) {
      h.darkUrnHealTimer = Math.max(0, h.darkUrnHealTimer! - dt);
      h.darkUrnTick = (h.darkUrnTick ?? 0.5) - dt;
      if (h.darkUrnTick <= 0 && h.alive) {
        h.darkUrnTick = 0.5;
        h.hp = Math.min(h.maxHp, h.hp + (h.darkUrnHealRate ?? 40) * 0.5);
      }
    }
    if ((h.darkUrnDmgTimer ?? 0) > 0) {
      h.darkUrnDmgTimer = Math.max(0, h.darkUrnDmgTimer! - dt);
      h.darkUrnTick = (h.darkUrnTick ?? 0.5) - dt;
      if (h.darkUrnTick <= 0 && h.alive) {
        h.darkUrnTick = 0.5;
        const src = h.darkUrnSourceId ? (this.entities.get(h.darkUrnSourceId) ?? null) : null;
        this.dealDamage(h, (h.darkUrnDps ?? 35) * 0.5, src, 'magical', undefined, true);
      }
    }
    if (!h.isIllusion && h.alive) {
      let savinNear = false;
      let reaperNear = false;
      let pathfinderNear = false;
      for (const ally of this.entities.values()) {
        if (!ally.alive || ally.kind !== 'hero' || ally.isIllusion || ally.team !== h.team) continue;
        if (Math.hypot(ally.x - h.x, ally.z - h.z) > 18.0) continue;
        if (ally.inventory?.some((s) => s?.itemId === 'reapers_talon')) {
          savinNear = true;
          reaperNear = true;
        } else if (ally.inventory?.some((s) => s?.itemId === 'savins_offering')) {
          savinNear = true;
        }
        if (ally.inventory?.some((s) => s?.itemId === 'pathfinder_boots')) {
          pathfinderNear = true;
        }
      }
      if (
        savinNear !== Boolean(h.hasSavinAura) ||
        reaperNear !== Boolean(h.hasReaperAura) ||
        pathfinderNear !== Boolean(h.hasPathfinderAura)
      ) {
        h.hasSavinAura = savinNear;
        h.hasReaperAura = reaperNear;
        h.hasPathfinderAura = pathfinderNear;
        this.recalcHeroStats(h);
      }
      if (h.inventory?.some((s) => s?.itemId === 'pathfinder_boots')) {
        for (const cr of this.entities.values()) {
          if (!cr.alive || cr.kind !== 'creep' || cr.team !== h.team) continue;
          if (Math.hypot(cr.x - h.x, cr.z - h.z) <= 18.0) {
            cr.armorBuff = Math.max(cr.armorBuff ?? 0, 3);
            cr.armorBuffTimer = Math.max(cr.armorBuffTimer ?? 0, 0.8);
          }
        }
      }
    }
    if (h.tossAir) {
      const ta = h.tossAir;
      ta.elapsed += dt;
      const t = Math.min(1, ta.elapsed / ta.duration);
      const nx = THREE.MathUtils.lerp(ta.startX, ta.endX, t);
      const nz = THREE.MathUtils.lerp(ta.startZ, ta.endZ, t);
      const baseY = groundHeightAt(nx, nz);
      h.x = nx;
      h.z = nz;
      h.y = baseY + Math.sin(t * Math.PI) * ta.peakH;
      h.model.root.position.set(h.x, h.y, h.z);
      if (t >= 1) {
        h.tossAir = null;
        h.y = baseY;
        const caster = this.entities.get(ta.casterId) ?? null;
        if (caster) {
          const victims = this.findEnemiesInRadius(ta.endX, ta.endZ, ta.radius, caster.team);
          for (const v of victims) {
            const isBldg = v.kind === 'tower' || v.kind === 'barracks' || v.kind === 'ancient';
            if (!isBldg && (v.magicBreakerTimer ?? 0) <= 0) v.stunTimer = Math.max(v.stunTimer, 0.9);
            this.dealDamage(v, Math.round(ta.impactDmg * (isBldg ? 1.35 : 1.0)), caster, 'magical', ta.abDef, true);
          }
        }
        this.spawnShockwaveDome(ta.endX, ta.endZ, ta.radius, 0x84cc16, 0.58);
        this.spawnRingFx(ta.endX, ta.endZ, ta.radius, 0xd6d3d1, 0.68);
        this.spawnBurst(ta.endX, baseY + 1.2, ta.endZ, 0xa8a29e, 26, 11);
        this.screenShake = Math.max(this.screenShake, 0.28);
        this.emitSfx('impact', ta.endX, ta.endZ, { intensity: 1.3 });
      }
      return;
    }

    // Tick Broodmother timers & web zone presence
    if ((h.broodHungerTimer ?? 0) > 0) {
      h.broodHungerTimer = Math.max(0, h.broodHungerTimer! - dt);
      if (h.broodHungerTimer === 0) this.recalcHeroStats(h);
    }
    if ((h.broodBiteSlowTimer ?? 0) > 0) {
      h.broodBiteSlowTimer = Math.max(0, h.broodBiteSlowTimer! - dt);
      if (h.broodBiteSlowTimer === 0) h.broodBiteMissChance = 0;
    }
    if ((h.spawnSpiderDebuffTimer ?? 0) > 0) {
      h.spawnSpiderDebuffTimer = Math.max(0, h.spawnSpiderDebuffTimer! - dt);
    }
    if (h.classId === 'broodmother' && !h.isIllusion) {
      const nowInWeb = this.webZones.some(
        (wz) => wz.ownerId === h.id && Math.hypot(h.x - wz.x, h.z - wz.z) <= wz.radius,
      );
      if (nowInWeb !== Boolean(h.inWeb)) {
        h.inWeb = nowInWeb;
        this.recalcHeroStats(h);
      }
    }

    // Fast autonomous loop for Phantasm / Mirror Image illusions & full-skill Tempest Double
    if (h.isIllusion) {
      h.illusionTimer = (h.illusionTimer ?? 0) - dt;
      if (!h.alive || h.illusionTimer <= 0) {
        this.selectedUnitIds.delete(h.id);
        this.spawnBurst(h.x, h.y + 1.2, h.z, h.illTint ?? 0x22d3ee, 10, 5.5);
        this.scene.remove(h.model.root);
        this.entities.delete(h.id);
        return;
      }
      if (h.stunTimer > 0) h.stunTimer = Math.max(0, h.stunTimer - dt);
      if (h.rootTimer > 0) h.rootTimer = Math.max(0, h.rootTimer - dt);
      if (h.slowTimer > 0) {
        h.slowTimer = Math.max(0, h.slowTimer - dt);
        if (h.slowTimer === 0) h.slowFactor = 1;
      }
      if (h.attackTimer > 0) h.attackTimer = Math.max(0, h.attackTimer - dt);
      if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt);
      if (h.armorDebuffTimer && h.armorDebuffTimer > 0) {
        h.armorDebuffTimer = Math.max(0, h.armorDebuffTimer - dt);
        if (h.armorDebuffTimer === 0) h.armorDebuff = 0;
      }

      // Tempest Double acts as a true clone hero: regen HP/MP, tick skill & item CDs, process casts, and auto-cast Q/W/E
      if (h.isTempestDouble) {
        const cycMult = h.vitalCycloneSelf && (h.cycloneTimer ?? 0) > 0 ? 4 : 1;
        if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + (h.hpRegen ?? 2) * cycMult * dt);
        if ((h.mana ?? 0) < (h.maxMana ?? 200)) {
          h.mana = Math.min(h.maxMana ?? 200, (h.mana ?? 0) + (h.manaRegen ?? 1.8) * cycMult * dt);
        }
        if (h.abilityCooldowns) {
          for (let i = 0; i < 4; i++) {
            if (h.abilityCooldowns[i] > 0) h.abilityCooldowns[i] = Math.max(0, h.abilityCooldowns[i] - dt);
          }
        }
        if (h.itemCooldowns) {
          for (const key of Object.keys(h.itemCooldowns)) {
            const next = Math.max(0, h.itemCooldowns[key] - dt);
            if (next <= 0) delete h.itemCooldowns[key];
            else h.itemCooldowns[key] = next;
          }
        }
        if (h.inventory) {
          for (const slot of h.inventory) {
            if (!slot) continue;
            slot.cooldownLeft = this.getGlobalItemCooldown(h, slot.itemId);
          }
        }
        if ((h.silencedTimer ?? 0) > 0) h.silencedTimer = Math.max(0, h.silencedTimer! - dt);
        if ((h.hexTimer ?? 0) > 0) h.hexTimer = Math.max(0, h.hexTimer! - dt);
        if ((h.etherealTimer ?? 0) > 0) h.etherealTimer = Math.max(0, h.etherealTimer! - dt);
        if ((h.magicBreakerTimer ?? 0) > 0) h.magicBreakerTimer = Math.max(0, h.magicBreakerTimer! - dt);
        if ((h.blindTimer ?? 0) > 0) h.blindTimer = Math.max(0, h.blindTimer! - dt);
        if ((h.disarmTimer ?? 0) > 0) h.disarmTimer = Math.max(0, h.disarmTimer! - dt);
        if ((h.atkSpeedBuffTimer ?? 0) > 0) h.atkSpeedBuffTimer = Math.max(0, h.atkSpeedBuffTimer! - dt);
        if ((h.damageBuffTimer ?? 0) > 0) h.damageBuffTimer = Math.max(0, h.damageBuffTimer! - dt);
        if ((h.hasteTimer ?? 0) > 0) h.hasteTimer = Math.max(0, h.hasteTimer! - dt);
        if ((h.phaseTimer ?? 0) > 0) {
          h.phaseTimer = Math.max(0, h.phaseTimer! - dt);
          if (h.phaseTimer <= 0) this.recalcHeroStats(h);
        }
        if ((h.shieldTimer ?? 0) > 0) {
          h.shieldTimer! -= dt;
          if (h.shieldTimer! <= 0) h.shield = 0;
        }
        if (h.model.shieldDome) {
          h.model.shieldDome.visible = (h.shield ?? 0) > 0 || (h.magicBreakerTimer ?? 0) > 0;
        }

        // Complete queued walk-to-range casts
        if (h.pendingMoveCast && h.stunTimer <= 0 && (h.hexTimer ?? 0) <= 0) {
          const pmc = h.pendingMoveCast;
          let tx = pmc.targetPt.x;
          let tz = pmc.targetPt.z;
          if (pmc.targetId) {
            const locked = this.entities.get(pmc.targetId);
            if (!locked || !locked.alive) {
              h.pendingMoveCast = null;
            } else {
              tx = locked.x;
              tz = locked.z;
              pmc.targetPt = { x: tx, z: tz };
              h.moveDest = { x: tx, z: tz };
            }
          }
          if (h.pendingMoveCast && Math.hypot(tx - h.x, tz - h.z) <= pmc.range - 0.1) {
            h.pendingMoveCast = null;
            h.moveDest = null;
            if (pmc.kind === 'ability') {
              this.castAbility(h, pmc.idx, { x: tx, z: tz }, false, pmc.targetId);
            } else {
              this.executeActiveItem(h, pmc.idx, { x: tx, z: tz });
            }
          }
        }

        // Complete cast-point wind-up animations (Flux 0.2s, Magnetic Field 0.15s, Spark Wraith 0.15s)
        if (h.pendingCast) {
          if (h.stunTimer > 0 || (h.hexTimer ?? 0) > 0 || (h.silencedTimer ?? 0) > 0) {
            h.pendingCast = null;
          } else {
            const pc = h.pendingCast;
            if (pc.targetId) {
              const locked = this.entities.get(pc.targetId);
              if (locked && locked.alive) {
                pc.targetPt = { x: locked.x, z: locked.z };
                const dxT = locked.x - h.x;
                const dzT = locked.z - h.z;
                if (Math.hypot(dxT, dzT) > 0.05) h.rotation = Math.atan2(dxT, dzT);
              }
            }
            pc.timer -= dt;
            h.vx = 0;
            h.vz = 0;
            if (pc.timer <= 0) {
              h.pendingCast = null;
              this.castAbility(h, pc.idx, pc.targetPt, true, pc.targetId);
            }
            this.resolveSoftCollisions(h);
            this.syncModelTransform(h, dt, elapsed);
            return;
          }
        }
      }

      const owner = h.ownerId ? this.entities.get(h.ownerId) : undefined;
      if (h.stunTimer <= 0) {
        const spd = h.moveSpeed * (h.slowTimer > 0 ? h.slowFactor : 1);
        let tgt = h.targetId ? this.entities.get(h.targetId) : undefined;
        if (!tgt || !tgt.alive || tgt.team === h.team || this.isUntargetableByUnits(tgt)) {
          h.targetId = null;
          tgt = undefined;
        }
        if (!tgt && h.moveDest && h.rootTimer <= 0) {
          const dm = Math.hypot(h.moveDest.x - h.x, h.moveDest.z - h.z);
          if (dm < 0.7) {
            h.moveDest = null;
            h.vx = 0;
            h.vz = 0;
          } else {
            this.stepToward(h, h.moveDest.x, h.moveDest.z, spd, dt);
          }
        } else {
          if (!tgt) {
            tgt = owner?.targetId ? this.entities.get(owner.targetId) : undefined;
            if (!tgt || !tgt.alive || tgt.team === h.team || this.isUntargetableByUnits(tgt)) {
              tgt = this.findNearestEnemy(h.x, h.z, h.team, 16.0, false) ?? undefined;
            }
            if (tgt) h.targetId = tgt.id;
          }
          // Autonomous Tempest Double skill casting: Flux (Q), Spark Wraith (E), Magnetic Field (W)
          const canAutoCast =
            Boolean(h.isTempestDouble) &&
            Boolean(h.classId) &&
            !h.pendingCast &&
            !h.pendingMoveCast &&
            (h.silencedTimer ?? 0) <= 0 &&
            (h.hexTimer ?? 0) <= 0 &&
            Boolean(tgt) &&
            tgt!.kind === 'hero' &&
            // When player is explicitly piloting the Double alone, let the player decide casts!
            !(owner?.isPlayer && this.selectedUnitIds.has(h.id) && !this.selectedUnitIds.has(owner.id));
          if (canAutoCast && tgt && h.classId) {
            const abCfg = HERO_CLASSES[h.classId].abilities;
            const dTgt = Math.hypot(tgt.x - h.x, tgt.z - h.z);
            const effCastOrder = [0, 2, 1]; // Flux -> Spark Wraith -> Magnetic Field
            for (const sIdx of effCastOrder) {
              const sAb = abCfg[sIdx];
              if (!sAb || sAb.isPassive) continue;
              const sLvl = h.abilityLevels?.[sIdx] ?? 0;
              if (sLvl <= 0) continue;
              if ((h.abilityCooldowns?.[sIdx] ?? 0) > 0) continue;
              if ((h.mana ?? 0) < sAb.manaCost) continue;
              if (sAb.id === 'flux' && dTgt <= sAb.range + 0.5) {
                this.castAbility(h, sIdx, { x: tgt.x, z: tgt.z }, false, tgt.id);
                break;
              }
              if (sAb.id === 'spark_wraith' && dTgt <= sAb.range + 0.5) {
                const leadX = tgt.x + tgt.vx * 0.45;
                const leadZ = tgt.z + tgt.vz * 0.45;
                this.castAbility(h, sIdx, { x: leadX, z: leadZ });
                break;
              }
              if (sAb.id === 'magnetic_field' && dTgt <= 16.5) {
                this.castAbility(h, sIdx, { x: h.x, z: h.z });
                break;
              }
            }
          }
          if (tgt) {
            const dist = Math.hypot(tgt.x - h.x, tgt.z - h.z);
            if (dist <= h.attackRange + tgt.radius) {
              h.rotation = Math.atan2(tgt.x - h.x, tgt.z - h.z);
              h.vx = 0;
              h.vz = 0;
              if (h.attackTimer <= 0) this.performBasicAttack(h, tgt);
            } else if (h.rootTimer <= 0) {
              this.stepToward(h, tgt.x, tgt.z, spd, dt);
            }
          } else if (owner && owner.alive && h.rootTimer <= 0) {
            const dOwner = Math.hypot(owner.x - h.x, owner.z - h.z);
            if (dOwner > 3.6) this.stepToward(h, owner.x, owner.z, spd, dt);
            else { h.vx = 0; h.vz = 0; }
          } else {
            h.vx = 0; h.vz = 0;
          }
        }
      } else {
        h.vx = 0; h.vz = 0;
      }
      this.resolveSoftCollisions(h);
      this.syncModelTransform(h, dt, elapsed);
      return;
    }

    // Passive gold (2x in Turbo mode)
    h.gold = (h.gold ?? 0) + PASSIVE_GOLD_PER_SEC * (this.gameMode === 'turbo' ? 2 : 1) * dt;

    if (!h.alive) {
      h.respawnTimer = (h.respawnTimer ?? 5) - dt;
      // Smart late-game bot buyback when allied base (T3/Ancient) is under siege
      if (
        !h.isPlayer &&
        !h.isRemotePlayer &&
        !h.isIllusion &&
        this.gameMode !== 'demo' &&
        this.matchTime >= 180 &&
        h.respawnTimer > 10 &&
        (h.buybackCooldown ?? 0) <= 0
      ) {
        const basePos = h.team === 'radiant' ? RADIANT_ANCIENT_POS : DIRE_ANCIENT_POS;
        const eTeam: Team = h.team === 'radiant' ? 'dire' : 'radiant';
        const baseThreatened =
          this.countHeroesNear(basePos.x, basePos.z, eTeam, 36) >= 1 &&
          this.aliveTowers.some((tw) => tw.team === h.team && (tw.tier ?? 1) >= 3 && tw.hp < tw.maxHp * 0.72);
        if (baseThreatened) {
          const bbCost = calcBuybackCost(h.level ?? 1, this.matchTime, this.calcHeroNetWorth(h));
          if ((h.gold ?? 0) >= bbCost) {
            this.buybackForEntity(h, true);
          }
        }
      }
      if (h.respawnTimer <= 0) {
        const sp = h.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
        h.x = sp.x + (Math.random() - 0.5) * 3;
        h.z = sp.z + (Math.random() - 0.5) * 3;
        h.y = groundHeightAt(h.x, h.z);
        h.hp = h.maxHp;
        h.mana = h.maxMana ?? 200;
        h.alive = true;
        h.stunTimer = 0;
        h.rootTimer = 0;
        h.slowTimer = 0;
        h.salveTimer = 0;
        h.klyarikTimer = 0;
        h.bottleRegenTimer = 0;
        h.magicBreakerTimer = 0;
        h.etherealTimer = 0;
        h.hexTimer = 0;
        h.blindTimer = 0;
        h.silencedTimer = 0;
        h.soulEaterTimer = 0;
        h.soulEaterBonusMana = 0;
        h.armorDebuff = 0;
        h.armorDebuffTimer = 0;
        h.armorBuff = 0;
        h.armorBuffTimer = 0;
        h.guardianAngelTimer = 0;
        h.momTimer = 0;
        h.satanicTimer = 0;
        h.staticChargeTimer = 0;
        h.blurTimer = 0;
        h.focusFireTimer = 0;
        h.precisionAuraTimer = 0;
        h.precisionBonusDmg = 0;
        h.invulnTimer = 0;
        h.disarmTimer = 0;
        h.dotTimer = 0;
        h.dotTick = 0;
        h.dotDps = 0;
        h.dotSourceId = undefined;
        h.omnislashHits = 0;
        h.omnislashTimer = 0;
        h.omnislashDmg = 0;
        h.rearmTimer = 0;
        h.tpTimer = 0;
        h.tpDest = null;
        h.pendingCast = null;
        h.fearTimer = 0;
        h.fearOriginX = undefined;
        h.fearOriginZ = undefined;
        h.stormOverloadReady = false;
        h.stormZip = null;
        h.emberFlameGuardTimer = 0;
        h.emberFlameGuardShield = 0;
        h.emberSleight = null;
        h.emberRemnantDash = null;
        h.esRollingBoulder = null;
        h.magnetizeTimer = 0;
        h.magnetizeSourceId = undefined;
        h.enchantRemnantTimer = 0;
        h.enchantRemnantZoneId = undefined;
        h.bloodlustTimer = 0;
        h.ghostShroudTimer = 0;
        h.necroSadistTimer = 0;
        h.sdDisruptTimer = 0;
        h.sdPoisonStacks = 0;
        h.sdPoisonTimer = 0;
        h.sdPurgeTimer = 0;
        h.fluxTimer = 0;
        h.fluxScepter = false;
        h.fluxMuted = false;
        h.spikedActive = false;
        h.spikedCharge = 0;
        h.stormMaskTimer = 0;
        h.stormShield = 0;
        h.stormShieldTimer = 0;
        h.wardenShield = 0;
        h.wardenShieldTimer = 0;
        h.reaperFrenzyTimer = 0;
        h.huntersHornTimer = 0;
        h.huntersHornHealTimer = 0;
        h.huntersHornSourceId = undefined;
        h.darkUrnDmgTimer = 0;
        h.darkUrnHealTimer = 0;
        h.darkUrnSourceId = undefined;
        h.vitalCycloneSelf = false;
        h.inMagneticField = false;
        h.lastScytheCasterId = undefined;
        h.model.root.scale.setScalar(h.modelScale ?? 1);
        h.model.root.visible = true;
        if (h.model.shieldDome) h.model.shieldDome.visible = false;
        if (h.isPlayer && this.camLocked) {
          this.camDesiredTarget.set(h.x, 0, h.z);
        }
      }
      return;
    }

    // Cooldowns & buffs
    for (let i = 0; i < 4; i++) {
      if (h.abilityCooldowns![i] > 0) h.abilityCooldowns![i] = Math.max(0, h.abilityCooldowns![i] - dt);
    }
    if ((h.subCdD ?? 0) > 0) h.subCdD = Math.max(0, h.subCdD! - dt);
    if ((h.subCdF ?? 0) > 0) h.subCdF = Math.max(0, h.subCdF! - dt);
    if ((h.sfRazeTimer ?? 0) > 0) {
      h.sfRazeTimer = Math.max(0, h.sfRazeTimer! - dt);
      if (h.sfRazeTimer === 0) h.sfRazeStacks = 0;
    }
    const isDemoFreeHero = this.gameMode === 'demo' && this.demoFreeSpells && h.isPlayer;
    if (isDemoFreeHero) {
      h.subCdD = 0;
      h.subCdF = 0;
    }
    if ((h.skadiTimer ?? 0) > 0) h.skadiTimer = Math.max(0, h.skadiTimer! - dt);
    // Broodmother Spin Web passive charge recharge
    if (h.classId === 'broodmother' && (h.abilityLevels?.[1] ?? 0) > 0) {
      const maxCh = this.maxWebChargesForLevel(h.abilityLevels![1]);
      h.webMaxCharges = maxCh;
      const chargeCd = 20 * (1 - (h.cooldownReduction ?? 0));
      h.webChargeCooldown = chargeCd;
      if (h.webCharges === undefined) h.webCharges = maxCh;
      if (isDemoFreeHero) {
        h.webCharges = maxCh;
        h.webChargeTimer = 0;
      } else if (h.webCharges < maxCh) {
        if ((h.webChargeTimer ?? 0) <= 0) h.webChargeTimer = chargeCd;
        h.webChargeTimer = Math.max(0, h.webChargeTimer! - dt);
        if (h.webChargeTimer <= 0) {
          h.webCharges = Math.min(maxCh, h.webCharges + 1);
          h.webChargeTimer = h.webCharges < maxCh ? chargeCd : 0;
        }
      } else {
        h.webChargeTimer = 0;
      }
    }
    // Ember Spirit Fire Remnant charge recharge (max 3, Scepter: 5; 30s * (1-cdr))
    if (h.classId === 'ember_spirit' && (h.abilityLevels?.[3] ?? 0) > 0) {
      const maxCh = h.hasScepter ? 5 : 3;
      h.emberRemnantMaxCharges = maxCh;
      const chargeCd = 30 * (1 - (h.cooldownReduction ?? 0));
      if (h.emberRemnantCharges === undefined) h.emberRemnantCharges = maxCh;
      if (isDemoFreeHero) {
        h.emberRemnantCharges = maxCh;
        h.emberRemnantTimer = 0;
      } else if (h.emberRemnantCharges < maxCh) {
        if ((h.emberRemnantTimer ?? 0) <= 0) h.emberRemnantTimer = chargeCd;
        h.emberRemnantTimer = Math.max(0, h.emberRemnantTimer! - dt);
        if (h.emberRemnantTimer <= 0) {
          h.emberRemnantCharges = Math.min(maxCh, h.emberRemnantCharges + 1);
          h.emberRemnantTimer = h.emberRemnantCharges < maxCh ? chargeCd : 0;
        }
      } else {
        h.emberRemnantTimer = 0;
      }
    }
    // Earth Spirit Stone Remnant charges (max 6, 20s * (1-cdr))
    if (h.classId === 'earth_spirit') {
      const maxCh = 6;
      const chargeCd = 20 * (1 - (h.cooldownReduction ?? 0));
      if (h.stoneRemnantCharges === undefined) h.stoneRemnantCharges = maxCh;
      if (isDemoFreeHero) {
        h.stoneRemnantCharges = maxCh;
        h.stoneRemnantTimer = 0;
      } else if (h.stoneRemnantCharges < maxCh) {
        if ((h.stoneRemnantTimer ?? 0) <= 0) h.stoneRemnantTimer = chargeCd;
        h.stoneRemnantTimer = Math.max(0, h.stoneRemnantTimer! - dt);
        if (h.stoneRemnantTimer <= 0) {
          h.stoneRemnantCharges = Math.min(maxCh, h.stoneRemnantCharges + 1);
          h.stoneRemnantTimer = h.stoneRemnantCharges < maxCh ? chargeCd : 0;
        }
      } else {
        h.stoneRemnantTimer = 0;
      }
    }
    // Earth Spirit Scepter: Enchant Remnant expiry burst
    if ((h.enchantRemnantTimer ?? 0) > 0) {
      h.enchantRemnantTimer = Math.max(0, h.enchantRemnantTimer! - dt);
      h.invulnTimer = Math.max(h.invulnTimer ?? 0, 0.12);
      h.stunTimer = Math.max(h.stunTimer, 0.12);
      const rz = this.zones.find((z) => z.id === h.enchantRemnantZoneId);
      if (rz) {
        h.x = rz.x;
        h.z = rz.z;
        h.y = groundHeightAt(h.x, h.z);
      }
      if (h.enchantRemnantTimer <= 0) {
        const src = h.enchantRemnantSourceId ? (this.entities.get(h.enchantRemnantSourceId) ?? null) : null;
        h.model.root.visible = true;
        h.invulnTimer = 0;
        h.stunTimer = 0;
        h.enchantRemnantSourceId = undefined;
        if (rz) rz.timer = rz.duration;
        h.enchantRemnantZoneId = undefined;
        this.spawnShockwaveDome(h.x, h.z, 7.0, 0x34d399, 0.55);
        this.spawnBurst(h.x, h.y + 1.4, h.z, 0xfde047, 20, 8.5);
        if (src) this.applyAoEDamage(src, h.x, h.z, 7.0, 250, 0, 0, 'magical', undefined);
      }
    }
    // Magnetize debuff tick + remnant chain detonation
    if ((h.magnetizeTimer ?? 0) > 0) {
      h.magnetizeTimer = Math.max(0, h.magnetizeTimer! - dt);
      h.magnetizeTick = (h.magnetizeTick ?? 0.5) - dt;
      if (h.magnetizeTick <= 0 && h.alive) {
        h.magnetizeTick = 0.5;
        const src = h.magnetizeSourceId ? (this.entities.get(h.magnetizeSourceId) ?? null) : null;
        this.dealDamage(h, (h.magnetizeDps ?? 40) * 0.5, src, 'magical', undefined, true);
        if (src) {
          const nearRem = this.findNearestStoneRemnant(src.team, h.x, h.z, 7.5);
          if (nearRem && !nearRem.triggered) {
            nearRem.triggered = true;
            nearRem.timer = nearRem.duration;
            this.spawnShockwaveDome(nearRem.x, nearRem.z, 10.5, 0x34d399, 0.55);
            this.spawnBurst(nearRem.x, groundHeightAt(nearRem.x, nearRem.z) + 1.4, nearRem.z, 0x6ee7b7, 22, 9.5);
            this.emitSfx('impact', nearRem.x, nearRem.z, { intensity: 1.0 });
            for (const other of this.findEnemiesInRadius(nearRem.x, nearRem.z, 10.5, src.team)) {
              if (other.kind === 'tower' || other.kind === 'barracks' || other.kind === 'ancient' || other.kind === 'ward') continue;
              if ((other.magicBreakerTimer ?? 0) > 0) continue;
              other.magnetizeTimer = 6.0;
              other.magnetizeDps = h.magnetizeDps ?? 40;
              other.magnetizeSourceId = src.id;
              other.magnetizeTick = 0.5;
            }
          }
        }
      }
    }
    // Ember Spirit Flame Guard AoE burn aura
    if ((h.emberFlameGuardTimer ?? 0) > 0) {
      h.emberFlameGuardTimer = Math.max(0, h.emberFlameGuardTimer! - dt);
      h.emberFlameGuardTick = (h.emberFlameGuardTick ?? 0.5) - dt;
      if (h.emberFlameGuardTick <= 0) {
        h.emberFlameGuardTick = 0.5;
        const burnDmg = (h.emberFlameGuardDmg ?? 40) * 0.5;
        for (const e of this.findEnemiesInRadius(h.x, h.z, 5.8, h.team)) {
          if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
          this.dealDamage(e, burnDmg, h, 'magical', undefined, true);
        }
        this.spawnRingFx(h.x, h.z, 5.6, 0xf97316, 0.25);
      }
      if (h.emberFlameGuardTimer <= 0) {
        h.emberFlameGuardShield = 0;
      }
    }
    // Ember Spirit Aghanim's Scepter: permanent mini-burn aura around hero
    if (h.classId === 'ember_spirit' && h.hasScepter && h.alive) {
      h.emberScepterBurnTick = (h.emberScepterBurnTick ?? 0.5) - dt;
      if (h.emberScepterBurnTick <= 0) {
        h.emberScepterBurnTick = 0.5;
        const miniBurnDmg = 12; // 24 magical DPS permanent aura
        for (const e of this.findEnemiesInRadius(h.x, h.z, 4.6, h.team)) {
          if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
          this.dealDamage(e, miniBurnDmg, h, 'magical', undefined, true);
        }
        this.spawnRingFx(h.x, h.z, 4.4, 0xfb923c, 0.28);
      }
    }
    // Ogre Magi Bloodlust expiry
    if ((h.bloodlustTimer ?? 0) > 0) {
      h.bloodlustTimer = Math.max(0, h.bloodlustTimer! - dt);
      if (h.bloodlustTimer === 0) this.recalcHeroStats(h);
    }
    // Necrophos Ghost Shroud aura slow (25% nearby enemies)
    if ((h.ghostShroudTimer ?? 0) > 0) {
      h.ghostShroudTimer = Math.max(0, h.ghostShroudTimer! - dt);
      for (const e of this.findEnemiesInRadius(h.x, h.z, 9.0, h.team)) {
        if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
        if ((e.magicBreakerTimer ?? 0) <= 0 && !this.isEntityInvulnerable(e)) {
          e.slowTimer = Math.max(e.slowTimer, 0.3);
          e.slowFactor = Math.min(e.slowFactor || 1, 0.75);
        }
      }
    }
    this.tickShadowDemonEffects(h, dt);
    // Necrophos Sadist regen timer
    if ((h.necroSadistTimer ?? 0) > 0) {
      h.necroSadistTimer = Math.max(0, h.necroSadistTimer! - dt);
      if (h.necroSadistTimer === 0) {
        h.necroSadistRegen = 0;
        this.recalcHeroStats(h);
      }
    }
    // Necrophos Heartstopper Aura (drains enemy max HP/s in radius 14.5)
    if (h.classId === 'necrophos' && h.alive && (h.abilityLevels?.[2] ?? 0) > 0) {
      h.necroHeartstopperTick = (h.necroHeartstopperTick ?? 0.5) - dt;
      if (h.necroHeartstopperTick <= 0) {
        h.necroHeartstopperTick = 0.5;
        const eLvl = h.abilityLevels![2];
        const pct = ([0.01, 0.014, 0.018, 0.022][Math.min(3, eLvl - 1)] + (h.hasScepter ? 0.01 : 0)) * 0.5;
        for (const e of this.findEnemiesInRadius(h.x, h.z, 14.5, h.team)) {
          if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
          if (this.isEntityInvulnerable(e)) continue;
          const drain = Math.max(1, e.maxHp * pct);
          this.dealDamage(e, drain, h, 'pure', undefined, true);
        }
      }
    }
    // Arc Warden Flux DoT (completely disabled if an allied non-structure unit is within 7.5; Scepter silences while alone!)
    if ((h.fluxTimer ?? 0) > 0) {
      h.fluxTimer = Math.max(0, h.fluxTimer! - dt);
      h.fluxTick = (h.fluxTick ?? 0.2) - dt;
      if (h.fluxTick <= 0) {
        h.fluxTick = 0.2;
        let alone = true;
        for (const ally of this.entities.values()) {
          if (!ally.alive || ally.id === h.id || ally.team !== h.team) continue;
          if (ally.kind === 'tower' || ally.kind === 'barracks' || ally.kind === 'ancient' || ally.kind === 'ward') continue;
          if (Math.hypot(ally.x - h.x, ally.z - h.z) <= 7.5) {
            alone = false;
            break;
          }
        }
        h.fluxMuted = !alone;
        if (alone) {
          h.slowTimer = Math.max(h.slowTimer, 0.35);
          h.slowFactor = Math.min(h.slowFactor || 1, 0.55);
          if (h.fluxScepter && (h.magicBreakerTimer ?? 0) <= 0) {
            h.silencedTimer = Math.max(h.silencedTimer ?? 0, 0.35);
          }
          const src = h.fluxSourceId ? (this.entities.get(h.fluxSourceId) ?? null) : null;
          const dmgFlux = (h.fluxDps ?? 20) * 0.2 * 1.5;
          this.dealDamage(h, dmgFlux, src, 'magical', undefined, true);
        }
      }
      if (h.fluxTimer === 0) {
        h.fluxDps = 0;
        h.fluxSourceId = undefined;
        h.fluxScepter = false;
        h.fluxMuted = false;
      }
    }
    // Arc Warden Magnetic Field presence check (fast skip when no field exists)
    let nowInField = false;
    let bestFieldAs = 0;
    if (this.hasMagneticFieldZone) {
      for (const z of this.zones) {
        if (z.kind === 'magnetic_field' && z.team === h.team && Math.hypot(h.x - z.x, h.z - z.z) <= z.radius) {
          nowInField = true;
          if (z.damage > bestFieldAs) bestFieldAs = z.damage;
        }
      }
    }
    if (nowInField !== Boolean(h.inMagneticField) || (nowInField && h.magneticFieldAtkSpeed !== bestFieldAs)) {
      h.inMagneticField = nowInField;
      h.magneticFieldAtkSpeed = bestFieldAs;
      this.recalcHeroStats(h);
    }
    // Storm Spirit Ball Lightning zip movement (full-duration invulnerability + % mana drain per distance + Scepter remnants)
    if (h.stormZip) {
      h.invulnTimer = Math.max(h.invulnTimer ?? 0, 0.2);
      const sz = h.stormZip;
      const dxZ = sz.tx - h.x;
      const dzZ = sz.tz - h.z;
      const distZ = Math.hypot(dxZ, dzZ);
      const step = sz.speed * dt;
      const actualStep = Math.min(distZ, step);
      const cost = sz.isFree ? 0 : (sz.manaPerUnit ?? 0) * actualStep;
      if (!sz.isFree && (h.mana ?? 0) < cost) {
        h.mana = 0;
        h.stormZip = null;
        h.invulnTimer = Math.min(h.invulnTimer ?? 0, 0.08);
        this.spawnBurst(h.x, h.y + 1.3, h.z, 0x38bdf8, 12, 6);
        if (h.isPlayer) this.addFloat(h.x, h.y + 3.0, h.z, 'Кончилась мана!', '#60a5fa', 12);
      } else {
        if (!sz.isFree) h.mana = Math.max(0, (h.mana ?? 0) - cost);
        if (distZ <= step + 0.5) {
          h.x = sz.tx;
          h.z = sz.tz;
          h.y = groundHeightAt(h.x, h.z);
          sz.distTraveled += distZ;
          h.stormZip = null;
          h.invulnTimer = Math.min(h.invulnTimer ?? 0, 0.08);
          this.spawnBurst(h.x, h.y + 1.3, h.z, 0x38bdf8, 12, 6);
        } else {
          const nx = dxZ / distZ;
          const nz = dzZ / distZ;
          h.x += nx * step;
          h.z += nz * step;
          h.y = groundHeightAt(h.x, h.z);
          h.rotation = Math.atan2(nx, nz);
          sz.distTraveled += step;
          this.spawnTrailPuff(h.x, h.y + 1.2, h.z, 0x38bdf8, 0.72);
          // Zhrolik's Scepter: drop a Static Remnant every 9.0 units flown
          if (h.hasScepter && h.classId && sz.distTraveled - (sz.lastRemnantDist ?? 0) >= 9.0) {
            sz.lastRemnantDist = sz.distTraveled;
            const qLvl = Math.max(1, h.abilityLevels?.[0] ?? 1);
            this.spawnStaticRemnantAt(h, h.x, h.z, 110 + (qLvl - 1) * 50, HERO_CLASSES[h.classId].abilities[0]);
          }
          const zipDmg = sz.dmgBase + sz.distTraveled * 2.5;
          for (const e of this.findEnemiesInRadius(h.x, h.z, 4.2, h.team)) {
            if (sz.hitIds.has(e.id) || e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
            sz.hitIds.add(e.id);
            this.spawnLightningBeam(h.x, h.y + 1.4, h.z, e.x, e.y + 1.2, e.z, 0x7dd3fc);
            this.dealDamage(e, zipDmg, h, 'magical', sz.abDef, true);
          }
        }
      }
      if (h.isPlayer && this.camLocked) this.camDesiredTarget.set(h.x, 0, h.z);
    }
    // Ember Spirit Sleight of Fist slashes (full-duration invulnerability)
    if (h.emberSleight) {
      h.invulnTimer = Math.max(h.invulnTimer ?? 0, 0.2);
      const es = h.emberSleight;
      es.timer -= dt;
      if (es.timer <= 0) {
        let tgt: Entity | undefined;
        while (es.idx < es.targets.length && !tgt) {
          const cand = this.entities.get(es.targets[es.idx++]);
          if (cand && cand.alive) tgt = cand;
        }
        if (tgt) {
          h.x = tgt.x - Math.sin(tgt.rotation) * 1.1;
          h.z = tgt.z - Math.cos(tgt.rotation) * 1.1;
          h.y = groundHeightAt(h.x, h.z);
          h.rotation = Math.atan2(tgt.x - h.x, tgt.z - h.z);
          this.spawnSlashArc(tgt.x, tgt.z, h.rotation, 2.8, 0xf97316, 0.28);
          this.spawnBurst(tgt.x, tgt.y + 1.2, tgt.z, 0xfb923c, 8, 6);
          const slashDmg = h.damage + (tgt.kind === 'hero' || tgt.isDummy ? es.bonusDmg : es.bonusDmg * 0.5);
          this.dealDamage(tgt, slashDmg, h, 'physical', es.abDef, false);
          es.timer = 0.14;
        } else {
          h.x = es.originX;
          h.z = es.originZ;
          h.y = groundHeightAt(h.x, h.z);
          h.emberSleight = null;
          h.invulnTimer = Math.min(h.invulnTimer ?? 0, 0.08);
          this.spawnRingFx(h.x, h.z, 2.2, 0xfb923c, 0.35);
        }
      }
    }
    // Ember Spirit Fire Remnant activation dash (full-duration invulnerability)
    if (h.emberRemnantDash) {
      h.invulnTimer = Math.max(h.invulnTimer ?? 0, 0.2);
      const rd = h.emberRemnantDash;
      const nxt = rd.queue[0];
      if (!nxt) {
        h.emberRemnantDash = null;
        h.invulnTimer = Math.min(h.invulnTimer ?? 0, 0.08);
      } else {
        const dxR = nxt.x - h.x;
        const dzR = nxt.z - h.z;
        const dR = Math.hypot(dxR, dzR);
        const step = (rd.speed ?? 36) * dt;
        if (dR <= step + 0.8) {
          h.x = nxt.x;
          h.z = nxt.z;
          h.y = groundHeightAt(h.x, h.z);
          rd.queue.shift();
          // Remove remnant zone and explode!
          const zIdx = this.zones.findIndex((z) => z.id === nxt.zoneId);
          if (zIdx !== -1) {
            const rz = this.zones[zIdx];
            this.scene.remove(rz.mesh);
            this.disposeTransientObj(rz.mesh);
            this.zones.splice(zIdx, 1);
          }
          this.applyAoEDamage(h, h.x, h.z, 6.2, rd.dmg, 0, 0.5, 'magical', rd.abDef);
          this.spawnShockwaveDome(h.x, h.z, 6.0, 0xf97316, 0.45);
          this.spawnBurst(h.x, h.y + 1.3, h.z, 0xfef08a, 18, 9.5);
          if (h.isPlayer) soundEngine.playImpactBoom(0.95);
          if (rd.queue.length === 0) {
            h.emberRemnantDash = null;
            h.invulnTimer = Math.min(h.invulnTimer ?? 0, 0.08);
          }
        } else {
          h.x += (dxR / dR) * step;
          h.z += (dzR / dR) * step;
          h.y = groundHeightAt(h.x, h.z);
          h.rotation = Math.atan2(dxR, dzR);
          this.spawnTrailPuff(h.x, h.y + 1.2, h.z, 0xf97316, 0.72);
        }
        if (h.isPlayer && this.camLocked) this.camDesiredTarget.set(h.x, 0, h.z);
      }
    }
    // Earth Spirit Rolling Boulder movement & remnant pickup
    if (h.esRollingBoulder) {
      const rb = h.esRollingBoulder;
      const step = rb.speed * dt;
      h.x = THREE.MathUtils.clamp(h.x + rb.dirX * step, -MAP_HALF + 2, MAP_HALF - 2);
      h.z = THREE.MathUtils.clamp(h.z + rb.dirZ * step, -MAP_HALF + 2, MAP_HALF - 2);
      h.y = groundHeightAt(h.x, h.z);
      h.rotation = Math.atan2(rb.dirX, rb.dirZ);
      rb.distLeft -= step;
      if (Math.random() < 0.75) {
        this.spawnTrailPuff(h.x, h.y + 0.9, h.z, rb.empowered ? 0x6ee7b7 : 0x10b981, 0.75);
      }
      // Check Stone Remnant roll-through empowerment!
      if (!rb.empowered) {
        const hitRem = this.findNearestStoneRemnant(h.team, h.x, h.z, 2.8);
        if (hitRem) {
          hitRem.timer = hitRem.duration;
          rb.empowered = true;
          rb.speed = 42;
          rb.distLeft += 16.0;
          rb.dmg = Math.round(rb.dmg * 1.5);
          this.spawnBurst(hitRem.x, groundHeightAt(hitRem.x, hitRem.z) + 1.2, hitRem.z, 0x6ee7b7, 16, 8);
          this.spawnRingFx(hitRem.x, hitRem.z, 3.6, 0x34d399, 0.4);
          this.emitSfx('impact', hitRem.x, hitRem.z, { intensity: 0.9 });
          if (h.isPlayer) this.addFloat(h.x, h.y + 3.2, h.z, 'УСИЛЕННЫЙ ВАЛУН!', '#6ee7b7', 13);
        }
      }
      // Collide with enemy units
      let stoppedOnHero = false;
      for (const e of this.findEnemiesInRadius(h.x, h.z, 2.8, h.team)) {
        if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
        if (rb.hitIds.has(e.id)) continue;
        rb.hitIds.add(e.id);
        this.dealDamage(e, rb.dmg, h, 'magical', rb.abDef, true);
        if ((e.magicBreakerTimer ?? 0) <= 0) {
          const stunApply = rb.empowered ? rb.stunDur + 0.4 : Math.max(0.6, rb.stunDur - 0.4);
          e.stunTimer = Math.max(e.stunTimer, stunApply);
          e.slowTimer = Math.max(e.slowTimer, rb.slowDur);
          e.slowFactor = Math.min(e.slowFactor || 1, 0.55);
          // Magnetize spreads slow to ALL magnetized enemies!
          if ((e.magnetizeTimer ?? 0) > 0) {
            for (const other of this.entities.values()) {
              if (!other.alive || other.team === h.team || (other.magnetizeTimer ?? 0) <= 0) continue;
              other.slowTimer = Math.max(other.slowTimer, rb.slowDur);
              other.slowFactor = Math.min(other.slowFactor || 1, 0.55);
            }
          }
        }
        if (e.kind === 'hero' || e.isDummy) {
          stoppedOnHero = true;
          this.spawnBurst(e.x, e.y + 1.2, e.z, 0x34d399, 14, 7.5);
          break;
        }
      }
      if (stoppedOnHero || rb.distLeft <= 0) {
        h.esRollingBoulder = null;
        this.spawnRingFx(h.x, h.z, 2.8, 0x10b981, 0.35);
      }
      if (h.isPlayer && this.camLocked) this.camDesiredTarget.set(h.x, 0, h.z);
    }
    if (h.itemCooldowns) {
      for (const key of Object.keys(h.itemCooldowns)) {
        const next = Math.max(0, h.itemCooldowns[key] - dt);
        if (next <= 0) delete h.itemCooldowns[key];
        else h.itemCooldowns[key] = next;
      }
    }
    if (h.inventory) {
      for (const slot of h.inventory) {
        if (!slot) continue;
        const gCd = this.getGlobalItemCooldown(h, slot.itemId);
        slot.cooldownLeft = gCd;
        if (slot.storedRune && (slot.storedRuneTimer ?? 0) > 0) {
          slot.storedRuneTimer = Math.max(0, slot.storedRuneTimer! - dt);
          if (slot.storedRuneTimer <= 0) {
            this.activateStoredRune(h, slot);
          }
        }
        if (slot.itemId === 'hand_of_midas') {
          if (isDemoFreeHero) {
            slot.charges = 2;
            slot.rechargeTimer = 0;
          } else if ((slot.charges ?? 0) < 2) {
            if ((slot.rechargeTimer ?? 0) <= 0) slot.rechargeTimer = 90;
            slot.rechargeTimer = Math.max(0, slot.rechargeTimer! - dt);
            if (slot.rechargeTimer <= 0) {
              slot.charges = Math.min(2, (slot.charges ?? 0) + 1);
              slot.rechargeTimer = slot.charges < 2 ? 90 : 0;
            }
          } else {
            slot.rechargeTimer = 0;
          }
        }
      }
    }
    if (h.stash) {
      for (const slot of h.stash) {
        if (!slot) continue;
        slot.cooldownLeft = this.getGlobalItemCooldown(h, slot.itemId);
      }
    }
    if ((h.phaseTimer ?? 0) > 0) {
      h.phaseTimer = Math.max(0, h.phaseTimer! - dt);
      if (h.phaseTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.tranquilBreakTimer ?? 0) > 0) {
      h.tranquilBreakTimer = Math.max(0, h.tranquilBreakTimer! - dt);
      if (h.tranquilBreakTimer <= 0) this.recalcHeroStats(h);
    }
    if ((h.shieldTimer ?? 0) > 0) {
      h.shieldTimer! -= dt;
      if (h.shieldTimer! <= 0) {
        h.shield = 0;
      }
    }
    if ((h.magicBreakerTimer ?? 0) > 0) {
      h.magicBreakerTimer = Math.max(0, h.magicBreakerTimer! - dt);
    }
    if (h.model.shieldDome) {
      h.model.shieldDome.visible = (h.shield ?? 0) > 0 || (h.magicBreakerTimer ?? 0) > 0;
    }
    if ((h.etherealTimer ?? 0) > 0) {
      h.etherealTimer = Math.max(0, h.etherealTimer! - dt);
    }
    const baseScale = h.modelScale ?? 1.0;
    if ((h.hexTimer ?? 0) > 0) {
      h.hexTimer = Math.max(0, h.hexTimer! - dt);
      h.model.root.scale.setScalar(h.hexTimer > 0 ? 0.56 : baseScale);
    } else if (Math.abs(h.model.root.scale.x - baseScale) > 0.005) {
      const nextScale = THREE.MathUtils.lerp(h.model.root.scale.x, baseScale, Math.min(1, dt * 7.5));
      h.model.root.scale.setScalar(Math.abs(nextScale - baseScale) < 0.005 ? baseScale : nextScale);
    }
    if ((h.blindTimer ?? 0) > 0) h.blindTimer = Math.max(0, h.blindTimer! - dt);
    if ((h.silencedTimer ?? 0) > 0) h.silencedTimer = Math.max(0, h.silencedTimer! - dt);
    this.tickOrchid(h, dt);

    // Auto-place queued ward once hero walks within cast range
    if (h.pendingWardDrop && h.alive && h.stunTimer <= 0) {
      const wd = h.pendingWardDrop;
      const d = Math.hypot(wd.x - h.x, wd.z - h.z);
      if (d <= wd.range) {
        h.pendingWardDrop = null;
        h.moveDest = null;
        this.executeActiveItem(h, wd.slotIdx, { x: wd.x, z: wd.z });
      }
    }

    // Auto-cast queued out-of-range ability / item once hero walks into cast range
    if (h.pendingMoveCast && h.alive && h.stunTimer <= 0 && (h.hexTimer ?? 0) <= 0) {
      const pmc = h.pendingMoveCast;
      let tx = pmc.targetPt.x;
      let tz = pmc.targetPt.z;
      if (pmc.targetId) {
        const tgt = this.entities.get(pmc.targetId);
        if (!tgt || !tgt.alive) {
          h.pendingMoveCast = null;
        } else {
          tx = tgt.x;
          tz = tgt.z;
          pmc.targetPt = { x: tx, z: tz };
          h.moveDest = { x: tx, z: tz };
        }
      }
      if (h.pendingMoveCast) {
        const d = Math.hypot(tx - h.x, tz - h.z);
        if (d <= pmc.range - 0.1) {
          h.pendingMoveCast = null;
          h.moveDest = null;
          if (pmc.kind === 'ability') {
            this.castAbility(h, pmc.idx, { x: tx, z: tz }, false, pmc.targetId);
          } else {
            this.executeActiveItem(h, pmc.idx, { x: tx, z: tz });
          }
        }
      }
    }

    // Cast point wind-up completion (Laser 0.5s / March 0.63s / etc.)
    if (h.pendingCast) {
      if (h.stunTimer > 0 || (h.hexTimer ?? 0) > 0 || (h.silencedTimer ?? 0) > 0 || (h.rearmTimer ?? 0) > 0) {
        h.pendingCast = null;
        if (h.isPlayer || h.isRemotePlayer) {
          this.addFloat(h.x, h.y + 3.1, h.z, 'ПРЕРВАНО!', '#f87171', 13);
        }
      } else {
        const pc = h.pendingCast;
        if (pc.targetId) {
          const tgt = this.entities.get(pc.targetId);
          if (tgt && tgt.alive) {
            pc.targetPt = { x: tgt.x, z: tgt.z };
            const dxT = tgt.x - h.x;
            const dzT = tgt.z - h.z;
            if (Math.hypot(dxT, dzT) > 0.05) h.rotation = Math.atan2(dxT, dzT);
          }
        }
        pc.timer -= dt;
        h.vx = 0;
        h.vz = 0;
        if (pc.timer <= 0) {
          h.pendingCast = null;
          if (h.classId === 'shadow_fiend' && (pc.abId === 'shadowraze_medium' || pc.abId === 'shadowraze_far')) {
            this.finishShadowrazeSub(h, pc.abId === 'shadowraze_medium' ? 'D' : 'F');
          } else {
            this.castAbility(h, pc.idx, pc.targetPt, true, pc.targetId);
          }
        }
      }
    }

    // Engineer Rearm channel completion: reset all skills AND items (except BKB, Necronomicon, Refresher, Tome)
    if ((h.rearmTimer ?? 0) > 0) {
      h.rearmTimer = Math.max(0, h.rearmTimer! - dt);
      h.vx = 0;
      h.vz = 0;
      if (h.rearmTimer <= 0) {
        const noRearm = new Set([
          'magic_breaker',
          'necronomicon_1',
          'necronomicon_2',
          'necronomicon_3',
          'refresher_orb',
          'tome_of_knowledge',
        ]);
        for (let i = 0; i < 4; i++) {
          h.abilityCooldowns![i] = 0;
        }
        h.subCdD = 0;
        h.subCdF = 0;
        if (h.itemCooldowns) {
          for (const k of Object.keys(h.itemCooldowns)) {
            if (!noRearm.has(k)) delete h.itemCooldowns[k];
          }
        }
        if (h.inventory) {
          for (const slot of h.inventory) {
            if (slot && !noRearm.has(slot.itemId)) slot.cooldownLeft = 0;
          }
        }
        if (h.stash) {
          for (const slot of h.stash) {
            if (slot && !noRearm.has(slot.itemId)) slot.cooldownLeft = 0;
          }
        }
        this.spawnRingFx(h.x, h.z, 3.0, 0x2dd4bf, 0.5);
        this.spawnBurst(h.x, h.y + 1.5, h.z, 0x5eead4, 14, 7);
        if (h.isPlayer || h.isRemotePlayer) {
          this.emitSfx('levelUp', h.x, h.z, { to: h.id });
        }
        if (h.isPlayer) {
          this.addFloat(h.x, h.y + 3.4, h.z, 'REARMED!', '#5eead4', 15);
        }
      }
    }

    // Teleport Scroll / Traveler Boots channel (canceled by stun/hex unless Magic Breaker / BKB is active)
    if ((h.tpTimer ?? 0) > 0) {
      if ((h.stunTimer > 0 || (h.hexTimer ?? 0) > 0) && (h.magicBreakerTimer ?? 0) <= 0) {
        h.tpTimer = 0;
        h.tpDest = null;
        this.spawnBurst(h.x, h.y + 1.2, h.z, 0xf87171, 10, 5.5);
        this.addFloat(h.x, h.y + 3.2, h.z, 'ТП СБИТО!', '#f87171', 14);
      } else {
        h.tpTimer = Math.max(0, h.tpTimer! - dt);
        h.vx = 0;
        h.vz = 0;
        if (h.tpTimer <= 0 && h.tpDest) {
          const dest = h.tpDest;
          h.tpDest = null;
          this.spawnBurst(h.x, h.y + 1.2, h.z, 0x38bdf8, 14, 6);
          h.x = THREE.MathUtils.clamp(dest.x, -MAP_HALF + 2, MAP_HALF - 2);
          h.z = THREE.MathUtils.clamp(dest.z, -MAP_HALF + 2, MAP_HALF - 2);
          h.y = groundHeightAt(h.x, h.z);
          h.moveDest = null;
          h.attackMoveDest = null;
          h.targetId = null;
          this.spawnRingFx(h.x, h.z, 2.8, 0x38bdf8, 0.6);
          this.spawnBurst(h.x, h.y + 1.2, h.z, 0x7dd3fc, 16, 7);
          if (h.isPlayer) {
            this.emitSfx('spell:dash', h.x, h.z);
            if (this.camLocked) this.camDesiredTarget.set(h.x, 0, h.z);
          }
        }
      }
    }

    if ((h.hasteTimer ?? 0) > 0) h.hasteTimer = Math.max(0, h.hasteTimer! - dt);
    if ((h.damageBuffTimer ?? 0) > 0) h.damageBuffTimer = Math.max(0, h.damageBuffTimer! - dt);
    if ((h.regenBuffTimer ?? 0) > 0) {
      h.regenBuffTimer = Math.max(0, h.regenBuffTimer! - dt);
      h.hp = Math.min(h.maxHp, h.hp + 55 * dt);
      h.mana = Math.min(h.maxMana!, h.mana! + 32 * dt);
    }
    if ((h.tangoBuffTimer ?? 0) > 0) {
      h.tangoBuffTimer = Math.max(0, h.tangoBuffTimer! - dt);
      h.hp = Math.min(h.maxHp, h.hp + 22 * dt);
    }
    if ((h.salveTimer ?? 0) > 0) {
      h.salveTimer = Math.max(0, h.salveTimer! - dt);
      h.hp = Math.min(h.maxHp, h.hp + 35 * dt);
    }
    if ((h.klyarikTimer ?? 0) > 0) {
      h.klyarikTimer = Math.max(0, h.klyarikTimer! - dt);
      h.mana = Math.min(h.maxMana!, h.mana! + 30 * dt);
    }
    if ((h.bottleRegenTimer ?? 0) > 0) {
      h.bottleRegenTimer = Math.max(0, h.bottleRegenTimer! - dt);
      h.hp = Math.min(h.maxHp, h.hp + 40 * dt);
      h.mana = Math.min(h.maxMana!, h.mana! + 33.3 * dt);
    }
    if ((h.atkSpeedBuffTimer ?? 0) > 0) {
      h.atkSpeedBuffTimer = Math.max(0, h.atkSpeedBuffTimer! - dt);
      if (h.atkSpeedBuffTimer === 0) this.recalcHeroStats(h);
    }
    if ((h.soulEaterTimer ?? 0) > 0) {
      h.soulEaterTimer = Math.max(0, h.soulEaterTimer! - dt);
      if (h.soulEaterTimer <= 0) {
        h.soulEaterBonusMana = 0;
        h.mana = Math.min(h.maxMana ?? 0, h.mana ?? 0);
      }
    }
    if ((h.armorDebuffTimer ?? 0) > 0) {
      h.armorDebuffTimer = Math.max(0, h.armorDebuffTimer! - dt);
      if (h.armorDebuffTimer === 0) h.armorDebuff = 0;
    }
    if ((h.armorBuffTimer ?? 0) > 0) {
      h.armorBuffTimer = Math.max(0, h.armorBuffTimer! - dt);
      if (h.armorBuffTimer === 0) h.armorBuff = 0;
    }
    if ((h.hoodBarrierTimer ?? 0) > 0) {
      h.hoodBarrierTimer = Math.max(0, h.hoodBarrierTimer! - dt);
      if (h.hoodBarrierTimer === 0) h.hoodBarrier = 0;
    }
    if ((h.guardianAngelTimer ?? 0) > 0) {
      h.guardianAngelTimer = Math.max(0, h.guardianAngelTimer! - dt);
      h.hp = Math.min(h.maxHp, h.hp + 60 * dt);
    }
    if ((h.momTimer ?? 0) > 0) {
      h.momTimer = Math.max(0, h.momTimer! - dt);
      if (h.momTimer === 0) this.recalcHeroStats(h);
    }
    if ((h.satanicTimer ?? 0) > 0) h.satanicTimer = Math.max(0, h.satanicTimer! - dt);
    if ((h.staticChargeTimer ?? 0) > 0) h.staticChargeTimer = Math.max(0, h.staticChargeTimer! - dt);
    if ((h.blurTimer ?? 0) > 0) h.blurTimer = Math.max(0, h.blurTimer! - dt);
    if ((h.focusFireTimer ?? 0) > 0) {
      h.focusFireTimer = Math.max(0, h.focusFireTimer! - dt);
      if (h.focusFireTimer === 0) this.recalcHeroStats(h);
    }
    if ((h.precisionAuraTimer ?? 0) > 0) {
      h.precisionAuraTimer = Math.max(0, h.precisionAuraTimer! - dt);
      if (h.precisionAuraTimer === 0) {
        h.precisionBonusDmg = 0;
        this.recalcHeroStats(h);
      }
    }
    if ((h.invulnTimer ?? 0) > 0) h.invulnTimer = Math.max(0, h.invulnTimer! - dt);
    if ((h.disarmTimer ?? 0) > 0) h.disarmTimer = Math.max(0, h.disarmTimer! - dt);
    if ((h.dotTimer ?? 0) > 0) {
      h.dotTimer = Math.max(0, h.dotTimer! - dt);
      h.dotTick = (h.dotTick ?? 0.5) - dt;
      if (h.dotTick <= 0) {
        h.dotTick = 0.5;
        const src = h.dotSourceId ? (this.entities.get(h.dotSourceId) ?? null) : null;
        const dmg = (h.dotDps ?? 20) * 0.5;
        this.dealDamage(h, dmg, src, 'magical', undefined, true);
      }
      if (h.dotTimer === 0) {
        h.dotDps = 0;
        h.dotSourceId = undefined;
      }
    }
    if ((h.omnislashHits ?? 0) > 0) {
      h.omnislashTimer = (h.omnislashTimer ?? 0) - dt;
      if (h.omnislashTimer <= 0) {
        const heroes: Entity[] = [];
        const others: Entity[] = [];
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.team === h.team || ent.team === 'neutral') continue;
          if ((ent.cycloneTimer ?? 0) > 0) continue;
          if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient') continue;
          if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, h.team)) continue;
          if (Math.hypot(ent.x - h.x, ent.z - h.z) <= 10.5) {
            if (ent.kind === 'hero') heroes.push(ent);
            else others.push(ent);
          }
        }
        const pool = heroes.length > 0 ? heroes : others;
        if (pool.length === 0) {
          h.omnislashHits = 0;
          h.invulnTimer = Math.min(h.invulnTimer ?? 0, 0.15);
        } else {
          const prevX = h.x;
          const prevZ = h.z;
          const tgt = pool[Math.floor(Math.random() * pool.length)];
          const ang = Math.random() * Math.PI * 2;
          h.x = THREE.MathUtils.clamp(tgt.x + Math.cos(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
          h.z = THREE.MathUtils.clamp(tgt.z + Math.sin(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
          h.y = groundHeightAt(h.x, h.z);
          h.rotation = Math.atan2(tgt.x - h.x, tgt.z - h.z);
          h.attackAnim = 1.0;
          this.dealDamage(tgt, h.omnislashDmg ?? h.damage * 1.5, h, 'physical', undefined, true);
          this.spawnThickBeam(prevX, groundHeightAt(prevX, prevZ) + 1.3, prevZ, tgt.x, tgt.y + 1.3, tgt.z, 0.16, 0xf0abfc, 0.18);
          this.spawnSlashArc(tgt.x, tgt.z, h.rotation, 2.8, 0xe879f9, 0.24);
          this.spawnRingFx(tgt.x, tgt.z, 2.5, 0xfbbf24, 0.28);
          this.spawnBurst(tgt.x, tgt.y + 1.3, tgt.z, 0xc084fc, 12, 7.5);
          this.emitSfx('melee', tgt.x, tgt.z);
          h.omnislashHits = (h.omnislashHits ?? 1) - 1;
          h.omnislashTimer = 0.22;
        }
      }
    }

    if (h.stunTimer > 0) h.stunTimer = Math.max(0, h.stunTimer - dt);
    if (h.rootTimer > 0) h.rootTimer = Math.max(0, h.rootTimer - dt);
    if (h.slowTimer > 0) {
      h.slowTimer = Math.max(0, h.slowTimer - dt);
      if (h.slowTimer === 0) h.slowFactor = 1;
    }
    if (h.attackTimer > 0) h.attackTimer = Math.max(0, h.attackTimer - dt);
    if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt);

    // Fountain healing & Bottle refill
    const manaCap = (h.maxMana ?? 0) + (h.soulEaterBonusMana ?? 0);
    const fPos = h.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
    if (Math.hypot(h.x - fPos.x, h.z - fPos.z) < FOUNTAIN_HEAL_RADIUS) {
      h.hp = Math.min(h.maxHp, h.hp + 135 * dt);
      h.mana = Math.min(manaCap, (h.mana ?? 0) + 85 * dt);
      if (h.inventory) {
        for (const slot of h.inventory) {
          if (slot && slot.itemId === 'bottle') {
            slot.charges = 3;
          }
        }
      }
    } else {
      const ghostRegenMult = (h.ghostShroudTimer ?? 0) > 0 ? 1.55 : 1;
      const cycRegenMult = h.vitalCycloneSelf && (h.cycloneTimer ?? 0) > 0 ? 4 : 1;
      h.hp = Math.min(h.maxHp, h.hp + (h.hpRegen ?? 2) * ghostRegenMult * cycRegenMult * dt);
      h.mana = Math.min(manaCap, (h.mana ?? 0) + (h.manaRegen ?? 2) * cycRegenMult * dt);
    }

    this.tickCyclone(h, dt, elapsed);
    if ((h.navRepathTimer ?? 0) > 0) h.navRepathTimer = Math.max(0, h.navRepathTimer! - dt);
    if ((h.fearTimer ?? 0) > 0) {
      h.fearTimer = Math.max(0, h.fearTimer! - dt);
      if (h.fearTimer <= 0) {
        h.fearOriginX = undefined;
        h.fearOriginZ = undefined;
      }
    }

    // AI brain for non-player, non-remote-human heroes (suspended while feared)
    if (!h.isPlayer && !h.isRemotePlayer && (h.fearTimer ?? 0) <= 0) {
      if ((h.aiRotateTimer ?? 0) > 0) h.aiRotateTimer = Math.max(0, h.aiRotateTimer! - dt);
      if ((h.aiRotateCooldown ?? 0) > 0) h.aiRotateCooldown = Math.max(0, h.aiRotateCooldown! - dt);
      if ((h.aiUnstuckTimer ?? 0) > 0) h.aiUnstuckTimer = Math.max(0, h.aiUnstuckTimer! - dt);
      if ((h.aiWaitWaveTimer ?? 0) > 0) h.aiWaitWaveTimer = Math.max(0, h.aiWaitWaveTimer! - dt);
      if ((h.aiTargetCommitTimer ?? 0) > 0) h.aiTargetCommitTimer = Math.max(0, h.aiTargetCommitTimer! - dt);
      if ((h.aiDecisionTimer ?? 0) > 0) h.aiDecisionTimer = Math.max(0, h.aiDecisionTimer! - dt);
      this.updateHeroAI(h, dt);
    }

    // Execute movement / attack orders
    const isChanneling =
      (h.rearmTimer ?? 0) > 0 ||
      (h.tpTimer ?? 0) > 0 ||
      (h.cycloneTimer ?? 0) > 0 ||
      Boolean(h.pendingCast) ||
      Boolean(h.stormZip) ||
      Boolean(h.emberSleight) ||
      Boolean(h.emberRemnantDash) ||
      Boolean(h.esRollingBoulder);
    if (h.stunTimer <= 0 && !isChanneling && (h.fearTimer ?? 0) > 0) {
      if (h.rootTimer <= 0) {
        const hexMult = (h.hexTimer ?? 0) > 0 ? 0.5 : 1;
        const fearSpeed =
          h.moveSpeed *
          (h.slowTimer > 0 ? h.slowFactor : 1) *
          ((h.hasteTimer ?? 0) > 0 ? 1.45 : 1) *
          hexMult *
          this.getNecroArcherAuraMult(h);
        let fx = h.x - (h.fearOriginX ?? h.x);
        let fz = h.z - (h.fearOriginZ ?? h.z);
        const fd = Math.hypot(fx, fz);
        if (fd < 0.05) {
          fx = Math.sin(h.rotation);
          fz = Math.cos(h.rotation);
        } else {
          fx /= fd;
          fz /= fd;
        }
        const awayX = THREE.MathUtils.clamp(h.x + fx * 12, -MAP_HALF + 2, MAP_HALF - 2);
        const awayZ = THREE.MathUtils.clamp(h.z + fz * 12, -MAP_HALF + 2, MAP_HALF - 2);
        this.steerHeroToward(h, awayX, awayZ, fearSpeed, dt, null, false);
      } else {
        h.vx = 0;
        h.vz = 0;
      }
    } else if (h.stunTimer <= 0 && !isChanneling) {
      const hexMult = (h.hexTimer ?? 0) > 0 ? 0.5 : 1;
      const effectiveSpeed =
        h.moveSpeed *
        (h.slowTimer > 0 ? h.slowFactor : 1) *
        ((h.hasteTimer ?? 0) > 0 ? 1.45 : 1) *
        hexMult *
        this.getNecroArcherAuraMult(h);

      let target = h.targetId ? this.entities.get(h.targetId) : undefined;
      if (!target || !target.alive || !this.isEntityVisibleToTeam(target, h.team) || this.isUntargetableByUnits(target)) {
        h.targetId = null;
        target = undefined;
      }

      // Attack-move auto-acquires nearest enemy (player can attack-move jungle camps too)
      if (!target && h.attackMoveDest) {
        const nearest = this.findNearestEnemy(h.x, h.z, h.team, 13.5, Boolean(h.isPlayer));
        if (nearest) {
          target = nearest;
          h.targetId = nearest.id;
        }
      }

      const canAttack =
        (h.hexTimer ?? 0) <= 0 &&
        (h.etherealTimer ?? 0) <= 0 &&
        (h.disarmTimer ?? 0) <= 0 &&
        (h.omnislashHits ?? 0) <= 0;
      const isAiHero = !h.isPlayer && !h.isRemotePlayer;
      if (target) {
        const dist = Math.hypot(target.x - h.x, target.z - h.z);
        const reach = h.attackRange + target.radius;
        if (dist <= reach) {
          h.rotation = Math.atan2(target.x - h.x, target.z - h.z);
          h.vx = 0;
          h.vz = 0;
          if (canAttack && h.attackTimer <= 0) {
            this.performBasicAttack(h, target);
          }
        } else if (h.rootTimer <= 0) {
          this.steerHeroToward(h, target.x, target.z, effectiveSpeed, dt, target.id, isAiHero);
        }
      } else if (h.moveDest && h.rootTimer <= 0) {
        const dist = Math.hypot(h.moveDest.x - h.x, h.moveDest.z - h.z);
        const goalUnreachableStop =
          h.navPath &&
          h.navPath.length === 1 &&
          Math.hypot(h.navPath[0].x - h.x, h.navPath[0].z - h.z) < 0.85 &&
          Math.hypot(h.navPath[0].x - h.moveDest.x, h.navPath[0].z - h.moveDest.z) > 1.2 &&
          Math.hypot(h.navPath[0].x - h.moveDest.x, h.navPath[0].z - h.moveDest.z) < 6.5;
        if (dist < 0.7 || goalUnreachableStop) {
          h.moveDest = null;
          h.navPath = null;
          h.navGoal = null;
          h.vx = 0;
          h.vz = 0;
        } else {
          this.steerHeroToward(h, h.moveDest.x, h.moveDest.z, effectiveSpeed, dt, null, isAiHero);
        }
      } else if (h.attackMoveDest && h.rootTimer <= 0) {
        const dist = Math.hypot(h.attackMoveDest.x - h.x, h.attackMoveDest.z - h.z);
        if (dist < 0.9) {
          h.attackMoveDest = null;
          h.navPath = null;
          h.navGoal = null;
          h.vx = 0;
          h.vz = 0;
        } else {
          this.steerHeroToward(h, h.attackMoveDest.x, h.attackMoveDest.z, effectiveSpeed, dt, null, isAiHero);
        }
      } else if (h.commandQueue && h.commandQueue.length > 0 && h.rootTimer <= 0) {
        const nextCmd = h.commandQueue.shift()!;
        if (nextCmd.kind === 'move' && nextCmd.x !== undefined && nextCmd.z !== undefined) {
          h.moveDest = { x: nextCmd.x, z: nextCmd.z };
        } else if (nextCmd.kind === 'attackMove' && nextCmd.x !== undefined && nextCmd.z !== undefined) {
          h.attackMoveDest = { x: nextCmd.x, z: nextCmd.z };
        } else if (nextCmd.kind === 'attack' && nextCmd.targetId) {
          h.targetId = nextCmd.targetId;
        } else if (nextCmd.kind === 'cast' && nextCmd.idx !== undefined && nextCmd.x !== undefined && nextCmd.z !== undefined) {
          this.castAbility(h, nextCmd.idx, { x: nextCmd.x, z: nextCmd.z });
        } else if (nextCmd.kind === 'item' && nextCmd.slot !== undefined && nextCmd.x !== undefined && nextCmd.z !== undefined) {
          this.executeActiveItem(h, nextCmd.slot, { x: nextCmd.x, z: nextCmd.z }, Boolean(nextCmd.self));
        }
      } else {
        h.vx = 0;
        h.vz = 0;
      }
    } else {
      h.vx = 0;
      h.vz = 0;
    }

    this.resolveSoftCollisions(h);
    this.syncModelTransform(h, dt, elapsed);
  }

  private updateHeroAI(h: Entity, dt: number) {
    if (h.pendingCast) return;
    if ((h.tpTimer ?? 0) > 0 || (h.rearmTimer ?? 0) > 0) return;
    if (this.gameMode === 'demo' && h.isDemoSpawn && !this.demoEnemyAi) {
      return;
    }

    const enemyTeam: Team = h.team === 'radiant' ? 'dire' : 'radiant';
    const fountain = h.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
    const inv = h.inventory ?? [];
    const hasFreeSlot = inv.some((s) => s === null);
    const hpRatio = h.hp / Math.max(1, h.maxHp);
    const mpMax = Math.max(1, (h.maxMana ?? 1) + (h.soulEaterBonusMana ?? 0));
    const mpRatio = (h.mana ?? 0) / mpMax;
    const canAct = h.stunTimer <= 0 && (h.hexTimer ?? 0) <= 0 && (h.rearmTimer ?? 0) <= 0;
    const isDuelMode = this.gameMode === 'duel';
    const isAllMidMode = this.gameMode === 'allmid';
    const freePath = this.hasWebFreePathing(h);

    // ------------------------------------------------------------------
    // 1. Hold active anti-stuck sidestep & accurate dt-based stuck detector
    // ------------------------------------------------------------------
    if ((h.aiUnstuckTimer ?? 0) > 0 && h.aiUnstuckDest) {
      if (Math.hypot(h.aiUnstuckDest.x - h.x, h.aiUnstuckDest.z - h.z) > 1.1) {
        h.targetId = null;
        h.attackMoveDest = null;
        h.moveDest = h.aiUnstuckDest;
        return;
      }
      h.aiUnstuckTimer = 0;
      h.aiUnstuckDest = null;
    }

    const isTryingToMove = Boolean(h.moveDest || h.targetId || h.attackMoveDest);
    if (canAct && h.rootTimer <= 0 && isTryingToMove) {
      if (!h.aiStuckPos) {
        h.aiStuckPos = { x: h.x, z: h.z };
        h.aiStuckTime = 0;
      } else if (Math.hypot(h.x - h.aiStuckPos.x, h.z - h.aiStuckPos.z) > 0.75) {
        h.aiStuckPos.x = h.x;
        h.aiStuckPos.z = h.z;
        h.aiStuckTime = 0;
      } else {
        // Don't count standing still to auto-attack in range as stuck
        const atkTgt = h.targetId ? this.entities.get(h.targetId) : undefined;
        const inAtkRange = Boolean(
          atkTgt && atkTgt.alive && Math.hypot(atkTgt.x - h.x, atkTgt.z - h.z) <= h.attackRange + atkTgt.radius + 0.6,
        );
        if (inAtkRange) {
          h.aiStuckTime = 0;
        } else {
          h.aiStuckTime = (h.aiStuckTime ?? 0) + dt;
          if (h.aiStuckTime > 0.85) {
            const goalRef = h.moveDest ?? h.attackMoveDest ?? (atkTgt ? { x: atkTgt.x, z: atkTgt.z } : fountain);
            const baseAng = Math.atan2(goalRef.z - h.z, goalRef.x - h.x);
            let pickX = THREE.MathUtils.clamp(h.x + Math.cos(baseAng) * 7.5, -MAP_HALF + 3, MAP_HALF - 3);
            let pickZ = THREE.MathUtils.clamp(h.z + Math.sin(baseAng) * 7.5, -MAP_HALF + 3, MAP_HALF - 3);
            const side = h.sidestepSign ?? 1;
            const candidates = [0.75, -0.75, 1.35, -1.35, 1.95, -1.95, 2.55, -2.55, Math.PI];
            for (const off of candidates) {
              const ang = baseAng + off * side;
              if (!this.hasSteeringObstacle(h, h.x + Math.cos(ang) * 2.8, h.z + Math.sin(ang) * 2.8, freePath)) {
                pickX = THREE.MathUtils.clamp(h.x + Math.cos(ang) * 7.5, -MAP_HALF + 3, MAP_HALF - 3);
                pickZ = THREE.MathUtils.clamp(h.z + Math.sin(ang) * 7.5, -MAP_HALF + 3, MAP_HALF - 3);
                break;
              }
            }
            h.sidestepSign = -side;
            h.targetId = null;
            h.attackMoveDest = null;
            h.navPath = null;
            h.navGoal = null;
            h.aiUnstuckDest = { x: pickX, z: pickZ };
            h.aiUnstuckTimer = 0.65;
            h.moveDest = h.aiUnstuckDest;
            h.aiStuckPos = { x: h.x, z: h.z };
            h.aiStuckTime = 0;
            return;
          }
        }
      }
    } else {
      h.aiStuckTime = 0;
    }

    // ------------------------------------------------------------------
    // 2. Starting items & smart economy (NO stall bug, builds Scepter!)
    // ------------------------------------------------------------------
    if (!h.aiStartBought && h.inventory && (h.gold ?? 0) >= 300) {
      h.aiStartBought = true;
      const role = h.teamRole ?? 2;
      const attr = h.primaryAttribute ?? 'Strength';
      const starterList =
        role === 2
          ? ['tango', 'salve', 'klyarik', 'iron_branch', 'iron_branch']
          : role === 4 || role === 5
            ? ['tango', 'salve', 'klyarik', 'stick']
            : attr === 'Agility'
              ? ['tango', 'salve', 'wraith_band']
              : attr === 'Intelligence'
                ? ['tango', 'salve', 'null_talisman']
                : ['tango', 'salve', 'bracer'];
      for (const sid of starterList) {
        if ((h.gold ?? 0) >= (ITEMS_BY_ID[sid]?.cost ?? 9999)) {
          this.buyItemForEntity(h, sid, true);
        }
      }
    }

    const hasHealActive =
      (h.salveTimer ?? 0) > 0 ||
      (h.tangoBuffTimer ?? 0) > 0 ||
      (h.regenBuffTimer ?? 0) > 0 ||
      (h.bottleRegenTimer ?? 0) > 0;
    const hasMpActive =
      (h.klyarikTimer ?? 0) > 0 ||
      (h.regenBuffTimer ?? 0) > 0 ||
      (h.bottleRegenTimer ?? 0) > 0;

    // Smart bottled rune activation
    if (h.inventory && canAct) {
      const bottledIdx = inv.findIndex((s) => s && s.itemId === 'bottle' && Boolean(s.storedRune));
      if (bottledIdx !== -1) {
        const bSlot = inv[bottledIdx]!;
        const sRune = bSlot.storedRune;
        const nearEnemyHero = this.hasEnemyHeroNear(h.x, h.z, enemyTeam, 20);
        const shouldPop =
          sRune === 'bounty'
            ? hpRatio < 0.88 || (bSlot.storedRuneTimer ?? 0) < 110 || !nearEnemyHero
            : sRune === 'regen'
              ? hpRatio < 0.65 || mpRatio < 0.45
              : sRune === 'damage'
                ? nearEnemyHero || this.countAlliedCreepsNear(h.x, h.z, enemyTeam, 12) >= 2
                : nearEnemyHero || hpRatio < 0.50 || Boolean(h.aiRotateTargetId);
        if (shouldPop) this.activateStoredRune(h, bSlot);
      }
    }

    // Consumable sustain purchase & proactive usage
    if (h.inventory && (h.hexTimer ?? 0) <= 0) {
      const hasSalve = inv.some((s) => s && s.itemId === 'salve');
      const hasTango = inv.some((s) => s && s.itemId === 'tango' && (s.charges ?? 0) > 0);
      const hasKlyarik = inv.some((s) => s && s.itemId === 'klyarik');
      const hasBottleWithCharge = inv.some((s) => s && s.itemId === 'bottle' && (s.charges ?? 0) > 0);

      if (this.matchTime < 600 && hpRatio < 0.65 && !hasHealActive && !hasSalve && !hasTango && !hasBottleWithCharge && hasFreeSlot) {
        if (hpRatio < 0.50 && (h.gold ?? 0) >= 110) this.buyItemForEntity(h, 'salve', true);
        else if ((h.gold ?? 0) >= 90) this.buyItemForEntity(h, 'tango', true);
      }
      if (this.matchTime < 600 && mpRatio < 0.30 && !hasMpActive && !hasKlyarik && !hasBottleWithCharge && hasFreeSlot && (h.gold ?? 0) >= 50) {
        this.buyItemForEntity(h, 'klyarik', true);
      }

      if (!hasHealActive && hpRatio < 0.62) {
        const salveIdx = inv.findIndex((s) => s && s.itemId === 'salve' && s.cooldownLeft <= 0);
        if (salveIdx !== -1) this.executeActiveItem(h, salveIdx, { x: h.x, z: h.z }, true);
        else {
          const bottleIdx = inv.findIndex((s) => s && s.itemId === 'bottle' && s.cooldownLeft <= 0 && !s.storedRune && (s.charges ?? 0) > 0);
          if (bottleIdx !== -1) this.executeActiveItem(h, bottleIdx, { x: h.x, z: h.z }, true);
        }
      }
      if (!hasMpActive && mpRatio < 0.38) {
        const bottleMpIdx = inv.findIndex((s) => s && s.itemId === 'bottle' && s.cooldownLeft <= 0 && !s.storedRune && (s.charges ?? 0) > 0);
        if (bottleMpIdx !== -1) this.executeActiveItem(h, bottleMpIdx, { x: h.x, z: h.z }, true);
      }
      if (!hasHealActive && hpRatio < 0.78) {
        const tangoIdx = inv.findIndex((s) => s && s.itemId === 'tango' && s.cooldownLeft <= 0 && (s.charges ?? 0) > 0);
        if (tangoIdx !== -1) {
          const nearTree = this.findNearestTree(h.x, h.z, 7.5);
          if (nearTree) this.executeActiveItem(h, tangoIdx, { x: nearTree.x, z: nearTree.z }, false);
        }
      }
      if (!hasMpActive && mpRatio < 0.32) {
        const kIdx = inv.findIndex((s) => s && s.itemId === 'klyarik' && s.cooldownLeft <= 0);
        if (kIdx !== -1) this.executeActiveItem(h, kIdx, { x: h.x, z: h.z }, true);
      }
      if ((hpRatio < 0.58 || mpRatio < 0.32) && (h.hexTimer ?? 0) <= 0) {
        const wandIdx = inv.findIndex(
          (s) => s && (s.itemId === 'magic_wand' || s.itemId === 'stick') && s.cooldownLeft <= 0 && (s.charges ?? 0) >= 3,
        );
        if (wandIdx !== -1) this.executeActiveItem(h, wandIdx, { x: h.x, z: h.z }, true);
      }
      if (mpRatio < 0.42 && hpRatio > 0.45 && (h.hexTimer ?? 0) <= 0) {
        const seIdx = inv.findIndex((s) => s && s.itemId === 'soul_eater' && s.cooldownLeft <= 0);
        if (seIdx !== -1) this.executeActiveItem(h, seIdx, { x: h.x, z: h.z }, true);
      }
      // Power Treads smart switching
      const treadsIdx = inv.findIndex((s) => s && s.itemId === 'power_treads');
      if (treadsIdx !== -1) {
        const slot = inv[treadsIdx]!;
        const primAttr: 'str' | 'int' | 'agi' =
          h.primaryAttribute === 'Intelligence' ? 'int' : h.primaryAttribute === 'Agility' ? 'agi' : 'str';
        const wantAttr: 'str' | 'int' | 'agi' = hpRatio < 0.48 ? 'str' : mpRatio < 0.32 ? 'int' : primAttr;
        if ((slot.treadsAttr ?? 'str') !== wantAttr) {
          slot.treadsAttr = wantAttr;
          this.recalcHeroStats(h);
        }
      }
      // Arcane boots
      if (canAct) {
        const arcaneIdx = inv.findIndex(
          (s) => s && s.itemId === 'arcane_boots' && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0,
        );
        if (arcaneIdx !== -1) {
          let needArcane = mpMax - (h.mana ?? 0) >= 135;
          if (!needArcane) {
            for (const ally of this.aliveHeroes) {
              if (!ally.alive || ally.isIllusion || ally.team !== h.team || ally.id === h.id) continue;
              if (Math.hypot(ally.x - h.x, ally.z - h.z) <= 13 && (ally.maxMana ?? 0) - (ally.mana ?? 0) >= 140) {
                needArcane = true;
                break;
              }
            }
          }
          if (needArcane) this.executeActiveItem(h, arcaneIdx, { x: h.x, z: h.z }, true);
        }
      }
    }

    // Core item builds (throttled lightly, buys components properly, NEVER stalls on unaffordable item!)
    if (h.inventory && (h.gold ?? 0) >= 200 && Math.random() < 0.08) {
      const attr = h.primaryAttribute ?? 'Strength';
      const isSupport = h.teamRole === 4 || h.teamRole === 5;
      const isMid = h.teamRole === 2;
      const scepterPriorityHeroes = new Set<HeroClassId>([
        'spectre', 'arc_warden', 'furion', 'tiny', 'shadow_fiend', 'storm_spirit',
        'ember_spirit', 'necrophos', 'shadow_demon', 'ogre_magi', 'engineer', 'chronomancer',
        'naga_siren', 'broodmother', 'mage', 'titan', 'berserker', 'paladin', 'earth_spirit',
      ]);
      const wantsScepter = Boolean(h.classId && scepterPriorityHeroes.has(h.classId));
      const buildOrder = isSupport
        ? [
            attr === 'Intelligence' ? 'null_talisman' : 'bracer',
            'magic_wand',
            h.teamRole === 5 ? 'tranquil_boots' : 'arcane_boots',
            'force_stick',
            ...(wantsScepter ? ['zhroliks_scepter'] : []),
            'aether_scythe',
            'magic_armor',
            'traveler_boots',
            'magic_breaker',
          ]
        : attr === 'Intelligence'
          ? [
              ...(isMid && this.matchTime < 420 ? ['bottle'] : []),
              'null_talisman',
              'boots',
              'magic_wand',
              'arcane_boots',
              ...(wantsScepter ? ['zhroliks_scepter'] : []),
              'solik_dagger',
              'dagon_1',
              'orchid_malevolence',
              'aether_scythe',
              'traveler_boots',
              'magic_armor',
              'dagon_3',
              'dagon_5',
            ]
          : attr === 'Agility'
            ? h.isRanged
              ? [
                  ...(isMid && this.matchTime < 420 ? ['bottle'] : []),
                  'wraith_band',
                  'boots',
                  'magic_wand',
                  'power_treads',
                  'maelstrom',
                  ...(wantsScepter ? ['zhroliks_scepter'] : []),
                  'diffusal_blade',
                  'crystalys',
                  'butterfly',
                  'mjollnir',
                  'daedalus',
                  'magic_breaker',
                  'satanic',
                  'traveler_boots',
                ]
              : [
                  ...(isMid && this.matchTime < 420 ? ['bottle'] : []),
                  'wraith_band',
                  'boots',
                  'magic_wand',
                  'phase_boots',
                  'manta_style',
                  ...(wantsScepter ? ['zhroliks_scepter'] : []),
                  'diffusal_blade',
                  'skull_basher',
                  'butterfly',
                  'daedalus',
                  'magic_breaker',
                  'satanic',
                  'traveler_boots',
                ]
            : [
                ...(isMid && this.matchTime < 420 ? ['bottle'] : []),
                'bracer',
                'boots',
                'magic_wand',
                'phase_boots',
                'solik_dagger',
                ...(wantsScepter ? ['zhroliks_scepter'] : []),
                'battle_fury',
                'skull_basher',
                'desolator',
                'magic_breaker',
                'heart_of_tarrasque',
                'satanic',
                'traveler_boots',
              ];

      const courierSlots =
        Array.from(this.entities.values()).find(
          (e) => e.alive && e.kind === 'courier' && (e.ownerId === h.id || e.courierTargetHeroId === h.id),
        )?.courierItems ?? [];
      const allOwned = [...h.inventory, ...(h.stash ?? []), ...courierSlots];
      const hasItemEverywhere = (id: string) => allOwned.some((s) => s && s.itemId === id);
      const hasUpgradedBoots = ['traveler_boots', 'power_treads', 'phase_boots', 'arcane_boots', 'tranquil_boots'].some(hasItemEverywhere);
      const sellCheapestStarter = () => {
        if (h.inventory!.some((s) => s === null)) return;
        const starterOrder = ['tango', 'salve', 'klyarik', 'iron_branch', 'faerie_fire', 'mango', 'stick', 'bracer', 'wraith_band', 'null_talisman', 'bottle'];
        for (const sid of starterOrder) {
          const sIdx = h.inventory!.findIndex((s) => s && s.itemId === sid);
          if (sIdx !== -1) {
            this.sellItemForEntity(h, sIdx, true);
            break;
          }
        }
      };

      for (const wantId of buildOrder) {
        if (hasItemEverywhere(wantId)) continue;
        if (wantId === 'boots' && hasUpgradedBoots) continue;
        if (wantId === 'maelstrom' && hasItemEverywhere('mjollnir')) continue;
        if (wantId === 'crystalys' && hasItemEverywhere('daedalus')) continue;
        if (wantId === 'diffusal_blade' && hasItemEverywhere('diffusal_blade_2')) continue;
        if (wantId.startsWith('dagon_')) {
          const wantLvl = Number(wantId.split('_')[1]) || 1;
          if (allOwned.some((s) => s && s.itemId.startsWith('dagon_') && (Number(s.itemId.split('_')[1]) || 0) >= wantLvl)) continue;
        }
        const { total } = this.getEffectiveItemCostForEntity(h, wantId);
        if ((h.gold ?? 0) >= total) {
          sellCheapestStarter();
          if (this.buyItemForEntity(h, wantId, true)) break;
        }
        const def = ITEMS_BY_ID[wantId];
        if (def?.components) {
          // Count required vs already-owned copies so multi-copy recipes (Desolator 2x Mithril Blade, Refresher 2x Perseverance) buy all copies!
          const neededCounts = new Map<string, number>();
          for (const cid of def.components) neededCounts.set(cid, (neededCounts.get(cid) ?? 0) + 1);
          let boughtComp = false;
          for (const [cid, needQty] of neededCounts) {
            const haveQty = allOwned.filter((s) => s && s.itemId === cid).length;
            if (haveQty < needQty && (h.gold ?? 0) >= (ITEMS_BY_ID[cid]?.cost ?? 9999)) {
              sellCheapestStarter();
              if (this.buyItemForEntity(h, cid, true)) {
                boughtComp = true;
                break;
              }
            }
          }
          if (boughtComp) break;
        }
        // Only stop buying if this is an essential cheap early item; otherwise try next item / component
        if ((ITEMS_BY_ID[wantId]?.cost ?? 9999) < 1200 && this.matchTime < 300) break;
      }
      // Keep a TP Scroll in inventory for urgent defense / safe escapes!
      if (
        this.matchTime >= 50 &&
        !hasItemEverywhere('traveler_boots') &&
        !hasItemEverywhere('tp_scroll') &&
        (h.gold ?? 0) >= 100 &&
        h.inventory.some((s) => s === null)
      ) {
        this.buyItemForEntity(h, 'tp_scroll', true);
      }
      if ((h.stash ?? []).some((s) => s !== null)) {
        this.courierDeliverForHero(h);
      }
    }

    // ------------------------------------------------------------------
    // 3. Helper spatial & threat calculators
    // ------------------------------------------------------------------
    const backTowardFountain = (dist: number): Vec2 => {
      const dx = fountain.x - h.x;
      const dz = fountain.z - h.z;
      const len = Math.hypot(dx, dz) || 1;
      return {
        x: THREE.MathUtils.clamp(h.x + (dx / len) * dist, -MAP_HALF + 3, MAP_HALF - 3),
        z: THREE.MathUtils.clamp(h.z + (dz / len) * dist, -MAP_HALF + 3, MAP_HALF - 3),
      };
    };
    const awayFromPoint = (px: number, pz: number, dist: number): Vec2 => {
      const dx = h.x - px;
      const dz = h.z - pz;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) return backTowardFountain(dist);
      return {
        x: THREE.MathUtils.clamp(px + (dx / len) * dist, -MAP_HALF + 3, MAP_HALF - 3),
        z: THREE.MathUtils.clamp(pz + (dz / len) * dist, -MAP_HALF + 3, MAP_HALF - 3),
      };
    };
    const findUncoveredEnemyTower = (px: number, pz: number, margin: number): Entity | null => {
      for (let i = 0; i < this.aliveTowers.length; i++) {
        const tw = this.aliveTowers[i];
        if (!tw.alive || tw.team === h.team || tw.team === 'neutral') continue;
        if (Math.hypot(px - tw.x, pz - tw.z) < tw.attackRange + margin) {
          if (tw.targetId === h.id) return tw;
          const creepsTanking = this.countAlliedCreepsNear(tw.x, tw.z, h.team as Team, tw.attackRange + 0.6);
          if (creepsTanking < 2) return tw;
        }
      }
      return null;
    };

    const getStagedTowerSpot = (tw: Entity, distMargin: number, laneHint?: LaneId): Vec2 => {
      let outX = fountain.x - tw.x;
      let outZ = fountain.z - tw.z;
      const useLane = laneHint ?? tw.lane ?? h.aiLane;
      const wps = useLane ? LANE_WAYPOINTS[useLane] : null;
      if (wps && wps.length >= 2) {
        let bestIdx = 0;
        let bestD = Infinity;
        for (let i = 0; i < wps.length; i++) {
          const d = Math.hypot(wps[i].x - tw.x, wps[i].z - tw.z);
          if (d < bestD) {
            bestD = d;
            bestIdx = i;
          }
        }
        const prevIdx = THREE.MathUtils.clamp(bestIdx + (h.team === 'radiant' ? -1 : 1), 0, wps.length - 1);
        const wx = wps[prevIdx].x - tw.x;
        const wz = wps[prevIdx].z - tw.z;
        if (Math.hypot(wx, wz) > 3.0) {
          outX = wx;
          outZ = wz;
        }
      }
      const len = Math.hypot(outX, outZ) || 1;
      const nx = outX / len;
      const nz = outZ / len;
      const px = -nz;
      const pz = nx;
      const spreadIdx = (h.teamRole ?? 3) - 3;
      const waitDist = tw.attackRange + distMargin + (h.isRanged ? 2.2 : 0) + Math.abs(spreadIdx) * 0.8;
      return {
        x: THREE.MathUtils.clamp(tw.x + nx * waitDist + px * spreadIdx * 2.8, -MAP_HALF + 4, MAP_HALF - 4),
        z: THREE.MathUtils.clamp(tw.z + nz * waitDist + pz * spreadIdx * 2.8, -MAP_HALF + 4, MAP_HALF - 4),
      };
    };

    const clampGoalOutsideTower = (goal: Vec2, laneHint?: LaneId): Vec2 => {
      const tw = findUncoveredEnemyTower(goal.x, goal.z, 2.2);
      return tw ? getStagedTowerSpot(tw, 4.2, laneHint) : goal;
    };

    // Real local combat power evaluation (compares HP, level, count, damage!)
    let allyPower = (h.level ?? 1) * (0.45 + hpRatio * 0.75);
    let enemyPower = 0;
    let allyHeroesNear = 0;
    let enemyHeroesNear = 0;
    let hurtAllyNear: Entity | null = null;
    let lowestVisibleEnemyHero: Entity | null = null;
    const alliedFocusTargetIds = new Set<string>();
    for (const ent of this.aliveHeroes) {
      if (!ent.alive || ent.id === h.id) continue;
      if (ent.team !== h.team && ent.team !== 'neutral' && !ent.isIllusion && this.isEntityVisibleToTeam(ent, h.team)) {
        if (!lowestVisibleEnemyHero || ent.hp / Math.max(1, ent.maxHp) < lowestVisibleEnemyHero.hp / Math.max(1, lowestVisibleEnemyHero.maxHp)) {
          lowestVisibleEnemyHero = ent;
        }
      }
      const d = Math.hypot(ent.x - h.x, ent.z - h.z);
      if (d > 23) continue;
      const eHp = ent.hp / Math.max(1, ent.maxHp);
      const pw = (ent.level ?? 1) * (0.4 + eHp * 0.75) * (ent.isIllusion ? 0.35 : 1);
      if (ent.team === h.team) {
        allyPower += pw;
        if (!ent.isIllusion) allyHeroesNear++;
        if (ent.targetId) alliedFocusTargetIds.add(ent.targetId);
        if (!ent.isIllusion && eHp < 0.45 && (!hurtAllyNear || ent.hp < hurtAllyNear.hp)) hurtAllyNear = ent;
      } else if (ent.team !== 'neutral') {
        enemyPower += pw;
        if (!ent.isIllusion) enemyHeroesNear++;
      }
    }

    // ------------------------------------------------------------------
    // 4. Smart retreat & survival (runs IMMEDIATELY every frame)
    // ------------------------------------------------------------------
    const hasHealNow = hasHealActive || inv.some((s) => s && (s.itemId === 'salve' || (s.itemId === 'bottle' && (s.charges ?? 0) > 0)));
    const outnumberedHard = enemyPower > allyPower * 1.4 && enemyHeroesNear >= 1;
    const retreatThresh = outnumberedHard ? 0.48 : enemyHeroesNear > 0 ? 0.31 : 0.24;
    const leaveFountainThresh = Math.hypot(h.x - fountain.x, h.z - fountain.z) < 16 ? 0.90 : 0.72;
    if ((hpRatio < retreatThresh && !hasHealNow) || (h.aiState === 'retreat' && hpRatio < leaveFountainThresh && !(hpRatio >= 0.56 && hasHealNow && enemyHeroesNear === 0))) {
      h.aiState = 'retreat';
      h.aiIntent = 'retreat';
      h.targetId = null;
      h.attackMoveDest = null;
      // Threat-avoiding retreat vector: blend fountain direction with repulsion away from close enemy heroes!
      let rx = fountain.x - h.x;
      let rz = fountain.z - h.z;
      const rLen = Math.hypot(rx, rz) || 1;
      rx /= rLen;
      rz /= rLen;
      for (const eh of this.aliveHeroes) {
        if (!eh.alive || eh.team !== enemyTeam || eh.isIllusion) continue;
        const edx = h.x - eh.x;
        const edz = h.z - eh.z;
        const ed = Math.hypot(edx, edz);
        if (ed > 0.2 && ed < 16) {
          const w = ((16 - ed) / 16) * 1.35;
          rx += (edx / ed) * w;
          rz += (edz / ed) * w;
        }
      }
      const blendLen = Math.hypot(rx, rz) || 1;
      const escapeDest: Vec2 =
        rLen > 24 && enemyHeroesNear > 0
          ? {
              x: THREE.MathUtils.clamp(h.x + (rx / blendLen) * 18, -MAP_HALF + 3, MAP_HALF - 3),
              z: THREE.MathUtils.clamp(h.z + (rz / blendLen) * 18, -MAP_HALF + 3, MAP_HALF - 3),
            }
          : { x: fountain.x, z: fountain.z };

      if (canAct) {
        // Bloodstone pocket suicide when doomed
        if (hpRatio < 0.12 && enemyHeroesNear >= 1) {
          const bsIdx = inv.findIndex((s) => s && s.itemId === 'bloodstone' && s.cooldownLeft <= 0);
          if (bsIdx !== -1) {
            this.executeActiveItem(h, bsIdx, { x: h.x, z: h.z }, true);
            return;
          }
        }
        const phaseIdx = inv.findIndex((s) => s && s.itemId === 'phase_boots' && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0);
        if (phaseIdx !== -1) this.executeActiveItem(h, phaseIdx, { x: h.x, z: h.z }, true);
        const drumIdx = inv.findIndex((s) => s && s.itemId === 'warden_drum' && s.cooldownLeft <= 0);
        if (drumIdx !== -1 && enemyHeroesNear >= 1) this.executeActiveItem(h, drumIdx, { x: h.x, z: h.z }, true);
        const forceIdx = inv.findIndex((s) => s && s.itemId === 'force_stick' && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0);
        if (forceIdx !== -1 && enemyHeroesNear >= 1) {
          h.rotation = Math.atan2(escapeDest.x - h.x, escapeDest.z - h.z);
          this.executeActiveItem(h, forceIdx, { x: h.x, z: h.z }, true);
        }
        if (h.classId && (h.silencedTimer ?? 0) <= 0 && enemyHeroesNear >= 1) {
          const eAbs = HERO_CLASSES[h.classId].abilities;
          for (let ei = 0; ei < eAbs.length; ei++) {
            const eab = eAbs[ei];
            if (!eab || eab.isPassive || (h.abilityLevels?.[ei] ?? 0) <= 0 || (h.abilityCooldowns?.[ei] ?? 0) > 0) continue;
            if ((h.mana ?? 0) < eab.manaCost) continue;
            if (eab.id === 'shadowstep' || eab.id === 'ball_lightning' || eab.id === 'fire_remnant' || eab.id === 'rolling_boulder') {
              const ang = Math.atan2(escapeDest.z - h.z, escapeDest.x - h.x);
              this.castAbility(h, ei, {
                x: THREE.MathUtils.clamp(h.x + Math.cos(ang) * 14, -MAP_HALF + 3, MAP_HALF - 3),
                z: THREE.MathUtils.clamp(h.z + Math.sin(ang) * 14, -MAP_HALF + 3, MAP_HALF - 3),
              });
              break;
            }
            if (eab.id === 'ghost_shroud' || eab.id === 'flame_guard' || eab.id === 'obsidian_shell' || eab.id === 'aegis') {
              this.castAbility(h, ei, { x: h.x, z: h.z });
              break;
            }
          }
        }
        const distF = Math.hypot(h.x - fountain.x, h.z - fountain.z);
        if (distF > 42 && (h.tpTimer ?? 0) <= 0) {
          const blinkIdx = inv.findIndex((s) => s && s.itemId === 'solik_dagger' && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0);
          if (blinkIdx !== -1) this.executeActiveItem(h, blinkIdx, escapeDest, false);
          if (!this.hasEnemyHeroNear(h.x, h.z, enemyTeam, 10.5)) {
            const tpIdx = inv.findIndex(
              (s) =>
                s &&
                (s.itemId === 'traveler_boots' || s.itemId === 'tp_scroll') &&
                Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0 &&
                (h.mana ?? 0) >= 60,
            );
            if (tpIdx !== -1) {
              this.executeActiveItem(h, tpIdx, fountain, true);
              return;
            }
          }
        }
      }
      h.moveDest = escapeDest;
      return;
    }
    h.aiState = 'push';

    // Dodge hostile AoE ground zones
    const dangerKinds = new Set(['meteor', 'storm', 'march', 'consecration', 'wind_vortex', 'delay_burst']);
    for (const z of this.zones) {
      if (z.team === h.team || z.team === 'neutral' || !dangerKinds.has(z.kind)) continue;
      if (Math.hypot(h.x - z.x, h.z - z.z) < z.radius + 1.0 && hpRatio < 0.88) {
        const esc = awayFromPoint(z.x, z.z, z.radius + 4.2);
        h.moveDest = esc;
        h.targetId = null;
        return;
      }
    }

    // Immediate global hero abilities & teamplay saves (even outside close combat!)
    if (canAct && h.classId && (h.silencedTimer ?? 0) <= 0) {
      const abCfg = HERO_CLASSES[h.classId].abilities;
      if (hurtAllyNear) {
        for (const idx of [3, 1, 0]) {
          const ab = abCfg[idx];
          if (!ab || ab.isPassive || (h.abilityLevels?.[idx] ?? 0) <= 0 || (h.abilityCooldowns?.[idx] ?? 0) > 0 || (h.mana ?? 0) < ab.manaCost) continue;
          if (ab.id === 'wrath' || ab.id === 'aegis' || ab.id === 'song_of_siren' || ab.id === 'hammer' || ab.id === 'death_pulse') {
            this.castAbility(h, idx, { x: hurtAllyNear.x, z: hurtAllyNear.z });
            break;
          }
        }
        const urnAllyIdx = inv.findIndex((s) => s && s.itemId === 'urn_of_shadows' && s.cooldownLeft <= 0 && (s.charges ?? 0) > 0);
        if (urnAllyIdx !== -1 && Math.hypot(hurtAllyNear.x - h.x, hurtAllyNear.z - h.z) <= 13.5 && (hurtAllyNear.urnHealTimer ?? 0) <= 0) {
          this.executeActiveItem(h, urnAllyIdx, { x: hurtAllyNear.x, z: hurtAllyNear.z }, false);
        }
      }
      // Furion global Wrath of Nature to snipe low-HP enemies or accelerate teamfights
      if (h.classId === 'furion' && (h.abilityLevels?.[3] ?? 0) > 0 && (h.abilityCooldowns?.[3] ?? 0) <= 0 && (h.mana ?? 0) >= abCfg[3].manaCost) {
        if (lowestVisibleEnemyHero && lowestVisibleEnemyHero.hp / Math.max(1, lowestVisibleEnemyHero.maxHp) < (h.hasScepter ? 0.55 : 0.38)) {
          this.castAbility(h, 3, { x: lowestVisibleEnemyHero.x, z: lowestVisibleEnemyHero.z });
        }
      }
      // Spectre global Haunt + D Reality to jump onto low-HP isolated target!
      if (h.classId === 'spectre') {
        if ((h.abilityLevels?.[3] ?? 0) > 0 && (h.abilityCooldowns?.[3] ?? 0) <= 0 && (h.mana ?? 0) >= abCfg[3].manaCost) {
          if (lowestVisibleEnemyHero && hpRatio > 0.62 && lowestVisibleEnemyHero.hp / Math.max(1, lowestVisibleEnemyHero.maxHp) < 0.45) {
            this.castAbility(h, 3, { x: h.x, z: h.z });
          }
        }
        if (hpRatio > 0.58 && (h.subCdD ?? 0) <= 0) {
          let bestHaunt: Entity | null = null;
          let bestHauntHpPct = 0.48;
          for (const e of this.entities.values()) {
            if (!e.alive || !e.isIllusion || !e.isHauntIllusion || e.ownerId !== h.id) continue;
            const tgt = e.targetId ? this.entities.get(e.targetId) : undefined;
            if (!tgt || !tgt.alive) continue;
            const tHp = tgt.hp / Math.max(1, tgt.maxHp);
            if (tHp < bestHauntHpPct && !findUncoveredEnemyTower(e.x, e.z, 1.5)) {
              bestHauntHpPct = tHp;
              bestHaunt = e;
            }
          }
          if (bestHaunt) {
            this.castSubAbilityForEntity(h, 'D', { x: bestHaunt.x, z: bestHaunt.z });
          }
        }
      }
      // Ogre Magi Bloodlust on allied core or self
      if (h.classId === 'ogre_magi' && (h.abilityLevels?.[2] ?? 0) > 0 && (h.abilityCooldowns?.[2] ?? 0) <= 0 && (h.mana ?? 0) >= abCfg[2].manaCost && mpRatio > 0.35) {
        const coreAlly = this.aliveHeroes.find(
          (a) => a.alive && a.team === h.team && !a.isIllusion && (a.bloodlustTimer ?? 0) <= 2 && Math.hypot(a.x - h.x, a.z - h.z) <= 12 && (a.id === h.id || a.teamRole === 1 || a.teamRole === 2),
        );
        if (coreAlly) this.castAbility(h, 2, { x: coreAlly.x, z: coreAlly.z });
      }
    }

    // Instant tower aggro drop: real players IMMEDIATELY step out when a tower locks onto them!
    for (let i = 0; i < this.aliveTowers.length; i++) {
      const tw = this.aliveTowers[i];
      if (!tw.alive || tw.team !== enemyTeam) continue;
      if (tw.targetId === h.id && Math.hypot(h.x - tw.x, h.z - tw.z) < tw.attackRange + 2.5) {
        const lethalKillNow =
          hpRatio >= 0.42 &&
          this.aliveHeroes.some(
            (eh) =>
              eh.alive &&
              eh.team === enemyTeam &&
              !eh.isIllusion &&
              eh.hp / Math.max(1, eh.maxHp) <= 0.14 &&
              Math.hypot(eh.x - h.x, eh.z - h.z) <= h.attackRange + eh.radius + 1.5,
          );
        if (!lethalKillNow) {
          h.targetId = null;
          h.attackMoveDest = null;
          h.moveDest = getStagedTowerSpot(tw, 5.2);
          return;
        }
      }
    }

    // Immediate retreat out of uncovered enemy tower (unless diving for a guaranteed low-HP kill!)
    const dangerTower = findUncoveredEnemyTower(h.x, h.z, 1.6);
    if (dangerTower) {
      const canFinishKillUnderTower =
        hpRatio >= 0.48 &&
        dangerTower.targetId !== h.id &&
        this.aliveHeroes.some(
          (eh) =>
            eh.alive &&
            eh.team === enemyTeam &&
            !eh.isIllusion &&
            eh.hp / Math.max(1, eh.maxHp) <= 0.18 &&
            Math.hypot(eh.x - h.x, eh.z - h.z) <= Math.max(10, h.attackRange + 3),
        );
      if (!canFinishKillUnderTower) {
        h.targetId = null;
        h.attackMoveDest = null;
        h.moveDest = getStagedTowerSpot(dangerTower, 4.6);
        return;
      }
    }

    // ------------------------------------------------------------------
    // 5. Combat target acquisition (longer chase leash, lethal dives, last-hitting!)
    // ------------------------------------------------------------------
    const enemyCreepsNear = this.countAlliedCreepsNear(h.x, h.z, enemyTeam, 10.5);
    const alliedCreepsNear = this.countAlliedCreepsNear(h.x, h.z, h.team as Team, 14.0);
    const isTankyOrLate = (h.level ?? 1) >= 7 || hpRatio > 0.72;

    let bestTarget: Entity | null = null;
    let bestScore = -Infinity;
    const scanRadSq = 28 * 28;
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.team === h.team || ent.team === 'neutral') continue;
      if (this.isUntargetableByUnits(ent)) continue;
      const dx = ent.x - h.x;
      const dz = ent.z - h.z;
      if (dx * dx + dz * dz > scanRadSq) continue;
      const d = Math.hypot(dx, dz);
      // Only chase heroes past 19 units if they're wounded/killable or already our target
      if (ent.kind !== 'hero' && d > 19) continue;
      if (ent.kind === 'hero' && d > 20 && ent.hp / Math.max(1, ent.maxHp) > 0.45 && ent.id !== h.targetId) continue;
      if (ent.kind === 'ancient' && !this.isAncientVulnerable(ent.team as Team)) continue;
      if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, h.team)) continue;
      if (!this.isEntityVisibleToTeam(ent, h.team)) continue;

      const eHpPct = ent.hp / Math.max(1, ent.maxHp);
      const isOutsideTowerHit = h.isRanged && d <= h.attackRange + ent.radius * 0.7 && !findUncoveredEnemyTower(h.x, h.z, 1.5);
      const lethalHeroDive = ent.kind === 'hero' && !ent.isIllusion && eHpPct <= 0.18 && hpRatio >= 0.48 && d <= 14;
      if (ent.kind === 'tower') {
        const alliedCreeps = this.countAlliedCreepsNear(ent.x, ent.z, h.team as Team, ent.attackRange + 0.6);
        if (alliedCreeps === 0 && !((h.level ?? 1) >= 12 && hpRatio > 0.7 && ent.hp < ent.maxHp * 0.25)) continue;
      } else if (findUncoveredEnemyTower(ent.x, ent.z, 1.6) && !isOutsideTowerHit && !lethalHeroDive) {
        continue;
      }

      let score = 26 - d * 0.85;
      if (ent.kind === 'hero') {
        const isSquishy = ent.primaryAttribute === 'Intelligence' || ent.isRanged;
        const isChanneling = (ent.tpTimer ?? 0) > 0 || (ent.rearmTimer ?? 0) > 0;
        if (eHpPct < 0.22) score += 92;
        else if (isChanneling) score += 78;
        else if ((ent.hexTimer ?? 0) > 0 || ent.stunTimer > 0) score += 58;
        else if (alliedFocusTargetIds.has(ent.id)) score += 46;
        else if (hurtAllyNear && Math.hypot(ent.x - hurtAllyNear.x, ent.z - hurtAllyNear.z) < 11) score += 42;
        else if (ent.isIllusion) score += 6;
        else score += isSquishy ? 34 : 24;
        if (outnumberedHard && eHpPct > 0.35) score -= 26;
        if (ent.id === h.targetId && (h.aiTargetCommitTimer ?? 0) > 0) score += 16;
      } else if (ent.kind === 'creep') {
        const isSup = h.teamRole === 4 || h.teamRole === 5;
        let alliedCoreNear = false;
        if (isSup) {
          for (const ally of this.aliveHeroes) {
            if (ally.team === h.team && ally.id !== h.id && (ally.teamRole === 1 || ally.teamRole === 2 || ally.teamRole === 3) && Math.hypot(ally.x - ent.x, ally.z - ent.z) < 12) {
              alliedCoreNear = true;
              break;
            }
          }
        }
        const effectiveHit = Math.max(h.damage * 1.18, 70);
        if (ent.hp <= effectiveHit) {
          score += alliedCoreNear ? -4 : ent.isRangedCreep ? 74 : ent.isSiegeCreep ? 78 : 66;
        } else if (this.matchTime < 300 && alliedCreepsNear >= 2 && ent.hp > ent.maxHp * 0.45 && enemyHeroesNear >= 1) {
          // Early laning last-hit discipline: don't mindlessly shove healthy creeps while enemy hero is right there!
          score -= 18;
        } else if (alliedCreepsNear > 0 || enemyCreepsNear <= 2 || isTankyOrLate) {
          score += ent.isRangedCreep ? 18 : 12;
        } else {
          score -= 10;
        }
      } else if (ent.kind === 'tower') {
        score += (ent.tier === 4 ? 42 : 28) + (this.matchTime >= 240 ? 22 : 0);
      } else if (ent.kind === 'barracks') {
        score += this.matchTime >= 240 ? 48 : 30;
      } else if (ent.kind === 'ancient') {
        score += 80;
      } else if (ent.kind === 'courier') {
        score += 56;
      } else if (ent.kind === 'spiderling') {
        score += 20;
      }

      if (score > bestScore) {
        bestScore = score;
        bestTarget = ent;
      }
    }

    // Back off briefly if outnumbered by creeps early without any allied creeps tanking
    if (!bestTarget && enemyCreepsNear >= 3 && alliedCreepsNear === 0 && !isTankyOrLate) {
      h.targetId = null;
      h.attackMoveDest = null;
      h.moveDest = backTowardFountain(8.0);
      return;
    }

    // ------------------------------------------------------------------
    // 6. Combat execution: smart kiting, items & hero-specific combos
    // ------------------------------------------------------------------
    if (bestTarget && bestScore > -10) {
      const dist = Math.hypot(bestTarget.x - h.x, bestTarget.z - h.z);
      const isHero = bestTarget.kind === 'hero';
      const eHpPct = bestTarget.hp / Math.max(1, bestTarget.maxHp);
      if (isHero && bestTarget.id !== h.targetId) h.aiTargetCommitTimer = 1.25;

      // Aggressive Blink Dagger initiation onto killable/channeling/teamfight enemies
      if (canAct && isHero && dist > 8.5 && dist < 21.5 && hpRatio > 0.56 && !outnumberedHard) {
        const bIdx = inv.findIndex((s) => s && s.itemId === 'solik_dagger' && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0);
        const wantBlink = eHpPct < 0.55 || (bestTarget.tpTimer ?? 0) > 0 || (bestTarget.rearmTimer ?? 0) > 0 || (allyHeroesNear >= enemyHeroesNear && h.teamRole !== 5);
        if (bIdx !== -1 && wantBlink && (!findUncoveredEnemyTower(bestTarget.x, bestTarget.z, 1.8) || eHpPct < 0.2)) {
          this.executeActiveItem(h, bIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
      }

      // Human-like orb-walking: ranged heroes kite melee/threats; melee heroes stutter-step ahead of fleeing targets!
      if (h.isRanged && isHero && eHpPct > 0.25 && dist < Math.min(7.8, h.attackRange * 0.72) && (!bestTarget.isRanged || hpRatio < 0.78)) {
        if (h.attackTimer > 0.14) {
          const kitePt = awayFromPoint(bestTarget.x, bestTarget.z, Math.min(h.attackRange * 0.9, dist + 4.2));
          if (!findUncoveredEnemyTower(kitePt.x, kitePt.z, 2.0)) {
            h.moveDest = kitePt;
            h.targetId = null;
          } else {
            h.moveDest = null;
            h.targetId = bestTarget.id;
          }
        } else {
          h.moveDest = null;
          h.targetId = bestTarget.id;
        }
      } else if (!h.isRanged && isHero && h.attackTimer > 0.18 && dist < h.attackRange + bestTarget.radius + 3.8 && Math.hypot(bestTarget.vx, bestTarget.vz) > 1.2) {
        const leadX = THREE.MathUtils.clamp(bestTarget.x + bestTarget.vx * 0.35, -MAP_HALF + 3, MAP_HALF - 3);
        const leadZ = THREE.MathUtils.clamp(bestTarget.z + bestTarget.vz * 0.35, -MAP_HALF + 3, MAP_HALF - 3);
        if (!findUncoveredEnemyTower(leadX, leadZ, 1.8) || eHpPct < 0.18) {
          h.moveDest = { x: leadX, z: leadZ };
          h.targetId = null;
        } else {
          h.moveDest = null;
          h.targetId = bestTarget.id;
        }
      } else {
        h.moveDest = null;
        h.targetId = bestTarget.id;
      }

      // Active offensive/defensive items vs heroes
      if (canAct && isHero && !bestTarget.isIllusion) {
        const phaseIdx = inv.findIndex((s) => s && s.itemId === 'phase_boots' && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0);
        if (phaseIdx !== -1 && dist > h.attackRange + 0.5 && dist < 18) this.executeActiveItem(h, phaseIdx, { x: h.x, z: h.z }, true);
        if (hpRatio < 0.65 && enemyHeroesNear >= 1) {
          const bkbIdx = inv.findIndex((s) => s && s.itemId === 'magic_breaker' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 50);
          if (bkbIdx !== -1) this.executeActiveItem(h, bkbIdx, { x: h.x, z: h.z }, true);
        }
        if (hpRatio < 0.48 && dist < 8.0) {
          const satIdx = inv.findIndex((s) => s && s.itemId === 'satanic' && s.cooldownLeft <= 0);
          if (satIdx !== -1) this.executeActiveItem(h, satIdx, { x: h.x, z: h.z }, true);
        }
        if (hpRatio > 0.50 && dist < 10.5) {
          const momIdx = inv.findIndex((s) => s && s.itemId === 'mask_of_madness' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 25);
          if (momIdx !== -1) this.executeActiveItem(h, momIdx, { x: h.x, z: h.z }, true);
        }
        if (dist < 11.5 && hpRatio > 0.45) {
          const mantaIdx = inv.findIndex((s) => s && s.itemId === 'manta_style' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 125);
          if (mantaIdx !== -1) this.executeActiveItem(h, mantaIdx, { x: h.x, z: h.z }, true);
        }
        if (dist < 10) {
          const mjIdx = inv.findIndex((s) => s && s.itemId === 'mjollnir' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 50);
          if (mjIdx !== -1) this.executeActiveItem(h, mjIdx, { x: h.x, z: h.z }, true);
        }
        const hexIdx = inv.findIndex((s) => s && s.itemId === 'aether_scythe' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 150);
        if (hexIdx !== -1 && dist < 14.5 && (bestTarget.magicBreakerTimer ?? 0) <= 0 && bestTarget.stunTimer <= 0.15) {
          this.executeActiveItem(h, hexIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
        const ethIdx = inv.findIndex((s) => s && s.itemId === 'ethereal_scepter' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 100);
        if (ethIdx !== -1 && dist < 14.5 && (bestTarget.magicBreakerTimer ?? 0) <= 0) {
          this.executeActiveItem(h, ethIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
        const orchidIdx = inv.findIndex((s) => s && s.itemId === 'orchid_malevolence' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 100);
        if (orchidIdx !== -1 && dist < 14.5 && (bestTarget.magicBreakerTimer ?? 0) <= 0 && (bestTarget.silencedTimer ?? 0) <= 0.2) {
          this.executeActiveItem(h, orchidIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
        const diffIdx = inv.findIndex((s) => s && (s.itemId === 'diffusal_blade' || s.itemId === 'diffusal_blade_2') && s.cooldownLeft <= 0);
        if (diffIdx !== -1 && dist < 13 && (bestTarget.slowTimer ?? 0) <= 0.3) {
          this.executeActiveItem(h, diffIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
        const bmIdx = inv.findIndex((s) => s && s.itemId === 'blade_mail' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 25);
        if (bmIdx !== -1 && hpRatio < 0.72 && dist < 11.5) this.executeActiveItem(h, bmIdx, { x: h.x, z: h.z }, true);
        const drumFightIdx = inv.findIndex((s) => s && s.itemId === 'warden_drum' && s.cooldownLeft <= 0);
        if (drumFightIdx !== -1 && (enemyHeroesNear >= 2 || hpRatio < 0.75)) this.executeActiveItem(h, drumFightIdx, { x: h.x, z: h.z }, true);
        const stormMaskIdx = inv.findIndex((s) => s && s.itemId === 'storm_mask' && s.cooldownLeft <= 0);
        if (stormMaskIdx !== -1 && dist < 9.5 && hpRatio < 0.85) this.executeActiveItem(h, stormMaskIdx, { x: h.x, z: h.z }, true);
        const mordIdx = inv.findIndex((s) => s && s.itemId === 'spiked_mordiggian' && s.cooldownLeft <= 0);
        if (mordIdx !== -1 && dist < 8.5 && hpRatio < 0.65 && hpRatio > 0.22) this.executeActiveItem(h, mordIdx, { x: h.x, z: h.z }, true);
        const shivaIdx = inv.findIndex((s) => s && (s.itemId === 'magic_armor' || s.itemId === 'shivas_guard') && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 100);
        if (shivaIdx !== -1 && dist < 12.5) this.executeActiveItem(h, shivaIdx, { x: h.x, z: h.z }, true);
        const abyssalIdx = inv.findIndex((s) => s && s.itemId === 'abyssal_blade' && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 75);
        if (abyssalIdx !== -1 && dist < 9.5 && bestTarget.stunTimer <= 0.15) this.executeActiveItem(h, abyssalIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        const medIdx = inv.findIndex((s) => s && s.itemId === 'medallion_of_courage' && s.cooldownLeft <= 0);
        if (medIdx !== -1 && dist < 14.5 && (bestTarget.armorDebuffTimer ?? 0) <= 0.2 && hpRatio > 0.45) this.executeActiveItem(h, medIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        const hornIdx = inv.findIndex((s) => s && s.itemId === 'hunters_horn' && s.cooldownLeft <= 0 && (s.charges ?? 0) > 0);
        if (hornIdx !== -1 && dist < 14.5 && (bestTarget.huntersHornTimer ?? 0) <= 0.2) this.executeActiveItem(h, hornIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        const darkUrnIdx = inv.findIndex((s) => s && s.itemId === 'dark_urn' && s.cooldownLeft <= 0 && (s.charges ?? 0) > 0);
        if (darkUrnIdx !== -1 && dist < 14.5 && (bestTarget.darkUrnDmgTimer ?? 0) <= 0.2 && eHpPct < 0.85) this.executeActiveItem(h, darkUrnIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        const urnIdx = inv.findIndex((s) => s && s.itemId === 'urn_of_shadows' && s.cooldownLeft <= 0 && (s.charges ?? 0) > 0);
        if (urnIdx !== -1 && dist < 13.5 && (bestTarget.urnDmgTimer ?? 0) <= 0 && eHpPct < 0.75) this.executeActiveItem(h, urnIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        const dagonIdx = inv.findIndex((s) => s && s.itemId.startsWith('dagon_') && s.cooldownLeft <= 0);
        if (dagonIdx !== -1 && dist < 16 && (bestTarget.magicBreakerTimer ?? 0) <= 0) {
          const dDef = ITEMS_BY_ID[inv[dagonIdx]!.itemId];
          if (dDef?.active && (h.mana ?? 0) >= dDef.active.manaCost) this.executeActiveItem(h, dagonIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
      }

      // Smart hero ability combos
      if (canAct && h.classId && (h.silencedTimer ?? 0) <= 0 && bestTarget.kind !== 'ancient' && bestTarget.kind !== 'barracks') {
        const abCfg = HERO_CLASSES[h.classId].abilities;
        const eulIdx = inv.findIndex((s) => s && (s.itemId === 'euls_scepter' || s.itemId === 'vital_cyclone') && s.cooldownLeft <= 0 && (h.mana ?? 0) >= 175);
        if (eulIdx !== -1) {
          if (hpRatio < 0.32 && ((h.dotTimer ?? 0) > 0 || (h.orchidTimer ?? 0) > 0)) {
            this.executeActiveItem(h, eulIdx, { x: h.x, z: h.z }, true);
          } else if (isHero && dist < 13.0 && (bestTarget.magicBreakerTimer ?? 0) <= 0 && ((bestTarget.tpTimer ?? 0) > 0 || (bestTarget.rearmTimer ?? 0) > 0)) {
            this.executeActiveItem(h, eulIdx, { x: bestTarget.x, z: bestTarget.z }, false);
          }
        }
        const midasIdx = inv.findIndex((s) => s && s.itemId === 'hand_of_midas' && s.cooldownLeft <= 0 && (s.charges ?? 0) > 0);
        if (midasIdx !== -1 && (bestTarget.kind === 'creep' || (bestTarget.kind === 'neutral' && !bestTarget.isDummy && bestTarget.neutralTier !== 'roshan')) && dist < 13.5) {
          this.executeActiveItem(h, midasIdx, { x: bestTarget.x, z: bestTarget.z }, false);
        }
        const isFluxIsolated = (tgt: Entity): boolean => {
          for (const ally of this.entities.values()) {
            if (!ally.alive || ally.id === tgt.id || ally.team !== tgt.team) continue;
            if (ally.kind === 'tower' || ally.kind === 'barracks' || ally.kind === 'ancient' || ally.kind === 'ward') continue;
            if (Math.hypot(ally.x - tgt.x, ally.z - tgt.z) <= 7.5) return false;
          }
          return true;
        };
        const findBestAoEPoint = (fallbackX: number, fallbackZ: number, radius: number, castRange: number): Vec2 => {
          const enemies = this.aliveHeroes.filter(
            (e) => e.alive && e.team !== h.team && e.team !== 'neutral' && this.isEntityVisibleToTeam(e, h.team) && Math.hypot(e.x - h.x, e.z - h.z) <= castRange + radius * 0.65,
          );
          if (enemies.length < 2) return { x: fallbackX, z: fallbackZ };
          let bestCnt = 0;
          let bx = fallbackX;
          let bz = fallbackZ;
          for (let i = 0; i < enemies.length; i++) {
            for (let j = i; j < enemies.length; j++) {
              const cx = (enemies[i].x + enemies[j].x) * 0.5;
              const cz = (enemies[i].z + enemies[j].z) * 0.5;
              if (Math.hypot(cx - h.x, cz - h.z) > castRange + 1.0) continue;
              let cnt = 0;
              for (const ek of enemies) if (Math.hypot(ek.x - cx, ek.z - cz) <= radius) cnt++;
              if (cnt > bestCnt) {
                bestCnt = cnt;
                bx = cx;
                bz = cz;
              }
            }
          }
          return { x: bx, z: bz };
        };

        if (h.classId === 'ember_spirit' && isHero && eHpPct < 0.55 && (h.subCdD ?? 0) <= 0) {
          const activeRems = (h.emberRemnants ?? []).filter((r) => this.zones.some((z) => z.id === r.zoneId));
          if (activeRems.some((r) => Math.hypot(r.x - bestTarget.x, r.z - bestTarget.z) <= 6.5)) {
            this.castSubAbilityForEntity(h, 'D', { x: bestTarget.x, z: bestTarget.z });
          }
        }
        if (h.classId === 'earth_spirit' && isHero && dist < 18 && (h.stoneRemnantCharges ?? 0) > 0 && (h.subCdD ?? 0) <= 0) {
          const hasRemNear = Boolean(this.findNearestStoneRemnant(h.team, bestTarget.x, bestTarget.z, 7.0));
          if (!hasRemNear && (h.abilityCooldowns?.[0] ?? 0) <= 0 || (bestTarget.magnetizeTimer ?? 0) > 0 && !hasRemNear) {
            this.castSubAbilityForEntity(h, 'D', { x: bestTarget.x, z: bestTarget.z });
          }
        }

        const comboMap: Record<HeroClassId, number[]> = {
          paladin: [2, 0, 1, 3],
          berserker: [1, 2, 0, 3],
          titan: [2, 0, 3, 1],
          assassin: [1, 2, 0, 3],
          ranger: [1, 2, 0, 3],
          viper: [1, 0, 3, 2],
          mage: [0, 2, 1, 3],
          engineer: [0, 1, 2, 3],
          chronomancer: [1, 0, 2, 3],
          chaos_knight: [3, 1, 0, 2],
          tiny: [0, 1],
          naga_siren: [0, 1, 2, 3],
          broodmother: [1, 3, 0],
          furion: [0, 2, 3],
          storm_spirit: [3, 1, 0],
          ember_spirit: [2, 1, 0, 3],
          shadow_fiend: [0, 3],
          ogre_magi: [0, 1, 2],
          arc_warden: [3, 1, 0, 2],
          necrophos: [0, 1, 3],
          shadow_demon: [0, 1, 3, 2],
          spectre: [0, 3],
          earth_spirit: [1, 0, 2, 3],
        };
        const AoEClusterSpells = new Set([
          'frost', 'meteor', 'titan_rift', 'stasis_collapse', 'avalanche',
          'time_rift', 'corrosive_spray', 'march', 'charge', 'toxic_nova',
          'temporal_lock', 'spark_wraith', 'bloodroar',
        ]);
        const order = isHero ? (comboMap[h.classId] ?? [0, 1, 2, 3]) : (h.classId === 'furion' ? [2] : [0, 2, 1]);
        for (const idx of order) {
          const ab = abCfg[idx];
          if (!ab || ab.isPassive) continue;
          const lvl = h.abilityLevels?.[idx] ?? 0;
          if (lvl <= 0) continue;
          if (h.classId === 'storm_spirit' && h.stormOverloadReady && dist <= h.attackRange + 1.2 && h.attackTimer <= 0.25) break;
          if (ab.id === 'fire_remnant' && (h.emberRemnantCharges ?? 0) <= 0) continue;
          if (ab.id === 'ball_lightning' && (mpRatio < 0.30 || dist < 4.5)) continue;
          if (ab.id === 'spin_web') {
            if ((h.webCharges ?? 0) <= 0 || (h.abilityCooldowns?.[idx] ?? 0) > 0) continue;
            if (h.inWeb && dist < 10) continue;
          } else if ((h.abilityCooldowns?.[idx] ?? 0) > 0) {
            continue;
          }
          const cost = ab.id === 'rearm' ? lvl * 100 : ab.manaCost;
          if ((h.mana ?? 0) < cost) continue;
          if (ab.id === 'rearm') {
            if ((h.abilityCooldowns![0] > 1.2 || h.abilityCooldowns![1] > 1.2) && enemyHeroesNear >= 1 && mpRatio >= 0.30 && hpRatio > 0.32) {
              this.castAbility(h, idx, { x: h.x, z: h.z });
              break;
            }
            continue;
          }
          // Arc Warden: only cast Flux on isolated targets (otherwise it's suppressed!)
          if (ab.id === 'flux' && !isFluxIsolated(bestTarget)) continue;
          if (ab.id === 'tempest_double' && !isHero && bestTarget.kind !== 'tower') continue;
          if (ab.id === 'magnetic_field' && !isHero && bestTarget.kind !== 'tower') continue;
          if (ab.id === 'natures_call' && bestTarget.kind !== 'tower' && !isHero && bestTarget.kind !== 'creep') continue;
          if (ab.id === 'song_of_siren' && hpRatio > 0.35 && !hurtAllyNear) continue;
          if (ab.id === 'aegis' && hpRatio > 0.72 && !hurtAllyNear) continue;
          if (ab.id === 'obsidian_shell' && hpRatio > 0.78) continue;
          if (ab.id === 'insatiable_hunger' && (!isHero || (hpRatio > 0.85 && eHpPct < 0.25))) continue;
          if (ab.id === 'phantasm' && !isHero && bestTarget.kind !== 'tower') continue;
          if (ab.id === 'furion_tp') continue;
          if (ab.id === 'spawn_spiderlings' && !isHero && (bestTarget.kind !== 'creep' || bestTarget.hp > 120 + lvl * 70)) continue;
          if (
            (ab.id === 'meteor' || ab.id === 'earthquake' || ab.id === 'titan_rift' || ab.id === 'bladestorm' || ab.id === 'storm' || ab.id === 'toxic_nova' || ab.id === 'stasis_collapse') &&
            (!isHero || (eHpPct < 0.14 && enemyHeroesNear <= 1))
          ) continue;
          if ((ab.id === 'shadowstep' || ab.id === 'charge' || ab.id === 'reality_rift' || ab.id === 'toss') && isHero && findUncoveredEnemyTower(bestTarget.x, bestTarget.z, 2.0) && eHpPct > 0.20) {
            continue;
          }
          if (!isHero && mpRatio < 0.58 && ab.id !== 'spawn_spiderlings' && ab.id !== 'natures_call' && (bestTarget.kind !== 'creep' || bestTarget.hp > 200)) continue;
          if (ab.id === 'requiem_of_souls' && (!isHero || dist > 11.5 || (h.sfSouls ?? 0) < 6)) continue;
          if (ab.id === 'reapers_scythe') {
            if (!isHero) continue;
            const scytheMult = [0.6, 0.75, 0.9][Math.min(2, lvl - 1)] + (h.hasScepter ? 0.2 : 0);
            const expectedDmg = Math.max(0, bestTarget.maxHp - bestTarget.hp) * scytheMult * 0.78;
            if (bestTarget.hp > expectedDmg * 1.18 && eHpPct > (h.hasScepter ? 0.58 : 0.45)) continue;
          }
          if (ab.id === 'ghost_shroud' && hpRatio > 0.55) continue;
          if (ab.id === 'shadowraze_near') {
            const qAb = abCfg[0];
            if ((h.mana ?? 0) >= qAb.manaCost) {
              const leadT = isHero ? 0.25 : 0;
              const ldx = bestTarget.x + bestTarget.vx * leadT - h.x;
              const ldz = bestTarget.z + bestTarget.vz * leadT - h.z;
              const leadDist = Math.hypot(ldx, ldz);
              if (leadDist >= 12.2 && leadDist <= 18.0 && (h.subCdF ?? 0) <= 0) {
                h.rotation = Math.atan2(ldx, ldz);
                h.mana = Math.max(0, (h.mana ?? 0) - qAb.manaCost);
                h.subCdF = qAb.cooldown * (1 - (h.cooldownReduction ?? 0));
                this.executeShadowraze(h, 15.0, qAb, lvl);
                break;
              } else if (leadDist >= 7.8 && leadDist <= 13.0 && (h.subCdD ?? 0) <= 0) {
                h.rotation = Math.atan2(ldx, ldz);
                h.mana = Math.max(0, (h.mana ?? 0) - qAb.manaCost);
                h.subCdD = qAb.cooldown * (1 - (h.cooldownReduction ?? 0));
                this.executeShadowraze(h, 10.5, qAb, lvl);
                break;
              } else if (leadDist <= 8.8 && (h.abilityCooldowns?.[0] ?? 0) <= 0) {
                h.rotation = Math.atan2(ldx, ldz);
                this.castAbility(h, 0, { x: bestTarget.x + bestTarget.vx * leadT, z: bestTarget.z + bestTarget.vz * leadT });
                break;
              }
            }
            continue;
          }
          const maxCastDist = ab.targetType === 'self' ? Math.max(6.5, ab.radius + 1) : ab.range + 1.5;
          if (dist <= maxCastDist) {
            let tx = bestTarget.x;
            let tz = bestTarget.z;
            if (isHero && (ab.targetType === 'point' || ab.targetType === 'cone')) {
              const leadT = Math.min(0.45, dist / 28);
              tx = THREE.MathUtils.clamp(tx + bestTarget.vx * leadT, -MAP_HALF + 3, MAP_HALF - 3);
              tz = THREE.MathUtils.clamp(tz + bestTarget.vz * leadT, -MAP_HALF + 3, MAP_HALF - 3);
            }
            if (isHero && AoEClusterSpells.has(ab.id) && ab.radius > 0) {
              const cl = findBestAoEPoint(tx, tz, Math.max(3.5, ab.radius), ab.range);
              tx = cl.x;
              tz = cl.z;
            }
            if (ab.id === 'magnetic_field') {
              tx = h.x;
              tz = h.z;
            }
            if (ab.id === 'toss' && isHero) {
              const back = backTowardFountain(Math.min(10, ab.range * 0.6));
              tx = back.x;
              tz = back.z;
            }
            this.castAbility(h, idx, ab.id === 'spin_web' ? { x: (h.x + tx) * 0.5, z: (h.z + tz) * 0.5 } : { x: tx, z: tz });
            break;
          }
        }
      }
      return;
    }

    // ------------------------------------------------------------------
    // 7. Macro navigation with hysteresis (no more jittering/thrashing!)
    // ------------------------------------------------------------------
    if ((h.aiDecisionTimer ?? 0) > 0 && (h.moveDest || h.attackMoveDest)) return;
    h.aiDecisionTimer = 0.24 + Math.random() * 0.14;

    // Pre-game (< 0:00): spread cleanly around river Bounty Runes
    if (this.matchTime < 0 && this.gameMode !== 'demo' && hpRatio > 0.45) {
      const preferredSpotIdx = h.aiLane === 'top' || (h.aiLane === 'mid' && h.team === 'dire') ? 0 : 1;
      const bountyRune = this.runes.find((r) => r.spotIdx === preferredSpotIdx);
      const baseSpot = bountyRune ? { x: bountyRune.x, z: bountyRune.z } : RUNE_SPOTS[preferredSpotIdx];
      const roleIdx = (h.teamRole ?? 2) - 1;
      const ringAng = (h.team === 'radiant' ? 0.85 : -2.25) + (roleIdx - 2) * 0.58;
      const stageDist = bountyRune ? 0.0 : roleIdx === 1 ? 1.8 : 4.2;
      const stagePt = {
        x: THREE.MathUtils.clamp(baseSpot.x + Math.cos(ringAng) * stageDist, -MAP_HALF + 4, MAP_HALF - 4),
        z: THREE.MathUtils.clamp(baseSpot.z + Math.sin(ringAng) * stageDist, -MAP_HALF + 4, MAP_HALF - 4),
      };
      h.attackMoveDest = null;
      h.targetId = null;
      h.moveDest = Math.hypot(h.x - stagePt.x, h.z - stagePt.z) > 1.8 ? clampGoalOutsideTower(stagePt) : null;
      return;
    }

    // Urgent defense: TP or march to defend threatened allied T2/T3/Ancient!
    if (hpRatio > 0.52 && (h.team === 'radiant' || h.team === 'dire')) {
      let defendTower: Entity | null = null;
      for (const tw of this.aliveTowers) {
        if (tw.team !== h.team || (tw.tier ?? 1) < 2) continue;
        const eCount = this.countHeroesNear(tw.x, tw.z, enemyTeam, 19);
        const cCount = this.countAlliedCreepsNear(tw.x, tw.z, enemyTeam, 16);
        if (eCount > 0 || (tw.hp / Math.max(1, tw.maxHp) < 0.72 && cCount >= 2)) {
          if (!defendTower || (tw.tier ?? 1) > (defendTower.tier ?? 1)) defendTower = tw;
        }
      }
      if (defendTower) {
        const dDef = Math.hypot(defendTower.x - h.x, defendTower.z - h.z);
        if (dDef > 52 && (h.tpTimer ?? 0) <= 0 && canAct && (h.mana ?? 0) >= 60) {
          const tpIdx = inv.findIndex(
            (s) => s && (s.itemId === 'traveler_boots' || s.itemId === 'tp_scroll') && Math.max(s.cooldownLeft, this.getGlobalItemCooldown(h, s.itemId)) <= 0,
          );
          if (tpIdx !== -1) {
            this.executeActiveItem(h, tpIdx, { x: defendTower.x, z: defendTower.z }, true);
            return;
          }
        }
        if (dDef < 95 || (defendTower.tier ?? 1) >= 3) {
          h.aiIntent = 'defend';
          h.attackMoveDest = { x: defendTower.x, z: defendTower.z };
          h.moveDest = null;
          return;
        }
      }
    }

    // Safe nearby river rune pickup (closer, won't abandon a live fight)
    const hasBottleEmpty = inv.some((s) => s && s.itemId === 'bottle' && !s.storedRune);
    if (hpRatio > 0.42 && enemyHeroesNear === 0) {
      const runeRange = hasBottleEmpty ? 30 : 21;
      for (const r of this.runes) {
        if (Math.hypot(r.x - h.x, r.z - h.z) < runeRange && !findUncoveredEnemyTower(r.x, r.z, 2.0)) {
          h.aiIntent = 'rune';
          h.moveDest = { x: r.x, z: r.z };
          h.targetId = null;
          return;
        }
      }
    }

    // Nearby Lotus Pool blossom when missing HP/MP
    if ((hpRatio < 0.75 || mpRatio < 0.60) && enemyHeroesNear === 0) {
      for (let li = 0; li < LOTUS_POOLS.length; li++) {
        if ((this.lotusStacks[li] ?? 0) <= 0) continue;
        const pool = LOTUS_POOLS[li];
        if (Math.hypot(pool.pos.x - h.x, pool.pos.z - h.z) < 16 && !findUncoveredEnemyTower(pool.pos.x, pool.pos.z, 2.0)) {
          h.aiIntent = 'lotus';
          h.moveDest = { x: pool.pos.x, z: pool.pos.z };
          h.targetId = null;
          return;
        }
      }
    }

    // Help struggling nearby allies during laning
    const isPushPhase = !isDuelMode && this.matchTime >= 300;
    if (!isPushPhase && !isDuelMode && !isAllMidMode && h.team !== 'neutral' && hpRatio > 0.56) {
      const isSupport = h.teamRole === 4 || h.teamRole === 5;
      if (h.aiRotateTargetId) {
        const ally = this.entities.get(h.aiRotateTargetId);
        if (!ally || !ally.alive || !this.hasEnemyHeroNear(ally.x, ally.z, enemyTeam, 22) || (h.aiRotateTimer ?? 0) <= 0) {
          h.aiRotateTargetId = null;
          h.aiRotateTimer = 0;
          h.aiRotateCooldown = isSupport ? 18 : 28;
        } else {
          h.attackMoveDest = clampGoalOutsideTower({ x: ally.x, z: ally.z });
          h.moveDest = null;
          return;
        }
      } else if ((h.aiRotateCooldown ?? 0) <= 0) {
        const rotRange = isSupport ? 85 : 58;
        for (const ally of this.aliveHeroes) {
          if (!ally.alive || ally.isIllusion || ally.team !== h.team || ally.id === h.id) continue;
          const d = Math.hypot(ally.x - h.x, ally.z - h.z);
          if (d < 16 || d > rotRange) continue;
          const aEn = this.countHeroesNear(ally.x, ally.z, enemyTeam, 18);
          if (aEn === 0) continue;
          if (ally.hp / Math.max(1, ally.maxHp) < 0.70 || aEn >= this.countHeroesNear(ally.x, ally.z, h.team as Team, 18)) {
            h.aiRotateTargetId = ally.id;
            h.aiRotateTimer = isSupport ? 18 : 13;
            h.attackMoveDest = clampGoalOutsideTower({ x: ally.x, z: ally.z });
            h.moveDest = null;
            return;
          }
        }
      }
    }

    // Jungle farming for cores when safe and lane is quiet
    if (
      !isDuelMode &&
      !isAllMidMode &&
      this.matchTime >= 55 &&
      hpRatio > 0.58 &&
      (h.teamRole === 1 || h.teamRole === 2 || h.teamRole === 3) &&
      enemyHeroesNear === 0 &&
      alliedCreepsNear === 0
    ) {
      let bestCamp: { id: string; x: number; z: number } | null = null;
      let bestCampD = 28;
      for (const camp of NEUTRAL_CAMPS) {
        if (camp.tier === 'roshan' || camp.tier === 'ancient' || camp.side !== h.team) continue;
        const d = Math.hypot(camp.pos.x - h.x, camp.pos.z - h.z);
        if (d >= bestCampD) continue;
        for (const ent of this.entities.values()) {
          if (ent.alive && ent.kind === 'neutral' && ent.campId === camp.id && !ent.isDummy) {
            bestCampD = d;
            bestCamp = { id: camp.id, x: camp.pos.x, z: camp.pos.z };
            break;
          }
        }
      }
      if (bestCamp && !findUncoveredEnemyTower(bestCamp.x, bestCamp.z, 2.0)) {
        h.aiIntent = 'jungle';
        h.attackMoveDest = { x: bestCamp.x, z: bestCamp.z };
        h.moveDest = null;
        return;
      }
    }

    // Push / Split-push phase (5:00+, or immediately after winning a teamfight when <=2 enemies alive!)
    const enemiesAliveTotal = this.aliveHeroes.filter((e) => e.alive && e.team === enemyTeam && !e.isIllusion).length;
    if ((isPushPhase || (!isDuelMode && this.matchTime >= 180 && enemiesAliveTotal <= 2)) && (h.team === 'radiant' || h.team === 'dire')) {
      const splitPushers = new Set<HeroClassId>(['furion', 'broodmother', 'arc_warden', 'ember_spirit', 'naga_siren', 'spectre']);
      const isSplitPusher = Boolean(h.classId && splitPushers.has(h.classId) && !isAllMidMode);
      const pushLane: LaneId = isAllMidMode
        ? 'mid'
        : isSplitPusher && h.aiLane
          ? h.aiLane
          : this.pickSquadPushLane(h.team);
      const targetAncient = h.team === 'radiant' ? DIRE_ANCIENT_POS : RADIANT_ANCIENT_POS;
      const obj = this.findOutermostEnemyObjective(h.team, pushLane);
      const squadPos = obj ? { x: obj.x, z: obj.z } : targetAncient;
      const distToObj = Math.hypot(h.x - squadPos.x, h.z - squadPos.z);

      let goal: Vec2;
      if (distToObj > 32) {
        goal = this.pickForwardWaypoint(h, LANE_WAYPOINTS[pushLane]);
        if (Math.hypot(goal.x - h.x, goal.z - h.z) < 8) goal = squadPos;
      } else {
        const creepsAtFront = this.countAlliedCreepsNear(squadPos.x, squadPos.z, h.team, 14.5);
        if (creepsAtFront > 0 || !obj || obj.kind === 'ancient') {
          goal = squadPos;
        } else if (obj.kind === 'tower') {
          goal = getStagedTowerSpot(obj, 4.4, pushLane);
        } else {
          goal = backTowardFountain(10.0);
        }
      }
      h.aiIntent = 'push';
      h.attackMoveDest = clampGoalOutsideTower(goal, pushLane);
      h.moveDest = null;
      return;
    }

    // Default laning march along assigned lane
    const lane = h.aiLane ?? 'mid';
    const targetAncient = h.team === 'radiant' ? DIRE_ANCIENT_POS : RADIANT_ANCIENT_POS;
    const goal =
      Math.hypot(h.x - targetAncient.x, h.z - targetAncient.z) < 46
        ? targetAncient
        : this.pickForwardWaypoint(h, LANE_WAYPOINTS[lane]);
    h.aiIntent = 'lane';
    h.attackMoveDest = clampGoalOutsideTower(goal, lane);
    h.moveDest = null;
  }

  private hasEnemyHeroNear(x: number, z: number, enemyTeam: Team, radius: number): boolean {
    const rSq = radius * radius;
    for (let i = 0; i < this.aliveHeroes.length; i++) {
      const ent = this.aliveHeroes[i];
      if (!ent.alive || ent.team !== enemyTeam) continue;
      const dx = ent.x - x;
      const dz = ent.z - z;
      if (dx * dx + dz * dz <= rSq) return true;
    }
    return false;
  }

  private countHeroesNear(x: number, z: number, team: Team, radius: number): number {
    const rSq = radius * radius;
    let count = 0;
    for (let i = 0; i < this.aliveHeroes.length; i++) {
      const ent = this.aliveHeroes[i];
      if (!ent.alive || ent.team !== team) continue;
      const dx = ent.x - x;
      const dz = ent.z - z;
      if (dx * dx + dz * dz <= rSq) count++;
    }
    return count;
  }

  private pickSquadPushLane(team: Team): LaneId {
    const state = this.squadPushLaneByTeam[team];
    const enemyTeam: Team = team === 'radiant' ? 'dire' : 'radiant';
    if (this.matchTime < state.nextEvalTime) {
      return state.lane;
    }
    const lanes: LaneId[] = ['mid', 'bot', 'top'];
    let bestLane: LaneId = 'mid';
    let bestScore = Infinity;
    for (const lane of lanes) {
      let towersAlive = 0;
      let minTier = 5;
      let frontHpPct = 1;
      for (const e of this.entities.values()) {
        if (!e.alive || e.team !== enemyTeam) continue;
        if (e.kind === 'tower' && e.lane === lane) {
          towersAlive++;
          const tier = e.tier ?? 3;
          if (tier < minTier) {
            minTier = tier;
            frontHpPct = e.hp / Math.max(1, e.maxHp);
          }
        } else if (e.kind === 'barracks' && e.lane === lane) {
          towersAlive += 0.35;
        }
      }
      // Prefer lanes closest to breaking through (tie-break gently toward mid)
      const score = towersAlive * 10 + frontHpPct * 2 + (lane === 'mid' ? -0.6 : 0);
      if (score < bestScore) {
        bestScore = score;
        bestLane = lane;
      }
    }
    state.lane = bestLane;
    state.nextEvalTime = this.matchTime + 18;
    return bestLane;
  }

  private findOutermostEnemyObjective(team: Team, lane: LaneId): Entity | null {
    const enemyTeam: Team = team === 'radiant' ? 'dire' : 'radiant';
    let bestTower: Entity | null = null;
    let bestTier = 99;
    let bestBarracks: Entity | null = null;
    let t4Tower: Entity | null = null;
    let ancient: Entity | null = null;

    for (const e of this.entities.values()) {
      if (!e.alive || e.team !== enemyTeam) continue;
      if (e.kind === 'tower' && e.tier === 4) {
        if (!t4Tower || e.hp < t4Tower.hp) t4Tower = e;
      } else if (e.kind === 'tower' && e.lane === lane) {
        const tier = e.tier ?? 3;
        if (tier < bestTier) {
          bestTier = tier;
          bestTower = e;
        }
      } else if (e.kind === 'barracks' && e.lane === lane && !bestBarracks) {
        bestBarracks = e;
      } else if (e.kind === 'ancient') {
        ancient = e;
      }
    }
    if (bestTower) return bestTower;
    if (bestBarracks) return bestBarracks;
    if (t4Tower) return t4Tower;
    return ancient;
  }

  private pickForwardWaypoint(h: Entity, wps: Vec2[]): Vec2 {
    const enemyAncient = h.team === 'radiant' ? DIRE_ANCIENT_POS : RADIANT_ANCIENT_POS;
    const hDistToAncient = Math.hypot(h.x - enemyAncient.x, h.z - enemyAncient.z);
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < wps.length; i++) {
      const d = Math.hypot(wps[i].x - h.x, wps[i].z - h.z);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const step = h.team === 'radiant' ? 1 : -1;
    let nextIdx = THREE.MathUtils.clamp(bestIdx + step, 0, wps.length - 1);
    // Avoid picking a waypoint that pulls the bot backward away from the enemy Ancient
    if (Math.hypot(wps[nextIdx].x - enemyAncient.x, wps[nextIdx].z - enemyAncient.z) > hDistToAncient + 6.0) {
      const further = THREE.MathUtils.clamp(nextIdx + step, 0, wps.length - 1);
      if (Math.hypot(wps[further].x - enemyAncient.x, wps[further].z - enemyAncient.z) < hDistToAncient + 6.0) {
        nextIdx = further;
      }
    }
    return wps[nextIdx];
  }

  private pickCreepTarget(c: Entity): Entity | null {
    let best: Entity | null = null;
    let bestScore = -Infinity;
    const isSiege = Boolean(c.isSiegeCreep);
    const isRanged = Boolean(c.isRangedCreep);
    const scanRange = isSiege ? 15.8 : isRanged ? 12.8 : 11.8;

    const maxScanSq = (scanRange + 4.8) * (scanRange + 4.8);
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.team === c.team || ent.team === 'neutral') continue;
      if (ent.kind === 'ward') continue; // Creeps never attack wards
      if (this.isUntargetableByUnits(ent)) continue;
      const dx = ent.x - c.x;
      const dz = ent.z - c.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxScanSq) continue; // Fast distance cull BEFORE visibility check
      const d = Math.sqrt(dSq);
      if (d > scanRange + ent.radius) continue;
      if (ent.kind === 'ancient' && !this.isAncientVulnerable(ent.team as Team)) continue;
      if (!this.isEntityVisibleToTeam(ent, c.team)) continue;

      let score = 40 - d * 2.1;
      const hpRatio = ent.hp / Math.max(1, ent.maxHp);

      if (isSiege) {
        // Siege catapults prioritize tearing down towers, barracks & Ancient!
        if (ent.kind === 'tower') score += 34;
        else if (ent.kind === 'barracks') score += 30;
        else if (ent.kind === 'ancient') score += 38;
        else if (ent.kind === 'creep') score += ent.isSiegeCreep ? 12 : ent.isRangedCreep ? 8 : 5;
        else if (ent.kind === 'hero') score += 6;
      } else if (isRanged) {
        // Ranged creeps focus weak targets & enemy ranged creeps first
        if (ent.kind === 'creep') {
          score += 18 + (ent.isRangedCreep ? 7 : 0) + (hpRatio < 0.35 ? 11 : 0);
        } else if (ent.kind === 'hero') {
          score += 12 + (hpRatio < 0.3 ? 10 : 0);
        } else if (ent.kind === 'tower') score += 10;
        else if (ent.kind === 'barracks') score += 8;
        else if (ent.kind === 'ancient') score += 14;
      } else {
        // Melee knights/fiends hold the frontline against creeps first, finishing low-HP units
        if (ent.kind === 'creep') {
          score += 20 + (ent.isSiegeCreep ? 6 : 0) + (hpRatio < 0.28 ? 10 : 0);
        } else if (ent.kind === 'hero') {
          score += 13;
        } else if (ent.kind === 'tower') score += 9;
        else if (ent.kind === 'barracks') score += 7;
        else if (ent.kind === 'ancient') score += 12;
      }

      if (ent.id === c.targetId) score += 5.5; // Slight stickiness prevents erratic twitching

      if (score > bestScore) {
        bestScore = score;
        best = ent;
      }
    }

    return best;
  }

  private resolveStairWaypoint(
    x: number,
    z: number,
    gx: number,
    gz: number,
    preferSide = 1,
  ): { x: number; z: number } {
    const checkPlateauGroup = (
      plateaus: typeof BASE_PLATEAUS,
      stairs: typeof BASE_STAIRS,
      threshold: number,
      innerDist: number,
      outerDist: number,
      isBase: boolean,
    ): { x: number; z: number } | null => {
      for (let i = 0; i < plateaus.length; i++) {
        const p = plateaus[i];
        const sdUnit = signedDistToPoly(x, z, p.polygon);
        const sdGoal = signedDistToPoly(gx, gz, p.polygon);
        // signedDistToPoly returns NEGATIVE inside the polygon and POSITIVE outside!
        const unitInside = sdUnit < threshold;
        const goalInside = sdGoal < threshold;
        if (unitInside === goalInside) continue;

        if (!isBase) {
          const midX = (x + gx) * 0.5;
          const midZ = (z + gz) * 0.5;
          const midLaneDist = Math.abs(midX + midZ) / Math.SQRT2;
          const goalOnLane =
            Math.abs(gx + gz) / Math.SQRT2 < 7.8 ||
            Math.abs(gx + 108) < 11.5 ||
            Math.abs(gz + 108) < 11.5 ||
            Math.abs(gx - 108) < 11.5 ||
            Math.abs(gz - 108) < 11.5;
          if (midLaneDist < 7.8 || goalOnLane) continue;
        }

        const pStairs = stairs.filter((s) => s.plateauId === p.id);
        if (pStairs.length === 0) continue;

        // Pick best staircase minimizing total detour distance
        let bestS = pStairs[0];
        let bestScore = Infinity;
        for (const s of pStairs) {
          const nearD = unitInside ? -innerDist : outerDist;
          const farD = unitInside ? outerDist : -innerDist;
          const nX = s.x + s.nx * nearD;
          const nZ = s.z + s.nz * nearD;
          const fX = s.x + s.nx * farD;
          const fZ = s.z + s.nz * farD;
          const score = Math.hypot(x - nX, z - nZ) + Math.hypot(gx - fX, gz - fZ);
          if (score < bestScore) {
            bestScore = score;
            bestS = s;
          }
        }

        const dx = x - bestS.x;
        const dz = z - bestS.z;
        const perpX = -bestS.nz;
        const perpZ = bestS.nx;
        const along = dx * bestS.nx + dz * bestS.nz;
        const acrossSigned = dx * perpX + dz * perpZ;

        // Base gate staircases have a T3 tower standing dead-center at along = -7.0, across = 0!
        // Route strictly monotonically along the left or right flank (across = ±5.0) so units NEVER
        // loop backward behind the along threshold or stall behind Barracks / T3 towers.
        if (isBase) {
          const side =
            Math.abs(acrossSigned) >= 0.4
              ? (acrossSigned >= 0 ? 1 : -1)
              : (preferSide >= 0 ? 1 : -1);
          const latOff = side * 5.0;

          if (unitInside) {
            // Already past the T3 tower on the stair ramp -> walk straight down to the lane
            if (along >= -2.6 && Math.abs(acrossSigned) <= bestS.width * 0.5 + 1.4) {
              return { x: bestS.x + bestS.nx * outerDist, z: bestS.z + bestS.nz * outerDist };
            }
            // Still behind the barracks line -> head straight to clear flank corridor (strictly forward!)
            if (along < -11.8) {
              return {
                x: bestS.x + bestS.nx * -9.2 + perpX * latOff,
                z: bestS.z + bestS.nz * -9.2 + perpZ * latOff,
              };
            }
            // Directly behind/beside the T3 tower -> sidestep cleanly around it without stepping backward
            if (Math.abs(acrossSigned) < 3.4) {
              const targetAlong = Math.min(-1.0, Math.max(-8.2, along + 1.8));
              return {
                x: bestS.x + bestS.nx * targetAlong + perpX * latOff,
                z: bestS.z + bestS.nz * targetAlong + perpZ * latOff,
              };
            }
            // Clear on the flank -> march straight onto the stone stair ramp and down to the lane
            return {
              x: bestS.x + bestS.nx * 1.4 + perpX * (side * 3.8),
              z: bestS.z + bestS.nz * 1.4 + perpZ * (side * 3.8),
            };
          } else {
            // Outside going UP into the base: approach stair entrance on chosen flank
            if (along > 3.8) {
              return {
                x: bestS.x + bestS.nx * 0.4 + perpX * (side * 4.2),
                z: bestS.z + bestS.nz * 0.4 + perpZ * (side * 4.2),
              };
            }
            // Walk up the ramp and around the T3 tower on the same flank
            if (along > -8.6) {
              return {
                x: bestS.x - bestS.nx * 11.4 + perpX * latOff,
                z: bestS.z - bestS.nz * 11.4 + perpZ * latOff,
              };
            }
            // Past the T3 tower inside the base -> head straight to goal
            return { x: gx, z: gz };
          }
        }

        // Jungle high-ground plateau stairs (no T3 tower blocking center)
        for (const s of pStairs) {
          const sdx = x - s.x;
          const sdz = z - s.z;
          const sAlong = sdx * s.nx + sdz * s.nz;
          const sAcross = Math.abs(-sdx * s.nz + sdz * s.nx);
          if (sAlong >= -5.5 && sAlong <= 8.2 && sAcross <= s.width * 0.5 + 1.2) {
            const targetAlong = unitInside ? outerDist : -innerDist;
            return { x: s.x + s.nx * targetAlong, z: s.z + s.nz * targetAlong };
          }
        }

        const nearD = unitInside ? -innerDist : outerDist;
        const farD = unitInside ? outerDist : -innerDist;
        const nX = bestS.x + bestS.nx * nearD;
        const nZ = bestS.z + bestS.nz * nearD;
        if (Math.hypot(x - nX, z - nZ) > 3.0) {
          return { x: nX, z: nZ };
        }
        return { x: bestS.x + bestS.nx * farD, z: bestS.z + bestS.nz * farD };
      }
      return null;
    };

    const baseWp = checkPlateauGroup(BASE_PLATEAUS, BASE_STAIRS, -1.8, 10.2, 8.2, true);
    if (baseWp) return baseWp;
    const hgWp = checkPlateauGroup(HIGH_GROUND_PLATEAUS, HIGH_GROUND_STAIRS, 0, 5.8, 5.2, false);
    if (hgWp) return hgWp;
    return { x: gx, z: gz };
  }

  private hasSteeringObstacle(h: Entity, nx: number, nz: number, freePath: boolean): boolean {
    if (!freePath) {
      const res = resolvePlateauCliffMove(h.x, h.z, nx, nz);
      if (Math.hypot(res.x - nx, res.z - nz) > 0.2) return true;
    }
    for (const other of this.entities.values()) {
      if (other.id === h.id || !other.alive) continue;
      if (other.kind !== 'tower' && other.kind !== 'barracks' && other.kind !== 'ancient') continue;
      const r = other.radius + h.radius + 0.55;
      const dx = nx - other.x;
      const dz = nz - other.z;
      if (dx * dx + dz * dz < r * r) return true;
    }
    if (!freePath) {
      const cx = Math.floor(nx / 8);
      const cz = Math.floor(nz / 8);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const list = this.treeGrid.get(this.treeCellKey(cx + ox, cz + oz));
          if (!list) continue;
          for (const tr of list) {
            if (!tr.alive) continue;
            const r = h.radius + tr.radius * 0.54 + 0.15;
            const dx = nx - tr.x;
            const dz = nz - tr.z;
            if (dx * dx + dz * dz < r * r) return true;
          }
        }
      }
    }
    return false;
  }

  private steerHeroToward(
    h: Entity,
    gx: number,
    gz: number,
    speed: number,
    dt: number,
    targetIdToIgnore: string | null,
    avoidEnemyTowers = true,
  ) {
    const freePath = this.hasWebFreePathing(h);
    const preferSide = h.sidestepSign ?? (h.id.charCodeAt(h.id.length - 1) % 2 === 0 ? 1 : -1);

    let wp: { x: number; z: number };
    if (freePath) {
      h.navPath = null;
      h.navGoal = null;
      wp = { x: gx, z: gz };
    } else if (this.navGrid) {
      if (this.navStructuresDirty) this.rebuildNavStructures();
      const goalMoved =
        !h.navGoal || Math.hypot(h.navGoal.x - gx, h.navGoal.z - gz) > 3.0;
      let navPath = h.navPath;
      const needRepath =
        !navPath ||
        navPath.length === 0 ||
        goalMoved ||
        ((h.navRepathTimer ?? 0) <= 0 && (Boolean(targetIdToIgnore) || (h.stuckTimer ?? 0) > 0.32));
      if (needRepath) {
        const directClear = this.navGrid.hasLineOfWalk(
          h.x,
          h.z,
          gx,
          gz,
          this.navTreeChecker,
          h.radius + 0.12,
          Boolean(targetIdToIgnore),
        );
        if (directClear) {
          navPath = [{ x: gx, z: gz }];
        } else {
          navPath = this.navGrid.findPath(
            h.x,
            h.z,
            gx,
            gz,
            this.navTreeChecker,
            Math.max(0.9, h.radius * 0.95),
            2800,
            Boolean(targetIdToIgnore),
          );
        }
        h.navPath = navPath;
        h.navGoal = { x: gx, z: gz };
        h.navRepathTimer = (h.stuckTimer ?? 0) > 0.32 ? 0.45 : 0.65;
      }
      // Advance along cached smooth A* waypoints
      if (navPath) {
        while (navPath.length > 1 && Math.hypot(navPath[0].x - h.x, navPath[0].z - h.z) < 2.2) {
          navPath.shift();
        }
        wp = navPath[0] ?? { x: gx, z: gz };
      } else {
        wp = { x: gx, z: gz };
      }
    } else {
      wp = this.resolveStairWaypoint(h.x, h.z, gx, gz, preferSide);
    }

    const toGx = wp.x - h.x;
    const toGz = wp.z - h.z;
    const distToGoal = Math.hypot(toGx, toGz);
    if (distToGoal < 0.08) {
      h.vx = 0;
      h.vz = 0;
      return;
    }

    const sx = toGx / distToGoal;
    const sz = toGz / distToGoal;
    let sepX = 0;
    let sepZ = 0;

    // 1. Avoid structures, uncovered enemy towers (for AI), and tight hero/unit bunches
    for (const other of this.entities.values()) {
      if (other.id === h.id || !other.alive) continue;
      const isStruct = other.kind === 'tower' || other.kind === 'barracks' || other.kind === 'ancient';
      if (isStruct && other.id === targetIdToIgnore) continue;

      const dx = h.x - other.x;
      const dz = h.z - other.z;
      const dSq = dx * dx + dz * dz;

      // Strong detour around uncovered enemy tower firing zones (AI only)
      if (
        avoidEnemyTowers &&
        other.kind === 'tower' &&
        other.team !== h.team &&
        other.team !== 'neutral' &&
        h.team !== 'neutral'
      ) {
        const towerSafe = other.attackRange + 2.8;
        if (dSq > 0.0001 && dSq < towerSafe * towerSafe) {
          const creepsNear = this.countAlliedCreepsNear(other.x, other.z, h.team as Team, other.attackRange + 0.6);
          if (creepsNear === 0) {
            const d = Math.sqrt(dSq);
            const nx = dx / d;
            const nz = dz / d;
            const w = (1 - d / towerSafe) * 6.5 + 1.8;
            sepX += nx * w;
            sepZ += nz * w;
            const cross = nx * sz - nz * sx;
            const sign = cross >= 0 ? 1 : -1;
            sepX += -nz * sign * w * 0.9;
            sepZ += nx * sign * w * 0.9;
          }
        }
      }

      if (!isStruct && (freePath || (other.cycloneTimer ?? 0) > 0)) continue;
      // Tighter clearance when actively following a multi-waypoint A* path through narrow base gaps (T3 <-> Barracks)
      const followingNav = Boolean(h.navPath && h.navPath.length > 1);
      const isHeroOther = other.kind === 'hero' && !isStruct;
      const avoidDist = isStruct
        ? other.radius + h.radius + (followingNav ? 0.45 : 1.05)
        : isHeroOther
          ? h.radius + other.radius + 1.25
          : h.radius + other.radius + 0.6;
      if (dSq > 0.0001 && dSq < avoidDist * avoidDist) {
        const d = Math.sqrt(dSq);
        const w =
          (1 - d / avoidDist) *
          (isStruct ? (followingNav ? 1.35 : 3.0) : isHeroOther ? 1.55 : 0.72);
        const nx = dx / d;
        const nz = dz / d;
        sepX += nx * w;
        sepZ += nz * w;
        if (isStruct && !followingNav) {
          const cross = nx * sz - nz * sx;
          const sign =
            Math.abs(cross) > 0.14
              ? (cross >= 0 ? 1 : -1)
              : (h.sidestepSign ?? (h.id.charCodeAt(h.id.length - 1) % 2 === 0 ? 1 : -1));
          sepX += -nz * sign * w * 1.4;
          sepZ += nx * sign * w * 1.4;
        }
      }
    }

    // 2. Tree avoidance using spatial grid (skipped on Broodmother Spin Web)
    if (!freePath) {
      const cx = Math.floor(h.x / 8);
      const cz = Math.floor(h.z / 8);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const list = this.treeGrid.get(this.treeCellKey(cx + ox, cz + oz));
          if (!list) continue;
          for (const tr of list) {
            if (!tr.alive) continue;
            const dx = h.x - tr.x;
            const dz = h.z - tr.z;
            const avoidDist = h.radius + tr.radius * 0.56 + 1.05;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.0001 && dSq < avoidDist * avoidDist) {
              const d = Math.sqrt(dSq);
              const w = (1 - d / avoidDist) * 3.1;
              const nx = dx / d;
              const nz = dz / d;
              sepX += nx * w;
              sepZ += nz * w;
              const cross = nx * sz - nz * sx;
              const sign = cross >= 0 ? 1 : -1;
              sepX += -nz * sign * w * 0.95;
              sepZ += nx * sign * w * 0.95;
            }
          }
        }
      }
    }

    let vx = sx + sepX;
    let vz = sz + sepZ;

    // 3. Unstuck tangential sidestep
    if ((h.stuckTimer ?? 0) > 0.25) {
      const side = h.sidestepSign ?? 1;
      vx += -sz * side * 2.1;
      vz += sx * side * 2.1;
    }

    const vLen = Math.hypot(vx, vz);
    if (vLen < 0.01) {
      h.vx = 0;
      h.vz = 0;
      return;
    }

    let dirX = vx / vLen;
    let dirZ = vz / vLen;

    // 4. Multi-angle look-ahead clearance check when blocked or stuck
    const probeDist = Math.max(1.35, speed * dt * 2.8);
    const probeBlocked = this.hasSteeringObstacle(h, h.x + dirX * probeDist, h.z + dirZ * probeDist, freePath);
    if (probeBlocked || (h.stuckTimer ?? 0) > 0.3) {
      const baseAngle = Math.atan2(sx, sz);
      const preferredSign = h.sidestepSign ?? 1;
      const offsets = [0, 35, -35, 70, -70, 105, -105, 135, -135].map(
        (deg) => (deg * Math.PI) / 180 * preferredSign,
      );
      let found = false;
      for (const off of offsets) {
        const ang = baseAngle + off;
        const candX = Math.sin(ang);
        const candZ = Math.cos(ang);
        if (!this.hasSteeringObstacle(h, h.x + candX * probeDist, h.z + candZ * probeDist, freePath)) {
          dirX = candX;
          dirZ = candZ;
          if (off !== 0) h.sidestepSign = off > 0 ? 1 : -1;
          found = true;
          break;
        }
      }
      if (!found && !freePath) {
        const side = h.sidestepSign ?? 1;
        const altX = -dirZ * side;
        const altZ = dirX * side;
        const testA = resolvePlateauCliffMove(h.x, h.z, h.x + altX * 2.2, h.z + altZ * 2.2);
        const testB = resolvePlateauCliffMove(h.x, h.z, h.x - altX * 2.2, h.z - altZ * 2.2);
        const dA = Math.hypot(testA.x - (h.x + altX * 2.2), testA.z - (h.z + altZ * 2.2));
        const dB = Math.hypot(testB.x - (h.x - altX * 2.2), testB.z - (h.z - altZ * 2.2));
        if (dA <= dB) {
          dirX = altX;
          dirZ = altZ;
        } else {
          dirX = -altX;
          dirZ = -altZ;
          h.sidestepSign = -side;
        }
      }
    }

    const prevX = h.x;
    const prevZ = h.z;
    h.vx = dirX * speed;
    h.vz = dirZ * speed;
    const rawX = THREE.MathUtils.clamp(h.x + h.vx * dt, -MAP_HALF + 2, MAP_HALF - 2);
    const rawZ = THREE.MathUtils.clamp(h.z + h.vz * dt, -MAP_HALF + 2, MAP_HALF - 2);
    if (!freePath) {
      const clamped = resolvePlateauCliffMove(h.x, h.z, rawX, rawZ);
      h.x = THREE.MathUtils.clamp(clamped.x, -MAP_HALF + 2, MAP_HALF - 2);
      h.z = THREE.MathUtils.clamp(clamped.z, -MAP_HALF + 2, MAP_HALF - 2);
    } else {
      h.x = rawX;
      h.z = rawZ;
    }
    h.rotation = Math.atan2(dirX, dirZ);
    h.walkPhase += dt * speed * 1.45;

    const moved = Math.hypot(h.x - prevX, h.z - prevZ);
    if (moved < speed * dt * 0.25) {
      h.stuckTimer = (h.stuckTimer ?? 0) + dt;
      if (h.stuckTimer > 1.0) {
        h.sidestepSign = -(h.sidestepSign ?? 1);
        h.stuckTimer = 0.35;
      }
    } else {
      h.stuckTimer = Math.max(0, (h.stuckTimer ?? 0) - dt * 2.5);
    }
  }

  private steerCreepToward(
    c: Entity,
    gx: number,
    gz: number,
    speed: number,
    dt: number,
    targetIdToIgnore: string | null,
  ) {
    const toGx = gx - c.x;
    const toGz = gz - c.z;
    const distToGoal = Math.hypot(toGx, toGz);
    if (distToGoal < 0.08) {
      c.vx = 0;
      c.vz = 0;
      return;
    }

    const sx = toGx / distToGoal;
    const sz = toGz / distToGoal;
    let sepX = 0;
    let sepZ = 0;

    // Gentle avoidance of solid buildings (iterates cached aliveStructures instead of all entities)
    for (let i = 0; i < this.aliveStructures.length; i++) {
      const other = this.aliveStructures[i];
      if (other.id === c.id || other.id === targetIdToIgnore) continue;
      // Don't repel creeps away from a goal sitting right beside the structure (prevents ring stalling)
      const gdx = gx - other.x;
      const gdz = gz - other.z;
      const gr = other.radius + 1.2;
      if (gdx * gdx + gdz * gdz < gr * gr) continue;

      const dx = c.x - other.x;
      const dz = c.z - other.z;
      const avoidDist = other.radius + c.radius + 1.1;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.0001 && dSq < avoidDist * avoidDist) {
        const d = Math.sqrt(dSq);
        const w = (1 - d / avoidDist) * 1.4;
        const nx = dx / d;
        const nz = dz / d;
        const cross = nx * sz - nz * sx;
        const sign = cross >= 0 ? 1 : -1;
        sepX += (nx * 0.4 + -nz * sign * 0.9) * w;
        sepZ += (nz * 0.4 + nx * sign * 0.9) * w;
      }
    }

    let vx = sx + sepX;
    let vz = sz + sepZ;
    const vLen = Math.hypot(vx, vz);
    if (vLen < 0.01) {
      c.vx = 0;
      c.vz = 0;
      return;
    }

    const dirX = vx / vLen;
    const dirZ = vz / vLen;
    c.vx = dirX * speed;
    c.vz = dirZ * speed;
    c.x = THREE.MathUtils.clamp(c.x + c.vx * dt, -MAP_HALF + 2, MAP_HALF - 2);
    c.z = THREE.MathUtils.clamp(c.z + c.vz * dt, -MAP_HALF + 2, MAP_HALF - 2);
    c.rotation = Math.atan2(dirX, dirZ);
    c.walkPhase += dt * speed * 1.45;
  }

  private updateCreep(c: Entity, dt: number) {
    if (!c.alive) return;
    if (c.stunTimer > 0) c.stunTimer = Math.max(0, c.stunTimer - dt);
    if (c.rootTimer > 0) c.rootTimer = Math.max(0, c.rootTimer - dt);
    if (c.slowTimer > 0) {
      c.slowTimer = Math.max(0, c.slowTimer - dt);
      if (c.slowTimer === 0) c.slowFactor = 1;
    }
    if (c.attackTimer > 0) c.attackTimer = Math.max(0, c.attackTimer - dt);
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
    if ((c.creepAggroTimer ?? 0) > 0) c.creepAggroTimer = Math.max(0, c.creepAggroTimer! - dt);
    if ((c.creepAggroCooldown ?? 0) > 0) c.creepAggroCooldown = Math.max(0, c.creepAggroCooldown! - dt);
    if ((c.armorDebuffTimer ?? 0) > 0) {
      c.armorDebuffTimer = Math.max(0, c.armorDebuffTimer! - dt);
      if (c.armorDebuffTimer === 0) c.armorDebuff = 0;
    }
    if ((c.disarmTimer ?? 0) > 0) c.disarmTimer = Math.max(0, c.disarmTimer! - dt);
    this.tickOrchid(c, dt);
    this.tickShadowDemonEffects(c, dt);
    if ((c.dotTimer ?? 0) > 0) {
      c.dotTimer = Math.max(0, c.dotTimer! - dt);
      c.dotTick = (c.dotTick ?? 0.5) - dt;
      if (c.dotTick <= 0) {
        c.dotTick = 0.5;
        const src = c.dotSourceId ? (this.entities.get(c.dotSourceId) ?? null) : null;
        this.dealDamage(c, (c.dotDps ?? 20) * 0.5, src, 'magical', undefined, true);
      }
      if (c.dotTimer === 0) {
        c.dotDps = 0;
        c.dotSourceId = undefined;
      }
    }

    if ((c.fearTimer ?? 0) > 0) {
      c.fearTimer = Math.max(0, c.fearTimer! - dt);
      if (c.fearTimer <= 0) {
        c.fearOriginX = undefined;
        c.fearOriginZ = undefined;
      }
    }
    this.tickCyclone(c, dt, this.matchTime);
    if (c.stunTimer <= 0 && (c.cycloneTimer ?? 0) <= 0 && (c.fearTimer ?? 0) > 0) {
      if (c.rootTimer <= 0) {
        let fx = c.x - (c.fearOriginX ?? c.x);
        let fz = c.z - (c.fearOriginZ ?? c.z);
        const fd = Math.hypot(fx, fz);
        if (fd < 0.05) {
          fx = Math.sin(c.rotation);
          fz = Math.cos(c.rotation);
        } else {
          fx /= fd;
          fz /= fd;
        }
        const awayX = THREE.MathUtils.clamp(c.x + fx * 10, -MAP_HALF + 2, MAP_HALF - 2);
        const awayZ = THREE.MathUtils.clamp(c.z + fz * 10, -MAP_HALF + 2, MAP_HALF - 2);
        this.steerCreepToward(c, awayX, awayZ, c.moveSpeed * c.slowFactor, dt, null);
      } else {
        c.vx = 0;
        c.vz = 0;
      }
    } else if (c.stunTimer <= 0 && (c.cycloneTimer ?? 0) <= 0) {
      const wps = c.lane ? LANE_WAYPOINTS[c.lane] : null;
      const wpIdx = c.waypointIdx ?? 0;
      const currentWp = wps ? wps[wpIdx] : null;
      const moveSpeed = c.moveSpeed * c.slowFactor;

      let target = c.targetId ? this.entities.get(c.targetId) : undefined;
      if (target) {
        const d = Math.hypot(target.x - c.x, target.z - c.z);
        const invalidAncient = target.kind === 'ancient' && !this.isAncientVulnerable(target.team as Team);
        if (!target.alive || invalidAncient || d > 15.5 || !this.isEntityVisibleToTeam(target, c.team) || this.isUntargetableByUnits(target)) {
          target = undefined;
          c.targetId = null;
        }
      }

      if (!target || ((c.creepAggroTimer ?? 0) <= 0 && c.attackTimer <= 0.15)) {
        const picked = this.pickCreepTarget(c);
        if (picked) {
          target = picked;
          c.targetId = picked.id;
        }
      }

      if (target) {
        // Encountered an enemy: walk directly up and stop to attack
        const dx = target.x - c.x;
        const dz = target.z - c.z;
        const d = Math.hypot(dx, dz);
        const reach = c.attackRange + target.radius;
        if (d <= reach) {
          c.rotation = Math.atan2(dx, dz);
          c.vx = 0;
          c.vz = 0;
          if (c.attackTimer <= 0) this.performBasicAttack(c, target);
        } else if (c.rootTimer <= 0) {
          this.steerCreepToward(c, target.x, target.z, moveSpeed, dt, target.id);
        }
      } else if (wps && currentWp && c.rootTimer <= 0) {
        // Simply march straight along the lane; once past the final waypoint, march directly at enemy T4s / Ancient
        let idx = wpIdx;
        const atFinalWp =
          c.team === 'radiant' ? idx >= wps.length - 1 : idx <= 0;
        const wp = currentWp;
        const d = Math.hypot(wp.x - c.x, wp.z - c.z);
        if (!atFinalWp) {
          const nextIdx = c.team === 'radiant' ? idx + 1 : idx - 1;
          const segX = wps[nextIdx].x - wp.x;
          const segZ = wps[nextIdx].z - wp.z;
          const passedWp = (c.x - wp.x) * segX + (c.z - wp.z) * segZ > 0 && d < 20.0;
          if (d < 7.5 || passedWp) {
            idx = nextIdx;
            c.waypointIdx = idx;
          }
          this.steerCreepToward(c, wps[idx].x, wps[idx].z, moveSpeed, dt, null);
        } else {
          const enemyTeam: Team = c.team === 'radiant' ? 'dire' : 'radiant';
          let finalGoal: Vec2 = c.team === 'radiant' ? DIRE_ANCIENT_POS : RADIANT_ANCIENT_POS;
          let finalTargetId: string | null = null;
          // Aim at alive enemy T4 tower first while Ancient is locked so creeps never stall on a locked Ancient
          if (!this.isAncientVulnerable(enemyTeam)) {
            let bestT4: Entity | null = null;
            let bestT4D = Infinity;
            for (let ti = 0; ti < this.aliveTowers.length; ti++) {
              const e = this.aliveTowers[ti];
              if (e.team === enemyTeam && e.tier === 4) {
                const ed = Math.hypot(e.x - c.x, e.z - c.z);
                if (ed < bestT4D) {
                  bestT4D = ed;
                  bestT4 = e;
                }
              }
            }
            if (bestT4) {
              finalGoal = { x: bestT4.x, z: bestT4.z };
              finalTargetId = bestT4.id;
            }
          }
          this.steerCreepToward(c, finalGoal.x, finalGoal.z, moveSpeed, dt, finalTargetId);
        }
      }
    }

    this.resolveSoftCollisions(c);
    this.syncModelTransform(c, dt, 0);
  }

  private spawnAllNeutralCamps() {
    for (const camp of NEUTRAL_CAMPS) {
      this.spawnNeutralCamp(camp);
    }
  }

  private spawnNeutralCamp(camp: NeutralCampBlueprint) {
    this.campRespawnTimers.delete(camp.id);
    // Neutrals nerfed by ~35% HP & damage for fair early-game jungling
    const cfg =
      camp.tier === 'roshan'
        ? {
            name: 'Рошан',
            leaderName: 'Рошан',
            hp: 5200,
            leaderHp: 5200,
            dmg: 95,
            leaderDmg: 95,
            armor: 14,
            range: 3.6,
            cd: 1.9,
            speed: 3.2,
            gold: 300,
            leaderGold: 300,
            xp: 900,
            leaderXp: 900,
            radius: 2.2,
          }
        : camp.tier === 'small'
        ? {
            name: 'Kobold',
            leaderName: 'Kobold Foreman',
            hp: 169,
            leaderHp: 228,
            dmg: 9,
            leaderDmg: 12,
            armor: 1.0,
            range: 2.0,
            cd: 1.55,
            speed: 3.5,
            gold: 35,
            leaderGold: 50,
            xp: 45,
            leaderXp: 65,
            radius: 0.62,
          }
        : camp.tier === 'medium'
          ? {
              name: 'Timber Wolf',
              leaderName: 'Alpha Wolf',
              hp: 273,
              leaderHp: 364,
              dmg: 14,
              leaderDmg: 20,
              armor: 2.0,
              range: 2.2,
              cd: 1.45,
              speed: 4.0,
              gold: 56,
              leaderGold: 82,
              xp: 70,
              leaderXp: 105,
              radius: 0.78,
            }
          : camp.tier === 'large'
            ? {
                name: 'Centaur Courser',
                leaderName: 'Centaur Conqueror',
                hp: 442,
                leaderHp: 598,
                dmg: 21,
                leaderDmg: 29,
                armor: 3.5,
                range: 2.6,
                cd: 1.5,
                speed: 3.7,
                gold: 100,
                leaderGold: 135,
                xp: 118,
                leaderXp: 170,
                radius: 0.98,
              }
            : {
                name: 'Granite Golem',
                leaderName: 'Ancient Golem',
                hp: 748,
                leaderHp: 988,
                dmg: 31,
                leaderDmg: 40,
                armor: 5.5,
                range: 3.1,
                cd: 1.8,
                speed: 3.2,
                gold: 175,
                leaderGold: 235,
                xp: 210,
                leaderXp: 280,
                radius: 1.28,
              };

    const spawnX = camp.tier === 'roshan' ? ROSHAN_PITS[this.roshanPitIndex].pos.x : camp.pos.x;
    const spawnZ = camp.tier === 'roshan' ? ROSHAN_PITS[this.roshanPitIndex].pos.z : camp.pos.z;
    const spread = camp.tier === 'ancient' ? 3.2 : camp.tier === 'large' ? 2.6 : 2.3;
    for (let i = 0; i < camp.count; i++) {
      const isLeader = i === 0;
      const angle = (i / camp.count) * Math.PI * 2 + 0.4;
      const sx = spawnX + (camp.count === 1 ? 0 : Math.cos(angle) * spread);
      const sz = spawnZ + (camp.count === 1 ? 0 : Math.sin(angle) * spread);
      const sy = groundHeightAt(sx, sz);
      const model = buildNeutralModel(camp.tier, isLeader, this.textures.contactShadow);
      if (camp.tier === 'roshan') model.root.scale.setScalar(1.75);
      model.root.position.set(sx, sy, sz);
      const faceYaw = Math.atan2(-sx, -sz);
      model.root.rotation.y = faceYaw;
      this.scene.add(model.root);

      const id = `neu-${camp.id}-${this.entitySeq++}`;
      const maxHp = isLeader ? cfg.leaderHp : cfg.hp;
      this.entities.set(id, {
        id,
        kind: 'neutral',
        team: 'neutral',
        name: isLeader ? cfg.leaderName : cfg.name,
        x: sx,
        z: sz,
        y: sy,
        vx: 0,
        vz: 0,
        rotation: faceYaw,
        radius: isLeader ? cfg.radius * 1.12 : cfg.radius,
        hp: maxHp,
        maxHp,
        armor: isLeader ? cfg.armor + 1 : cfg.armor,
        damage: isLeader ? cfg.leaderDmg : cfg.dmg,
        attackRange: cfg.range,
        attackCooldown: cfg.cd,
        attackTimer: 0,
        isRanged: false,
        projectileSpeed: 0,
        moveSpeed: cfg.speed,
        alive: true,
        targetId: null,
        moveDest: null,
        attackMoveDest: null,
        stunTimer: 0,
        rootTimer: 0,
        slowTimer: 0,
        slowFactor: 1,
        hitFlash: 0,
        walkPhase: Math.random() * Math.PI * 2,
        attackAnim: 0,
        model,
        goldReward: isLeader ? cfg.leaderGold : cfg.gold,
        xpReward: isLeader ? cfg.leaderXp : cfg.xp,
        campId: camp.id,
        homeX: sx,
        homeZ: sz,
        neutralTier: camp.tier,
        aggro: false,
        leashRadius: camp.leashRadius,
        aggroRadius: camp.aggroRadius,
      });
    }
  }

  private updateNeutralCamps(dt: number) {
    for (const camp of NEUTRAL_CAMPS) {
      let aliveCount = 0;
      let isBlocked = false;
      const campPos = camp.tier === 'roshan' ? ROSHAN_PITS[this.roshanPitIndex].pos : camp.pos;
      for (const ent of this.entities.values()) {
        if (!ent.alive) continue;
        if (ent.kind === 'neutral' && ent.campId === camp.id) {
          aliveCount++;
        } else if (
          ((ent.kind === 'hero' || ent.kind === 'creep') || (ent.kind === 'ward' && ent.wardKind === 'sentry')) &&
          Math.hypot(ent.x - campPos.x, ent.z - campPos.z) <= CAMP_BLOCK_RADIUS
        ) {
          isBlocked = true;
        }
      }
      if (aliveCount === 0) {
        const left = (this.campRespawnTimers.get(camp.id) ?? camp.respawn ?? CAMP_RESPAWN_INTERVAL) - dt;
        if (left <= 0) {
          // Camp blocking rule: wait until no hero or creep stands inside the spawn box
          if (!isBlocked) {
            if (camp.tier === 'roshan') {
              this.roshanPitIndex = this.isNight ? 0 : 1;
            }
            this.spawnNeutralCamp(camp);
          } else {
            this.campRespawnTimers.set(camp.id, 1.0);
          }
        } else {
          this.campRespawnTimers.set(camp.id, left);
        }
      } else {
        this.campRespawnTimers.delete(camp.id);
      }
    }
  }

  private updateNeutral(n: Entity, dt: number, elapsed: number) {
    if (!n.alive) return;
    if (n.isDummy) {
      if (n.stunTimer > 0) n.stunTimer = Math.max(0, n.stunTimer - dt);
      if (n.rootTimer > 0) n.rootTimer = Math.max(0, n.rootTimer - dt);
      if (n.slowTimer > 0) {
        n.slowTimer = Math.max(0, n.slowTimer - dt);
        if (n.slowTimer === 0) n.slowFactor = 1;
      }
      if (n.hitFlash > 0) n.hitFlash = Math.max(0, n.hitFlash - dt);
      if ((n.armorDebuffTimer ?? 0) > 0) {
        n.armorDebuffTimer = Math.max(0, n.armorDebuffTimer! - dt);
        if (n.armorDebuffTimer === 0) n.armorDebuff = 0;
      }
      if ((n.blindTimer ?? 0) > 0) n.blindTimer = Math.max(0, n.blindTimer! - dt);
      if ((n.radianceBlindTimer ?? 0) > 0) n.radianceBlindTimer = Math.max(0, n.radianceBlindTimer! - dt);
      if ((n.silencedTimer ?? 0) > 0) n.silencedTimer = Math.max(0, n.silencedTimer! - dt);
      if ((n.disarmTimer ?? 0) > 0) n.disarmTimer = Math.max(0, n.disarmTimer! - dt);
      if ((n.etherealTimer ?? 0) > 0) n.etherealTimer = Math.max(0, n.etherealTimer! - dt);
      if ((n.skadiTimer ?? 0) > 0) n.skadiTimer = Math.max(0, n.skadiTimer! - dt);
      if ((n.magicBreakerTimer ?? 0) > 0) n.magicBreakerTimer = Math.max(0, n.magicBreakerTimer! - dt);
      if ((n.broodBiteSlowTimer ?? 0) > 0) n.broodBiteSlowTimer = Math.max(0, n.broodBiteSlowTimer! - dt);
      if ((n.spawnSpiderDebuffTimer ?? 0) > 0) n.spawnSpiderDebuffTimer = Math.max(0, n.spawnSpiderDebuffTimer! - dt);
      if ((n.shivaSlowTimer ?? 0) > 0) n.shivaSlowTimer = Math.max(0, n.shivaSlowTimer! - dt);
      if ((n.woundTimer ?? 0) > 0) n.woundTimer = Math.max(0, n.woundTimer! - dt);
      if ((n.solarDebuffTimer ?? 0) > 0) n.solarDebuffTimer = Math.max(0, n.solarDebuffTimer! - dt);
      if ((n.witchPoisonTimer ?? 0) > 0) n.witchPoisonTimer = Math.max(0, n.witchPoisonTimer! - dt);
      if ((n.mageSlayerTimer ?? 0) > 0) n.mageSlayerTimer = Math.max(0, n.mageSlayerTimer! - dt);
      if ((n.nullifyTimer ?? 0) > 0) n.nullifyTimer = Math.max(0, n.nullifyTimer! - dt);
      if ((n.urnDmgTimer ?? 0) > 0) n.urnDmgTimer = Math.max(0, n.urnDmgTimer! - dt);
      if ((n.urnHealTimer ?? 0) > 0) n.urnHealTimer = Math.max(0, n.urnHealTimer! - dt);
      if ((n.huntersHornTimer ?? 0) > 0) {
        n.huntersHornTimer = Math.max(0, n.huntersHornTimer! - dt);
        n.huntersHornTick = (n.huntersHornTick ?? 1.0) - dt;
        if (n.huntersHornTick <= 0) {
          n.huntersHornTick = 1.0;
          const src = n.huntersHornSourceId ? (this.entities.get(n.huntersHornSourceId) ?? null) : null;
          this.dealDamage(n, 28, src, 'magical', undefined, true);
        }
      }
      if ((n.darkUrnDmgTimer ?? 0) > 0) {
        n.darkUrnDmgTimer = Math.max(0, n.darkUrnDmgTimer! - dt);
        n.darkUrnTick = (n.darkUrnTick ?? 0.5) - dt;
        if (n.darkUrnTick <= 0) {
          n.darkUrnTick = 0.5;
          const src = n.darkUrnSourceId ? (this.entities.get(n.darkUrnSourceId) ?? null) : null;
          this.dealDamage(n, (n.darkUrnDps ?? 35) * 0.5, src, 'magical', undefined, true);
        }
      }
      if ((n.fluxTimer ?? 0) > 0) {
        n.fluxTimer = Math.max(0, n.fluxTimer! - dt);
        n.fluxTick = (n.fluxTick ?? 0.5) - dt;
        if (n.fluxTick <= 0) {
          n.fluxTick = 0.5;
          const src = n.fluxSourceId ? (this.entities.get(n.fluxSourceId) ?? null) : null;
          this.dealDamage(n, (n.fluxDps ?? 30) * 0.5, src, 'magical', undefined, true);
        }
        if (n.fluxTimer === 0) n.fluxMuted = false;
      }
      if ((n.magnetizeTimer ?? 0) > 0) {
        n.magnetizeTimer = Math.max(0, n.magnetizeTimer! - dt);
        n.magnetizeTick = (n.magnetizeTick ?? 0.5) - dt;
        if (n.magnetizeTick <= 0) {
          n.magnetizeTick = 0.5;
          const src = n.magnetizeSourceId ? (this.entities.get(n.magnetizeSourceId) ?? null) : null;
          this.dealDamage(n, (n.magnetizeDps ?? 40) * 0.5, src, 'magical', undefined, true);
          if (src) {
            const nearRem = this.findNearestStoneRemnant(src.team, n.x, n.z, 7.5);
            if (nearRem && !nearRem.triggered) {
              nearRem.triggered = true;
              nearRem.timer = nearRem.duration;
              this.spawnShockwaveDome(nearRem.x, nearRem.z, 10.5, 0x34d399, 0.55);
              this.spawnBurst(nearRem.x, groundHeightAt(nearRem.x, nearRem.z) + 1.4, nearRem.z, 0x6ee7b7, 22, 9.5);
              this.emitSfx('impact', nearRem.x, nearRem.z, { intensity: 1.0 });
              for (const other of this.findEnemiesInRadius(nearRem.x, nearRem.z, 10.5, src.team)) {
                if (other.kind === 'tower' || other.kind === 'barracks' || other.kind === 'ancient' || other.kind === 'ward') continue;
                if ((other.magicBreakerTimer ?? 0) > 0) continue;
                other.magnetizeTimer = 6.0;
                other.magnetizeDps = n.magnetizeDps ?? 40;
                other.magnetizeSourceId = src.id;
                other.magnetizeTick = 0.5;
              }
            }
          }
        }
      }
      const dBaseScale = n.modelScale ?? 1.0;
      if ((n.hexTimer ?? 0) > 0) {
        n.hexTimer = Math.max(0, n.hexTimer! - dt);
        n.model.root.scale.setScalar(n.hexTimer > 0 ? 0.56 : dBaseScale);
      } else if (Math.abs(n.model.root.scale.x - dBaseScale) > 0.005) {
        const nextScale = THREE.MathUtils.lerp(n.model.root.scale.x, dBaseScale, Math.min(1, dt * 7.5));
        n.model.root.scale.setScalar(Math.abs(nextScale - dBaseScale) < 0.005 ? dBaseScale : nextScale);
      }
      if ((n.sfRazeTimer ?? 0) > 0) {
        n.sfRazeTimer = Math.max(0, n.sfRazeTimer! - dt);
        if (n.sfRazeTimer === 0) n.sfRazeStacks = 0;
      }
      if ((n.dotTimer ?? 0) > 0) {
        n.dotTimer = Math.max(0, n.dotTimer! - dt);
        n.dotTick = (n.dotTick ?? 0.5) - dt;
        if (n.dotTick <= 0) {
          n.dotTick = 0.5;
          const src = n.dotSourceId ? (this.entities.get(n.dotSourceId) ?? null) : null;
          this.dealDamage(n, (n.dotDps ?? 20) * 0.5, src, 'magical', undefined, true);
        }
        if (n.dotTimer === 0) {
          n.dotDps = 0;
          n.dotSourceId = undefined;
        }
      }
      if ((n.fearTimer ?? 0) > 0) {
        n.fearTimer = Math.max(0, n.fearTimer! - dt);
        if (n.fearTimer <= 0) {
          n.fearOriginX = undefined;
          n.fearOriginZ = undefined;
        }
      }
      this.tickOrchid(n, dt);
      this.tickShadowDemonEffects(n, dt);
      this.tickCyclone(n, dt, elapsed);
      if (n.stunTimer <= 0 && n.rootTimer <= 0 && (n.cycloneTimer ?? 0) <= 0 && (n.fearTimer ?? 0) > 0) {
        let fx = n.x - (n.fearOriginX ?? n.x);
        let fz = n.z - (n.fearOriginZ ?? n.z);
        const fd = Math.hypot(fx, fz);
        if (fd < 0.05) {
          fx = Math.sin(n.rotation);
          fz = Math.cos(n.rotation);
        } else {
          fx /= fd;
          fz /= fd;
        }
        const awayX = THREE.MathUtils.clamp(n.x + fx * 10, -MAP_HALF + 2, MAP_HALF - 2);
        const awayZ = THREE.MathUtils.clamp(n.z + fz * 10, -MAP_HALF + 2, MAP_HALF - 2);
        this.stepToward(n, awayX, awayZ, Math.max(3.5, n.moveSpeed) * n.slowFactor, dt);
      } else if (n.moveDest && n.stunTimer <= 0 && n.rootTimer <= 0 && (n.cycloneTimer ?? 0) <= 0) {
        const d = Math.hypot(n.moveDest.x - n.x, n.moveDest.z - n.z);
        if (d < 0.7) {
          n.moveDest = null;
          n.vx = 0;
          n.vz = 0;
        } else {
          this.steerHeroToward(n, n.moveDest.x, n.moveDest.z, n.moveSpeed * n.slowFactor, dt, null, false);
        }
      } else {
        n.vx = 0;
        n.vz = 0;
      }
      if (this.matchTime - this.demoDummyLastHitTime > 1.8 && n.hp < n.maxHp) {
        n.hp = n.maxHp;
      }
      this.syncModelTransform(n, dt, elapsed);
      return;
    }
    if (n.stunTimer > 0) n.stunTimer = Math.max(0, n.stunTimer - dt);
    if (n.rootTimer > 0) n.rootTimer = Math.max(0, n.rootTimer - dt);
    if (n.slowTimer > 0) {
      n.slowTimer = Math.max(0, n.slowTimer - dt);
      if (n.slowTimer === 0) n.slowFactor = 1;
    }
    if (n.attackTimer > 0) n.attackTimer = Math.max(0, n.attackTimer - dt);
    if (n.hitFlash > 0) n.hitFlash = Math.max(0, n.hitFlash - dt);
    if ((n.armorDebuffTimer ?? 0) > 0) {
      n.armorDebuffTimer = Math.max(0, n.armorDebuffTimer! - dt);
      if (n.armorDebuffTimer === 0) n.armorDebuff = 0;
    }
    if ((n.disarmTimer ?? 0) > 0) n.disarmTimer = Math.max(0, n.disarmTimer! - dt);
    if ((n.dotTimer ?? 0) > 0) {
      n.dotTimer = Math.max(0, n.dotTimer! - dt);
      n.dotTick = (n.dotTick ?? 0.5) - dt;
      if (n.dotTick <= 0) {
        n.dotTick = 0.5;
        const src = n.dotSourceId ? (this.entities.get(n.dotSourceId) ?? null) : null;
        this.dealDamage(n, (n.dotDps ?? 20) * 0.5, src, 'magical', undefined, true);
      }
      if (n.dotTimer === 0) {
        n.dotDps = 0;
        n.dotSourceId = undefined;
      }
    }

    const homeX = n.homeX ?? n.x;
    const homeZ = n.homeZ ?? n.z;
    const distFromHome = Math.hypot(n.x - homeX, n.z - homeZ);
    const leash = n.leashRadius ?? 18;
    const aggroR = n.aggroRadius ?? 6.2;

    if ((n.fearTimer ?? 0) > 0) {
      n.fearTimer = Math.max(0, n.fearTimer! - dt);
      if (n.fearTimer <= 0) {
        n.fearOriginX = undefined;
        n.fearOriginZ = undefined;
      }
    }
    this.tickOrchid(n, dt);
    this.tickCyclone(n, dt, elapsed);
    if (n.stunTimer <= 0 && (n.cycloneTimer ?? 0) <= 0 && (n.fearTimer ?? 0) > 0) {
      if (n.rootTimer <= 0) {
        let fx = n.x - (n.fearOriginX ?? n.x);
        let fz = n.z - (n.fearOriginZ ?? n.z);
        const fd = Math.hypot(fx, fz);
        if (fd < 0.05) {
          fx = Math.sin(n.rotation);
          fz = Math.cos(n.rotation);
        } else {
          fx /= fd;
          fz /= fd;
        }
        const awayX = THREE.MathUtils.clamp(n.x + fx * 10, -MAP_HALF + 2, MAP_HALF - 2);
        const awayZ = THREE.MathUtils.clamp(n.z + fz * 10, -MAP_HALF + 2, MAP_HALF - 2);
        this.stepToward(n, awayX, awayZ, n.moveSpeed * n.slowFactor, dt);
      } else {
        n.vx = 0;
        n.vz = 0;
      }
    } else if (n.stunTimer <= 0 && (n.cycloneTimer ?? 0) <= 0) {
      // Leash reset if pulled too far from camp
      if (distFromHome > leash) {
        n.aggro = false;
        n.targetId = null;
      }

      let target = n.targetId ? this.entities.get(n.targetId) : undefined;
      if (
        !target ||
        !target.alive ||
        target.team === 'neutral' ||
        this.isUntargetableByUnits(target) ||
        (target.kind === 'hero' && (target.smokeTimer ?? 0) > 0)
      ) {
        target = undefined;
        n.targetId = null;
      }

      // Passive proximity aggro against nearby visible heroes
      if (!target && n.aggro !== true && distFromHome < 5) {
        for (const h of this.entities.values()) {
          if (
            h.kind === 'hero' &&
            h.alive &&
            (h.smokeTimer ?? 0) <= 0 &&
            !this.isUntargetableByUnits(h) &&
            Math.hypot(h.x - n.x, h.z - n.z) <= aggroR
          ) {
            n.aggro = true;
            n.targetId = h.id;
            target = h;
            break;
          }
        }
      } else if (!target && n.aggro) {
        target = this.findNearestEnemy(n.x, n.z, 'neutral', 10.5, false) ?? undefined;
        if (target) n.targetId = target.id;
        else n.aggro = false;
      }

      if (target && n.aggro) {
        const d = Math.hypot(target.x - n.x, target.z - n.z);
        if (d <= n.attackRange + target.radius) {
          n.rotation = Math.atan2(target.x - n.x, target.z - n.z);
          n.vx = 0;
          n.vz = 0;
          if (n.attackTimer <= 0) this.performBasicAttack(n, target);
        } else if (n.rootTimer <= 0) {
          this.stepToward(n, target.x, target.z, n.moveSpeed * n.slowFactor, dt);
        }
      } else if (distFromHome > 0.6 && n.rootTimer <= 0) {
        // Walk back to home spot and regenerate HP slowly
        this.stepToward(n, homeX, homeZ, n.moveSpeed * 1.15, dt);
        n.hp = Math.min(n.maxHp, n.hp + n.maxHp * 0.1 * dt);
      } else {
        n.vx = 0;
        n.vz = 0;
        if (n.hp < n.maxHp) {
          n.hp = Math.min(n.maxHp, n.hp + n.maxHp * 0.06 * dt);
        }
      }
    }

    if (n.model.floatingCrystal) {
      n.model.floatingCrystal.rotation.y = elapsed * 1.8;
    }

    this.resolveSoftCollisions(n);
    this.syncModelTransform(n, dt, elapsed);
  }

  private updateTower(tw: Entity, dt: number): Entity | null {
    if (!tw.alive) return null;
    if (tw.attackTimer > 0) tw.attackTimer = Math.max(0, tw.attackTimer - dt);
    if (tw.hitFlash > 0) tw.hitFlash = Math.max(0, tw.hitFlash - dt);

    let target = tw.targetId ? this.entities.get(tw.targetId) : undefined;
    if (
      !target ||
      !target.alive ||
      !this.isEntityVisibleToTeam(target, tw.team) ||
      this.isUntargetableByUnits(target) ||
      Math.hypot(target.x - tw.x, target.z - tw.z) > tw.attackRange + target.radius
    ) {
      target = undefined;
      tw.targetId = null;
    }

    // Prioritize enemy creeps inside range over heroes (fair Dota rule!)
    if (!target) {
      let bestCreep: Entity | null = null;
      let bestCreepD = Infinity;
      let bestHero: Entity | null = null;
      let bestHeroD = Infinity;
      const maxTowerSq = (tw.attackRange + 5) * (tw.attackRange + 5);
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === tw.team || ent.team === 'neutral') continue;
        if (this.isUntargetableByUnits(ent)) continue;
        const dx = ent.x - tw.x;
        const dz = ent.z - tw.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > maxTowerSq) continue; // Distance cull BEFORE visibility check
        const d = Math.sqrt(dSq);
        if (d > tw.attackRange + ent.radius) continue;
        if (!this.isEntityVisibleToTeam(ent, tw.team)) continue;
        if ((ent.kind === 'creep' || ent.kind === 'spiderling') && d < bestCreepD) {
          bestCreepD = d;
          bestCreep = ent;
        } else if (ent.kind === 'hero' && d < bestHeroD) {
          bestHeroD = d;
          bestHero = ent;
        }
      }
      target = bestCreep ?? bestHero ?? undefined;
      tw.targetId = target ? target.id : null;
    }

    if (target && tw.attackTimer <= 0) {
      tw.attackTimer = tw.attackCooldown;
      const topY = tw.y + 6.7 + towerHeightBoost(tw.tier);
      this.spawnProjectile({
        team: tw.team,
        sourceId: tw.id,
        x: tw.x,
        y: topY,
        z: tw.z,
        vx: 0,
        vz: 0,
        targetId: target.id,
        speed: tw.projectileSpeed,
        damage: tw.damage,
        color: tw.team === 'radiant' ? 0x5ef2be : 0xff4d30,
        radius: 0.45,
        life: 1.5,
      });
      const p = this.getPlayer();
      this.emitSfx('towerShot', tw.x, tw.z);
    }

    return target && target.isPlayer ? target : null;
  }

  private performBasicAttack(attacker: Entity, target: Entity) {
    if ((attacker.hexTimer ?? 0) > 0 || (attacker.etherealTimer ?? 0) > 0 || (attacker.disarmTimer ?? 0) > 0) return;
    if (this.isUntargetableByUnits(target)) return;
    if ((attacker.smokeTimer ?? 0) > 0) {
      attacker.smokeTimer = 0;
      this.recalcHeroStats(attacker);
    }
    attacker.attackTimer = attacker.attackCooldown;
    attacker.attackAnim = 1.0;

    if (attacker.isRanged) {
      const color =
        attacker.kind === 'hero'
          ? attacker.classId === 'mage' || attacker.classId === 'storm_spirit'
            ? attacker.team === 'radiant'
              ? 0x38bdf8
              : 0xf43f5e
            : attacker.classId === 'engineer'
              ? attacker.team === 'radiant'
                ? 0xfbbf24
                : 0xf97316
              : attacker.classId === 'viper'
                ? 0x84cc16
                : attacker.classId === 'chronomancer'
                  ? 0xe879f9
                  : attacker.classId === 'furion'
                    ? 0x4ade80
                    : attacker.team === 'radiant'
                      ? 0x4ade80
                      : 0xfb923c
          : attacker.team === 'radiant'
            ? 0x86efac
            : 0xf87171;
      const overloadProc = Boolean(attacker.classId === 'storm_spirit' && attacker.stormOverloadReady);
      if (overloadProc) attacker.stormOverloadReady = false;
      const overloadLvl = attacker.abilityLevels?.[2] ?? 1;
      const fireArrow = (tgt: Entity, dmg: number) => {
        this.spawnProjectile({
          team: attacker.team,
          sourceId: attacker.id,
          x: attacker.x,
          y: attacker.y + 1.35,
          z: attacker.z,
          vx: 0,
          vz: 0,
          targetId: tgt.id,
          speed: attacker.projectileSpeed,
          damage: dmg,
          color: overloadProc ? 0x7dd3fc : color,
          radius: attacker.kind === 'hero' ? (overloadProc ? 0.42 : 0.3) : 0.22,
          life: 1.2,
          isSpell: false,
          damageType: 'physical',
          isOverload: overloadProc,
          overloadDmg: overloadProc ? 20 + overloadLvl * 20 : undefined,
          overloadRadius: overloadProc ? 4.8 : undefined,
          overloadAbDef: overloadProc ? HERO_CLASSES.storm_spirit.abilities[2] : undefined,
          necroManaBurn:
            attacker.kind === 'spiderling' && attacker.necroKind === 'archer'
              ? [18, 32, 48][(attacker.necroLevel ?? 1) - 1]
              : undefined,
        });
      };
      fireArrow(target, attacker.damage);
      if ((attacker.focusFireTimer ?? 0) > 0) {
        let extras = 0;
        for (const ent of this.entities.values()) {
          if (extras >= 2) break;
          if (!ent.alive || ent.id === target.id || ent.team === attacker.team || ent.team === 'neutral') continue;
          if (ent.kind === 'ancient' && !this.isAncientVulnerable(ent.team as Team)) continue;
          if (Math.hypot(ent.x - attacker.x, ent.z - attacker.z) <= attacker.attackRange + ent.radius + 3.0) {
            fireArrow(ent, attacker.damage * 0.65);
            extras++;
          }
        }
      }
      if (attacker.kind === 'hero') {
        const isMagic =
          attacker.classId === 'mage' ||
          attacker.classId === 'engineer' ||
          attacker.classId === 'chronomancer' ||
          attacker.classId === 'furion' ||
          attacker.classId === 'storm_spirit';
        this.emitSfx(isMagic ? 'magic' : 'bow', attacker.x, attacker.z);
      }
    } else {
      this.dealDamage(target, attacker.damage, attacker, 'physical', undefined, false);
      // Broodmother passive: Incapacitating Bite (slow + miss chance)
      if (attacker.classId === 'broodmother' && !attacker.isIllusion && target.kind !== 'tower' && target.kind !== 'barracks' && target.kind !== 'ancient') {
        const eLvl = attacker.abilityLevels?.[2] ?? 0;
        if (eLvl > 0) {
          target.slowTimer = Math.max(target.slowTimer, 2.5);
          target.slowFactor = Math.min(target.slowFactor, [0.8, 0.74, 0.67, 0.6][Math.min(3, eLvl - 1)]);
          target.broodBiteSlowTimer = 2.5;
          target.broodBiteMissChance = [0.3, 0.4, 0.5, 0.6][Math.min(3, eLvl - 1)];
        }
      }
      // Necronomicon Warrior (6.85) passive: Mana Break (burns 25/50/75 mana + bonus damage)
      if (
        attacker.kind === 'spiderling' &&
        attacker.necroKind === 'warrior' &&
        target.kind === 'hero' &&
        (target.mana ?? 0) > 0 &&
        (target.magicBreakerTimer ?? 0) <= 0
      ) {
        const lvl = (attacker.necroLevel ?? 1) as 1 | 2 | 3;
        const burn = Math.min(target.mana ?? 0, [25, 50, 75][lvl - 1] ?? 25);
        if (burn > 0) {
          target.mana = Math.max(0, (target.mana ?? 0) - burn);
          this.dealDamage(target, burn, attacker, 'physical', undefined, true);
          this.addFloat(target.x, target.y + 2.4, target.z, `-${Math.round(burn)} МП`, '#38bdf8', 11);
        }
      }
      if (attacker.kind === 'hero') this.emitSfx('melee', target.x, target.z);
    }
  }

  private hasWebFreePathing(ent: Entity): boolean {
    return Boolean(ent.inWeb && !ent.isTreant && !ent.necroKind && (ent.classId === 'broodmother' || ent.kind === 'spiderling'));
  }

  private hasUnitPhasing(ent: Entity): boolean {
    return (
      this.hasWebFreePathing(ent) ||
      (ent.phaseTimer ?? 0) > 0 ||
      (ent.cycloneTimer ?? 0) > 0 ||
      Boolean(ent.emberRemnantDash) ||
      Boolean(ent.emberSleight) ||
      Boolean(ent.stormZip) ||
      Boolean(ent.esRollingBoulder)
    );
  }

  private stepToward(ent: Entity, tx: number, tz: number, speed: number, dt: number) {
    const dx = tx - ent.x;
    const dz = tz - ent.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.01) return;
    const nx = dx / dist;
    const nz = dz / dist;
    ent.vx = nx * speed;
    ent.vz = nz * speed;
    const nextX = THREE.MathUtils.clamp(ent.x + ent.vx * dt, -MAP_HALF + 2, MAP_HALF - 2);
    const nextZ = THREE.MathUtils.clamp(ent.z + ent.vz * dt, -MAP_HALF + 2, MAP_HALF - 2);
    if (this.hasWebFreePathing(ent)) {
      ent.x = nextX;
      ent.z = nextZ;
    } else {
      const resolved = resolvePlateauCliffMove(ent.x, ent.z, nextX, nextZ);
      ent.x = resolved.x;
      ent.z = resolved.z;
    }
    ent.rotation = Math.atan2(nx, nz);
    ent.walkPhase += dt * speed * 1.45;
  }

  private resolveSoftCollisions(ent: Entity) {
    // Full pass-through during Storm Spirit Ball Lightning and Ember Spirit Fire Remnant dash / Sleight of Fist:
    // ignore buildings, units, forest trees, and Sprout barriers completely.
    if (ent.stormZip || ent.emberRemnantDash || ent.emberSleight) {
      ent.x = THREE.MathUtils.clamp(ent.x, -MAP_HALF + 2, MAP_HALF - 2);
      ent.z = THREE.MathUtils.clamp(ent.z, -MAP_HALF + 2, MAP_HALF - 2);
      ent.y = groundHeightAt(ent.x, ent.z);
      return;
    }
    const freeWeb = this.hasWebFreePathing(ent);
    const phasing = this.hasUnitPhasing(ent);

    // Push out of structures & other units using per-tick spatial hash grid (O(1) neighbor lookup)
    const gSize = this.spatialCellSize;
    const gx = Math.floor(ent.x / gSize);
    const gz = Math.floor(ent.z / gSize);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const bucket = this.spatialGrid.get(this.treeCellKey(gx + ox, gz + oz));
        if (!bucket) continue;
        for (let bi = 0; bi < bucket.length; bi++) {
          const other = bucket[bi];
          if (other.id === ent.id || !other.alive || other.kind === 'ward') continue;
          const isStruct = other.kind === 'tower' || other.kind === 'barracks' || other.kind === 'ancient';
          if (!isStruct && (phasing || this.hasUnitPhasing(other))) continue;
          const dx = ent.x - other.x;
          const dz = ent.z - other.z;
          const minD = ent.radius + other.radius;
          const dSq = dx * dx + dz * dz;
          if (dSq > 0.0001 && dSq < minD * minD) {
            const d = Math.sqrt(dSq);
            const weight = isStruct
              ? 1.0
              : ent.kind === 'creep' && other.kind === 'hero'
                ? 0.92
                : ent.kind === 'hero' && other.kind === 'creep'
                  ? 0.08
                  : ent.kind === 'spiderling' && other.kind === 'hero'
                    ? 0.55
                    : ent.kind === 'hero' && other.kind === 'spiderling'
                      ? 0.45
                      : ent.kind === 'spiderling' && other.kind === 'spiderling'
                        ? 0.55
                        : 0.42;
            const push = (minD - d) * weight;
            ent.x += (dx / d) * push;
            ent.z += (dz / d) * push;
          }
        }
      }
    }
    // Soft collision against standing interactive forest trees (2 passes + gentle slide prevents wedging)
    if (!freeWeb) {
      for (let pass = 0; pass < 2; pass++) {
        const cx = Math.floor(ent.x / 8);
        const cz = Math.floor(ent.z / 8);
        let pushedAny = false;
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const list = this.treeGrid.get(this.treeCellKey(cx + ox, cz + oz));
            if (!list) continue;
            for (const tr of list) {
              if (!tr.alive) continue;
              const dx = ent.x - tr.x;
              const dz = ent.z - tr.z;
              const minD = ent.radius * 0.85 + tr.radius * 0.44;
              const dSq = dx * dx + dz * dz;
              if (dSq < minD * minD) {
                const d = Math.sqrt(dSq);
                const nx = d > 0.001 ? dx / d : Math.cos(ent.rotation || 0);
                const nz = d > 0.001 ? dz / d : Math.sin(ent.rotation || 0);
                const push = (minD - d) + 0.02;
                ent.x += nx * push;
                ent.z += nz * push;
                pushedAny = true;
              }
            }
          }
        }
        if (!pushedAny) break;
      }
      // Nature's Prophet Sprout: solid ring of trees traps units inside and keeps others outside
      for (const z of this.zones) {
        if (z.kind !== 'sprout') continue;
        const dx = ent.x - z.x;
        const dz = ent.z - z.z;
        const d = Math.hypot(dx, dz);
        const treeWallHalf = 0.5;
        const innerLimit = Math.max(0.5, z.radius - treeWallHalf - ent.radius);
        const outerLimit = z.radius + treeWallHalf + ent.radius;
        if (d > innerLimit && d < outerLimit) {
          const nx = d > 0.001 ? dx / d : 1;
          const nz = d > 0.001 ? dz / d : 0;
          if (d < z.radius) {
            ent.x = z.x + nx * innerLimit;
            ent.z = z.z + nz * innerLimit;
          } else {
            ent.x = z.x + nx * outerLimit;
            ent.z = z.z + nz * outerLimit;
          }
        }
      }
    }
    ent.x = THREE.MathUtils.clamp(ent.x, -MAP_HALF + 2, MAP_HALF - 2);
    ent.z = THREE.MathUtils.clamp(ent.z, -MAP_HALF + 2, MAP_HALF - 2);
    ent.y = groundHeightAt(ent.x, ent.z);
  }

  private syncModelTransform(ent: Entity, dt: number, elapsed: number) {
    const m = ent.model;
    let liftY = 0;
    let rotY = ent.rotation;
    if ((ent.cycloneTimer ?? 0) > 0) {
      const dur = ent.cycloneDuration || 2.5;
      const prog = THREE.MathUtils.clamp(1 - ent.cycloneTimer! / dur, 0, 1);
      const env = Math.sin(prog * Math.PI);
      liftY = Math.min(1, env * 2.2) * 3.1 + Math.sin(elapsed * 7.5) * 0.25;
      rotY = elapsed * 10.5;
    }
    m.root.position.set(ent.x, ent.y + liftY, ent.z);
    m.root.rotation.y = rotY;

    const speedMag = Math.hypot(ent.vx, ent.vz);
    const moving = speedMag > 0.25;
    const p = ent.walkPhase;
    const heroId = m.heroClassId;

    if (ent.attackAnim > 0) {
      ent.attackAnim = Math.max(0, ent.attackAnim - dt * 3.8);
    }
    if ((ent.castAnim ?? 0) > 0) {
      ent.castAnim = Math.max(0, (ent.castAnim ?? 0) - dt);
    }

    if (heroId && m.body) {
      const b = m.body;
      const lLeg = m.leftLeg;
      const rLeg = m.rightLeg;
      const lArm = m.leftArmPivot;
      const rArm = m.rightArmPivot;
      const head = m.head;
      const cape = m.cape;

      // Reset secondary transforms smoothly before applying class-specific gait
      // (Prevents += offsets from attacks/casts accumulating into upward float!)
      b.position.y = 0;
      b.rotation.set(0, 0, 0);
      if (head) head.rotation.set(0, 0, 0);
      if (lArm) lArm.rotation.set(0, 0, 0);
      if (rArm) rArm.rotation.set(0, 0, 0);
      if (cape) cape.rotation.set(0, 0, 0);

      if (heroId === 'paladin') {
        // Noble Heavy March: firm upright stride, steady shield brace, proud banner cape
        if (moving) {
          const s = Math.sin(p * 0.92);
          b.position.y = Math.abs(s) * 0.14;
          b.rotation.x = 0.06;
          b.rotation.y = s * 0.08;
          b.rotation.z = s * 0.03;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.52;
            rLeg.rotation.x = -s * 0.52;
          }
          if (lArm) {
            lArm.rotation.x = -0.32 + Math.sin(p * 0.92 + 0.4) * 0.08;
            lArm.rotation.y = 0.18;
          }
          if (rArm) rArm.rotation.x = -s * 0.42;
          if (cape) {
            cape.rotation.x = 0.24 + Math.abs(s) * 0.16;
            cape.rotation.z = Math.cos(p * 0.92) * 0.06;
          }
          if (head) head.rotation.x = -0.04;
        } else {
          b.position.y = Math.sin(elapsed * 2.2) * 0.03;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (lArm) lArm.rotation.x = -0.22;
          if (cape) cape.rotation.x = 0.06 + Math.sin(elapsed * 2.0) * 0.04;
        }
      } else if (heroId === 'berserker') {
        // Savage Asymmetric Lumber: heavy stomping lurch, rolling shoulders, dragging axe bounce
        if (moving) {
          const asym = Math.sin(p * 0.88) + 0.22 * Math.sin(p * 1.76);
          b.position.y = Math.abs(Math.sin(p * 0.88)) * 0.2;
          b.rotation.x = 0.15 + Math.abs(Math.sin(p * 0.88)) * 0.05;
          b.rotation.z = asym * 0.09;
          b.rotation.y = Math.sin(p * 0.88) * 0.14;
          if (lLeg && rLeg) {
            lLeg.rotation.x = asym * 0.56;
            rLeg.rotation.x = -Math.sin(p * 0.88) * 0.46;
          }
          if (lArm) lArm.rotation.x = -Math.sin(p * 0.88) * 0.62 - 0.15;
          if (rArm) {
            rArm.rotation.x = 0.2 + Math.sin(p * 0.88) * 0.44;
            rArm.rotation.z = -0.14;
          }
          if (head) head.rotation.x = -0.1 + Math.sin(p * 1.76) * 0.04;
          if (cape) {
            cape.rotation.x = 0.34 + Math.abs(asym) * 0.18;
            cape.rotation.z = -asym * 0.08;
          }
        } else {
          b.position.y = Math.sin(elapsed * 2.8) * 0.04;
          b.rotation.x = 0.08;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (cape) cape.rotation.x = 0.08 + Math.sin(elapsed * 2.1) * 0.05;
        }
      } else if (heroId === 'titan') {
        // Colossal Seismic Stomp: slow thunderous footfalls, heavy boulder torso roll
        if (moving) {
          const sp = p * 0.62;
          const s = Math.sin(sp);
          b.position.y = Math.pow(Math.abs(s), 0.72) * 0.18;
          b.rotation.x = 0.08;
          b.rotation.z = s * 0.11;
          b.rotation.y = s * 0.1;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.42;
            rLeg.rotation.x = -s * 0.42;
          }
          if (lArm) lArm.rotation.x = -s * 0.34;
          if (rArm) rArm.rotation.x = s * 0.3 + 0.12;
          if (cape) cape.rotation.x = 0.18 + Math.abs(s) * 0.1;
        } else {
          b.position.y = Math.sin(elapsed * 1.5) * 0.04;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
        }
      } else if (heroId === 'assassin') {
        // Low Crouched Ninja Sprint: rapid darting steps, deep forward lean, swept-back blades
        if (moving) {
          const sp = p * 1.38;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.11 - 0.06;
          b.rotation.x = 0.28;
          b.rotation.y = s * 0.12;
          b.rotation.z = s * 0.05;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.8;
            rLeg.rotation.x = -s * 0.8;
          }
          if (lArm) {
            lArm.rotation.x = 0.62 + Math.sin(sp + 0.5) * 0.16;
            lArm.rotation.z = 0.18;
          }
          if (rArm) {
            rArm.rotation.x = 0.58 - Math.sin(sp + 0.5) * 0.16;
            rArm.rotation.z = -0.18;
          }
          if (head) head.rotation.x = -0.22;
          if (cape) {
            cape.rotation.x = 0.68 + Math.abs(s) * 0.2;
            cape.rotation.z = s * 0.1;
          }
        } else {
          b.position.y = -0.05 + Math.sin(elapsed * 3.2) * 0.025;
          b.rotation.x = 0.12;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (lArm) lArm.rotation.x = 0.25;
          if (rArm) rArm.rotation.x = 0.25;
          if (cape) cape.rotation.x = 0.16 + Math.sin(elapsed * 2.8) * 0.05;
        }
      } else if (heroId === 'ranger') {
        // Agile Forest Jog: light springy stride, stabilized bow hand, lively torso twist
        if (moving) {
          const sp = p * 1.18;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.18;
          b.rotation.x = 0.1;
          b.rotation.y = s * 0.11;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.68;
            rLeg.rotation.x = -s * 0.68;
          }
          if (lArm) lArm.rotation.x = -s * 0.58;
          if (rArm) {
            // Bow stabilized out front while jogging
            rArm.rotation.x = -0.28 + Math.cos(sp) * 0.07;
            rArm.rotation.y = -0.1;
          }
          if (head) head.rotation.x = -0.08;
          if (cape) {
            cape.rotation.x = 0.4 + Math.abs(s) * 0.18;
            cape.rotation.z = -s * 0.07;
          }
        } else {
          b.position.y = Math.sin(elapsed * 2.6) * 0.03;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (rArm) rArm.rotation.x = -0.18;
          if (cape) cape.rotation.x = 0.08 + Math.sin(elapsed * 2.2) * 0.04;
        }
      } else if (heroId === 'viper') {
        // Sinuous Slithering Stalk: weaving hip sway, low predator posture, sweeping crossbow
        if (moving) {
          const sp = p * 1.12;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.1 - 0.04;
          b.rotation.x = 0.18;
          b.rotation.z = s * 0.11;
          b.rotation.y = Math.cos(sp) * 0.18;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.6;
            rLeg.rotation.x = -s * 0.6;
          }
          if (lArm) lArm.rotation.x = -s * 0.42;
          if (rArm) {
            rArm.rotation.x = -0.2 + s * 0.1;
            rArm.rotation.y = -s * 0.14;
          }
          if (head) head.rotation.x = -0.14;
          if (cape) {
            cape.rotation.x = 0.46;
            cape.rotation.z = s * 0.16;
          }
        } else {
          b.position.y = Math.sin(elapsed * 2.9) * 0.035;
          b.rotation.y = Math.sin(elapsed * 1.6) * 0.06;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
        }
      } else if (heroId === 'mage') {
        // Ethereal Levitation Glide: smooth hover above ground, trailing feet, spinning sigil
        if (moving) {
          b.position.y = 0.24 + Math.sin(elapsed * 3.8) * 0.1;
          b.rotation.x = 0.15;
          b.rotation.z = Math.sin(p * 0.7) * 0.05;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0.34 + Math.sin(elapsed * 3.0) * 0.08;
            rLeg.rotation.x = 0.42 - Math.sin(elapsed * 3.0) * 0.08;
          }
          if (lArm) lArm.rotation.x = -0.22 + Math.sin(elapsed * 3.2) * 0.08;
          if (rArm) rArm.rotation.x = -0.16;
          if (cape) {
            cape.rotation.x = 0.48 + Math.sin(elapsed * 4.2) * 0.12;
          }
        } else {
          b.position.y = 0.16 + Math.sin(elapsed * 2.6) * 0.08;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0.16;
            rLeg.rotation.x = 0.22;
          }
          if (cape) cape.rotation.x = 0.14 + Math.sin(elapsed * 2.2) * 0.06;
        }
      } else if (heroId === 'engineer') {
        // Brisk Mechanical Waddle: bouncy energetic stride, brass waddle roll, spinning turbine
        if (ent.pendingCast && ent.pendingCast.duration > 0) {
          const prog = THREE.MathUtils.clamp(1 - ent.pendingCast.timer / ent.pendingCast.duration, 0, 1);
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0.08;
            rLeg.rotation.x = -0.08;
          }
          if (ent.pendingCast.abId === 'laser') {
            // Aim shoulder cannon forward with electric charge recoil
            const tremor = Math.sin(elapsed * 48) * 0.035;
            b.position.y = Math.sin(prog * Math.PI) * 0.08;
            b.rotation.x = 0.1 + prog * 0.08;
            b.rotation.y = -0.18;
            if (rArm) {
              rArm.rotation.x = -Math.PI * 0.44 - Math.sin(prog * Math.PI) * 0.16 + tremor;
              rArm.rotation.z = tremor * 0.6;
            }
            if (lArm) lArm.rotation.x = -0.32 - prog * 0.22;
            if (head) head.rotation.x = -0.06;
          } else if (ent.pendingCast.abId === 'march') {
            // Wind up both wrenches high, then slam forward to release the swarm
            const wind = prog < 0.72 ? prog / 0.72 : 1 - (prog - 0.72) / 0.28;
            b.position.y = wind * 0.14;
            b.rotation.x = -0.18 * wind + 0.24 * (prog > 0.72 ? 1 - wind : 0);
            if (rArm) rArm.rotation.x = -Math.PI * 0.62 * wind + 0.35 * (prog > 0.72 ? 1 - wind : 0);
            if (lArm) lArm.rotation.x = -Math.PI * 0.58 * wind + 0.35 * (prog > 0.72 ? 1 - wind : 0);
            if (head) head.rotation.x = -0.1 * wind;
          }
        } else if (moving) {
          const sp = p * 1.25;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.16;
          b.rotation.z = s * 0.11;
          b.rotation.x = 0.08;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.62;
            rLeg.rotation.x = -s * 0.62;
          }
          if (lArm) lArm.rotation.x = -s * 0.56;
          if (rArm) rArm.rotation.x = -0.22 + Math.sin(sp * 2) * 0.06;
          if (cape) cape.rotation.x = 0.22 + Math.abs(s) * 0.1;
        } else {
          b.position.y = Math.sin(elapsed * 3.0) * 0.025;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
        }
      } else if (heroId === 'chronomancer') {
        // Cosmic Temporal Drift: serene high glide, trailing cloak, counter-rotating astrolabe halos
        if (moving) {
          b.position.y = 0.28 + Math.sin(elapsed * 2.6) * 0.12;
          b.rotation.x = 0.12;
          b.rotation.z = Math.sin(elapsed * 1.8) * 0.06;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0.4 + Math.sin(elapsed * 2.2) * 0.07;
            rLeg.rotation.x = 0.48 - Math.sin(elapsed * 2.2) * 0.07;
          }
          if (lArm) lArm.rotation.x = -0.3 + Math.sin(elapsed * 2.5) * 0.08;
          if (cape) cape.rotation.x = 0.45 + Math.sin(elapsed * 3.0) * 0.1;
        } else {
          b.position.y = 0.2 + Math.sin(elapsed * 2.1) * 0.09;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0.2;
            rLeg.rotation.x = 0.24;
          }
          if (cape) cape.rotation.x = 0.12 + Math.sin(elapsed * 1.8) * 0.05;
        }
      } else if (heroId === 'chaos_knight') {
        // Armored Warhorse Gallop: 4-leg diagonal gait, surging chest pitch, whipping fiery tail
        const rlLeg = m.rearLeftLeg;
        const rrLeg = m.rearRightLeg;
        if (moving) {
          const sp = p * 1.32;
          const s = Math.sin(sp);
          b.position.y = Math.abs(Math.sin(sp * 0.5)) * 0.24;
          b.rotation.x = Math.cos(sp) * 0.08 + 0.04;
          b.rotation.z = s * 0.04;
          if (lLeg) lLeg.rotation.x = s * 0.68;
          if (rrLeg) rrLeg.rotation.x = s * 0.62;
          if (rLeg) rLeg.rotation.x = -s * 0.68;
          if (rlLeg) rlLeg.rotation.x = -s * 0.62;
          if (head) head.rotation.x = Math.cos(sp) * 0.08;
          if (rArm) rArm.rotation.x = -0.18 + Math.sin(sp) * 0.12;
          if (lArm) lArm.rotation.x = -0.12;
          if (cape) {
            cape.rotation.x = 0.42 + Math.abs(s) * 0.24;
            cape.rotation.y = Math.sin(sp * 0.5) * 0.16;
          }
        } else {
          b.position.y = Math.sin(elapsed * 2.1) * 0.035;
          if (lLeg) lLeg.rotation.x = 0;
          if (rLeg) rLeg.rotation.x = 0;
          if (rlLeg) rlLeg.rotation.x = 0;
          if (rrLeg) rrLeg.rotation.x = 0;
          if (cape) {
            cape.rotation.x = 0.1 + Math.sin(elapsed * 2.6) * 0.05;
            cape.rotation.y = Math.sin(elapsed * 1.9) * 0.08;
          }
        }
      } else if (heroId === 'tiny') {
        // Living Granite Giant: ponderous heavy lumber with wide shoulder roll & club swing
        if (moving) {
          const sp = p * 0.66;
          const s = Math.sin(sp);
          b.position.y = Math.pow(Math.abs(s), 0.72) * 0.17;
          b.rotation.x = 0.06;
          b.rotation.z = s * 0.1;
          b.rotation.y = s * 0.12;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.4;
            rLeg.rotation.x = -s * 0.4;
          }
          if (lArm) lArm.rotation.x = -s * 0.42;
          if (rArm) rArm.rotation.x = s * 0.36 + 0.08;
          if (head) head.rotation.x = Math.sin(sp * 2) * 0.04;
        } else {
          b.position.y = Math.sin(elapsed * 1.4) * 0.04;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
        }
      } else if (heroId === 'naga_siren') {
        // Serpentine Sea Slither: sinuous horizontal weave & swishing fluke fin
        if (moving) {
          const sp = p * 1.18;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.08;
          b.rotation.x = 0.12;
          b.rotation.y = s * 0.2;
          b.rotation.z = -s * 0.09;
          if (lArm) lArm.rotation.x = -0.25 + s * 0.28;
          if (rArm) rArm.rotation.x = -0.25 - s * 0.28;
          if (head) head.rotation.y = -s * 0.12;
          if (cape) {
            cape.rotation.y = Math.cos(sp) * 0.36;
            cape.rotation.x = 0.14;
          }
        } else {
          b.position.y = Math.sin(elapsed * 2.4) * 0.05;
          b.rotation.y = Math.sin(elapsed * 1.5) * 0.07;
          if (cape) {
            cape.rotation.y = Math.sin(elapsed * 2.6) * 0.2;
          }
        }
      } else if (heroId === 'broodmother') {
        // Black Widow Spider Queen: menacing 8-leg tetrapod scuttle, swaying abdomen, snapping fangs, Dota 6.85 cast animations
        const legs = m.spiderLegs;
        const abd = m.spiderAbdomen;
        const atk = ent.attackAnim;
        if (ent.pendingCast && ent.pendingCast.duration > 0) {
          const prog = THREE.MathUtils.clamp(1 - ent.pendingCast.timer / ent.pendingCast.duration, 0, 1);
          if (ent.pendingCast.abId === 'spawn_spiderlings') {
            // Dota 6.85 Q: rear up, raise front legs & fangs, then lunge forward spitting brood venom
            const rear = prog < 0.65 ? prog / 0.65 : 1 - (prog - 0.65) / 0.35;
            const snap = prog >= 0.65 ? (prog - 0.65) / 0.35 : 0;
            b.position.y = rear * 0.28;
            b.rotation.x = -0.34 * rear + 0.28 * snap;
            b.rotation.z = Math.sin(elapsed * 26) * 0.03;
            if (abd) {
              abd.rotation.x = 0.28 * rear - 0.22 * snap;
              abd.rotation.y = Math.sin(elapsed * 20) * 0.06;
            }
            if (legs) {
              for (const hip of legs) {
                const side = (hip.userData?.side as number) ?? 1;
                const idx = (hip.userData?.idx as number) ?? 0;
                const baseY = (hip.userData?.baseYRot as number) ?? 0;
                const lift = idx === 0 ? rear * 0.55 : idx === 1 ? rear * 0.22 : -rear * 0.06;
                hip.rotation.y = baseY + (idx === 0 ? -0.18 * side * rear : 0);
                hip.rotation.z = side * lift;
              }
            }
            if (head) head.rotation.x = -0.26 * rear + 0.25 * snap;
            if (lArm) {
              lArm.rotation.x = -0.95 * rear + 0.4 * snap;
              lArm.rotation.y = -0.35 * rear;
            }
            if (rArm) {
              rArm.rotation.x = -0.95 * rear + 0.4 * snap;
              rArm.rotation.y = 0.35 * rear;
            }
          } else if (ent.pendingCast.abId === 'spin_web') {
            // Dota 6.85 W: crouch thorax low, raise & sway abdomen rapidly spinning silk thread
            const sway = Math.sin(prog * Math.PI * 3);
            const arch = Math.sin(prog * Math.PI);
            b.position.y = -0.06 + arch * 0.14;
            b.rotation.x = 0.22 * arch;
            b.rotation.y = sway * 0.2;
            if (abd) {
              abd.rotation.x = -0.36 * arch - 0.1;
              abd.rotation.y = sway * 0.32;
              abd.rotation.z = Math.cos(prog * Math.PI * 3) * 0.14;
            }
            if (legs) {
              for (const hip of legs) {
                const side = (hip.userData?.side as number) ?? 1;
                const idx = (hip.userData?.idx as number) ?? 0;
                const baseY = (hip.userData?.baseYRot as number) ?? 0;
                const silk = Math.sin(elapsed * 22 + idx * 0.9);
                hip.rotation.y = baseY + silk * 0.12 * side;
                hip.rotation.z = side * (idx >= 2 ? 0.26 * arch : 0.1 * arch);
              }
            }
            if (head) head.rotation.x = -0.18 * arch;
            if (lArm) lArm.rotation.x = -0.35 + sway * 0.18;
            if (rArm) rArm.rotation.x = -0.35 - sway * 0.18;
          }
        } else if (moving) {
          const sp = p * 1.95;
          b.position.y = Math.sin(sp * 2) * 0.065;
          b.rotation.x = 0.08 + atk * -0.18;
          b.rotation.z = Math.sin(sp) * 0.055;
          b.rotation.y = Math.cos(sp) * 0.04;
          if (abd) {
            abd.rotation.x = -0.06 + Math.sin(sp * 1.5) * 0.09 + atk * 0.14;
            abd.rotation.y = Math.cos(sp) * 0.11;
            abd.rotation.z = Math.sin(sp) * 0.06;
          }
          if (legs) {
            for (const hip of legs) {
              const side = (hip.userData?.side as number) ?? 1;
              const idx = (hip.userData?.idx as number) ?? 0;
              const baseY = (hip.userData?.baseYRot as number) ?? 0;
              const phase = sp + idx * 1.05 + (side === 1 ? Math.PI : 0);
              const sweep = Math.sin(phase);
              const lift = Math.max(0, Math.cos(phase));
              hip.rotation.y = baseY + sweep * 0.24 * side;
              hip.rotation.z = side * lift * 0.22;
            }
          }
          if (head) {
            head.rotation.x = Math.sin(sp * 2) * 0.05 - atk * 0.15;
            head.rotation.y = Math.cos(sp) * 0.08;
          }
          if (lArm) {
            lArm.rotation.x = -0.18 - atk * 0.65 + Math.sin(sp * 2) * 0.08;
            lArm.rotation.y = -atk * 0.28 + Math.cos(sp * 2) * 0.08;
          }
          if (rArm) {
            rArm.rotation.x = -0.18 - atk * 0.65 + Math.cos(sp * 2) * 0.08;
            rArm.rotation.y = atk * 0.28 - Math.cos(sp * 2) * 0.08;
          }
        } else {
          // Idle: slow predatory breathing, pulsing abdomen, subtle twitching front legs
          const br = Math.sin(elapsed * 2.4);
          b.position.y = br * 0.045;
          b.rotation.x = -atk * 0.22;
          if (abd) {
            abd.rotation.x = br * 0.07 + atk * 0.16;
            abd.rotation.y = Math.sin(elapsed * 1.3) * 0.06;
            abd.rotation.z = Math.cos(elapsed * 1.7) * 0.03;
          }
          if (legs) {
            for (const hip of legs) {
              const side = (hip.userData?.side as number) ?? 1;
              const idx = (hip.userData?.idx as number) ?? 0;
              const baseY = (hip.userData?.baseYRot as number) ?? 0;
              const idleWave = Math.sin(elapsed * 2.2 + idx * 1.1 + side * 0.8);
              const rearLift = idx === 0 ? atk * 0.35 : 0;
              hip.rotation.y = baseY + idleWave * (idx === 0 ? 0.08 : 0.035) * side;
              hip.rotation.z = side * (Math.max(0, idleWave) * 0.04 + rearLift);
            }
          }
          if (head) {
            head.rotation.x = -atk * 0.18 + br * 0.03;
            head.rotation.y = Math.sin(elapsed * 1.6) * 0.1;
          }
          if (lArm) {
            lArm.rotation.x = -0.12 - atk * 0.72 + Math.sin(elapsed * 3.8) * 0.07;
            lArm.rotation.y = -atk * 0.3 + Math.sin(elapsed * 4.5) * 0.06;
          }
          if (rArm) {
            rArm.rotation.x = -0.12 - atk * 0.72 + Math.sin(elapsed * 3.8) * 0.07;
            rArm.rotation.y = atk * 0.3 - Math.sin(elapsed * 4.5) * 0.06;
          }
        }

      } else if (heroId === 'furion') {
        // Nature's Prophet: serene woodland stride, swaying robe & leafy staff bob
        if (moving) {
          const sp = p * 1.05;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.14;
          b.rotation.x = 0.08;
          b.rotation.y = s * 0.09;
          b.rotation.z = s * 0.04;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.56;
            rLeg.rotation.x = -s * 0.56;
          }
          if (lArm) lArm.rotation.x = -s * 0.48;
          if (rArm) rArm.rotation.x = -0.26 + Math.cos(sp) * 0.12;
          if (cape) cape.rotation.x = 0.3 + Math.abs(s) * 0.14;
        } else {
          b.position.y = Math.sin(elapsed * 2.3) * 0.04;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (rArm) rArm.rotation.x = -0.14 + Math.sin(elapsed * 1.8) * 0.05;
          if (cape) cape.rotation.x = 0.08 + Math.sin(elapsed * 2.0) * 0.05;
        }
      } else if (heroId === 'storm_spirit') {
        // Storm Spirit: buoyant swagger glide, electric bounce, lively arms
        if (moving) {
          const sp = p * 1.28;
          const s = Math.sin(sp);
          b.position.y = 0.12 + Math.abs(s) * 0.16;
          b.rotation.x = 0.14;
          b.rotation.y = s * 0.16;
          b.rotation.z = -s * 0.07;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.65;
            rLeg.rotation.x = -s * 0.65;
          }
          if (lArm) lArm.rotation.x = -s * 0.58;
          if (rArm) rArm.rotation.x = s * 0.52 - 0.18;
          if (cape) cape.rotation.x = 0.4 + Math.abs(s) * 0.18;
        } else {
          b.position.y = 0.08 + Math.sin(elapsed * 3.0) * 0.06;
          b.rotation.y = Math.sin(elapsed * 1.8) * 0.08;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0.08;
            rLeg.rotation.x = -0.08;
          }
          if (cape) cape.rotation.x = 0.12 + Math.sin(elapsed * 2.6) * 0.06;
        }
      } else if (heroId === 'ember_spirit' || heroId === 'earth_spirit') {
        // Ember & Earth Spirit: agile martial stance, leaning stride, poised weapon
        if (moving) {
          const sp = p * (heroId === 'earth_spirit' ? 1.15 : 1.32);
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * (heroId === 'earth_spirit' ? 0.12 : 0.15);
          b.rotation.x = heroId === 'earth_spirit' ? 0.12 : 0.2;
          b.rotation.y = s * 0.15;
          b.rotation.z = s * 0.05;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.72;
            rLeg.rotation.x = -s * 0.72;
          }
          if (lArm) lArm.rotation.x = -0.35 + s * 0.35;
          if (rArm) rArm.rotation.x = -0.35 - s * 0.35;
          if (head) head.rotation.x = -0.14;
          if (cape) {
            cape.rotation.x = 0.52 + Math.abs(s) * 0.2;
            cape.rotation.z = s * 0.1;
          }
        } else {
          b.position.y = Math.sin(elapsed * 2.9) * 0.035;
          b.rotation.x = 0.08;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (lArm) lArm.rotation.x = -0.22;
          if (rArm) rArm.rotation.x = -0.22;
          if (cape) cape.rotation.x = 0.12 + Math.sin(elapsed * 2.5) * 0.06;
        }
      } else if (heroId === 'shadow_fiend') {
        // Shadow Fiend: ominous gliding hover, sweeping shadowy arms, towering presence
        if (moving) {
          b.position.y = 0.26 + Math.sin(elapsed * 4.0) * 0.08;
          b.rotation.x = 0.18;
          b.rotation.z = Math.sin(p * 0.8) * 0.06;
          if (lArm) lArm.rotation.x = -0.35 + Math.sin(elapsed * 3.2) * 0.12;
          if (rArm) rArm.rotation.x = -0.35 - Math.sin(elapsed * 3.2) * 0.12;
          if (cape) cape.rotation.x = 0.44 + Math.sin(elapsed * 4.4) * 0.1;
        } else {
          b.position.y = 0.18 + Math.sin(elapsed * 2.5) * 0.07;
          b.rotation.x = 0.04;
          if (lArm) lArm.rotation.x = -0.22 + Math.sin(elapsed * 2.0) * 0.08;
          if (rArm) rArm.rotation.x = -0.22 - Math.sin(elapsed * 2.0) * 0.08;
          if (cape) cape.rotation.x = 0.18 + Math.sin(elapsed * 2.2) * 0.06;
        }
      } else if (heroId === 'arc_warden' || heroId === 'necrophos' || heroId === 'spectre') {
        // Gentle mystical hover for Arc Warden, Necrophos & Spectre (Shadow Demon walks on 2 legs)
        b.position.y = (heroId === 'necrophos' ? 0.14 : heroId === 'spectre' ? 0.24 : 0.2) + Math.sin(elapsed * 2.8) * 0.07;
        b.rotation.x = moving ? 0.14 : 0.03;
        if (cape) cape.rotation.x = (moving ? 0.34 : 0.14) + Math.sin(elapsed * 3.0) * 0.06;
      } else if (heroId === 'ogre_magi') {
        // Heavy lumbering two-headed ogre waddle with lively club sway & head bob
        if (moving) {
          const sp = p * 0.88;
          const s = Math.sin(sp);
          b.position.y = Math.abs(s) * 0.12;
          b.rotation.x = 0.08;
          b.rotation.y = s * 0.1;
          b.rotation.z = s * 0.085;
          if (lLeg && rLeg) {
            lLeg.rotation.x = s * 0.56;
            rLeg.rotation.x = -s * 0.56;
          }
          if (lArm) lArm.rotation.x = -s * 0.48;
          if (rArm) rArm.rotation.x = s * 0.42 - 0.18;
          if (head) {
            head.rotation.y = Math.sin(sp * 0.5) * 0.12;
            head.rotation.z = -s * 0.08;
          }
          if (cape) cape.rotation.x = 0.28 + Math.abs(s) * 0.14;
        } else {
          b.position.y = Math.sin(elapsed * 2.1) * 0.035;
          if (lLeg && rLeg) {
            lLeg.rotation.x = 0;
            rLeg.rotation.x = 0;
          }
          if (lArm) lArm.rotation.x = Math.sin(elapsed * 1.9) * 0.06;
          if (rArm) rArm.rotation.x = -0.14 - Math.sin(elapsed * 1.9) * 0.06;
          if (head) head.rotation.z = Math.sin(elapsed * 1.6) * 0.06;
          if (cape) cape.rotation.x = 0.08 + Math.sin(elapsed * 2.0) * 0.04;
        }
      }

      // === Universal Auto-Attack ("тычка") Animation for ALL Heroes (Broodmother already has bespoke fangs/legs) ===
      const atk = ent.attackAnim;
      if (atk > 0.01 && heroId !== 'broodmother') {
        const swing = Math.sin(atk * Math.PI); // smooth 0 -> 1 -> 0 arc
        const wind = atk > 0.65 ? (1 - atk) / 0.35 : 0; // quick wind-up
        const isRangedHero = Boolean(HERO_CLASSES[heroId]?.isRanged);
        if (heroId === 'chaos_knight') {
          // Mounted charge: horse rears slightly, knight twists & thrusts lance forward
          b.position.y += swing * 0.22;
          b.rotation.x += -0.18 * swing + 0.12 * (1 - atk);
          b.rotation.y += -0.28 * swing;
          if (rArm) {
            rArm.rotation.x += -1.05 * swing;
            rArm.rotation.z += -0.18 * swing;
          }
          if (lArm) lArm.rotation.x += -0.35 * swing;
        } else if (isRangedHero) {
          // Bow/Crossbow draw & recoil or magical staff/orb thrust
          const isBow = heroId === 'ranger' || heroId === 'viper';
          b.rotation.y += (isBow ? -0.32 : -0.2) * swing;
          b.rotation.x += (isBow ? -0.06 : 0.14) * swing;
          if (rArm) {
            rArm.rotation.x += (isBow ? -0.68 : -0.82) * swing;
            rArm.rotation.y += (isBow ? -0.18 : 0.15) * swing;
          }
          if (lArm) {
            lArm.rotation.x += (isBow ? -0.78 : -0.35) * swing;
            lArm.rotation.z += (isBow ? 0.15 : 0) * swing;
          }
          if (head) head.rotation.y += (isBow ? 0.18 : 0.08) * swing;
        } else if (heroId === 'assassin' || heroId === 'ember_spirit' || heroId === 'naga_siren') {
          // Agile dual-blade / sweeping horizontal slash & lunge
          b.position.y += swing * 0.1;
          b.rotation.x += 0.22 * swing;
          b.rotation.y += 0.42 * swing - 0.18 * wind;
          if (rArm) {
            rArm.rotation.x += -1.25 * swing;
            rArm.rotation.z += -0.45 * swing;
          }
          if (lArm) {
            lArm.rotation.x += -0.85 * swing;
            lArm.rotation.z += 0.35 * swing;
          }
          if (cape) cape.rotation.x += 0.28 * swing;
        } else {
          // Heavy melee cleave (Paladin, Berserker, Titan, Tiny): overhead raise then brutal slam
          b.position.y += swing * 0.14;
          b.rotation.x += -0.22 * wind + 0.28 * swing;
          b.rotation.y += -0.3 * wind + 0.38 * swing;
          if (rArm) {
            rArm.rotation.x += -1.35 * swing;
            rArm.rotation.z += -0.25 * swing;
          }
          if (lArm) lArm.rotation.x += -0.5 * swing;
          if (cape) cape.rotation.x += 0.22 * swing;
        }
      }

      // === Universal Skill-Cast Animation (wind-up + cast release) for ALL Heroes ===
      const hasCustomPending =
        ent.pendingCast &&
        ((heroId === 'broodmother' && (ent.pendingCast.abId === 'spawn_spiderlings' || ent.pendingCast.abId === 'spin_web')) ||
          (heroId === 'engineer' && (ent.pendingCast.abId === 'laser' || ent.pendingCast.abId === 'march')));
      if (!hasCustomPending && ent.pendingCast && ent.pendingCast.duration > 0) {
        const prog = THREE.MathUtils.clamp(1 - ent.pendingCast.timer / ent.pendingCast.duration, 0, 1);
        const raise = Math.sin(prog * Math.PI * 0.85);
        const isUlt = ent.pendingCast.idx === 3;
        b.position.y += raise * (isUlt ? 0.32 : 0.18);
        b.rotation.x += isUlt ? -0.24 * raise : -0.14 * raise;
        b.rotation.y += Math.sin(prog * Math.PI * 2) * 0.12;
        if (rArm) {
          rArm.rotation.x = -Math.PI * (isUlt ? 0.72 : 0.56) * raise;
          rArm.rotation.z = -0.26 * raise;
        }
        if (lArm) {
          lArm.rotation.x = -Math.PI * (isUlt ? 0.72 : 0.42) * raise;
          lArm.rotation.z = 0.26 * raise;
        }
        if (head) head.rotation.x -= 0.18 * raise;
        if (cape) cape.rotation.x += 0.3 * raise;
      } else if ((ent.castAnim ?? 0) > 0.01 && (ent.castAnimDuration ?? 0.4) > 0) {
        const t = THREE.MathUtils.clamp(ent.castAnim! / (ent.castAnimDuration ?? 0.44), 0, 1);
        const pulse = Math.sin(t * Math.PI);
        const isUlt = ent.castAnimSlot === 3;
        const abId = ent.castAnimAbId ?? '';
        const isSpinCast =
          abId === 'helix' || abId === 'sleight_of_fist' || abId === 'ball_lightning' || abId === 'song_of_siren';
        if (isSpinCast) {
          b.rotation.y += (1 - t) * Math.PI * 2 * (isUlt ? 2 : 1);
          b.position.y += pulse * 0.26;
          if (rArm) rArm.rotation.z -= 0.65 * pulse;
          if (lArm) lArm.rotation.z += 0.65 * pulse;
        } else if (isUlt || abId === 'sprout' || abId === 'guardian_angel' || abId === 'chrono_sphere' || abId === 'wrath') {
          // Dramatic overhead skyward cast for ultimates, heals & summons
          b.position.y += pulse * 0.36;
          b.rotation.x += -0.26 * pulse;
          if (rArm) {
            rArm.rotation.x = -2.15 * pulse;
            rArm.rotation.z = -0.32 * pulse;
          }
          if (lArm) {
            lArm.rotation.x = -2.15 * pulse;
            lArm.rotation.z = 0.32 * pulse;
          }
          if (head) head.rotation.x -= 0.26 * pulse;
          if (cape) cape.rotation.x += 0.45 * pulse;
        } else {
          // Crisp forward thrust/wave cast for standard Q/W/E abilities
          b.position.y += pulse * 0.14;
          b.rotation.x += 0.22 * pulse;
          b.rotation.y += -0.26 * pulse;
          if (rArm) {
            rArm.rotation.x = -1.55 * pulse;
            rArm.rotation.z = -0.18 * pulse;
          }
          if (lArm) {
            lArm.rotation.x = -0.75 * pulse;
            lArm.rotation.z = 0.22 * pulse;
          }
          if (head) head.rotation.x -= 0.1 * pulse;
          if (cape) cape.rotation.x += 0.28 * pulse;
        }
      }

      // Secondary continuous animations on hero accessories
      if (m.backSpin) m.backSpin.rotation.z += dt * (moving ? 9.5 : 2.6);
      if (m.floatingHalo) m.floatingHalo.rotation.z += dt * (heroId === 'chronomancer' ? 1.15 : 1.6);
      if (m.floatingSigil) m.floatingSigil.rotation.z -= dt * (moving ? 2.2 : 0.9);
      if (m.floatingCrystal) m.floatingCrystal.rotation.y += dt * 2.4;
    } else if (ent.kind === 'spiderling' && !ent.isTreant && !ent.necroKind && m.spiderLegs) {
      // Rapid 6-leg scuttle & bouncy abdomen for Broodmother's spiderlings
      const sp = p * 2.4;
      if (m.body) {
        m.body.position.y = moving ? Math.abs(Math.sin(sp * 1.5)) * 0.08 : Math.sin(elapsed * 4.0 + ent.x) * 0.025;
        m.body.rotation.x = ent.attackAnim * -0.35 + (moving ? 0.08 : 0);
      }
      if (m.spiderAbdomen) {
        m.spiderAbdomen.rotation.x = moving ? Math.sin(sp * 1.4) * 0.14 : Math.sin(elapsed * 3.2) * 0.05;
      }
      for (const hip of m.spiderLegs) {
        const side = (hip.userData?.side as number) ?? 1;
        const idx = (hip.userData?.idx as number) ?? 0;
        const baseY = (hip.userData?.baseYRot as number) ?? 0;
        if (moving) {
          const ph = sp + idx * 1.2 + (side === 1 ? Math.PI : 0);
          hip.rotation.y = baseY + Math.sin(ph) * 0.34 * side;
          hip.rotation.z = side * Math.max(0, Math.cos(ph)) * 0.28;
        } else {
          hip.rotation.y = baseY + Math.sin(elapsed * 3.0 + idx) * 0.05 * side;
          hip.rotation.z = 0;
        }
      }
    } else {
      // Standard creep / non-hero animation
      if (m.body) {
        m.body.position.y = moving ? Math.abs(Math.sin(p)) * 0.14 : Math.sin(elapsed * 2.5) * 0.03;
      }
      if (m.leftLeg && m.rightLeg) {
        const swing = moving ? Math.sin(p) * 0.55 : 0;
        m.leftLeg.rotation.x = swing;
        m.rightLeg.rotation.x = -swing;
      }
    }

    if (m.weaponPivot) {
      const castLift =
        (ent.castAnim ?? 0) > 0 && (ent.castAnimDuration ?? 0.4) > 0
          ? -0.65 * Math.sin((ent.castAnim! / (ent.castAnimDuration ?? 0.44)) * Math.PI)
          : 0;
      m.weaponPivot.rotation.x = ent.attackAnim * 1.25 + castLift;
    }
    if (m.ring && ent.isPlayer) {
      m.ring.rotation.z = elapsed * 0.6;
    }
    if (m.shieldDome && m.shieldDome.visible) {
      m.shieldDome.rotation.y += dt * 1.6;
    }
  }

  private findNearestEnemy(
    x: number,
    z: number,
    team: EntityTeam,
    maxRange: number,
    includeNeutrals = false,
  ): Entity | null {
    let best: Entity | null = null;
    let bestDist = maxRange;
    const maxSq = (maxRange + 4.8) * (maxRange + 4.8);
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.team === team) continue;
      if ((ent.cycloneTimer ?? 0) > 0 || this.isUntargetableByUnits(ent)) continue;
      if (!includeNeutrals && ent.team === 'neutral') continue;
      const dx = ent.x - x;
      const dz = ent.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxSq) continue; // Distance cull BEFORE visibility/true-sight checks
      const d = Math.sqrt(dSq) - ent.radius * 0.4;
      if (d >= bestDist) continue;
      if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, team)) continue;
      if (!this.isEntityVisibleToTeam(ent, team)) continue;
      bestDist = d;
      best = ent;
    }
    return best;
  }

  private countAlliedCreepsNear(x: number, z: number, team: Team, range: number): number {
    const creeps = team === 'radiant' ? this.aliveCreepsRad : this.aliveCreepsDir;
    const rSq = range * range;
    let count = 0;
    for (let i = 0; i < creeps.length; i++) {
      const ent = creeps[i];
      const dx = ent.x - x;
      const dz = ent.z - z;
      if (dx * dx + dz * dz <= rSq) count++;
    }
    return count;
  }

  private calcBountyRuneGold(): number {
    const mins = Math.max(0, Math.floor(this.matchTime / 60));
    const base = 40 + mins * 12;
    return this.gameMode === 'turbo' ? base * 2 : base;
  }

  private calcBountyRuneXp(): number {
    const mins = Math.max(0, Math.floor(this.matchTime / 120));
    return 40 + mins * 20;
  }

  private updateRunes() {
    for (let i = this.runes.length - 1; i >= 0; i--) {
      const r = this.runes[i];
      for (let hi = 0; hi < this.aliveHeroes.length; hi++) {
        const h = this.aliveHeroes[hi];
        if (Math.hypot(h.x - r.x, h.z - r.z) < 2.5) {
          // If hero carries a Bottle without a stored rune, bottle ANY rune (including Bounty Rune!)
          const bottleSlot = h.inventory?.find((s) => s && s.itemId === 'bottle' && !s.storedRune);
          if (bottleSlot) {
            bottleSlot.storedRune = r.type;
            bottleSlot.storedRuneTimer = 120;
            bottleSlot.charges = 3;
            this.spawnBurst(r.x, 1.5, r.z, RUNE_META[r.type].hex, 18, 7);
            this.spawnRingFx(r.x, r.z, 2.6, RUNE_META[r.type].hex, 0.5);
            if (h.isPlayer) {
              soundEngine.playLevelUp();
              const label = r.type === 'bounty' ? 'Руна богатства' : RUNE_META[r.type].label;
              this.addFloat(h.x, h.y + 3.2, h.z, `В БУТЫЛИ: ${label}`, RUNE_META[r.type].color, 14);
            }
          } else if (r.type === 'bounty') {
            const bountyGold = this.calcBountyRuneGold();
            const bountyXp = this.calcBountyRuneXp();
            h.gold = (h.gold ?? 0) + bountyGold;
            this.grantXp(h, bountyXp);
            this.spawnBurst(r.x, 1.5, r.z, RUNE_META.bounty.hex, 20, 7.5);
            this.spawnRingFx(r.x, r.z, 2.8, RUNE_META.bounty.hex, 0.55);
            if (h.isPlayer) {
              soundEngine.playCoin();
              this.addFloat(h.x, h.y + 3.2, h.z, `+${bountyGold} зол. (Богатство)`, RUNE_META.bounty.color, 15);
            }
          } else {
            if (r.type === 'haste') h.hasteTimer = 14;
            else if (r.type === 'damage') h.damageBuffTimer = 18;
            else h.regenBuffTimer = 10;

            this.spawnBurst(r.x, 1.5, r.z, RUNE_META[r.type].hex, 16, 7);
            if (h.isPlayer) {
              soundEngine.playLevelUp();
              this.addFloat(h.x, h.y + 3.2, h.z, `RUNE: ${RUNE_META[r.type].label}!`, RUNE_META[r.type].color, 15);
            }
          }
          // Arc Warden Aghanim bonus: +2 to all attributes permanently for every directly picked-up rune
          if (!bottleSlot && h.classId === 'arc_warden' && h.hasScepter && !h.isIllusion) {
            h.arcRuneStacks = (h.arcRuneStacks ?? 0) + 1;
            this.recalcHeroStats(h);
            if (h.isPlayer) {
              this.addFloat(h.x, h.y + 3.9, h.z, `+2 ко всем атрибутам (руна #${h.arcRuneStacks})`, '#22d3ee', 13);
            }
          }
          this.scene.remove(r.mesh);
          this.runes.splice(i, 1);
          break;
        }
      }
    }
  }

  private syncLotusVisuals() {
    for (let i = 0; i < this.lotusVisuals.length; i++) {
      const lv = this.lotusVisuals[i];
      const count = this.lotusStacks[i] ?? 0;
      for (let b = 0; b < lv.blossoms.length; b++) {
        lv.blossoms[b].visible = b < count;
      }
    }
  }

  private relocateRoshanPit(nextIdx: number) {
    this.roshanPitIndex = nextIdx;
    const pit = ROSHAN_PITS[nextIdx];
    for (const ent of this.entities.values()) {
      if (ent.alive && ent.kind === 'neutral' && ent.neutralTier === 'roshan') {
        ent.homeX = pit.pos.x;
        ent.homeZ = pit.pos.z;
        if (!ent.aggro) {
          ent.x = pit.pos.x;
          ent.z = pit.pos.z;
          ent.y = groundHeightAt(pit.pos.x, pit.pos.z);
          ent.model.root.position.set(ent.x, ent.y, ent.z);
          this.spawnBurst(ent.x, ent.y + 1.8, ent.z, pit.glowHex, 18, 6);
        }
      }
    }
  }

  private updateFountainDefense(dt: number) {
    const configs: Array<{ team: Team; pos: Vec2; isRad: boolean; color: number }> = [
      { team: 'radiant', pos: RADIANT_FOUNTAIN, isRad: true, color: 0x2dd4bf },
      { team: 'dire', pos: DIRE_FOUNTAIN, isRad: false, color: 0xff4500 },
    ];
    for (const cfg of configs) {
      this.fountainAttackTimers[cfg.team] = Math.max(0, this.fountainAttackTimers[cfg.team] - dt);
      if (this.fountainAttackTimers[cfg.team] > 0) continue;

      let bestTarget: Entity | null = null;
      let bestDist = FOUNTAIN_DEFENSE_RADIUS;
      for (const ent of this.entities.values()) {
        if (!ent.alive || ent.team === cfg.team || ent.team === 'neutral') continue;
        if (ent.kind === 'ward' || ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient') continue;
        if (this.isEntityInvulnerable(ent) || this.isUntargetableByUnits(ent)) continue;
        const d = Math.hypot(ent.x - cfg.pos.x, ent.z - cfg.pos.z);
        if (d <= bestDist) {
          bestDist = d;
          bestTarget = ent;
        }
      }
      if (!bestTarget) continue;

      this.fountainAttackTimers[cfg.team] = FOUNTAIN_ATTACK_INTERVAL;
      // Fire directly from the glowing Sanctuary Core Orb suspended inside the fountain arch
      const archOffset = 7.2 * Math.SQRT1_2;
      const fx = cfg.pos.x + (cfg.isRad ? archOffset : -archOffset);
      const fz = cfg.pos.z + (cfg.isRad ? -archOffset : archOffset);
      const fy = groundHeightAt(cfg.pos.x, cfg.pos.z) + 4.9;

      this.spawnLightningBeam(fx, fy, fz, bestTarget.x, bestTarget.y + 1.35, bestTarget.z, cfg.color);
      this.spawnBurst(fx, fy, fz, cfg.color, 6, 4.8);
      this.spawnProjectile({
        team: cfg.team,
        sourceId: `fountain-${cfg.team}`,
        x: fx,
        y: fy,
        z: fz,
        vx: 0,
        vz: 0,
        targetId: bestTarget.id,
        speed: 56,
        damage: FOUNTAIN_ATTACK_DAMAGE,
        color: cfg.color,
        radius: 0.54,
        life: 1.4,
        isSpell: true,
        damageType: 'pure',
        isFountainShot: true,
      });
      this.emitSfx('spell:lightning', fx, fz);
    }
  }

  private updateLotusPools(dt: number) {
    for (let i = 0; i < LOTUS_POOLS.length; i++) {
      const pool = LOTUS_POOLS[i];
      if (this.lotusStacks[i] < LOTUS_MAX_STACK) {
        this.lotusTimers[i] -= dt;
        if (this.lotusTimers[i] <= 0) {
          this.lotusTimers[i] = LOTUS_SPAWN_INTERVAL;
          this.lotusStacks[i] = Math.min(LOTUS_MAX_STACK, this.lotusStacks[i] + 1);
          this.syncLotusVisuals();
        }
      }

      if (this.lotusStacks[i] <= 0) continue;
      for (const h of this.entities.values()) {
        if (h.kind !== 'hero' || h.isIllusion || !h.alive) continue;
        if (h.hp >= h.maxHp && (h.mana ?? 0) >= (h.maxMana ?? 0)) continue;
        if (Math.hypot(h.x - pool.pos.x, h.z - pool.pos.z) <= LOTUS_PICKUP_RADIUS) {
          this.lotusStacks[i]--;
          this.syncLotusVisuals();
          const healed = Math.min(h.maxHp - h.hp, LOTUS_HEAL_HP);
          h.hp = Math.min(h.maxHp, h.hp + LOTUS_HEAL_HP);
          const manaMax = h.maxMana ?? 0;
          const manaGain = Math.min(manaMax - (h.mana ?? 0), LOTUS_HEAL_MP);
          h.mana = Math.min(manaMax, (h.mana ?? 0) + LOTUS_HEAL_MP);
          this.spawnBurst(pool.pos.x, groundHeightAt(pool.pos.x, pool.pos.z) + 1.2, pool.pos.z, 0xfb923c, 16, 6);
          if (h.isPlayer) {
            soundEngine.playLevelUp();
            this.addFloat(
              h.x,
              h.y + 3.0,
              h.z,
              `+${Math.round(healed)} HP · +${Math.round(manaGain)} MP`,
              '#fb923c',
              14,
            );
          }
          break;
        }
      }
    }
  }

  private updatePortals(dt: number) {
    for (const [hid, cd] of this.heroPortalCooldown.entries()) {
      const next = cd - dt;
      if (next <= 0) this.heroPortalCooldown.delete(hid);
      else this.heroPortalCooldown.set(hid, next);
    }

    for (const gate of PORTAL_GATES) {
      const dest = PORTAL_GATES.find((g) => g.id === gate.targetId);
      if (!dest) continue;
      for (const h of this.entities.values()) {
        if (h.kind !== 'hero' || !h.alive) continue;
        if (this.heroPortalCooldown.has(h.id)) continue;
        if (Math.hypot(h.x - gate.pos.x, h.z - gate.pos.z) <= PORTAL_TRIGGER_RADIUS) {
          this.heroPortalCooldown.set(h.id, PORTAL_COOLDOWN);
          this.spawnBurst(h.x, h.y + 1.6, h.z, 0xef4444, 18, 7);
          this.spawnSkyPillar(h.x, h.z, 1.6, 16, 0xef4444, 0.55);
          h.x = dest.pos.x;
          h.z = dest.pos.z;
          h.y = groundHeightAt(h.x, h.z);
          h.moveDest = null;
          h.attackMoveDest = null;
          h.model.root.position.set(h.x, h.y, h.z);
          this.spawnSkyPillar(h.x, h.z, 1.8, 18, 0xfca5a5, 0.6);
          this.spawnShockwaveDome(h.x, h.z, 4.6, 0xef4444, 0.52);
          this.spawnBurst(h.x, h.y + 1.6, h.z, 0xfca5a5, 22, 8);
          if (h.isPlayer) {
            soundEngine.playSpellCast('dash');
            this.addFloat(h.x, h.y + 3.2, h.z, 'Телепорт!', '#f87171', 15);
            if (this.camLocked) {
              this.camTarget.set(h.x, 0, h.z);
            }
          }
        }
      }
    }
  }

  private placeWard(team: Team, wardKind: 'observer' | 'sentry', x: number, z: number): Entity {
    const model = buildWardModel(wardKind, team);
    const y = groundHeightAt(x, z);
    model.root.position.set(x, y, z);
    // Enemy wards start hidden unless already covered by an allied Sentry Ward
    const viewerTeam = this.getViewerTeam();
    model.root.visible = team === viewerTeam || this.isPointInTrueSight(x, z, viewerTeam);
    this.scene.add(model.root);
    const duration = wardKind === 'observer' ? 360 : 420;
    const id = `ward_${this.entitySeq++}`;
    const ent: Entity = {
      id,
      kind: 'ward',
      team,
      name: wardKind === 'observer' ? 'Observer Ward' : 'Sentry Ward',
      x,
      z,
      y,
      vx: 0,
      vz: 0,
      rotation: 0,
      radius: 0.72,
      hp: 2,
      maxHp: 2,
      armor: 0,
      damage: 0,
      attackRange: 0,
      attackCooldown: 99,
      attackTimer: 0,
      isRanged: false,
      projectileSpeed: 0,
      moveSpeed: 0,
      alive: true,
      targetId: null,
      moveDest: null,
      attackMoveDest: null,
      stunTimer: 0,
      rootTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: 0,
      attackAnim: 0,
      model,
      wardKind,
      wardTimer: duration,
      wardMaxTimer: duration,
    };
    this.entities.set(id, ent);
    this.spawnRingFx(x, z, wardKind === 'observer' ? 4.2 : 3.2, wardKind === 'observer' ? 0xfacc15 : 0x38bdf8, 0.55);
    return ent;
  }

  private updateWard(w: Entity, dt: number, elapsed: number) {
    if (!w.alive) return;
    w.wardTimer = Math.max(0, (w.wardTimer ?? 0) - dt);
    if (w.wardTimer <= 0) {
      w.alive = false;
      this.spawnBurst(w.x, w.y + 2.0, w.z, w.wardKind === 'observer' ? 0xfacc15 : 0x38bdf8, 6, 3.5);
      this.scene.remove(w.model.root);
      this.entities.delete(w.id);
      this.fogUpdateTimer = 0;
      return;
    }
    if (w.hitFlash > 0) w.hitFlash = Math.max(0, w.hitFlash - dt);
    if (w.model.floatingCrystal) {
      w.model.floatingCrystal.position.y = 2.38 + Math.sin(elapsed * 2.4 + w.x * 0.3) * 0.12;
      w.model.floatingCrystal.rotation.y = Math.sin(elapsed * 0.9 + w.z * 0.2) * 0.65;
    }
  }

  private updateDireWards(dt: number) {
    this.direWardTimer -= dt;
    if (this.direWardTimer > 0) return;
    this.direWardTimer = 85;
    let direObs = 0;
    for (const e of this.entities.values()) {
      if (e.alive && e.kind === 'ward' && e.team === 'dire' && e.wardKind === 'observer') direObs++;
    }
    if (direObs >= 2) return;
    const spots: Vec2[] = [
      { x: 0, z: -8 },
      { x: -27, z: -61 },
      { x: 71, z: 1 },
      { x: 26, z: 28 },
    ];
    const spot = spots[Math.floor(Math.random() * spots.length)];
    this.placeWard('dire', 'observer', spot.x + (Math.random() - 0.5) * 4, spot.z + (Math.random() - 0.5) * 4);
  }

  private isPointInTrueSight(x: number, z: number, viewerTeam: EntityTeam): boolean {
    if (viewerTeam === 'neutral') return false;
    const sources = viewerTeam === 'radiant' ? this.radTrueSightSources : this.dirTrueSightSources;
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      const dx = s.x - x;
      const dz = s.z - z;
      if (dx * dx + dz * dz <= s.rSq) return true;
    }
    return false;
  }

  private initFogOfWar(scene: THREE.Scene) {
    const N = this.fogGridSize;
    const cellWorld = (MAP_HALF * 2) / N;
    for (let iz = 0; iz < N; iz++) {
      const wz = -MAP_HALF + (iz + 0.5) * cellWorld;
      for (let ix = 0; ix < N; ix++) {
        const wx = -MAP_HALF + (ix + 0.5) * cellWorld;
        const idx = iz * N + ix;
        this.fogElev[idx] = elevationTierAt(wx, wz);
        this.fogPit[idx] = isInsideRoshanPit(wx, wz);
      }
    }

    this.fogRawCanvas = document.createElement('canvas');
    this.fogRawCanvas.width = N;
    this.fogRawCanvas.height = N;
    this.fogRawCtx = this.fogRawCanvas.getContext('2d')!;

    this.fogCanvas = document.createElement('canvas');
    this.fogCanvas.width = N;
    this.fogCanvas.height = N;
    this.fogCtx = this.fogCanvas.getContext('2d')!;
    this.fogImageData = this.fogRawCtx.createImageData(N, N);
    const data = this.fogImageData.data;
    for (let i = 0; i < N * N; i++) {
      data[i * 4] = 8;
      data[i * 4 + 1] = 12;
      data[i * 4 + 2] = 18;
      data[i * 4 + 3] = 178;
    }
    this.fogRawCtx.putImageData(this.fogImageData, 0, 0);
    this.fogCtx.drawImage(this.fogRawCanvas, 0, 0);

    const tex = new THREE.CanvasTexture(this.fogCanvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.generateMipmaps = false;
    this.fogTexture = tex;

    // Terrain-draped Fog of War mesh conforming tightly to river, lanes, bases & the 4 high-ground plateaus
    const geo = new THREE.PlaneGeometry(MAP_HALF * 2, MAP_HALF * 2, 40, 40);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, groundHeightAt(vx, vz) + 0.5);
    }
    pos.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 50;
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    this.fogMesh = mesh;
  }

  private isPointVisible(x: number, z: number): boolean {
    if (this.phase !== 'playing' && this.phase !== 'paused') return true;
    const N = this.fogGridSize;
    const ix = Math.max(0, Math.min(N - 1, Math.floor(((x + MAP_HALF) / (MAP_HALF * 2)) * N)));
    const iz = Math.max(0, Math.min(N - 1, Math.floor(((z + MAP_HALF) / (MAP_HALF * 2)) * N)));
    return this.fogGrid[iz * N + ix] === 1;
  }

  private revealVisionCircle(wx: number, wz: number, radius: number, viewerTier: number, viewerPit: number) {
    const N = this.fogGridSize;
    const cellWorld = (MAP_HALF * 2) / N;
    // Standing on a high-ground plateau grants +2.5 overlook vision bonus!
    const effR = viewerTier === 2 ? radius + 2.5 : radius;
    const rSq = effR * effR;
    const minIx = Math.max(0, Math.floor(((wx - effR + MAP_HALF) / (MAP_HALF * 2)) * N));
    const maxIx = Math.min(N - 1, Math.ceil(((wx + effR + MAP_HALF) / (MAP_HALF * 2)) * N));
    const minIz = Math.max(0, Math.floor(((wz - effR + MAP_HALF) / (MAP_HALF * 2)) * N));
    const maxIz = Math.min(N - 1, Math.ceil(((wz + effR + MAP_HALF) / (MAP_HALF * 2)) * N));

    for (let iz = minIz; iz <= maxIz; iz++) {
      const cz = -MAP_HALF + (iz + 0.5) * cellWorld;
      const dz = cz - wz;
      const dz2 = dz * dz;
      for (let ix = minIx; ix <= maxIx; ix++) {
        const idx = iz * N + ix;
        if (this.fogGrid[idx] === 1) continue;
        const cx = -MAP_HALF + (ix + 0.5) * cellWorld;
        const dx = cx - wx;
        const d2 = dx * dx + dz2;
        if (d2 > rSq) continue;
        // Roshan pit rule: units outside a pit cannot see inside
        const cPit = this.fogPit[idx];
        if (cPit !== -1 && viewerPit !== cPit) continue;
        // High-ground rule: low ground cannot see uphill onto plateaus or enemy base
        if (this.fogElev[idx] > viewerTier && d2 > 4.8) continue;
        this.fogGrid[idx] = 1;
      }
    }
  }

  private updateFogOfWar(dt: number) {
    if (!this.fogTexture) return;
    if ((this.phase !== 'playing' && this.phase !== 'paused') || this.gameMode === 'demo') {
      if (this.fogMesh) this.fogMesh.visible = false;
      return;
    }
    if (this.fogMesh) this.fogMesh.visible = true;

    this.fogUpdateTimer -= dt;
    if (this.fogUpdateTimer > 0) return;
    this.fogUpdateTimer =
      this.settings.quality === 'low'
        ? 0.28
        : this.settings.quality === 'medium'
          ? 0.20
          : this.settings.quality === 'ultra'
            ? 0.10
            : 0.14;

    this.fogGrid.fill(0);

    const viewerTeam = this.getViewerTeam();
    const alliedFountain = viewerTeam === 'dire' ? DIRE_FOUNTAIN : RADIANT_FOUNTAIN;

    // Allied Fountain grants base vision
    this.revealVisionCircle(alliedFountain.x, alliedFountain.z, 14, 2, -1);

    // Allied Heroes, Creeps, Towers, Barracks, Ancient & Wards grant Dota-style day/night vision
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.team !== viewerTeam) continue;
      let r = 0;
      if (ent.kind === 'hero') {
        r = this.isNight
          ? (ent.nightVision ?? DEFAULT_NIGHT_VISION)
          : (ent.dayVision ?? DEFAULT_DAY_VISION);
      } else if (ent.kind === 'creep') {
        r = this.isNight ? 7.5 : 10.5;
      } else if (ent.kind === 'spiderling') {
        r = this.isNight ? 5.5 : 7.5;
      } else if (ent.kind === 'ward') {
        r = ent.wardKind === 'observer' ? OBSERVER_WARD_VISION : SENTRY_WARD_VISION;
      } else if (ent.kind === 'tower') {
        r = this.isNight ? 12.0 : 17.0;
      } else if (ent.kind === 'barracks') {
        r = 13.0;
      } else if (ent.kind === 'ancient') {
        r = 20.0;
      }
      if (r <= 0) continue;
      const tier = ent.kind === 'tower' || ent.kind === 'ancient' ? 2 : elevationTierAt(ent.x, ent.z);
      const pit =
        ent.kind === 'hero' || ent.kind === 'creep' || ent.kind === 'spiderling' || ent.kind === 'ward'
          ? isInsideRoshanPit(ent.x, ent.z)
          : -1;
      this.revealVisionCircle(ent.x, ent.z, r, tier, pit);
    }

    // Write smooth Dota 2 Fog of War alpha mask (skip GPU upload if nothing changed)
    const N = this.fogGridSize;
    const data = this.fogImageData.data;
    const fogAlpha = this.isNight ? 202 : 178;
    let fogChanged = false;
    for (let i = 0; i < N * N; i++) {
      const targetA = this.fogGrid[i] === 1 ? 0 : fogAlpha;
      const curA = data[i * 4 + 3];
      const nextA = curA === targetA ? curA : Math.round(curA + (targetA - curA) * 0.56);
      if (nextA !== curA) {
        data[i * 4 + 3] = nextA;
        fogChanged = true;
      }
    }
    if (fogChanged) {
      this.fogRawCtx.putImageData(this.fogImageData, 0, 0);
      this.fogCtx.clearRect(0, 0, N, N);
      // WebGL linear filtering smoothly blends the fog edges with zero CPU blur cost
      this.fogCtx.drawImage(this.fogRawCanvas, 0, 0);
      this.fogTexture.needsUpdate = true;
    }

    // Hide enemy heroes, enemy creeps, neutral creeps & unrevealed enemy wards
    for (const ent of this.entities.values()) {
      if (ent.team === viewerTeam) continue;
      if (ent.kind === 'hero' || ent.kind === 'creep' || ent.kind === 'neutral') {
        ent.model.root.visible = ent.alive && this.isPointVisible(ent.x, ent.z);
      } else if (ent.kind === 'ward') {
        ent.model.root.visible = ent.alive && this.isPointInTrueSight(ent.x, ent.z, viewerTeam);
      }
    }
    for (const r of this.runes) {
      r.mesh.visible = this.isPointVisible(r.x, r.z);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      const dmgType: DamageType = pr.damageType ?? (pr.isSpell ? 'magical' : 'physical');
      if (pr.life <= 0) {
        // Detonate AoE spell at end of flight
        if (pr.aoeRadius) {
          const caster = this.entities.get(pr.sourceId) ?? null;
          if (caster) {
            this.applyAoEDamage(caster, pr.x, pr.z, pr.aoeRadius, pr.damage, pr.stunDuration ?? 0, pr.slowDuration ?? 0, dmgType, pr.abilityDef);
          }
          this.spawnRingFx(pr.x, pr.z, pr.aoeRadius, pr.color, 0.38);
          this.spawnBurst(pr.x, pr.y, pr.z, pr.color, 12, 7);
          this.emitSfx('impact', pr.x, pr.z, { intensity: 0.8 });
        }
        this.scene.remove(pr.mesh);
        this.disposeTransientObj(pr.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.targetId) {
        const target = this.entities.get(pr.targetId);
        if (!target || !target.alive) {
          this.scene.remove(pr.mesh);
        this.disposeTransientObj(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (pr.homingMissile) {
          pr.speed = Math.min(34, pr.speed + dt * 10);
        }
        const dx = target.x - pr.x;
        const dy = target.y + 1.2 - pr.y;
        const dz = target.z - pr.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < Math.max(0.8, target.radius * 0.65) || d <= pr.speed * dt * 1.1) {
          if ((target.cycloneTimer ?? 0) > 0 || (this.isUntargetableByUnits(target) && !pr.isSpell && !pr.homingMissile)) {
            this.scene.remove(pr.mesh);
            this.disposeTransientObj(pr.mesh);
            this.projectiles.splice(i, 1);
            continue;
          }
          const src = this.entities.get(pr.sourceId) ?? null;
          if (pr.homingMissile) {
            if (pr.scepterMicroStun && (target.magicBreakerTimer ?? 0) <= 0) {
              target.stunTimer = Math.max(target.stunTimer, 0.25);
              this.emitSfx('microStun', target.x, target.z);
            }
            this.spawnShockwaveDome(target.x, target.z, 3.2, pr.scepterMicroStun ? 0x38bdf8 : 0xfb923c, 0.42);
            this.spawnBurst(target.x, target.y + 1.3, target.z, pr.scepterMicroStun ? 0x7dd3fc : 0xfb923c, 18, 9.5);
            this.emitSfx('impact', target.x, target.z, { intensity: 0.95 });
          }
          if (pr.isOverload && src) {
            const oR = pr.overloadRadius ?? 4.8;
            const oDmg = pr.overloadDmg ?? 40;
            this.applyAoEDamage(src, target.x, target.z, oR, oDmg, 0, 0.8, 'magical', pr.overloadAbDef);
            this.spawnShockwaveDome(target.x, target.z, oR, 0x38bdf8, 0.35);
            this.spawnBurst(target.x, target.y + 1.2, target.z, 0x7dd3fc, 12, 7.5);
          }
          if (pr.necroManaBurn && target.kind === 'hero' && (target.mana ?? 0) > 0 && (target.magicBreakerTimer ?? 0) <= 0) {
            const burn = Math.min(target.mana ?? 0, pr.necroManaBurn);
            if (burn > 0) {
              target.mana = Math.max(0, (target.mana ?? 0) - burn);
              this.dealDamage(target, burn, src, 'magical', undefined, true);
              this.addFloat(target.x, target.y + 2.4, target.z, `-${Math.round(burn)} МП`, '#22d3ee', 11);
            }
          }
          if (pr.isFountainShot) {
            this.spawnRingFx(target.x, target.z, 2.8, pr.color, 0.28);
            this.spawnBurst(target.x, target.y + 1.35, target.z, pr.color, 10, 7.5);
            this.emitSfx('impact', target.x, target.z, { intensity: 0.85 });
          }
          this.dealDamage(target, pr.damage, src, dmgType, pr.abilityDef, Boolean(pr.isSpell));
          this.scene.remove(pr.mesh);
        this.disposeTransientObj(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
        pr.x += (dx / d) * pr.speed * dt;
        pr.y += (dy / d) * pr.speed * dt;
        pr.z += (dz / d) * pr.speed * dt;
        pr.mesh.position.set(pr.x, pr.y, pr.z);
        if (pr.homingMissile || pr.isFountainShot) {
          pr.trailTimer = (pr.trailTimer ?? 0) - dt;
          if (pr.trailTimer <= 0) {
            pr.trailTimer = pr.isFountainShot ? 0.025 : 0.035;
            this.spawnTrailPuff(pr.x, pr.y, pr.z, pr.color, pr.isFountainShot ? 0.88 : 0.72);
          }
        }
      } else {
        // Skillshot / piercing arrow / March bot / Requiem wave
        if (pr.isRequiemWave && pr.reqScepter && !pr.reqReturning && pr.reqOriginX !== undefined && pr.reqOriginZ !== undefined) {
          const distFromOrigin = Math.hypot(pr.x - pr.reqOriginX, pr.z - pr.reqOriginZ);
          if (distFromOrigin >= (pr.reqMaxDist ?? 16.5)) {
            pr.reqReturning = true;
            pr.hitIds?.clear();
            pr.damage = pr.damage * 0.4;
          }
        }
        if (pr.isRequiemWave && pr.reqReturning && pr.reqSourceId) {
          const owner = this.entities.get(pr.reqSourceId);
          if (owner && owner.alive) {
            const rdx = owner.x - pr.x;
            const rdz = owner.z - pr.z;
            const rd = Math.hypot(rdx, rdz);
            if (rd < 1.2) {
              this.scene.remove(pr.mesh);
              this.disposeTransientObj(pr.mesh);
              this.projectiles.splice(i, 1);
              continue;
            }
            pr.vx = (rdx / rd) * pr.speed;
            pr.vz = (rdz / rd) * pr.speed;
          }
        }
        pr.x += pr.vx * dt;
        pr.z += pr.vz * dt;
        pr.mesh.position.set(pr.x, pr.isMarchBot ? groundHeightAt(pr.x, pr.z) + 0.55 : pr.y, pr.z);
        if (pr.isSpell) {
          pr.trailTimer = (pr.trailTimer ?? 0) - dt;
          if (pr.trailTimer <= 0) {
            pr.trailTimer = pr.isMarchBot ? 0.08 : 0.038;
            this.spawnTrailPuff(pr.x, pr.mesh.position.y, pr.z, pr.color, pr.isMarchBot ? 0.42 : 0.58);
          }
        }

        const src = this.entities.get(pr.sourceId) ?? null;
        let hitSomething = false;
        for (const ent of this.entities.values()) {
          if (!ent.alive || ent.team === pr.team) continue;
          if ((ent.cycloneTimer ?? 0) > 0) continue;
          if (ent.kind === 'ward' && !this.isPointInTrueSight(ent.x, ent.z, pr.team)) continue;
          if (pr.hitIds?.has(ent.id)) continue;
          if (Math.hypot(ent.x - pr.x, ent.z - pr.z) <= pr.radius + ent.radius) {
            if (pr.aoeRadius && src) {
              this.applyAoEDamage(src, pr.x, pr.z, pr.aoeRadius, pr.damage, pr.stunDuration ?? 0, pr.slowDuration ?? 0, dmgType, pr.abilityDef);
              this.spawnShockwaveDome(pr.x, pr.z, pr.aoeRadius, pr.color, 0.42);
              this.spawnRingFx(pr.x, pr.z, pr.aoeRadius, pr.color, 0.38);
              this.spawnBurst(pr.x, pr.y, pr.z, pr.color, 16, 8.2);
              this.emitSfx('impact', pr.x, pr.z, { intensity: 0.85 });
              hitSomething = true;
              break;
            } else if (pr.isMarchBot) {
              // Small AoE explosion so March bots reliably clear waves and punish grouped heroes
              this.dealDamage(ent, pr.damage, src, dmgType, pr.abilityDef, true);
              for (const splash of this.entities.values()) {
                if (!splash.alive || splash.team === pr.team || splash.id === ent.id) continue;
                if ((splash.cycloneTimer ?? 0) > 0) continue;
                if (splash.kind === 'tower' || splash.kind === 'barracks' || splash.kind === 'ancient') continue;
                if (Math.hypot(splash.x - pr.x, splash.z - pr.z) <= 2.25 + splash.radius) {
                  this.dealDamage(splash, pr.damage * 0.65, src, dmgType, pr.abilityDef, true);
                }
              }
              this.spawnBurst(pr.x, pr.mesh.position.y, pr.z, 0xfbbf24, 5, 4.4);
              hitSomething = true;
              break;
            } else {
              const hpBefore = ent.hp;
              this.dealDamage(ent, pr.damage, src, dmgType, pr.abilityDef, true);
              if (pr.isRequiemWave && src && (ent.magicBreakerTimer ?? 0) <= 0 && ent.kind !== 'tower' && ent.kind !== 'barracks' && ent.kind !== 'ancient') {
                const originX = pr.reqOriginX ?? src.x;
                const originZ = pr.reqOriginZ ?? src.z;
                if (pr.reqReturning) {
                  const dealt = Math.max(0, hpBefore - ent.hp);
                  if (dealt > 0 && src.alive) {
                    src.hp = Math.min(src.maxHp, src.hp + dealt);
                    this.spawnBurst(src.x, src.y + 1.3, src.z, 0x4ade80, 5, 4);
                  }
                } else {
                  ent.slowTimer = Math.max(ent.slowTimer, 2.2);
                  ent.slowFactor = Math.min(ent.slowFactor || 1, 0.75);
                }
                // Apply real fleeing Fear away from Requiem center
                const fearDur = Math.min(2.2, 1.0 + (src.abilityLevels?.[3] ?? 1) * 0.25);
                this.applyFear(ent, fearDur, originX, originZ);
              }
              pr.hitIds?.add(ent.id);
              if (!pr.pierce) {
                hitSomething = true;
                break;
              }
            }
          }
        }
        if (hitSomething) {
          this.scene.remove(pr.mesh);
        this.disposeTransientObj(pr.mesh);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateZones(dt: number) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.timer += dt;
      const caster = this.entities.get(z.sourceId) ?? null;
      const dmgType: DamageType = z.damageType ?? 'magical';

      if (z.kind === 'ring_fx') {
        const t = Math.min(1, z.timer / z.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        z.mesh.scale.setScalar(0.45 + ease * 0.85);
        z.mesh.children.forEach((ch, idx) => {
          const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - t) * (idx === 0 ? 0.72 : 0.44);
        });
      } else if (z.kind === 'shock_dome') {
        const t = Math.min(1, z.timer / z.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        const s = z.radius * (0.28 + ease * 0.78);
        z.mesh.children.forEach((ch, idx) => {
          ch.scale.setScalar(idx === 0 ? s : s * 1.05);
          const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - t) * (idx === 0 ? 0.42 : 0.74);
        });
      } else if (z.kind === 'sky_pillar') {
        const t = Math.min(1, z.timer / z.duration);
        const fade = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
        z.mesh.scale.set(0.85 + t * 0.38, 1, 0.85 + t * 0.38);
        z.mesh.children.forEach((ch, idx) => {
          const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = Math.max(0, fade * (idx === 0 ? 0.44 : 0.38));
        });
      } else if (z.kind === 'slash_arc') {
        const t = Math.min(1, z.timer / z.duration);
        z.mesh.rotation.y += (z.spinSpeed ?? 8.0) * dt;
        z.mesh.scale.setScalar(0.82 + t * 0.36);
        z.mesh.children.forEach((ch, idx) => {
          const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - t) * (idx === 0 ? 0.86 : 0.65);
        });
      } else if (z.kind === 'rune_ring') {
        const t = Math.min(1, z.timer / z.duration);
        z.mesh.rotation.y += (z.spinSpeed ?? 2.2) * dt;
        z.mesh.children.forEach((ch, idx) => {
          if (idx === 1) ch.rotation.z -= dt * 3.1;
          const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - Math.pow(t, 2)) * (idx === 0 ? 0.72 : 0.5);
        });
      } else if (z.kind === 'reaper_scythe_fx') {
        const t = Math.min(1, z.timer / z.duration);
        const pivot = z.mesh.children[0];
        const ring = z.mesh.children[1] as THREE.Mesh | undefined;
        let opacity = 1;
        if (pivot) {
          if (t < 0.28) {
            // Materialize & rise high with wind-up tilt
            const p = t / 0.28;
            const ease = 1 - Math.pow(1 - p, 2);
            pivot.position.y = 11.8 - ease * 2.6;
            pivot.rotation.z = -0.95 - ease * 0.28;
            opacity = ease;
          } else if (t < 0.62) {
            // Menacing hover above the stunned target
            const p = (t - 0.28) / 0.34;
            pivot.position.y = 9.2 - p * 2.2;
            pivot.rotation.z = -1.23 + Math.sin(p * Math.PI * 3) * 0.06 + p * 0.32;
            opacity = 0.96;
          } else if (t < 0.78) {
            // Violent downward cleave straight through the victim!
            const p = (t - 0.62) / 0.16;
            const slam = p * p;
            pivot.position.y = 7.0 - slam * 5.2;
            pivot.rotation.z = -0.91 + slam * 2.15;
            opacity = 1;
          } else {
            // Linger low and fade into spectral mist
            const p = (t - 0.78) / 0.22;
            pivot.position.y = 1.8 - p * 0.6;
            pivot.rotation.z = 1.24 + p * 0.18;
            opacity = Math.max(0, 1 - p);
          }
          pivot.children.forEach((ch) => {
            const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
            if (m) m.opacity = opacity * 0.92;
          });
        }
        if (ring) {
          const ringMat = ring.material as THREE.MeshBasicMaterial;
          ring.scale.setScalar(0.75 + t * 0.95);
          ringMat.opacity = Math.max(0, (1 - t) * 0.85);
        }
      } else if (this.onlineRole === 'guest') {
        // Guest only animates/disposes visual FX zones; host is authoritative for gameplay zones.
        z.mesh.rotation.y += dt * 1.5;
      } else if (z.kind === 'wind_vortex') {
        z.mesh.rotation.y += dt * 4.5;
        z.tickTimer -= dt;
        if (z.tickTimer <= 0) {
          z.tickTimer = 0.45;
          if (caster) {
            this.applyAoEDamage(caster, z.x, z.z, z.radius, z.damage, 0, 1.0, dmgType, z.abilityDef);
          }
          this.spawnTrailPuff(
            z.x + (Math.random() - 0.5) * z.radius * 0.9,
            groundHeightAt(z.x, z.z) + 1.0 + Math.random() * 1.4,
            z.z + (Math.random() - 0.5) * z.radius * 0.9,
            0x5eead4,
            0.68,
          );
        }
      } else if (z.kind === 'delay_burst') {
        z.mesh.rotation.y += dt * 2.6;
        if (!z.triggered && z.timer >= 0.88) {
          z.triggered = true;
          if (caster) {
            this.applyAoEDamage(caster, z.x, z.z, z.radius, z.damage, 0.7, 1.5, dmgType, z.abilityDef);
          }
          this.spawnShockwaveDome(z.x, z.z, z.radius, 0xe879f9, 0.48);
          this.spawnSkyPillar(z.x, z.z, 1.4, 14, 0xf5d0fe, 0.42);
          this.spawnBurst(z.x, groundHeightAt(z.x, z.z) + 1.2, z.z, 0xe879f9, 20, 9.5);
          this.emitSfx('impact', z.x, z.z, { intensity: 0.95 });
        }
      } else if (z.kind === 'wrath') {
        if (!z.triggered && z.timer >= 0.7) {
          z.triggered = true;
          if (caster) {
            this.applyAoEDamage(caster, z.x, z.z, z.radius, z.damage, 2.1, 0, dmgType, z.abilityDef);
          }
          this.spawnShockwaveDome(z.x, z.z, z.radius, 0xf97316, 0.65);
          this.spawnSkyPillar(z.x, z.z, z.radius * 0.4, 24, 0xfdba74, 0.62);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + 0.4;
            const fx = z.x + Math.cos(a) * z.radius * 0.62;
            const fz = z.z + Math.sin(a) * z.radius * 0.62;
            this.spawnBurst(fx, groundHeightAt(fx, fz) + 1.0, fz, 0xf97316, 12, 8.5);
            this.spawnRingFx(fx, fz, 2.8, 0xfb923c, 0.45);
          }
          this.spawnBurst(z.x, 1.2, z.z, 0xe6d38a, 30, 12);
          this.emitSfx('impact', z.x, z.z, { intensity: 1.4 });
          this.screenShake = Math.max(this.screenShake, 0.3);
        }
      } else if (z.kind === 'snare') {
        if (!z.triggered && z.timer >= 0.25) {
          z.triggered = true;
          const targets = this.findEnemiesInRadius(z.x, z.z, z.radius, z.team);
          targets.forEach((t) => {
            if (t.kind !== 'tower' && t.kind !== 'barracks' && t.kind !== 'ancient' && (t.magicBreakerTimer ?? 0) <= 0) {
              t.rootTimer = Math.max(t.rootTimer, 1.85);
            }
            if (caster) this.dealDamage(t, z.damage, caster, dmgType, z.abilityDef, true);
          });
          this.spawnBurst(z.x, 0.8, z.z, 0x2dd4bf, 12, 6);
        }
      } else if (z.kind === 'meteor') {
        z.tickTimer -= dt;
        z.mesh.rotation.y += dt * 1.4;
        if (z.tickTimer <= 0 && (z.meteorCount ?? 0) > 0) {
          z.tickTimer = 0.56;
          z.meteorCount = (z.meteorCount ?? 1) - 1;
          const rx = z.x + (Math.random() - 0.5) * z.radius * 1.25;
          const rz = z.z + (Math.random() - 0.5) * z.radius * 1.25;
          if (caster) this.applyAoEDamage(caster, rx, rz, 4.2, z.damage, 0.3, 2.2, dmgType, z.abilityDef);
          this.spawnSkyPillar(rx, rz, 1.15, 18, 0xbae6fd, 0.38);
          this.spawnShockwaveDome(rx, rz, 4.1, 0x38bdf8, 0.44);
          this.spawnRingFx(rx, rz, 4.2, 0x7dd3fc, 0.46);
          this.spawnBurst(rx, 1.2, rz, 0xe0f2fe, 18, 9.5);
          this.emitSfx('impact', rx, rz, { intensity: 1.0 });
          this.screenShake = Math.max(this.screenShake, 0.14);
        }
      } else if (z.kind === 'storm') {
        z.tickTimer -= dt;
        z.mesh.rotation.y += dt * 2.4;
        if (z.tickTimer <= 0) {
          z.tickTimer = 0.55;
          if (caster) {
            for (const t of this.findEnemiesInRadius(z.x, z.z, z.radius, z.team)) {
              const isBldg = t.kind === 'tower' || t.kind === 'barracks' || t.kind === 'ancient';
              if (isBldg) continue;
              const isCreep = t.kind === 'creep' || t.kind === 'neutral';
              if ((t.magicBreakerTimer ?? 0) <= 0) {
                t.slowTimer = Math.max(t.slowTimer, 1.0);
                t.slowFactor = 0.65;
                t.armorDebuff = Math.max(t.armorDebuff ?? 0, 2);
                t.armorDebuffTimer = Math.max(t.armorDebuffTimer ?? 0, 2.0);
              }
              this.dealDamage(t, isCreep ? z.damage * 0.5 : z.damage, caster, dmgType, z.abilityDef, true);
            }
          }
          const gx = z.x + (Math.random() - 0.5) * z.radius * 0.85;
          const gz = z.z + (Math.random() - 0.5) * z.radius * 0.85;
          this.spawnBurst(gx, 1.2, gz, 0xa3e635, 9, 6.5);
          this.spawnRingFx(gx, gz, 1.8, 0x84cc16, 0.35);
        }
      } else if (z.kind === 'march') {
        z.tickTimer -= dt;
        if (z.tickTimer <= 0) {
          z.tickTimer = 0.075;
          const fwdX = z.dirX ?? 0;
          const fwdZ = z.dirZ ?? 1;
          const perpX = -fwdZ;
          const perpZ = fwdX;
          const lateral = (Math.random() - 0.5) * z.radius * 1.75;
          const startX = z.x - fwdX * z.radius * 0.95 + perpX * lateral;
          const startZ = z.z - fwdZ * z.radius * 0.95 + perpZ * lateral;
          const spd = 15.5;
          this.spawnProjectile({
            team: z.team,
            sourceId: z.sourceId,
            x: startX,
            y: groundHeightAt(startX, startZ) + 0.55,
            z: startZ,
            vx: fwdX * spd,
            vz: fwdZ * spd,
            speed: spd,
            damage: z.damage,
            color: 0xfbbf24,
            radius: 0.78,
            life: (z.radius * 2.0) / spd,
            pierce: false,
            isSpell: true,
            damageType: 'magical',
            abilityDef: z.abilityDef,
            isMarchBot: true,
          });
        }
      } else if (z.kind === 'consecration') {
        z.tickTimer -= dt;
        z.mesh.rotation.y += dt * 0.8;
        if (z.tickTimer <= 0) {
          z.tickTimer = 0.5;
          for (const ent of this.entities.values()) {
            if (!ent.alive) continue;
            if (Math.hypot(ent.x - z.x, ent.z - z.z) > z.radius) continue;
            if (ent.team === z.team && ent.kind === 'hero') {
              ent.hp = Math.min(ent.maxHp, ent.hp + 28);
            } else if (ent.team !== z.team && ent.team !== 'neutral' && ent.kind !== 'tower' && ent.kind !== 'barracks' && ent.kind !== 'ancient') {
              ent.armorDebuff = Math.max(ent.armorDebuff ?? 0, 5);
              ent.armorDebuffTimer = Math.max(ent.armorDebuffTimer ?? 0, 2.0);
              if (caster) this.dealDamage(ent, z.damage, caster, 'magical', z.abilityDef, true);
            }
          }
          this.spawnBurst(z.x + (Math.random() - 0.5) * z.radius * 0.8, 0.8, z.z + (Math.random() - 0.5) * z.radius * 0.8, 0xfde047, 7, 4.2);
          this.spawnRingFx(z.x, z.z, z.radius * 0.9, 0xfbbf24, 0.42);
        }
      } else if (z.kind === 'sprout') {
        // Sprout trees stay rooted in place matching their physical barrier
      } else if (z.kind === 'shiva_wave') {
        const owner = z.followHeroId ? this.entities.get(z.followHeroId) : null;
        if (owner && owner.alive) {
          z.x = owner.x;
          z.z = owner.z;
          z.mesh.position.set(z.x, groundHeightAt(z.x, z.z) + 0.28, z.z);
        }
        const t = Math.min(1, z.timer / z.duration);
        const curR = Math.max(0.5, z.radius * t);
        z.mesh.scale.setScalar(curR);
        z.mesh.children.forEach((ch, idx) => {
          const m = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - t) * (idx === 0 ? 0.85 : 0.24);
        });
        const slowDur = z.spinSpeed ?? 4.0;
        const hitSet = z.hitIds ?? (z.hitIds = new Set<string>());
        for (const e of this.findEnemiesInRadius(z.x, z.z, curR, z.team)) {
          if (hitSet.has(e.id) || e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
          hitSet.add(e.id);
          if ((e.magicBreakerTimer ?? 0) <= 0) {
            e.slowTimer = Math.max(e.slowTimer, slowDur);
            e.slowFactor = Math.min(e.slowFactor || 1, 0.6);
            e.shivaSlowTimer = Math.max(e.shivaSlowTimer ?? 0, slowDur);
          }
          if (caster) this.dealDamage(e, z.damage, caster, 'magical', undefined, true);
        }
      } else if (z.kind === 'static_remnant') {
        z.mesh.rotation.y += dt * 1.8;
        if (!z.triggered && z.timer >= 0.35) {
          const hit = this.findEnemiesInRadius(z.x, z.z, z.radius * 0.72, z.team).some(
            (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
          );
          if (hit) {
            z.triggered = true;
            if (caster) this.applyAoEDamage(caster, z.x, z.z, z.radius, z.damage, 0, 0, 'magical', z.abilityDef);
            this.spawnShockwaveDome(z.x, z.z, z.radius, 0x38bdf8, 0.38);
            this.spawnBurst(z.x, groundHeightAt(z.x, z.z) + 1.2, z.z, 0x7dd3fc, 16, 8);
            z.timer = z.duration;
          }
        }
      } else if (z.kind === 'fire_remnant') {
        if (z.travel) {
          const dxT = z.travel.tx - z.x;
          const dzT = z.travel.tz - z.z;
          const distT = Math.hypot(dxT, dzT);
          const stepT = z.travel.speed * dt;
          if (distT <= stepT + 0.25) {
            z.x = z.travel.tx;
            z.z = z.travel.tz;
            z.travel = undefined;
            this.spawnRingFx(z.x, z.z, 2.2, 0xf97316, 0.35);
          } else {
            z.x += (dxT / distT) * stepT;
            z.z += (dzT / distT) * stepT;
            if (Math.random() < 0.65) {
              this.spawnTrailPuff(z.x, groundHeightAt(z.x, z.z) + 1.1, z.z, 0xf97316, 0.55);
            }
          }
          z.mesh.position.set(z.x, groundHeightAt(z.x, z.z), z.z);
          if (caster?.emberRemnants) {
            const ref = caster.emberRemnants.find((r) => r.zoneId === z.id);
            if (ref) {
              ref.x = z.x;
              ref.z = z.z;
            }
          }
        }
        z.mesh.rotation.y += dt * 2.4;
        const pulse = 1 + Math.sin(z.timer * 6) * 0.08;
        z.mesh.scale.setScalar(pulse);
      } else if (z.kind === 'stone_remnant') {
        if (z.travel) {
          const dxT = z.travel.tx - z.x;
          const dzT = z.travel.tz - z.z;
          const distT = Math.hypot(dxT, dzT);
          const stepT = z.travel.speed * dt;
          if (distT <= stepT + 0.3) {
            z.x = z.travel.tx;
            z.z = z.travel.tz;
            z.travel = undefined;
            z.remnantMode = null;
            this.spawnRingFx(z.x, z.z, 2.5, 0x34d399, 0.35);
          } else {
            z.x += (dxT / distT) * stepT;
            z.z += (dzT / distT) * stepT;
            if (Math.random() < 0.7) {
              this.spawnTrailPuff(z.x, groundHeightAt(z.x, z.z) + 1.0, z.z, z.remnantMode === 'grip' ? 0x6ee7b7 : 0x34d399, 0.65);
            }
          }
          z.mesh.position.set(z.x, groundHeightAt(z.x, z.z), z.z);
          if (z.remnantMode && caster) {
            const hits = z.hitIds ?? (z.hitIds = new Set<string>());
            for (const e of this.findEnemiesInRadius(z.x, z.z, 3.2, z.team)) {
              if (e.kind === 'tower' || e.kind === 'barracks' || e.kind === 'ancient' || e.kind === 'ward') continue;
              if (hits.has(e.id)) continue;
              hits.add(e.id);
              this.dealDamage(e, z.damage, caster, 'magical', z.abilityDef, true);
              if ((e.magicBreakerTimer ?? 0) <= 0) {
                if (z.remnantMode === 'kick') {
                  e.stunTimer = Math.max(e.stunTimer, z.remnantCcDur ?? 1.2);
                } else if (z.remnantMode === 'grip') {
                  const sil = z.remnantCcDur ?? 3.0;
                  e.silencedTimer = Math.max(e.silencedTimer ?? 0, sil);
                  // Magnetize spreads silence to ALL magnetized enemies!
                  if ((e.magnetizeTimer ?? 0) > 0) {
                    for (const other of this.entities.values()) {
                      if (!other.alive || other.team === z.team || (other.magnetizeTimer ?? 0) <= 0) continue;
                      other.silencedTimer = Math.max(other.silencedTimer ?? 0, sil);
                    }
                  }
                }
              }
              this.spawnBurst(e.x, e.y + 1.2, e.z, z.remnantMode === 'grip' ? 0x6ee7b7 : 0x34d399, 10, 6.5);
            }
          }
        }
        const idlePulse = 1 + Math.sin(z.timer * 3.5) * 0.03;
        z.mesh.scale.setScalar(idlePulse);
      } else if (z.kind === 'magnetic_field') {
        z.mesh.rotation.y += dt * 1.4;
        const pulse = 1 + Math.sin(z.timer * 5.5) * 0.025;
        z.mesh.scale.setScalar(pulse);
      } else if (z.kind === 'spark_wraith') {
        z.mesh.rotation.y += dt * (z.timer >= 1.2 ? 3.5 : 1.1);
        if (z.timer >= 1.2 && !z.triggered) {
          const near = this.findEnemiesInRadius(z.x, z.z, z.radius, z.team).filter(
            (e) => e.kind !== 'tower' && e.kind !== 'barracks' && e.kind !== 'ancient' && e.kind !== 'ward',
          );
          if (near.length > 0) {
            z.triggered = true;
            const tgt = near[0];
            this.spawnLightningBeam(z.x, groundHeightAt(z.x, z.z) + 1.2, z.z, tgt.x, tgt.y + 1.2, tgt.z, 0x67e8f9);
            this.spawnBurst(tgt.x, tgt.y + 1.2, tgt.z, 0x22d3ee, 14, 7.5);
            this.spawnRingFx(tgt.x, tgt.z, 2.8, 0x38bdf8, 0.35);
            if ((tgt.magicBreakerTimer ?? 0) <= 0 && !this.isEntityInvulnerable(tgt)) {
              tgt.slowTimer = Math.max(tgt.slowTimer, 0.8);
              tgt.slowFactor = Math.min(tgt.slowFactor || 1, 0.45);
            }
            if (caster) this.dealDamage(tgt, z.damage, caster, 'magical', z.abilityDef, true);
            z.timer = z.duration;
          }
        }
      }

      if (z.timer >= z.duration) {
        if (z.kind === 'fire_remnant' && caster?.emberRemnants) {
          caster.emberRemnants = caster.emberRemnants.filter((r) => r.zoneId !== z.id);
        }
        this.scene.remove(z.mesh);
        this.disposeTransientObj(z.mesh);
        this.zones.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        if (this.particlePool.length < 280) {
          this.particlePool.push(p.mesh);
        } else {
          this.scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
        }
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      if (p.mesh.position.y < 0.08) {
        p.mesh.position.y = 0.08;
        p.vy *= -0.35;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }
      p.mesh.position.z += p.vz * dt;
      if (p.spinX) p.mesh.rotation.x += p.spinX * dt;
      if (p.spinY) p.mesh.rotation.y += p.spinY * dt;
      const t = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.scale0 * (0.25 + 0.75 * t));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.pow(t, 0.8) * 0.85;
    }
  }

  private updateBeams(dt: number) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        if (b.line) {
          this.scene.remove(b.line);
          b.line.geometry.dispose();
          (b.line.material as THREE.Material).dispose();
        }
        if (b.mesh) {
          this.scene.remove(b.mesh);
          if (b.mesh.geometry !== this.sharedBeamGeo) {
            b.mesh.geometry.dispose();
          }
          (b.mesh.material as THREE.Material).dispose();
        }
        this.beams.splice(i, 1);
      } else {
        const ratio = b.life / b.maxLife;
        if (b.line) (b.line.material as THREE.LineBasicMaterial).opacity = ratio;
        if (b.mesh) (b.mesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.78;
      }
    }
  }

  private updateFloats(dt: number) {
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y += dt * 1.9;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }

  // Crisp 2D Canvas overlay for world-space health/mana bars, level badges, ability reticle & floating combat text
  private drawOverlay2D() {
    const ctx = this.overlayCtx;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    if (this.phase === 'title') return;

    const project = (wx: number, wy: number, wz: number): { sx: number; sy: number; ok: boolean } => {
      _vec3b.set(wx, wy, wz);
      _vec3b.project(this.camera);
      return {
        sx: (_vec3b.x * 0.5 + 0.5) * w,
        sy: (-_vec3b.y * 0.5 + 0.5) * h,
        ok: _vec3b.z < 1 && _vec3b.z > -1,
      };
    };

    // Pending or hovered ability cast-range ring & AoE radius preview (Dota-style)
    const indicatorKey = this.pendingAbilityKey ?? this.hoveredAbilityKey;
    if (indicatorKey) {
      const p = this.getPlayer();
      if (p && p.classId) {
        let ab = ['Q', 'W', 'E', 'R'].includes(indicatorKey)
          ? HERO_CLASSES[p.classId].abilities[['Q', 'W', 'E', 'R'].indexOf(indicatorKey)]
          : undefined;
        let sfRazeDist = 0;
        if (p.classId === 'shadow_fiend') {
          if (indicatorKey === 'Q') {
            ab = HERO_CLASSES.shadow_fiend.abilities[0];
            sfRazeDist = 6.0;
          } else if (indicatorKey === 'W') {
            ab = HERO_CLASSES.shadow_fiend.abilities[0];
            sfRazeDist = 10.5;
          } else if (indicatorKey === 'E') {
            ab = HERO_CLASSES.shadow_fiend.abilities[0];
            sfRazeDist = 15.0;
          } else if (indicatorKey === 'D') {
            ab = HERO_CLASSES.shadow_fiend.abilities[2];
          } else if (indicatorKey === 'F') {
            ab = HERO_CLASSES.shadow_fiend.abilities[1];
          }
        }
        if (ab && sfRazeDist > 0) {
          const razeX = p.x + Math.sin(p.rotation) * sfRazeDist;
          const razeZ = p.z + Math.cos(p.rotation) * sfRazeDist;
          const py = groundHeightAt(razeX, razeZ) + 0.16;
          ctx.save();
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= 32; i++) {
            const a = (i / 32) * Math.PI * 2;
            const rp = project(razeX + Math.cos(a) * 4.5, py, razeZ + Math.sin(a) * 4.5);
            if (!rp.ok) continue;
            if (!started) {
              ctx.moveTo(rp.sx, rp.sy);
              started = true;
            } else {
              ctx.lineTo(rp.sx, rp.sy);
            }
          }
          if (started) {
            ctx.closePath();
            ctx.fillStyle = `${ab.color}28`;
            ctx.fill();
            ctx.strokeStyle = `${ab.color}cc`;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.stroke();
          }
          ctx.restore();
        } else if (ab && ['Q', 'W', 'E', 'R'].includes(indicatorKey)) {
        const baseRange =
          ab.id === 'fire_remnant'
            ? (p.hasScepter ? 60 : 24)
            : ab.id === 'rock_fissure' && p.hasScepter
              ? ab.range * 1.25
              : ab.range;
        const effRange = baseRange > 0 && baseRange < 120 ? baseRange + (p.castRangeBonus ?? 0) : baseRange;
        const isPending = this.pendingAbilityKey === indicatorKey;
        // Draw cast range circle around hero (for non-global targeted/point spells)
        if (effRange > 0 && effRange < 120) {
          const py = groundHeightAt(p.x, p.z) + 0.14;
          ctx.save();
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= 48; i++) {
            const a = (i / 48) * Math.PI * 2;
            const wx = p.x + Math.cos(a) * effRange;
            const wz = p.z + Math.sin(a) * effRange;
            const rp = project(wx, py, wz);
            if (!rp.ok) continue;
            if (!started) {
              ctx.moveTo(rp.sx, rp.sy);
              started = true;
            } else {
              ctx.lineTo(rp.sx, rp.sy);
            }
          }
          if (started) {
            ctx.closePath();
            ctx.strokeStyle = isPending ? `${ab.color}e6` : `${ab.color}88`;
            ctx.lineWidth = isPending ? 2.2 : 1.5;
            ctx.setLineDash(isPending ? [] : [6, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();
        }
        // Draw AoE radius preview & target highlight at cursor while targeting
        if (isPending) {
          const wx = this.mouseWorld.x;
          const wz = this.mouseWorld.z;
          const wy = groundHeightAt(wx, wz) + 0.12;
          const isUnitSpell = UNIT_TARGET_SPELLS.has(ab.id);
          const cursorDist = Math.hypot(wx - p.x, wz - p.z);
          const inRange = effRange <= 0 || effRange >= 120 || cursorDist <= effRange + 2.0;
          const hoveredEnemy = isUnitSpell ? this.findNearestEnemy(wx, wz, p.team, 5.2, true) : null;
          if (ab.radius > 0 && !isUnitSpell) {
            const rEff =
              ab.id === 'whirlwind' && p.hasScepter
                ? ab.radius * 1.4
                : ab.id === 'meteor' && p.hasScepter
                  ? ab.radius * 1.3
                  : ab.radius;
            ctx.save();
            ctx.beginPath();
            let started = false;
            for (let i = 0; i <= 36; i++) {
              const a = (i / 36) * Math.PI * 2;
              const rp = project(wx + Math.cos(a) * rEff, wy, wz + Math.sin(a) * rEff);
              if (!rp.ok) continue;
              if (!started) {
                ctx.moveTo(rp.sx, rp.sy);
                started = true;
              } else {
                ctx.lineTo(rp.sx, rp.sy);
              }
            }
            if (started) {
              ctx.closePath();
              ctx.strokeStyle = inRange ? ab.color : '#ef4444';
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.fillStyle = inRange ? `${ab.color}24` : 'rgba(239,68,68,0.14)';
              ctx.fill();
            }
            ctx.restore();
          }
          if (isUnitSpell) {
            const pt = hoveredEnemy
              ? project(hoveredEnemy.x, hoveredEnemy.y + 0.15, hoveredEnemy.z)
              : project(wx, wy, wz);
            if (pt.ok) {
              ctx.save();
              const valid = Boolean(hoveredEnemy) && (effRange <= 0 || Math.hypot(hoveredEnemy!.x - p.x, hoveredEnemy!.z - p.z) <= effRange + 1.5);
              ctx.strokeStyle = valid ? '#4ade80' : '#ef4444';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.ellipse(pt.sx, pt.sy, valid ? 26 : 18, valid ? 17 : 12, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = valid ? 'rgba(74,222,128,0.18)' : 'rgba(239,68,68,0.14)';
              ctx.fill();
              if (!hoveredEnemy) {
                ctx.font = '700 10px Manrope, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#fca5a5';
                ctx.fillText('Нет цели', pt.sx, pt.sy - 18);
              }
              ctx.restore();
            }
          }
        }
        } else if (ab && p.classId === 'shadow_fiend' && indicatorKey === 'D' && ab.radius > 0) {
          const py = groundHeightAt(p.x, p.z) + 0.14;
          ctx.save();
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= 48; i++) {
            const a = (i / 48) * Math.PI * 2;
            const rp = project(p.x + Math.cos(a) * ab.radius, py, p.z + Math.sin(a) * ab.radius);
            if (!rp.ok) continue;
            if (!started) {
              ctx.moveTo(rp.sx, rp.sy);
              started = true;
            } else {
              ctx.lineTo(rp.sx, rp.sy);
            }
          }
          if (started) {
            ctx.closePath();
            ctx.strokeStyle = `${ab.color}88`;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();
        }
      }
    }

    // Active item targeting reticle (Tango tree-chop or point/unit targeted items)
    if (this.pendingItemSlot !== null) {
      const p = this.getActivePlayerHero() ?? this.getPlayer();
      const slot = p?.inventory?.[this.pendingItemSlot];
      const item = slot ? ITEMS_BY_ID[slot.itemId] : undefined;
      if (p && item?.active?.targetType === 'tree') {
        const targetTree = this.findNearestTree(this.mouseWorld.x, this.mouseWorld.z, 4.5);
        if (targetTree) {
          const inRange = Math.hypot(targetTree.x - p.x, targetTree.z - p.z) <= (item.active.range ?? 7.5);
          const pt = project(targetTree.x, targetTree.y + 0.15, targetTree.z);
          if (pt.ok) {
            ctx.save();
            ctx.strokeStyle = inRange ? '#4ade80' : '#facc15';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(pt.sx, pt.sy, 24, 16, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = inRange ? 'rgba(74, 222, 128, 0.22)' : 'rgba(250, 204, 21, 0.14)';
            ctx.fill();
            ctx.font = '700 10px Manrope, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = inRange ? '#bbf7d0' : '#fef08a';
            ctx.fillText(inRange ? 'Eat Tree (+Tango)' : 'Out of range', pt.sx, pt.sy - 20);
            ctx.restore();
          }
        }
      } else if (p && (item?.id === 'observer_ward' || item?.id === 'sentry_ward')) {
        const isObs = item.id === 'observer_ward';
        const wx = this.mouseWorld.x;
        const wz = this.mouseWorld.z;
        const wy = groundHeightAt(wx, wz);
        const inRange = Math.hypot(wx - p.x, wz - p.z) <= (item.active?.range ?? 13.5);
        const onHg = elevationTierAt(wx, wz) === 2;
        const auraWorld = isObs ? OBSERVER_WARD_VISION : SENTRY_TRUE_SIGHT;
        const ringColor = !inRange ? '#ef4444' : isObs ? '#facc15' : '#38bdf8';
        ctx.save();
        // Projected world-space vision / True Sight ring
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          const rp = project(wx + Math.cos(a) * auraWorld, wy + 0.15, wz + Math.sin(a) * auraWorld);
          if (!rp.ok) continue;
          if (i === 0) ctx.moveTo(rp.sx, rp.sy);
          else ctx.lineTo(rp.sx, rp.sy);
        }
        ctx.closePath();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = !inRange ? 'rgba(239,68,68,0.08)' : isObs ? 'rgba(250,204,21,0.08)' : 'rgba(56,189,248,0.09)';
        ctx.fill();
        // Center cursor marker
        const pt = project(wx, wy + 0.15, wz);
        if (pt.ok) {
          ctx.beginPath();
          ctx.ellipse(pt.sx, pt.sy, 14, 9, 0, 0, Math.PI * 2);
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          const label = !inRange
            ? 'Слишком далеко'
            : isObs
              ? onHg
                ? 'Observer · Возвышенность (+2.5 обзора)'
                : 'Observer Ward (6 мин)'
              : 'Sentry Ward (True Sight · 7 мин)';
          ctx.font = '700 10.5px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(label, pt.sx, pt.sy - 16);
        }
        ctx.restore();
      } else if (p && item?.active) {
        const pt = project(this.mouseWorld.x, groundHeightAt(this.mouseWorld.x, this.mouseWorld.z) + 0.1, this.mouseWorld.z);
        if (pt.ok) {
          ctx.save();
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(pt.sx, pt.sy, 22, 15, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `${item.color}22`;
          ctx.fill();
          ctx.font = '700 10px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(item.name, pt.sx, pt.sy - 18);
          ctx.restore();
        }
      }
    }

    // World-space Health & Mana bars (hide enemies/neutrals inside Fog of War & unrevealed enemy wards)
    for (const ent of this.entities.values()) {
      if (!ent.alive) continue;
      const viewerTeam = this.getViewerTeam();
      if (ent.kind === 'ward' && ent.team !== viewerTeam && !this.isPointInTrueSight(ent.x, ent.z, viewerTeam)) {
        continue;
      }
      if (
        ent.team !== viewerTeam &&
        (ent.kind === 'hero' || ent.kind === 'creep' || ent.kind === 'neutral') &&
        !this.isPointVisible(ent.x, ent.z)
      ) {
        continue;
      }
      if (
        (ent.kind === 'creep' || ent.kind === 'neutral') &&
        ent.hp === ent.maxHp &&
        Math.hypot(ent.x - this.camTarget.x, ent.z - this.camTarget.z) > 48
      ) {
        continue;
      }

      const offsetY =
        ent.kind === 'ancient'
          ? 9.2
          : ent.kind === 'tower'
            ? ent.tier === 4
              ? 10.8
              : ent.tier === 3
                ? 10.4
                : ent.tier === 2
                  ? 10.2
                  : 9.0
            : ent.kind === 'barracks'
              ? ent.barracksKind === 'ranged'
                ? 7.8
                : 6.6
              : ent.kind === 'hero'
                ? 3.55
                : ent.kind === 'ward'
                  ? 3.15
                  : ent.kind === 'neutral'
                    ? ent.neutralTier === 'ancient'
                      ? 4.6
                      : ent.neutralTier === 'large'
                        ? 3.4
                        : 2.1
                    : 1.9;
      const pt = project(ent.x, ent.y + offsetY, ent.z);
      if (!pt.ok || pt.sx < -80 || pt.sx > w + 80 || pt.sy < -40 || pt.sy > h + 40) continue;

      const hpPct = Math.max(0, Math.min(1, ent.hp / ent.maxHp));
      const isRad = ent.team === 'radiant';

      if (ent.kind === 'ward') {
        const isObs = ent.wardKind === 'observer';
        const bw = 30;
        const bh = 5;
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(pt.sx - bw / 2 - 1, pt.sy - 12, bw + 2, bh + 2);
        const pipColor = ent.team === 'radiant' ? (isObs ? '#facc15' : '#38bdf8') : '#f87171';
        for (let pip = 0; pip < 2; pip++) {
          ctx.fillStyle = pip < ent.hp ? pipColor : 'rgba(255,255,255,0.16)';
          ctx.fillRect(pt.sx - bw / 2 + pip * 16, pt.sy - 11, 14, bh);
        }
        const secs = Math.ceil(ent.wardTimer ?? 0);
        const mm = Math.floor(secs / 60);
        const ss = String(secs % 60).padStart(2, '0');
        ctx.font = '700 9px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isObs ? '#fef08a' : '#bae6fd';
        ctx.fillText(`${mm}:${ss}`, pt.sx, pt.sy - 15);
      } else if (ent.kind === 'creep') {
        const bw = ent.isSiegeCreep ? 44 : 34;
        const bh = ent.isSiegeCreep ? 5 : 4;
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillRect(pt.sx - bw / 2 - 1, pt.sy - 1, bw + 2, bh + 2);
        ctx.fillStyle = ent.isSiegeCreep
          ? isRad
            ? '#facc15'
            : '#fb923c'
          : isRad
            ? '#4ade80'
            : '#f87171';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
      } else if (ent.kind === 'neutral') {
        const isAncient = ent.neutralTier === 'ancient';
        const isLarge = ent.neutralTier === 'large';
        const isSelDummy = Boolean(ent.isDummy && this.selectedUnitIds.has(ent.id));
        const bw = ent.isDummy ? 56 : isAncient ? 56 : isLarge ? 44 : 34;
        const bh = ent.isDummy ? 6 : isAncient ? 6 : 4;
        ctx.fillStyle = isSelDummy ? 'rgba(250,204,21,0.98)' : 'rgba(0,0,0,0.8)';
        ctx.fillRect(pt.sx - bw / 2 - (isSelDummy ? 2 : 1), pt.sy - (isSelDummy ? 2 : 1), bw + (isSelDummy ? 4 : 2), bh + (isSelDummy ? 4 : 2));
        ctx.fillStyle = ent.isDummy ? '#f59e0b' : isAncient ? '#f97316' : '#f59e0b';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
        if (ent.isDummy || isAncient || ent.hp < ent.maxHp) {
          ctx.font = '700 9.5px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isSelDummy ? '#fde047' : '#fde68a';
          ctx.fillText(isSelDummy ? `${ent.name} [ПКМ — идти]` : ent.name, pt.sx, pt.sy - 4);
        }
        if (ent.isDummy && (ent.cycloneTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('CYCLONE', pt.sx, pt.sy - 16);
        } else if (ent.isDummy && ent.stunTimer > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#fde047';
          ctx.fillText('STUN', pt.sx, pt.sy - 16);
        }
      } else if (ent.kind === 'tower' || ent.kind === 'ancient') {
        const bw = ent.kind === 'ancient' ? 104 : 68;
        const bh = ent.kind === 'ancient' ? 9 : 7;
        const lockedAncient = ent.kind === 'ancient' && !this.isAncientVulnerable(ent.team as Team);
        ctx.fillStyle = lockedAncient ? 'rgba(245, 197, 66, 0.9)' : 'rgba(8,10,12,0.85)';
        ctx.fillRect(pt.sx - bw / 2 - 1, pt.sy - 1, bw + 2, bh + 2);
        ctx.fillStyle = lockedAncient ? '#a8a29e' : isRad ? '#34d399' : '#ef4444';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
        if (ent.kind === 'ancient') {
          ctx.font = '700 11px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = lockedAncient ? '#fde047' : '#f8fafc';
          ctx.fillText(lockedAncient ? `${ent.name} [LOCKED · T4]` : ent.name, pt.sx, pt.sy - 5);
        }
      } else if (ent.kind === 'barracks') {
        const bw = 58;
        const bh = 6;
        ctx.fillStyle = 'rgba(8,10,12,0.86)';
        ctx.fillRect(pt.sx - bw / 2 - 1, pt.sy - 1, bw + 2, bh + 2);
        ctx.fillStyle = isRad ? '#2dd4bf' : '#f97316';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
        if (ent.hp < ent.maxHp || Math.hypot(ent.x - this.camTarget.x, ent.z - this.camTarget.z) < 42) {
          ctx.font = '700 9.5px Manrope, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isRad ? '#99f6e4' : '#fed7aa';
          ctx.fillText(ent.barracksKind === 'melee' ? 'Казармы мечников' : 'Казармы магов', pt.sx, pt.sy - 4);
        }
      } else if (ent.kind === 'courier') {
        const bw = 44;
        const bh = 5;
        const isCourierSel = this.selectedUnitIds.has(ent.id);
        ctx.fillStyle = isCourierSel ? 'rgba(250,204,21,0.98)' : 'rgba(8,10,12,0.88)';
        ctx.fillRect(pt.sx - bw / 2 - (isCourierSel ? 2 : 1), pt.sy - (isCourierSel ? 2 : 1), bw + (isCourierSel ? 4 : 2), bh + (isCourierSel ? 4 : 2));
        ctx.fillStyle = isRad ? '#facc15' : '#fb7185';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
        ctx.font = '700 9.5px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isCourierSel ? '#fde047' : isRad ? '#fef08a' : '#fecaca';
        const ownerHero = ent.courierTargetHeroId ? this.entities.get(ent.courierTargetHeroId) : undefined;
        const flyingCourier = (ownerHero?.level ?? 1) >= COURIER_FLY_LEVEL;
        const burst = Boolean(ent.courierBurstTimer && ent.courierBurstTimer > 0);
        const label = flyingCourier
          ? burst
            ? '🪽 Крылатый ⚡'
            : '🪽 Крылатый'
          : burst
            ? 'Курьер ⚡'
            : 'Курьер';
        ctx.fillText(label, pt.sx, pt.sy - 4);
      } else if (ent.kind === 'spiderling') {
        const bw = 28;
        const bh = 4;
        const isSel = this.selectedUnitIds.has(ent.id);
        ctx.fillStyle = isSel ? 'rgba(250,204,21,0.92)' : 'rgba(8,10,12,0.82)';
        ctx.fillRect(pt.sx - bw / 2 - 1, pt.sy - 1, bw + 2, bh + 2);
        ctx.fillStyle = isRad ? '#4ade80' : '#ef4444';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
      } else if (ent.kind === 'hero') {
        const bw = 72;
        const bh = 8;
        const mpPct = (ent.maxMana ?? 1) > 0 ? (ent.mana ?? 0) / (ent.maxMana ?? 1) : 0;
        const viewerTeam = this.getViewerTeam();
        // ONLY own team sees illusion badge; enemies see exact twin of real hero!
        const showIllusionTag = Boolean(ent.isIllusion && ent.team === viewerTeam);
        const isSelected =
          this.selectedUnitIds.has(ent.id) &&
          (ent.team === viewerTeam || (this.gameMode === 'demo' && !this.demoEnemyAi));

        // Hero name above bar (enemies see identical name color for hero & illusions!)
        ctx.font = '700 11px Manrope, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? '#fde047' : ent.isPlayer ? '#fde047' : isRad ? '#bbf7d0' : '#fecaca';
        ctx.fillText(showIllusionTag ? `${ent.name} [ИЛЛ]` : ent.name, pt.sx + 6, pt.sy - 6);

        // Status text if cycloned / stunned / hexed / channeling / etc.
        if ((ent.cycloneTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText(`CYCLONE ${ent.cycloneTimer!.toFixed(1)}s`, pt.sx, pt.sy - 19);
        } else if ((ent.fearTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#fb7185';
          ctx.fillText(`СТРАХ ${ent.fearTimer!.toFixed(1)}s`, pt.sx, pt.sy - 19);
        } else if (ent.stunTimer > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#fde047';
          ctx.fillText('STUN', pt.sx, pt.sy - 19);
        } else if ((ent.hexTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#f472b6';
          ctx.fillText('HEX', pt.sx, pt.sy - 19);
        } else if ((ent.rearmTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#2dd4bf';
          ctx.fillText(`REARM ${ent.rearmTimer!.toFixed(1)}s`, pt.sx, pt.sy - 19);
        } else if ((ent.tpTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(`TP ${ent.tpTimer!.toFixed(1)}s`, pt.sx, pt.sy - 19);
        } else if ((ent.orchidTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#f0abfc';
          ctx.fillText(`SOUL BURN ${ent.orchidTimer!.toFixed(1)}s`, pt.sx, pt.sy - 19);
        } else if ((ent.silencedTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#c084fc';
          ctx.fillText('SILENCED', pt.sx, pt.sy - 19);
        } else if ((ent.blindTimer ?? 0) > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('BLIND', pt.sx, pt.sy - 19);
        } else if (ent.pendingCast && ent.pendingCast.timer > 0) {
          const prog = THREE.MathUtils.clamp(1 - ent.pendingCast.timer / Math.max(0.01, ent.pendingCast.duration), 0, 1);
          const cw = 68;
          const ch = 6;
          ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
          ctx.fillRect(pt.sx - cw / 2, pt.sy - 26, cw, ch);
          ctx.fillStyle = ent.pendingCast.color;
          ctx.fillRect(pt.sx - cw / 2 + 1, pt.sy - 25, Math.max(0, (cw - 2) * prog), ch - 2);
          ctx.font = '800 9px JetBrains Mono, monospace';
          ctx.fillStyle = ent.pendingCast.color;
          const shortLbl =
            ent.pendingCast.abId === 'laser'
              ? 'ЛАЗЕР'
              : ent.pendingCast.abId === 'march'
                ? 'МАРШ'
                : ent.pendingCast.abId === 'spawn_spiderlings'
                  ? 'ВЫВОДОК'
                  : ent.pendingCast.abId === 'spin_web'
                    ? 'ПАУТИНА'
                    : ent.pendingCast.abId === 'toss'
                      ? 'БРОСОК'
                      : ent.pendingCast.abId === 'sprout'
                        ? 'СПРАУТ'
                        : ent.pendingCast.abId === 'furion_tp'
                          ? 'ТЕЛЕПОРТ'
                          : ent.pendingCast.abId === 'natures_call'
                            ? 'ЗОВ ЛЕСА'
                            : ent.pendingCast.abId === 'wrath_of_nature'
                              ? 'ГНЕВ'
                              : ent.pendingCast.abId === 'electric_vortex'
                                ? 'ВОРОНКА'
                                : 'КАСТ';
          ctx.fillText(`${shortLbl} ${ent.pendingCast.timer.toFixed(2)}s`, pt.sx, pt.sy - 30);
        } else if (ent.rootTimer > 0) {
          ctx.font = '800 10px JetBrains Mono, monospace';
          ctx.fillStyle = '#2dd4bf';
          ctx.fillText('ROOT', pt.sx, pt.sy - 19);
        }

        // Level box
        ctx.fillStyle = '#0f1419';
        ctx.fillRect(pt.sx - bw / 2 - 18, pt.sy - 2, 16, 15);
        ctx.strokeStyle = ent.isPlayer ? '#facc15' : '#64748b';
        ctx.lineWidth = 1;
        ctx.strokeRect(pt.sx - bw / 2 - 18, pt.sy - 2, 16, 15);
        ctx.font = '700 10px JetBrains Mono, monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(String(ent.level ?? 1), pt.sx - bw / 2 - 10, pt.sy + 9);

        // HP bar + authentic Dota 250 / 1000 tick marks
        ctx.fillStyle = 'rgba(6,8,11,0.92)';
        ctx.fillRect(pt.sx - bw / 2 - 1.5, pt.sy - 1.5, bw + 3, bh + 7);
        ctx.fillStyle = ent.isPlayer ? '#22c55e' : isRad ? '#10b981' : '#ef4444';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, bh);
        ctx.fillStyle = ent.isPlayer ? '#86efac' : isRad ? '#6ee7b7' : '#fb7185';
        ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * hpPct, 1.5);
        // Shield overlay bar
        if ((ent.shield ?? 0) > 0) {
          const shPct = Math.min(1, ent.shield! / ent.maxHp);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.88)';
          ctx.fillRect(pt.sx - bw / 2, pt.sy, bw * shPct, bh * 0.45);
        }
        // HP ticks every 250 HP (bold tick every 1000 HP)
        ctx.fillStyle = 'rgba(0,0,0,0.58)';
        const ticks = Math.floor(ent.maxHp / 250);
        for (let t = 1; t < ticks; t++) {
          const tx = pt.sx - bw / 2 + ((t * 250) / ent.maxHp) * bw;
          const bold = t % 4 === 0;
          ctx.fillRect(tx, pt.sy, bold ? 1.8 : 1, bold ? bh : bh * 0.72);
        }
        // Crisp mana bar (no per-frame gradient allocations)
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(pt.sx - bw / 2, pt.sy + bh + 1, bw * mpPct, 3.5);
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(pt.sx - bw / 2, pt.sy + bh + 1, bw * mpPct, 1.1);
      }

      // Shadow Demon: Overhead Shadow Poison stack counter & 5 pips above affected heroes/units
      const pStacks = ent.sdPoisonStacks ?? 0;
      const pTimer = ent.sdPoisonTimer ?? 0;
      if (pStacks > 0 && pTimer > 0 && ent.kind !== 'tower' && ent.kind !== 'barracks' && ent.kind !== 'ancient' && ent.kind !== 'ward') {
        const isHero = ent.kind === 'hero';
        const baseY = isHero ? pt.sy - 34 : pt.sy - 19;
        const pulse = pStacks >= 4 ? 0.7 + 0.3 * Math.sin(performance.now() * 0.018) : 1;
        const pipSpacing = 9;
        const pipsW = 4 * pipSpacing;
        const badgeW = Math.max(46, pipsW + 14);
        const badgeH = 18;
        ctx.save();
        ctx.globalAlpha = 0.94 * pulse;
        // Dark purple-crimson backing pill
        ctx.fillStyle = 'rgba(20, 4, 24, 0.88)';
        ctx.strokeStyle = pStacks >= 4 ? '#f43f5e' : '#c026d3';
        ctx.lineWidth = pStacks >= 4 ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.roundRect(pt.sx - badgeW / 2, baseY - badgeH, badgeW, badgeH, 5);
        ctx.fill();
        ctx.stroke();
        // Stack text
        ctx.font = '800 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = pStacks >= 4 ? '#fda4af' : '#f0abfc';
        ctx.fillText(`ЯД ×${pStacks}`, pt.sx, baseY - 8.5);
        // 5 diamond/dot pips along bottom inside pill
        for (let i = 0; i < 5; i++) {
          const px = pt.sx - pipsW / 2 + i * pipSpacing;
          const py = baseY - 4;
          ctx.beginPath();
          ctx.arc(px, py, i < pStacks ? 2.6 : 1.9, 0, Math.PI * 2);
          ctx.fillStyle =
            i < pStacks
              ? pStacks >= 4
                ? '#f43f5e'
                : i >= 2
                  ? '#e879f9'
                  : '#a855f7'
              : 'rgba(148, 163, 184, 0.3)';
          ctx.fill();
        }
        // Thin decay bar beneath pill
        const tPct = Math.max(0, Math.min(1, pTimer / 4.5));
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(pt.sx - badgeW / 2 + 3, baseY + 1, badgeW - 6, 2);
        ctx.fillStyle = pStacks >= 4 ? '#f43f5e' : '#d946ef';
        ctx.fillRect(pt.sx - badgeW / 2 + 3, baseY + 1, (badgeW - 6) * tPct, 2);
        ctx.restore();
      }
    }

    // World labels for dropped ground items
    for (const g of this.groundItems) {
      if (!this.isPointVisible(g.x, g.z) && this.gameMode !== 'demo') continue;
      const pt = project(g.x, groundHeightAt(g.x, g.z) + 1.35, g.z);
      if (!pt) continue;
      const def = ITEMS_BY_ID[g.item.itemId];
      const lbl = def ? def.name : g.item.itemId;
      ctx.save();
      ctx.font = '700 10px Manrope, sans-serif';
      const w = ctx.measureText(lbl).width + 12;
      ctx.fillStyle = 'rgba(10,14,18,0.88)';
      ctx.strokeStyle = def?.color ?? '#facc15';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pt.sx - w / 2, pt.sy - 14, w, 16, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def?.color ?? '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, pt.sx, pt.sy - 2.5);
      ctx.restore();
    }

    // Floating combat numbers with crisp pop-scale ease
    for (const f of this.floats) {
      const pt = project(f.x, f.y, f.z);
      if (!pt.ok) continue;
      const ratio = Math.max(0, Math.min(1, f.life / f.maxLife));
      const age = 1 - ratio;
      const pop = age < 0.16 ? 1 + (1 - age / 0.16) * 0.42 : 1;
      ctx.save();
      ctx.translate(pt.sx, pt.sy);
      ctx.scale(pop, pop);
      ctx.globalAlpha = ratio < 0.35 ? ratio / 0.35 : 1;
      ctx.font = `800 ${f.size}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.88)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    // Subtle radial screen-edge feedback vignette on player damage or level-up
    if (this.damageFlash > 0.01) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      grad.addColorStop(1, `rgba(185, 28, 28, ${(this.damageFlash * 0.42).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    if (this.levelFlash > 0.01) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.24, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
      grad.addColorStop(1, `rgba(250, 204, 21, ${(this.levelFlash * 0.3).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private ensureMinimapBgCache(S: number): HTMLCanvasElement {
    if (this.minimapBgCanvas && this.minimapBgSize === S) return this.minimapBgCanvas;
    const bg = document.createElement('canvas');
    bg.width = S;
    bg.height = S;
    const bctx = bg.getContext('2d')!;
    const toM = (wx: number, wz: number) => ({
      mx: ((wx + MAP_HALF) / (MAP_HALF * 2)) * S,
      my: ((wz + MAP_HALF) / (MAP_HALF * 2)) * S,
    });

    // Terrain background: Radiant (green) south-west of the river, Dire (umber) north-east of it
    bctx.fillStyle = '#233824';
    bctx.fillRect(0, 0, S, S);
    const tracePath = (pts: Vec2[]) => {
      pts.forEach((pt, idx) => {
        const p = toM(pt.x, pt.z);
        if (idx === 0) bctx.moveTo(p.mx, p.my);
        else bctx.lineTo(p.mx, p.my);
      });
    };
    bctx.fillStyle = '#2a1f1d';
    bctx.beginPath();
    tracePath([...RIVER_PATH, { x: 400, z: -400 }, { x: -400, z: -400 }]);
    bctx.closePath();
    bctx.fill();

    // River (S-shaped, like the Dota minimap)
    bctx.strokeStyle = '#256078';
    bctx.lineWidth = 9;
    bctx.lineJoin = 'round';
    bctx.beginPath();
    tracePath(RIVER_PATH);
    bctx.stroke();

    // Jungle mini-trails connecting camps and outer lanes to Mid
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    for (const trail of JUNGLE_TRAILS) {
      bctx.strokeStyle = trail.isRad ? 'rgba(138, 122, 92, 0.44)' : 'rgba(116, 94, 82, 0.42)';
      bctx.lineWidth = trail.width >= 3.0 ? 2.1 : 1.35;
      bctx.beginPath();
      trail.pts.forEach(([wx, wz], idx) => {
        const p = toM(wx, wz);
        if (idx === 0) bctx.moveTo(p.mx, p.my);
        else bctx.lineTo(p.mx, p.my);
      });
      bctx.stroke();
    }

    // Lanes
    bctx.strokeStyle = '#6f6552';
    bctx.lineWidth = 4;
    bctx.lineJoin = 'round';
    const a = toM(-108, 108);
    const b = toM(108, -108);
    bctx.beginPath();
    bctx.moveTo(a.mx, a.my);
    bctx.lineTo(b.mx, b.my);
    bctx.stroke();
    const tl = toM(-108, -108);
    bctx.beginPath();
    bctx.moveTo(a.mx, a.my);
    bctx.lineTo(tl.mx, tl.my);
    bctx.lineTo(b.mx, b.my);
    bctx.stroke();
    const br = toM(108, 108);
    bctx.beginPath();
    bctx.moveTo(a.mx, a.my);
    bctx.lineTo(br.mx, br.my);
    bctx.lineTo(b.mx, b.my);
    bctx.stroke();

    // Exact 4 high-ground plateau contours on minimap (matching the yellow outlines)
    for (const plat of HIGH_GROUND_PLATEAUS) {
      bctx.beginPath();
      plat.polygon.forEach((pt, idx) => {
        const p = toM(pt.x, pt.z);
        if (idx === 0) bctx.moveTo(p.mx, p.my);
        else bctx.lineTo(p.mx, p.my);
      });
      bctx.closePath();
      bctx.fillStyle = plat.side === 'radiant' ? 'rgba(98, 138, 66, 0.72)' : 'rgba(84, 62, 58, 0.78)';
      bctx.fill();
      bctx.strokeStyle = plat.side === 'radiant' ? 'rgba(250, 204, 21, 0.65)' : 'rgba(250, 204, 21, 0.55)';
      bctx.lineWidth = 1.25;
      bctx.stroke();
    }

    // Rune spawn points (purple hearts)
    bctx.fillStyle = '#c026d3';
    for (const spot of RUNE_SPOTS) {
      const p = toM(spot.x, spot.z);
      bctx.beginPath();
      bctx.moveTo(p.mx, p.my + 3.2);
      bctx.bezierCurveTo(p.mx - 5, p.my - 0.5, p.mx - 2.4, p.my - 4, p.mx, p.my - 1.4);
      bctx.bezierCurveTo(p.mx + 2.4, p.my - 4, p.mx + 5, p.my - 0.5, p.mx, p.my + 3.2);
      bctx.fill();
    }

    // Shops: side shop = yellow X, secret shop = red X
    bctx.lineWidth = 2;
    for (const shop of SHOP_BLUEPRINTS) {
      const p = toM(shop.pos.x, shop.pos.z);
      bctx.strokeStyle = shop.kind === 'secret' ? '#ef4444' : '#facc15';
      bctx.beginPath();
      bctx.moveTo(p.mx - 3, p.my - 3);
      bctx.lineTo(p.mx + 3, p.my + 3);
      bctx.moveTo(p.mx + 3, p.my - 3);
      bctx.lineTo(p.mx - 3, p.my + 3);
      bctx.stroke();
    }

    this.minimapBgCanvas = bg;
    this.minimapBgSize = S;
    return bg;
  }

  private drawMinimap() {
    const canvas = this.minimapCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const S = canvas.width;

    const toM = (wx: number, wz: number) => ({
      mx: ((wx + MAP_HALF) / (MAP_HALF * 2)) * S,
      my: ((wz + MAP_HALF) / (MAP_HALF * 2)) * S,
    });

    // Fast single-blit cached static terrain, river, lanes, plateaus, rune markers & shops
    ctx.drawImage(this.ensureMinimapBgCache(S), 0, 0);

    // Both Roshan pits (blue rings matching the user's legend marking NW & SE river pits)
    for (let i = 0; i < ROSHAN_PITS.length; i++) {
      const pit = ROSHAN_PITS[i];
      const p = toM(pit.pos.x, pit.pos.z);
      ctx.fillStyle = 'rgba(20, 28, 48, 0.78)';
      ctx.beginPath();
      ctx.arc(p.mx, p.my, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = i === this.roshanPitIndex ? '#60a5fa' : 'rgba(59, 130, 246, 0.52)';
      ctx.lineWidth = i === this.roshanPitIndex ? 1.5 : 1;
      ctx.stroke();
    }

    // Lotus Pools (orange dots matching the user's legend)
    for (let i = 0; i < LOTUS_POOLS.length; i++) {
      const pool = LOTUS_POOLS[i];
      const p = toM(pool.pos.x, pool.pos.z);
      ctx.fillStyle = this.lotusStacks[i] > 0 ? '#f97316' : 'rgba(249, 115, 22, 0.42)';
      ctx.beginPath();
      ctx.arc(p.mx, p.my, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffedd5';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Twin Gate Portals (red dots matching the user's legend)
    for (const gate of PORTAL_GATES) {
      const p = toM(gate.pos.x, gate.pos.z);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(p.mx, p.my, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Neutral jungle camps (all 16 magenta dots + active Roshan marker)
    for (const camp of NEUTRAL_CAMPS) {
      let alive = false;
      for (const ent of this.entities.values()) {
        if (ent.kind === 'neutral' && ent.alive && ent.campId === camp.id) {
          alive = true;
          break;
        }
      }
      const pos = camp.tier === 'roshan' ? ROSHAN_PITS[this.roshanPitIndex].pos : camp.pos;
      const p = toM(pos.x, pos.z);
      const r = camp.tier === 'roshan' ? 4.8 : camp.tier === 'ancient' ? 3.8 : camp.tier === 'large' ? 3.0 : 2.5;
      if (alive) {
        ctx.fillStyle = camp.color;
        ctx.beginPath();
        ctx.arc(p.mx, p.my, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = camp.tier === 'roshan' ? '#fecdd3' : '#1c1917';
        ctx.lineWidth = camp.tier === 'roshan' ? 1.2 : 0.85;
        ctx.stroke();
      } else {
        ctx.strokeStyle = camp.tier === 'roshan' ? 'rgba(225, 29, 72, 0.45)' : 'rgba(217, 70, 239, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.mx, p.my, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Live Dota-style Fog of War overlay on the minimap
    if (this.fogCanvas && (this.phase === 'playing' || this.phase === 'paused')) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.fogCanvas, 0, 0, S, S);
      ctx.restore();
    }

    // Runes (visible when inside allied vision)
    for (const r of this.runes) {
      if (!this.isPointVisible(r.x, r.z)) continue;
      const p = toM(r.x, r.z);
      ctx.fillStyle = RUNE_META[r.type].color;
      ctx.beginPath();
      ctx.arc(p.mx, p.my, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const viewerTeam = this.getViewerTeam();

    // Creeps (enemy creeps hidden inside Fog of War)
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.kind !== 'creep') continue;
      if (ent.team !== viewerTeam && !this.isPointVisible(ent.x, ent.z)) continue;
      const p = toM(ent.x, ent.z);
      ctx.fillStyle = ent.team === 'radiant' ? '#86efac' : '#fca5a5';
      ctx.fillRect(p.mx - 1.2, p.my - 1.2, 2.4, 2.4);
    }

    // Wards (yellow Observer eyes, cyan Sentry eyes; enemy wards show only under True Sight)
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.kind !== 'ward') continue;
      if (ent.team !== viewerTeam && !this.isPointInTrueSight(ent.x, ent.z, viewerTeam)) continue;
      const p = toM(ent.x, ent.z);
      const isObs = ent.wardKind === 'observer';
      ctx.save();
      ctx.fillStyle = ent.team === viewerTeam ? (isObs ? '#facc15' : '#38bdf8') : '#ef4444';
      ctx.strokeStyle = '#0b0e11';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      if (isObs) {
        ctx.arc(p.mx, p.my, 3.1, 0, Math.PI * 2);
      } else {
        ctx.moveTo(p.mx, p.my - 3.2);
        ctx.lineTo(p.mx + 3.2, p.my);
        ctx.lineTo(p.mx, p.my + 3.2);
        ctx.lineTo(p.mx - 3.2, p.my);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Towers & Ancients
    for (const ent of this.entities.values()) {
      if (!ent.alive) continue;
      if (ent.kind === 'tower') {
        const p = toM(ent.x, ent.z);
        ctx.fillStyle = ent.team === 'radiant' ? '#22c55e' : '#ef4444';
        ctx.fillRect(p.mx - 3, p.my - 3, 6, 6);
        ctx.strokeStyle = '#0b0e11';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.mx - 3, p.my - 3, 6, 6);
      } else if (ent.kind === 'barracks') {
        const p = toM(ent.x, ent.z);
        ctx.save();
        ctx.translate(p.mx, p.my);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = ent.team === 'radiant' ? '#2dd4bf' : '#f97316';
        ctx.fillRect(-2.1, -2.1, 4.2, 4.2);
        ctx.strokeStyle = '#0b0e11';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-2.1, -2.1, 4.2, 4.2);
        ctx.restore();
      } else if (ent.kind === 'ancient') {
        const p = toM(ent.x, ent.z);
        ctx.fillStyle = ent.team === 'radiant' ? '#5ef2be' : '#ff4d30';
        ctx.beginPath();
        ctx.arc(p.mx, p.my, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Subtle night dimming overlay + player vision circle
    const playerEnt = this.getPlayer();
    if (this.isNight) {
      ctx.fillStyle = 'rgba(7, 13, 28, 0.28)';
      ctx.fillRect(0, 0, S, S);
    }
    if (playerEnt && playerEnt.alive) {
      const pPos = toM(playerEnt.x, playerEnt.z);
      const visWorld = this.isNight
        ? (playerEnt.nightVision ?? DEFAULT_NIGHT_VISION)
        : (playerEnt.dayVision ?? DEFAULT_DAY_VISION);
      const visR = (visWorld / (MAP_HALF * 2)) * S;
      ctx.save();
      ctx.strokeStyle = this.isNight ? 'rgba(125, 211, 252, 0.45)' : 'rgba(253, 224, 71, 0.35)';
      ctx.fillStyle = this.isNight ? 'rgba(125, 211, 252, 0.08)' : 'rgba(253, 224, 71, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pPos.mx, pPos.my, visR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Heroes (enemy heroes vanish inside Fog of War!)
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.kind !== 'hero') continue;
      if (ent.team !== viewerTeam && ((ent.smokeTimer ?? 0) > 0 || !this.isPointVisible(ent.x, ent.z))) continue;
      const p = toM(ent.x, ent.z);
      ctx.fillStyle = ent.isPlayer ? '#facc15' : ent.team === 'radiant' ? '#4ade80' : '#f87171';
      ctx.beginPath();
      ctx.arc(p.mx, p.my, ent.isPlayer ? 4.8 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b0e11';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // Couriers & spiderlings on minimap
    for (const ent of this.entities.values()) {
      if (!ent.alive) continue;
      if (ent.kind === 'courier') {
        if (ent.team !== viewerTeam && !this.isPointVisible(ent.x, ent.z)) continue;
        const cp = toM(ent.x, ent.z);
        ctx.fillStyle = ent.team === viewerTeam ? '#fde047' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(cp.mx, cp.my, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0b0e11';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else if (ent.kind === 'spiderling' && ent.team === viewerTeam) {
        const sp = toM(ent.x, ent.z);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(sp.mx - 1.1, sp.my - 1.1, 2.2, 2.2);
      }
    }

    // Camera viewport box
    const camP = toM(this.camTarget.x, this.camTarget.z);
    const boxW = Math.max(14, (this.camZoom / (MAP_HALF * 2)) * S * 1.75);
    const boxH = boxW * 0.65;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(camP.mx - boxW / 2, camP.my - boxH / 2, boxW, boxH);
  }

  private loadControlGroups(): Record<number, { ids: string[]; types: ('hero' | 'illusion' | 'spiderling')[] }> {
    try {
      const raw = localStorage.getItem(CONTROL_GROUPS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return {};
  }

  private saveControlGroups() {
    try {
      localStorage.setItem(CONTROL_GROUPS_STORAGE_KEY, JSON.stringify(this.controlGroups));
    } catch {
      // Ignore storage errors
    }
  }

  private getControllableUnits(p?: Entity): Entity[] {
    const hero = p ?? this.getPlayer();
    if (!hero) return [];
    const res: Entity[] = [];
    if (hero.alive) res.push(hero);
    for (const e of this.entities.values()) {
      if (!e.alive || e.ownerId !== hero.id) continue;
      if (e.isIllusion || e.kind === 'spiderling') res.push(e);
    }
    return res;
  }

  private getSelectedControllableUnits(): Entity[] {
    const p = this.getPlayer();
    if (!p) return [];
    const all = this.getControllableUnits(p);
    const picked = all.filter((u) => this.selectedUnitIds.has(u.id));
    if (picked.length > 0) return picked;
    if (p.alive) {
      this.selectedUnitIds.clear();
      this.selectedUnitIds.add(p.id);
      return [p];
    }
    return [];
  }

  private getActivePlayerHero(): Entity | undefined {
    const p = this.getPlayer();
    if (!p) return undefined;
    if (!this.selectedUnitIds.has(p.id)) {
      for (const sid of this.selectedUnitIds) {
        const u = this.entities.get(sid);
        if (u && u.alive && u.isTempestDouble && u.ownerId === p.id) {
          return u;
        }
      }
    }
    return p;
  }

  public cycleControlledHero() {
    const p = this.getPlayer();
    if (!p) return;
    const dbl = this.getControllableUnits(p).find((u) => u.isTempestDouble && u.alive);
    if (!dbl) return;
    const active = this.getActivePlayerHero();
    this.selectedUnitIds.clear();
    if (active?.id === dbl.id && p.alive) {
      this.selectedUnitIds.add(p.id);
      this.spawnRingFx(p.x, p.z, 1.5, 0xf5c542, 0.35);
    } else {
      this.selectedUnitIds.add(dbl.id);
      this.spawnRingFx(dbl.x, dbl.z, 1.5, 0x22d3ee, 0.38);
    }
    this.pendingAbilityKey = null;
    this.emitHud();
  }

  private pickControllableNearPoint(wx: number, wz: number, p: Entity): Entity | null {
    let best: Entity | null = null;
    let bestD = 2.6;
    for (const u of this.getControllableUnits(p)) {
      if ((u.cycloneTimer ?? 0) > 0) continue;
      const d = Math.hypot(u.x - wx, u.z - wz) - u.radius * 0.5;
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private getPlayerCourier(p?: Entity): Entity | undefined {
    const hero = p ?? this.getPlayer();
    if (!hero) return undefined;
    const cid = this.courierByHero.get(hero.id);
    return cid ? this.entities.get(cid) : undefined;
  }

  public selectCourierUnit(centerCam = true) {
    const p = this.getPlayer();
    const c = this.getPlayerCourier(p);
    if (!c || !c.alive) {
      if (p) this.addFloat(p.x, p.y + 3.0, p.z, 'Курьер мёртв!', '#f87171', 12);
      return;
    }
    this.selectedUnitIds.clear();
    this.selectedUnitIds.add(c.id);
    this.inspectedEntityId = c.id;
    if (centerCam) {
      this.camLocked = false;
      this.camTarget.x = c.x;
      this.camTarget.z = c.z;
      this.camDesiredTarget.x = c.x;
      this.camDesiredTarget.z = c.z;
    }
    this.spawnRingFx(c.x, c.z, 1.35, 0xfacc15, 0.35);
    this.emitHud();
  }

  public selectHeroUnit() {
    const p = this.getPlayer();
    if (!p || !p.alive) return;
    this.selectedUnitIds.clear();
    this.selectedUnitIds.add(p.id);
    if (this.inspectedEntityId && this.entities.get(this.inspectedEntityId)?.kind === 'courier') {
      this.inspectedEntityId = null;
    }
    this.emitHud();
  }

  public selectAllUnits() {
    const p = this.getPlayer();
    if (!p) return;
    this.selectedUnitIds.clear();
    for (const u of this.getControllableUnits(p)) this.selectedUnitIds.add(u.id);
    if (this.inspectedEntityId && this.entities.get(this.inspectedEntityId)?.kind === 'courier') {
      this.inspectedEntityId = null;
    }
    this.emitHud();
  }

  public selectOtherUnits() {
    const p = this.getPlayer();
    if (!p) return;
    const others = this.getControllableUnits(p).filter((u) => u.id !== p.id);
    if (others.length === 0) return;
    this.selectedUnitIds.clear();
    for (const u of others) this.selectedUnitIds.add(u.id);
    if (this.inspectedEntityId && this.entities.get(this.inspectedEntityId)?.kind === 'courier') {
      this.inspectedEntityId = null;
    }
    this.emitHud();
  }

  public assignControlGroup(groupNum: number) {
    if (groupNum < 1 || groupNum > 9) return;
    const sel = this.getSelectedControllableUnits();
    if (sel.length === 0) return;
    const types = Array.from(
      new Set<'hero' | 'illusion' | 'spiderling'>(
        sel.map((u) => (u.kind === 'spiderling' ? 'spiderling' : u.isIllusion ? 'illusion' : 'hero')),
      ),
    );
    this.controlGroups[groupNum] = { ids: sel.map((u) => u.id), types };
    this.saveControlGroups();
    const p = this.getPlayer();
    if (p) this.addFloat(p.x, p.y + 3.4, p.z, `Группа ${groupNum} сохранена (${sel.length})`, '#fde047', 12);
    this.emitHud();
  }

  public selectControlGroup(groupNum: number) {
    const p = this.getPlayer();
    if (!p) return;
    const g = this.controlGroups[groupNum];
    if (!g) return;
    const all = this.getControllableUnits(p);
    let matched = all.filter((u) => g.ids.includes(u.id));
    // Fallback to persisted unit-type signature so saved groups survive respawns & new matches!
    if (matched.length === 0 && g.types.length > 0) {
      matched = all.filter((u) => {
        const t = u.kind === 'spiderling' ? 'spiderling' : u.isIllusion ? 'illusion' : 'hero';
        return g.types.includes(t);
      });
      if (matched.length > 0) {
        g.ids = matched.map((u) => u.id);
        this.saveControlGroups();
      }
    }
    if (matched.length === 0) return;
    this.selectedUnitIds.clear();
    for (const u of matched) this.selectedUnitIds.add(u.id);
    const now = performance.now();
    if (this.lastGroupTapKey === groupNum && now - this.lastGroupTapTime < 350) {
      this.camDesiredTarget.set(matched[0].x, 0, matched[0].z);
    }
    this.lastGroupTapKey = groupNum;
    this.lastGroupTapTime = now;
    this.emitHud();
  }

  private spawnCourier(owner: Entity) {
    const existingId = this.courierByHero.get(owner.id);
    if (existingId && this.entities.has(existingId)) return;
    const team = owner.team as Team;
    const fountain = team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
    const idx = Array.from(this.courierByHero.keys()).length % 5;
    const angle = (idx / 5) * Math.PI * 2;
    const cx = fountain.x + Math.cos(angle) * 3.8;
    const cz = fountain.z + Math.sin(angle) * 3.8;
    const cy = groundHeightAt(cx, cz);
    const model = buildCourierModel(team, this.textures.contactShadow);
    model.root.position.set(cx, cy, cz);
    this.scene.add(model.root);
    const id = `courier-${owner.id}-${this.entitySeq++}`;
    this.entities.set(id, {
      id,
      kind: 'courier',
      team,
      ownerId: owner.id,
      name: `Курьер (${owner.name})`,
      x: cx,
      y: cy,
      z: cz,
      vx: 0,
      vz: 0,
      rotation: 0,
      radius: 0.85,
      hp: COURIER_MAX_HP,
      maxHp: COURIER_MAX_HP,
      armor: 1,
      damage: 0,
      attackRange: 0,
      attackCooldown: 1,
      attackTimer: 0,
      isRanged: false,
      projectileSpeed: 0,
      moveSpeed: COURIER_SPEED,
      alive: true,
      targetId: null,
      moveDest: null,
      attackMoveDest: null,
      stunTimer: 0,
      rootTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      walkPhase: 0,
      attackAnim: 0,
      model,
      courierState: 'idle',
      courierItems: [null, null, null, null, null, null],
      courierTargetHeroId: owner.id,
      courierBurstTimer: 0,
      courierBurstCooldown: 0,
    });
    this.courierByHero.set(owner.id, id);
    this.courierRespawnByHero.set(owner.id, 0);
  }

  private courierDeliverForHero(h: Entity) {
    const team = h.team as Team;
    const cid = this.courierByHero.get(h.id);
    const c = cid ? this.entities.get(cid) : undefined;
    if (!c || !c.alive) {
      if (h.isPlayer) this.addFloat(h.x, h.y + 3.0, h.z, 'Курьер мёртв!', '#f87171', 12);
      return;
    }
    if (!c.courierItems) c.courierItems = [null, null, null, null, null, null];
    const stash = h.stash ?? [];
    const fountain = team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;
    const atBase = Math.hypot(c.x - fountain.x, c.z - fountain.z) < FOUNTAIN_HEAL_RADIUS + 6;
    if (atBase) {
      for (let i = 0; i < stash.length; i++) {
        if (!stash[i]) continue;
        const emptyC = c.courierItems.findIndex((s) => s === null);
        if (emptyC === -1) break;
        c.courierItems[emptyC] = { ...stash[i]! };
        stash[i] = null;
      }
      this.tryAutoCombineInArray(h, c.courierItems, 'courier');
    }
    if (!c.courierItems.some(Boolean)) {
      if (stash.some(Boolean)) {
        c.courierState = 'returning';
        c.courierTargetHeroId = h.id;
      } else if (h.isPlayer) {
        this.addFloat(h.x, h.y + 3.0, h.z, 'В тайнике нет предметов', '#94a3b8', 12);
      }
      this.emitHud();
      return;
    }
    c.moveDest = null;
    c.courierState = 'delivering';
    c.courierTargetHeroId = h.id;
    if (h.isPlayer) {
      this.addFloat(h.x, h.y + 3.2, h.z, 'Курьер выехал!', '#facc15', 12);
      soundEngine.playCoin();
    }
    this.emitHud();
  }

  private courierReturnForHero(h: Entity) {
    const cid = this.courierByHero.get(h.id);
    const c = cid ? this.entities.get(cid) : undefined;
    if (!c || !c.alive) return;
    c.moveDest = null;
    c.courierState = 'returning';
    this.emitHud();
  }

  private courierBurstForHero(h: Entity) {
    const cid = this.courierByHero.get(h.id);
    const c = cid ? this.entities.get(cid) : undefined;
    if (!c || !c.alive) return;
    if ((c.courierBurstCooldown ?? 0) > 0) return;
    c.courierBurstTimer = COURIER_BURST_DURATION;
    c.courierBurstCooldown = COURIER_BURST_COOLDOWN;
    this.spawnRingFx(c.x, c.z, 2.4, 0xfacc15, 0.45);
    this.addFloat(c.x, c.y + 2.4, c.z, 'УСКОРЕНИЕ!', '#fde047', 12);
    this.emitHud();
  }

  public courierDeliver() {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'courierDeliver' });
      return;
    }
    this.courierDeliverForHero(p);
  }

  public courierReturn() {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'courierReturn' });
      return;
    }
    this.courierReturnForHero(p);
  }

  public courierBurst() {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'courierBurst' });
      return;
    }
    this.courierBurstForHero(p);
  }

  private updateCourier(c: Entity, dt: number, elapsed: number) {
    if (!c.alive) return;
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
    if ((c.courierBurstTimer ?? 0) > 0) c.courierBurstTimer = Math.max(0, c.courierBurstTimer! - dt);
    if ((c.courierBurstCooldown ?? 0) > 0) c.courierBurstCooldown = Math.max(0, c.courierBurstCooldown! - dt);

    const owner = c.courierTargetHeroId ? this.entities.get(c.courierTargetHeroId) : undefined;
    const heroLvl = owner?.level ?? 1;
    const isFlying = heroLvl >= COURIER_FLY_LEVEL;
    const baseSpd =
      COURIER_SPEED +
      Math.max(0, heroLvl - 1) * COURIER_SPEED_PER_LEVEL +
      (isFlying ? COURIER_FLY_SPEED_BONUS : 0);
    const spd =
      (c.courierBurstTimer ?? 0) > 0
        ? Math.max(COURIER_BURST_SPEED + Math.max(0, heroLvl - 1) * 0.25, baseSpd * 1.48)
        : baseSpd;
    c.moveSpeed = spd;

    const fountain = c.team === 'radiant' ? RADIANT_FOUNTAIN : DIRE_FOUNTAIN;

    if (Math.hypot(c.x - fountain.x, c.z - fountain.z) < FOUNTAIN_HEAL_RADIUS) {
      c.hp = Math.min(c.maxHp, c.hp + 25 * dt);
    }

    const moveCourierToward = (tx: number, tz: number) => {
      const dxRaw = tx - c.x;
      const dzRaw = tz - c.z;
      const dRaw = Math.hypot(dxRaw, dzRaw);
      const bypass = (c.aiUnstuckTimer ?? 0) > 0;
      if (bypass) {
        c.aiUnstuckTimer = Math.max(0, (c.aiUnstuckTimer ?? 0) - dt);
      }
      if (isFlying || bypass) {
        if (dRaw > 0.08) {
          const nx = dxRaw / dRaw;
          const nz = dzRaw / dRaw;
          c.vx = nx * spd;
          c.vz = nz * spd;
          c.x = THREE.MathUtils.clamp(c.x + c.vx * dt, -MAP_HALF + 2, MAP_HALF - 2);
          c.z = THREE.MathUtils.clamp(c.z + c.vz * dt, -MAP_HALF + 2, MAP_HALF - 2);
          c.y = groundHeightAt(c.x, c.z);
          c.rotation = Math.atan2(nx, nz);
          c.walkPhase += dt * spd * 1.1;
        } else {
          c.vx = 0;
          c.vz = 0;
        }
      } else {
        const prevX = c.x;
        const prevZ = c.z;
        this.steerHeroToward(c, tx, tz, spd, dt, null, false);
        c.y = groundHeightAt(c.x, c.z);
        if (dRaw > 1.8) {
          const moved = Math.hypot(c.x - prevX, c.z - prevZ);
          if (moved < spd * dt * 0.25) {
            c.aiStuckTime = (c.aiStuckTime ?? 0) + dt;
            if (c.aiStuckTime > 1.4) {
              c.sidestepSign = -(c.sidestepSign ?? 1);
              c.aiUnstuckTimer = 0.7;
              c.aiStuckTime = 0;
            }
          } else {
            c.aiStuckTime = Math.max(0, (c.aiStuckTime ?? 0) - dt * 2.0);
          }
        } else {
          c.aiStuckTime = 0;
        }
      }
    };

    if (c.courierState === 'delivering' && c.courierTargetHeroId) {
      const target = this.entities.get(c.courierTargetHeroId);
      if (!target || !target.alive) {
        c.courierState = 'returning';
      } else {
        const d = Math.hypot(target.x - c.x, target.z - c.z);
        if (d <= 3.6) {
          // Deliver items to hero inventory with smart full-inventory recipe combining!
          if (c.courierItems && target.inventory) {
            // Step 1: Stack consumables (wards / TP scrolls) directly into matching inventory slots
            for (let i = 0; i < c.courierItems.length; i++) {
              const slot = c.courierItems[i];
              if (!slot) continue;
              if (slot.itemId === 'observer_ward' || slot.itemId === 'sentry_ward' || slot.itemId === 'tp_scroll') {
                const matchIdx = target.inventory.findIndex((s) => s && s.itemId === slot.itemId);
                if (matchIdx !== -1) {
                  const invSlot = target.inventory[matchIdx]!;
                  const def = ITEMS_BY_ID[slot.itemId];
                  const cap = def?.maxCharges ?? (slot.itemId === 'tp_scroll' ? 3 : 6);
                  const room = cap - (invSlot.charges ?? 0);
                  if (room > 0) {
                    const add = Math.min(room, slot.charges ?? 1);
                    invSlot.charges = (invSlot.charges ?? 0) + add;
                    slot.charges = (slot.charges ?? 1) - add;
                    if (slot.charges <= 0) c.courierItems[i] = null;
                  }
                }
              }
            }

            // Step 2: Build combined virtual array (inventory 0..5 + courier items 6+) and auto-combine!
            const virtualArr: (InventorySlot | null)[] = [];
            for (let i = 0; i < 6; i++) virtualArr.push(target.inventory[i] ? { ...target.inventory[i]! } : null);
            const courierStartIdx = virtualArr.length;
            for (let i = 0; i < c.courierItems.length; i++) {
              const slot = c.courierItems[i];
              if (!slot) continue;
              const gCd = this.getGlobalItemCooldown(target, slot.itemId);
              virtualArr.push({
                ...slot,
                cooldownLeft: Math.max(slot.cooldownLeft, gCd),
                cooldownTotal: Math.max(slot.cooldownTotal, gCd),
              });
            }
            const combined = this.tryAutoCombineInArray(target, virtualArr, 'inventory');

            // Write back slots 0..5 into hero inventory, compacting freed slots from courier items 6+
            for (let i = 0; i < 6; i++) target.inventory[i] = virtualArr[i];
            const leftover: InventorySlot[] = [];
            for (let i = courierStartIdx; i < virtualArr.length; i++) {
              const extra = virtualArr[i];
              if (!extra) continue;
              const emptyIdx = target.inventory.findIndex((s) => s === null);
              if (emptyIdx !== -1) {
                target.inventory[emptyIdx] = extra;
              } else {
                leftover.push(extra);
              }
            }
            // Also clear courier slots and put only true overflow into stash (or back onto courier)
            for (let i = 0; i < c.courierItems.length; i++) c.courierItems[i] = null;
            for (const extra of leftover) {
              const stIdx = target.stash ? target.stash.findIndex((s) => s === null) : -1;
              if (stIdx !== -1 && target.stash) {
                target.stash[stIdx] = extra;
              } else {
                const cIdx = c.courierItems.findIndex((s) => s === null);
                if (cIdx !== -1) c.courierItems[cIdx] = extra;
              }
            }

            this.tryAutoCombineInArray(target, target.inventory, 'inventory');
            this.syncLegacyItemsArray(target);
            this.recalcHeroStats(target);
            if (target.isPlayer) {
              soundEngine.playCoin();
              const msg = combined
                ? 'Предметы доставлены и собраны!'
                : leftover.length > 0 && c.courierItems.some(Boolean)
                  ? 'Часть доставлена (нет слотов)'
                  : 'Предметы доставлены!';
              this.addFloat(target.x, target.y + 3.2, target.z, msg, '#4ade80', 13);
            }
          }
          c.courierState = 'returning';
        } else {
          moveCourierToward(target.x, target.z);
        }
      }
    } else if (c.courierState === 'returning') {
      const d = Math.hypot(fountain.x - c.x, fountain.z - c.z);
      if (d <= 4.5) {
        if (owner && owner.stash && owner.stash.some(Boolean) && c.courierItems) {
          for (let i = 0; i < owner.stash.length; i++) {
            if (!owner.stash[i]) continue;
            const emptyC = c.courierItems.findIndex((s) => s === null);
            if (emptyC === -1) break;
            c.courierItems[emptyC] = { ...owner.stash[i]! };
            owner.stash[i] = null;
          }
          this.tryAutoCombineInArray(owner, c.courierItems, 'courier');
          c.courierState = c.courierItems.some(Boolean) ? 'delivering' : 'idle';
        } else {
          c.courierState = 'idle';
        }
        c.vx = 0;
        c.vz = 0;
      } else {
        moveCourierToward(fountain.x, fountain.z);
      }
    } else if (c.courierState === 'manual' && c.moveDest) {
      const d = Math.hypot(c.moveDest.x - c.x, c.moveDest.z - c.z);
      if (d <= 0.65) {
        c.moveDest = null;
        c.courierState = 'idle';
        c.vx = 0;
        c.vz = 0;
      } else {
        moveCourierToward(c.moveDest.x, c.moveDest.z);
      }
    } else {
      c.vx = 0;
      c.vz = 0;
    }

    this.syncModelTransform(c, dt, elapsed);

    const moving = Math.hypot(c.vx, c.vz) > 0.25;
    if (c.model.leftWing) c.model.leftWing.visible = isFlying;
    if (c.model.rightWing) c.model.rightWing.visible = isFlying;
    if (isFlying) {
      if (c.model.body) c.model.body.position.y = 1.9 + Math.sin(elapsed * 4.4) * 0.22;
      const flap = Math.sin(elapsed * (moving ? 14 : 7.5)) * 0.52;
      if (c.model.leftWing) c.model.leftWing.rotation.z = flap;
      if (c.model.rightWing) c.model.rightWing.rotation.z = -flap;
    }
  }

  private spawnSpiderlings(owner: Entity, x: number, z: number, count: number) {
    const existing: Entity[] = [];
    for (const e of this.entities.values()) {
      if (e.kind === 'spiderling' && !e.isTreant && !e.necroKind && e.ownerId === owner.id) existing.push(e);
    }
    const maxSpiders = 10;
    while (existing.length + count > maxSpiders && existing.length > 0) {
      const old = existing.shift()!;
      this.selectedUnitIds.delete(old.id);
      this.scene.remove(old.model.root);
      this.entities.delete(old.id);
    }
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2;
      const sx = THREE.MathUtils.clamp(x + Math.cos(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
      const sz = THREE.MathUtils.clamp(z + Math.sin(ang) * 1.4, -MAP_HALF + 2, MAP_HALF - 2);
      const sy = groundHeightAt(sx, sz);
      const model = buildSpiderlingModel(owner.team as Team, this.textures.contactShadow);
      model.root.position.set(sx, sy, sz);
      this.scene.add(model.root);
      const id = `spider-${owner.id}-${this.entitySeq++}`;
      this.entities.set(id, {
        id,
        kind: 'spiderling',
        team: owner.team,
        name: 'Паучок',
        x: sx,
        y: sy,
        z: sz,
        vx: 0,
        vz: 0,
        rotation: owner.rotation,
        radius: 0.55,
        hp: 280,
        maxHp: 280,
        armor: 0,
        damage: 18,
        attackRange: 2.0,
        attackCooldown: 1.0,
        attackTimer: 0,
        isRanged: false,
        projectileSpeed: 0,
        moveSpeed: 7.4,
        alive: true,
        targetId: null,
        moveDest: null,
        attackMoveDest: null,
        stunTimer: 0,
        rootTimer: 0,
        slowTimer: 0,
        slowFactor: 1,
        hitFlash: 0,
        walkPhase: Math.random() * 6,
        attackAnim: 0,
        model,
        ownerId: owner.id,
        spiderlingTimer: 60,
      });
    }
  }

  private spawnTreants(
    owner: Entity,
    x: number,
    z: number,
    count: number,
    lvl: number,
    opts?: { isMega?: boolean; isLane?: boolean; lane?: LaneId; bypassCap?: boolean },
  ) {
    const isMega = Boolean(opts?.isMega);
    const isLane = Boolean(opts?.isLane);
    const bypassCap = Boolean(opts?.bypassCap || isMega || isLane);
    if (!bypassCap) {
      const existing: Entity[] = [];
      for (const e of this.entities.values()) {
        if (
          e.kind === 'spiderling' &&
          e.isTreant &&
          !e.isMegaTreant &&
          !e.isLaneTreant &&
          !e.necroKind &&
          e.ownerId === owner.id
        ) {
          existing.push(e);
        }
      }
      const maxTreants = 8;
      while (existing.length + count > maxTreants && existing.length > 0) {
        const old = existing.shift()!;
        this.selectedUnitIds.delete(old.id);
        this.scene.remove(old.model.root);
        this.entities.delete(old.id);
      }
    }
    const baseHp = 520;
    const baseDmg = 24 + (Math.max(1, lvl) - 1) * 5;
    const statMult = isMega ? 4 : isLane ? 2 : 1;
    const wps = opts?.lane ? LANE_WAYPOINTS[opts.lane] : null;
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2;
      const spread = count === 1 ? 0 : 1.6;
      const sx = THREE.MathUtils.clamp(x + Math.cos(ang) * spread, -MAP_HALF + 2, MAP_HALF - 2);
      const sz = THREE.MathUtils.clamp(z + Math.sin(ang) * spread, -MAP_HALF + 2, MAP_HALF - 2);
      const sy = groundHeightAt(sx, sz);
      const model = buildTreantModel(owner.team as Team, this.textures.contactShadow);
      if (isMega) model.root.scale.setScalar(1.65);
      else if (isLane) model.root.scale.setScalar(1.28);
      model.root.position.set(sx, sy, sz);
      this.scene.add(model.root);
      const id = `treant-${owner.id}-${this.entitySeq++}`;
      this.entities.set(id, {
        id,
        kind: 'spiderling',
        isTreant: true,
        isMegaTreant: isMega,
        isLaneTreant: isLane,
        treantLane: opts?.lane,
        treantWpIdx: wps ? (owner.team === 'radiant' ? 1 : wps.length - 2) : undefined,
        team: owner.team,
        name: isMega ? 'Мега-энт' : isLane ? 'Энт линии' : 'Энт',
        x: sx,
        y: sy,
        z: sz,
        vx: 0,
        vz: 0,
        rotation: owner.rotation,
        radius: isMega ? 0.95 : isLane ? 0.78 : 0.65,
        hp: baseHp * statMult,
        maxHp: baseHp * statMult,
        armor: isMega ? 4 : isLane ? 2 : 1,
        damage: baseDmg * statMult,
        attackRange: isMega ? 2.8 : 2.3,
        attackCooldown: 1.25,
        attackTimer: 0,
        isRanged: false,
        projectileSpeed: 0,
        moveSpeed: isLane ? 3.2 : 7.2,
        alive: true,
        targetId: null,
        moveDest: null,
        attackMoveDest: null,
        stunTimer: 0,
        rootTimer: 0,
        slowTimer: 0,
        slowFactor: 1,
        hitFlash: 0,
        walkPhase: Math.random() * 6,
        attackAnim: 0,
        model,
        ownerId: owner.id,
        spiderlingTimer: isLane ? 135 : 60,
      });
    }
  }

  private updateSpiderling(s: Entity, dt: number, elapsed: number) {
    s.spiderlingTimer = (s.spiderlingTimer ?? 60) - dt;
    if (!s.alive || s.spiderlingTimer <= 0) {
      this.selectedUnitIds.delete(s.id);
      this.spawnBurst(s.x, s.y + 0.6, s.z, 0x991b1b, 6, 4);
      this.scene.remove(s.model.root);
      this.entities.delete(s.id);
      return;
    }
    if (s.stunTimer > 0) s.stunTimer = Math.max(0, s.stunTimer - dt);
    if (s.rootTimer > 0) s.rootTimer = Math.max(0, s.rootTimer - dt);
    if (s.slowTimer > 0) {
      s.slowTimer = Math.max(0, s.slowTimer - dt);
      if (s.slowTimer === 0) s.slowFactor = 1;
    }
    if (s.attackTimer > 0) s.attackTimer = Math.max(0, s.attackTimer - dt);
    if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);

    this.tickOrchid(s, dt);
    const isNonSpiderSummon = Boolean(s.necroKind || s.isTreant);
    const inWeb =
      !isNonSpiderSummon &&
      this.webZones.some((wz) => wz.ownerId === s.ownerId && Math.hypot(s.x - wz.x, s.z - wz.z) <= wz.radius);
    s.inWeb = inWeb;
    if (inWeb) s.hp = Math.min(s.maxHp, s.hp + 6 * dt);
    const spd =
      s.moveSpeed *
      (inWeb ? 1.35 : 1) *
      (s.slowTimer > 0 ? s.slowFactor : 1) *
      this.getNecroArcherAuraMult(s);

    if (s.stunTimer <= 0) {
      let tgt = s.targetId ? this.entities.get(s.targetId) : undefined;
      if (!tgt || !tgt.alive || tgt.team === s.team || !this.isEntityVisibleToTeam(tgt, s.team) || this.isUntargetableByUnits(tgt)) {
        s.targetId = null;
        tgt = undefined;
      }
      if (!tgt && s.moveDest && s.rootTimer <= 0) {
        const dm = Math.hypot(s.moveDest.x - s.x, s.moveDest.z - s.z);
        if (dm < 0.7) {
          s.moveDest = null;
          s.vx = 0;
          s.vz = 0;
        } else {
          this.stepToward(s, s.moveDest.x, s.moveDest.z, spd, dt);
        }
      } else {
        if (!tgt) {
          tgt = this.findNearestEnemy(s.x, s.z, s.team, 13.5, false) ?? undefined;
          if (tgt) s.targetId = tgt.id;
        }
        if (tgt) {
          const dist = Math.hypot(tgt.x - s.x, tgt.z - s.z);
          if (dist <= s.attackRange + tgt.radius) {
            s.rotation = Math.atan2(tgt.x - s.x, tgt.z - s.z);
            s.vx = 0;
            s.vz = 0;
            if (s.attackTimer <= 0) this.performBasicAttack(s, tgt);
          } else if (s.rootTimer <= 0) {
            this.stepToward(s, tgt.x, tgt.z, spd, dt);
          }
        } else if (s.isLaneTreant && s.treantLane && s.rootTimer <= 0) {
          const wps = LANE_WAYPOINTS[s.treantLane];
          const isRad = s.team === 'radiant';
          let wpIdx = s.treantWpIdx ?? (isRad ? 1 : wps.length - 2);
          wpIdx = THREE.MathUtils.clamp(wpIdx, 0, wps.length - 1);
          let wp = wps[wpIdx];
          if (Math.hypot(wp.x - s.x, wp.z - s.z) < 4.5) {
            if (isRad && wpIdx < wps.length - 1) wpIdx++;
            else if (!isRad && wpIdx > 0) wpIdx--;
            s.treantWpIdx = wpIdx;
            wp = wps[wpIdx];
          }
          this.stepToward(s, wp.x, wp.z, spd, dt);
        } else {
          // Summons hold their ground independently instead of following the hero
          s.vx = 0;
          s.vz = 0;
        }
      }
    }
    this.resolveSoftCollisions(s);
    this.syncModelTransform(s, dt, elapsed);
  }

  private tickOrchid(ent: Entity, dt: number) {
    if ((ent.orchidTimer ?? 0) <= 0) return;
    ent.orchidTimer = Math.max(0, (ent.orchidTimer ?? 0) - dt);
    if (ent.orchidTimer <= 0) {
      const accum = ent.orchidDmgAccum ?? 0;
      const srcId = ent.orchidSourceId;
      ent.orchidDmgAccum = 0;
      ent.orchidSourceId = undefined;
      if (accum > 0 && ent.alive) {
        const burn = Math.round(accum * 0.3);
        const src = srcId ? (this.entities.get(srcId) ?? null) : null;
        this.spawnBurst(ent.x, ent.y + 1.4, ent.z, 0xd946ef, 18, 9);
        this.spawnRingFx(ent.x, ent.z, 2.8, 0xe879f9, 0.55);
        this.addFloat(ent.x, ent.y + 3.2, ent.z, `SOUL BURN +${burn}!`, '#f0abfc', 15);
        this.dealDamage(ent, burn, src, 'magical', undefined, true);
      }
    }
  }

  private getNecroArcherAuraMult(ent: Entity): number {
    let bonus = 0;
    for (const e of this.entities.values()) {
      if (!e.alive || e.kind !== 'spiderling' || e.necroKind !== 'archer' || e.team !== ent.team) continue;
      if (Math.hypot(e.x - ent.x, e.z - ent.z) <= 12.0) {
        const lvl = (e.necroLevel ?? 1) as 1 | 2 | 3;
        const b = [0.03, 0.06, 0.09][lvl - 1] ?? 0.03;
        if (b > bonus) bonus = b;
      }
    }
    return 1 + bonus;
  }

  private spawnNecroUnits(owner: Entity, lvl: 1 | 2 | 3) {
    // Replace any previous Necronomicon summons owned by the same hero
    for (const [eid, e] of Array.from(this.entities.entries())) {
      if (e.kind === 'spiderling' && e.necroKind && e.ownerId === owner.id) {
        this.selectedUnitIds.delete(eid);
        this.scene.remove(e.model.root);
        this.entities.delete(eid);
      }
    }
    const warriorHp = [700, 800, 900][lvl - 1];
    const warriorDmg = [45, 60, 75][lvl - 1];
    const archerHp = [700, 800, 900][lvl - 1];
    const archerDmg = [60, 90, 120][lvl - 1];
    const armor = [6, 8, 10][lvl - 1];

    const specs: Array<{ kind: 'warrior' | 'archer'; offset: number }> = [
      { kind: 'warrior', offset: -1.8 },
      { kind: 'archer', offset: 1.8 },
    ];
    for (const spec of specs) {
      const isW = spec.kind === 'warrior';
      const ang = owner.rotation + Math.PI / 2;
      const sx = THREE.MathUtils.clamp(owner.x + Math.cos(ang) * spec.offset, -MAP_HALF + 2, MAP_HALF - 2);
      const sz = THREE.MathUtils.clamp(owner.z + Math.sin(ang) * spec.offset, -MAP_HALF + 2, MAP_HALF - 2);
      const sy = groundHeightAt(sx, sz);
      const model = buildNecroModel(spec.kind, owner.team as Team, lvl, this.textures.contactShadow);
      model.root.position.set(sx, sy, sz);
      this.scene.add(model.root);
      this.spawnBurst(sx, sy + 1.0, sz, isW ? 0xf97316 : 0x22d3ee, 10, 6);
      const id = `necro-${spec.kind}-${owner.id}-${this.entitySeq++}`;
      this.entities.set(id, {
        id,
        kind: 'spiderling',
        necroKind: spec.kind,
        necroLevel: lvl,
        team: owner.team,
        name: isW ? `Некр-Воин ${lvl}` : `Некр-Лучник ${lvl}`,
        x: sx,
        y: sy,
        z: sz,
        vx: 0,
        vz: 0,
        rotation: owner.rotation,
        radius: isW ? 0.68 : 0.6,
        hp: isW ? warriorHp : archerHp,
        maxHp: isW ? warriorHp : archerHp,
        armor,
        damage: isW ? warriorDmg : archerDmg,
        attackRange: isW ? 2.2 : 10.5,
        attackCooldown: isW ? 0.95 : 1.0,
        attackTimer: 0,
        isRanged: !isW,
        projectileSpeed: isW ? 0 : 24,
        moveSpeed: isW ? 7.6 : 7.8,
        alive: true,
        targetId: null,
        moveDest: null,
        attackMoveDest: null,
        stunTimer: 0,
        rootTimer: 0,
        slowTimer: 0,
        slowFactor: 1,
        hitFlash: 0,
        walkPhase: Math.random() * 6,
        attackAnim: 0,
        model,
        ownerId: owner.id,
        spiderlingTimer: 40,
      });
    }
    this.addFloat(owner.x, owner.y + 3.2, owner.z, `НЕКРОНОМИКОН ${lvl}!`, '#f59e0b', 14);
  }

  private disposeWebMesh(group: THREE.Group) {
    const disposedMats = new Set<THREE.Material>();
    group.traverse((child) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry.dispose();
        const mat = child.material;
        if (Array.isArray(mat)) {
          for (const m of mat) {
            if (!disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          }
        } else if (mat && !disposedMats.has(mat)) {
          disposedMats.add(mat);
          mat.dispose();
        }
      }
    });
  }

  private updateBroodWebs(dt: number) {
    if (this.webZones.length === 0) return;
    const tNow = this.matchTime;
    for (let i = 0; i < this.webZones.length; i++) {
      const wz = this.webZones[i];
      wz.age += dt;
      // Smooth ease-out-cubic unfurl when freshly spun
      if (wz.age < 0.44) {
        const u = Math.min(1, wz.age / 0.44);
        const ease = 1 - Math.pow(1 - u, 3);
        const sxz = 0.14 + 0.86 * ease;
        const sy = 0.25 + 0.75 * ease;
        wz.mesh.scale.set(sxz, sy, sxz);
      } else if (wz.mesh.scale.x !== 1 || wz.mesh.scale.y !== 1) {
        wz.mesh.scale.set(1, 1, 1);
      }

      // Check if owning Broodmother is currently standing inside this web
      const owner = this.entities.get(wz.ownerId);
      const ownerInside = Boolean(
        owner &&
          owner.alive &&
          Math.hypot(owner.x - wz.x, owner.z - wz.z) <= wz.radius,
      );

      // Gentle breeze drift on upper gossamer veil
      wz.veilMesh.rotation.z += dt * 0.048 * wz.swayDir;
      const breath = 0.5 + 0.5 * Math.sin(tNow * 1.45 + wz.id * 1.13);
      const fadeIn = Math.min(1, wz.age / 0.22);

      wz.canopyMat.opacity = fadeIn * ((ownerInside ? 0.84 : 0.72) + breath * 0.08);
      wz.veilMat.opacity = fadeIn * ((ownerInside ? 0.42 : 0.28) + breath * 0.09);
      wz.rimMat.opacity = fadeIn * ((ownerInside ? 0.48 : 0.22) + breath * 0.07);
      wz.tetherMat.opacity = fadeIn * ((ownerInside ? 0.68 : 0.48) + breath * 0.08);
    }
  }

  private placeBroodWeb(owner: Entity, x: number, z: number, radius: number, lvl: number) {
    const owned = this.webZones.filter((w) => w.ownerId === owner.id);
    const maxWebs = Math.max(6, this.maxWebChargesForLevel(lvl));
    if (owned.length >= maxWebs) {
      const oldest = owned[0];
      this.disposeWebMesh(oldest.mesh);
      this.scene.remove(oldest.mesh);
      this.webZones = this.webZones.filter((w) => w.id !== oldest.id);
    }

    const g = new THREE.Group();
    const baseY = groundHeightAt(x, z);
    const isRad = owner.team === 'radiant';

    // Subtle team tint: cool moonlight silver-cyan for Radiant, smoky rose-silver for Dire
    const canopyColor = isRad ? 0xeef6ff : 0xf6dde2;
    const veilColor = isRad ? 0xf8fbff : 0xfceef1;
    const rimColor = isRad ? 0xbae6fd : 0xfda4af;
    const tetherColor = isRad ? 0xe2e8f0 : 0xf5cbd4;

    // Layer 0: Subtle shadow backdrop so silk threads pop vividly against bright grass & stone
    const shadowGeo = new THREE.CircleGeometry(radius * 0.94, 36);
    shadowGeo.rotateX(-Math.PI / 2);
    const sPos = shadowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sPos.count; i++) {
      const lx = sPos.getX(i);
      const lz = sPos.getZ(i);
      sPos.setY(i, groundHeightAt(x + lx, z + lz) - baseY + 0.05);
    }
    const shadowDisc = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({
        color: isRad ? 0x0c1320 : 0x1a0b12,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    g.add(shadowDisc);

    // Layer 1: Terrain-conforming curved organic silk canopy using 512x512 procedural broodWeb texture
    const canopyGeo = new THREE.PlaneGeometry(radius * 2.08, radius * 2.08, 16, 16);
    canopyGeo.rotateX(-Math.PI / 2);
    const cPos = canopyGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cPos.count; i++) {
      const lx = cPos.getX(i);
      const lz = cPos.getZ(i);
      const rNorm = Math.min(1, Math.hypot(lx, lz) / Math.max(0.1, radius));
      const gy = groundHeightAt(x + lx, z + lz) - baseY;
      // Gently lifts near outer anchor rim while draping softly above ground in the middle
      cPos.setY(i, gy + 0.14 + rNorm * rNorm * 0.44);
    }
    canopyGeo.computeVertexNormals();
    const canopyMat = new THREE.MeshBasicMaterial({
      color: canopyColor,
      map: this.textures.broodWeb,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // Rotate UVs instead of mesh geometry so terrain-conformed heights stay aligned with slopes
    const uvAttr = canopyGeo.attributes.uv as THREE.BufferAttribute;
    const uvAng = (this.fxSeq * 1.17) % (Math.PI * 2);
    const cosU = Math.cos(uvAng);
    const sinU = Math.sin(uvAng);
    for (let i = 0; i < uvAttr.count; i++) {
      const du = uvAttr.getX(i) - 0.5;
      const dv = uvAttr.getY(i) - 0.5;
      uvAttr.setXY(i, 0.5 + du * cosU - dv * sinU, 0.5 + du * sinU + dv * cosU);
    }
    const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
    g.add(canopyMesh);

    // Layer 2: Elevated shimmering gossamer veil rotating gently in the breeze
    const veilGeo = new THREE.PlaneGeometry(radius * 1.78, radius * 1.78);
    const veilMat = new THREE.MeshBasicMaterial({
      color: veilColor,
      map: this.textures.broodWeb,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const veilMesh = new THREE.Mesh(veilGeo, veilMat);
    veilMesh.rotation.x = -Math.PI / 2;
    veilMesh.rotation.z = (this.fxSeq * 2.31 + 0.9) % (Math.PI * 2);
    veilMesh.position.y = 0.32;
    g.add(veilMesh);

    // Layer 3: Terrain-hugging delicate outer silk boundary ring
    const rimGeo = new THREE.RingGeometry(radius - 0.14, radius + 0.05, 52);
    rimGeo.rotateX(-Math.PI / 2);
    const rPos = rimGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const lx = rPos.getX(i);
      const lz = rPos.getZ(i);
      rPos.setY(i, groundHeightAt(x + lx, z + lz) - baseY + 0.18);
    }
    const rimMat = new THREE.MeshBasicMaterial({
      color: rimColor,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    g.add(new THREE.Mesh(rimGeo, rimMat));

    // Layer 4: Pearlescent central nest hub
    const hubGeo = new THREE.CircleGeometry(1.05, 18);
    hubGeo.rotateX(-Math.PI / 2);
    const hubMesh = new THREE.Mesh(
      hubGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    hubMesh.position.y = 0.21;
    g.add(hubMesh);

    // Layer 5: 3D Catenary anchor silk tethers latching onto nearby living trees (plus radial fallbacks)
    const tetherMat = new THREE.LineBasicMaterial({
      color: tetherColor,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    });
    const maxAnchorRange = radius + 6.2;
    const minCx = Math.floor((x - maxAnchorRange) / 8);
    const maxCx = Math.floor((x + maxAnchorRange) / 8);
    const minCz = Math.floor((z - maxAnchorRange) / 8);
    const maxCz = Math.floor((z + maxAnchorRange) / 8);
    const nearbyTrees: { x: number; y: number; z: number; dist: number; angle: number }[] = [];
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const list = this.treeGrid.get(this.treeCellKey(cx, cz));
        if (!list) continue;
        for (const tr of list) {
          if (!tr.alive) continue;
          const dx = tr.x - x;
          const dz = tr.z - z;
          const dist = Math.hypot(dx, dz);
          if (dist >= radius * 0.45 && dist <= maxAnchorRange) {
            nearbyTrees.push({ x: tr.x, y: tr.y, z: tr.z, dist, angle: Math.atan2(dz, dx) });
          }
        }
      }
    }
    nearbyTrees.sort((a, b) => a.dist - b.dist);

    // Choose well-spaced tree anchors so cables fan naturally around the canopy
    const usedAngles: number[] = [];
    let anchorCount = 0;
    for (const tr of nearbyTrees) {
      if (anchorCount >= 8) break;
      const tooClose = usedAngles.some((ang) => {
        let diff = Math.abs(ang - tr.angle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        return diff < 0.48;
      });
      if (tooClose) continue;
      usedAngles.push(tr.angle);
      const rimR = Math.min(radius * 0.92, tr.dist * 0.86);
      const rx = Math.cos(tr.angle) * rimR;
      const rz = Math.sin(tr.angle) * rimR;
      const startY = groundHeightAt(x + rx, z + rz) - baseY + 0.42;
      const endX = tr.x - x;
      const endZ = tr.z - z;
      const endY = tr.y - baseY + 2.3 + (anchorCount % 3) * 0.55;
      const start = new THREE.Vector3(rx, startY, rz);
      const end = new THREE.Vector3(endX, endY, endZ);
      const mid = new THREE.Vector3(
        (start.x + end.x) * 0.5,
        Math.min(start.y, end.y) * 0.35 + (start.y + end.y) * 0.32 - 0.12,
        (start.z + end.z) * 0.5,
      );
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(10)), tetherMat));
      anchorCount++;
    }

    // Add gracefully draped radial anchor guy-lines for any uncovered sector (even on open river/lane)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + ((this.fxSeq * 0.37) % 1);
      const covered = usedAngles.some((ang) => {
        let diff = Math.abs(ang - a);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        return diff < 0.62;
      });
      if (covered) continue;
      const innerR = radius * 0.46;
      const outerR = radius * 1.07;
      const p0 = new THREE.Vector3(Math.cos(a) * innerR, 0.24, Math.sin(a) * innerR);
      const p2 = new THREE.Vector3(
        Math.cos(a) * outerR,
        groundHeightAt(x + Math.cos(a) * outerR, z + Math.sin(a) * outerR) - baseY + 0.72,
        Math.sin(a) * outerR,
      );
      const p1 = new THREE.Vector3(
        Math.cos(a) * ((innerR + outerR) * 0.5),
        Math.min(p0.y, p2.y) + 0.08,
        Math.sin(a) * ((innerR + outerR) * 0.5),
      );
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(8)), tetherMat));
    }

    g.position.set(x, baseY, z);
    g.scale.set(0.14, 0.25, 0.14);
    this.scene.add(g);

    // Crisp silk-spinning spawn VFX
    this.spawnBurst(x, baseY + 0.4, z, isRad ? 0xe0f2fe : 0xfce7f3, 18, 6.2);
    this.spawnRingFx(x, z, radius * 0.9, isRad ? 0xcbd5e1 : 0xfda4af, 0.48);

    const id = this.fxSeq++;
    this.webZones.push({
      id,
      ownerId: owner.id,
      team: owner.team as Team,
      x,
      z,
      radius,
      hpRegen: [6, 8, 11, 14][Math.min(3, lvl - 1)],
      speedMult: [1.3, 1.35, 1.4, 1.5][Math.min(3, lvl - 1)],
      mesh: g,
      age: 0,
      baseY,
      canopyMat,
      veilMesh,
      veilMat,
      rimMat,
      tetherMat,
      swayDir: id % 2 === 0 ? 1 : -1,
    });
  }

  private handleBloodstoneSuicide(p: Entity, slot: InventorySlot) {
    const ch = Math.max(0, slot.charges ?? 8);
    const healAmt = 500 + ch * 30;
    this.spawnShockwaveDome(p.x, p.z, 12, 0xef4444, 0.72);
    this.spawnBurst(p.x, p.y + 1.5, p.z, 0xdc2626, 20, 9);
    for (const ally of this.entities.values()) {
      if (!ally.alive || ally.team !== p.team || ally.kind !== 'hero' || ally.id === p.id) continue;
      if (Math.hypot(ally.x - p.x, ally.z - p.z) <= 20) {
        ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
        ally.mana = Math.min(ally.maxMana ?? 200, (ally.mana ?? 0) + Math.round(healAmt * 0.6));
        this.addFloat(ally.x, ally.y + 3.0, ally.z, `+${healAmt} ♥`, '#f87171', 14);
      }
    }
    slot.charges = Math.max(0, ch - Math.floor(ch / 3));
    // Deny self: no enemy kill credit, no gold bounty, no streak reward!
    p.alive = false;
    p.hp = 0;
    p.model.root.visible = false;
    p.deaths = (p.deaths ?? 0) + 1;
    const respawnMult = this.gameMode === 'turbo' ? 0.55 : this.gameMode === 'duel' ? 0.65 : 1;
    p.respawnTimer = Math.max(2, Math.min(28, 8 + (p.level ?? 1) * 1.6) * respawnMult - ch * 4);
    p.targetId = null;
    p.moveDest = null;
    p.attackMoveDest = null;
    p.lastDamagedByHeroId = null;
    p.assistHeroIds?.clear();
    this.recalcHeroStats(p);
    this.showAnnouncement(`${p.name} применил Pocket Suicide`, 'Союзники исцелены · враги без награды', p.team as Team, 2.8);
    this.emitSfx('impact', p.x, p.z, { intensity: 1.1 });
  }

  private isBackdoorProtected(ent: Entity): boolean {
    const isBdStruct = ent.kind === 'ancient' || ent.kind === 'barracks' || (ent.kind === 'tower' && (ent.tier ?? 1) >= 2);
    if (!isBdStruct || (ent.team !== 'radiant' && ent.team !== 'dire')) return false;
    const enemyTeam: Team = ent.team === 'radiant' ? 'dire' : 'radiant';
    if (this.countAlliedCreepsNear(ent.x, ent.z, enemyTeam, BACKDOOR_RADIUS) > 0) return false;
    return this.matchTime - (ent.lastEnemyCreepNearTime ?? -999) > BACKDOOR_GRACE_SEC;
  }

  private calcHeroNetWorth(h: Entity): number {
    let nw = h.gold ?? 0;
    for (const s of [...(h.inventory ?? []), ...(h.stash ?? [])]) {
      if (s) nw += ITEMS_BY_ID[s.itemId]?.cost ?? 0;
    }
    return nw;
  }

  private activateGlyphForTeam(team: Team, activator?: Entity) {
    if (this.glyphCooldownByTeam[team] > 0) return;
    this.glyphCooldownByTeam[team] = GLYPH_COOLDOWN;
    this.glyphActiveByTeam[team] = GLYPH_BUILDING_DURATION;
    for (const ent of this.entities.values()) {
      if (!ent.alive || ent.team !== team) continue;
      if (ent.kind === 'tower' || ent.kind === 'barracks' || ent.kind === 'ancient') {
        ent.fortifiedTimer = GLYPH_BUILDING_DURATION;
        this.spawnRingFx(ent.x, ent.z, Math.max(2.6, ent.radius * 1.45), 0xfde047, 1.0);
      } else if (ent.kind === 'creep') {
        ent.fortifiedTimer = GLYPH_CREEP_DURATION;
      }
    }
    this.showAnnouncement(
      team === 'radiant' ? 'УКРЕПЛЕНИЕ СИЛ СВЕТА!' : 'УКРЕПЛЕНИЕ СИЛ ТЬМЫ!',
      'Постройки неуязвимы 8с · крипы 4с',
      team,
      3.4,
    );
    voiceEngine.playAnnouncer('Укрепление построек активировано!', team);
    this.emitSfx('spell:holy', 0, 0, { global: true });
    this.emitHud();
  }

  public activateGlyph() {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'glyph' });
      return;
    }
    this.activateGlyphForTeam(p.team as Team, p);
  }

  private buybackForEntity(p: Entity, silent = false) {
    if (p.alive) return;
    if ((p.buybackCooldown ?? 0) > 0) return;
    const cost = calcBuybackCost(p.level ?? 1, this.matchTime, this.calcHeroNetWorth(p));
    if ((p.gold ?? 0) < cost) {
      if (!silent && p.isPlayer) this.addFloat(p.x, p.y + 3.2, p.z, `Нужно ${cost}g для выкупа`, '#f87171', 12);
      return;
    }
    p.gold = (p.gold ?? 0) - cost;
    p.buybackCooldown = BUYBACK_COOLDOWN;
    p.respawnTimer = 0.01;
    this.showAnnouncement(`${p.name} ВЫКУПИЛСЯ!`, `-${cost} золота · перезарядка 6 мин`, p.team as Team, 3.4);
    voiceEngine.playAnnouncer('Выкуп!', p.team as Team);
    this.emitSfx('horn', 0, 0, { global: true });
    this.emitHud();
  }

  public buyback() {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'buyback' });
      return;
    }
    this.buybackForEntity(p, false);
  }

  private swapInventorySlotsForEntity(p: Entity, from: number, to: number, silent = false) {
    if (!p.inventory || from < 0 || from > 5 || to < 0 || to > 5 || from === to) return;
    const tmp = p.inventory[from];
    p.inventory[from] = p.inventory[to];
    p.inventory[to] = tmp;
    this.syncLegacyItemsArray(p);
    if (!silent) this.emitHud();
  }

  public swapInventorySlots(from: number, to: number) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'swapInv', from, to });
      return;
    }
    this.swapInventorySlotsForEntity(p, from, to, false);
  }

  private moveStashToInventoryForEntity(p: Entity, stashSlot: number, invSlot?: number, silent = false) {
    if (!p.inventory || !p.stash || stashSlot < 0 || stashSlot > 5) return;
    if (p.isPlayer && this.gameMode !== 'demo' && !this.isNearShop(p)) {
      const cKey = this.keybinds.courierDeliver === 'Backquote' ? '`' : this.keybinds.courierDeliver.replace(/^Key|^Digit/, '');
      if (!silent) this.addFloat(p.x, p.y + 3.2, p.z, `Подойдите к лавке или вызовите курьера (${cKey})`, '#f87171', 12);
      return;
    }
    const targetIdx = invSlot !== undefined && invSlot >= 0 && invSlot <= 5 ? invSlot : p.inventory.findIndex((s) => s === null);
    if (targetIdx === -1) return;
    const tmp = p.inventory[targetIdx];
    p.inventory[targetIdx] = p.stash[stashSlot];
    p.stash[stashSlot] = tmp;
    this.tryAutoCombineInArray(p, p.inventory, 'inventory');
    this.tryAutoCombineInArray(p, p.stash, 'stash');
    this.syncLegacyItemsArray(p);
    this.recalcHeroStats(p);
    if (!silent) this.emitHud();
  }

  public moveStashToInventory(stashSlot: number, invSlot?: number) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'stashToInv', stashSlot, invSlot });
      return;
    }
    this.moveStashToInventoryForEntity(p, stashSlot, invSlot, false);
  }

  private moveInventoryToStashForEntity(p: Entity, invSlot: number, silent = false) {
    if (!p.inventory || !p.stash || invSlot < 0 || invSlot > 5) return;
    if (p.isPlayer && this.gameMode !== 'demo' && !this.isNearShop(p)) {
      if (!silent) this.addFloat(p.x, p.y + 3.2, p.z, 'Убрать в тайник можно только у лавки', '#f87171', 12);
      return;
    }
    const emptySt = p.stash.findIndex((s) => s === null);
    if (emptySt === -1) return;
    p.stash[emptySt] = p.inventory[invSlot];
    p.inventory[invSlot] = null;
    this.tryAutoCombineInArray(p, p.stash, 'stash');
    this.syncLegacyItemsArray(p);
    this.recalcHeroStats(p);
    if (!silent) this.emitHud();
  }

  public moveInventoryToStash(invSlot: number) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'invToStash', invSlot });
      return;
    }
    this.moveInventoryToStashForEntity(p, invSlot, false);
  }

  private createGroundItemMesh(itemId: string): THREE.Group {
    const def = ITEMS_BY_ID[itemId];
    const color = def?.color ? new THREE.Color(def.color).getHex() : 0xfacc15;
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.65, 0.75),
      new THREE.MeshLambertMaterial({ color: 0x5c3a21, flatShading: true }),
    );
    box.position.y = 0.35;
    g.add(box);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.45, flatShading: true }),
    );
    gem.position.y = 0.92;
    g.add(gem);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.88, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);
    return g;
  }

  private findGroundItemNear(wx: number, wz: number, radius: number) {
    let best: (typeof this.groundItems)[number] | null = null;
    let bestD = radius;
    for (const g of this.groundItems) {
      const d = Math.hypot(g.x - wx, g.z - wz);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    return best;
  }

  private dropItemForEntity(p: Entity, slotIdx: number, silent = false) {
    if (!p.inventory || slotIdx < 0 || slotIdx > 5) return;
    const slot = p.inventory[slotIdx];
    if (!slot) return;
    const def = ITEMS_BY_ID[slot.itemId];
    p.inventory[slotIdx] = null;
    const dropX = THREE.MathUtils.clamp(p.x + Math.sin(p.rotation) * 1.9 + (Math.random() - 0.5) * 0.5, -MAP_HALF + 2, MAP_HALF - 2);
    const dropZ = THREE.MathUtils.clamp(p.z + Math.cos(p.rotation) * 1.9 + (Math.random() - 0.5) * 0.5, -MAP_HALF + 2, MAP_HALF - 2);
    const mesh = this.createGroundItemMesh(slot.itemId);
    mesh.position.set(dropX, groundHeightAt(dropX, dropZ), dropZ);
    this.scene.add(mesh);
    this.groundItems.push({
      id: `gitem-${this.entitySeq++}`,
      item: { ...slot },
      x: dropX,
      z: dropZ,
      mesh,
      dropTime: this.matchTime,
    });
    this.syncLegacyItemsArray(p);
    this.recalcHeroStats(p);
    if (!silent && p.isPlayer) {
      this.addFloat(dropX, groundHeightAt(dropX, dropZ) + 2.2, dropZ, `Выложен: ${def?.name ?? slot.itemId}`, def?.color ?? '#fde047', 12);
      this.emitHud();
    }
  }

  public dropItem(slotIdx: number) {
    const p = this.getPlayer();
    if (!p || this.phase !== 'playing') return;
    if (this.onlineRole === 'guest') {
      this.netSendInput?.({ kind: 'dropItem', slot: slotIdx });
      return;
    }
    this.dropItemForEntity(p, slotIdx, false);
  }

  private pickupGroundItem(hero: Entity, g: (typeof this.groundItems)[number]): boolean {
    if (!hero.inventory) return false;
    const def = ITEMS_BY_ID[g.item.itemId];
    if (g.item.itemId === 'observer_ward' || g.item.itemId === 'sentry_ward' || g.item.itemId === 'tp_scroll') {
      const mIdx = hero.inventory.findIndex((s) => s && s.itemId === g.item.itemId);
      if (mIdx !== -1) {
        const invSlot = hero.inventory[mIdx]!;
        const cap = def?.maxCharges ?? (g.item.itemId === 'tp_scroll' ? 3 : 6);
        const room = cap - (invSlot.charges ?? 0);
        if (room > 0) {
          const add = Math.min(room, g.item.charges ?? 1);
          invSlot.charges = (invSlot.charges ?? 0) + add;
          g.item.charges = (g.item.charges ?? 1) - add;
          if (g.item.charges <= 0) {
            this.scene.remove(g.mesh);
            this.disposeTransientObj(g.mesh);
            this.groundItems = this.groundItems.filter((it) => it.id !== g.id);
            if (hero.isPlayer) {
              soundEngine.playCoin();
              this.addFloat(hero.x, hero.y + 3.0, hero.z, `Подобран: ${def?.name ?? g.item.itemId}`, def?.color ?? '#4ade80', 12);
              this.emitHud();
            }
            return true;
          }
        }
      }
    }
    // Check if picking up this item completes a zero-recipe combine even when inventory is full!
    const virtualArr: (InventorySlot | null)[] = hero.inventory.map((s) => (s ? { ...s } : null));
    const emptyIdx = virtualArr.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      virtualArr[emptyIdx] = { ...g.item };
    } else {
      virtualArr.push({ ...g.item });
    }
    const didCombine = this.tryAutoCombineInArray(hero, virtualArr, 'inventory');
    if (emptyIdx === -1 && !didCombine) {
      if (hero.isPlayer) this.addFloat(hero.x, hero.y + 3.0, hero.z, 'Инвентарь полон!', '#f87171', 12);
      return false;
    }
    for (let i = 0; i < 6; i++) hero.inventory[i] = virtualArr[i] ?? null;
    this.scene.remove(g.mesh);
    this.disposeTransientObj(g.mesh);
    this.groundItems = this.groundItems.filter((it) => it.id !== g.id);
    this.syncLegacyItemsArray(hero);
    this.recalcHeroStats(hero);
    if (hero.isPlayer) {
      soundEngine.playCoin();
      this.addFloat(hero.x, hero.y + 3.0, hero.z, `Подобран: ${def?.name ?? g.item.itemId}`, def?.color ?? '#4ade80', 12);
      this.emitHud();
    }
    return true;
  }

  private updateGroundItems(dt: number, elapsed: number) {
    if (this.groundItems.length === 0) return;
    const p = this.getPlayer();
    for (let i = this.groundItems.length - 1; i >= 0; i--) {
      const g = this.groundItems[i];
      const gy = groundHeightAt(g.x, g.z);
      g.mesh.position.y = gy + Math.sin(elapsed * 3.0 + i) * 0.08;
      if (g.mesh.children[1]) g.mesh.children[1].rotation.y += dt * 2.2;
      // Pick up only when the player explicitly right-clicked this item (moveDest aimed at g) and reached it
      if (
        p &&
        p.alive &&
        p.moveDest &&
        Math.hypot(p.moveDest.x - g.x, p.moveDest.z - g.z) < 1.2 &&
        Math.hypot(p.x - g.x, p.z - g.z) <= 3.2
      ) {
        if (this.pickupGroundItem(p, g)) {
          p.moveDest = null;
        }
      }
    }
  }

  public inspectUnitById(id: string) {
    const ent = this.entities.get(id);
    if (!ent || !ent.alive || (ent.cycloneTimer ?? 0) > 0) return;
    this.inspectedEntityId = ent.id;
    this.emitHud();
  }

  public clearInspectedUnit() {
    if (!this.inspectedEntityId) return;
    this.inspectedEntityId = null;
    this.emitHud();
  }

  private emitHud() {
    const p = this.getPlayer();
    const heroes = Array.from(this.entities.values())
      .filter((e) => e.kind === 'hero' && !e.isIllusion)
      .map((h) => ({
        id: h.id,
        classId: h.classId!,
        team: h.team as Team,
        name: h.name,
        isPlayer: Boolean(h.isPlayer),
        level: h.level ?? 1,
        hp: Math.round(h.hp),
        maxHp: h.maxHp,
        mana: Math.round(h.mana ?? 0),
        maxMana: h.maxMana ?? 100,
        kills: h.kills ?? 0,
        deaths: h.deaths ?? 0,
        assists: h.assists ?? 0,
        cs: h.cs ?? 0,
        gold: Math.floor(h.gold ?? 0),
        alive: h.alive,
        respawnTimer: Math.ceil(h.respawnTimer ?? 0),
        teamRole: h.teamRole,
        items: h.items ? [...h.items] : [null, null, null, null, null, null],
        killStreak: h.streak ?? 0,
        buybackCooldown: Math.ceil(h.buybackCooldown ?? 0),
        hasBuyback: (h.buybackCooldown ?? 0) <= 0 && (h.gold ?? 0) >= calcBuybackCost(h.level ?? 1, this.matchTime, this.calcHeroNetWorth(h)),
        smoked: (h.smokeTimer ?? 0) > 0,
      }));

    let radTowers = 0;
    let dirTowers = 0;
    let radBarracks = 0;
    let dirBarracks = 0;
    for (const e of this.entities.values()) {
      if (!e.alive) continue;
      if (e.kind === 'tower') {
        if (e.team === 'radiant') radTowers++;
        else dirTowers++;
      } else if (e.kind === 'barracks') {
        if (e.team === 'radiant') radBarracks++;
        else dirBarracks++;
      }
    }

    const activeHero = this.getActivePlayerHero() ?? p;
    const isControllingDouble = Boolean(activeHero?.isTempestDouble);
    const activeBuffs: { label: string; color: string; timeLeft: number; kind?: 'buff' | 'debuff' | 'passive' }[] = [];
    if (activeHero) {
      const b = activeHero;
      const pushBuff = (label: string, color: string, timeLeft: number) =>
        activeBuffs.push({ label, color, timeLeft: Math.max(1, Math.ceil(timeLeft)), kind: 'buff' });
      const pushDebuff = (label: string, color: string, timeLeft: number) =>
        activeBuffs.push({ label, color, timeLeft: Math.max(1, Math.ceil(timeLeft)), kind: 'debuff' });
      const pushPassive = (label: string, color: string) =>
        activeBuffs.push({ label, color, timeLeft: 0, kind: 'passive' });

      // 1) Active hero passives (automatically reflect every leveled passive skill)
      if (b.classId) {
        const cfg = HERO_CLASSES[b.classId];
        cfg.abilities.forEach((ab, idx) => {
          const lvl = b.abilityLevels?.[idx] ?? 0;
          if (!ab.isPassive || lvl <= 0) return;
          if (ab.id === 'necromastery') {
            pushPassive(`Души ×${b.sfSouls ?? 0}`, ab.color);
          } else {
            pushPassive(ab.name, ab.color);
          }
        });
      }
      if ((b.necroSadistTimer ?? 0) > 0 && (b.necroSadistRegen ?? 0) > 0) {
        pushBuff(`Sadist +${Math.round(b.necroSadistRegen!)}`, '#4ade80', b.necroSadistTimer!);
      }
      if (b.stormOverloadReady) {
        pushBuff('Overload', '#38bdf8', 1);
      }

      // 2) Active item passives & auras
      const invIds = new Set((b.inventory ?? []).filter((s): s is InventorySlot => Boolean(s)).map((s) => s.itemId));
      if (b.hasScepter) pushPassive('Scepter', '#60a5fa');
      if (b.hasSavinAura) pushPassive("Savin's Aura", '#fbbf24');
      if (invIds.has('radiance') && !b.radianceOff) pushPassive('Radiance', '#fbbf24');
      if (invIds.has('gem_of_true_sight')) pushPassive('True Sight', '#34d399');
      if (invIds.has('shivas_guard')) pushPassive('Shiva Aura', '#38bdf8');
      if (invIds.has('heart_of_tarrasque')) pushPassive('Heart', '#f43f5e');
      if (invIds.has('eye_of_skadi')) pushPassive('Skadi', '#7dd3fc');
      if (invIds.has('desolator')) pushPassive('Desolator', '#fb923c');
      if (invIds.has('octarine_core')) pushPassive('Octarine', '#a78bfa');
      if (invIds.has('mekansm')) pushPassive('Mekansm Aura', '#4ade80');
      if (invIds.has('drum_of_endurance')) pushPassive('Drums Aura', '#fde047');
      if (invIds.has('heavens_halberd')) pushPassive('Halberd', '#cbd5e1');
      if (invIds.has('mage_slayer')) pushPassive('Mage Slayer', '#22d3ee');
      if (invIds.has('witch_blade')) pushPassive('Witch Blade', '#34d399');
      if (b.armletActive) pushPassive('Armlet ON', '#ef4444');
      if (b.sabatonsActive) pushPassive('Sabatons ON', '#f43f5e');
      if (b.spikedActive) pushPassive(`Шипы ON (${Math.round(b.spikedCharge ?? 0)})`, '#fb7185');
      if (b.hasPathfinderAura) pushPassive('Trailblazer', '#10b981');
      if (invIds.has('witch_hammer')) pushPassive('Witchbreaker', '#34d399');
      if (invIds.has('cursed_crit')) pushPassive('Spellbane Edge', '#22d3ee');

      // 3) Timed positive buffs
      if ((b.smokeTimer ?? 0) > 0) pushBuff('Smoke', '#c4b5fd', b.smokeTimer!);
      if ((b.magicBreakerTimer ?? 0) > 0) pushBuff('BKB', '#fbbf24', b.magicBreakerTimer!);
      if ((b.etherealTimer ?? 0) > 0) pushBuff('Ghost', '#34d399', b.etherealTimer!);
      if ((b.ghostShroudTimer ?? 0) > 0) pushBuff('Ghost Shroud', '#86efac', b.ghostShroudTimer!);
      if ((b.sdCleanseTimer ?? 0) > 0) pushBuff('Cleanse', '#fda4af', b.sdCleanseTimer!);
      if ((b.spectralPathTimer ?? 0) > 0) pushBuff('Spectral Path', '#d8b4fe', b.spectralPathTimer!);
      if ((b.hasteTimer ?? 0) > 0) pushBuff('Haste', '#f87171', b.hasteTimer!);
      if ((b.damageBuffTimer ?? 0) > 0) pushBuff('Double Dmg', '#60a5fa', b.damageBuffTimer!);
      if ((b.regenBuffTimer ?? 0) > 0) pushBuff('Rune Regen', '#4ade80', b.regenBuffTimer!);
      if ((b.bottleRegenTimer ?? 0) > 0) pushBuff('Bottle', '#38bdf8', b.bottleRegenTimer!);
      if ((b.salveTimer ?? 0) > 0) pushBuff('Salve', '#22c55e', b.salveTimer!);
      if ((b.klyarikTimer ?? 0) > 0) pushBuff('Clarity', '#818cf8', b.klyarikTimer!);
      if ((b.tangoBuffTimer ?? 0) > 0) pushBuff('Tango', '#86efac', b.tangoBuffTimer!);
      if ((b.atkSpeedBuffTimer ?? 0) > 0) pushBuff('Wind Focus', '#6ee7b7', b.atkSpeedBuffTimer!);
      if ((b.soulEaterTimer ?? 0) > 0) pushBuff('Soul Eater', '#a78bfa', b.soulEaterTimer!);
      if ((b.guardianAngelTimer ?? 0) > 0) pushBuff('Guardian', '#fde047', b.guardianAngelTimer!);
      if ((b.momTimer ?? 0) > 0) pushBuff('Berserk', '#f87171', b.momTimer!);
      if ((b.satanicTimer ?? 0) > 0) pushBuff('Unholy Rage', '#ef4444', b.satanicTimer!);
      if ((b.staticChargeTimer ?? 0) > 0) pushBuff('Static', '#22d3ee', b.staticChargeTimer!);
      if ((b.blurTimer ?? 0) > 0) pushBuff('Blur', '#a855f7', b.blurTimer!);
      if ((b.precisionAuraTimer ?? 0) > 0) pushBuff('Precision', '#4ade80', b.precisionAuraTimer!);
      if ((b.focusFireTimer ?? 0) > 0) pushBuff('Focus Fire', '#34d399', b.focusFireTimer!);
      if ((b.phaseTimer ?? 0) > 0) pushBuff('Phase', '#c084fc', b.phaseTimer!);
      if ((b.armorBuffTimer ?? 0) > 0 && (b.armorBuff ?? 0) > 0) pushBuff(`+${b.armorBuff} ARM`, '#fbbf24', b.armorBuffTimer!);
      if ((b.hoodBarrierTimer ?? 0) > 0 && (b.hoodBarrier ?? 0) > 0) pushBuff(`Барьер ${Math.round(b.hoodBarrier!)}`, '#4ade80', b.hoodBarrierTimer!);
      if ((b.urnHealTimer ?? 0) > 0) pushBuff('Урна +HP', '#4ade80', b.urnHealTimer!);
      if ((b.bladeMailTimer ?? 0) > 0) pushBuff('Blade Mail', '#ef4444', b.bladeMailTimer!);
      if ((b.aetherKayaTimer ?? 0) > 0) pushBuff('Крит скиллов', '#a5b4fc', b.aetherKayaTimer!);
      if ((b.tpTimer ?? 0) > 0) pushBuff('Телепорт', '#38bdf8', b.tpTimer!);
      if ((b.rearmTimer ?? 0) > 0) pushBuff('Перезарядка', '#2dd4bf', b.rearmTimer!);
      if ((b.emberFlameGuardTimer ?? 0) > 0) pushBuff('Flame Guard', '#fb923c', b.emberFlameGuardTimer!);
      if ((b.broodHungerTimer ?? 0) > 0) pushBuff('Голод', '#f43f5e', b.broodHungerTimer!);
      if ((b.drumBuffTimer ?? 0) > 0) pushBuff('Барабаны', '#fde047', b.drumBuffTimer!);
      if ((b.solarBuffTimer ?? 0) > 0) pushBuff('Solar +', '#fbbf24', b.solarBuffTimer!);
      if ((b.solarBarrierTimer ?? 0) > 0 && (b.solarBarrier ?? 0) > 0) pushBuff(`Щит ${Math.round(b.solarBarrier!)}`, '#fde047', b.solarBarrierTimer!);
      if ((b.bloodlustTimer ?? 0) > 0) pushBuff('Bloodlust', '#fb923c', b.bloodlustTimer!);
      if ((b.stormMaskTimer ?? 0) > 0) pushBuff('Tempest Mask', '#38bdf8', b.stormMaskTimer!);
      if ((b.stormShieldTimer ?? 0) > 0 && (b.stormShield ?? 0) > 0) pushBuff(`Storm Shield ${Math.round(b.stormShield!)}`, '#7dd3fc', b.stormShieldTimer!);
      if ((b.wardenShieldTimer ?? 0) > 0 && (b.wardenShield ?? 0) > 0) pushBuff(`Bastion Shield ${Math.round(b.wardenShield!)}`, '#fde047', b.wardenShieldTimer!);
      if ((b.reaperFrenzyTimer ?? 0) > 0) pushBuff("Reaper's Frenzy", '#a3e635', b.reaperFrenzyTimer!);
      if ((b.huntersHornHealTimer ?? 0) > 0) pushBuff("Hunter's Horn", '#fbbf24', b.huntersHornHealTimer!);
      if ((b.darkUrnHealTimer ?? 0) > 0) pushBuff('Void Urn +HP', '#c084fc', b.darkUrnHealTimer!);
      if (b.vitalCycloneSelf && (b.cycloneTimer ?? 0) > 0) pushBuff('Zephyr ×4', '#38bdf8', b.cycloneTimer!);

      // 4) Negative debuffs
      if ((b.stunTimer ?? 0) > 0) pushDebuff('Оглушён', '#ef4444', b.stunTimer);
      if ((b.rootTimer ?? 0) > 0) pushDebuff('Корни', '#a3e635', b.rootTimer);
      if ((b.silencedTimer ?? 0) > 0) pushDebuff('Безмолвие', '#c084fc', b.silencedTimer!);
      if ((b.hexTimer ?? 0) > 0) pushDebuff('Хекс', '#f472b6', b.hexTimer!);
      if ((b.disarmTimer ?? 0) > 0) pushDebuff('Обезоружен', '#94a3b8', b.disarmTimer!);
      if ((b.blindTimer ?? 0) > 0) pushDebuff('Слепота', '#7dd3fc', b.blindTimer!);
      if ((b.fearTimer ?? 0) > 0) pushDebuff('Страх', '#fb7185', b.fearTimer!);
      if ((b.tranquilBreakTimer ?? 0) > 0) pushDebuff('Tranquil Break', '#94a3b8', b.tranquilBreakTimer!);
      if ((b.armorDebuffTimer ?? 0) > 0 && (b.armorDebuff ?? 0) > 0) pushDebuff(`-${b.armorDebuff} ARM`, '#fb923c', b.armorDebuffTimer!);
      if ((b.skadiTimer ?? 0) > 0) pushDebuff('Skadi', '#38bdf8', b.skadiTimer!);
      if ((b.shivaSlowTimer ?? 0) > 0) pushDebuff('Холод Шивы', '#38bdf8', b.shivaSlowTimer!);
      else if ((b.slowTimer ?? 0) > 0) pushDebuff('Замедление', '#60a5fa', b.slowTimer);
      if ((b.woundTimer ?? 0) > 0) pushDebuff('Рана -35%', '#fb7185', b.woundTimer!);
      if ((b.urnDmgTimer ?? 0) > 0) pushDebuff('Урна -HP', '#fb923c', b.urnDmgTimer!);
      if ((b.huntersHornTimer ?? 0) > 0) pushDebuff("Hunter's Mark", '#f59e0b', b.huntersHornTimer!);
      if ((b.darkUrnDmgTimer ?? 0) > 0) pushDebuff('Void Urn +15%', '#a855f7', b.darkUrnDmgTimer!);
      if ((b.magnetizeTimer ?? 0) > 0) pushDebuff('Magnetize', '#10b981', b.magnetizeTimer!);
      if ((b.nullifyTimer ?? 0) > 0) pushDebuff('Nullified', '#e879f9', b.nullifyTimer!);
      if ((b.witchPoisonTimer ?? 0) > 0) pushDebuff('Яд ведьмы', '#34d399', b.witchPoisonTimer!);
      if ((b.mageSlayerTimer ?? 0) > 0) pushDebuff('Mage Slayer', '#22d3ee', b.mageSlayerTimer!);
      if ((b.solarDebuffTimer ?? 0) > 0) pushDebuff('Solar -', '#fb923c', b.solarDebuffTimer!);
      if ((b.radianceBlindTimer ?? 0) > 0) pushDebuff('Ослеплён 15%', '#fbbf24', b.radianceBlindTimer!);
      if ((b.fluxTimer ?? 0) > 0) {
        pushDebuff(
          b.fluxMuted ? 'Flux (подавлен)' : b.fluxScepter ? 'Flux [Silence]' : 'Flux',
          b.fluxMuted ? '#94a3b8' : '#38bdf8',
          b.fluxTimer!,
        );
      }
      if ((b.sdDisruptTimer ?? 0) > 0) pushDebuff('Изгнание', '#c084fc', b.sdDisruptTimer!);
      if ((b.sdPoisonStacks ?? 0) > 0 && (b.sdPoisonTimer ?? 0) > 0) pushDebuff(`Яд ×${b.sdPoisonStacks}`, '#a855f7', b.sdPoisonTimer!);
      if ((b.sdPurgeTimer ?? 0) > 0) pushDebuff('Очищение', '#e879f9', b.sdPurgeTimer!);
    }

    const pCfg = p?.classId ? HERO_CLASSES[p.classId] : HERO_CLASSES[this.selectedClass];
    const heroLvl = p?.level ?? 1;
    const skillPts = isControllingDouble ? 0 : (p?.skillPoints ?? 0);
    const abilities = pCfg.abilities.map((ab, idx) => {
      const lvl = activeHero?.abilityLevels?.[idx] ?? 0;
      const cdLeft = activeHero?.abilityCooldowns?.[idx] ?? 0;
      const reqLvl = requiredHeroLevelForSkill(idx, lvl);
      const canLvl =
        !isControllingDouble &&
        Boolean(p) &&
        canLevelUpHeroSkill(heroLvl, idx, lvl, ab.maxLevel, skillPts);
      const isSpinWeb = ab.id === 'spin_web';
      const isFireRemnant = ab.id === 'fire_remnant';
      const isNecromastery = ab.id === 'necromastery';
      const hasCharges = isSpinWeb || isFireRemnant || isNecromastery;
      const maxCh = isSpinWeb
        ? this.maxWebChargesForLevel(lvl)
        : isFireRemnant
          ? (activeHero?.hasScepter ? 5 : 3)
          : isNecromastery
            ? (activeHero?.hasScepter ? 26 : 10 + lvl * 2)
            : undefined;
      const curCh = hasCharges && lvl > 0
        ? (isSpinWeb
            ? (activeHero?.webCharges ?? maxCh ?? 0)
            : isFireRemnant
              ? (activeHero?.emberRemnantCharges ?? maxCh ?? 0)
              : (activeHero?.sfSouls ?? 0))
        : undefined;
      const chCdTotal = isSpinWeb
        ? (activeHero?.webChargeCooldown ?? 20)
        : isFireRemnant
          ? 30 * (1 - (activeHero?.cooldownReduction ?? 0))
          : undefined;
      const chCdLeft = isSpinWeb
        ? (activeHero?.webChargeTimer ?? 0)
        : isFireRemnant
          ? (activeHero?.emberRemnantTimer ?? 0)
          : undefined;
      const displayManaCost =
        ab.id === 'ball_lightning' && activeHero
          ? Math.round(20 + (activeHero.maxMana ?? 0) * 0.04)
          : ab.manaCost;
      const pEnemyTeam: Team = (activeHero?.team === 'dire' ? 'radiant' : 'dire');
      const passiveActive = Boolean(
        lvl > 0 &&
          activeHero &&
          (ab.id === 'overload'
            ? Boolean(activeHero.stormOverloadReady)
            : ab.id === 'necromastery'
              ? (activeHero.sfSouls ?? 0) > 0
              : ab.id === 'presence_of_dark_lord'
                ? this.hasEnemyHeroNear(activeHero.x, activeHero.z, pEnemyTeam, 18.0)
                : ab.id === 'heartstopper_aura'
                  ? this.hasEnemyHeroNear(activeHero.x, activeHero.z, pEnemyTeam, 14.5)
                  : Boolean(ab.isPassive || ab.hasPassiveComponent)),
      );
      return {
        key: ab.key,
        id: ab.id,
        name: ab.name,
        description: ab.description,
        damageType: ab.damageType,
        level: lvl,
        maxLevel: ab.maxLevel,
        requiredHeroLevel: reqLvl,
        cooldownLeft: ab.isPassive ? 0 : cdLeft,
        cooldownTotal: ab.isPassive ? 0 : ab.id === 'insatiable_hunger' && activeHero?.hasScepter ? 40 : ab.cooldown,
        manaCost: ab.isPassive ? 0 : displayManaCost,
        canLevelUp: canLvl,
        canCast:
          !ab.isPassive &&
          Boolean(activeHero?.alive) &&
          lvl > 0 &&
          cdLeft <= 0 &&
          (!hasCharges || isNecromastery || (curCh ?? 0) > 0) &&
          (activeHero?.mana ?? 0) >= displayManaCost &&
          (activeHero?.silencedTimer ?? 0) <= 0 &&
          (activeHero?.hexTimer ?? 0) <= 0 &&
          (activeHero?.rearmTimer ?? 0) <= 0,
        color: ab.color,
        isPassive: Boolean(ab.isPassive),
        hasPassiveComponent: Boolean(ab.hasPassiveComponent),
        passiveActive,
        targetType: ab.targetType,
        range: ab.range,
        radius: ab.radius,
        baseDamage: ab.baseDamage,
        damagePerLevel: ab.damagePerLevel,
        piercesSpellImmunity: ab.piercesSpellImmunity,
        targetBuildings: ab.targetBuildings,
        ...(hasCharges && lvl > 0
          ? {
              charges: curCh,
              maxCharges: maxCh,
              chargeCooldownLeft: chCdLeft,
              chargeCooldownTotal: chCdTotal,
            }
          : {}),
      };
    });

    const pClassId = p?.classId ?? this.selectedClass;
    const scepterDesc = SCEPTER_UPGRADES[pClassId];
    const activeRemCount =
      pClassId === 'ember_spirit'
        ? (p?.emberRemnants ?? []).filter((r) => this.zones.some((z) => z.id === r.zoneId)).length
        : 0;
    const subAbilities: SubAbilityHudState[] = [];
    if (pClassId === 'ember_spirit') {
      subAbilities.push({
        key: 'D',
        id: 'activate_remnant',
        name: 'Рывок к копии',
        description: 'Полететь ко всем активным огненным копиям (урон по пути и взрыв).',
        cooldownLeft: p?.subCdD ?? 0,
        cooldownTotal: 1,
        manaCost: 0,
        canCast:
          Boolean(p?.alive) &&
          activeRemCount > 0 &&
          (p?.silencedTimer ?? 0) <= 0 &&
          (p?.hexTimer ?? 0) <= 0,
        color: '#fb923c',
        charges: activeRemCount,
        maxCharges: p?.hasScepter ? 5 : 3,
      });
    } else if (pClassId === 'spectre') {
      let hauntCount = 0;
      if (p) {
        for (const e of this.entities.values()) {
          if (e.alive && e.isIllusion && e.isHauntIllusion && e.ownerId === p.id) hauntCount++;
        }
      }
      subAbilities.push({
        key: 'D',
        id: 'reality',
        name: 'Reality (Реальность)',
        description: 'Меняет Спектру местами с ближайшей к курсору иллюзией от Haunt (R).',
        cooldownLeft: p?.subCdD ?? 0,
        cooldownTotal: 1,
        manaCost: 0,
        canCast:
          Boolean(p?.alive) &&
          hauntCount > 0 &&
          (p?.silencedTimer ?? 0) <= 0 &&
          (p?.hexTimer ?? 0) <= 0,
        color: '#d946ef',
        charges: hauntCount,
      });
    } else if (pClassId === 'shadow_fiend') {
      const qLvl = p?.abilityLevels?.[0] ?? 0;
      const qCd = 10 * (1 - (p?.cooldownReduction ?? 0));
      const canBase =
        Boolean(p?.alive) &&
        qLvl > 0 &&
        (p?.mana ?? 0) >= 75 &&
        (p?.silencedTimer ?? 0) <= 0 &&
        (p?.hexTimer ?? 0) <= 0;
      subAbilities.push({
        key: 'D',
        id: 'shadowraze_medium',
        name: 'Shadowraze (средн.)',
        description: 'Средняя область перед героем (W — уровень и стаки общие с Q).',
        cooldownLeft: p?.subCdD ?? 0,
        cooldownTotal: qCd,
        manaCost: 75,
        canCast: canBase && (p?.subCdD ?? 0) <= 0,
        color: '#f43f5e',
      });
      subAbilities.push({
        key: 'F',
        id: 'shadowraze_far',
        name: 'Shadowraze (дальн.)',
        description: 'Дальняя область перед героем (E — уровень и стаки общие с Q).',
        cooldownLeft: p?.subCdF ?? 0,
        cooldownTotal: qCd,
        manaCost: 75,
        canCast: canBase && (p?.subCdF ?? 0) <= 0,
        color: '#be123c',
      });
    } else if (pClassId === 'earth_spirit') {
      const ch = p?.stoneRemnantCharges ?? 6;
      const recharging = ch <= 0;
      subAbilities.push({
        key: 'D',
        id: 'stone_remnant',
        name: 'Stone Remnant',
        description: 'Ставит Каменный Остаток (макс. 6 зарядов, 1 заряд / 20с). Усиливает Q, W, E и R!',
        cooldownLeft: recharging ? (p?.stoneRemnantTimer ?? 0) : (p?.subCdD ?? 0),
        cooldownTotal: recharging ? 20 : 0.2,
        manaCost: 0,
        canCast: Boolean(p?.alive) && ch > 0 && (p?.silencedTimer ?? 0) <= 0 && (p?.hexTimer ?? 0) <= 0,
        color: '#34d399',
        charges: ch,
        maxCharges: 6,
      });
      if (p?.hasScepter) {
        subAbilities.push({
          key: 'F',
          id: 'enchant_remnant',
          name: 'Enchant Remnant',
          description: 'Scepter: превращает героя в Каменный Остаток на 3с (неуязвим, взрыв 250 маг. урона в рад. 7).',
          cooldownLeft: p?.subCdF ?? 0,
          cooldownTotal: 32,
          manaCost: 0,
          canCast: Boolean(p?.alive) && (p?.subCdF ?? 0) <= 0 && (p?.silencedTimer ?? 0) <= 0 && (p?.hexTimer ?? 0) <= 0,
          color: '#fde047',
        });
      }
    }

    const attrBonusLvl = p?.attributeBonusLevel ?? 0;
    const dayNightTimeLeft =
      this.matchTime < 0 ? DAY_NIGHT_DURATION : Math.max(0, DAY_NIGHT_DURATION - (this.matchTime % DAY_NIGHT_DURATION));
    const visionRange = this.isNight
      ? (p?.nightVision ?? pCfg.nightVision ?? DEFAULT_NIGHT_VISION)
      : (p?.dayVision ?? pCfg.dayVision ?? DEFAULT_DAY_VISION);

    const bbCost = p ? calcBuybackCost(heroLvl, this.matchTime, this.calcHeroNetWorth(p)) : 0;
    const bbCd = Math.ceil(p?.buybackCooldown ?? 0);

    const inspectedEnt = this.inspectedEntityId ? this.entities.get(this.inspectedEntityId) : undefined;
    const inspectedIsEnemy = Boolean(inspectedEnt && inspectedEnt.team !== 'neutral' && inspectedEnt.team !== p?.team);
    const inspectedUnit =
      inspectedEnt && inspectedEnt.alive && this.computeEntityVisibility(inspectedEnt, inspectedEnt.x, inspectedEnt.z)
        ? {
            id: inspectedEnt.id,
            kind: inspectedEnt.kind,
            team: inspectedEnt.team,
            isEnemy: inspectedIsEnemy,
            name: inspectedEnt.name,
            classId: inspectedEnt.classId,
            level: inspectedEnt.level,
            hp: Math.round(inspectedEnt.hp),
            maxHp: inspectedEnt.maxHp,
            mana: Math.round(inspectedEnt.mana ?? 0),
            maxMana: inspectedEnt.maxMana ?? 0,
            damage: Math.round(inspectedEnt.damage),
            armor: Number(inspectedEnt.armor.toFixed(1)),
            moveSpeed: Number(inspectedEnt.moveSpeed.toFixed(1)),
            str: inspectedIsEnemy ? undefined : inspectedEnt.str,
            agi: inspectedIsEnemy ? undefined : inspectedEnt.agi,
            int: inspectedIsEnemy ? undefined : inspectedEnt.int,
            hpRegen:
              !inspectedIsEnemy && inspectedEnt.hpRegen !== undefined
                ? Number(inspectedEnt.hpRegen.toFixed(1))
                : undefined,
            manaRegen:
              !inspectedIsEnemy && inspectedEnt.manaRegen !== undefined
                ? Number(inspectedEnt.manaRegen.toFixed(1))
                : undefined,
            kills: inspectedEnt.kills,
            deaths: inspectedEnt.deaths,
            assists: inspectedEnt.assists,
            cs: inspectedEnt.cs,
            gold: !inspectedIsEnemy && inspectedEnt.gold !== undefined ? Math.floor(inspectedEnt.gold) : undefined,
            inventory:
              inspectedEnt.kind === 'courier'
                ? inspectedEnt.courierItems
                  ? inspectedEnt.courierItems.map((s) => (s ? { ...s } : null))
                  : undefined
                : inspectedEnt.inventory
                  ? inspectedEnt.inventory.map((s) => (s ? { ...s } : null))
                  : undefined,
            abilities:
              !inspectedIsEnemy && inspectedEnt.classId
                ? HERO_CLASSES[inspectedEnt.classId].abilities.map((ab, i) => ({
                    key: ab.key,
                    name: ab.name,
                    level: inspectedEnt.abilityLevels?.[i] ?? 0,
                    maxLevel: ab.maxLevel,
                    cooldownLeft: Math.ceil(inspectedEnt.abilityCooldowns?.[i] ?? 0),
                    color: ab.color,
                  }))
                : undefined,
            backdoorProtected: this.isBackdoorProtected(inspectedEnt),
            fortified: (inspectedEnt.fortifiedTimer ?? 0) > 0,
            smoked: (inspectedEnt.smokeTimer ?? 0) > 0,
          }
        : null;

    const snapshot: HudSnapshot = {
      phase: this.phase,
      matchTime: this.matchTime,
      isNight: this.isNight,
      dayNightTimeLeft,
      nextRuneIn: this.matchTime < 0 ? Math.max(0, -this.matchTime) : Math.max(0, this.runeTimer),
      nextCreepWaveIn: this.matchTime < 0 ? Math.max(0, -this.matchTime) : Math.max(0, this.waveTimer),
      tomeStock: this.tomeStock,
      tomeRestockIn: this.tomeStock > 0 ? 0 : Math.max(0, Math.ceil(this.tomeNextRestockAt - this.matchTime)),
      radiantKills: this.radiantKills,
      direKills: this.direKills,
      radiantTowersLeft: radTowers,
      direTowersLeft: dirTowers,
      radiantBarracksLeft: radBarracks,
      direBarracksLeft: dirBarracks,
      keybinds: {
        abilities: { ...this.keybinds.abilities },
        items: [...this.keybinds.items] as [string, string, string, string, string, string],
        shop: this.keybinds.shop,
        glyph: this.keybinds.glyph,
        selectHero: this.keybinds.selectHero,
        selectAllUnits: this.keybinds.selectAllUnits,
        selectCourier: this.keybinds.selectCourier,
        courierDeliver: this.keybinds.courierDeliver,
        selectOtherUnits: this.keybinds.selectOtherUnits,
        controlGroups: [...this.keybinds.controlGroups] as [string, string, string, string, string, string, string, string, string],
        quickcastItems: { ...this.keybinds.quickcastItems },
      },
      player: {
        id: p?.id ?? '',
        classId: p?.classId ?? this.selectedClass,
        name: p?.name ?? pCfg.name,
        level: heroLvl,
        maxLevel: MAX_HERO_LEVEL,
        xp: Math.round(p?.xp ?? 0),
        xpNext: XP_TABLE[heroLvl] ?? 9999,
        skillPoints: skillPts,
        attributeBonusLevel: attrBonusLvl,
        canLevelAttributeBonus: Boolean(p) && skillPts > 0 && attrBonusLvl < MAX_ATTRIBUTE_BONUS_LEVEL,
        primaryAttribute: p?.primaryAttribute ?? pCfg.attribute,
        str: Math.round(p?.str ?? pCfg.baseStr),
        agi: Math.round(p?.agi ?? pCfg.baseAgi),
        int: Math.round(p?.int ?? pCfg.baseInt),
        visionRange,
        hp: Math.round(activeHero?.hp ?? pCfg.maxHp),
        maxHp: activeHero?.maxHp ?? pCfg.maxHp,
        hpRegen: Number((activeHero?.hpRegen ?? pCfg.hpRegen).toFixed(1)),
        mana: Math.round(activeHero?.mana ?? pCfg.maxMana),
        maxMana: activeHero?.maxMana ?? pCfg.maxMana,
        manaRegen: Number((activeHero?.manaRegen ?? pCfg.manaRegen).toFixed(1)),
        shield: Math.round(activeHero?.shield ?? 0),
        damage: Math.round(activeHero?.damage ?? pCfg.damage),
        armor: activeHero?.armor ?? pCfg.armor,
        moveSpeed: Number((activeHero?.moveSpeed ?? pCfg.moveSpeed).toFixed(1)),
        attackSpeedPct: Math.round(((HERO_CLASSES[p?.classId ?? this.selectedClass].attackCooldown / (activeHero?.attackCooldown ?? pCfg.attackCooldown)) * 100)),
        gold: Math.floor(p?.gold ?? 0),
        kills: p?.kills ?? 0,
        deaths: p?.deaths ?? 0,
        assists: p?.assists ?? 0,
        cs: p?.cs ?? 0,
        alive: activeHero?.alive ?? true,
        respawnTimer: Math.ceil(p?.respawnTimer ?? 0),
        items: activeHero?.items ? [...activeHero.items] : [null, null, null, null, null, null],
        inventory: activeHero?.inventory
          ? activeHero.inventory.map((s) => (s ? { ...s } : null))
          : [null, null, null, null, null, null],
        stash: p?.stash
          ? p.stash.map((s) => (s ? { ...s } : null))
          : [null, null, null, null, null, null],
        nearShop: this.isNearShop(p),
        buybackCost: bbCost,
        buybackCooldown: bbCd,
        canBuyback: Boolean(p && !p.alive && bbCd <= 0 && (p.gold ?? 0) >= bbCost),
        killStreak: p?.streak ?? 0,
        smokeTimer: Math.ceil(activeHero?.smokeTimer ?? 0),
        isTempestDouble: isControllingDouble,
        illusionTimeLeft: isControllingDouble ? Math.max(0, Math.ceil(activeHero?.illusionTimer ?? 0)) : undefined,
        pendingItemSlot: this.pendingItemSlot,
        pendingAbilityKey: this.pendingAbilityKey,
        abilities,
        subAbilities,
        hasScepter: Boolean(activeHero?.hasScepter),
        scepterUpgradeDesc: scepterDesc,
        activeBuffs,
        rearmTimer: activeHero?.rearmTimer ?? 0,
        tpTimer: activeHero?.tpTimer ?? 0,
        magicBreakerTimer: activeHero?.magicBreakerTimer ?? 0,
        etherealTimer: activeHero?.etherealTimer ?? 0,
        hexTimer: activeHero?.hexTimer ?? 0,
        blindTimer: activeHero?.blindTimer ?? 0,
        silencedTimer: activeHero?.silencedTimer ?? 0,
        soulEaterTimer: activeHero?.soulEaterTimer ?? 0,
      },
      glyph: {
        radiantCd: Math.max(0, Math.ceil(this.glyphCooldownByTeam.radiant)),
        radiantActive: Math.max(0, this.glyphActiveByTeam.radiant),
        direCd: Math.max(0, Math.ceil(this.glyphCooldownByTeam.dire)),
        direActive: Math.max(0, this.glyphActiveByTeam.dire),
      },
      inspectedUnit,
      courier: (() => {
        const cid = p ? this.courierByHero.get(p.id) : undefined;
        const c = cid ? this.entities.get(cid) : undefined;
        const resp = p ? Math.max(0, Math.ceil(this.courierRespawnByHero.get(p.id) ?? 0)) : 0;
        const items = c?.courierItems ? c.courierItems.map((s) => (s ? { ...s } : null)) : [null, null, null, null, null, null];
        return {
          id: c?.id,
          alive: Boolean(c && c.alive),
          selected: Boolean(c && c.alive && this.selectedUnitIds.has(c.id)),
          respawnTimer: resp,
          hp: c ? Math.round(c.hp) : 0,
          maxHp: COURIER_MAX_HP,
          state: !(c && c.alive) ? 'dead' : (c.courierState ?? 'idle'),
          burstCooldown: c ? Math.max(0, Math.ceil(c.courierBurstCooldown ?? 0)) : 0,
          burstActive: c ? Math.max(0, c.courierBurstTimer ?? 0) : 0,
          items,
          carryingCount: items.filter(Boolean).length,
        };
      })(),
      controlGroups: (() => {
        const all = this.getControllableUnits(p);
        const sel = all.filter((u) => this.selectedUnitIds.has(u.id));
        const groups = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
          const g = this.controlGroups[k];
          if (!g) return { key: k, count: 0, label: '', active: false };
          const live = all.filter((u) => g.ids.includes(u.id));
          const typeLabel =
            g.types.length === 1
              ? g.types[0] === 'hero'
                ? 'Герой'
                : g.types[0] === 'illusion'
                  ? 'Иллюзии'
                  : 'Пауки'
              : 'Отряд';
          const active =
            live.length > 0 &&
            sel.length === live.length &&
            live.every((u) => this.selectedUnitIds.has(u.id));
          return { key: k, count: live.length > 0 ? live.length : g.types.length, label: typeLabel, active };
        });
        return {
          selectedCount: sel.length || (p?.alive ? 1 : 0),
          selectedLabel:
            sel.length <= 1
              ? sel[0]?.kind === 'spiderling'
                ? sel[0]?.necroKind === 'warrior'
                  ? `Некр-Воин ${sel[0].necroLevel ?? 1}`
                  : sel[0]?.necroKind === 'archer'
                    ? `Некр-Лучник ${sel[0].necroLevel ?? 1}`
                    : sel[0]?.isTreant
                      ? 'Энт'
                      : 'Паучок'
                : sel[0]?.isTempestDouble
                  ? `Tempest Double (${Math.ceil(sel[0].illusionTimer ?? 0)}s)`
                  : sel[0]?.isIllusion
                    ? 'Иллюзия'
                    : 'Герой'
              : `Выбрано: ${sel.length}`,
          controlledUnits: all.map((u) => ({
            id: u.id,
            kind: (u.kind === 'spiderling' ? 'spiderling' : u.isIllusion ? 'illusion' : 'hero') as
              | 'hero'
              | 'illusion'
              | 'spiderling',
            label:
              u.kind === 'spiderling'
                ? u.necroKind === 'warrior'
                  ? `Некр-Воин ${u.necroLevel ?? 1}`
                  : u.necroKind === 'archer'
                    ? `Некр-Лучник ${u.necroLevel ?? 1}`
                    : u.isTreant
                      ? 'Энт'
                      : 'Паучок'
                : u.isTempestDouble
                  ? `Копия (${Math.ceil(u.illusionTimer ?? 0)}s)`
                  : u.isIllusion
                    ? 'Иллюзия'
                    : (p?.name ?? 'Герой'),
          })),
          groups,
        };
      })(),
      heroes,
      announcement: this.announcement ? { ...this.announcement } : null,
      voiceSubtitle: voiceEngine.getActiveSubtitle(),
      cameraLocked: this.camLocked,
      muted: soundEngine.isMuted(),
      gameMode: this.gameMode,
      winnerTeam: this.winnerTeam,
      demo:
        this.gameMode === 'demo'
          ? {
              freeSpells: this.demoFreeSpells,
              invulnerable: this.demoInvulnerable,
              enemyAiActive: this.demoEnemyAi,
              autoWaves: this.demoAutoWaves,
              dummyLastDmg: Math.round(this.demoDummyLastDmg),
              dummyTotalDmg: Math.round(this.demoDummyTotalDmg),
              dummyDps:
                this.demoDummyTotalDmg > 0
                  ? Math.round(
                      this.demoDummyTotalDmg /
                        Math.max(0.5, this.demoDummyLastHitTime - this.demoDummyDpsStart + 0.3),
                    )
                  : 0,
              spawnedCount: Array.from(this.entities.values()).filter((e) => e.isDemoSpawn).length,
            }
          : undefined,
      settings: { ...this.settings },
      fps: this.currentFps,
      webglError: this.webglError,
    };

    this.callbacks.onHudUpdate(snapshot);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this.pendingStartVoiceTimeout !== null) {
      clearTimeout(this.pendingStartVoiceTimeout);
      this.pendingStartVoiceTimeout = null;
    }
    voiceEngine.clear();
    this.unbindEvents();
    this.textures?.dispose();
    if (this.fogTexture) {
      this.fogTexture.dispose();
      this.fogTexture = null;
    }
    if (this.fogMesh) {
      this.fogMesh.geometry.dispose();
      (this.fogMesh.material as THREE.Material).dispose();
      this.fogMesh = null;
    }
    if (this.boxSelectEl) {
      this.boxSelectEl.remove();
      this.boxSelectEl = null;
    }
    for (const pm of this.particlePool) {
      this.scene.remove(pm);
      (pm.material as THREE.Material).dispose();
    }
    this.particlePool.length = 0;
    this.sharedSphereGeo.dispose();
    this.sharedBoxGeo.dispose();
    this.sharedDiamondGeo.dispose();
    this.sharedDomeGeo.dispose();
    this.sharedPillarGeo.dispose();
    this.renderer?.dispose();
  }
}

export { TEAM_COLORS };
