import { useEffect, useState } from 'react';
import { Bluetooth, Cloud, Moon, Sun } from 'lucide-react';
import {
  CUT_PRESETS,
  type CutPreset,
  type TempUnit,
} from './data/meaterCatalog';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutUser,
  type User,
} from './lib/firebase';
import {
  deleteCookFromCloud,
  deletePresetFromCloud,
  fetchCloudCooks,
  fetchCloudPresets,
  loadLocalCooks,
  loadLocalPresets,
  playAlertChime,
  saveCookToCloud,
  saveLocalCooks,
  saveLocalPresets,
  savePresetToCloud,
  updateCookInCloud,
} from './services/cookStore';
import { advanceProbeTick, createInitialProbes, createProbeFromCut } from './services/probeSimulator';
import type {
  CookSessionRecord,
  CustomPresetRecord,
  ProbeAlerts,
  ProbeDevice,
} from './types/probe';
import { BluetoothPairModal } from './components/BluetoothPairModal';
import { CookLogView } from './components/CookLogView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuidedCookView } from './components/GuidedCookView';
import { HardwareGuideView } from './components/HardwareGuideView';
import { LiveDashboard } from './components/LiveDashboard';
import { PWAInstallButton } from './components/PWAInstallButton';

type ActiveTab = 'live' | 'guided' | 'history' | 'hardware';

function MeaterAppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('live');
  const [unit, setUnit] = useState<TempUnit>('F');
  const [darkMode, setDarkMode] = useState(true);
  const [pairModalOpen, setPairModalOpen] = useState(false);

  const [probes, setProbes] = useState<ProbeDevice[]>(() => createInitialProbes());
  const [activeProbeId, setActiveProbeId] = useState<string>('probe_1');

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cooks, setCooks] = useState<CookSessionRecord[]>(() => loadLocalCooks());
  const [cooksLoading, setCooksLoading] = useState(false);
  const [customPresets, setCustomPresets] = useState<CustomPresetRecord[]>(() => loadLocalPresets());

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Auth state & Firestore synchronization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        setCooksLoading(true);
        try {
          const [cloudCooks, cloudPresets] = await Promise.all([
            fetchCloudCooks(nextUser.uid),
            fetchCloudPresets(nextUser.uid),
          ]);
          setCooks(cloudCooks);
          setCustomPresets(cloudPresets);
        } finally {
          setCooksLoading(false);
        }
      } else {
        setCooks(loadLocalCooks());
        setCustomPresets(loadLocalPresets());
      }
    });
    return unsubscribe;
  }, []);

  // Live probe simulation heartbeat
  useEffect(() => {
    const interval = window.setInterval(() => {
      setProbes((prev) =>
        prev.map((probe) => {
          if (!probe.isRunning) return probe;
          const { probe: nextProbe, alertTriggered } = advanceProbeTick(probe);
          if (alertTriggered && probe.alerts.soundEnabled) {
            playAlertChime(alertTriggered);
          }
          return nextProbe;
        })
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const activeProbe = probes.find((p) => p.id === activeProbeId) ?? probes[0];

  const handleToggleRun = (id: string) => {
    setProbes((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextRunning = !p.isRunning;
        return {
          ...p,
          isRunning: nextRunning,
          stage: p.stage === 'ready' && nextRunning ? 'cooking' : p.stage,
        };
      })
    );
  };

  const handleResetProbe = (id: string) => {
    setProbes((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const cut = CUT_PRESETS.find((c) => c.id === p.cutId) ?? CUT_PRESETS[0];
        return createProbeFromCut(p.id, p.name, cut, p.mode, false);
      })
    );
  };

  const handleChangeSpeed = (id: string, speed: 1 | 10 | 60) => {
    setProbes((prev) => prev.map((p) => (p.id === id ? { ...p, speedMultiplier: speed } : p)));
  };

  const handleTriggerPullToRest = (id: string) => {
    setProbes((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              stage: 'resting',
              isRunning: true,
              restElapsedSec: 0,
              activeAlertMessage: null,
            }
          : p
      )
    );
  };

  const handleUpdateTargetTemp = (id: string, targetTempF: number) => {
    setProbes((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, targetTempF: Math.min(221, Math.max(105, targetTempF)) }
          : p
      )
    );
  };

  const handleUpdateTargetAmbient = (id: string, ambientF: number) => {
    setProbes((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, targetAmbientF: Math.min(1000, Math.max(120, ambientF)) }
          : p
      )
    );
  };

  const handleUpdateAlerts = (id: string, alerts: ProbeAlerts) => {
    setProbes((prev) => prev.map((p) => (p.id === id ? { ...p, alerts } : p)));
  };

  const handleDismissAlert = (id: string) => {
    setProbes((prev) => prev.map((p) => (p.id === id ? { ...p, activeAlertMessage: null } : p)));
  };

  const handleAddSimulatedProbe = (name: string, cutId: string) => {
    const cut = CUT_PRESETS.find((c) => c.id === cutId) ?? CUT_PRESETS[0];
    const newId = `probe_${Date.now()}`;
    const newProbe = createProbeFromCut(newId, name, cut, 'simulated', true);
    setProbes((prev) => [...prev, newProbe]);
    setActiveProbeId(newId);
    setActiveTab('live');
  };

  const handlePairBluetoothProbe = (deviceName: string) => {
    const newId = `ble_${Date.now()}`;
    const newProbe = createProbeFromCut(newId, deviceName, CUT_PRESETS[0], 'bluetooth', true);
    setProbes((prev) => [...prev, newProbe]);
    setActiveProbeId(newId);
    setActiveTab('live');
  };

  const handleRemoveProbe = (id: string) => {
    setProbes((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (activeProbeId === id && remaining.length > 0) {
        setActiveProbeId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleLaunchGuidedCook = (config: {
    cut: CutPreset;
    donenessLabel: string;
    targetTempF: number;
    carryoverF: number;
    cookingMethod: string;
    ambientF: number;
    restMinutes: number;
  }) => {
    if (!activeProbe) return;
    const baseProbe = createProbeFromCut(
      activeProbe.id,
      activeProbe.name,
      config.cut,
      activeProbe.mode,
      true
    );
    const updated: ProbeDevice = {
      ...baseProbe,
      donenessLabel: config.donenessLabel,
      targetTempF: config.targetTempF,
      carryoverF: config.carryoverF,
      cookingMethod: config.cookingMethod,
      targetAmbientF: config.ambientF,
      restMinutes: config.restMinutes,
    };
    setProbes((prev) => prev.map((p) => (p.id === activeProbe.id ? updated : p)));
    setActiveTab('live');
  };

  const handleLaunchCustomPreset = (preset: CustomPresetRecord) => {
    if (!activeProbe) return;
    const matchingCut =
      CUT_PRESETS.find((c) => c.name === preset.cut) ??
      CUT_PRESETS.find((c) => c.protein === preset.protein) ??
      CUT_PRESETS[0];
    const baseProbe = createProbeFromCut(
      activeProbe.id,
      activeProbe.name,
      matchingCut,
      activeProbe.mode,
      true
    );
    const updated: ProbeDevice = {
      ...baseProbe,
      cutName: preset.cut,
      donenessLabel: preset.name,
      cookingMethod: preset.cookingMethod,
      targetTempF: preset.targetTempF,
      restMinutes: preset.restMinutes,
      alerts: {
        ...baseProbe.alerts,
        ambientMaxF: preset.ambientAlertMaxF,
      },
    };
    setProbes((prev) => prev.map((p) => (p.id === activeProbe.id ? updated : p)));
    setActiveTab('live');
  };

  const handleSaveCookLog = async (probe: ProbeDevice, rating: number, notes: string) => {
    const peakInternalF = Math.max(
      probe.internalF,
      ...probe.history.map((h) => h.internalF)
    );
    const peakAmbientF = Math.max(
      probe.ambientF,
      ...probe.history.map((h) => h.ambientF)
    );

    const baseRecord = {
      protein: probe.protein,
      cut: probe.cutName,
      doneness: probe.donenessLabel,
      cookingMethod: probe.cookingMethod,
      targetTempF: probe.targetTempF,
      peakInternalF: Number(peakInternalF.toFixed(1)),
      peakAmbientF: Math.round(peakAmbientF),
      durationMinutes: Math.max(1, Math.round(probe.elapsedSec / 60)),
      restMinutes: probe.restMinutes,
      probeName: probe.name,
      rating,
      notes: notes.trim(),
      tempCurve: probe.history.map((h) => h.internalF),
    };

    if (user) {
      const saved = await saveCookToCloud(baseRecord);
      setCooks((prev) => [saved, ...prev]);
    } else {
      const localRecord: CookSessionRecord = {
        ...baseRecord,
        id: `local_cook_${Date.now()}`,
        ownerId: 'local',
        createdAtMs: Date.now(),
      };
      setCooks((prev) => {
        const next = [localRecord, ...prev];
        saveLocalCooks(next);
        return next;
      });
    }
  };

  const handleUpdateCook = async (id: string, rating: number, notes: string) => {
    if (user) {
      await updateCookInCloud(id, rating, notes);
      setCooks((prev) =>
        prev.map((c) => (c.id === id ? { ...c, rating, notes } : c))
      );
    } else {
      setCooks((prev) => {
        const next = prev.map((c) => (c.id === id ? { ...c, rating, notes } : c));
        saveLocalCooks(next);
        return next;
      });
    }
  };

  const handleDeleteCook = async (id: string) => {
    if (user) {
      await deleteCookFromCloud(id);
      setCooks((prev) => prev.filter((c) => c.id !== id));
    } else {
      setCooks((prev) => {
        const next = prev.filter((c) => c.id !== id);
        saveLocalCooks(next);
        return next;
      });
    }
  };

  const handleSaveCustomPreset = async (
    preset: Omit<CustomPresetRecord, 'id' | 'ownerId' | 'createdAtMs'>
  ) => {
    if (user) {
      const saved = await savePresetToCloud(preset);
      setCustomPresets((prev) => [saved, ...prev]);
    } else {
      const localPreset: CustomPresetRecord = {
        ...preset,
        id: `local_preset_${Date.now()}`,
        ownerId: 'local',
        createdAtMs: Date.now(),
      };
      setCustomPresets((prev) => {
        const next = [localPreset, ...prev];
        saveLocalPresets(next);
        return next;
      });
    }
  };

  const handleDeleteCustomPreset = async (id: string) => {
    if (user) {
      await deletePresetFromCloud(id);
      setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    } else {
      setCustomPresets((prev) => {
        const next = prev.filter((p) => p.id !== id);
        saveLocalPresets(next);
        return next;
      });
    }
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'live', label: 'Live Probe' },
    { id: 'guided', label: 'Guided Cook' },
    { id: 'history', label: 'Cook Log' },
    { id: 'hardware', label: 'Hardware & Guide' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: 1 Row, 3 Zones separated by gap-8 */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B0E14]/90 backdrop-blur-md">
        <div className="max-w-[1320px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            MEATER Pro
          </button>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-amber-500 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setPairModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Bluetooth className="w-3.5 h-3.5" />
              Pair Probe
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Utility Bar (Units, Theme, Cloud Sync status) */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0F141D]">
        <div className="max-w-[1320px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="text-slate-500 dark:text-slate-400">
            5-Sensor Internal Array · Flame Guard™ 1000°F Ambient · Bluetooth 5.2 Long Range
          </div>

          <div className="flex items-center gap-3">
            {/* Unit Selector */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800">
              {(['F', 'C'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md transition-colors ${
                    unit === u
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle light or dark theme"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131822] text-slate-600 dark:text-slate-300 hover:text-amber-500 transition-colors"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {/* Cloud Sync Link */}
            <button
              type="button"
              onClick={() => (user ? setActiveTab('history') : signInWithGoogle())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131822] text-slate-700 dark:text-slate-200 hover:border-amber-500/50 transition-colors whitespace-nowrap"
            >
              <Cloud className={`w-3.5 h-3.5 ${user ? 'text-emerald-500' : 'text-slate-400'}`} />
              <span>{user ? 'Cloud Synced' : 'Sign In for Cloud'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 py-8">
        {activeTab === 'live' && (
          <LiveDashboard
            probes={probes}
            activeProbeId={activeProbe?.id ?? 'probe_1'}
            unit={unit}
            onSelectProbe={setActiveProbeId}
            onRemoveProbe={handleRemoveProbe}
            onOpenPairModal={() => setPairModalOpen(true)}
            onToggleRun={handleToggleRun}
            onResetProbe={handleResetProbe}
            onChangeSpeed={handleChangeSpeed}
            onTriggerPullToRest={handleTriggerPullToRest}
            onUpdateTargetTemp={handleUpdateTargetTemp}
            onUpdateTargetAmbient={handleUpdateTargetAmbient}
            onUpdateAlerts={handleUpdateAlerts}
            onDismissAlert={handleDismissAlert}
            onSaveCookLog={handleSaveCookLog}
            onNavigateGuided={() => setActiveTab('guided')}
          />
        )}

        {activeTab === 'guided' && (
          <GuidedCookView
            unit={unit}
            activeProbeName={activeProbe?.name ?? 'MEATER Pro #1'}
            customPresets={customPresets}
            onLaunchGuidedCook={handleLaunchGuidedCook}
            onLaunchCustomPreset={handleLaunchCustomPreset}
            onSaveCustomPreset={handleSaveCustomPreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
          />
        )}

        {activeTab === 'history' && (
          <CookLogView
            unit={unit}
            user={user}
            authLoading={authLoading}
            cooks={cooks}
            cooksLoading={cooksLoading}
            onSignIn={async () => {
              await signInWithGoogle();
            }}
            onSignOut={signOutUser}
            onUpdateCook={handleUpdateCook}
            onDeleteCook={handleDeleteCook}
            onNavigateLive={() => setActiveTab('live')}
          />
        )}

        {activeTab === 'hardware' && <HardwareGuideView />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6">
        <div className="max-w-[1320px] mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>MEATER Pro Digital Wireless Probe Companion</span>
          <span>5-Sensor Internal (±0.5°F) · Flame Guard™ 1000°F · Bluetooth 5.2 Coded PHY</span>
        </div>
      </footer>

      <BluetoothPairModal
        isOpen={pairModalOpen}
        onClose={() => setPairModalOpen(false)}
        onAddSimulatedProbe={handleAddSimulatedProbe}
        onPairBluetoothProbe={handlePairBluetoothProbe}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MeaterAppContent />
    </ErrorBoundary>
  );
}
