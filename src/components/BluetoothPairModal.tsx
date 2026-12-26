import { useState } from 'react';
import { Bluetooth, CheckCircle2, Plus, Radio, X } from 'lucide-react';
import { CUT_PRESETS } from '../data/meaterCatalog';

interface BluetoothPairModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSimulatedProbe: (name: string, cutId: string) => void;
  onPairBluetoothProbe: (deviceName: string) => void;
}

export function BluetoothPairModal({
  isOpen,
  onClose,
  onAddSimulatedProbe,
  onPairBluetoothProbe,
}: BluetoothPairModalProps) {
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'unavailable' | 'paired'>('idle');
  const [scanMessage, setScanMessage] = useState<string>('');
  const [probeLabel, setProbeLabel] = useState('MEATER Pro #3');
  const [selectedCutId, setSelectedCutId] = useState(CUT_PRESETS[0].id);

  if (!isOpen) return null;

  const handleWebBluetoothScan = async () => {
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices?: boolean; optionalServices?: string[] }) => Promise<{ name?: string; id: string }>;
      };
    };

    if (!nav.bluetooth) {
      setScanStatus('unavailable');
      setScanMessage(
        'Web Bluetooth API is not exposed in this browser or sandboxed frame. Use the live thermal simulator below to add and run virtual MEATER Pro probes.'
      );
      return;
    }

    try {
      setScanStatus('scanning');
      setScanMessage('Listening for Bluetooth 5.2 Coded PHY advertisements from nearby MEATER Pro probes...');
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['battery_service', 'device_information'],
      });
      const deviceName = device.name || 'MEATER Pro BLE';
      setScanStatus('paired');
      setScanMessage(`Connected to ${deviceName}`);
      onPairBluetoothProbe(deviceName);
      setTimeout(() => {
        onClose();
        setScanStatus('idle');
      }, 900);
    } catch (err) {
      setScanStatus('unavailable');
      setScanMessage(
        err instanceof Error
          ? `Bluetooth scan cancelled or blocked (${err.message}). You can add a simulated MEATER Pro probe below.`
          : 'No physical probe selected. You can add a simulated MEATER Pro probe below.'
      );
    }
  };

  const handleAddVirtual = (e: React.FormEvent) => {
    e.preventDefault();
    onAddSimulatedProbe(probeLabel.trim() || 'MEATER Pro', selectedCutId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pair-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="pair-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Pair MEATER Pro Probe
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bluetooth 5.2 Coded PHY Long Range (up to 250 ft) · Remove probe from charging dock to wake radio
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close pairing dialog"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Physical Hardware Scan */}
        <div className="py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Scan Hardware via Web Bluetooth
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pairs directly with a nearby physical MEATER Pro probe in Chrome or Edge.
              </p>
            </div>
            <button
              type="button"
              onClick={handleWebBluetoothScan}
              disabled={scanStatus === 'scanning'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Bluetooth className="w-3.5 h-3.5" />
              {scanStatus === 'scanning' ? 'Scanning...' : 'Scan BLE'}
            </button>
          </div>

          {scanMessage && (
            <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-[#0F141D] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
              {scanStatus === 'paired' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Radio className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <span>{scanMessage}</span>
            </div>
          )}
        </div>

        {/* Add Virtual Telemetry Probe */}
        <form onSubmit={handleAddVirtual} className="pt-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Add Simulated Probe to Multi-Probe Dashboard
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Run simultaneous real-time 5-sensor thermal physics across multiple cuts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Probe Label
              </span>
              <input
                type="text"
                maxLength={40}
                value={probeLabel}
                onChange={(e) => setProbeLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F141D] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Initial Cut Profile
              </span>
              <select
                value={selectedCutId}
                onChange={(e) => setSelectedCutId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F141D] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {CUT_PRESETS.map((cut) => (
                  <option key={cut.id} value={cut.id}>
                    {cut.name} ({cut.protein})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Probe
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
