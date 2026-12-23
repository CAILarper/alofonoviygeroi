import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Coins, ShoppingBag, Shuffle, Sparkles, Swords, Trash2 } from 'lucide-react';
import { HERO_CLASSES, HERO_CLASS_ORDER, ITEMS, ITEMS_BY_ID } from '../game/constants';
import {
  ALL_ROLES,
  DraftSetup,
  GAME_MODES,
  GameModeId,
  HeroClassId,
  PrimaryAttribute,
  ROLE_META,
  TeamRole,
  getLaneForRole,
} from '../game/types';
import { AbilityIcon, AttributeGem, HeroEmblem, ItemIcon } from './Icons';
import { HeroPortrait3D } from './HeroPortrait3D';

interface DraftScreenProps {
  initialHero: HeroClassId;
  initialRole: TeamRole;
  gameMode: GameModeId;
  onConfirm: (setup: DraftSetup) => void;
  onBack: () => void;
}

const ATTR_GROUPS: { key: PrimaryAttribute; label: string; color: string }[] = [
  { key: 'Strength', label: 'Сила', color: '#f87171' },
  { key: 'Agility', label: 'Ловкость', color: '#34d399' },
  { key: 'Intelligence', label: 'Интеллект', color: '#60a5fa' },
];

const LANE_RU: Record<'top' | 'mid' | 'bot', string> = {
  top: 'Топ',
  mid: 'Мид',
  bot: 'Бот',
};

function pickAiHeroForRole(role: TeamRole, used: Set<HeroClassId>, seedOffset = 0): HeroClassId {
  const preferred = ROLE_META[role].preferredHeroes.filter((id) => !used.has(id));
  if (preferred.length > 0) {
    const idx = Math.floor((Math.random() * preferred.length + seedOffset) % preferred.length);
    return preferred[idx];
  }
  const rest = HERO_CLASS_ORDER.filter((id) => !used.has(id));
  if (rest.length > 0) {
    return rest[Math.floor(Math.random() * rest.length)];
  }
  return HERO_CLASS_ORDER[0];
}

function generateDraft(
  playerHero: HeroClassId,
  playerRole: TeamRole,
  isDuel: boolean,
): { radiant: Record<TeamRole, HeroClassId>; dire: Record<TeamRole, HeroClassId> } {
  const used = new Set<HeroClassId>([playerHero]);
  const radiant = {} as Record<TeamRole, HeroClassId>;
  const dire = {} as Record<TeamRole, HeroClassId>;

  const effectivePlayerRole: TeamRole = isDuel ? 2 : playerRole;
  radiant[effectivePlayerRole] = playerHero;

  for (const r of ALL_ROLES) {
    if (r === effectivePlayerRole) continue;
    const h = pickAiHeroForRole(r, used);
    radiant[r] = h;
    if (!isDuel) used.add(h);
  }

  if (isDuel) {
    dire[2] = pickAiHeroForRole(2, used);
    for (const r of ALL_ROLES) {
      if (r === 2) continue;
      dire[r] = dire[2];
    }
  } else {
    for (const r of ALL_ROLES) {
      const h = pickAiHeroForRole(r, used);
      dire[r] = h;
      used.add(h);
    }
  }

  return { radiant, dire };
}

// Alternating Dota-style reveal order for the 9 AI slots
const REVEAL_ORDER: { team: 'radiant' | 'dire'; role: TeamRole }[] = [
  { team: 'dire', role: 5 },
  { team: 'radiant', role: 5 },
  { team: 'dire', role: 4 },
  { team: 'radiant', role: 4 },
  { team: 'dire', role: 3 },
  { team: 'radiant', role: 3 },
  { team: 'dire', role: 2 },
  { team: 'radiant', role: 2 },
  { team: 'dire', role: 1 },
  { team: 'radiant', role: 1 },
];

const STACKABLE_STARTERS = new Set(['sentry_ward', 'tp_scroll']);

function getStartGold(mode: GameModeId): number {
  if (mode === 'turbo') return 1200;
  if (mode === 'allmid') return 1000;
  if (mode === 'duel') return 850;
  return 625;
}

interface PackedSlot {
  itemId: string;
  count: number;
  lastIndex: number;
}

function packDraftSlots(ids: string[]): PackedSlot[] {
  const slots: PackedSlot[] = [];
  ids.forEach((itemId, idx) => {
    const def = ITEMS_BY_ID[itemId];
    if (!def) return;
    if (STACKABLE_STARTERS.has(itemId)) {
      const maxC = def.maxCharges ?? 4;
      const existing = slots.find((s) => s.itemId === itemId && s.count < maxC);
      if (existing) {
        existing.count += 1;
        existing.lastIndex = idx;
        return;
      }
    }
    if (slots.length < 6) {
      slots.push({ itemId, count: 1, lastIndex: idx });
    }
  });
  return slots;
}

function canAddDraftItem(ids: string[], itemId: string): boolean {
  const def = ITEMS_BY_ID[itemId];
  if (!def) return false;
  const slots = packDraftSlots(ids);
  if (STACKABLE_STARTERS.has(itemId)) {
    const maxC = def.maxCharges ?? 4;
    if (slots.some((s) => s.itemId === itemId && s.count < maxC)) return true;
  }
  return slots.length < 6;
}

export const DraftScreen: React.FC<DraftScreenProps> = ({
  initialHero,
  initialRole,
  gameMode,
  onConfirm,
  onBack,
}) => {
  const isDuel = gameMode === 'duel';
  const modeMeta = GAME_MODES.find((m) => m.id === gameMode) ?? GAME_MODES[0];
  const startGold = getStartGold(gameMode);

  const [playerRole, setPlayerRole] = useState<TeamRole>(isDuel ? 2 : initialRole);
  const [playerHero, setPlayerHero] = useState<HeroClassId>(initialHero);
  const [hoveredHero, setHoveredHero] = useState<HeroClassId | null>(null);
  const [draft, setDraft] = useState(() => generateDraft(initialHero, isDuel ? 2 : initialRole, isDuel));
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(() => new Set());
  const [startingItems, setStartingItems] = useState<string[]>([]);
  const revealTimersRef = useRef<number[]>([]);

  const clearRevealTimers = useCallback(() => {
    revealTimersRef.current.forEach((id) => window.clearTimeout(id));
    revealTimersRef.current = [];
  }, []);

  const scheduleAiReveals = useCallback(
    (activeRole: TeamRole) => {
      clearRevealTimers();
      if (isDuel) {
        setRevealedKeys(new Set());
        const t = window.setTimeout(() => {
          setRevealedKeys(new Set(['dire-2']));
        }, 500);
        revealTimersRef.current.push(t);
        return;
      }
      const order = REVEAL_ORDER.filter((s) => !(s.team === 'radiant' && s.role === activeRole));
      setRevealedKeys(new Set());
      order.forEach((slot, idx) => {
        const t = window.setTimeout(() => {
          setRevealedKeys((prev) => {
            const next = new Set(prev);
            next.add(`${slot.team}-${slot.role}`);
            return next;
          });
        }, 280 + idx * 340);
        revealTimersRef.current.push(t);
      });
    },
    [clearRevealTimers, isDuel],
  );

  useEffect(() => {
    scheduleAiReveals(isDuel ? 2 : initialRole);
    return clearRevealTimers;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectRole = (role: TeamRole) => {
    if (isDuel) return;
    if (role === playerRole) return;
    setPlayerRole(role);
    setDraft((prev) => {
      const nextRad = { ...prev.radiant };
      const oldHeroAtNewRole = nextRad[role];
      nextRad[role] = playerHero;
      nextRad[playerRole] = oldHeroAtNewRole;
      return { radiant: nextRad, dire: prev.dire };
    });
    setRevealedKeys((prev) => {
      const next = new Set(prev);
      next.add(`radiant-${playerRole}`);
      next.delete(`radiant-${role}`);
      return next;
    });
  };

  const handlePickHero = (heroId: HeroClassId) => {
    if (heroId === playerHero) return;
    setPlayerHero(heroId);
    setDraft((prev) => {
      const nextRad = { ...prev.radiant };
      const nextDir = { ...prev.dire };
      const oldPlayerHero = nextRad[playerRole];

      // If an ally or enemy bot had picked this hero, smoothly swap/re-pick so all 10 heroes remain unique
      let swapped = false;
      for (const r of ALL_ROLES) {
        if (r !== playerRole && nextRad[r] === heroId) {
          nextRad[r] = oldPlayerHero;
          swapped = true;
          break;
        }
      }
      if (!swapped && !isDuel) {
        for (const r of ALL_ROLES) {
          if (nextDir[r] === heroId) {
            nextDir[r] = oldPlayerHero;
            swapped = true;
            break;
          }
        }
      } else if (isDuel && nextDir[2] === heroId) {
        const used = new Set<HeroClassId>([heroId]);
        nextDir[2] = pickAiHeroForRole(2, used);
      }

      nextRad[playerRole] = heroId;
      return { radiant: nextRad, dire: nextDir };
    });
  };

  const handleRerollBots = () => {
    const next = generateDraft(playerHero, playerRole, isDuel);
    setDraft(next);
    scheduleAiReveals(playerRole);
  };

  const starterShopItems = useMemo(
    () =>
      ITEMS.filter(
        (it) =>
          it.cost > 0 &&
          it.cost <= startGold &&
          it.id !== 'tome_of_knowledge' &&
          it.id !== 'tango_wisp' &&
          (it.category === 'starter' ||
            it.category === 'consumable' ||
            it.id === 'stick' ||
            it.id === 'ring_of_basilius' ||
            it.id === 'iron_talon'),
      ),
    [startGold],
  );

  const packedSlots = useMemo(() => packDraftSlots(startingItems), [startingItems]);
  const spentGold = useMemo(
    () => startingItems.reduce((sum, id) => sum + (ITEMS_BY_ID[id]?.cost ?? 0), 0),
    [startingItems],
  );
  const goldLeft = startGold - spentGold;

  const handleBuyStarter = (itemId: string) => {
    const def = ITEMS_BY_ID[itemId];
    if (!def || def.cost <= 0) return;
    setStartingItems((prev) => {
      const spent = prev.reduce((sum, id) => sum + (ITEMS_BY_ID[id]?.cost ?? 0), 0);
      if (startGold - spent < def.cost) return prev;
      if (!canAddDraftItem(prev, itemId)) return prev;
      return [...prev, itemId];
    });
  };

  const handleRemoveSlot = (slot: PackedSlot) => {
    setStartingItems((prev) => prev.filter((_, idx) => idx !== slot.lastIndex));
  };

  const handleApplyPreset = () => {
    const heroCfg = HERO_CLASSES[playerHero];
    const attrItem =
      heroCfg.attribute === 'Strength'
        ? 'gauntlets'
        : heroCfg.attribute === 'Agility'
          ? 'slippers'
          : 'mantle';
    const preset = heroCfg.isRanged
      ? ['tango', 'faerie_fire', attrItem, 'circlet', 'iron_branch', 'iron_branch']
      : ['tango', 'quelling_blade', 'stout_shield', attrItem, 'faerie_fire', 'iron_branch'];

    const next: string[] = [];
    let spent = 0;
    for (const id of preset) {
      const def = ITEMS_BY_ID[id];
      if (!def || startGold - spent < def.cost) continue;
      if (!canAddDraftItem(next, id)) continue;
      next.push(id);
      spent += def.cost;
    }
    setStartingItems(next);
  };

  const handleClearStarters = () => setStartingItems([]);

  const handleStart = () => {
    clearRevealTimers();
    onConfirm({
      playerRole: isDuel ? 2 : playerRole,
      radiant: draft.radiant,
      dire: draft.dire,
      startingItems,
    });
  };

  // Map heroId -> picked badge info (only for revealed AI slots + player)
  const heroTakenMap = useMemo(() => {
    const map = new Map<HeroClassId, { team: 'radiant' | 'dire'; role: TeamRole; isPlayer: boolean }>();
    map.set(playerHero, { team: 'radiant', role: playerRole, isPlayer: true });
    if (isDuel) {
      if (revealedKeys.has('dire-2')) {
        map.set(draft.dire[2], { team: 'dire', role: 2, isPlayer: false });
      }
      return map;
    }
    for (const r of ALL_ROLES) {
      if (r !== playerRole && revealedKeys.has(`radiant-${r}`)) {
        map.set(draft.radiant[r], { team: 'radiant', role: r, isPlayer: false });
      }
      if (revealedKeys.has(`dire-${r}`)) {
        map.set(draft.dire[r], { team: 'dire', role: r, isPlayer: false });
      }
    }
    return map;
  }, [draft, playerHero, playerRole, revealedKeys, isDuel]);

  const grouped = useMemo(
    () =>
      ATTR_GROUPS.map((grp) => ({
        ...grp,
        heroes: HERO_CLASS_ORDER.filter((id) => HERO_CLASSES[id].attribute === grp.key),
      })),
    [],
  );

  const previewId = hoveredHero ?? playerHero;
  const previewHero = HERO_CLASSES[previewId];
  const totalAiToReveal = isDuel ? 1 : 9;
  const aiReadyCount = revealedKeys.size;
  const allRevealed = aiReadyCount >= totalAiToReveal;

  const visibleRoles: TeamRole[] = isDuel ? [2] : ALL_ROLES;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#070a0f]/94 text-stone-100 select-none overflow-hidden">
      {/* Subtle side team glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 12% 18%, rgba(16,185,129,0.12), transparent 42%), radial-gradient(circle at 88% 18%, rgba(244,63,94,0.12), transparent 42%), linear-gradient(180deg, rgba(10,14,20,0.96) 0%, rgba(6,9,13,0.98) 100%)',
        }}
      />

      {/* TOP 5v5 TEAM DRAFT BAR */}
      <header className="shrink-0 border-b border-stone-800 bg-[#0b1016]/96 px-3 sm:px-5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
        <div className="max-w-[1360px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-2.5">
          {/* Radiant Team (5 slots) */}
          <div className="flex items-center gap-1.5 w-full lg:w-auto justify-center lg:justify-start">
            <span className="font-display text-[11px] tracking-[0.14em] text-emerald-400 mr-1 hidden sm:inline uppercase">
              Свет
            </span>
            {visibleRoles.map((r) => {
              const isMe = r === playerRole;
              const revealed = isMe || revealedKeys.has(`radiant-${r}`);
              const hId = draft.radiant[r];
              const hCfg = HERO_CLASSES[hId];
              const rm = ROLE_META[r];
              return (
                <button
                  key={`rad-${r}`}
                  type="button"
                  onClick={() => handleSelectRole(r)}
                  title={`${rm.role}. ${rm.name} — ${rm.laneDesc}${isMe ? ' (Вы)' : ''}`}
                  className={`relative w-[68px] sm:w-[82px] h-[54px] rounded-[2px] border flex flex-col items-center justify-center transition-all cursor-pointer overflow-hidden ${
                    isMe
                      ? 'border-amber-400 bg-emerald-950/55 shadow-[0_0_12px_rgba(245,185,66,0.35)]'
                      : revealed
                        ? 'border-emerald-600/70 bg-[#0f1a18] hover:border-amber-400/60'
                        : 'border-stone-700/80 bg-[#0b0f14]'
                  }`}
                >
                  <span
                    className="absolute top-0.5 left-1 text-[9px] font-mono-tabular font-bold leading-none"
                    style={{ color: rm.color }}
                  >
                    {r}
                  </span>
                  {isMe && (
                    <span className="absolute top-0.5 right-1 text-[8px] font-bold text-amber-300 leading-none">
                      ВЫ
                    </span>
                  )}
                  {revealed ? (
                    <>
                      <HeroEmblem classId={hId} team="radiant" className="w-5 h-5" />
                      <span className="text-[9px] text-emerald-100 truncate max-w-[92%] leading-tight mt-0.5">
                        {hCfg.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-[9.5px] text-stone-500 animate-pulse">Выбор...</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Center Status & Mode */}
          <div className="flex flex-col items-center text-center shrink-0 px-3">
            <div className="font-display text-sm sm:text-base tracking-[0.14em] text-amber-300 uppercase">
              ВЫБОР ГЕРОЕВ И РОЛИ
            </div>
            <div className="text-[10.5px] font-mono-tabular text-stone-400 flex items-center gap-2 mt-0.5">
              <span style={{ color: modeMeta.color }} className="font-semibold">
                {modeMeta.name}
              </span>
              <span className="text-stone-600">·</span>
              <span className={allRevealed ? 'text-emerald-300' : 'text-amber-200'}>
                {allRevealed ? 'Все команды выбрали героев' : `ИИ выбирает: ${aiReadyCount}/${totalAiToReveal}`}
              </span>
            </div>
          </div>

          {/* Dire Team (5 slots) */}
          <div className="flex items-center gap-1.5 w-full lg:w-auto justify-center lg:justify-end">
            {visibleRoles.map((r) => {
              const revealed = revealedKeys.has(`dire-${r}`);
              const hId = draft.dire[r];
              const hCfg = HERO_CLASSES[hId];
              const rm = ROLE_META[r];
              return (
                <div
                  key={`dir-${r}`}
                  title={`${rm.role}. ${rm.name} — Тьма`}
                  className={`relative w-[68px] sm:w-[82px] h-[54px] rounded-[2px] border flex flex-col items-center justify-center overflow-hidden ${
                    revealed ? 'border-rose-600/70 bg-[#1c1014]' : 'border-stone-700/80 bg-[#0b0f14]'
                  }`}
                >
                  <span
                    className="absolute top-0.5 left-1 text-[9px] font-mono-tabular font-bold leading-none"
                    style={{ color: rm.color }}
                  >
                    {r}
                  </span>
                  {revealed ? (
                    <>
                      <HeroEmblem classId={hId} team="dire" className="w-5 h-5" />
                      <span className="text-[9px] text-rose-100 truncate max-w-[92%] leading-tight mt-0.5">
                        {hCfg.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-[9.5px] text-stone-500 animate-pulse">Выбор...</span>
                  )}
                </div>
              );
            })}
            <span className="font-display text-[11px] tracking-[0.14em] text-rose-400 ml-1 hidden sm:inline uppercase">
              Тьма
            </span>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT: ROLE PICKER + HERO GRID + 3D PREVIEW */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-3">
          {/* Role Selection Bar (Positions 1–5) */}
          {!isDuel && (
            <div className="dota-panel rounded-[2px] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-display tracking-[0.12em] text-stone-300 uppercase">
                Ваша роль (союзники подстроятся):
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {ALL_ROLES.map((r) => {
                  const rm = ROLE_META[r];
                  const active = playerRole === r;
                  const lane = LANE_RU[getLaneForRole(r, 'radiant')];
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleSelectRole(r)}
                      className={`px-2.5 py-1.5 rounded-[2px] border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-[0_0_12px_rgba(245,185,66,0.25)]'
                          : 'bg-[#0b1016] border-stone-700/80 text-stone-300 hover:border-amber-400/60'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-[2px] font-mono-tabular text-xs font-extrabold flex items-center justify-center text-[#0a0e13]"
                        style={{ background: rm.color }}
                      >
                        {r}
                      </span>
                      <div className="leading-tight">
                        <div className="text-[11.5px] font-semibold whitespace-nowrap">{rm.name}</div>
                        <div className="text-[9.5px] text-stone-400 whitespace-nowrap">{lane}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hero Grid + Right 3D Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-3 items-start">
            {/* Hero Selection Grid */}
            <div className="dota-panel rounded-[2px] p-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {grouped.map((group) => (
                <div key={group.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 pb-1 border-b border-stone-800">
                    <AttributeGem attribute={group.key} className="w-3.5 h-3.5 shrink-0" />
                    <span
                      className="font-display text-[11px] tracking-[0.14em] uppercase"
                      style={{ color: group.color }}
                    >
                      {group.label}
                    </span>
                  </div>
                  {group.heroes.map((id) => {
                    const cfg = HERO_CLASSES[id];
                    const taken = heroTakenMap.get(id);
                    const isMe = taken?.isPlayer;
                    const isAiAlly = taken && !taken.isPlayer && taken.team === 'radiant';
                    const isAiEnemy = taken && taken.team === 'dire';
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handlePickHero(id)}
                        onMouseEnter={() => setHoveredHero(id)}
                        onMouseLeave={() => setHoveredHero(null)}
                        className={`relative flex items-center gap-2.5 p-2 rounded-[2px] text-left transition-all cursor-pointer border ${
                          isMe
                            ? 'bg-amber-500/18 border-amber-400 shadow-[0_0_12px_rgba(245,185,66,0.28)]'
                            : isAiAlly
                              ? 'bg-emerald-950/35 border-emerald-600/60 hover:border-amber-400/70'
                              : isAiEnemy
                                ? 'bg-rose-950/35 border-rose-600/60 hover:border-amber-400/70'
                                : 'dota-slot hover:border-amber-400/65'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-[2px] bg-[#090d12] border border-stone-700 flex items-center justify-center shrink-0">
                          <HeroEmblem classId={id} team={isAiEnemy ? 'dire' : 'radiant'} className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="font-display text-xs text-stone-100 truncate">{cfg.name}</div>
                          <div className="text-[10px] text-stone-400 truncate mt-0.5">{cfg.role}</div>
                        </div>
                        {taken && (
                          <span
                            className={`px-1.5 py-0.5 rounded-[2px] text-[9px] font-mono-tabular font-bold shrink-0 ${
                              isMe
                                ? 'bg-amber-400 text-[#0a0e13]'
                                : isAiAlly
                                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/50'
                                  : 'bg-rose-500/25 text-rose-200 border border-rose-500/50'
                            }`}
                          >
                            {isMe ? `ВЫ·${taken.role}` : `${isAiAlly ? 'СВ' : 'ТМ'}·${taken.role}`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Right Inspector: Live 3D Hero Portrait + Abilities */}
            <aside className="dota-panel rounded-[2px] overflow-hidden flex flex-col">
              <div className="relative h-[190px] bg-[#070b10] border-b border-stone-800">
                <HeroPortrait3D
                  classId={previewId}
                  team="radiant"
                  framing="full"
                  accentColor={previewHero.accentColor}
                  className="w-full h-full"
                />
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between pointer-events-none">
                  <div>
                    <div className="font-display text-base text-white dota-text-shadow leading-tight">
                      {previewHero.name}
                    </div>
                    <div className="text-[10px] text-amber-300 uppercase tracking-wider dota-text-shadow">
                      {previewHero.role}
                    </div>
                  </div>
                  <AttributeGem attribute={previewHero.attribute} className="w-5 h-5" />
                </div>
              </div>

              <div className="p-2.5 flex flex-col gap-1.5">
                {previewHero.abilities.map((ab) => {
                  const dmgLabel = ab.damageType === 'pure' ? 'Чистый' : ab.damageType === 'physical' ? 'Физ.' : 'Маг.';
                  const dmgColor = ab.damageType === 'pure' ? '#fde047' : ab.damageType === 'physical' ? '#fb923c' : '#60a5fa';
                  return (
                    <div
                      key={ab.id}
                      className="flex items-start gap-2.5 px-2 py-1.5 rounded-[2px] bg-[#0a0f14] border border-stone-800/80"
                    >
                      <div className="relative w-9 h-9 rounded-[2px] bg-[#0d141c] border border-stone-700/90 flex items-center justify-center shrink-0 overflow-hidden">
                        <AbilityIcon id={ab.id} color={ab.color} className="w-full h-full" />
                        {!ab.isPassive && (
                          <span className="absolute top-0 left-0 px-1 text-[8px] font-mono-tabular font-bold bg-black/80 text-amber-300 leading-tight">
                            {ab.key}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="flex items-baseline justify-between gap-1.5">
                          <span className="text-[11px] font-semibold text-stone-100 truncate">{ab.name}</span>
                          <span className="text-[9px] font-mono-tabular text-stone-400 shrink-0 flex items-center gap-1">
                            <span style={{ color: dmgColor }} className="font-semibold">{dmgLabel}</span>
                            <span>·</span>
                            {ab.isPassive ? (
                              <span className="text-emerald-300 font-semibold">Пасс.</span>
                            ) : (
                              <span>{ab.manaCost} МП · {ab.cooldown}с</span>
                            )}
                          </span>
                        </div>
                        {ab.hasPassiveComponent && (
                          <div className="text-[9px] text-amber-300/90 font-medium mt-0.5">Пассивная + Активная</div>
                        )}
                        <div className="text-[9.5px] text-stone-300/90 leading-snug mt-0.5">{ab.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>

          {/* STARTING ITEMS SHOP (PRE-GAME) */}
          <section className="dota-panel rounded-[2px] p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-800/90">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display text-xs tracking-[0.14em] text-amber-200 uppercase">
                  Стартовая закупка
                </span>
                <span className="text-[10px] text-emerald-300/90 bg-emerald-950/50 border border-emerald-700/50 px-1.5 py-0.5 rounded-[2px]">
                  +2 Observer Ward бесплатно
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#0a0f14] border border-amber-500/40 font-mono-tabular text-xs font-bold">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-300">{goldLeft}</span>
                  <span className="text-stone-500">/ {startGold}</span>
                </div>
                <button
                  type="button"
                  onClick={handleApplyPreset}
                  className="px-2.5 py-1 rounded-[2px] bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-[10.5px] font-display tracking-wider text-amber-200 uppercase flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Автозакуп</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearStarters}
                  disabled={startingItems.length === 0}
                  className="px-2 py-1 rounded-[2px] bg-[#121820] hover:bg-[#1c2430] disabled:opacity-40 disabled:cursor-not-allowed border border-stone-700 text-[10.5px] font-display tracking-wider text-stone-300 uppercase flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Очистить</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[290px_1fr] gap-3 items-start">
              {/* Purchased Loadout (6 slots) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] text-stone-400 uppercase tracking-wider">
                  <span>Стартовый инвентарь</span>
                  <span className="font-mono-tabular text-stone-300">{packedSlots.length}/6</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const slot = packedSlots[idx];
                    const def = slot ? ITEMS_BY_ID[slot.itemId] : undefined;
                    if (!slot || !def) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="h-11 rounded-[2px] bg-[#080c11] border border-dashed border-stone-700/80 flex items-center justify-center text-[9px] text-stone-600 font-mono-tabular"
                        >
                          {idx + 1}
                        </div>
                      );
                    }
                    return (
                      <button
                        key={`slot-${idx}-${slot.itemId}`}
                        type="button"
                        onClick={() => handleRemoveSlot(slot)}
                        title={`${def.name} (${def.cost} з.) — нажмите, чтобы убрать`}
                        className="relative h-11 rounded-[2px] bg-[#111923] border border-amber-500/60 hover:border-rose-400 hover:bg-rose-950/35 flex items-center justify-center cursor-pointer transition-colors group"
                      >
                        <ItemIcon id={def.id} color={def.color} className="w-7 h-7" />
                        {slot.count > 1 && (
                          <span className="absolute bottom-0.5 right-0.5 px-1 rounded-[1px] bg-[#0a0e13]/90 border border-stone-600 text-[8.5px] font-mono-tabular font-bold text-amber-200 leading-none">
                            ×{slot.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[9.5px] text-stone-500">
                  Нажмите на купленный предмет, чтобы вернуть золото.
                </div>
              </div>

              {/* Clickable Starting Items Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-9 gap-1.5">
                {starterShopItems.map((item) => {
                  const canAfford = goldLeft >= item.cost;
                  const hasRoom = canAddDraftItem(startingItems, item.id);
                  const canBuy = canAfford && hasRoom;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleBuyStarter(item.id)}
                      disabled={!canBuy}
                      title={`${item.name} — ${item.cost} з.\n${item.shortDesc}`}
                      className={`relative flex flex-col items-center justify-between p-1.5 rounded-[2px] border transition-all text-center ${
                        canBuy
                          ? 'bg-[#0b1118] border-stone-700/80 hover:border-amber-400 hover:bg-[#15202c] cursor-pointer'
                          : 'bg-[#080b0f] border-stone-800/70 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <ItemIcon id={item.id} color={item.color} className="w-6 h-6 shrink-0" />
                      <span className="text-[8.5px] text-stone-200 leading-tight line-clamp-1 w-full mt-0.5">
                        {item.name}
                      </span>
                      <span
                        className={`text-[9px] font-mono-tabular font-bold leading-none mt-0.5 ${
                          canAfford ? 'text-amber-300' : 'text-rose-400'
                        }`}
                      >
                        {item.cost}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* BOTTOM ACTION BAR */}
      <footer className="shrink-0 border-t border-stone-800 bg-[#0b1016]/96 px-3 sm:px-5 py-2.5">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-2 rounded-[2px] bg-[#141a22] hover:bg-[#1e2733] border border-stone-700 text-xs font-display tracking-wider text-stone-200 uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Назад</span>
            </button>
            <button
              type="button"
              onClick={handleRerollBots}
              className="px-3 py-2 rounded-[2px] bg-[#141a22] hover:bg-[#1e2733] border border-stone-700 text-xs font-display tracking-wider text-sky-200 uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Перевыбрать ботов</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 text-[11px] text-stone-300">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Вы: <strong className="text-amber-300">{HERO_CLASSES[playerHero].name}</strong> ·{' '}
              <span style={{ color: ROLE_META[playerRole].color }}>
                {playerRole}. {ROLE_META[playerRole].name} ({LANE_RU[getLaneForRole(playerRole, 'radiant')]})
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="dota-play-btn px-7 py-2.5 rounded-[2px] font-display text-sm tracking-[0.16em] uppercase flex items-center gap-2 cursor-pointer transition-transform active:scale-[0.985]"
          >
            <Swords className="w-4 h-4" />
            <span>В БОЙ</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
