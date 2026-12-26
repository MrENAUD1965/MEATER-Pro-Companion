import { useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Bell,
  BellOff,
  BookmarkCheck,
  ChefHat,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Signal,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  convertTempValue,
  formatDuration,
  formatTemp,
  toFahrenheit,
  type TempUnit,
} from '../data/meaterCatalog';
import type { ProbeAlerts, ProbeDevice } from '../types/probe';
import {
  DualCurveChart,
  FiveSensorCrossSection,
  TargetProgressRing,
} from './ProbeVisualizers';

interface LiveDashboardProps {
  probes: ProbeDevice[];
  activeProbeId: string;
  unit: TempUnit;
  onSelectProbe: (id: string) => void;
  onRemoveProbe: (id: string) => void;
  onOpenPairModal: () => void;
  onToggleRun: (id: string) => void;
  onResetProbe: (id: string) => void;
  onChangeSpeed: (id: string, speed: 1 | 10 | 60) => void;
  onTriggerPullToRest: (id: string) => void;
  onUpdateTargetTemp: (id: string, targetTempF: number) => void;
  onUpdateTargetAmbient: (id: string, ambientF: number) => void;
  onUpdateAlerts: (id: string, alerts: ProbeAlerts) => void;
  onDismissAlert: (id: string) => void;
  onSaveCookLog: (probe: ProbeDevice, rating: number, notes: string) => Promise<void>;
  onNavigateGuided: () => void;
}

export function LiveDashboard({
  probes,
  activeProbeId,
  unit,
  onSelectProbe,
  onRemoveProbe,
  onOpenPairModal,
  onToggleRun,
  onResetProbe,
  onChangeSpeed,
  onTriggerPullToRest,
  onUpdateTargetTemp,
  onUpdateTargetAmbient,
  onUpdateAlerts,
  onDismissAlert,
  onSaveCookLog,
  onNavigateGuided,
}: LiveDashboardProps) {
  const probe = probes.find((p) => p.id === activeProbeId) ?? probes[0];
  const [saveDrawerOpen, setSaveDrawerOpen] = useState(false);
  const [logRating, setLogRating] = useState(5);
  const [logNotes, setLogNotes] = useState('');
  const [savingLog, setSavingLog] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  if (!probe) {
    return null;
  }

  const pullTempF = probe.targetTempF - probe.carryoverF;

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLog(true);
    try {
      await onSaveCookLog(probe, logRating, logNotes);
      setSaveDrawerOpen(false);
      setLogNotes('');
      setSavedBanner(`Saved "${probe.cutName}" to Cook Log.`);
      setTimeout(() => setSavedBanner(null), 4000);
    } finally {
      setSavingLog(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Multi-Probe Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          {probes.map((p) => {
            const isActive = p.id === probe.id;
            return (
              <div
                key={p.id}
                className={`inline-flex items-center rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-amber-600/10 border-amber-500/60 text-slate-900 dark:text-white'
                    : 'bg-white dark:bg-[#131822] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <button
                  onClick={() => onSelectProbe(p.id)}
                  className="px-3.5 py-2 text-xs font-medium flex items-center gap-2.5 whitespace-nowrap"
                >
                  <span className="font-semibold">{p.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[140px]">{p.cutName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                    {formatTemp(p.internalF, unit, 0)}
                  </span>
                </button>
                {probes.length > 1 && (
                  <button
                    onClick={() => onRemoveProbe(p.id)}
                    aria-label={`Remove ${p.name}`}
                    className="pr-2.5 pl-1 py-2 text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            onClick={onOpenPairModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Probe
          </button>
        </div>

        <button
          onClick={onNavigateGuided}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131822] text-slate-700 dark:text-slate-200 hover:border-amber-500/50 transition-colors whitespace-nowrap shrink-0"
        >
          <ChefHat className="w-3.5 h-3.5 text-amber-500" />
          Change Cut / Guided Cook
        </button>
      </div>

      {/* Active Alert or Saved Notification */}
      {probe.activeAlertMessage && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-500/50 bg-rose-500/10 px-5 py-3.5 text-sm text-rose-900 dark:text-rose-100">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            <span className="font-medium">{probe.activeAlertMessage}</span>
          </div>
          <div className="flex items-center gap-2">
            {probe.stage === 'remove_from_heat' && (
              <button
                onClick={() => onTriggerPullToRest(probe.id)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Start Carryover Rest
              </button>
            )}
            <button
              onClick={() => onDismissAlert(probe.id)}
              className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-xs font-medium hover:bg-rose-500/20 transition-colors whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {savedBanner && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <BookmarkCheck className="w-4 h-4 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Probe Telemetry Header & Simulation Controls */}
      <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
              {probe.cutName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{probe.donenessLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{probe.cookingMethod}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Signal className="w-3.5 h-3.5 text-emerald-500" />
              BLE 5.2 Coded PHY ({probe.rssiDbm} dBm)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BatteryCharging className="w-3.5 h-3.5 text-amber-500" />
              {probe.batteryPercent}% (~{probe.estimatedBatteryHours.toFixed(1)}h left)
            </span>
            <span>Elapsed {formatDuration(probe.elapsedSec)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Speed Selector */}
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0F141D] border border-slate-200 dark:border-slate-800">
            {([1, 10, 60] as const).map((spd) => (
              <button
                key={spd}
                onClick={() => onChangeSpeed(probe.id, spd)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                  probe.speedMultiplier === spd
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            onClick={() => onToggleRun(probe.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-colors whitespace-nowrap"
          >
            {probe.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {probe.isRunning ? 'Pause Cook' : probe.elapsedSec > 0 ? 'Resume Cook' : 'Start Cook'}
          </button>

          {probe.stage === 'cooking' && (
            <button
              onClick={() => onTriggerPullToRest(probe.id)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Pull &amp; Rest
            </button>
          )}

          <button
            onClick={() => onResetProbe(probe.id)}
            aria-label="Reset probe telemetry"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setSaveDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 transition-colors whitespace-nowrap"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-500" />
            Log Cook
          </button>
        </div>
      </div>

      {/* Save Cook Inline Panel */}
      {saveDrawerOpen && (
        <form
          onSubmit={handleSaveSubmit}
          className="bg-white dark:bg-[#131822] border border-emerald-500/40 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Save Session to Cook Log
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Peak Internal {formatTemp(probe.internalF, unit, 1)} · Ambient {formatTemp(probe.ambientF, unit, 0)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Result Rating (1–5)
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setLogRating(star)}
                    className={`w-9 h-9 rounded-lg font-mono text-xs font-semibold border transition-colors ${
                      logRating >= star
                        ? 'bg-amber-500 border-amber-500 text-slate-950'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    {star}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Tasting &amp; Prep Notes
                </span>
                <input
                  type="text"
                  maxLength={900}
                  placeholder="e.g. Dry brined 12h with kosher salt, pulled 6°F before target for carryover..."
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F141D] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setSaveDrawerOpen(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLog}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-50"
            >
              {savingLog ? 'Saving...' : 'Confirm & Save Cook'}
            </button>
          </div>
        </form>
      )}

      {/* Main Split Telemetry Console */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Ring + Thermal Controls & Alerts */}
        <div className="xl:col-span-4 space-y-6">
          <TargetProgressRing probe={probe} unit={unit} />

          {/* Chamber & Target Fine Controls */}
          <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-500" />
                Thermal Targets &amp; Pit Control
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Pull {formatTemp(pullTempF, unit, 0)}
              </span>
            </div>

            {/* Target Core Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300">Target Internal Temp</span>
                <span className="font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                  {formatTemp(probe.targetTempF, unit, 0)}
                </span>
              </div>
              <input
                type="range"
                min={Math.round(convertTempValue(110, unit))}
                max={Math.round(convertTempValue(212, unit))}
                value={Math.round(convertTempValue(probe.targetTempF, unit))}
                onChange={(e) => onUpdateTargetTemp(probe.id, toFahrenheit(Number(e.target.value), unit))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>{formatTemp(110, unit, 0)}</span>
                <span>Max 221°F (105°C)</span>
              </div>
            </div>

            {/* Heat Source Ambient Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-rose-500" />
                  Heat Source Setting
                </span>
                <span className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  {formatTemp(probe.targetAmbientF, unit, 0)}
                </span>
              </div>
              <input
                type="range"
                min={Math.round(convertTempValue(125, unit))}
                max={Math.round(convertTempValue(950, unit))}
                step={5}
                value={Math.round(convertTempValue(probe.targetAmbientF, unit))}
                onChange={(e) => onUpdateTargetAmbient(probe.id, toFahrenheit(Number(e.target.value), unit))}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>Sous Vide</span>
                <span>Flame Guard™ 1000°F</span>
              </div>
            </div>

            {/* Custom Alert Thresholds */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Custom Alert Rules
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAlerts(probe.id, {
                      ...probe.alerts,
                      soundEnabled: !probe.alerts.soundEnabled,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-amber-500 transition-colors"
                >
                  {probe.alerts.soundEnabled ? (
                    <Bell className="w-3.5 h-3.5 text-amber-500" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  {probe.alerts.soundEnabled ? 'Chime On' : 'Muted'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Pit Min Alert ({unit})
                  </span>
                  <input
                    type="number"
                    value={Math.round(convertTempValue(probe.alerts.ambientMinF, unit))}
                    onChange={(e) =>
                      onUpdateAlerts(probe.id, {
                        ...probe.alerts,
                        ambientMinF: toFahrenheit(Number(e.target.value), unit),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F141D] text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block">
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Pit Max Alert ({unit})
                  </span>
                  <input
                    type="number"
                    value={Math.round(convertTempValue(probe.alerts.ambientMaxF, unit))}
                    onChange={(e) =>
                      onUpdateAlerts(probe.id, {
                        ...probe.alerts,
                        ambientMaxF: toFahrenheit(Number(e.target.value), unit),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F141D] text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Dual Curve + 5-Sensor Array */}
        <div className="xl:col-span-8 space-y-6">
          <DualCurveChart probe={probe} unit={unit} />
          <FiveSensorCrossSection probe={probe} unit={unit} />
        </div>
      </div>
    </div>
  );
}
