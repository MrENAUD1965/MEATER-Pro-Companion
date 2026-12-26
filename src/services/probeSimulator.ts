import { COOKING_METHODS, CUT_PRESETS, type CutPreset } from '../data/meaterCatalog';
import type { CookStage, ProbeDevice, TempSample } from '../types/probe';

export function createProbeFromCut(
  id: string,
  name: string,
  cut: CutPreset,
  mode: 'simulated' | 'bluetooth' = 'bluetooth',
  autoStart = false
): ProbeDevice {
  const doneness = cut.donenessOptions[Math.min(1, cut.donenessOptions.length - 1)] ?? cut.donenessOptions[0];
  const methodSpec = COOKING_METHODS.find((m) => m.name === cut.defaultMethod) ?? COOKING_METHODS[0];
  const baseTempF = 68; // Ambient room temperature waiting for live probe data
  const sensorsF: [number, number, number, number, number] = [
    baseTempF,
    baseTempF,
    baseTempF,
    baseTempF,
    baseTempF,
  ];

  const initialSample: TempSample = {
    elapsedSec: 0,
    internalF: baseTempF,
    ambientF: 68,
    sensorsF,
  };

  return {
    id,
    name,
    serial: `MP-${Math.floor(100000 + Math.random() * 899999)}`,
    mode,
    connected: false,
    rssiDbm: -72,
    batteryPercent: 100,
    estimatedBatteryHours: 24.0,
    protein: cut.protein,
    cutId: cut.id,
    cutName: cut.name,
    donenessLabel: doneness.label,
    cookingMethod: cut.defaultMethod,
    targetTempF: doneness.targetF,
    carryoverF: doneness.carryoverF,
    restMinutes: cut.defaultRestMinutes,
    stage: 'ready',
    isRunning: autoStart,
    speedMultiplier: 1,
    elapsedSec: 0,
    restElapsedSec: 0,
    estimatedTotalSec: cut.estimatedTotalMinutes * 60,
    internalF: baseTempF,
    ambientF: 68,
    targetAmbientF: cut.defaultAmbientF,
    sensorsF,
    lowestSensorIndex: 2,
    history: [initialSample],
    alerts: {
      internalWarningOffsetF: 5,
      ambientMinF: methodSpec.ambientMinF,
      ambientMaxF: methodSpec.ambientMaxF,
      soundEnabled: true,
    },
    activeAlertMessage: null,
  };
}

export function createInitialProbes(): ProbeDevice[] {
  const ribeye = CUT_PRESETS[0];
  const chicken = CUT_PRESETS[2];

  const p1 = createProbeFromCut('probe_1', 'MEATER Pro #1', ribeye, 'bluetooth', false);
  const p2 = createProbeFromCut('probe_2', 'MEATER Pro #2', chicken, 'bluetooth', false);
  return [p1, p2];
}

export function advanceProbeTick(
  probe: ProbeDevice,
  dtSecOverride?: number
): { probe: ProbeDevice; alertTriggered: 'warning' | 'pull' | 'done' | null } {
  if (!probe.isRunning || probe.stage === 'done') {
    return { probe, alertTriggered: null };
  }

  const dtSec = dtSecOverride ?? probe.speedMultiplier;
  const pullTempF = probe.targetTempF - probe.carryoverF;
  let alertTriggered: 'warning' | 'pull' | 'done' | null = null;
  let activeAlertMessage = probe.activeAlertMessage;

  let stage: CookStage = probe.stage === 'ready' ? 'cooking' : probe.stage;
  let elapsedSec = probe.elapsedSec + dtSec;
  let restElapsedSec = probe.restElapsedSec;

  const desiredAmbient =
    stage === 'resting' || stage === 'remove_from_heat' ? 74 : probe.targetAmbientF;
  const nextAmbientF = desiredAmbient;

  let nextInternalF = probe.internalF;
  if (stage === 'cooking' || stage === 'remove_from_heat') {
    const tempDelta = Math.max(5, nextAmbientF - probe.internalF);
    const baseRateFPerSec = (tempDelta / 4200);
    nextInternalF = Math.min(221, probe.internalF + baseRateFPerSec * dtSec);
  } else if (stage === 'resting') {
    restElapsedSec += dtSec;
    const restProgress = Math.min(1, restElapsedSec / Math.max(60, probe.restMinutes * 60));
    const carryoverTarget = Math.min(221, pullTempF + probe.carryoverF);
    const rise = (carryoverTarget - probe.internalF) * 0.05 * Math.min(4, dtSec / 5);
    nextInternalF = Math.min(carryoverTarget + 0.5, probe.internalF + Math.max(0, rise));
  }

  const sensorsF: [number, number, number, number, number] = [
    nextInternalF,
    nextInternalF,
    nextInternalF,
    nextInternalF,
    nextInternalF,
  ];

  let lowestSensorIndex = 2;

  if (stage === 'cooking' && nextInternalF >= pullTempF) {
    stage = 'remove_from_heat';
    activeAlertMessage = `Pull ${probe.cutName} from heat now (${nextInternalF.toFixed(1)}°F).`;
    alertTriggered = 'pull';
  } else if (stage === 'resting' && restElapsedSec >= probe.restMinutes * 60) {
    stage = 'done';
    activeAlertMessage = `${probe.cutName} resting complete.`;
    alertTriggered = 'done';
  }

  const remainingDeg = Math.max(0, pullTempF - nextInternalF);
  const estimatedRemainingSec = remainingDeg / 0.02;
  const estimatedTotalSec = elapsedSec + estimatedRemainingSec;

  const lastSample = probe.history[probe.history.length - 1];
  let nextHistory = probe.history;
  if (!lastSample || elapsedSec - lastSample.elapsedSec >= Math.max(5, dtSec)) {
    nextHistory = [
      ...probe.history,
      {
        elapsedSec,
        internalF: nextInternalF,
        ambientF: nextAmbientF,
        sensorsF,
      },
    ];
  }

  return {
    alertTriggered,
    probe: {
      ...probe,
      stage,
      elapsedSec,
      restElapsedSec,
      estimatedTotalSec,
      internalF: nextInternalF,
      ambientF: nextAmbientF,
      sensorsF,
      lowestSensorIndex,
      history: nextHistory,
      activeAlertMessage,
      isRunning: stage === 'done' ? false : probe.isRunning,
    },
  };
}
