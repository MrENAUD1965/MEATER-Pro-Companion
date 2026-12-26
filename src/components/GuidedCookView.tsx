import { useState } from 'react';
import { BookmarkPlus, Check, Play, Trash2, UtensilsCrossed } from 'lucide-react';
import {
  COOKING_METHODS,
  CUT_PRESETS,
  formatTemp,
  type CutPreset,
  type ProteinCategory,
  type TempUnit,
} from '../data/meaterCatalog';
import type { CustomPresetRecord } from '../types/probe';

interface GuidedCookViewProps {
  unit: TempUnit;
  activeProbeName: string;
  customPresets: CustomPresetRecord[];
  onLaunchGuidedCook: (config: {
    cut: CutPreset;
    donenessLabel: string;
    targetTempF: number;
    carryoverF: number;
    cookingMethod: string;
    ambientF: number;
    restMinutes: number;
  }) => void;
  onLaunchCustomPreset: (preset: CustomPresetRecord) => void;
  onSaveCustomPreset: (preset: Omit<CustomPresetRecord, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onDeleteCustomPreset: (id: string) => Promise<void>;
}

const CATEGORIES: ('All' | ProteinCategory)[] = ['All', 'Beef', 'Poultry', 'Pork', 'Fish', 'Lamb', 'Duck', 'Venison', 'Game', 'Seafood', 'Bakery'];

export function GuidedCookView({
  unit,
  activeProbeName,
  customPresets,
  onLaunchGuidedCook,
  onLaunchCustomPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}: GuidedCookViewProps) {
  const [category, setCategory] = useState<'All' | ProteinCategory>('All');
  const [selectedCut, setSelectedCut] = useState<CutPreset>(CUT_PRESETS[0]);
  const [selectedDonenessIdx, setSelectedDonenessIdx] = useState(1);
  const [selectedMethod, setSelectedMethod] = useState(CUT_PRESETS[0].defaultMethod);
  const [presetName, setPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetSavedMsg, setPresetSavedMsg] = useState<string | null>(null);

  const visibleCuts =
    category === 'All' ? CUT_PRESETS : CUT_PRESETS.filter((c) => c.protein === category);

  const handleSelectCut = (cut: CutPreset) => {
    setSelectedCut(cut);
    setSelectedDonenessIdx(Math.min(1, cut.donenessOptions.length - 1));
    setSelectedMethod(cut.defaultMethod);
  };

  const activeDoneness =
    selectedCut.donenessOptions[selectedDonenessIdx] ?? selectedCut.donenessOptions[0];
  const methodSpec =
    COOKING_METHODS.find((m) => m.name === selectedMethod) ?? COOKING_METHODS[0];
  const pullTempF = activeDoneness.targetF - activeDoneness.carryoverF;

  const handleStartCook = () => {
    onLaunchGuidedCook({
      cut: selectedCut,
      donenessLabel: activeDoneness.label,
      targetTempF: activeDoneness.targetF,
      carryoverF: activeDoneness.carryoverF,
      cookingMethod: selectedMethod,
      ambientF: methodSpec.typicalAmbientF,
      restMinutes: selectedCut.defaultRestMinutes,
    });
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      presetName.trim() || `${selectedCut.name} · ${activeDoneness.label}`;
    setSavingPreset(true);
    try {
      await onSaveCustomPreset({
        name: label,
        protein: selectedCut.protein,
        cut: selectedCut.name,
        cookingMethod: selectedMethod,
        targetTempF: activeDoneness.targetF,
        ambientAlertMaxF: methodSpec.ambientMaxF,
        restMinutes: selectedCut.defaultRestMinutes,
      });
      setPresetName('');
      setPresetSavedMsg(`Saved preset "${label}"`);
      setTimeout(() => setPresetSavedMsg(null), 3500);
    } finally {
      setSavingPreset(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Category Filter */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Guided Cook System
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Select a protein cut, cooking method, and target doneness to configure {activeProbeName} with automatic carryover compensation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#131822] border border-slate-200 dark:border-slate-800">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Cut Gallery + Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cut Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleCuts.map((cut) => {
            const isSelected = cut.id === selectedCut.id;
            return (
              <button
                key={cut.id}
                type="button"
                onClick={() => handleSelectCut(cut)}
                className={`text-left rounded-xl border overflow-hidden transition-colors bg-white dark:bg-[#131822] ${
                  isSelected
                    ? 'border-amber-500 ring-1 ring-amber-500/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {cut.imageUrl ? (
                  <div className="aspect-[4/3] w-full bg-slate-900 overflow-hidden relative">
                    <img
                      src={cut.imageUrl}
                      alt={cut.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white/90 font-mono">
                      <span>{cut.protein}</span>
                      <span>~{cut.estimatedTotalMinutes} min</span>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-[4/3] w-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-[#161C28] dark:to-[#0E131B] flex flex-col justify-between p-5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
                      <span>{cut.protein}</span>
                      <span>{cut.thicknessInches} in cut</span>
                    </div>
                    <UtensilsCrossed className="w-8 h-8 text-amber-500/70" />
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Est. cook ~{cut.estimatedTotalMinutes} min · Rest {cut.defaultRestMinutes} min
                    </div>
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {cut.name}
                    </h3>
                    {isSelected && <Check className="w-4 h-4 text-amber-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {cut.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Cook Configurator */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6 lg:sticky lg:top-6">
          <div>
            <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
              {selectedCut.protein} · {selectedCut.thicknessInches} in thickness
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {selectedCut.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {selectedCut.placementTip}
            </p>
          </div>

          {/* Doneness Selection */}
          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              1. Target Doneness
            </div>
            <div className="grid grid-cols-2 gap-2">
              {selectedCut.donenessOptions.map((opt, idx) => {
                const active = idx === selectedDonenessIdx;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedDonenessIdx(idx)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {opt.label}
                    </div>
                    <div className="text-sm font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                      {formatTemp(opt.targetF, unit, 0)}
                    </div>
                  </button>
                );
              })}
            </div>
            {activeDoneness.usdaNote && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2">
                {activeDoneness.usdaNote}
              </p>
            )}
          </div>

          {/* Cooking Method */}
          <div>
            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                2. Cooking Appliance / Heat Source
              </span>
              <select
                value={selectedMethod}
                onChange={(e) => setSelectedMethod(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F141D] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {COOKING_METHODS.map((method) => (
                  <option key={method.id} value={method.name}>
                    {method.name} (~{formatTemp(method.typicalAmbientF, unit, 0)})
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {methodSpec.description}
            </p>
          </div>

          {/* Calculated Summary */}
          <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-200 dark:border-slate-800 text-center">
            <div>
              <div className="text-[11px] text-slate-400">Pull From Heat</div>
              <div className="text-base font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {formatTemp(pullTempF, unit, 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Carryover</div>
              <div className="text-base font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                +{unit === 'F' ? activeDoneness.carryoverF : Math.round((activeDoneness.carryoverF * 5) / 9)}°{unit}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Rest Window</div>
              <div className="text-base font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {selectedCut.defaultRestMinutes} min
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartCook}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <Play className="w-4 h-4" />
            Complete Guided Setup &amp; Launch Live Cook
          </button>

          {/* Save Custom Preset */}
          <form onSubmit={handleSavePreset} className="pt-2 space-y-2.5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Save Configuration as Custom Preset
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={75}
                placeholder={`${selectedCut.name} · ${activeDoneness.label}`}
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F141D] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                disabled={savingPreset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500 transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-amber-500" />
                Save
              </button>
            </div>
            {presetSavedMsg && (
              <div className="text-xs text-emerald-600 dark:text-emerald-400">{presetSavedMsg}</div>
            )}
          </form>
        </div>
      </div>

      {/* Saved Custom Presets */}
      {customPresets.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Saved Custom Presets
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customPresets.map((preset) => (
              <div
                key={preset.id}
                className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {preset.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {preset.cookingMethod} · Target {formatTemp(preset.targetTempF, unit, 0)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onLaunchCustomPreset(preset)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => onDeleteCustomPreset(preset.id)}
                    aria-label={`Delete preset ${preset.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
