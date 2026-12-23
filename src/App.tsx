import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MobaEngine } from './game/engine';
import { GameModeId, HeroClassId, HudSnapshot, Team, TeamRole, DraftSetup } from './game/types';
import { NetClient, clearRoomCodeFromUrl, readRoomCodeFromUrl } from './game/netClient';
import { OnlineRoomState } from './game/netTypes';
import { TitleScreen } from './components/TitleScreen';
import { DraftScreen } from './components/DraftScreen';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { EndModal } from './components/EndModal';
import { DemoPanel } from './components/DemoPanel';
import { LoadingMode, LoadingScreen } from './components/LoadingScreen';
import { SettingsModal } from './components/SettingsModal';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';

const PLAYER_NAME_KEY = 'dota3d_player_name_v1';

function loadPlayerName(): string {
  try {
    const raw = localStorage.getItem(PLAYER_NAME_KEY);
    return raw ? raw.slice(0, 20) : 'Игрок';
  } catch {
    return 'Игрок';
  }
}

export function App() {
  const webglMountRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MobaEngine | null>(null);
  const netRef = useRef<NetClient | null>(null);

  const initialRoomCode = useMemo(() => readRoomCodeFromUrl(), []);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [selectedClass, setSelectedClass] = useState<HeroClassId>('paladin');
  const [playerRole, setPlayerRole] = useState<TeamRole>(2);
  const [draftOpen, setDraftOpen] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<DraftSetup | null>(null);
  const [gameMode, setGameMode] = useState<GameModeId>('classic');
  const [loadingMode, setLoadingMode] = useState<LoadingMode | null>(() =>
    initialRoomCode ? null : 'boot',
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [onlineOpen, setOnlineOpen] = useState<boolean>(() => Boolean(initialRoomCode));
  const [netConnected, setNetConnected] = useState(false);
  const [netPingMs, setNetPingMs] = useState<number | null>(null);
  const [roomState, setRoomState] = useState<OnlineRoomState | null>(null);
  const [netPlayerId, setNetPlayerId] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [serverMode, setServerMode] = useState<'same' | 'shared-bridge' | 'dev-isolated'>('same');
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());

  const selectedClassRef = useRef(selectedClass);
  const playerNameRef = useRef(playerName);
  selectedClassRef.current = selectedClass;
  playerNameRef.current = playerName;

  useEffect(() => {
    if (!webglMountRef.current || !overlayCanvasRef.current) return;
    const engine = new MobaEngine(webglMountRef.current, overlayCanvasRef.current, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
    });
    engineRef.current = engine;
    const blockContextMenu = (e: MouseEvent) => e.preventDefault();
    window.addEventListener('contextmenu', blockContextMenu);
    return () => {
      window.removeEventListener('contextmenu', blockContextMenu);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const net = new NetClient({
      onConnectionChange: (connected) => {
        setNetConnected(connected);
        if (!connected) setNetPingMs(null);
      },
      onPingChange: (ms) => {
        setNetPingMs(ms);
      },
      onResyncRequest: () => {
        engineRef.current?.requestNetFullSync();
      },
      onServerModeChange: (mode) => {
        setServerMode(mode);
      },
      onJoined: (pid, state) => {
        setNetPlayerId(pid);
        setRoomState(state);
        setGameMode(state.mode);
        setOnlineError(null);
      },
      onRoomState: (state) => {
        setRoomState(state);
        setGameMode(state.mode);
      },
      onReturnedToLobby: (state) => {
        setRoomState(state);
        setGameMode(state.mode);
        setLoadingMode(null);
        setOnlineError(null);
        engineRef.current?.returnToTitle();
        setOnlineOpen(true);
      },
      onMatchStarted: ({ mode, players, hostId, rejoin }) => {
        setOnlineOpen(false);
        setLoadingMode(null);
        setGameMode(mode);
        const myId = net.playerId;
        if (!myId) return;
        const role = hostId === myId ? 'host' : 'guest';
        engineRef.current?.configureOnline({
          role,
          onSendInput: (action) => net.sendInput(action),
          onSendSnapshot: (snap) => net.sendSnapshot(snap),
        });
        const curPhase = engineRef.current?.getMatchPhase();
        if (rejoin && (curPhase === 'playing' || curPhase === 'paused')) {
          return;
        }
        engineRef.current?.startOnlineMatch(mode, players, myId, role);
      },
      onRemoteInput: (fromId, action) => {
        engineRef.current?.applyRemoteInput(fromId, action);
      },
      onMatchSnapshot: (snap) => {
        engineRef.current?.applyOnlineSnapshot(snap);
      },
      onError: (message, fatal) => {
        setOnlineError(message);
        if (fatal) {
          setRoomState(null);
          setNetPlayerId(null);
          clearRoomCodeFromUrl();
          engineRef.current?.configureOnline({ role: 'none' });
        }
      },
      onLeft: () => {
        setRoomState(null);
        setNetPlayerId(null);
        clearRoomCodeFromUrl();
        engineRef.current?.configureOnline({ role: 'none' });
      },
    });
    netRef.current = net;

    if (initialRoomCode) {
      net.joinRoom(initialRoomCode, playerNameRef.current || 'Друг', selectedClassRef.current);
    }

    return () => {
      net.dispose();
      netRef.current = null;
    };
  }, [initialRoomCode]);

  useEffect(() => {
    if (onlineOpen) {
      netRef.current?.prewarm();
    }
  }, [onlineOpen]);

  const isOnline = Boolean(roomState && netPlayerId);
  const isOnlineHost = Boolean(roomState && netPlayerId && roomState.hostId === netPlayerId);

  const handleChangePlayerName = useCallback((name: string) => {
    const clean = name.slice(0, 20);
    setPlayerName(clean);
    try {
      localStorage.setItem(PLAYER_NAME_KEY, clean);
    } catch {
      // ignore storage errors
    }
    if (netRef.current?.roomCode && clean.trim()) {
      netRef.current.updateSelf({ name: clean.trim() });
    }
  }, []);

  const handleSelectClass = useCallback((id: HeroClassId) => {
    setSelectedClass(id);
    engineRef.current?.selectHeroClass(id);
    if (netRef.current?.roomCode) {
      netRef.current.updateSelf({ heroId: id });
    }
  }, []);

  const handleSelectGameMode = useCallback(
    (mode: GameModeId) => {
      setGameMode(mode);
      engineRef.current?.setGameMode(mode);
      if (isOnlineHost && roomState?.phase === 'lobby') {
        netRef.current?.setMode(mode);
      }
    },
    [isOnlineHost, roomState?.phase],
  );

  const handleReturnToLobby = useCallback(() => {
    if (isOnlineHost) {
      netRef.current?.returnToLobby();
    } else if (isOnline) {
      setOnlineOpen(true);
    }
  }, [isOnline, isOnlineHost]);

  const handleStart = useCallback(() => {
    if (roomState && netPlayerId) {
      if (roomState.hostId === netPlayerId) {
        if (roomState.phase === 'playing') {
          netRef.current?.returnToLobby();
        } else {
          netRef.current?.startMatch();
        }
      } else {
        setOnlineOpen(true);
      }
      return;
    }
    setDraftOpen(true);
  }, [roomState, netPlayerId]);

  const handleConfirmDraft = useCallback((setup: DraftSetup) => {
    const heroId = setup.radiant[setup.playerRole];
    setSelectedClass(heroId);
    setPlayerRole(setup.playerRole);
    setPendingDraft(setup);
    setDraftOpen(false);
    engineRef.current?.selectHeroClass(heroId);
    setLoadingMode('match');
  }, []);

  const handleLoadingComplete = useCallback(() => {
    const mode = loadingMode;
    setLoadingMode(null);
    if (mode === 'match') {
      engineRef.current?.configureOnline({ role: 'none' });
      engineRef.current?.startMatch(selectedClass, gameMode, pendingDraft ?? undefined);
    }
  }, [loadingMode, selectedClass, gameMode, pendingDraft]);

  const handleStartDemo = useCallback(() => {
    if (netRef.current?.roomCode) {
      netRef.current.leaveRoom();
      clearRoomCodeFromUrl();
    }
    engineRef.current?.startDemoHero(selectedClass);
  }, [selectedClass]);

  const handleQuitToTitle = useCallback(() => {
    if (netRef.current?.roomCode) {
      netRef.current.leaveRoom();
    }
    clearRoomCodeFromUrl();
    engineRef.current?.configureOnline({ role: 'none' });
    engineRef.current?.returnToTitle();
  }, []);

  const handleCreateRoom = useCallback(() => {
    const safeName = playerName.trim() || 'Хост';
    netRef.current?.createRoom(safeName, selectedClass, gameMode);
  }, [playerName, selectedClass, gameMode]);

  const handleJoinRoom = useCallback(
    (codeOrUrl: string) => {
      const safeName = playerName.trim() || 'Игрок';
      netRef.current?.joinRoom(codeOrUrl, safeName, selectedClass);
    },
    [playerName, selectedClass],
  );

  const handleLeaveRoom = useCallback(() => {
    netRef.current?.leaveRoom();
    clearRoomCodeFromUrl();
    engineRef.current?.configureOnline({ role: 'none' });
    if (hud?.phase === 'playing' || hud?.phase === 'paused' || hud?.phase === 'victory' || hud?.phase === 'defeat') {
      engineRef.current?.returnToTitle();
    }
  }, [hud?.phase]);

  const handleSwitchTeam = useCallback((team: Team) => {
    netRef.current?.updateSelf({ team });
  }, []);

  const handleToggleReady = useCallback((ready: boolean) => {
    netRef.current?.updateSelf({ ready });
  }, []);

  const handleSetOnlineMode = useCallback((mode: GameModeId) => {
    netRef.current?.setMode(mode);
  }, []);

  const handleSendChat = useCallback((text: string) => {
    netRef.current?.sendChat(text);
  }, []);

  const handleStartOnlineMatch = useCallback(() => {
    netRef.current?.startMatch();
  }, []);

  const handleBindMinimap = useCallback((canvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(canvas);
  }, []);

  const handleMinimapPointer = useCallback((nx: number, ny: number, isRightClick: boolean) => {
    engineRef.current?.handleMinimapPointer(nx, ny, isRightClick);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0e11]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={webglMountRef} className="absolute inset-0 w-full h-full" />

      {/* Crisp 2D Canvas overlay for world-space health/mana bars & damage popups */}
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {hud?.webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e11] p-6 text-center">
          <div className="max-w-md p-6 border border-rose-500/40 bg-[#121820] rounded-md">
            <h2 className="font-display text-xl text-rose-400">Ошибка WebGL</h2>
            <p className="mt-2 text-sm text-stone-300">{hud.webglError}</p>
          </div>
        </div>
      )}

      {!hud?.webglError && hud?.phase === 'title' && !draftOpen && (
        <TitleScreen
          selectedClass={selectedClass}
          playerRole={playerRole}
          onSelectClass={handleSelectClass}
          gameMode={gameMode}
          onSelectGameMode={handleSelectGameMode}
          onStart={handleStart}
          onDemoHero={handleStartDemo}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenOnline={() => setOnlineOpen(true)}
          onlineRoomCode={roomState?.code ?? null}
          muted={hud.muted}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {!hud?.webglError && draftOpen && (
        <DraftScreen
          initialHero={selectedClass}
          initialRole={playerRole}
          gameMode={gameMode}
          onConfirm={handleConfirmDraft}
          onBack={() => setDraftOpen(false)}
        />
      )}

      {!hud?.webglError && hud && (hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          onlineRoomCode={roomState?.code ?? null}
          onlinePingMs={netPingMs}
          onBindMinimap={handleBindMinimap}
          onMinimapPointer={handleMinimapPointer}
          onCastAbility={(idx) => engineRef.current?.triggerAbilityFromUi(idx)}
          onCastSubAbility={(key) => engineRef.current?.castSubAbility(key)}
          onHoverAbility={(key) => engineRef.current?.setHoveredAbility(key)}
          onLevelUpAbility={(idx) => engineRef.current?.levelUpAbility(idx)}
          onLevelUpAttributeBonus={() => engineRef.current?.levelUpAttributeBonus()}
          onBuyItem={(id) => engineRef.current?.buyItem(id)}
          onSellItem={(slot) => engineRef.current?.sellItem(slot)}
          onSellStashSlot={(slot) => engineRef.current?.sellStashSlot(slot)}
          onUseItem={(slot) => engineRef.current?.useItemSlot(slot)}
          onSwapInventory={(from, to) => engineRef.current?.swapInventorySlots(from, to)}
          onStashToInventory={(st, inv) => engineRef.current?.moveStashToInventory(st, inv)}
          onInventoryToStash={(inv) => engineRef.current?.moveInventoryToStash(inv)}
          onDropItem={(slot) => engineRef.current?.dropItem(slot)}
          onActivateGlyph={() => engineRef.current?.activateGlyph()}
          onBuyback={() => engineRef.current?.buyback()}
          onClearInspect={() => engineRef.current?.clearInspectedUnit()}
          onInspectUnit={(id) => engineRef.current?.inspectUnitById(id)}
          getEffectiveItemCost={(id) =>
            engineRef.current?.getEffectiveItemCost(id) ?? { total: 0, ownedSlots: [], ownedStashSlots: [] }
          }
          getBuildsInto={(id) => engineRef.current?.getBuildsInto(id) ?? []}
          onSelectCourier={() => engineRef.current?.selectCourierUnit()}
          onCourierDeliver={() => engineRef.current?.courierDeliver()}
          onCourierReturn={() => engineRef.current?.courierReturn()}
          onCourierBurst={() => engineRef.current?.courierBurst()}
          onSelectHeroUnit={() => engineRef.current?.selectHeroUnit()}
          onSelectAllUnits={() => engineRef.current?.selectAllUnits()}
          onSelectOtherUnits={() => engineRef.current?.selectOtherUnits()}
          onSelectControlGroup={(g) => engineRef.current?.selectControlGroup(g)}
          onAssignControlGroup={(g) => engineRef.current?.assignControlGroup(g)}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleCameraLock={() => engineRef.current?.toggleCameraLock()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onTogglePause={() => engineRef.current?.togglePause()}
        />
      )}

      {!hud?.webglError && hud && hud.phase === 'playing' && hud.gameMode === 'demo' && hud.demo && (
        <DemoPanel
          demo={hud.demo}
          currentHeroId={hud.player.classId}
          onLevelUp={() => engineRef.current?.demoLevelUp()}
          onMaxLevel={() => engineRef.current?.demoMaxLevel()}
          onRefresh={() => engineRef.current?.demoRefresh()}
          onToggleFreeSpells={() => engineRef.current?.demoToggleFreeSpells()}
          onToggleInvuln={() => engineRef.current?.demoToggleInvuln()}
          onToggleEnemyAi={() => engineRef.current?.demoToggleEnemyAi()}
          onToggleAutoWaves={() => engineRef.current?.demoToggleAutoWaves()}
          onAddGold={() => engineRef.current?.demoAddGold(10000)}
          onSpawnDummy={() => engineRef.current?.demoSpawnDummy()}
          onSpawnEnemy={(id) => engineRef.current?.demoSpawnEnemy(id)}
          onSpawnAlly={(id) => engineRef.current?.demoSpawnAlly(id)}
          onSpawnWave={() => engineRef.current?.demoSpawnWave()}
          onClearSpawns={() => engineRef.current?.demoClearSpawns()}
          onResetDps={() => engineRef.current?.demoResetDps()}
          onSwapHero={(id) => {
            setSelectedClass(id);
            engineRef.current?.demoSwapHero(id);
          }}
          onExit={handleQuitToTitle}
        />
      )}

      {hud?.phase === 'paused' && (
        <PauseModal
          selectedClass={selectedClass}
          isOnline={isOnline}
          isOnlineHost={isOnlineHost}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={hud.gameMode === 'demo' ? handleStartDemo : handleStart}
          onReturnToLobby={handleReturnToLobby}
          onOpenSettings={() => setSettingsOpen(true)}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {hud && (hud.phase === 'victory' || hud.phase === 'defeat') && (
        <EndModal
          hud={hud}
          isOnline={isOnline}
          isOnlineHost={isOnlineHost}
          onPlayAgain={handleStart}
          onReturnToLobby={handleReturnToLobby}
          onChangeHero={handleQuitToTitle}
        />
      )}

      {!hud?.webglError && loadingMode && (
        <LoadingScreen
          mode={loadingMode}
          selectedClass={selectedClass}
          gameMode={gameMode}
          onComplete={handleLoadingComplete}
        />
      )}

      {!hud?.webglError && hud && (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={hud.settings}
          keybinds={hud.keybinds}
          cameraLocked={hud.cameraLocked}
          onUpdateSettings={(partial) => engineRef.current?.updateSettings(partial)}
          onResetSettings={() => engineRef.current?.resetSettings()}
          onUpdateKeybinds={(next) => engineRef.current?.setKeybinds(next)}
          onResetKeybinds={() => engineRef.current?.resetKeybinds()}
          onToggleCameraLock={() => engineRef.current?.toggleCameraLock()}
          onPreviewVoiceLine={() => engineRef.current?.previewVoiceLine()}
        />
      )}

      {!hud?.webglError && (
        <OnlineLobbyModal
          open={onlineOpen}
          onClose={() => setOnlineOpen(false)}
          connected={netConnected}
          roomState={roomState}
          playerId={netPlayerId}
          selectedClass={selectedClass}
          gameMode={gameMode}
          playerName={playerName}
          errorMsg={onlineError}
          serverMode={serverMode}
          onChangeName={handleChangePlayerName}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onUpdateHero={handleSelectClass}
          onSwitchTeam={handleSwitchTeam}
          onToggleReady={handleToggleReady}
          onSetMode={handleSetOnlineMode}
          onSendChat={handleSendChat}
          onStartMatch={handleStartOnlineMatch}
          onClearError={() => setOnlineError(null)}
        />
      )}
    </div>
  );
}

export default App;
