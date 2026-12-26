import { useState } from 'react';
import { Cloud, CloudOff, LogIn, LogOut, Pencil, Search, Star, Trash2 } from 'lucide-react';
import { formatTemp, type TempUnit } from '../data/meaterCatalog';
import type { User } from '../lib/firebase';
import type { CookSessionRecord } from '../types/probe';

interface CookLogViewProps {
  unit: TempUnit;
  user: User | null;
  authLoading: boolean;
  cooks: CookSessionRecord[];
  cooksLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateCook: (id: string, rating: number, notes: string) => Promise<void>;
  onDeleteCook: (id: string) => Promise<void>;
  onNavigateLive: () => void;
}

const PROTEIN_FILTERS = ['All', 'Beef', 'Poultry', 'Pork', 'Fish', 'Lamb'];

function CurveSparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 140;
  const h = 42;
  const min = Math.min(...values);
  const max = Math.max(...values, min + 10);

  const path = values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * w;
      const y = h - 4 - ((v - min) / (max - min)) * (h - 8);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-36 h-10 shrink-0" aria-label="Temperature curve preview">
      <path d={path} fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CookLogView({
  unit,
  user,
  authLoading,
  cooks,
  cooksLoading,
  onSignIn,
  onSignOut,
  onUpdateCook,
  onDeleteCook,
  onNavigateLive,
}: CookLogViewProps) {
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editNotes, setEditNotes] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const filteredCooks = cooks.filter((cook) => {
    const matchesProtein = filter === 'All' || cook.protein === filter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      cook.cut.toLowerCase().includes(q) ||
      cook.cookingMethod.toLowerCase().includes(q) ||
      cook.notes.toLowerCase().includes(q);
    return matchesProtein && matchesSearch;
  });

  const startEdit = (cook: CookSessionRecord) => {
    setEditingId(cook.id);
    setEditRating(cook.rating);
    setEditNotes(cook.notes);
  };

  const handleSaveEdit = async (id: string) => {
    setSavingId(id);
    try {
      await onUpdateCook(id, editRating, editNotes);
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cloud Sync Banner */}
      <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {user ? (
            <Cloud className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
          ) : (
            <CloudOff className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
          )}
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {user ? 'MEATER Cloud Sync Active' : 'Local Cook History Preview'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user
                ? `Signed in as ${user.email || user.displayName}. Your cook logs and custom presets sync securely to Firestore.`
                : 'Sign in with Google to persist your cook logs, temperature curves, and custom presets across devices.'}
            </p>
          </div>
        </div>

        {!authLoading && (
          <div>
            {user ? (
              <button
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In with Google
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#131822] border border-slate-200 dark:border-slate-800">
          {PROTEIN_FILTERS.map((prot) => (
            <button
              key={prot}
              onClick={() => setFilter(prot)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === prot
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {prot}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cut, method, notes..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131822] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Cook Entries */}
      {cooksLoading ? (
        <div className="space-y-3">
          {[1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="h-28 rounded-xl bg-slate-200/60 dark:bg-slate-800/40 animate-pulse border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
      ) : filteredCooks.length === 0 ? (
        <div className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            No Matching Cook Sessions
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Run a cook on the Live Probe dashboard and click &ldquo;Log Cook&rdquo; to record your internal curve, peak ambient temperature, and tasting notes.
          </p>
          <button
            onClick={onNavigateLive}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
          >
            Go to Live Probe
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCooks.map((cook) => {
            const isEditing = editingId === cook.id;
            const dateStr = new Date(cook.createdAtMs).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <article
                key={cook.id}
                className="bg-white dark:bg-[#131822] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{cook.protein}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cook.doneness}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cook.cookingMethod}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-1">
                      {cook.cut}
                    </h3>
                  </div>

                  <div className="flex items-center gap-5">
                    <CurveSparkline values={cook.tempCurve} />

                    <div className="flex items-center gap-1" aria-label={`Rated ${cook.rating} of 5`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= cook.rating
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(cook)}
                        aria-label={`Edit ${cook.cut} notes`}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteCook(cook.id)}
                        aria-label={`Delete ${cook.cut}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tabular Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-3 border-y border-slate-100 dark:border-slate-800/80 text-xs">
                  <div>
                    <div className="text-slate-400">Target Temp</div>
                    <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatTemp(cook.targetTempF, unit, 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Peak Internal</div>
                    <div className="font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                      {formatTemp(cook.peakInternalF, unit, 1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Peak Ambient</div>
                    <div className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
                      {formatTemp(cook.peakAmbientF, unit, 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Cook Time</div>
                    <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                      {cook.durationMinutes} min
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Rest Window</div>
                    <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                      {cook.restMinutes} min
                    </div>
                  </div>
                </div>

                {/* Notes or Edit Form */}
                {isEditing ? (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400">Rating:</span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setEditRating(star)}
                          className={`w-7 h-7 rounded font-mono text-xs font-semibold border ${
                            editRating >= star
                              ? 'bg-amber-500 border-amber-500 text-slate-950'
                              : 'border-slate-200 dark:border-slate-700 text-slate-400'
                          }`}
                        >
                          {star}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      maxLength={900}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F141D] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingId === cook.id}
                        onClick={() => handleSaveEdit(cook.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50"
                      >
                        {savingId === cook.id ? 'Saving...' : 'Save Notes'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {cook.notes || 'No tasting notes recorded for this session.'}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
