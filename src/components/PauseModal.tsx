import React from 'react';
import { Play, RotateCcw, Users, Shield, Settings } from 'lucide-react';
import { HERO_CLASSES } from '../game/constants';
import { HeroClassId } from '../game/types';
import { HeroPortrait3D } from './HeroPortrait3D';

interface PauseModalProps {
  selectedClass: HeroClassId;
  isOnline?: boolean;
  isOnlineHost?: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnToLobby?: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

const CONTROLS_LIST: { key: string; desc: string }[] = [
  { key: 'ПКМ', desc: 'Ходить / Атаковать' },
  { key: 'Q W E R', desc: 'Способности героя' },
  { key: 'Z X C V B N', desc: 'Предметы (3×2)' },
  { key: 'Ctrl + Q/W/E/R', desc: 'Прокачать навык' },
  { key: 'Alt + Кнопка', desc: 'На себя (TP → База)' },
  { key: 'G', desc: 'Открыть магазин' },
  { key: 'Tab', desc: 'Таблица счёта 5×5' },
  { key: 'F1 / Y', desc: 'Центр / Фикс камеры' },
  { key: 'СКМ / Края', desc: 'Двигать камеру' },
  { key: 'Esc', desc: 'Пауза / Закрыть' },
];

export const PauseModal: React.FC<PauseModalProps> = ({
  selectedClass,
  isOnline = false,
  isOnlineHost = false,
  onResume,
  onRestart,
  onReturnToLobby,
  onOpenSettings,
  onQuitToTitle,
}) => {
  const heroCfg = HERO_CLASSES[selectedClass];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4">
      <div className="dota-panel w-full max-w-md rounded-[3px] overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-transparent via-amber-400/90 to-transparent" />

        <div className="p-6 text-center">
          {/* Live 3D Character Preview in Pause Menu */}
          <div className="flex flex-col items-center mb-3">
            <div
              className="w-24 h-24 rounded-[3px] border overflow-hidden mb-2"
              style={{
                borderColor: heroCfg.accentColor,
                boxShadow: `0 0 22px ${heroCfg.accentColor}30`,
              }}
            >
              <HeroPortrait3D
                classId={selectedClass}
                team="radiant"
                framing="full"
                accentColor={heroCfg.accentColor}
                className="w-full h-full"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-mono-tabular tracking-[0.2em] text-amber-300/90">
              <Shield className="w-3.5 h-3.5" />
              <span>{heroCfg.name.toUpperCase()}</span>
            </div>
          </div>

          <h2 className="font-display text-3xl text-stone-100 dota-title-shadow tracking-[0.1em]">
            ПАУЗА
          </h2>

          <div className="dota-divider my-4" />

          <div className="flex flex-col gap-2.5">
            <button
              onClick={onResume}
              className="dota-play-btn py-3 px-5 rounded-[2px] font-display text-base tracking-[0.12em] cursor-pointer flex items-center justify-center gap-2 transition-transform active:scale-[0.985]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>ПРОДОЛЖИТЬ</span>
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={isOnline ? (onReturnToLobby ?? onRestart) : onRestart}
                className="dota-slot hover:border-amber-400/70 py-2.5 px-2 rounded-[2px] text-xs font-semibold text-stone-100 cursor-pointer flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{isOnline ? (isOnlineHost ? 'В лобби' : 'Лобби') : 'Заново'}</span>
              </button>
              <button
                onClick={onOpenSettings}
                className="dota-slot hover:border-amber-400/70 py-2.5 px-2 rounded-[2px] text-xs font-semibold text-stone-100 cursor-pointer flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                <span>Настройки</span>
              </button>
              <button
                onClick={onQuitToTitle}
                className="dota-slot hover:border-amber-400/70 py-2.5 px-2 rounded-[2px] text-xs font-semibold text-stone-100 cursor-pointer flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Меню</span>
              </button>
            </div>
          </div>

          <div className="dota-divider my-4" />

          <div className="text-left">
            <div className="text-[11px] font-display tracking-[0.16em] text-amber-200/85 mb-2 text-center">
              УПРАВЛЕНИЕ
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {CONTROLS_LIST.map((c) => (
                <div
                  key={c.key}
                  className="flex items-center justify-between gap-2 py-1 border-b border-stone-800/75"
                >
                  <span className="font-mono-tabular font-bold text-amber-300 whitespace-nowrap text-[11px]">
                    {c.key}
                  </span>
                  <span className="text-stone-300 text-right truncate text-[11px]">{c.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
