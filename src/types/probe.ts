import type { ProteinCategory } from '../data/meaterCatalog';

export type CookStage = 'ready' | 'cooking' | 'remove_from_heat' | 'resting' | 'done';

export interface TempSample {
  elapsedSec: number;
  internalF: number;
  ambientF: number;
  sensorsF: [number, number, number, number, number];
}

export interface ProbeAlerts {
  internalWarningOffsetF: number; // Alert N deg before pull temp
  ambientMinF: number;
  ambientMaxF: number;
  soundEnabled: boolean;
}

export interface ProbeDevice {
  id: string;
  name: string;
  serial: string;
  mode: 'simulated' | 'bluetooth';
  connected: boolean;
  rssiDbm: number;
  batteryPercent: number;
  estimatedBatteryHours: number;
  protein: ProteinCategory;
  cutId: string;
  cutName: string;
  donenessLabel: string;
  cookingMethod: string;
  targetTempF: number;
  carryoverF: number;
  restMinutes: number;
  stage: CookStage;
  isRunning: boolean;
  speedMultiplier: 1 | 10 | 60;
  elapsedSec: number;
  restElapsedSec: number;
  estimatedTotalSec: number;
  internalF: number;
  ambientF: number;
  targetAmbientF: number;
  sensorsF: [number, number, number, number, number];
  lowestSensorIndex: number;
  history: TempSample[];
  alerts: ProbeAlerts;
  activeAlertMessage: string | null;
}

export interface CookSessionRecord {
  id: string;
  ownerId: string;
  protein: string;
  cut: string;
  doneness: string;
  cookingMethod: string;
  targetTempF: number;
  peakInternalF: number;
  peakAmbientF: number;
  durationMinutes: number;
  restMinutes: number;
  probeName: string;
  rating: number;
  notes: string;
  tempCurve: number[];
  createdAtMs: number;
}

export interface CustomPresetRecord {
  id: string;
  ownerId: string;
  name: string;
  protein: ProteinCategory;
  cut: string;
  cookingMethod: string;
  targetTempF: number;
  ambientAlertMaxF: number;
  restMinutes: number;
  createdAtMs: number;
}
