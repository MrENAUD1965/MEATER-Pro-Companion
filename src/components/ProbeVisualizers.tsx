import { useState } from 'react';
import { Flame, Thermometer } from 'lucide-react';
import {
  convertTempValue,
  formatDuration,
  formatTemp,
  type TempUnit,
} from '../data/meaterCatalog';
import type { ProbeDevice } from '../types/probe';

interface FiveSensorProps {
  probe: ProbeDevice;
  unit: TempUnit;
}

export function FiveSensorCrossSection({ probe, unit }: FiveSensorProps) {
  const sensorLabels = ['S1 · Tip', 'S2 · Lower', 'S3 · Center', 'S4 · Upper', 'S5 · Neck'];
  const sensorPositionsPct = [16, 29, 42, 55, 68];

  return (
    <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            MEATER Smart Temp 5-Sensor Array
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            5.12 in (130 mm) × 5.0 mm stainless shaft · Tracks true lowest core temperature (±0.5°F)
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          Lowest Core: <span className="font-semibold text-amber-600 dark:text-amber-400">{sensorLabels[probe.lowestSensorIndex]}</span> ({formatTemp(probe.internalF, unit, 1)})
        </div>
      </div>

      {/* Physical Probe Cross-Section Diagram */}
      <div className="relative py-6 px-2 overflow-x-auto">
        <div className="min-w-[540px] relative h-32 flex items-center">
          {/* Meat Thermal Zone Background */}
          <div
            className="absolute left-0 top-3 bottom-3 rounded-l-xl border border-rose-500/20 bg-gradient-to-r from-rose-950/20 via-rose-900/15 to-amber-900/15 dark:from-rose-950/45 dark:via-rose-900/25 dark:to-amber-900/20"
            style={{ width: '74%' }}
          >
            <span className="absolute left-3 top-2 text-[11px] font-mono text-rose-700/80 dark:text-rose-300/80">
              Internal Muscle Tissue (Max 221°F / 105°C)
            </span>
          </div>

          {/* Ambient Zone Background */}
          <div
            className="absolute right-0 top-3 bottom-3 rounded-r-xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-950/20"
            style={{ left: '74%' }}
          >
            <span className="absolute right-3 top-2 text-[11px] font-mono text-amber-700 dark:text-amber-400">
              Flame Guard Ambient (1000°F)
            </span>
          </div>

          {/* Safety Insertion Notch Line */}
          <div
            className="absolute top-2 bottom-2 border-l border-dashed border-slate-400 dark:border-slate-500"
            style={{ left: '72%' }}
          >
            <span className="absolute -bottom-1 -translate-x-1/2 text-[10px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Safety Notch
            </span>
          </div>

          {/* Stainless Steel Probe Shaft SVG */}
          <svg
            viewBox="0 0 600 44"
            className="w-full h-11 relative z-10 overflow-visible"
            aria-label="MEATER Pro 5-sensor probe cross-section"
          >
            <defs>
              <linearGradient id="steelShaft" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="45%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
              <linearGradient id="ceramicCap" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="50%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
            </defs>

            {/* Tapered Tip + Stainless Shaft */}
            <path
              d="M 28 22 L 58 14 L 456 14 L 456 30 L 58 30 Z"
              fill="url(#steelShaft)"
              stroke="#475569"
              strokeWidth="1"
            />

            {/* Safety Notch Groove */}
            <rect x="430" y="13" width="4" height="18" fill="#1e293b" />

            {/* Zirconia Ceramic Band & Ambient Cap */}
            <rect
              x="456"
              y="11"
              width="116"
              height="22"
              rx="4"
              fill="url(#ceramicCap)"
              stroke="#64748b"
              strokeWidth="1"
            />
            {/* Metallic End Collar */}
            <rect x="564" y="11" width="10" height="22" rx="2" fill="url(#steelShaft)" />

            {/* 5 Internal Sensor Nodes */}
            {sensorPositionsPct.map((pct, idx) => {
              const cx = (pct / 100) * 600;
              const isLowest = idx === probe.lowestSensorIndex;
              return (
                <g key={idx}>
                  <circle
                    cx={cx}
                    cy={22}
                    r={isLowest ? 7 : 5}
                    fill={isLowest ? '#f59e0b' : '#0f172a'}
                    stroke={isLowest ? '#fef3c7' : '#cbd5e1'}
                    strokeWidth={isLowest ? 2 : 1.5}
                  />
                  <text
                    x={cx}
                    y={25.5}
                    textAnchor="middle"
                    fontSize="8"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill={isLowest ? '#0f172a' : '#f8fafc'}
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}

            {/* Ambient Sensor Node at End Cap */}
            <circle cx={538} cy={22} r={6} fill="#ef4444" stroke="#fee2e2" strokeWidth={1.5} />
          </svg>
        </div>
      </div>

      {/* 5-Sensor Tabular Readout Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        {probe.sensorsF.map((tempF, idx) => {
          const isLowest = idx === probe.lowestSensorIndex;
          return (
            <div
              key={idx}
              className={`rounded-lg px-3 py-2.5 border transition-colors ${
                isLowest
                  ? 'border-amber-500/60 bg-amber-500/10 dark:bg-amber-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>{sensorLabels[idx]}</span>
                {isLowest && <span className="text-amber-600 dark:text-amber-400 font-semibold">MIN</span>}
              </div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {formatTemp(tempF, unit, 1)}
              </div>
            </div>
          );
        })}

        <div className="rounded-lg px-3 py-2.5 border border-rose-500/30 bg-rose-500/5 dark:bg-rose-500/10">
          <div className="flex items-center justify-between text-[11px] font-mono text-rose-600 dark:text-rose-400">
            <span>Ambient Cap</span>
            <Flame className="w-3.5 h-3.5" />
          </div>
          <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatTemp(probe.ambientF, unit, 0)}
          </div>
        </div>
      </div>
    </div>
  );
}

interface DualCurveChartProps {
  probe: ProbeDevice;
  unit: TempUnit;
}

export function DualCurveChart({ probe, unit }: DualCurveChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padLeft = 48;
  const padRight = 52;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const samples = probe.history.length > 0 ? probe.history : [
    {
      elapsedSec: 0,
      internalF: probe.internalF,
      ambientF: probe.ambientF,
      sensorsF: probe.sensorsF,
    },
  ];

  const maxTime = Math.max(samples[samples.length - 1].elapsedSec, 60);
  const minInternalY = unit === 'F' ? 32 : 0;
  const maxInternalY = Math.max(
    convertTempValue(probe.targetTempF + 25, unit),
    convertTempValue(probe.internalF + 15, unit),
    unit === 'F' ? 225 : 108
  );

  const minAmbientY = unit === 'F' ? 50 : 10;
  const maxAmbientY = Math.max(
    convertTempValue(Math.max(probe.ambientF, probe.targetAmbientF) + 60, unit),
    unit === 'F' ? 550 : 290
  );

  const xForSample = (elapsedSec: number) =>
    padLeft + (elapsedSec / maxTime) * plotW;

  const yForInternal = (tempF: number) => {
    const val = convertTempValue(tempF, unit);
    const ratio = (val - minInternalY) / (maxInternalY - minInternalY);
    return padTop + plotH - Math.min(1, Math.max(0, ratio)) * plotH;
  };

  const yForAmbient = (tempF: number) => {
    const val = convertTempValue(tempF, unit);
    const ratio = (val - minAmbientY) / (maxAmbientY - minAmbientY);
    return padTop + plotH - Math.min(1, Math.max(0, ratio)) * plotH;
  };

  const internalPath = samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForSample(s.elapsedSec).toFixed(1)} ${yForInternal(s.internalF).toFixed(1)}`)
    .join(' ');

  const ambientPath = samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForSample(s.elapsedSec).toFixed(1)} ${yForAmbient(s.ambientF).toFixed(1)}`)
    .join(' ');

  const pullTempF = probe.targetTempF - probe.carryoverF;
  const targetY = yForInternal(probe.targetTempF);
  const pullY = yForInternal(pullTempF);

  const activeSample = hoverIdx !== null && samples[hoverIdx] ? samples[hoverIdx] : samples[samples.length - 1];
  const prevSample = hoverIdx !== null && hoverIdx > 0 ? samples[hoverIdx - 1] : samples.length > 1 ? samples[samples.length - 2] : activeSample;
  const dtMin = Math.max(0.1, (activeSample.elapsedSec - prevSample.elapsedSec) / 60);
  const ratePerMin = (convertTempValue(activeSample.internalF, unit) - convertTempValue(prevSample.internalF, unit)) / dtMin;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.min(padLeft + plotW, Math.max(padLeft, relX));
    const targetSec = ((clampedX - padLeft) / plotW) * maxTime;

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < samples.length; i++) {
      const dist = Math.abs(samples[i].elapsedSec - targetSec);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Dual-Channel Thermal Curve
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-500 inline-block" />
              Internal Core ({unit === 'F' ? 'Left Axis' : 'Left Axis'})
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-rose-500 inline-block" />
              Ambient Chamber (Right Axis)
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 border-t border-dashed border-emerald-500 inline-block" />
              Target {formatTemp(probe.targetTempF, unit, 0)}
            </span>
          </div>
        </div>

        {/* Crosshair Readout HUD */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums bg-slate-50 dark:bg-[#0F141D] border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
          <div>
            <span className="text-slate-400 mr-1.5">T+</span>
            <span className="text-slate-900 dark:text-slate-100 font-semibold">
              {formatDuration(activeSample.elapsedSec)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">INT</span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">
              {formatTemp(activeSample.internalF, unit, 1)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">AMB</span>
            <span className="text-rose-600 dark:text-rose-400 font-semibold">
              {formatTemp(activeSample.ambientF, unit, 0)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">RATE</span>
            <span className="text-slate-700 dark:text-slate-300">
              {ratePerMin >= 0 ? '+' : ''}
              {ratePerMin.toFixed(1)}°/{'min'}
            </span>
          </div>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Grid Lines & Left/Right Axis Labels */}
          {yTicks.map((ratio, idx) => {
            const y = padTop + plotH - ratio * plotH;
            const leftVal = minInternalY + ratio * (maxInternalY - minInternalY);
            const rightVal = minAmbientY + ratio * (maxAmbientY - minAmbientY);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotW}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  className="fill-slate-400"
                >
                  {Math.round(leftVal)}°
                </text>
                <text
                  x={padLeft + plotW + 8}
                  y={y + 3.5}
                  textAnchor="start"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  className="fill-rose-400/80"
                >
                  {Math.round(rightVal)}°
                </text>
              </g>
            );
          })}

          {/* Pull From Heat Line */}
          <line
            x1={padLeft}
            y1={pullY}
            x2={padLeft + plotW}
            y2={pullY}
            stroke="#f59e0b"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={padLeft + 6}
            y={pullY - 5}
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
            fill="#d97706"
          >
            PULL {formatTemp(pullTempF, unit, 0)}
          </text>

          {/* Target Final Line */}
          <line
            x1={padLeft}
            y1={targetY}
            x2={padLeft + plotW}
            y2={targetY}
            stroke="#10b981"
            strokeOpacity="0.7"
            strokeDasharray="5 4"
            strokeWidth="1.25"
          />
          <text
            x={padLeft + plotW - 6}
            y={targetY - 5}
            textAnchor="end"
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
            fill="#10b981"
          >
            TARGET {formatTemp(probe.targetTempF, unit, 0)}
          </text>

          {/* Ambient Curve */}
          <path
            d={ambientPath}
            fill="none"
            stroke="#f43f5e"
            strokeWidth="1.75"
            strokeOpacity="0.75"
            strokeLinejoin="round"
          />

          {/* Internal Core Curve */}
          <path
            d={internalPath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Active Crosshair */}
          <line
            x1={xForSample(activeSample.elapsedSec)}
            y1={padTop}
            x2={xForSample(activeSample.elapsedSec)}
            y2={padTop + plotH}
            stroke="currentColor"
            className="text-slate-400/60 dark:text-slate-500/70"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={xForSample(activeSample.elapsedSec)}
            cy={yForInternal(activeSample.internalF)}
            r="4.5"
            fill="#f59e0b"
            stroke="#0b0e14"
            strokeWidth="1.5"
          />
          <circle
            cx={xForSample(activeSample.elapsedSec)}
            cy={yForAmbient(activeSample.ambientF)}
            r="4"
            fill="#f43f5e"
            stroke="#0b0e14"
            strokeWidth="1.5"
          />

          {/* X-Axis Time Markers */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => (
            <text
              key={idx}
              x={padLeft + ratio * plotW}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              className="fill-slate-400"
            >
              {formatDuration(ratio * maxTime)}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

interface TargetRingProps {
  probe: ProbeDevice;
  unit: TempUnit;
}

export function TargetProgressRing({ probe, unit }: TargetRingProps) {
  const pullTempF = probe.targetTempF - probe.carryoverF;
  const startF = 40;
  const span = Math.max(10, probe.targetTempF - startF);
  const progress = Math.min(1, Math.max(0, (probe.internalF - startF) / span));

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const stageMeta: Record<ProbeDevice['stage'], { label: string; tone: string }> = {
    ready: { label: 'Ready to Start', tone: 'text-slate-500 dark:text-slate-400' },
    cooking: { label: 'Active Cook', tone: 'text-amber-600 dark:text-amber-400' },
    remove_from_heat: { label: 'Remove From Heat', tone: 'text-rose-600 dark:text-rose-400' },
    resting: { label: 'Carryover Rest', tone: 'text-sky-600 dark:text-sky-400' },
    done: { label: 'Cook Complete', tone: 'text-emerald-600 dark:text-emerald-400' },
  };

  const remainingCookSec =
    probe.stage === 'resting'
      ? Math.max(0, probe.restMinutes * 60 - probe.restElapsedSec)
      : probe.stage === 'done'
      ? 0
      : Math.max(0, probe.estimatedTotalSec - probe.elapsedSec);

  return (
    <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col items-center text-center">
      <div className="w-full flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 mb-3">
        <span>SMART ESTIMATOR</span>
        <span className={`font-semibold ${stageMeta[probe.stage].tone}`}>
          ● {stageMeta[probe.stage].label}
        </span>
      </div>

      <div className="relative w-48 h-48 flex items-center justify-center my-2">
        <svg className="w-48 h-48 -rotate-90" viewBox="0 0 184 184">
          <circle
            cx="92"
            cy="92"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="10"
          />
          <circle
            cx="92"
            cy="92"
            r={radius}
            fill="none"
            stroke={
              probe.stage === 'done'
                ? '#10b981'
                : probe.stage === 'remove_from_heat'
                ? '#f43f5e'
                : probe.stage === 'resting'
                ? '#0ea5e9'
                : '#f59e0b'
            }
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-200"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
            <Thermometer className="w-3.5 h-3.5 text-amber-500" />
            Internal
          </div>
          <div className="text-4xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {formatTemp(probe.internalF, unit, 1)}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Target {formatTemp(probe.targetTempF, unit, 0)}
          </div>
        </div>
      </div>

      <div className="w-full grid grid-cols-3 gap-2 pt-4 mt-2 border-t border-slate-200 dark:border-slate-800 text-center">
        <div>
          <div className="text-[11px] text-slate-400">Pull At</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            {formatTemp(pullTempF, unit, 0)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">
            {probe.stage === 'resting' ? 'Rest Left' : 'Est. Left'}
          </div>
          <div className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatDuration(remainingCookSec)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Ambient</div>
          <div className="text-sm font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            {formatTemp(probe.ambientF, unit, 0)}
          </div>
        </div>
      </div>
    </div>
  );
}
