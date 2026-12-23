import {
  GameModeId,
  GamePhase,
  HeroClassId,
  InventorySlot,
  KillAnnouncement,
  LaneId,
  RuneType,
  Team,
} from './types';

export interface OnlineRoomPlayer {
  id: string;
  name: string;
  team: Team;
  heroId: HeroClassId;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
}

export interface OnlineChatMsg {
  id: string;
  senderName: string;
  team: Team | 'system';
  text: string;
  ts: number;
}

export interface OnlineRoomState {
  code: string;
  mode: GameModeId;
  hostId: string;
  phase: 'lobby' | 'playing';
  players: OnlineRoomPlayer[];
  chat: OnlineChatMsg[];
}

export type OnlineInputAction =
  | { kind: 'move'; x: number; z: number }
  | { kind: 'attack'; targetId: string }
  | { kind: 'attackMove'; x: number; z: number }
  | { kind: 'stop' }
  | { kind: 'cast'; idx: number; x: number; z: number; casterId?: string }
  | { kind: 'castSub'; key: 'D' | 'F'; x: number; z: number }
  | { kind: 'levelUpAbility'; idx: number }
  | { kind: 'levelUpAttr' }
  | { kind: 'buy'; itemId: string }
  | { kind: 'sell'; slot: number }
  | { kind: 'useItem'; slot: number; x?: number; z?: number; self?: boolean; casterId?: string }
  | { kind: 'courierDeliver' }
  | { kind: 'courierReturn' }
  | { kind: 'courierBurst' }
  | { kind: 'sellStash'; slot: number }
  | { kind: 'swapInv'; from: number; to: number }
  | { kind: 'stashToInv'; stashSlot: number; invSlot?: number }
  | { kind: 'invToStash'; invSlot: number }
  | { kind: 'dropItem'; slot: number }
  | { kind: 'buyback' }
  | { kind: 'glyph' };

export interface OnlineFxEvent {
  t: 'ring' | 'burst' | 'beam' | 'thickBeam';
  x: number;
  y: number;
  z: number;
  x2?: number;
  y2?: number;
  z2?: number;
  r?: number;
  color: number;
  dur?: number;
  cnt?: number;
  spd?: number;
}

export type OnlineSfxKind =
  | 'melee'
  | 'bow'
  | 'magic'
  | 'spell:holy'
  | 'spell:frost'
  | 'spell:lightning'
  | 'spell:dash'
  | 'spell:ult'
  | 'spell:arrow'
  | 'impact'
  | 'coin'
  | 'levelUp'
  | 'horn'
  | 'treeChop'
  | 'heroKill'
  | 'towerShot'
  | 'error'
  | 'scepter'
  | 'manta'
  | 'skadi'
  | 'laserBounce'
  | 'remnant'
  | 'stormZip'
  | 'shiva'
  | 'abyssal'
  | 'microStun'
  | 'ward';

export interface OnlineSfxEvent {
  k: OnlineSfxKind;
  x: number;
  z: number;
  to?: string;
  i?: number;
}

export interface OnlineRuneSnap {
  id: string;
  type: RuneType;
  spotIdx: number;
  x: number;
  z: number;
}

export interface OnlineFloatSnap {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  size: number;
}

export interface OnlineEntitySnap {
  id: string;
  kind: 'hero' | 'creep' | 'neutral' | 'tower' | 'barracks' | 'ancient' | 'ward' | 'courier' | 'spiderling';
  team: Team | 'neutral';
  name?: string;
  classId?: HeroClassId;
  role?: 'melee' | 'ranged' | 'siege';
  tier?: number;
  lane?: LaneId;
  campId?: string;
  barracksKind?: 'melee' | 'ranged';
  wardKind?: 'observer' | 'sentry';
  wardTimer?: number;
  x: number;
  y?: number;
  z: number;
  r: number;
  hp: number;
  maxHp: number;
  mana?: number;
  maxMana?: number;
  alive: boolean;
  lvl?: number;
  gold?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  cs?: number;
  xp?: number;
  respawn?: number;
  skillPts?: number;
  abLvl?: [number, number, number, number];
  abCd?: [number, number, number, number];
  attrLvl?: number;
  shield?: number;
  stun?: number;
  root?: number;
  hex?: number;
  blind?: number;
  sil?: number;
  rearm?: number;
  tp?: number;
  bkb?: number;
  eth?: number;
  soul?: number;
  haste?: number;
  dd?: number;
  regen?: number;
  bottle?: number;
  salve?: number;
  klyarik?: number;
  tango?: number;
  atkSpd?: number;
  ga?: number;
  mom?: number;
  sat?: number;
  stat?: number;
  blur?: number;
  prec?: number;
  ff?: number;
  disarm?: number;
  armDeb?: number;
  armDebT?: number;
  walk?: number;
  atk?: number;
  inv?: (InventorySlot | null)[];
  dmg?: number;
  arm?: number;
  spd?: number;
  atkCd?: number;
  str?: number;
  agi?: number;
  int?: number;
  hpRegen?: number;
  mpRegen?: number;
  isMoving?: boolean;
  isIllusion?: boolean;
  isTempestDouble?: boolean;
  ownerId?: string;
  illTint?: number;
  modelScale?: number;
  castT?: number;
  castMax?: number;
  castAb?: string;
  smoked?: boolean;
  fortified?: boolean;
  bdProt?: boolean;
  streak?: number;
  bbCd?: number;
}

export interface OnlineSnapshot {
  matchTime: number;
  waveTimer: number;
  runeTimer: number;
  tomeStock?: number;
  tomeRestockIn?: number;
  isNight: boolean;
  phase: GamePhase;
  winnerTeam?: Team | null;
  radiantKills: number;
  direKills: number;
  radiantGlyphCd?: number;
  radiantGlyphActive?: number;
  direGlyphCd?: number;
  direGlyphActive?: number;
  announcement: KillAnnouncement | null;
  roshanPitIndex?: number;
  entities: OnlineEntitySnap[];
  isFull?: boolean;
  removed?: string[];
  runes?: OnlineRuneSnap[];
  floats?: OnlineFloatSnap[];
  fx?: OnlineFxEvent[];
  sfx?: OnlineSfxEvent[];
}

export type ServerToClientMsg =
  | { type: 'room:joined'; playerId: string; code: string; state: OnlineRoomState; rejoin?: boolean }
  | { type: 'room:state'; state: OnlineRoomState }
  | {
      type: 'room:started';
      code: string;
      mode: GameModeId;
      players: OnlineRoomPlayer[];
      hostId: string;
      rejoin?: boolean;
    }
  | { type: 'room:returned_lobby'; state: OnlineRoomState }
  | { type: 'room:error'; message: string; fatal?: boolean }
  | { type: 'room:left' }
  | { type: 'match:input'; fromId: string; action: OnlineInputAction }
  | { type: 'match:state'; snapshot: OnlineSnapshot }
  | { type: 'match:resync' }
  | { type: 'net:pong'; ts: number };

export type ClientToServerMsg =
  | { type: 'room:create'; name: string; heroId: HeroClassId; mode: GameModeId; token: string }
  | { type: 'room:join'; code: string; name: string; heroId: HeroClassId; token: string }
  | { type: 'room:update_self'; name?: string; heroId?: HeroClassId; ready?: boolean; team?: Team }
  | { type: 'room:set_mode'; mode: GameModeId }
  | { type: 'room:chat'; text: string }
  | { type: 'room:start' }
  | { type: 'room:return_lobby' }
  | { type: 'room:leave' }
  | { type: 'match:input'; action: OnlineInputAction }
  | { type: 'match:state'; snapshot: OnlineSnapshot }
  | { type: 'match:resync' }
  | { type: 'net:ping'; ts: number };
