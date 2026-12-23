import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Send,
  Server,
  Swords,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { HERO_CLASSES, HERO_CLASS_ORDER } from '../game/constants';
import { GAME_MODES, GameModeId, HeroClassId, Team } from '../game/types';
import { buildInviteUrl, getPublicAppBaseUrl, isPrivateDevHost } from '../game/netClient';
import { OnlineRoomState } from '../game/netTypes';
import { HeroEmblem } from './Icons';

interface OnlineLobbyModalProps {
  open: boolean;
  onClose: () => void;
  connected: boolean;
  roomState: OnlineRoomState | null;
  playerId: string | null;
  selectedClass: HeroClassId;
  gameMode: GameModeId;
  playerName: string;
  errorMsg: string | null;
  serverMode?: 'same' | 'shared-bridge' | 'dev-isolated';
  onChangeName: (name: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (codeOrUrl: string) => void;
  onLeaveRoom: () => void;
  onUpdateHero: (heroId: HeroClassId) => void;
  onSwitchTeam: (team: Team) => void;
  onToggleReady: (ready: boolean) => void;
  onSetMode: (mode: GameModeId) => void;
  onSendChat: (text: string) => void;
  onStartMatch: () => void;
  onClearError: () => void;
}

function extractCode(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/[?&]room=([A-Za-z0-9]+)/i);
  if (match) return match[1].toUpperCase();
  return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
}

export const OnlineLobbyModal: React.FC<OnlineLobbyModalProps> = ({
  open,
  onClose,
  connected,
  roomState,
  playerId,
  selectedClass,
  gameMode,
  playerName,
  errorMsg,
  serverMode = 'same',
  onChangeName,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onUpdateHero,
  onSwitchTeam,
  onToggleReady,
  onSetMode,
  onSendChat,
  onStartMatch,
  onClearError,
}) => {
  const [joinInput, setJoinInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedLanUrl, setCopiedLanUrl] = useState<string | null>(null);
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [radminUrl, setRadminUrl] = useState<string | null>(null);
  const [openRooms, setOpenRooms] = useState<
    { code: string; hostName: string; mode: GameModeId; phase: 'lobby' | 'playing'; playerCount: number; maxPlayers: number }[]
  >([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomState?.chat.length]);

  useEffect(() => {
    if (!open || roomState) return;
    let cancelled = false;
    const loadRooms = () => {
      fetch('/api/rooms')
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              rooms?: {
                code: string;
                hostName: string;
                mode: GameModeId;
                phase: 'lobby' | 'playing';
                playerCount: number;
                maxPlayers: number;
              }[];
            } | null,
          ) => {
            if (!cancelled && Array.isArray(data?.rooms)) {
              setOpenRooms(data.rooms);
            }
          },
        )
        .catch(() => {
          // Ignore transient fetch errors
        });
    };
    loadRooms();
    const id = window.setInterval(loadRooms, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [open, roomState]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/server-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { lanUrls?: string[]; radminUrl?: string | null } | null) => {
        if (cancelled) return;
        if (typeof data?.radminUrl === 'string' && data.radminUrl) {
          setRadminUrl(data.radminUrl);
        } else {
          setRadminUrl(null);
        }
        if (Array.isArray(data?.lanUrls)) {
          setLanUrls(data.lanUrls.slice(0, 4));
        }
      })
      .catch(() => {
        // Ignore if unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const isHost = Boolean(roomState && playerId && roomState.hostId === playerId);
  const me = roomState?.players.find((p) => p.id === playerId) ?? null;
  const inviteUrl = roomState ? buildInviteUrl(roomState.code) : '';
  const publicBaseUrl = getPublicAppBaseUrl();
  const isDevHost = isPrivateDevHost();

  const copyText = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const copyLanLink = async (baseUrl: string) => {
    const full = roomState ? `${baseUrl}/?room=${encodeURIComponent(roomState.code)}` : baseUrl;
    const ok = await copyText(full);
    if (ok) {
      setCopiedLanUrl(baseUrl);
      window.setTimeout(() => setCopiedLanUrl(null), 2000);
    }
  };

  const copyInviteLink = async () => {
    if (!inviteUrl) return;
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(inviteUrl);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = inviteUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractCode(joinInput);
    if (!code) return;
    onClearError();
    onJoinRoom(code);
  };

  const radPlayers = roomState?.players.filter((p) => p.team === 'radiant') ?? [];
  const direPlayers = roomState?.players.filter((p) => p.team === 'dire') ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-4 pointer-events-auto">
      <div className="dota-panel w-full max-w-3xl max-h-[90vh] flex flex-col rounded-[3px] overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500/50 via-amber-400/90 to-rose-500/50 shrink-0" />

        {/* Header */}
        <div className="px-4 py-2.5 flex items-center justify-between gap-3 border-b border-stone-800 bg-[#0d1218] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="font-display text-sm sm:text-base tracking-[0.1em] text-stone-100 uppercase truncate">
              {roomState ? `ОНЛАЙН-ЛОББИ · ${roomState.code}` : 'ОНЛАЙН-РЕЖИМ ПО ССЫЛКЕ'}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-mono-tabular font-bold shrink-0 ${
                connected ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connected ? 'СЕТЬ' : 'ПОДКЛ.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {roomState && (
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-2.5 py-1 rounded-[2px] dota-slot text-[11px] text-rose-300 hover:border-rose-400/70 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">Выйти</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-stone-400 hover:text-stone-100 cursor-pointer p-0.5"
              aria-label="Закрыть онлайн-лобби"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Error banner */}
        {errorMsg && (
          <div className="px-4 py-2 bg-rose-950/80 border-b border-rose-500/50 text-xs text-rose-200 flex items-center justify-between gap-2 shrink-0">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-rose-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-4 flex flex-col gap-3.5 overflow-y-auto text-xs">
          {!roomState ? (
            /* === CREATE OR JOIN VIEW === */
            <div className="flex flex-col gap-4 max-w-md mx-auto w-full py-2">
              <div>
                <label className="block text-[10.5px] font-display tracking-[0.14em] text-stone-400 uppercase mb-1.5">
                  Твоё имя в игре
                </label>
                <input
                  type="text"
                  value={playerName}
                  maxLength={20}
                  onChange={(e) => onChangeName(e.target.value)}
                  placeholder="Например: Паладин"
                  className="w-full h-9 px-3 bg-[#080c10] border border-stone-700 rounded-[2px] text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {openRooms.length > 0 && (
                <div className="p-2.5 rounded-[2px] bg-sky-950/45 border border-sky-400/50 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[10.5px] font-display tracking-[0.12em] text-sky-300 uppercase">
                    <span className="flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5" />
                      Комнаты в сети (жми, чтобы зайти)
                    </span>
                    <span className="font-mono-tabular text-sky-200/80">{openRooms.length}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {openRooms.map((r) => {
                      const modeName = GAME_MODES.find((m) => m.id === r.mode)?.name ?? r.mode;
                      const full = r.playerCount >= r.maxPlayers;
                      const inGame = r.phase === 'playing';
                      return (
                        <div
                          key={r.code}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[2px] bg-black/50 border border-sky-500/35"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-stone-100 truncate">
                              Комната {r.hostName}
                            </div>
                            <div className="text-[10px] font-mono-tabular text-stone-400">
                              {modeName} · {r.playerCount}/{r.maxPlayers} · Код {r.code}
                              {inGame ? ' · Идёт матч' : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={full || inGame}
                            onClick={() => {
                              onClearError();
                              onJoinRoom(r.code);
                            }}
                            className={`px-3 py-1.5 rounded-[2px] font-display text-[10.5px] tracking-wider uppercase shrink-0 ${
                              full || inGame
                                ? 'bg-stone-900 border border-stone-800 text-stone-500 cursor-not-allowed'
                                : 'dota-play-btn cursor-pointer'
                            }`}
                          >
                            {inGame ? 'В игре' : full ? 'Мест нет' : 'Войти'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onClearError();
                  onCreateRoom();
                }}
                className="dota-play-btn w-full py-3 rounded-[2px] font-display text-sm sm:text-base tracking-[0.14em] uppercase cursor-pointer flex items-center justify-center gap-2"
              >
                <Link2 className="w-4 h-4" />
                <span>Создать комнату и получить ссылку</span>
              </button>

              <div className="flex items-center gap-3 text-[10px] font-display tracking-[0.16em] text-stone-500 uppercase">
                <span className="flex-1 h-[1px] bg-stone-800" />
                <span>или войти по ссылке / коду</span>
                <span className="flex-1 h-[1px] bg-stone-800" />
              </div>

              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  placeholder="Вставь ссылку или код (напр. A7K9P2)"
                  className="flex-1 h-9 px-3 bg-[#080c10] border border-stone-700 rounded-[2px] text-xs font-mono-tabular text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="px-4 h-9 rounded-[2px] dota-gold-btn font-display text-xs tracking-wider uppercase cursor-pointer shrink-0"
                >
                  Войти
                </button>
              </form>

              <p className="text-[11px] text-stone-400 text-center leading-relaxed">
                Когда ты отправишь ссылку другу, у него автоматически откроется игра и он сразу присоединится в твою комнату.
              </p>

              {!isDevHost && (radminUrl || lanUrls.length > 0) && (
                <div className="p-2.5 rounded-[2px] bg-emerald-950/45 border border-emerald-500/45 text-[11px] text-emerald-100 leading-relaxed flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 font-display tracking-wider uppercase text-[10.5px] text-emerald-300">
                    <Server className="w-3.5 h-3.5 shrink-0" />
                    <span>{radminUrl ? 'Radmin VPN активен — сервер готов!' : 'Твой компьютер работает как сервер'}</span>
                  </div>
                  {radminUrl && (
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded-[2px] bg-sky-900/70 border border-sky-400/50 text-[9px] font-bold text-sky-200 shrink-0">
                        RADMIN
                      </span>
                      <code className="flex-1 px-2 py-1 rounded-[2px] bg-black/55 border border-sky-400/45 font-mono-tabular text-[11px] font-bold text-sky-200 truncate">
                        {radminUrl}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyLanLink(radminUrl)}
                        className="px-2.5 py-1 rounded-[2px] bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/60 text-[10px] font-bold text-sky-100 cursor-pointer shrink-0"
                      >
                        {copiedLanUrl === radminUrl ? 'OK!' : 'Коп.'}
                      </button>
                    </div>
                  )}
                  <div className="text-[10.5px] text-emerald-100/85">
                    {radminUrl
                      ? 'Пусть друзья войдут в твою сеть Radmin VPN и откроют эту ссылку в браузере.'
                      : 'Зайдите с друзьями в одну сеть Radmin VPN или Wi-Fi и отправь им адрес:'}
                  </div>
                  <div className="flex flex-col gap-1">
                    {lanUrls
                      .filter((u) => u !== radminUrl)
                      .map((u) => (
                        <div key={u} className="flex items-center gap-1.5">
                          <code className="flex-1 px-2 py-1 rounded-[2px] bg-black/50 border border-emerald-500/30 font-mono-tabular text-[10.5px] text-emerald-200 truncate">
                            {u}
                          </code>
                          <button
                            type="button"
                            onClick={() => copyLanLink(u)}
                            className="px-2 py-1 rounded-[2px] bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10px] font-bold text-emerald-200 cursor-pointer shrink-0"
                          >
                            {copiedLanUrl === u ? 'OK!' : 'Коп.'}
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {isDevHost && serverMode === 'dev-isolated' && (
                <div className="p-2.5 rounded-[2px] bg-amber-950/55 border border-amber-500/50 text-[11px] text-amber-100 leading-relaxed flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 font-display tracking-wider uppercase text-[10.5px] text-amber-300">
                    <Server className="w-3.5 h-3.5 shrink-0" />
                    <span>Игра через Radmin VPN</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-0.5 text-[10.5px] text-amber-100/90">
                    <li>Включи <b>Radmin VPN</b> и создай сеть (друзья подключаются к ней).</li>
                    <li>
                      Скачай проект и запусти{' '}
                      <code className="px-1 bg-black/40 rounded text-amber-200">start-radmin-server.bat</code> (Windows).
                    </li>
                    <li>Скинь друзьям появившийся адрес вида <code className="px-1 bg-black/40 rounded text-sky-200">http://26.x.x.x:3000</code>.</li>
                  </ol>
                  <a
                    href={publicBaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start text-[10px] text-amber-300/90 underline hover:text-amber-200"
                  >
                    Проверить публичную ссылку (если опубликована)
                  </a>
                </div>
              )}
            </div>
          ) : (
            /* === ACTIVE ROOM LOBBY VIEW === */
            <>
              {/* Prominent Invite Link Box */}
              <div className="dota-gold-panel rounded-[2px] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-display tracking-[0.14em] text-amber-300 uppercase flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    Ссылка-приглашение для друга
                  </span>
                  <span className="font-mono-tabular text-[11px] font-bold text-stone-200">
                    КОД: <span className="text-amber-300">{roomState.code}</span>
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 h-8 px-2.5 bg-[#080b0f] border border-amber-500/40 rounded-[2px] text-[11px] font-mono-tabular text-stone-200 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={copyInviteLink}
                    className={`h-8 px-4 rounded-[2px] font-display text-[11px] tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                      copied ? 'dota-play-btn' : 'dota-gold-btn'
                    }`}
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Скопировано!' : 'Копировать ссылку'}</span>
                  </button>
                </div>
                <div className="text-[10.5px] text-stone-300/85">
                  {serverMode === 'dev-isolated'
                    ? 'Комната создана в закрытом превью. Запусти start-radmin-server.bat на своём ПК, чтобы друзья подключились через Radmin VPN.'
                    : 'Отправь ссылку или код другу — он сразу попадёт в эту комнату.'}
                </div>
                {!isDevHost && (radminUrl || lanUrls.length > 0) && (
                  <div className="flex flex-col gap-1 pt-1.5 border-t border-amber-500/20">
                    <span className="text-[10px] text-sky-300 font-semibold flex items-center gap-1">
                      <Server className="w-3 h-3" />
                      {radminUrl ? 'Прямая ссылка для Radmin VPN:' : 'Подключение по Radmin VPN / LAN:'}
                    </span>
                    {radminUrl && (
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-sky-900/70 border border-sky-400/50 text-[8.5px] font-bold text-sky-200 shrink-0">
                          RADMIN
                        </span>
                        <code className="flex-1 px-2 py-0.5 rounded-[2px] bg-black/55 border border-sky-400/45 font-mono-tabular text-[10.5px] font-bold text-sky-200 truncate">
                          {`${radminUrl}/?room=${encodeURIComponent(roomState.code)}`}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyLanLink(radminUrl)}
                          className="px-2 py-0.5 rounded-[2px] bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/60 text-[9.5px] font-bold text-sky-100 cursor-pointer shrink-0"
                        >
                          {copiedLanUrl === radminUrl ? 'OK!' : 'Коп.'}
                        </button>
                      </div>
                    )}
                    {lanUrls
                      .filter((u) => u !== radminUrl)
                      .map((u) => {
                        const full = `${u}/?room=${encodeURIComponent(roomState.code)}`;
                        return (
                          <div key={u} className="flex items-center gap-1.5">
                            <code className="flex-1 px-2 py-0.5 rounded-[2px] bg-black/50 border border-emerald-500/30 font-mono-tabular text-[10px] text-emerald-200 truncate">
                              {full}
                            </code>
                            <button
                              type="button"
                              onClick={() => copyLanLink(u)}
                              className="px-2 py-0.5 rounded-[2px] bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[9.5px] font-bold text-emerald-200 cursor-pointer shrink-0"
                            >
                              {copiedLanUrl === u ? 'OK!' : 'Коп.'}
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Mode Selection Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {GAME_MODES.map((m) => {
                  const active = roomState.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => isHost && onSetMode(m.id)}
                      className={`px-2 py-1.5 rounded-[2px] text-center border transition-all ${
                        isHost ? 'cursor-pointer' : 'cursor-default opacity-90'
                      } ${
                        active
                          ? 'bg-[#1a222b] text-stone-50'
                          : 'bg-[#0a0f14] border-stone-800 text-stone-400 hover:border-stone-600'
                      }`}
                      style={active ? { borderColor: m.color, color: m.color } : undefined}
                    >
                      <div className="font-display text-[11px] truncate">{m.name}</div>
                      <div className="text-[9.5px] text-stone-400 truncate">{m.shortTag}</div>
                    </button>
                  );
                })}
              </div>

              {/* Radiant vs Dire Team Columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  { team: 'radiant' as Team, title: 'СИЛЫ СВЕТА', list: radPlayers, color: 'text-emerald-400', border: 'border-emerald-700/60' },
                  { team: 'dire' as Team, title: 'СИЛЫ ТЬМЫ', list: direPlayers, color: 'text-rose-400', border: 'border-rose-800/60' },
                ]).map(({ team, title, list, color, border }) => {
                  const isMyTeam = me?.team === team;
                  return (
                    <div
                      key={team}
                      className={`bg-[#0b1016] border ${border} rounded-[2px] p-2.5 flex flex-col gap-2`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-800">
                        <span className={`font-display text-xs tracking-wider ${color}`}>
                          {title} ({list.length})
                        </span>
                        {!isMyTeam && (
                          <button
                            type="button"
                            onClick={() => onSwitchTeam(team)}
                            className="px-2 py-0.5 rounded-[2px] dota-slot text-[10px] text-stone-200 hover:border-amber-400/70 cursor-pointer"
                          >
                            Перейти сюда
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5 min-h-[76px]">
                        {list.map((pl) => {
                          const hCfg = HERO_CLASSES[pl.heroId];
                          return (
                            <div
                              key={pl.id}
                              className={`flex items-center gap-2 px-2 py-1.5 rounded-[2px] border ${
                                pl.id === playerId
                                  ? 'bg-amber-500/10 border-amber-400/50'
                                  : 'bg-[#121821] border-stone-800'
                              } ${!pl.connected ? 'opacity-50' : ''}`}
                            >
                              <div className="w-8 h-8 rounded-[1px] bg-[#080c10] border border-stone-700 flex items-center justify-center shrink-0">
                                <HeroEmblem classId={pl.heroId} team={team} className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1 leading-tight">
                                <div className="flex items-center gap-1">
                                  {pl.isHost && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                                  <span className="font-semibold text-stone-100 truncate">
                                    {pl.name}
                                  </span>
                                </div>
                                <div className="text-[10px] text-stone-400 truncate">
                                  {hCfg.name}
                                </div>
                              </div>
                              <span
                                className={`text-[9.5px] font-mono-tabular font-bold shrink-0 ${
                                  pl.isHost
                                    ? 'text-amber-300'
                                    : pl.ready
                                      ? 'text-emerald-400'
                                      : 'text-stone-500'
                                }`}
                              >
                                {pl.isHost ? 'ХОСТ' : pl.ready ? 'ГОТОВ' : 'ЖДЁМ'}
                              </span>
                            </div>
                          );
                        })}
                        {list.length === 0 && (
                          <div className="text-[11px] text-stone-500 text-center py-4">
                            Пусто — свободные слоты заполнят боты
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Hero Switcher inside Lobby */}
              <div>
                <div className="text-[10px] font-display tracking-[0.14em] text-stone-400 uppercase mb-1.5">
                  Выбери своего героя
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
                  {HERO_CLASS_ORDER.map((id) => {
                    const cfg = HERO_CLASSES[id];
                    const active = (me?.heroId ?? selectedClass) === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateHero(id)}
                        title={`${cfg.name} (${cfg.role})`}
                        className={`p-1.5 rounded-[2px] flex flex-col items-center gap-1 cursor-pointer transition-all ${
                          active ? 'dota-slot-active' : 'dota-slot hover:border-amber-400/60'
                        }`}
                      >
                        <HeroEmblem classId={id} team={me?.team ?? 'radiant'} className="w-6 h-6" />
                        <span className="text-[9px] text-stone-200 truncate w-full text-center">
                          {cfg.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Real-Time Lobby Chat */}
              <div className="bg-[#090d12] border border-stone-800 rounded-[2px] p-2 flex flex-col gap-1.5">
                <div className="max-h-[96px] overflow-y-auto flex flex-col gap-1 px-1">
                  {roomState.chat.map((m) => (
                    <div key={m.id} className="text-[11px] leading-snug">
                      <span
                        className={`font-semibold mr-1.5 ${
                          m.team === 'system'
                            ? 'text-amber-300'
                            : m.team === 'radiant'
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                        }`}
                      >
                        {m.senderName}:
                      </span>
                      <span className="text-stone-200">{m.text}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleChatSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={chatInput}
                    maxLength={180}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Сообщение в лобби..."
                    className="flex-1 h-7 px-2.5 bg-[#06090d] border border-stone-700/80 rounded-[2px] text-[11px] text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400/80"
                  />
                  <button
                    type="submit"
                    className="w-8 h-7 rounded-[2px] dota-slot hover:border-amber-400 flex items-center justify-center text-stone-200 cursor-pointer shrink-0"
                    aria-label="Отправить"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>

              {/* Bottom Action Row */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[10.5px] text-stone-400 font-mono-tabular">
                  {isHost
                    ? 'Ты хост — нажми «Начать матч», когда все готовы'
                    : 'Нажми «Готов» и жди старта от хоста'}
                </span>
                {isHost ? (
                  <button
                    type="button"
                    onClick={onStartMatch}
                    className="dota-play-btn px-6 py-2.5 rounded-[2px] font-display text-sm tracking-[0.14em] uppercase cursor-pointer flex items-center gap-2 shrink-0"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Начать матч</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleReady(!(me?.ready ?? false))}
                    className={`px-6 py-2.5 rounded-[2px] font-display text-sm tracking-[0.14em] uppercase cursor-pointer shrink-0 ${
                      me?.ready ? 'dota-play-btn' : 'dota-gold-btn'
                    }`}
                  >
                    {me?.ready ? 'Готов!' : 'Я готов'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
