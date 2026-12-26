import { COOKING_METHODS, CUT_PRESETS, type CutPreset } from '../data/meaterCatalog';
import type { CookStage, ProbeDevice, TempSample } from '../types/probe';

export function createProbeFromCut(
  id: string,
  name: string,
  cut: CutPreset,
  mode: 'simulated' | 'bluetooth' = 'simulated',
  autoStart = false
): ProbeDevice {
  const doneness = cut.donenessOptions[Math.min(1, cut.donenessOptions.length - 1)] ?? cut.donenessOptions[0];
  const methodSpec = COOKING_METHODS.find((m) => m.name === cut.defaultMethod) ?? COOKING_METHODS[0];
  const baseTempF = 48;
  const sensorsF: [number, number, number, number, number] = [
    baseTempF + 2.4,
    baseTempF + 1.1,
    baseTempF,
    baseTempF + 1.4,
    baseTempF + 3.2,
  ];

  const initialSample: TempSample = {
    elapsedSec: 0,
    internalF: baseTempF,
    ambientF: autoStart ? methodSpec.typicalAmbientF * 0.65 : 72,
    sensorsF,
  };

  return {
    id,
    name,
    serial: `MP-${Math.floor(100000 + Math.random() * 899999)}`,
    mode,
    connected: true,
    rssiDbm: -61,
    batteryPercent: 92,
    estimatedBatteryHours: 22.1,
    protein: cut.protein,
    cutId: cut.id,
    cutName: cut.name,
    donenessLabel: doneness.label,
    cookingMethod: cut.defaultMethod,
    targetTempF: doneness.targetF,
    carryoverF: doneness.carryoverF,
    restMinutes: cut.defaultRestMinutes,
    stage: autoStart ? 'cooking' : 'ready',
    isRunning: autoStart,
    speedMultiplier: 10,
    elapsedSec: 0,
    restElapsedSec: 0,
    estimatedTotalSec: cut.estimatedTotalMinutes * 60,
    internalF: baseTempF,
    ambientF: initialSample.ambientF,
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

  const p1 = createProbeFromCut('probe_1', 'MEATER Pro #1', ribeye, 'simulated', true);
  // Pre-seed a few minutes of telemetry so the chart and curves look active immediately
  let seeded = p1;
  for (let i = 0; i < 14; i++) {
    seeded = advanceProbeTick(seeded, 25).probe;
  }

  const p2 = createProbeFromCut('probe_2', 'MEATER Pro #2', chicken, 'simulated', false);
  return [seeded, p2];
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

  // Ambient chamber physics
  const desiredAmbient =
    stage === 'resting' || stage === 'remove_from_heat' ? 74 : probe.targetAmbientF;
  const ambientOscillation = Math.sin(elapsedSec / 22) * 3.5;
  const ambientApproach = (desiredAmbient - probe.ambientF) * Math.min(0.35, dtSec / 18);
  const nextAmbientF = Math.min(
    1020,
    Math.max(40, probe.ambientF + ambientApproach + (stage === 'cooking' ? ambientOscillation * 0.25 : 0))
  );

  // Core heating / carryover physics
  let nextInternalF = probe.internalF;
  if (stage === 'cooking' || stage === 'remove_from_heat') {
    const tempDelta = Math.max(5, nextAmbientF - probe.internalF);
    // Realistic Newton cooling/heating curve scaled to cut duration
    const baseRateFPerSec = (tempDelta / 3800) * (1 + (probe.targetAmbientF > 350 ? 0.55 : 0));
    // Simulate slight smoker stall around 160-170F for high target cuts
    const inStall = probe.targetTempF > 185 && probe.internalF > 158 && probe.internalF < 172;
    const stallFactor = inStall ? 0.42 : 1;
    nextInternalF = Math.min(221, probe.internalF + baseRateFPerSec * stallFactor * dtSec);
  } else if (stage === 'resting') {
    restElapsedSec += dtSec;
    const restProgress = Math.min(1, restElapsedSec / Math.max(60, probe.restMinutes * 60));
    const carryoverTarget = Math.min(221, pullTempF + probe.carryoverF);
    const rise = (carryoverTarget - probe.internalF) * (restProgress < 0.7 ? 0.14 : 0.04) * Math.min(4, dtSec / 5);
    nextInternalF = Math.min(carryoverTarget + 0.6, probe.internalF + Math.max(0, rise));
  }

  // 5-sensor spatial gradient along 130mm shaft (center sensors coolest during heating)
  const gradientScale = stage === 'resting' ? 0.55 : Math.min(5.5, Math.max(0.8, (nextAmbientF - nextInternalF) / 70));
  const offsets: [number, number, number, number, number] = [
    gradientScale * 0.55,
    gradientScale * 0.18,
    0,
    gradientScale * 0.25,
    gradientScale * 0.85,
  ];
  const sensorsF: [number, number, number, number, number] = [
    Number((nextInternalF + offsets[0]).toFixed(1)),
    Number((nextInternalF + offsets[1]).toFixed(1)),
    Number((nextInternalF + offsets[2]).toFixed(1)),
    Number((nextInternalF + offsets[3]).toFixed(1)),
    Number((nextInternalF + offsets[4]).toFixed(1)),
  ];

  let lowestSensorIndex = 0;
  for (let i = 1; i < sensorsF.length; i++) {
    if (sensorsF[i] < sensorsF[lowestSensorIndex]) {
      lowestSensorIndex = i;
    }
  }
  const trueLowestF = sensorsF[lowestSensorIndex];

  // Stage transitions & Smart Estimator
  if (stage === 'cooking' && trueLowestF >= pullTempF) {
    stage = 'remove_from_heat';
    activeAlertMessage = `Pull ${probe.cutName} from heat now (${trueLowestF.toFixed(1)}°F). Carryover heat will finish to ${probe.targetTempF}°F.`;
    alertTriggered = 'pull';
  } else if (stage === 'resting' && restElapsedSec >= probe.restMinutes * 60) {
    stage = 'done';
    activeAlertMessage = `${probe.cutName} resting complete (${trueLowestF.toFixed(1)}°F). Ready to slice and serve.`;
    alertTriggered = 'done';
  } else if (
    stage === 'cooking' &&
    nextAmbientF > probe.alerts.ambientMaxF &&
    probe.activeAlertMessage === null
  ) {
    activeAlertMessage = `Ambient temperature (${Math.round(nextAmbientF)}°F) exceeded pit upper alert (${Math.round(probe.alerts.ambientMaxF)}°F).`;
    alertTriggered = 'warning';
  } else if (
    stage === 'cooking' &&
    nextAmbientF < probe.alerts.ambientMinF &&
    elapsedSec > 120 &&
    probe.activeAlertMessage === null
  ) {
    activeAlertMessage = `Ambient temperature (${Math.round(nextAmbientF)}°F) dropped below pit minimum (${Math.round(probe.alerts.ambientMinF)}°F).`;
    alertTriggered = 'warning';
  }

  // Dynamic remaining cook estimate
  const remainingDeg = Math.max(0, pullTempF - trueLowestF);
  const instRate = Math.max(0.015, (nextAmbientF - trueLowestF) / 3600);
  const estimatedRemainingSec = remainingDeg / instRate;
  const estimatedTotalSec = elapsedSec + estimatedRemainingSec;

  // Append sample to history (keep up to 140 points by thinning if needed)
  const lastSample = probe.history[probe.history.length - 1];
  let nextHistory = probe.history;
  if (!lastSample || elapsedSec - lastSample.elapsedSec >= Math.max(5, dtSec)) {
    nextHistory = [
      ...probe.history,
      {
        elapsedSec,
        internalF: trueLowestF,
        ambientF: nextAmbientF,
        sensorsF,
      },
    ];
    if (nextHistory.length > 140) {
      nextHistory = nextHistory.filter((_, idx) => idx % 2 === 0 || idx === nextHistory.length - 1);
    }
  }

  return {
    alertTriggered,
    probe: {
      ...probe,
      stage,
      elapsedSec,
      restElapsedSec,
      estimatedTotalSec,
      internalF: trueLowestF,
      ambientF: nextAmbientF,
      sensorsF,
      lowestSensorIndex,
      history: nextHistory,
      activeAlertMessage,
      isRunning: stage === 'done' ? false : probe.isRunning,
      rssiDbm: -64 + Math.round(Math.sin(elapsedSec / 15) * 3),
    },
  };
}
