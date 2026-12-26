import { useState } from 'react';
import { BatteryCharging, Bluetooth, Flame, ShieldCheck } from 'lucide-react';
import {
  FAST_CHARGE_TIERS,
  HERO_PROBE_IMAGE,
  MEATER_PRO_SPECS,
} from '../data/meaterCatalog';

export function HardwareGuideView() {
  const [chargeIdx, setChargeIdx] = useState(1);
  const [placementScenario, setPlacementScenario] = useState<'steak' | 'roast' | 'high_heat'>('steak');

  const activeCharge = FAST_CHARGE_TIERS[chargeIdx] ?? FAST_CHARGE_TIERS[1];

  const scenarioDetails = {
    steak: {
      title: 'Thin Steaks, Chops & Salmon Fillets',
      shaftNote: '5mm slim diameter enters horizontally from the edge without splitting delicate muscle fibers.',
      depthRule: 'Insert past the laser-etched Safety Notch so all 5 internal sensors (S1–S5) sit inside the cut.',
      limitRule: 'Internal max 221°F (105°C) · Searing crust max 1000°F (550°C) at exposed ceramic end.',
    },
    roast: {
      title: 'Whole Poultry, Brisket & Bone-In Roasts',
      shaftNote: 'MEATER Smart Temp automatically tracks the lowest reading across all 5 internal sensors.',
      depthRule: 'Aim toward the thickest center pocket; keep tip at least 0.5 in clear of bone or gristle.',
      limitRule: 'Ideal for 12–24 hour smoker sessions using 15–30 min dock fast-charge.',
    },
    high_heat: {
      title: 'Open Flame, Deep Fryer & Sous Vide',
      shaftNote: 'Waterproof stainless seal allows full immersion in sous vide baths, fryer oil, or dishwashers.',
      depthRule: 'Ensure the stainless section up to the zirconia collar stays inside the food during open-flame sears.',
      limitRule: 'Flame Guard™ protects ambient electronics up to 1000°F (550°C) over direct charcoal.',
    },
  }[placementScenario];

  return (
    <div className="space-y-8">
      {/* Hardware Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 relative min-h-[280px]">
          <img
            src={HERO_PROBE_IMAGE}
            alt="MEATER Pro 5mm stainless steel wireless meat thermometer probe and magnetic charging dock"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6">
            <div className="text-xs font-mono text-amber-400">
              MEATER PRO HARDWARE ARCHITECTURE
            </div>
            <h2 className="text-2xl font-bold text-white mt-1 text-balance">
              100% Wire-Free 5-Sensor Precision Probe
            </h2>
            <p className="text-sm text-slate-200 mt-1 max-w-xl">
              Engineered at 5.0 mm diameter with Flame Guard™ protection up to 1000°F, Bluetooth 5.2 Coded PHY long-range radio, and dishwasher-safe waterproof construction.
            </p>
          </div>
        </div>

        {/* Fast Charge Calculator */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-amber-600 dark:text-amber-400">
              <BatteryCharging className="w-4 h-4" />
              FAST-CHARGE PERFORMANCE
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-1">
              Dock Charge-to-Cook Ratio
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Powered by 1× AAA battery in the magnetic dock (up to 2 years of weekly cooks).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {FAST_CHARGE_TIERS.map((tier, idx) => {
              const active = idx === chargeIdx;
              return (
                <button
                  key={tier.chargeMinutes}
                  type="button"
                  onClick={() => setChargeIdx(idx)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    active
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {tier.chargeMinutes} min
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {tier.cookHours}h+
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-[#0F141D] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-white">
                {activeCharge.label}
              </span>
              <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold">
                {activeCharge.cookHours} hrs runtime
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-200"
                style={{ width: `${Math.min(100, (activeCharge.cookHours / 24) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              {activeCharge.detail}
            </p>
          </div>
        </div>
      </section>

      {/* Verified Hardware Specification Grid */}
      <section className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Verified MEATER Pro Technical Specifications
          </h3>
          <span className="text-xs font-mono text-slate-400">
            5 Internal + 1 Ambient Multisensor Architecture
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MEATER_PRO_SPECS.map((spec) => (
            <div
              key={spec.label}
              className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">{spec.label}</div>
              <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {spec.value}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                {spec.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Placement & Connectivity Guide */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Safety Notch Placement Guide
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F141D] border border-slate-200 dark:border-slate-800">
              {[
                { id: 'steak', label: 'Thin Cuts' },
                { id: 'roast', label: 'Roasts' },
                { id: 'high_heat', label: 'High Heat' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlacementScenario(tab.id as 'steak' | 'roast' | 'high_heat')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    placementScenario === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              {scenarioDetails.title}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]">
                <div className="font-semibold text-amber-600 dark:text-amber-400 mb-1">
                  1. Insertion Depth
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {scenarioDetails.depthRule}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]">
                <div className="font-semibold text-slate-900 dark:text-white mb-1">
                  2. Sensor Advantage
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {scenarioDetails.shaftNote}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]">
                <div className="font-semibold text-rose-600 dark:text-rose-400 mb-1">
                  3. Thermal Limit
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {scenarioDetails.limitRule}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Bluetooth className="w-4 h-4 text-sky-500" />
            Connectivity &amp; MEATER Link Topology
          </h3>
          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]">
              <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                <span>Direct Bluetooth 5.2 Coded PHY</span>
                <span className="font-mono text-sky-600 dark:text-sky-400">Up to 250 ft</span>
              </div>
              <p className="mt-1">
                Long-range physical layer penetrates kettle lids, smoker chambers, and oven doors while conserving probe battery.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F141D]">
              <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between">
                <span>MEATER Link &amp; Cloud Bridge</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> Unlimited Range
                </span>
              </div>
              <p className="mt-1">
                Pair a secondary device near your grill over Wi-Fi to mirror live probe telemetry and Cook Log history anywhere.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
