import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Settings, Volume2, X } from 'lucide-react';
import { ITEMS } from '../game/constants';
import { GameSettings, GraphicsQuality, KeybindsConfig, VoicePhrasesMode } from '../game/types';
import { ItemIcon } from './Icons';

export type SettingsTabId = 'graphics' | 'audio' | 'keys';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
  keybinds: KeybindsConfig;
  cameraLocked: boolean;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetSettings: () => void;
  onUpdateKeybinds: (next: KeybindsConfig) => void;
  onResetKeybinds: () => void;
  onToggleCameraLock: () => void;
  onPreviewVoiceLine?: () => void;
  initialTab?: SettingsTabId;
}

type RebindTarget =
  | { type: 'ability'; key: 'Q' | 'W' | 'E' | 'R' }
  | { type: 'item'; idx: number }
  | { type: 'shop' }
  | { type: 'glyph' }
  | { type: 'unit'; field: 'selectHero' | 'selectAllUnits' | 'selectCourier' | 'courierDeliver' | 'selectOtherUnits' }
  | { type: 'controlGroup'; idx: number }
  | null;

function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'SPC';
  if (code === 'Backquote') return '`';
  return code;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  keybinds,
  cameraLocked,
  onUpdateSettings,
  onResetSettings,
  onUpdateKeybinds,
  onResetKeybinds,
  onToggleCameraLock,
  onPreviewVoiceLine,
  initialTab = 'graphics',
}) => {
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>(initialTab);
  const [rebinding, setRebinding] = useState<RebindTarget>(null);

  useEffect(() => {
    if (open) {
      setSettingsTab(initialTab);
      setRebinding(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (rebinding) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          setRebinding(null);
          return;
        }
        const next: KeybindsConfig = {
          abilities: { ...keybinds.abilities },
          items: [...keybinds.items] as [string, string, string, string, string, string],
          shop: keybinds.shop,
          glyph: keybinds.glyph,
          selectHero: keybinds.selectHero,
          selectAllUnits: keybinds.selectAllUnits,
          selectCourier: keybinds.selectCourier,
          courierDeliver: keybinds.courierDeliver,
          selectOtherUnits: keybinds.selectOtherUnits,
          controlGroups: [...keybinds.controlGroups] as [string, string, string, string, string, string, string, string, string],
          quickcastItems: { ...keybinds.quickcastItems },
        };
        if (rebinding.type === 'ability') {
          next.abilities[rebinding.key] = e.code;
        } else if (rebinding.type === 'item') {
          next.items[rebinding.idx] = e.code;
        } else if (rebinding.type === 'shop') {
          next.shop = e.code;
        } else if (rebinding.type === 'glyph') {
          next.glyph = e.code;
        } else if (rebinding.type === 'unit') {
          next[rebinding.field] = e.code;
        } else if (rebinding.type === 'controlGroup') {
          next.controlGroups[rebinding.idx] = e.code;
        }
        onUpdateKeybinds(next);
        setRebinding(null);
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, rebinding, keybinds, onUpdateKeybinds, onClose]);

  const quickcastableItems = useMemo(
    () =>
      ITEMS.filter(
        (it) =>
          it.active &&
          (it.active.targetType === 'point' ||
            it.active.targetType === 'unit' ||
            it.active.targetType === 'enemy' ||
            it.active.targetType === 'tp' ||
            it.active.targetType === 'tree') &&
          !['dagon_2', 'dagon_3', 'dagon_4', 'dagon_5', 'diffusal_blade_2'].includes(it.id),
      ),
    [],
  );

  const toggleItemQuickcast = (itemId: string, current: boolean) => {
    const nextQc = { ...keybinds.quickcastItems };
    if (itemId === 'dagon_1') {
      for (const lvl of ['dagon_1', 'dagon_2', 'dagon_3', 'dagon_4', 'dagon_5']) {
        nextQc[lvl] = !current;
      }
    } else if (itemId === 'diffusal_blade') {
      nextQc['diffusal_blade'] = !current;
      nextQc['diffusal_blade_2'] = !current;
    } else {
      nextQc[itemId] = !current;
    }
    onUpdateKeybinds({
      abilities: { ...keybinds.abilities },
      items: [...keybinds.items] as [string, string, string, string, string, string],
      shop: keybinds.shop,
      glyph: keybinds.glyph,
      selectHero: keybinds.selectHero,
      selectAllUnits: keybinds.selectAllUnits,
      selectCourier: keybinds.selectCourier,
      courierDeliver: keybinds.courierDeliver,
      selectOtherUnits: keybinds.selectOtherUnits,
      controlGroups: [...keybinds.controlGroups] as [string, string, string, string, string, string, string, string, string],
      quickcastItems: nextQc,
    });
  };

  if (!open) return null;

  const shopKeyLabel = formatKeyCode(keybinds.shop);
  const glyphKeyLabel = formatKeyCode(keybinds.glyph);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 pointer-events-auto"
      data-rebinding={rebinding ? 'true' : undefined}
    >
      <div className="dota-panel w-full max-w-xl max-h-[86vh] flex flex-col rounded-[3px] overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-amber-400/80 to-transparent shrink-0" />
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-stone-800 bg-[#0d1218] shrink-0">
          <div className="flex items-center gap-2 font-display text-sm tracking-[0.12em] text-amber-300">
            <Settings className="w-4 h-4" />
            <span>НАСТРОЙКИ</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setRebinding(null);
              onClose();
            }}
            className="text-stone-400 hover:text-stone-100 cursor-pointer p-0.5"
            aria-label="Закрыть настройки"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dota 2 Style Top Tabs */}
        <div className="grid grid-cols-3 border-b border-stone-800 bg-[#0a0f14] shrink-0">
          {([
            { id: 'graphics', label: 'Графика' },
            { id: 'audio', label: 'Звук и игра' },
            { id: 'keys', label: 'Управление' },
          ] as const).map((tab) => {
            const active = settingsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setRebinding(null);
                  setSettingsTab(tab.id);
                }}
                className={`py-2.5 text-xs font-display tracking-[0.1em] uppercase cursor-pointer transition-colors border-b-2 ${
                  active
                    ? 'text-amber-300 border-amber-400 bg-amber-500/10'
                    : 'text-stone-400 hover:text-stone-100 border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 flex flex-col gap-3 text-xs overflow-y-auto">
          {settingsTab === 'graphics' && (
            <>
              <div>
                <div className="text-[10.5px] font-display tracking-[0.14em] text-stone-400 mb-2 uppercase">
                  Качество графики
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {([
                    { id: 'low', label: 'Низкое', hint: 'Макс FPS, без теней' },
                    { id: 'medium', label: 'Среднее', hint: 'Баланс FPS, без теней' },
                    { id: 'high', label: 'Высокое', hint: 'Эффекты и тени' },
                    { id: 'ultra', label: 'Ультра', hint: 'Макс тени и детали' },
                  ] as { id: GraphicsQuality; label: string; hint: string }[]).map((preset) => {
                    const active = settings.quality === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            quality: preset.id,
                            shadows: preset.id === 'high' || preset.id === 'ultra',
                          })
                        }
                        className={`p-2.5 rounded-[2px] text-center cursor-pointer transition-all ${
                          active
                            ? 'dota-slot-active text-amber-200'
                            : 'dota-slot text-stone-200 hover:border-amber-400/60'
                        }`}
                      >
                        <div className="font-display text-xs tracking-wide">{preset.label}</div>
                        <div className="text-[9.5px] text-stone-400 mt-0.5 leading-tight">
                          {preset.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#0a0f14] border border-stone-800/80 rounded-[2px] px-3 py-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-stone-200 font-medium">Яркость экрана</span>
                  <span className="font-mono-tabular text-amber-300 font-bold tabular-nums">
                    {Math.round((settings.brightness ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={160}
                  step={5}
                  value={Math.round((settings.brightness ?? 1) * 100)}
                  onChange={(e) =>
                    onUpdateSettings({ brightness: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                {(() => {
                  const highOrUltra = settings.quality === 'high' || settings.quality === 'ultra';
                  const shadowsEffective = settings.shadows && highOrUltra;
                  return ([
                    { key: 'shadows', label: 'Тени от солнца и зданий (Высокое / Ультра)', val: shadowsEffective },
                    { key: 'screenShake', label: 'Тряска экрана при ударах', val: settings.screenShake },
                    { key: 'showDamageNumbers', label: 'Всплывающие числа урона', val: settings.showDamageNumbers },
                    { key: 'showFps', label: 'Счётчик FPS в углу', val: settings.showFps },
                  ] as const).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        if (item.key === 'shadows' && !highOrUltra) {
                          onUpdateSettings({ quality: 'high', shadows: true });
                        } else {
                          onUpdateSettings({ [item.key]: !item.val });
                        }
                      }}
                      className={`px-3 py-2.5 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        item.val
                          ? 'bg-emerald-500/12 border border-emerald-400/50 text-stone-100'
                          : 'dota-slot text-stone-300 hover:border-amber-400/50'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`font-mono-tabular text-[10px] font-bold shrink-0 ${
                          item.val ? 'text-emerald-300' : 'text-stone-500'
                        }`}
                      >
                        {item.val ? 'ВКЛ' : 'ВЫКЛ'}
                      </span>
                    </button>
                  ));
                })()}
              </div>
            </>
          )}

          {settingsTab === 'audio' && (
            <>
              <div className="flex flex-col gap-3.5 bg-[#0a0f14] border border-stone-800/80 rounded-[2px] p-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-stone-200 font-medium">Громкость эффектов</span>
                    <span className="font-mono-tabular text-amber-300 font-bold tabular-nums">
                      {Math.round(settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.sfxVolume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <span className="text-stone-200 font-medium">Громкость фраз и диктора</span>
                    <div className="flex items-center gap-2">
                      {onPreviewVoiceLine && (
                        <button
                          type="button"
                          onClick={onPreviewVoiceLine}
                          className="px-2 py-0.5 rounded-[2px] border border-amber-500/55 bg-amber-500/10 text-amber-200 hover:border-amber-300 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>Тест</span>
                        </button>
                      )}
                      <span className="font-mono-tabular text-amber-300 font-bold tabular-nums min-w-[34px] text-right">
                        {Math.round(settings.voiceVolume * 100)}%
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.voiceVolume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({ voiceVolume: Number(e.target.value) / 100 })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="pt-2 border-t border-stone-800/80 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ heroVoicesEnabled: !settings.heroVoicesEnabled })}
                    className={`px-3 py-2 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      settings.heroVoicesEnabled
                        ? 'bg-emerald-500/12 border border-emerald-400/50 text-stone-100'
                        : 'dota-slot text-stone-300 hover:border-amber-400/50'
                    }`}
                  >
                    <span>Озвучка фраз героев</span>
                    <span
                      className={`font-mono-tabular text-[10px] font-bold shrink-0 ${
                        settings.heroVoicesEnabled ? 'text-emerald-300' : 'text-stone-500'
                      }`}
                    >
                      {settings.heroVoicesEnabled ? 'ВКЛ' : 'ВЫКЛ'}
                    </span>
                  </button>

                  <div>
                    <div className="text-[10px] font-display tracking-[0.12em] text-stone-400 mb-1.5 uppercase">
                      Частота фраз героев
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'all', label: 'Все фразы' },
                        { id: 'combat', label: 'Бой и скиллы' },
                        { id: 'events', label: 'Только важные' },
                      ] as { id: VoicePhrasesMode; label: string }[]).map((mode) => {
                        const active = settings.voicePhrasesMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => onUpdateSettings({ voicePhrasesMode: mode.id })}
                            disabled={!settings.heroVoicesEnabled}
                            className={`py-1.5 px-2 rounded-[2px] text-[10.5px] font-semibold transition-colors ${
                              !settings.heroVoicesEnabled
                                ? 'bg-stone-900/60 border border-stone-800 text-stone-600 cursor-not-allowed'
                                : active
                                  ? 'dota-slot-active text-amber-200 cursor-pointer'
                                  : 'dota-slot text-stone-300 hover:border-amber-400/60 cursor-pointer'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ edgePan: !settings.edgePan })}
                  className={`px-3 py-2.5 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    settings.edgePan
                      ? 'bg-emerald-500/12 border border-emerald-400/50 text-stone-100'
                      : 'dota-slot text-stone-300 hover:border-amber-400/50'
                  }`}
                >
                  <span>Движение камеры краем экрана</span>
                  <span
                    className={`font-mono-tabular text-[10px] font-bold shrink-0 ${
                      settings.edgePan ? 'text-emerald-300' : 'text-stone-500'
                    }`}
                  >
                    {settings.edgePan ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleCameraLock}
                  className={`px-3 py-2.5 rounded-[2px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    cameraLocked
                      ? 'bg-emerald-500/12 border border-emerald-400/50 text-stone-100'
                      : 'dota-slot text-stone-300 hover:border-amber-400/50'
                  }`}
                >
                  <span>Привязка камеры к герою (Y)</span>
                  <span
                    className={`font-mono-tabular text-[10px] font-bold shrink-0 ${
                      cameraLocked ? 'text-emerald-300' : 'text-stone-500'
                    }`}
                  >
                    {cameraLocked ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>

                <div className="bg-[#0a0f14] border border-stone-800/80 rounded-[2px] px-3 py-2.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-stone-200 font-medium">Отдаление камеры</span>
                    <span className="font-mono-tabular text-amber-300 font-bold tabular-nums">
                      {Math.round(settings.cameraDistance ?? 48)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={26}
                    max={76}
                    step={1}
                    value={Math.round(settings.cameraDistance ?? 48)}
                    onChange={(e) =>
                      onUpdateSettings({ cameraDistance: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <div className="text-[10px] text-stone-500 mt-1">
                    Колёсико мыши отключено — масштаб меняется только этим ползунком
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-stone-800/80">
                <button
                  type="button"
                  onClick={onResetSettings}
                  className="px-3 py-1.5 rounded-[2px] dota-slot text-stone-300 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Сбросить настройки</span>
                </button>
              </div>
            </>
          )}

          {settingsTab === 'keys' && (
            <>
              <div>
                <div className="text-[10.5px] font-display tracking-[0.14em] text-stone-400 mb-1.5 uppercase">
                  Способности
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(['Q', 'W', 'E', 'R'] as const).map((k) => {
                    const active = rebinding?.type === 'ability' && rebinding.key === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setRebinding({ type: 'ability', key: k })}
                        className={`py-2 px-2 rounded-[2px] font-mono-tabular font-bold flex flex-col items-center gap-0.5 cursor-pointer ${
                          active
                            ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                            : 'dota-slot text-stone-100 hover:border-amber-400/70'
                        }`}
                      >
                        <span className="text-[10px] text-stone-400">Скилл {k}</span>
                        <span>{active ? '...' : formatKeyCode(keybinds.abilities[k])}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] font-display tracking-[0.14em] text-stone-400 mb-1.5 uppercase">
                  Инвентарь (3×2)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {keybinds.items.map((code, idx) => {
                    const active = rebinding?.type === 'item' && rebinding.idx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setRebinding({ type: 'item', idx })}
                        className={`py-2 px-2 rounded-[2px] font-mono-tabular font-bold flex items-center justify-between cursor-pointer ${
                          active
                            ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                            : 'dota-slot text-stone-100 hover:border-amber-400/70'
                        }`}
                      >
                        <span className="text-[10px] text-stone-400">Слот {idx + 1}</span>
                        <span>{active ? '...' : formatKeyCode(code)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] font-display tracking-[0.14em] text-stone-400 mb-1.5 uppercase">
                  Быстрое применение предметов (Quickcast)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {quickcastableItems.map((it) => {
                    const qcOn =
                      keybinds.quickcastItems[it.id] ?? it.active?.quickcastDefault ?? false;
                    const label =
                      it.id === 'dagon_1'
                        ? 'Dagon (1–5)'
                        : it.id === 'diffusal_blade'
                          ? 'Diffusal (1–2)'
                          : it.name;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => toggleItemQuickcast(it.id, qcOn)}
                        className={`px-2 py-1.5 rounded-[2px] flex items-center justify-between gap-2 text-[11px] cursor-pointer transition-colors ${
                          qcOn
                            ? 'bg-emerald-500/15 border border-emerald-400/55 text-emerald-200'
                            : 'dota-slot text-stone-300 hover:border-amber-400/50'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <ItemIcon id={it.id} color={it.color} className="w-4 h-4 shrink-0" />
                          <span className="truncate">{label}</span>
                        </span>
                        <span
                          className={`font-mono-tabular text-[10px] font-bold shrink-0 ${
                            qcOn ? 'text-emerald-300' : 'text-stone-500'
                          }`}
                        >
                          {qcOn ? 'ВКЛ' : 'ВЫКЛ'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] font-display tracking-[0.14em] text-stone-400 mb-1.5 uppercase">
                  Подконтрольные группы и курьер
                </div>
                <div className="grid grid-cols-5 gap-1.5 mb-2">
                  {([
                    { field: 'selectHero', label: 'Герой' },
                    { field: 'selectCourier', label: 'Курьер' },
                    { field: 'courierDeliver', label: 'Доставка' },
                    { field: 'selectAllUnits', label: 'Все' },
                    { field: 'selectOtherUnits', label: 'Прочие' },
                  ] as const).map((item) => {
                    const active = rebinding?.type === 'unit' && rebinding.field === item.field;
                    return (
                      <button
                        key={item.field}
                        type="button"
                        onClick={() => setRebinding({ type: 'unit', field: item.field })}
                        className={`py-1.5 px-1.5 rounded-[2px] font-mono-tabular font-bold flex flex-col items-center gap-0.5 cursor-pointer ${
                          active
                            ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                            : 'dota-slot text-stone-100 hover:border-amber-400/70'
                        }`}
                      >
                        <span className="text-[9.5px] text-stone-400 font-normal">{item.label}</span>
                        <span className="text-[11px]">{active ? '...' : formatKeyCode(keybinds[item.field])}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {keybinds.controlGroups.map((code, idx) => {
                    const active = rebinding?.type === 'controlGroup' && rebinding.idx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setRebinding({ type: 'controlGroup', idx })}
                        className={`py-1.5 px-2 rounded-[2px] font-mono-tabular font-bold flex items-center justify-between cursor-pointer ${
                          active
                            ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                            : 'dota-slot text-stone-100 hover:border-amber-400/70'
                        }`}
                      >
                        <span className="text-[10px] text-stone-400 font-normal">Группа {idx + 1}</span>
                        <span className="text-[11px]">{active ? '...' : formatKeyCode(code)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-[10.5px] text-stone-400 bg-[#0a0f14] border border-stone-800/80 rounded-[2px] px-2.5 py-1.5 leading-relaxed">
                <span className="text-amber-300 font-semibold">Ctrl+Группа</span> — сохранить выделение ·{' '}
                <span className="text-amber-300 font-semibold">Ctrl+Скилл</span> — прокачать ·{' '}
                <span className="text-amber-300 font-semibold">Alt+Кнопка</span> — на себя ·{' '}
                <span className="text-sky-300 font-semibold">Shift+Клик</span> — очередь приказов
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-800/80">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRebinding({ type: 'shop' })}
                    className={`px-3 py-1.5 rounded-[2px] font-mono-tabular font-bold cursor-pointer ${
                      rebinding?.type === 'shop'
                        ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                        : 'dota-slot text-stone-100 hover:border-amber-400/70'
                    }`}
                  >
                    Магазин: {rebinding?.type === 'shop' ? 'Нажмите клавишу...' : shopKeyLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRebinding({ type: 'glyph' })}
                    className={`px-3 py-1.5 rounded-[2px] font-mono-tabular font-bold cursor-pointer ${
                      rebinding?.type === 'glyph'
                        ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                        : 'dota-slot text-stone-100 hover:border-amber-400/70'
                    }`}
                  >
                    Укрепление: {rebinding?.type === 'glyph' ? 'Нажмите клавишу...' : glyphKeyLabel}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRebinding(null);
                    onResetKeybinds();
                  }}
                  className="px-3 py-1.5 rounded-[2px] dota-slot text-stone-300 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Сброс</span>
                </button>
              </div>
              {rebinding && (
                <div className="text-center text-[11px] text-amber-300">
                  Нажмите любую клавишу · Esc — отмена
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
