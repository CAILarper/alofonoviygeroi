import 'dotenv/config';
import express from 'express';
import http from 'http';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import type { GameModeId, HeroClassId, Team } from './src/game/types';
import type {
  ClientToServerMsg,
  OnlineChatMsg,
  OnlineRoomPlayer,
  OnlineRoomState,
  ServerToClientMsg,
} from './src/game/netTypes';

type VoiceProfileId =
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
  | 'earth_spirit'
  | 'announcer';

interface VoiceStudioProfile {
  voice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style: string;
}

const VOICE_STUDIO_PROFILES: Record<VoiceProfileId, VoiceStudioProfile> = {
  paladin: {
    voice: 'Fenrir',
    style: 'Noble, heroic, resonant medieval paladin warrior speaking Russian with honor and warmth',
  },
  berserker: {
    voice: 'Charon',
    style: 'Fierce, booming, gritty berserker warlord delivering Russian battle cries with raw fury',
  },
  chaos_knight: {
    voice: 'Charon',
    style: 'Dark, ominous, thundering mounted chaos knight speaking Russian with apocalyptic warlord authority',
  },
  tiny: {
    voice: 'Fenrir',
    style: 'Deep, rumbling, friendly yet massive living stone giant speaking Russian slowly with heavy rocky resonance',
  },
  assassin: {
    voice: 'Kore',
    style: 'Cold, sleek, shadowy assassin speaking Russian sharply, quietly, and dangerously',
  },
  ranger: {
    voice: 'Zephyr',
    style: 'Agile, crisp, confident archer huntress speaking Russian with bright focus and determination',
  },
  naga_siren: {
    voice: 'Zephyr',
    style: 'Melodic, commanding, oceanic sea siren warrior queen speaking Russian with graceful power',
  },
  broodmother: {
    voice: 'Kore',
    style: 'Sinister, silky, menacing giant spider queen speaking Russian darkly with predatory maternal warmth',
  },
  mage: {
    voice: 'Puck',
    style: 'Calm, articulate, arcane archmage speaking Russian with mystical poise and authority',
  },
  engineer: {
    voice: 'Puck',
    style: 'Quick-witted, energetic clockwork goblin-style engineer inventor speaking Russian with crisp excitement and precision',
  },
  titan: {
    voice: 'Charon',
    style: 'Colossal, ancient stone colossus speaking Russian slowly with seismic weight and unstoppable authority',
  },
  viper: {
    voice: 'Kore',
    style: 'Hissing, venomous, ruthless viper hunter speaking Russian with sharp menace and lethal poise',
  },
  chronomancer: {
    voice: 'Zephyr',
    style: 'Mysterious, calm oracle of time speaking Russian with resonant cosmic clarity',
  },
  furion: {
    voice: 'Fenrir',
    style: 'Ancient, wise, booming forest guardian prophet speaking Russian with natural calm authority',
  },
  storm_spirit: {
    voice: 'Puck',
    style: 'Boisterous, jolly, electrified celestial storm spirit speaking Russian cheerfully with booming flair',
  },
  ember_spirit: {
    voice: 'Charon',
    style: 'Stoic, disciplined, blazing martial master speaking Russian calmly with fiery wisdom',
  },
  shadow_fiend: {
    voice: 'Charon',
    style: 'Deep, sinister, reverberating abyssal shadow demon collector of souls speaking Russian menacingly',
  },
  ogre_magi: {
    voice: 'Fenrir',
    style: 'Goofy, booming, cheerful two-headed ogre magi warlock speaking Russian with playful lucky enthusiasm',
  },
  arc_warden: {
    voice: 'Puck',
    style: 'Ancient, cosmic, resonant fractured celestial intelligence speaking Russian calmly and mysteriously',
  },
  necrophos: {
    voice: 'Charon',
    style: 'Sinister, raspy, plague-ridden undead pope sorcerer speaking Russian darkly with grim amusement',
  },
  earth_spirit: {
    voice: 'Fenrir',
    style: 'Wise, calm, resonant jade stone martial spirit speaking Russian with steady earthy gravitas',
  },
  announcer: {
    voice: 'Fenrir',
    style: 'Epic, booming MOBA arena announcer speaking Russian with dramatic tournament gravitas',
  },
};

const VALID_PROFILES = new Set<string>(Object.keys(VOICE_STUDIO_PROFILES));
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const MAX_TEXT_LENGTH = 220;
const MAX_CACHE_ENTRIES = 180;

// Dedicated module-scope audio client using v1beta as required by Gemini 3.8 TTS.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const audioCache = new Map<string, Buffer>();
const inflightRequests = new Map<string, Promise<Buffer>>();
let ttsCooldownUntil = 0;
let lastTtsCooldownWarnAt = 0;

function isRateLimitError(status: number, message: string): boolean {
  return (
    status === 429 ||
    /rate limit|quota|resource_exhausted|too many requests/i.test(message)
  );
}

function parseRetryAfterSeconds(message: string): number {
  const match = message.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i);
  if (match && (match[1] || match[2] || match[3])) {
    const hours = Number(match[1] ?? 0);
    const mins = Number(match[2] ?? 0);
    const secs = Number(match[3] ?? 0);
    const total = Math.ceil(hours * 3600 + mins * 60 + secs);
    if (total > 0) {
      return Math.min(24 * 3600, Math.max(60, total));
    }
  }
  return 1800; // Default 30m cooldown on unparsed rate-limit errors
}

function setCachedAudio(key: string, buffer: Buffer) {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey !== undefined) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, buffer);
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const e = err as { status?: number; statusCode?: number; code?: number };
    const candidate = e.status ?? e.statusCode ?? e.code;
    if (typeof candidate === 'number' && candidate >= 400 && candidate < 600) {
      return candidate;
    }
  }
  return 500;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return 'Не удалось синтезировать озвучку.';
}

async function synthesizeSpeech(text: string, profileId: VoiceProfileId): Promise<Buffer> {
  const key = `${profileId}:${text}`;
  const cached = audioCache.get(key);
  if (cached) {
    // Refresh insertion order for simple LRU behavior
    audioCache.delete(key);
    audioCache.set(key, cached);
    return cached;
  }

  const inflight = inflightRequests.get(key);
  if (inflight) {
    return inflight;
  }

  const profile = VOICE_STUDIO_PROFILES[profileId];
  const task = (async () => {
    const interaction = await audioAi.interactions.create({
      model: TTS_MODEL,
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: profile.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'ru-RU',
            voice: profile.voice,
          },
        ],
      },
      store: false,
    });

    const base64Audio = interaction.output_audio?.data;
    if (!base64Audio) {
      throw new Error('Сервис озвучки вернул пустой аудиоответ.');
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    setCachedAudio(key, wavBuffer);
    return wavBuffer;
  })();

  inflightRequests.set(key, task);
  try {
    return await task;
  } finally {
    inflightRequests.delete(key);
  }
}

// === Online Multiplayer Room Server (WebSocket on /ws) ===
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_MODES = new Set<GameModeId>(['classic', 'turbo', 'allmid', 'duel']);
const VALID_HEROES = new Set<HeroClassId>([
  'paladin',
  'berserker',
  'titan',
  'chaos_knight',
  'tiny',
  'assassin',
  'ranger',
  'viper',
  'naga_siren',
  'broodmother',
  'mage',
  'engineer',
  'chronomancer',
  'furion',
  'storm_spirit',
  'ember_spirit',
  'shadow_fiend',
  'ogre_magi',
  'arc_warden',
  'necrophos',
  'earth_spirit',
]);

interface NetworkEndpointInfo {
  address: string;
  iface: string;
  kind: 'radmin' | 'lan' | 'other';
  url: string;
}

function getNetworkEndpoints(port: number): NetworkEndpointInfo[] {
  const nets = os.networkInterfaces();
  const seen = new Set<string>();
  const list: NetworkEndpointInfo[] = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (String(net.family) !== 'IPv4' || net.internal) continue;
      if (seen.has(net.address)) continue;
      seen.add(net.address);
      const isRadmin = /radmin/i.test(name) || net.address.startsWith('26.');
      const isLan =
        net.address.startsWith('192.168.') ||
        net.address.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(net.address);
      list.push({
        address: net.address,
        iface: name,
        kind: isRadmin ? 'radmin' : isLan ? 'lan' : 'other',
        url: `http://${net.address}:${port}`,
      });
    }
  }
  const rank = (e: NetworkEndpointInfo) => (e.kind === 'radmin' ? 0 : e.kind === 'lan' ? 1 : 2);
  list.sort((a, b) => rank(a) - rank(b));
  return list;
}

interface ServerPlayer {
  id: string;
  token: string;
  name: string;
  team: Team;
  heroId: HeroClassId;
  ready: boolean;
  connected: boolean;
  ws: WebSocket | null;
}

interface ServerRoom {
  code: string;
  mode: GameModeId;
  hostId: string;
  phase: 'lobby' | 'playing';
  players: ServerPlayer[];
  chat: OnlineChatMsg[];
  updatedAt: number;
}

const rooms = new Map<string, ServerRoom>();
let playerSeq = 1;
let chatSeq = 1;

function generateRoomCode(): string {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned || fallback;
}

function sanitizeHero(raw: unknown): HeroClassId {
  return typeof raw === 'string' && VALID_HEROES.has(raw as HeroClassId)
    ? (raw as HeroClassId)
    : 'paladin';
}

function sanitizeMode(raw: unknown): GameModeId {
  return typeof raw === 'string' && VALID_MODES.has(raw as GameModeId)
    ? (raw as GameModeId)
    : 'classic';
}

function serializeRoom(room: ServerRoom): OnlineRoomState {
  const players: OnlineRoomPlayer[] = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    team: p.team,
    heroId: p.heroId,
    ready: p.ready,
    connected: p.connected,
    isHost: p.id === room.hostId,
  }));
  return {
    code: room.code,
    mode: room.mode,
    hostId: room.hostId,
    phase: room.phase,
    players,
    chat: room.chat.slice(-30),
  };
}

function sendRaw(ws: WebSocket | null, raw: string, maxBufferedBytes = 0) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    if (maxBufferedBytes > 0 && ws.bufferedAmount > maxBufferedBytes) return;
    ws.send(raw);
  }
}

function sendJson(ws: WebSocket | null, payload: ServerToClientMsg) {
  sendRaw(ws, JSON.stringify(payload));
}

function broadcastRoom(
  room: ServerRoom,
  payload: ServerToClientMsg,
  excludeId?: string,
  maxBufferedBytes = 0,
) {
  const raw = JSON.stringify(payload);
  for (const p of room.players) {
    if (excludeId && p.id === excludeId) continue;
    sendRaw(p.ws, raw, maxBufferedBytes);
  }
}

function pushSystemMsg(room: ServerRoom, text: string) {
  room.chat.push({
    id: `sys-${chatSeq++}`,
    senderName: 'Система',
    team: 'system',
    text,
    ts: Date.now(),
  });
  if (room.chat.length > 40) room.chat.splice(0, room.chat.length - 40);
}

function pickBalancedTeam(room: ServerRoom): Team {
  const rad = room.players.filter((p) => p.team === 'radiant').length;
  const dir = room.players.filter((p) => p.team === 'dire').length;
  // First guest always goes Dire so 1v1 / 2-player matches work right away!
  if (dir < rad) return 'dire';
  return 'radiant';
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isValidInputAction(raw: unknown): boolean {
  if (typeof raw !== 'object' || raw === null) return false;
  const a = raw as Record<string, unknown>;
  switch (a.kind) {
    case 'move':
    case 'attackMove':
      return isFiniteNum(a.x) && isFiniteNum(a.z);
    case 'attack':
      return typeof a.targetId === 'string' && a.targetId.length > 0 && a.targetId.length <= 80;
    case 'stop':
    case 'levelUpAttr':
    case 'courierDeliver':
    case 'courierReturn':
    case 'courierBurst':
    case 'buyback':
    case 'glyph':
      return true;
    case 'cast':
      return (
        typeof a.idx === 'number' &&
        Number.isInteger(a.idx) &&
        a.idx >= 0 &&
        a.idx <= 3 &&
        isFiniteNum(a.x) &&
        isFiniteNum(a.z)
      );
    case 'castSub':
      return (a.key === 'D' || a.key === 'F') && isFiniteNum(a.x) && isFiniteNum(a.z);
    case 'levelUpAbility':
      return typeof a.idx === 'number' && Number.isInteger(a.idx) && a.idx >= 0 && a.idx <= 3;
    case 'buy':
      return typeof a.itemId === 'string' && a.itemId.length > 0 && a.itemId.length <= 48;
    case 'sell':
    case 'sellStash':
    case 'invToStash':
      return typeof a.slot === 'number' && Number.isInteger(a.slot) && a.slot >= 0 && a.slot <= 5 ||
        (a.kind === 'invToStash' && typeof a.invSlot === 'number' && Number.isInteger(a.invSlot) && a.invSlot >= 0 && a.invSlot <= 5);
    case 'swapInv':
      return (
        typeof a.from === 'number' && Number.isInteger(a.from) && a.from >= 0 && a.from <= 5 &&
        typeof a.to === 'number' && Number.isInteger(a.to) && a.to >= 0 && a.to <= 5
      );
    case 'stashToInv':
      return (
        typeof a.stashSlot === 'number' && Number.isInteger(a.stashSlot) && a.stashSlot >= 0 && a.stashSlot <= 5 &&
        (a.invSlot === undefined || (typeof a.invSlot === 'number' && Number.isInteger(a.invSlot) && a.invSlot >= 0 && a.invSlot <= 5))
      );
    case 'useItem':
      return (
        typeof a.slot === 'number' &&
        Number.isInteger(a.slot) &&
        a.slot >= 0 &&
        a.slot <= 5 &&
        (a.x === undefined || isFiniteNum(a.x)) &&
        (a.z === undefined || isFiniteNum(a.z))
      );
    default:
      return false;
  }
}

function detachPlayerFromRoom(ws: WebSocket, room: ServerRoom, player: ServerPlayer, explicitLeave: boolean) {
  // Prevent a stale replaced socket's close event from kicking the newly reconnected socket offline
  if (!explicitLeave && player.ws !== ws) {
    return;
  }

  room.updatedAt = Date.now();
  if (explicitLeave) {
    room.players = room.players.filter((p) => p.id !== player.id);
    pushSystemMsg(room, `${player.name} покинул комнату`);
    sendJson(ws, { type: 'room:left' });
  } else {
    player.connected = false;
    player.ws = null;
    pushSystemMsg(room, `${player.name} временно отключился`);
  }

  const connectedPlayers = room.players.filter((p) => p.connected);
  if (connectedPlayers.length === 0) {
    if (explicitLeave || room.players.length === 0) {
      rooms.delete(room.code);
    }
    return;
  }

  if (room.hostId === player.id) {
    room.hostId = connectedPlayers[0].id;
    pushSystemMsg(room, `${connectedPlayers[0].name} теперь хост комнаты`);
  }

  broadcastRoom(room, { type: 'room:state', state: serializeRoom(room) });
}

function normalizeTeamsForStart(room: ServerRoom) {
  if (room.mode === 'duel') {
    const active = room.players.filter((p) => p.connected);
    if (active.length >= 2) {
      const rad = active.filter((p) => p.team === 'radiant');
      const dir = active.filter((p) => p.team === 'dire');
      if (rad.length === 0) {
        dir[0].team = 'radiant';
      } else if (dir.length === 0) {
        rad[rad.length - 1].team = 'dire';
      }
    }
    return;
  }
  const rad = room.players.filter((p) => p.team === 'radiant');
  const dir = room.players.filter((p) => p.team === 'dire');
  while (rad.length > 5 && dir.length < 5) {
    const moved = rad.pop()!;
    moved.team = 'dire';
    dir.push(moved);
  }
  while (dir.length > 5 && rad.length < 5) {
    const moved = dir.pop()!;
    moved.team = 'radiant';
    rad.push(moved);
  }
}

// Cleanup abandoned rooms periodically
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.players.some((p) => p.connected);
    if (!anyConnected && now - room.updatedAt > 5 * 60_000) {
      rooms.delete(code);
    } else if (now - room.updatedAt > 60 * 60_000) {
      rooms.delete(code);
    }
  }
}, 60_000).unref();

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .map((room) => {
        const connectedPlayers = room.players.filter((p) => p.connected);
        const host = room.players.find((p) => p.id === room.hostId);
        return {
          code: room.code,
          hostName: host?.name ?? 'Хост',
          mode: room.mode,
          phase: room.phase,
          playerCount: connectedPlayers.length,
          maxPlayers: room.mode === 'duel' ? 2 : 10,
        };
      })
      .filter((r) => r.playerCount > 0)
      .sort((a, b) => (a.phase === 'lobby' ? 0 : 1) - (b.phase === 'lobby' ? 0 : 1));
    res.json({ rooms: list });
  });

  app.get('/api/server-info', (_req, res) => {
    const port = Number(process.env.PORT) || 3000;
    const interfaces = getNetworkEndpoints(port);
    const radmin = interfaces.find((i) => i.kind === 'radmin') ?? null;
    res.json({
      port,
      localUrl: `http://localhost:${port}`,
      localIps: interfaces.map((i) => i.address),
      lanUrls: interfaces.map((i) => i.url),
      radminUrl: radmin ? radmin.url : null,
      interfaces,
    });
  });

  app.get('/api/rooms/:code', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const code = String(req.params.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ exists: false });
      return;
    }
    res.json({
      exists: true,
      code: room.code,
      mode: room.mode,
      phase: room.phase,
      playerCount: room.players.filter((p) => p.connected).length,
    });
  });

  app.post('/api/tts', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Сервис озвучки не настроен: отсутствует GEMINI_API_KEY в Settings > Secrets.',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const rawProfile = typeof req.body?.profile === 'string' ? req.body.profile.trim() : 'announcer';

    if (!rawText) {
      res.status(400).json({ error: 'Пустой текст для озвучки.' });
      return;
    }
    if (rawText.length > MAX_TEXT_LENGTH) {
      res.status(400).json({ error: `Текст слишком длинный (максимум ${MAX_TEXT_LENGTH} символов).` });
      return;
    }
    if (!VALID_PROFILES.has(rawProfile)) {
      res.status(400).json({ error: 'Неизвестный голосовой профиль.' });
      return;
    }

    const profileId = rawProfile as VoiceProfileId;
    const cacheKey = `${profileId}:${rawText}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      audioCache.delete(cacheKey);
      audioCache.set(cacheKey, cached);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('Content-Length', String(cached.length));
      res.status(200).send(cached);
      return;
    }

    const now = Date.now();
    if (now < ttsCooldownUntil) {
      const retryAfterSec = Math.max(1, Math.ceil((ttsCooldownUntil - now) / 1000));
      res.status(200).json({ fallback: 'rate_limit', retryAfterSec });
      return;
    }

    try {
      const wavBuffer = await synthesizeSpeech(rawText, profileId);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.status(200).send(wavBuffer);
    } catch (err) {
      const status = getErrorStatus(err);
      const message = getErrorMessage(err);
      if (isRateLimitError(status, message)) {
        const retryAfterSec = parseRetryAfterSeconds(message);
        ttsCooldownUntil = Date.now() + retryAfterSec * 1000;
        if (Date.now() - lastTtsCooldownWarnAt > 5 * 60 * 1000) {
          lastTtsCooldownWarnAt = Date.now();
          console.warn(
            `[TTS] Rate limit reached for ${TTS_MODEL}; pausing remote TTS for ${retryAfterSec}s (client will use browser speech fallback).`,
          );
        }
        res.status(200).json({ fallback: 'rate_limit', retryAfterSec });
        return;
      }
      console.error(`[TTS] Error (${status}) for profile=${profileId}:`, message);
      res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024, perMessageDeflate: false });

  server.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/ws') {
      // Disable Nagle's algorithm so small real-time game packets leave immediately
      if ('setNoDelay' in socket && typeof socket.setNoDelay === 'function') {
        socket.setNoDelay(true);
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('error', (err) => {
    console.error('[WS] Server error:', err.message);
  });

  wss.on('connection', (ws) => {
    let activeRoom: ServerRoom | null = null;
    let activePlayer: ServerPlayer | null = null;
    let isAlive = true;

    ws.on('error', () => {
      // Ignore transient client socket errors to keep server alive
    });

    ws.on('pong', () => {
      isAlive = true;
    });

    const hb = setInterval(() => {
      if (!isAlive) {
        ws.terminate();
        return;
      }
      isAlive = false;
      if (ws.readyState === WebSocket.OPEN) ws.ping();
    }, 15_000);

    ws.on('message', (rawBuf) => {
      const rawStr = typeof rawBuf === 'string' ? rawBuf : rawBuf.toString('utf8');

      // Fast-path raw relay for high-frequency match:state snapshots (avoids double JSON parse + stringify)
      if (rawStr.length > 24 && rawStr.startsWith('{"type":"match:state"')) {
        if (activeRoom && activePlayer && activeRoom.hostId === activePlayer.id && activeRoom.phase === 'playing') {
          activeRoom.updatedAt = Date.now();
          for (const p of activeRoom.players) {
            if (p.id === activePlayer.id) continue;
            sendRaw(p.ws, rawStr, 18_000);
          }
        }
        return;
      }

      let msg: ClientToServerMsg;
      try {
        msg = JSON.parse(rawStr) as ClientToServerMsg;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

      if (msg.type === 'net:ping') {
        if (isFiniteNum(msg.ts)) {
          sendJson(ws, { type: 'net:pong', ts: msg.ts });
        }
        return;
      }

      if (msg.type === 'room:create') {
        if (activeRoom && activePlayer) {
          detachPlayerFromRoom(ws, activeRoom, activePlayer, true);
          activeRoom = null;
          activePlayer = null;
        }
        const code = generateRoomCode();
        const playerId = `p-${playerSeq++}`;
        const rawTok = typeof msg.token === 'string' ? msg.token.trim().slice(0, 64) : '';
        const player: ServerPlayer = {
          id: playerId,
          token: rawTok || playerId,
          name: sanitizeName(msg.name, 'Игрок 1'),
          team: 'radiant',
          heroId: sanitizeHero(msg.heroId),
          ready: true,
          connected: true,
          ws,
        };
        const room: ServerRoom = {
          code,
          mode: sanitizeMode(msg.mode),
          hostId: playerId,
          phase: 'lobby',
          players: [player],
          chat: [],
          updatedAt: Date.now(),
        };
        pushSystemMsg(room, `Комната ${code} создана. Отправь ссылку другу!`);
        rooms.set(code, room);
        activeRoom = room;
        activePlayer = player;
        sendJson(ws, { type: 'room:joined', playerId, code, state: serializeRoom(room) });
        return;
      }

      if (msg.type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, {
            type: 'room:error',
            message: `Комната ${code || '—'} не найдена или закрыта. Открой публичную ссылку-приглашение и проверь, что хост ещё в комнате.`,
            fatal: true,
          });
          return;
        }

        const tok = typeof msg.token === 'string' ? msg.token.trim().slice(0, 64) : '';
        const existing = tok ? room.players.find((p) => p.token === tok) : undefined;
        if (existing) {
          const oldWs = existing.ws;
          existing.ws = ws;
          existing.connected = true;
          if (oldWs && oldWs !== ws) {
            try {
              oldWs.close();
            } catch {
              // ignore stale close errors
            }
          }
          if (msg.name && msg.name.trim()) existing.name = sanitizeName(msg.name, existing.name);
          activeRoom = room;
          activePlayer = existing;
          room.updatedAt = Date.now();
          const state = serializeRoom(room);
          sendJson(ws, { type: 'room:joined', playerId: existing.id, code, state, rejoin: true });
          broadcastRoom(room, { type: 'room:state', state }, existing.id);
          if (room.phase === 'playing') {
            sendJson(ws, {
              type: 'room:started',
              code: room.code,
              mode: room.mode,
              players: state.players,
              hostId: room.hostId,
              rejoin: true,
            });
          }
          return;
        }

        if (room.phase === 'playing') {
          sendJson(ws, {
            type: 'room:error',
            message: 'Матч в этой комнате уже идёт. Дождись возврата в лобби.',
            fatal: true,
          });
          return;
        }

        if (room.players.filter((p) => p.connected).length >= 10) {
          sendJson(ws, {
            type: 'room:error',
            message: 'Комната переполнена (максимум 10 игроков).',
            fatal: true,
          });
          return;
        }

        if (activeRoom && activePlayer && activeRoom.code !== code) {
          detachPlayerFromRoom(ws, activeRoom, activePlayer, true);
          activeRoom = null;
          activePlayer = null;
        }

        const playerId = `p-${playerSeq++}`;
        const team = pickBalancedTeam(room);
        const defaultName = `Игрок ${room.players.length + 1}`;
        const player: ServerPlayer = {
          id: playerId,
          token: tok || playerId,
          name: sanitizeName(msg.name, defaultName),
          team,
          heroId: sanitizeHero(msg.heroId),
          ready: false,
          connected: true,
          ws,
        };
        room.players.push(player);
        room.updatedAt = Date.now();
        pushSystemMsg(room, `${player.name} присоединился (${team === 'radiant' ? 'Свет' : 'Тьма'})`);
        activeRoom = room;
        activePlayer = player;
        const state = serializeRoom(room);
        sendJson(ws, { type: 'room:joined', playerId, code, state });
        broadcastRoom(room, { type: 'room:state', state }, playerId);
        return;
      }

      if (!activeRoom || !activePlayer) return;
      activeRoom.updatedAt = Date.now();

      if (msg.type === 'room:update_self') {
        if (typeof msg.name === 'string') activePlayer.name = sanitizeName(msg.name, activePlayer.name);
        if (activeRoom.phase === 'lobby') {
          if (msg.heroId) activePlayer.heroId = sanitizeHero(msg.heroId);
          if (typeof msg.ready === 'boolean') activePlayer.ready = msg.ready;
          if (msg.team === 'radiant' || msg.team === 'dire') {
            const targetCount = activeRoom.players.filter((p) => p.team === msg.team && p.id !== activePlayer!.id).length;
            const maxTeam = activeRoom.mode === 'duel' ? 1 : 5;
            if (targetCount < maxTeam) {
              activePlayer.team = msg.team;
            }
          }
        }
        broadcastRoom(activeRoom, { type: 'room:state', state: serializeRoom(activeRoom) });
        return;
      }

      if (msg.type === 'room:set_mode') {
        if (activeRoom.hostId !== activePlayer.id || activeRoom.phase !== 'lobby') return;
        activeRoom.mode = sanitizeMode(msg.mode);
        broadcastRoom(activeRoom, { type: 'room:state', state: serializeRoom(activeRoom) });
        return;
      }

      if (msg.type === 'room:chat') {
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 180) : '';
        if (!text) return;
        activeRoom.chat.push({
          id: `msg-${chatSeq++}`,
          senderName: activePlayer.name,
          team: activePlayer.team,
          text,
          ts: Date.now(),
        });
        if (activeRoom.chat.length > 40) activeRoom.chat.splice(0, activeRoom.chat.length - 40);
        broadcastRoom(activeRoom, { type: 'room:state', state: serializeRoom(activeRoom) });
        return;
      }

      if (msg.type === 'room:start') {
        if (activeRoom.hostId !== activePlayer.id) return;
        normalizeTeamsForStart(activeRoom);
        activeRoom.phase = 'playing';
        const state = serializeRoom(activeRoom);
        broadcastRoom(activeRoom, { type: 'room:state', state });
        broadcastRoom(activeRoom, {
          type: 'room:started',
          code: activeRoom.code,
          mode: activeRoom.mode,
          players: state.players,
          hostId: activeRoom.hostId,
          rejoin: false,
        });
        return;
      }

      if (msg.type === 'room:return_lobby') {
        if (activeRoom.hostId !== activePlayer.id) return;
        activeRoom.phase = 'lobby';
        for (const p of activeRoom.players) {
          p.ready = p.id === activeRoom.hostId;
        }
        pushSystemMsg(activeRoom, 'Хост вернул комнату в лобби');
        broadcastRoom(activeRoom, { type: 'room:returned_lobby', state: serializeRoom(activeRoom) });
        return;
      }

      if (msg.type === 'room:leave') {
        detachPlayerFromRoom(ws, activeRoom, activePlayer, true);
        activeRoom = null;
        activePlayer = null;
        return;
      }

      if (msg.type === 'match:input') {
        if (activeRoom.hostId === activePlayer.id || activeRoom.phase !== 'playing') return;
        if (!isValidInputAction(msg.action)) return;
        const host = activeRoom.players.find((p) => p.id === activeRoom!.hostId);
        sendJson(host?.ws ?? null, {
          type: 'match:input',
          fromId: activePlayer.id,
          action: msg.action,
        });
        return;
      }

      if (msg.type === 'match:resync') {
        if (activeRoom.hostId === activePlayer.id || activeRoom.phase !== 'playing') return;
        const host = activeRoom.players.find((p) => p.id === activeRoom!.hostId);
        sendJson(host?.ws ?? null, { type: 'match:resync' });
        return;
      }

      if (msg.type === 'match:state') {
        if (activeRoom.hostId !== activePlayer.id || activeRoom.phase !== 'playing') return;
        if (!msg.snapshot || typeof msg.snapshot !== 'object') return;
        broadcastRoom(activeRoom, { type: 'match:state', snapshot: msg.snapshot }, activePlayer.id, 18_000);
        return;
      }
    });

    ws.on('close', () => {
      clearInterval(hb);
      if (activeRoom && activePlayer) {
        detachPlayerFromRoom(ws, activeRoom, activePlayer, false);
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    const endpoints = getNetworkEndpoints(port);
    const radmin = endpoints.find((e) => e.kind === 'radmin');
    console.log('');
    console.log('======================================================');
    console.log('  ИГРОВОЙ СЕРВЕР ЗАПУЩЕН (Radmin VPN + LAN готов!)');
    console.log(`  На этом ПК:            http://localhost:${port}`);
    if (radmin) {
      console.log(`  ★ Radmin VPN (ДРУЗЬЯМ): ${radmin.url}`);
    } else {
      console.log('  Radmin VPN:            не найден (включи Radmin VPN и перезапусти)');
    }
    for (const ep of endpoints) {
      if (ep.kind === 'radmin') continue;
      console.log(`  Локальная сеть (${ep.iface}): ${ep.url}`);
    }
    console.log('  Если друг не может зайти — запусти start-radmin-server.bat');
    console.log('  от имени администратора (откроет TCP-порт 3000 в брандмауэре).');
    console.log('======================================================');
    console.log('');
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
