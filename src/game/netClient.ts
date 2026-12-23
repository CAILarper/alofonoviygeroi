import { GameModeId, HeroClassId, Team } from './types';
import {
  ClientToServerMsg,
  OnlineInputAction,
  OnlineRoomPlayer,
  OnlineRoomState,
  OnlineSnapshot,
  ServerToClientMsg,
} from './netTypes';

const TOKEN_KEY = 'dota3d_net_token_v1';

function getOrCreateToken(): string {
  try {
    const saved = sessionStorage.getItem(TOKEN_KEY);
    if (saved) return saved;
    const token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tok-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(TOKEN_KEY, token);
    return token;
  } catch {
    return `tok-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function isPrivateDevHost(hostname = window.location.hostname): boolean {
  return /^ais-dev-/i.test(hostname);
}

export function getPublicOrigin(): string {
  const { protocol, host, hostname } = window.location;
  if (isPrivateDevHost(hostname)) {
    return `${protocol}//${host.replace(/^ais-dev-/i, 'ais-pre-')}`;
  }
  return window.location.origin;
}

export function getPublicAppBaseUrl(): string {
  return `${getPublicOrigin()}${window.location.pathname}`;
}

export function buildInviteUrl(code: string): string {
  const clean = code.trim().toUpperCase();
  return `${getPublicAppBaseUrl()}?room=${encodeURIComponent(clean)}`;
}

export function readRoomCodeFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('room');
    if (!raw) return null;
    const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    return clean.length >= 4 && clean.length <= 10 ? clean : null;
  } catch {
    return null;
  }
}

export function clearRoomCodeFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('room')) {
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.toString());
    }
  } catch {
    // ignore history errors inside strict iframes
  }
}

export interface NetClientCallbacks {
  onConnectionChange?: (connected: boolean) => void;
  onJoined?: (playerId: string, state: OnlineRoomState, rejoin?: boolean) => void;
  onRoomState?: (state: OnlineRoomState) => void;
  onReturnedToLobby?: (state: OnlineRoomState) => void;
  onMatchStarted?: (payload: {
    code: string;
    mode: GameModeId;
    players: OnlineRoomPlayer[];
    hostId: string;
    rejoin?: boolean;
  }) => void;
  onRemoteInput?: (fromId: string, action: OnlineInputAction) => void;
  onMatchSnapshot?: (snapshot: OnlineSnapshot) => void;
  onError?: (message: string, fatal?: boolean) => void;
  onLeft?: () => void;
  onServerModeChange?: (mode: 'same' | 'shared-bridge' | 'dev-isolated') => void;
  onPingChange?: (pingMs: number | null) => void;
  onResyncRequest?: () => void;
}

const MAX_RECONNECT_ATTEMPTS = 8;

export class NetClient {
  private ws: WebSocket | null = null;
  private callbacks: NetClientCallbacks = {};
  private queue: ClientToServerMsg[] = [];
  private manualClose = false;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private reconnectAttempts = 0;
  private lastName = '';
  private lastHeroId: HeroClassId = 'paladin';
  private useSameOriginFallback = false;
  private socketOpenedOnce = false;
  private smoothedPing: number | null = null;
  private pingSentAt = 0;
  public readonly token: string;
  public playerId: string | null = null;
  public roomCode: string | null = null;

  constructor(callbacks: NetClientCallbacks) {
    this.callbacks = callbacks;
    this.token = getOrCreateToken();
  }

  public setCallbacks(callbacks: NetClientCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public prewarm() {
    this.ensureSocket();
  }

  private getWsEndpoint(): { url: string; mode: 'same' | 'shared-bridge' | 'dev-isolated' } {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const sameOriginUrl = `${proto}//${window.location.host}/ws`;
    if (isPrivateDevHost()) {
      if (!this.useSameOriginFallback) {
        const sharedHost = window.location.host.replace(/^ais-dev-/i, 'ais-pre-');
        return { url: `${proto}//${sharedHost}/ws`, mode: 'shared-bridge' };
      }
      return { url: sameOriginUrl, mode: 'dev-isolated' };
    }
    return { url: sameOriginUrl, mode: 'same' };
  }

  private startPingLoop() {
    this.stopPingLoop();
    const sendPing = () => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const now = performance.now();
        // Avoid piling pings on top of an unacknowledged packet (reset after 5s)
        if (this.pingSentAt > 0 && now - this.pingSentAt < 5000) return;
        // Skip ping while snapshot buffer is draining so RTT reflects true responsiveness cleanly
        if (this.ws.bufferedAmount > 24_000) return;
        this.pingSentAt = now;
        this.rawSend({ type: 'net:ping', ts: now });
      }
    };
    sendPing();
    this.pingTimer = window.setInterval(sendPing, 2500);
  }

  private stopPingLoop() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private ensureSocket() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.manualClose = false;
    const { url: wsUrl, mode } = this.getWsEndpoint();
    this.socketOpenedOnce = false;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.socketOpenedOnce = true;
      this.reconnectAttempts = 0;
      this.callbacks.onServerModeChange?.(mode);
      this.callbacks.onConnectionChange?.(true);
      this.startPingLoop();
      const pending = this.queue.splice(0, this.queue.length);
      for (const msg of pending) {
        this.rawSend(msg);
      }
    };

    ws.onmessage = (ev) => {
      if (typeof ev.data !== 'string') return;
      let msg: ServerToClientMsg;
      try {
        msg = JSON.parse(ev.data) as ServerToClientMsg;
      } catch {
        return;
      }
      switch (msg.type) {
        case 'room:joined':
          this.playerId = msg.playerId;
          this.roomCode = msg.code;
          this.reconnectAttempts = 0;
          this.callbacks.onJoined?.(msg.playerId, msg.state, msg.rejoin);
          break;
        case 'room:state':
          this.roomCode = msg.state.code;
          this.callbacks.onRoomState?.(msg.state);
          break;
        case 'room:returned_lobby':
          this.roomCode = msg.state.code;
          this.callbacks.onReturnedToLobby?.(msg.state);
          break;
        case 'room:started':
          this.callbacks.onMatchStarted?.({
            code: msg.code,
            mode: msg.mode,
            players: msg.players,
            hostId: msg.hostId,
            rejoin: msg.rejoin,
          });
          break;
        case 'match:input':
          this.callbacks.onRemoteInput?.(msg.fromId, msg.action);
          break;
        case 'match:state':
          this.callbacks.onMatchSnapshot?.(msg.snapshot);
          break;
        case 'match:resync':
          this.callbacks.onResyncRequest?.();
          break;
        case 'net:pong': {
          this.pingSentAt = 0;
          const rtt = Math.max(1, Math.round(performance.now() - msg.ts));
          this.smoothedPing =
            this.smoothedPing === null ? rtt : Math.round(this.smoothedPing * 0.65 + rtt * 0.35);
          this.callbacks.onPingChange?.(this.smoothedPing);
          break;
        }
        case 'room:error':
          if (msg.fatal) {
            this.clearReconnectTimer();
            this.queue = [];
            this.roomCode = null;
            this.playerId = null;
          }
          this.callbacks.onError?.(msg.message, msg.fatal);
          break;
        case 'room:left':
          this.clearReconnectTimer();
          this.roomCode = null;
          this.playerId = null;
          this.callbacks.onLeft?.();
          break;
      }
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.stopPingLoop();
      this.pingSentAt = 0;
      this.smoothedPing = null;
      this.callbacks.onPingChange?.(null);
      this.callbacks.onConnectionChange?.(false);

      // If the shared ais-pre bridge failed before opening (e.g. blocked or not published yet),
      // immediately fall back to same-origin /ws and replay queued actions.
      if (!this.manualClose && !this.socketOpenedOnce && isPrivateDevHost() && !this.useSameOriginFallback) {
        this.useSameOriginFallback = true;
        this.callbacks.onServerModeChange?.('dev-isolated');
        this.ensureSocket();
        return;
      }

      if (!this.manualClose && this.roomCode) {
        if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          this.callbacks.onError?.('Потеряна связь с онлайн-сервером. Попробуй переподключиться.', true);
          return;
        }
        const delay = Math.min(5000, 1200 * Math.pow(1.45, this.reconnectAttempts));
        this.reconnectAttempts++;
        this.clearReconnectTimer();
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          if (!this.manualClose && this.roomCode) {
            this.send({
              type: 'room:join',
              code: this.roomCode,
              name: this.lastName,
              heroId: this.lastHeroId,
              token: this.token,
            });
          }
        }, delay);
      }
    };

    ws.onerror = () => {
      if (this.ws !== ws) return;
      // Give the dev->pre bridge fallback a silent chance to connect to same-origin first
      if (!this.socketOpenedOnce && isPrivateDevHost() && !this.useSameOriginFallback) {
        return;
      }
      if (!this.manualClose && this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS - 1) {
        this.callbacks.onError?.('Не удалось подключиться к онлайн-серверу.');
      }
    };
  }

  private rawSend(msg: ClientToServerMsg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private send(msg: ClientToServerMsg) {
    this.ensureSocket();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.rawSend(msg);
    } else if (this.queue.length < 40) {
      // Avoid stacking duplicate reconnect join messages
      if (msg.type === 'room:join') {
        this.queue = this.queue.filter((m) => m.type !== 'room:join');
      }
      this.queue.push(msg);
    }
  }

  public createRoom(name: string, heroId: HeroClassId, mode: GameModeId) {
    this.lastName = name;
    this.lastHeroId = heroId;
    this.reconnectAttempts = 0;
    this.send({ type: 'room:create', name, heroId, mode, token: this.token });
  }

  public joinRoom(code: string, name: string, heroId: HeroClassId) {
    const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) {
      this.callbacks.onError?.('Введите корректный код комнаты.');
      return;
    }
    this.lastName = name;
    this.lastHeroId = heroId;
    this.reconnectAttempts = 0;
    this.send({ type: 'room:join', code: clean, name, heroId, token: this.token });
  }

  public updateSelf(patch: { name?: string; heroId?: HeroClassId; ready?: boolean; team?: Team }) {
    if (patch.name !== undefined) this.lastName = patch.name;
    if (patch.heroId !== undefined) this.lastHeroId = patch.heroId;
    if (!this.roomCode) return;
    this.send({ type: 'room:update_self', ...patch });
  }

  public setMode(mode: GameModeId) {
    if (!this.roomCode) return;
    this.send({ type: 'room:set_mode', mode });
  }

  public sendChat(text: string) {
    const clean = text.trim();
    if (!clean || !this.roomCode) return;
    this.send({ type: 'room:chat', text: clean.slice(0, 180) });
  }

  public startMatch() {
    if (!this.roomCode) return;
    this.send({ type: 'room:start' });
  }

  public returnToLobby() {
    if (!this.roomCode) return;
    this.send({ type: 'room:return_lobby' });
  }

  public leaveRoom() {
    this.clearReconnectTimer();
    if (this.roomCode) {
      this.rawSend({ type: 'room:leave' });
    }
    this.roomCode = null;
    this.playerId = null;
    this.queue = [];
    this.reconnectAttempts = 0;
    this.callbacks.onLeft?.();
  }

  public sendInput(action: OnlineInputAction) {
    if (!this.roomCode || !this.isConnected()) return;
    this.rawSend({ type: 'match:input', action });
  }

  public requestResync() {
    if (!this.roomCode || !this.isConnected()) return;
    this.rawSend({ type: 'match:resync' });
  }

  public sendSnapshot(snapshot: OnlineSnapshot): boolean {
    if (!this.roomCode || !this.isConnected()) return false;
    // Drop snapshot if socket buffer is congested so latency stays crisp
    if (this.ws && this.ws.bufferedAmount > 16_000) return false;
    this.rawSend({ type: 'match:state', snapshot });
    return true;
  }

  public dispose() {
    this.manualClose = true;
    this.stopPingLoop();
    this.clearReconnectTimer();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
