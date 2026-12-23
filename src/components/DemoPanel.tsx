import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Crosshair,
  Flame,
  LogOut,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserPlus,
  Users,
  Waves,
  Zap,
} from 'lucide-react';
import { HERO_CLASSES, HERO_CLASS_ORDER } from '../game/constants';
import { HeroClassId, HudSnapshot } from '../game/types';
import { HeroEmblem } from './Icons';

interface DemoPanelProps {
  demo: NonNullable<HudSnapshot['demo']>;
  currentHeroId: HeroClassId;
  onLevelUp: () => void;
  onMaxLevel: () => void;
  onRefresh: () => void;
  onToggleFreeSpells: () => void;
  onToggleInvuln: () => void;
  onToggleEnemyAi: () => void;
  onToggleAutoWaves: () => void;
  onAddGold: () => void;
  onSpawnDummy: () => void;
  onSpawnEnemy: (classId?: HeroClassId) => void;
  onSpawnAlly: (classId?: HeroClassId) => void;
  onSpawnWave: () => void;
  onClearSpawns: () => void;
  onResetDps: () => void;
  onSwapHero: (classId: HeroClassId) => void;
  onExit: () => void;
}

export const DemoPanel: React.FC<DemoPanelProps> = ({
  demo,
  currentHeroId,
  onLevelUp,
  onMaxLevel,
  onRefresh,
  onToggleFreeSpells,
  onToggleInvuln,
  onToggleEnemyAi,
  onToggleAutoWaves,
  onAddGold,
  onSpawnDummy,
  onSpawnEnemy,
  onSpawnAlly,
  onSpawnWave,
  onClearSpawns,
  onResetDps,
  onSwapHero,
  onExit,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [swapMode, setSwapMode] = useState<'none' | 'swap' | 'enemy' | 'ally'>('none');

  if (collapsed) {
    return (
      <div className="fixed left-2 top-16 z-30 pointer-events-auto">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="dota-panel px-2.5 py-2 rounded-[2px] flex items-center gap-1.5 text-amber-300 hover:border-amber-400/70 cursor-pointer shadow-lg"
          title="Открыть панель пробы героя"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="font-display text-[10.5px] tracking-wider uppercase">Проба</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed left-2 top-14 z-30 w-[238px] max-h-[calc(100vh-210px)] overflow-y-auto pointer-events-auto dota-panel rounded-[3px] shadow-[0_12px_32px_rgba(0,0,0,0.75)] flex flex-col">
      {/* Header */}
      <div className="px-2.5 py-2 bg-[#0c1219] border-b border-amber-500/35 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-display text-[11px] tracking-[0.14em] text-amber-200 uppercase truncate">
            Проба героя
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="text-stone-400 hover:text-stone-100 cursor-pointer p-0.5"
          title="Свернуть"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Dummy DPS Meter */}
      <div className="px-2.5 py-2 bg-[#090d12] border-b border-stone-800/90 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] font-display tracking-[0.12em] text-stone-400 uppercase flex items-center gap-1">
            <Crosshair className="w-3 h-3 text-amber-400" />
            Манекен
          </span>
          <button
            type="button"
            onClick={onResetDps}
            className="text-[9px] text-stone-500 hover:text-amber-300 cursor-pointer uppercase"
          >
            сброс
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1 font-mono-tabular text-center">
          <div className="bg-[#10161e] border border-stone-800 rounded-[2px] py-1 px-0.5">
            <div className="text-[8px] text-stone-500 uppercase">Урон</div>
            <div className="text-[11px] font-bold text-amber-300">{demo.dummyLastDmg}</div>
          </div>
          <div className="bg-[#10161e] border border-stone-800 rounded-[2px] py-1 px-0.5">
            <div className="text-[8px] text-stone-500 uppercase">DPS</div>
            <div className="text-[11px] font-bold text-emerald-300">{demo.dummyDps}</div>
          </div>
          <div className="bg-[#10161e] border border-stone-800 rounded-[2px] py-1 px-0.5">
            <div className="text-[8px] text-stone-500 uppercase">Всего</div>
            <div className="text-[11px] font-bold text-sky-300">{demo.dummyTotalDmg}</div>
          </div>
        </div>
      </div>

      {/* Hero progression controls */}
      <div className="p-2 flex flex-col gap-1.5 border-b border-stone-800/80">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onLevelUp}
            className="dota-slot hover:border-amber-400/70 rounded-[2px] px-2 py-1.5 text-[10.5px] font-display tracking-wide text-stone-100 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Zap className="w-3 h-3 text-amber-300 shrink-0" />
            <span>Ур. +1</span>
          </button>
          <button
            type="button"
            onClick={onMaxLevel}
            className="dota-gold-btn rounded-[2px] px-2 py-1.5 text-[10.5px] font-display tracking-wide flex items-center justify-center gap-1 cursor-pointer"
          >
            <Flame className="w-3 h-3 shrink-0" />
            <span>Макс. 30</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            className="dota-slot hover:border-emerald-400/70 rounded-[2px] px-2 py-1.5 text-[10.5px] font-display tracking-wide text-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 shrink-0" />
            <span>Сброс КД</span>
          </button>
          <button
            type="button"
            onClick={onAddGold}
            className="dota-slot hover:border-amber-400/70 rounded-[2px] px-2 py-1.5 text-[10.5px] font-display tracking-wide text-amber-200 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Coins className="w-3 h-3 shrink-0" />
            <span>+10k зол.</span>
          </button>
        </div>
      </div>

      {/* Sandbox toggles */}
      <div className="p-2 flex flex-col gap-1 border-b border-stone-800/80">
        {[
          {
            label: 'Свободные касты',
            active: demo.freeSpells,
            onClick: onToggleFreeSpells,
            icon: <Sparkles className="w-3 h-3 shrink-0" />,
            activeCls: 'bg-sky-900/70 border-sky-400/80 text-sky-100',
          },
          {
            label: 'Бессмертие',
            active: demo.invulnerable,
            onClick: onToggleInvuln,
            icon: <Shield className="w-3 h-3 shrink-0" />,
            activeCls: 'bg-emerald-900/70 border-emerald-400/80 text-emerald-100',
          },
          {
            label: 'ИИ у врагов',
            active: demo.enemyAiActive,
            onClick: onToggleEnemyAi,
            icon: <Swords className="w-3 h-3 shrink-0" />,
            activeCls: 'bg-rose-900/70 border-rose-400/80 text-rose-100',
          },
          {
            label: 'Авто-волны крипов',
            active: demo.autoWaves,
            onClick: onToggleAutoWaves,
            icon: <Waves className="w-3 h-3 shrink-0" />,
            activeCls: 'bg-amber-900/65 border-amber-400/80 text-amber-100',
          },
        ].map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={t.onClick}
            className={`w-full px-2 py-1.5 rounded-[2px] border text-[10.5px] font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              t.active
                ? t.activeCls
                : 'bg-[#0b1016] border-stone-800 text-stone-300 hover:border-stone-600'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {t.icon}
              <span className="truncate">{t.label}</span>
            </span>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                t.active ? 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.85)]' : 'bg-stone-600'
              }`}
            />
          </button>
        ))}
      </div>

      {/* Spawn controls */}
      <div className="p-2 flex flex-col gap-1.5 border-b border-stone-800/80">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onSpawnDummy}
            className="dota-slot hover:border-amber-400/70 rounded-[2px] px-2 py-1.5 text-[10px] font-display tracking-wide text-amber-100 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Crosshair className="w-3 h-3 shrink-0" />
            <span>Манекен</span>
          </button>
          <button
            type="button"
            onClick={onSpawnWave}
            className="dota-slot hover:border-sky-400/70 rounded-[2px] px-2 py-1.5 text-[10px] font-display tracking-wide text-sky-100 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Waves className="w-3 h-3 shrink-0" />
            <span>Волна</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onSpawnEnemy()}
            onContextMenu={(e) => {
              e.preventDefault();
              setSwapMode((m) => (m === 'enemy' ? 'none' : 'enemy'));
            }}
            className="bg-rose-950/70 hover:bg-rose-900/75 border border-rose-500/50 rounded-[2px] px-2 py-1.5 text-[10px] font-display tracking-wide text-rose-100 flex items-center justify-center gap-1 cursor-pointer"
            title="Клик — спавн врага (ПКМ — выбрать героя)"
          >
            <UserPlus className="w-3 h-3 shrink-0" />
            <span>+ Враг</span>
          </button>
          <button
            type="button"
            onClick={() => onSpawnAlly()}
            onContextMenu={(e) => {
              e.preventDefault();
              setSwapMode((m) => (m === 'ally' ? 'none' : 'ally'));
            }}
            className="bg-emerald-950/70 hover:bg-emerald-900/75 border border-emerald-500/50 rounded-[2px] px-2 py-1.5 text-[10px] font-display tracking-wide text-emerald-100 flex items-center justify-center gap-1 cursor-pointer"
            title="Клик — спавн союзника (ПКМ — выбрать героя)"
          >
            <Users className="w-3 h-3 shrink-0" />
            <span>+ Союзник</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setSwapMode((m) => (m === 'swap' ? 'none' : 'swap'))}
            className={`rounded-[2px] px-2 py-1.5 text-[10px] font-display tracking-wide border flex items-center justify-center gap-1 cursor-pointer ${
              swapMode === 'swap'
                ? 'bg-amber-900/60 border-amber-400 text-amber-100'
                : 'dota-slot text-stone-200 hover:border-amber-400/60'
            }`}
          >
            <span>Сменить героя</span>
          </button>
          <button
            type="button"
            onClick={onClearSpawns}
            className="dota-slot hover:border-rose-400/60 rounded-[2px] px-2 py-1.5 text-[10px] font-display tracking-wide text-stone-300 hover:text-rose-200 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3 shrink-0" />
            <span>Очистить</span>
          </button>
        </div>

        {swapMode !== 'none' && (
          <div className="mt-1 p-1.5 bg-[#070b10] border border-stone-700/80 rounded-[2px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-[9px] font-display tracking-wider uppercase text-stone-400">
              <span>
                {swapMode === 'swap'
                  ? 'Выбрать своего героя'
                  : swapMode === 'enemy'
                    ? 'Спавн врага'
                    : 'Спавн союзника'}
              </span>
              <button
                type="button"
                onClick={() => setSwapMode('none')}
                className="text-stone-500 hover:text-stone-200 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {HERO_CLASS_ORDER.map((id) => {
                const cfg = HERO_CLASSES[id];
                const isCurr = swapMode === 'swap' && id === currentHeroId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (swapMode === 'swap') onSwapHero(id);
                      else if (swapMode === 'enemy') onSpawnEnemy(id);
                      else onSpawnAlly(id);
                      setSwapMode('none');
                    }}
                    title={cfg.name}
                    className={`h-8 rounded-[2px] border flex items-center justify-center cursor-pointer transition-colors ${
                      isCurr
                        ? 'border-amber-400 bg-amber-900/40'
                        : 'border-stone-700 bg-[#0d131a] hover:border-amber-400/70'
                    }`}
                  >
                    <HeroEmblem
                      classId={id}
                      team={swapMode === 'enemy' ? 'dire' : 'radiant'}
                      className="w-5 h-5"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Exit Demo Button */}
      <div className="p-2">
        <button
          type="button"
          onClick={onExit}
          className="w-full py-1.5 rounded-[2px] bg-[#141a22] hover:bg-rose-950/70 border border-stone-700 hover:border-rose-500/60 text-stone-200 hover:text-rose-100 font-display text-[10.5px] tracking-[0.12em] uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Выйти из пробы</span>
        </button>
      </div>
    </div>
  );
};
