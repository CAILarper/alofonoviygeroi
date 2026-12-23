import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Crosshair,
  Eye,
  Moon,
  Settings,
  Shield,
  Volume2,
  VolumeX,
  Coins,
  Swords,
  Search,
  Trophy,
  BookOpen,
  Link2,
  Users,
} from 'lucide-react';
import { HERO_CLASSES, HERO_CLASS_ORDER, ITEMS } from '../game/constants';
import { GAME_MODES, GameModeId, HeroClassId, PrimaryAttribute, ROLE_META, TeamRole } from '../game/types';
import { AbilityIcon, AttributeGem, HeroEmblem, ItemIcon } from './Icons';
import { HeroPortrait3D } from './HeroPortrait3D';

type MenuTab = 'home' | 'heroes' | 'guide';

interface TitleScreenProps {
  selectedClass: HeroClassId;
  playerRole?: TeamRole;
  onSelectClass: (id: HeroClassId) => void;
  gameMode: GameModeId;
  onSelectGameMode: (mode: GameModeId) => void;
  onStart: () => void;
  onDemoHero: () => void;
  onOpenSettings: () => void;
  onOpenOnline: () => void;
  onlineRoomCode?: string | null;
  muted: boolean;
  onToggleMute: () => void;
}

const ATTR_GROUPS: { key: PrimaryAttribute; label: string; color: string }[] = [
  { key: 'Strength', label: 'Сила', color: '#f87171' },
  { key: 'Agility', label: 'Ловкость', color: '#34d399' },
  { key: 'Intelligence', label: 'Интеллект', color: '#60a5fa' },
];

const ATTR_RU: Record<PrimaryAttribute, string> = {
  Strength: 'Сила',
  Agility: 'Ловкость',
  Intelligence: 'Интеллект',
};

const DMG_TYPE_META: Record<string, { label: string; color: string }> = {
  pure: { label: 'ЧИСТ', color: '#fde047' },
  physical: { label: 'ФИЗ', color: '#fb923c' },
  magical: { label: 'МАГ', color: '#60a5fa' },
};

const CONTROLS_GUIDE = [
  { key: 'ПКМ', desc: 'Ходить / Атаковать цель' },
  { key: 'Q / W / E / R', desc: 'Способности героя' },
  { key: 'Z X C V B N', desc: 'Активные предметы (3×2)' },
  { key: 'Ctrl + Q/W/E/R', desc: 'Прокачать способность' },
  { key: 'Alt + Кнопка', desc: 'Применить на себя (TP → База)' },
  { key: 'G', desc: 'Открыть / закрыть магазин' },
  { key: 'Tab', desc: 'Таблица счёта 5×5' },
  { key: 'F1 / Y', desc: 'Центр на героя / Привязка камеры' },
];

const MODE_BG_ACCENT: Record<GameModeId, string> = {
  classic: 'linear-gradient(90deg, rgba(17,28,24,0.96) 0%, rgba(30,82,62,0.72) 60%, rgba(52,211,153,0.28) 100%)',
  turbo: 'linear-gradient(90deg, rgba(28,22,12,0.96) 0%, rgba(92,62,18,0.75) 60%, rgba(245,185,66,0.32) 100%)',
  allmid: 'linear-gradient(90deg, rgba(12,24,36,0.96) 0%, rgba(22,72,110,0.78) 60%, rgba(56,189,248,0.3) 100%)',
  duel: 'linear-gradient(90deg, rgba(34,14,20,0.96) 0%, rgba(102,28,44,0.76) 60%, rgba(251,113,133,0.3) 100%)',
  demo: 'linear-gradient(90deg, rgba(22,20,10,0.96) 0%, rgba(92,70,18,0.78) 60%, rgba(250,204,21,0.32) 100%)',
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedClass,
  playerRole = 2,
  onSelectClass,
  gameMode,
  onSelectGameMode,
  onStart,
  onDemoHero,
  onOpenSettings,
  onOpenOnline,
  onlineRoomCode,
  muted,
  onToggleMute,
}) => {
  const [activeTab, setActiveTab] = useState<MenuTab>('home');
  const [tabHistory, setTabHistory] = useState<MenuTab[]>(['home']);
  const [histIdx, setHistIdx] = useState(0);
  const [hoveredId, setHoveredId] = useState<HeroClassId | null>(null);
  const [heroFilter, setHeroFilter] = useState('');
  const [showAllModes, setShowAllModes] = useState(false);

  const activeId = hoveredId ?? selectedClass;
  const hero = HERO_CLASSES[activeId];
  const selectedHero = HERO_CLASSES[selectedClass];
  const activeMode = GAME_MODES.find((m) => m.id === gameMode) ?? GAME_MODES[0];

  const navigateTab = (tab: MenuTab) => {
    if (tab === activeTab) return;
    const nextHist = [...tabHistory.slice(0, histIdx + 1), tab];
    setTabHistory(nextHist);
    setHistIdx(nextHist.length - 1);
    setActiveTab(tab);
  };

  const goBack = () => {
    if (histIdx <= 0) return;
    const next = histIdx - 1;
    setHistIdx(next);
    setActiveTab(tabHistory[next]);
  };

  const goForward = () => {
    if (histIdx >= tabHistory.length - 1) return;
    const next = histIdx + 1;
    setHistIdx(next);
    setActiveTab(tabHistory[next]);
  };

  const grouped = useMemo(
    () =>
      ATTR_GROUPS.map((grp) => ({
        ...grp,
        heroes: HERO_CLASS_ORDER.filter((id) => HERO_CLASSES[id].attribute === grp.key),
      })),
    [],
  );

  const filteredSidebarHeroes = useMemo(() => {
    const q = heroFilter.trim().toLowerCase();
    if (!q) return HERO_CLASS_ORDER;
    return HERO_CLASS_ORDER.filter((id) => {
      const cfg = HERO_CLASSES[id];
      return cfg.name.toLowerCase().includes(q) || cfg.role.toLowerCase().includes(q);
    });
  }, [heroFilter]);

  const guideItems = useMemo(
    () => ITEMS.filter((it) => !['dagon_2', 'dagon_3', 'dagon_4', 'dagon_5', 'diffusal_blade_2'].includes(it.id)).slice(0, 18),
    [],
  );

  const hpPct = Math.min(100, (hero.maxHp / 860) * 100);
  const dmgPct = Math.min(100, (hero.damage / 78) * 100);
  const armPct = Math.min(100, (hero.armor / 7.5) * 100);
  const spdPct = Math.min(100, (hero.moveSpeed / 7.2) * 100);

  const partySize = gameMode === 'duel' ? 1 : 5;
  const primaryModes = GAME_MODES.filter((m) => m.id === 'classic' || m.id === 'turbo');
  const extraModes = GAME_MODES.filter((m) => m.id === 'allmid' || m.id === 'duel');

  return (
    <div className="fixed inset-0 z-20 flex flex-col pointer-events-none select-none overflow-hidden">
      {/* Subtle edge vignette only — center stays crystal clear with live 3D arena (no center event!) */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            activeTab === 'home'
              ? 'radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(5,8,12,0.52) 100%)'
              : 'rgba(6,9,14,0.52)',
        }}
      />

      {/* === 1. TOP DOTA 2 CLIENT NAVIGATION BAR === */}
      <header className="relative z-30 h-[50px] w-full shrink-0 pointer-events-auto bg-gradient-to-b from-[#1e252e] via-[#12171d] to-[#0c1015] border-b border-[#2e353f] shadow-[0_6px_18px_rgba(0,0,0,0.75)] flex items-stretch justify-between">
        {/* Left Controls: Settings + Back/Forward + Iconic Orange Home Logo Tile */}
        <div className="flex items-stretch shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            title="Настройки (графика, звук, клавиши)"
            className="w-12 flex items-center justify-center text-stone-400 hover:text-stone-100 hover:bg-white/[0.04] cursor-pointer transition-colors"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>

          <div className="flex items-center px-1 border-r border-white/[0.06]">
            <button
              type="button"
              onClick={goBack}
              disabled={histIdx <= 0}
              aria-label="Назад"
              className="w-6 h-7 flex items-center justify-center text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goForward}
              disabled={histIdx >= tabHistory.length - 1}
              aria-label="Вперёд"
              className="w-6 h-7 flex items-center justify-center text-stone-400 hover:text-stone-100 disabled:opacity-30 cursor-pointer disabled:cursor-default"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Iconic Slanted Orange Dota-Style Emblem Tile (= Home) */}
          <button
            type="button"
            onClick={() => navigateTab('home')}
            title="Главная"
            className={`relative px-5 flex items-center justify-center cursor-pointer transition-all border-r border-black/80 ${
              activeTab === 'home'
                ? 'bg-gradient-to-b from-[#e06a3b] via-[#b8431e] to-[#7a240e] shadow-[inset_0_1px_0_rgba(255,215,180,0.45),0_0_20px_rgba(224,106,59,0.45)]'
                : 'bg-gradient-to-b from-[#2f2320] to-[#171211] hover:from-[#5e2f1e] hover:to-[#2b150e]'
            }`}
          >
            <span className="font-display text-sm tracking-[0.12em] text-amber-50 flex items-center gap-2 whitespace-nowrap">
              <span className="w-3 h-3 rotate-45 bg-amber-100/95 shadow-[0_0_8px_rgba(255,230,170,0.65)] shrink-0" />
              <span className="hidden sm:inline">ДРЕВНИЕ</span>
            </span>
          </button>

          {/* Slanted Navigation Tabs */}
          <nav className="flex items-stretch">
            {([
              { id: 'heroes', label: 'ГЕРОИ' },
              { id: 'guide', label: 'БАЗА ЗНАНИЙ' },
            ] as { id: MenuTab; label: string }[]).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTab(tab.id)}
                  className={`relative px-4 sm:px-6 flex items-center font-display text-xs sm:text-[13px] tracking-[0.12em] uppercase cursor-pointer transition-colors border-r border-white/[0.06] whitespace-nowrap ${
                    active
                      ? 'text-stone-50 bg-gradient-to-b from-[#29323e] to-[#161c24]'
                      : 'text-stone-300/80 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-amber-500/40 via-amber-300 to-amber-500/40" />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenOnline}
              className={`relative px-4 sm:px-5 flex items-center gap-1.5 font-display text-xs sm:text-[13px] tracking-[0.12em] uppercase cursor-pointer transition-colors border-r border-white/[0.06] whitespace-nowrap ${
                onlineRoomCode
                  ? 'text-emerald-300 bg-gradient-to-b from-[#17302a] to-[#0d1c18]'
                  : 'text-sky-300 hover:text-white hover:bg-sky-500/10'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{onlineRoomCode ? `ЛОББИ · ${onlineRoomCode}` : 'ОНЛАЙН'}</span>
            </button>
          </nav>
        </div>

        {/* Right Controls: Radiant/Dire + Quick Mute + Orange Exit/Reset Style Icon */}
        <div className="flex items-stretch shrink-0">
          <div className="hidden lg:flex items-center gap-2 px-4 border-l border-white/[0.06] text-[10.5px] font-display tracking-wider">
            <span className="text-emerald-400">СВЕТ</span>
            <span className="text-stone-500 font-mono-tabular">VS</span>
            <span className="text-rose-400">ТЬМА</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Включить звук' : 'Выключить звук'}
            className="w-11 flex items-center justify-center border-l border-white/[0.06] text-stone-300 hover:text-amber-300 hover:bg-white/[0.04] cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4 text-stone-500" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Графика и управление"
            className="hidden sm:flex items-center gap-1.5 px-3.5 border-l border-white/[0.06] text-amber-300 hover:bg-amber-500/10 cursor-pointer transition-colors text-xs font-mono-tabular font-bold"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{activeMode.shortTag.toUpperCase()}</span>
          </button>
        </div>
      </header>

      {/* === 2. MAIN BODY: LEFT PROFILE/ROSTER COLUMN + CLEAN CENTER + RIGHT PLAY DRAWER === */}
      <div className="flex-1 min-h-0 flex items-stretch justify-between relative">
        {/* === LEFT DOTA 2 SIDEBAR (Profile + 3D Hero Preview + Quick Hero Roster) === */}
        <aside className="hidden md:flex flex-col w-[262px] shrink-0 pointer-events-auto bg-gradient-to-b from-[#0b0f14]/96 via-[#0d1218]/94 to-[#080b0f]/98 border-r border-[#242b34] shadow-[8px_0_24px_rgba(0,0,0,0.65)]">
          {/* Player / Selected Hero Header Card */}
          <div className="p-2.5 flex items-center gap-2.5 border-b border-stone-800/80 bg-gradient-to-r from-[#182028] to-[#0f141a]">
            <button
              type="button"
              onClick={() => navigateTab('heroes')}
              className="w-12 h-12 rounded-[2px] border border-amber-400/55 bg-[#090d12] overflow-hidden shrink-0 cursor-pointer hover:border-amber-300"
              title="Открыть список героев"
            >
              <HeroPortrait3D
                classId={selectedClass}
                team="radiant"
                framing="bust"
                accentColor={selectedHero.accentColor}
                className="w-full h-full"
              />
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="font-display text-sm text-stone-50 truncate">
                {selectedHero.name}
              </div>
              <div className="text-[11px] text-emerald-400 font-medium mt-0.5 truncate">
                В главном меню
              </div>
            </div>
            <div
              className="w-8 h-8 rotate-45 border border-stone-600 bg-[#141a22] flex items-center justify-center shrink-0 mr-1"
              title={ATTR_RU[selectedHero.attribute]}
            >
              <div className="-rotate-45">
                <AttributeGem attribute={selectedHero.attribute} className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Live 3D Hero Showcase Window (matches top-left Dota 2 preview slot) */}
          <div className="relative h-[142px] shrink-0 border-b border-stone-800/80 bg-[#080c12] overflow-hidden">
            <HeroPortrait3D
              classId={activeId}
              team="radiant"
              framing="full"
              accentColor={hero.accentColor}
              className="w-full h-full"
            />
            <div className="absolute bottom-1.5 left-2 right-2 flex items-end justify-between pointer-events-none">
              <div className="min-w-0">
                <div className="text-[10px] font-mono-tabular uppercase text-amber-300/90 dota-text-shadow">
                  {hero.role}
                </div>
              </div>
              <div className="flex items-center gap-0.5">
                {hero.abilities.map((ab) => (
                  <span
                    key={ab.id}
                    className="w-5 h-5 rounded-[1px] bg-black/80 border border-stone-700/80 flex items-center justify-center"
                  >
                    <AbilityIcon id={ab.id} color={ab.color} className="w-3 h-3" />
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Hero Quick-Search Input (mirrors Dota 2 left search bar) */}
          <div className="px-2.5 py-2 border-b border-stone-800/75 bg-[#0a0e13]">
            <div className="relative">
              <input
                type="text"
                value={heroFilter}
                onChange={(e) => setHeroFilter(e.target.value)}
                placeholder="Поиск героя..."
                className="w-full h-7 pl-2.5 pr-7 bg-[#06080b] border border-stone-700/70 rounded-[1px] text-[11.5px] text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400/75"
              />
              <Search className="w-3.5 h-3.5 text-stone-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Scrollable Quick Hero Roster (clean real functional list replacing fake friends) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1.5 flex flex-col gap-0.5">
            <div className="px-1.5 py-1 text-[10px] font-display tracking-[0.14em] text-stone-400 uppercase flex items-center justify-between">
              <span>▾ ДОСТУПНО ГЕРОЕВ</span>
              <span className="font-mono-tabular text-stone-500">{filteredSidebarHeroes.length}</span>
            </div>
            {filteredSidebarHeroes.map((id) => {
              const cfg = HERO_CLASSES[id];
              const isSelected = id === selectedClass;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectClass(id)}
                  onMouseEnter={() => setHoveredId(id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`flex items-center gap-2.5 px-2 py-1.5 rounded-[1px] text-left cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#1c2833] border-l-2 border-amber-400'
                      : 'border-l-2 border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-[1px] border flex items-center justify-center shrink-0 bg-[#0b0f14]"
                    style={{
                      borderColor: isSelected ? cfg.accentColor : 'rgba(87,83,78,0.55)',
                    }}
                  >
                    <HeroEmblem classId={id} team="radiant" className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div
                      className={`text-xs font-semibold truncate ${
                        isSelected ? 'text-amber-200' : 'text-stone-200'
                      }`}
                    >
                      {cfg.name}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate mt-0.5">{cfg.role}</div>
                  </div>
                  <AttributeGem attribute={cfg.attribute} className="w-3.5 h-3.5 shrink-0 opacity-85" />
                </button>
              );
            })}
          </div>
        </aside>

        {/* === CENTER AREA: EMPTY ON HOME (LIVE 3D ARENA!), CONTENT ON ГЕРОИ / БАЗА ЗНАНИЙ === */}
        <main className="flex-1 min-w-0 flex flex-col justify-center p-3 sm:p-5 overflow-y-auto pointer-events-none">
          {activeTab === 'heroes' && (
            <div className="w-full max-w-[920px] mx-auto pointer-events-auto flex flex-col gap-3">
              {/* Compact Hero Grid */}
              <div className="dota-panel rounded-[2px] p-3 sm:p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                        const isSelected = selectedClass === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onSelectClass(id)}
                            onMouseEnter={() => setHoveredId(id)}
                            onMouseLeave={() => setHoveredId(null)}
                            className={`flex items-center gap-2 p-1.5 rounded-[2px] text-left cursor-pointer transition-all ${
                              isSelected ? 'dota-slot-active' : 'dota-slot hover:border-amber-400/50'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-[1px] bg-[#0c1117] border border-stone-700/80 flex items-center justify-center shrink-0">
                              <HeroEmblem classId={id} team="radiant" className="w-6 h-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-xs text-stone-100 truncate">
                                {cfg.name}
                              </div>
                              <div className="text-[10px] text-stone-400 truncate">{cfg.role}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Hero Stats & Abilities Inspector */}
              <div className="dota-panel rounded-[2px] p-3.5 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <AttributeGem attribute={hero.attribute} className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display text-base text-stone-50 truncate leading-tight">
                        {hero.name}
                      </div>
                      <div className="text-[10.5px] text-stone-400 truncate">{hero.role}</div>
                    </div>
                  </div>

                  <div className="text-[10.5px] font-mono-tabular text-stone-300 flex items-center gap-2.5">
                    <span className="flex items-center gap-1">
                      <Crosshair className="w-3 h-3" />
                      {hero.isRanged ? `${hero.attackRange}` : 'Ближ.'}
                    </span>
                    <span className="flex items-center gap-1 text-amber-200">
                      <Eye className="w-3 h-3" />
                      {hero.dayVision}
                    </span>
                    <span className="flex items-center gap-1 text-sky-300">
                      <Moon className="w-3 h-3" />
                      {hero.nightVision}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px] font-mono-tabular pt-1">
                    <div>
                      <div className="flex justify-between text-stone-400 mb-0.5">
                        <span>ХП</span>
                        <span className="text-emerald-300">{hero.maxHp}</span>
                      </div>
                      <div className="h-1.5 bg-stone-900">
                        <div className="h-full dota-hp-bar" style={{ width: `${hpPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-stone-400 mb-0.5">
                        <span>Урон</span>
                        <span className="text-amber-300">{hero.damage}</span>
                      </div>
                      <div className="h-1.5 bg-stone-900">
                        <div className="h-full bg-amber-500" style={{ width: `${dmgPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-stone-400 mb-0.5">
                        <span>Броня</span>
                        <span className="text-stone-100">{hero.armor.toFixed(1)}</span>
                      </div>
                      <div className="h-1.5 bg-stone-900">
                        <div className="h-full bg-slate-400" style={{ width: `${armPct}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-stone-400 mb-0.5">
                        <span>Скор.</span>
                        <span className="text-sky-300">{hero.moveSpeed.toFixed(1)}</span>
                      </div>
                      <div className="h-1.5 bg-stone-900">
                        <div className="h-full dota-mp-bar" style={{ width: `${spdPct}%` }} />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onDemoHero}
                    className="mt-1.5 w-full py-2 px-3 rounded-[2px] dota-gold-btn font-display text-[11px] tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.985]"
                  >
                    <Crosshair className="w-3.5 h-3.5 shrink-0" />
                    <span>Проба героя</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {hero.abilities.map((ab) => {
                    const dmgMeta = DMG_TYPE_META[ab.damageType] ?? {
                      label: ab.damageType,
                      color: '#94a3b8',
                    };
                    return (
                      <div
                        key={ab.id}
                        className="flex items-start gap-2.5 px-2.5 py-2 rounded-[2px] bg-[#0a0f14] border border-stone-800/80"
                      >
                        <div className="relative w-10 h-10 rounded-[2px] shrink-0 bg-[#0d141c] border border-stone-700/90 flex items-center justify-center overflow-hidden">
                          <AbilityIcon id={ab.id} color={ab.color} className="w-full h-full" />
                          {!ab.isPassive && (
                            <span className="absolute top-0 left-0 px-1 text-[8.5px] font-mono-tabular font-bold bg-black/80 text-amber-300 leading-tight">
                              {ab.key}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span className="text-xs font-semibold text-stone-100 truncate">
                              {ab.name}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-stone-400 shrink-0 flex items-center gap-1.5">
                              {ab.hasPassiveComponent && (
                                <>
                                  <span className="text-amber-300 font-semibold">Пасс. + Акт.</span>
                                  <span>·</span>
                                </>
                              )}
                              <span className="font-bold" style={{ color: dmgMeta.color }}>
                                {dmgMeta.label}
                              </span>
                              <span>·</span>
                              {ab.isPassive ? (
                                <span className="text-emerald-300 font-semibold">Пассивная</span>
                              ) : (
                                <span>
                                  {ab.manaCost} МП · {ab.cooldown}с
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-stone-300/90 leading-snug mt-0.5">
                            {ab.description}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="w-full max-w-[900px] mx-auto pointer-events-auto dota-panel rounded-[2px] p-4 flex flex-col gap-4">
              <div className="flex items-center gap-2 pb-2 border-b border-stone-800">
                <BookOpen className="w-4 h-4 text-amber-300" />
                <h2 className="font-display text-base tracking-[0.12em] text-amber-300 uppercase">
                  База знаний и управление
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                {CONTROLS_GUIDE.map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-2 py-1 border-b border-stone-800/75"
                  >
                    <span className="font-mono-tabular font-bold text-amber-300 whitespace-nowrap">
                      {row.key}
                    </span>
                    <span className="text-stone-300 text-right">{row.desc}</span>
                  </div>
                ))}
              </div>

              <div>
                <div className="text-[11px] font-display tracking-[0.12em] text-stone-400 uppercase mb-2">
                  Популярные предметы лавки
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {guideItems.map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center gap-2 px-2 py-1.5 bg-[#0a0f14] border border-stone-800/80 rounded-[2px]"
                    >
                      <ItemIcon id={it.id} color={it.color} className="w-5 h-5 shrink-0" />
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="text-[11px] font-semibold text-stone-100 truncate">
                          {it.name}
                        </div>
                        <div className="text-[9.5px] text-amber-300 font-mono-tabular">
                          {it.cost} зол.
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* === RIGHT DOTA 2 PLAY / MODE DRAWER (exact right-column structure from screenshot!) === */}
        <aside className="w-full max-w-[310px] sm:w-[300px] shrink-0 pointer-events-auto flex flex-col justify-end p-3 sm:p-3.5 bg-gradient-to-l from-[#0a0e14]/96 via-[#0c1118]/86 to-transparent">
          <div className="flex flex-col gap-1.5">
            {/* Upper Dota-style stacked utility/mode rows */}
            <button
              type="button"
              onClick={onOpenOnline}
              className={`w-full px-3 py-2 border text-left flex items-center justify-between text-[11.5px] font-display tracking-[0.12em] uppercase cursor-pointer transition-all ${
                onlineRoomCode
                  ? 'bg-[#133229]/94 border-emerald-400/80 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.28)]'
                  : 'bg-[#1b293f]/94 hover:bg-[#243857] border-sky-500/60 text-sky-100'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>{onlineRoomCode ? `ЛОББИ · ${onlineRoomCode}` : 'ОНЛАЙН (ПО ССЫЛКЕ)'}</span>
              </span>
              <ChevronRight className={`w-4 h-4 ${onlineRoomCode ? 'text-emerald-300' : 'text-sky-300'}`} />
            </button>

            <button
              type="button"
              onClick={() => navigateTab('heroes')}
              className="w-full px-3 py-2 bg-[#161c24]/92 hover:bg-[#1f2833] border border-stone-700/60 text-left flex items-center justify-between text-[11.5px] font-display tracking-[0.12em] text-stone-300 uppercase cursor-pointer transition-colors"
            >
              <span>ВЫБОР ГЕРОЯ</span>
              <Trophy className="w-3.5 h-3.5 text-amber-400/80" />
            </button>

            <button
              type="button"
              onClick={onDemoHero}
              className="w-full px-3 py-2 bg-[#2b220e]/92 hover:bg-[#3d3013] border border-amber-500/65 text-left flex items-center justify-between text-[11.5px] font-display tracking-[0.12em] text-amber-100 uppercase cursor-pointer transition-colors shadow-[0_0_12px_rgba(245,158,11,0.16)]"
            >
              <span className="flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>ПРОБА ГЕРОЯ</span>
              </span>
              <ChevronRight className="w-4 h-4 text-amber-300" />
            </button>

            <button
              type="button"
              onClick={() => onSelectGameMode('allmid')}
              className={`w-full px-3 py-2 border text-left flex items-center justify-between text-[11.5px] font-display tracking-[0.12em] uppercase cursor-pointer transition-all ${
                gameMode === 'allmid'
                  ? 'bg-[#3b4d78]/92 border-sky-400/80 text-white shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                  : 'bg-[#161c24]/92 hover:bg-[#1f2833] border-stone-700/60 text-stone-300'
              }`}
            >
              <span>ВСЕ НА МИД 5×5</span>
              {gameMode === 'allmid' && <ChevronRight className="w-4 h-4 text-sky-300" />}
            </button>

            <button
              type="button"
              onClick={() => onSelectGameMode('duel')}
              className={`w-full px-3 py-2 border text-left flex items-center justify-between text-[11.5px] font-display tracking-[0.12em] uppercase cursor-pointer transition-all ${
                gameMode === 'duel'
                  ? 'bg-[#6e2a3c]/92 border-rose-400/80 text-white shadow-[0_0_16px_rgba(251,113,133,0.28)]'
                  : 'bg-[#161c24]/92 hover:bg-[#1f2833] border-stone-700/60 text-stone-300'
              }`}
            >
              <span>ДУЭЛЬ 1×1</span>
              {gameMode === 'duel' && <ChevronRight className="w-4 h-4 text-rose-300" />}
            </button>

            {/* Iconic Highlighted Dota 2 "ОБЫЧНАЯ ИГРА" Drawer Block */}
            <div className="mt-1 border border-stone-600/80 bg-[#0d1218]/96 shadow-[0_8px_24px_rgba(0,0,0,0.75)] overflow-hidden">
              <div className="px-3 py-1.5 bg-gradient-to-b from-[#d8e1eb] to-[#b8c4d1] text-[#0c1118] font-display text-xs tracking-[0.12em] uppercase">
                ОБЫЧНАЯ ИГРА
              </div>

              <div className="flex flex-col divide-y divide-stone-800/90">
                {primaryModes.map((m) => {
                  const active = gameMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectGameMode(m.id)}
                      className="relative px-3 py-3 text-left flex items-center gap-2.5 cursor-pointer transition-all hover:brightness-110"
                      style={{
                        background: MODE_BG_ACCENT[m.id],
                        boxShadow: active ? `inset 0 0 0 1px ${m.color}` : undefined,
                      }}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-[1px] border flex items-center justify-center shrink-0 ${
                          active ? 'bg-white border-white' : 'border-stone-400/80 bg-black/50'
                        }`}
                      >
                        {active && <span className="w-2 h-2 bg-[#0b1117]" />}
                      </span>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="font-display text-sm tracking-wide text-white uppercase">
                          {m.id === 'classic' ? 'ALL PICK · 5×5' : 'TURBO · ×2'}
                        </div>
                        <div className="text-[10px] text-stone-200/85 truncate mt-0.5">
                          {m.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Expandable Extra Modes Strip */}
              <button
                type="button"
                onClick={() => setShowAllModes((v) => !v)}
                className="w-full px-3 py-1.5 bg-[#090d12] hover:bg-[#131922] text-[10px] font-display tracking-[0.12em] text-stone-300 uppercase flex items-center gap-1.5 cursor-pointer border-t border-stone-800"
              >
                {showAllModes ? (
                  <ChevronDown className="w-3 h-3 text-stone-400" />
                ) : (
                  <ChevronRight className="w-3 h-3 text-stone-400" />
                )}
                <span>ПОКАЗАТЬ ВСЕ РЕЖИМЫ</span>
              </button>

              {showAllModes && (
                <div className="flex flex-col divide-y divide-stone-800/80 border-t border-stone-800">
                  {extraModes.map((m) => {
                    const active = gameMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectGameMode(m.id)}
                        className="px-3 py-2 text-left flex items-center gap-2 cursor-pointer hover:brightness-110"
                        style={{
                          background: MODE_BG_ACCENT[m.id],
                          boxShadow: active ? `inset 0 0 0 1px ${m.color}` : undefined,
                        }}
                      >
                        <span
                          className={`w-3 h-3 rounded-[1px] border flex items-center justify-center shrink-0 ${
                            active ? 'bg-white border-white' : 'border-stone-400/80 bg-black/50'
                          }`}
                        >
                          {active && <span className="w-1.5 h-1.5 bg-[#0b1117]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-xs text-white">{m.name}</div>
                          <div className="text-[9.5px] text-stone-200/80 truncate">{m.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Meta Line Right Above Green Play Button */}
            <div className="mt-1 px-0.5 flex items-center justify-between text-[10px] font-mono-tabular text-stone-400 uppercase tracking-wider">
              <span className="truncate">
                {selectedHero.name}
                {gameMode !== 'duel' && (
                  <span style={{ color: ROLE_META[playerRole].color }} className="ml-1.5 font-bold">
                    · {playerRole} {ROLE_META[playerRole].shortName}
                  </span>
                )}
              </span>
              <span style={{ color: activeMode.color }} className="font-bold shrink-0">
                {activeMode.shortTag}
              </span>
            </div>

            {/* Iconic Bottom-Right Emerald Dota 2 PLAY Button */}
            <button
              type="button"
              onClick={onStart}
              className="dota-play-btn w-full py-3 px-6 rounded-[2px] font-display text-lg tracking-[0.16em] uppercase cursor-pointer transition-transform active:scale-[0.985] flex items-center justify-center gap-2.5"
            >
              <Swords className="w-5 h-5" />
              <span>ИГРАТЬ</span>
            </button>
          </div>
        </aside>
      </div>

      {/* === 3. BOTTOM DOTA 2 STRIP (5-Slot Party Bar + Controls Hint) === */}
      <footer className="relative z-30 h-[44px] shrink-0 pointer-events-auto bg-[#090d12]/96 border-t border-stone-800/90 px-3 flex items-center justify-between gap-4">
        {/* Left: 5-Slot Party Bar matching Dota 2 bottom-left */}
        <div className="flex items-center gap-1.5 shrink-0">
          {Array.from({ length: 5 }).map((_, i) => {
            const isPlayerSlot = i === 0;
            const disabledSlot = i >= partySize;
            return (
              <button
                key={i}
                type="button"
                onClick={() => isPlayerSlot && navigateTab('heroes')}
                title={
                  isPlayerSlot
                    ? `${selectedHero.name} — нажми чтобы сменить`
                    : disabledSlot
                      ? 'В режиме 1×1 союзников нет'
                      : 'Союзник (бот)'
                }
                className={`w-8 h-8 rounded-[1px] flex items-center justify-center border transition-colors ${
                  isPlayerSlot
                    ? 'border-amber-400 bg-[#13202c] shadow-[0_0_8px_rgba(245,185,66,0.35)] cursor-pointer'
                    : disabledSlot
                      ? 'border-stone-800/50 bg-[#0b0f14]/40 opacity-30 cursor-default'
                      : 'border-stone-700/80 bg-[#141a22] cursor-default'
                }`}
              >
                {isPlayerSlot ? (
                  <HeroEmblem classId={selectedClass} team="radiant" className="w-5 h-5" />
                ) : (
                  <Shield className="w-3.5 h-3.5 text-stone-600" />
                )}
              </button>
            );
          })}
          <span className="hidden sm:inline ml-1 text-[10px] font-mono-tabular text-stone-400 uppercase tracking-wider">
            {partySize}×{partySize}
          </span>
        </div>

        {/* Center: Clean Controls Line (mirrors bottom chat bar shape cleanly) */}
        <div className="flex-1 max-w-[680px] h-7 px-3 bg-[#0e1319] border border-stone-800/90 rounded-[1px] hidden lg:flex items-center justify-center gap-3 text-[11px] text-stone-300/90 truncate">
          <span className="text-sky-300 font-semibold">(Арена)</span>
          <span>ПКМ — ход / атака</span>
          <span className="text-stone-600">·</span>
          <span>Q W E R — скиллы</span>
          <span className="text-stone-600">·</span>
          <span>Z–N — предметы</span>
          <span className="text-stone-600">·</span>
          <span>G — магазин</span>
          <span className="text-stone-600">·</span>
          <span>Tab — счёт</span>
        </div>

        {/* Right: Quick Launch Status Mirror */}
        <div className="text-[10.5px] font-mono-tabular text-stone-400 shrink-0 hidden sm:block">
          Готов к бою
        </div>
      </footer>
    </div>
  );
};
