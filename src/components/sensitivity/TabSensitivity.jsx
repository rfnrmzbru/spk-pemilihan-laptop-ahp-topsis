import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Lock,
  Minus,
  RotateCcw,
} from 'lucide-react';
import { calculateTOPSIS } from '../../engine/topsis.js';
import { compareRankings, rebalanceWeights } from '../../engine/sensitivity.js';
import {
  formatDecimal,
  formatPercent,
  getSegmentBadgeClasses,
} from '../../utils/formatters.js';

export default function TabSensitivity({
  laptops,
  criteria,
  activeTemplate,
  isCustomMatrix,
  ahpResult,
  topsisResult,
  onResetToTemplate,
}) {
  const [selectedCriterionIndex, setSelectedCriterionIndex] = useState(0);
  const [customTargetWeight, setCustomTargetWeight] = useState(null);

  const baselineWeights = ahpResult.weights;
  const baselineTargetWeight = baselineWeights[selectedCriterionIndex] ?? 0;

  const isSimulatingCustom = customTargetWeight !== null;

  const simulatedWeights = useMemo(() => {
    if (!isSimulatingCustom) {
      return baselineWeights;
    }
    return rebalanceWeights(
      baselineWeights,
      selectedCriterionIndex,
      customTargetWeight
    );
  }, [
    baselineWeights,
    selectedCriterionIndex,
    customTargetWeight,
    isSimulatingCustom,
  ]);

  const simulatedTopsis = useMemo(() => {
    if (!ahpResult.isConsistent || !topsisResult || laptops.length === 0) {
      return null;
    }
    return calculateTOPSIS(laptops, criteria, simulatedWeights);
  }, [ahpResult.isConsistent, topsisResult, laptops, criteria, simulatedWeights]);

  const comparison = useMemo(() => {
    if (!topsisResult || !simulatedTopsis) return [];
    return compareRankings(
      topsisResult.rankedResults,
      simulatedTopsis.rankedResults
    );
  }, [topsisResult, simulatedTopsis]);

  if (!ahpResult.isConsistent || !topsisResult || !simulatedTopsis) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <section className="rounded-3xl border border-rose-200 bg-rose-50/70 p-8 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-rose-900">
            Simulator Sensitivitas Menunggu Konsistensi AHP
          </h3>
          <p className="text-sm text-rose-800 max-w-xl mx-auto mt-1.5">
            Matriks perbandingan AHP saat ini memiliki CR &gt; 10%. Kembalikan ke template konsisten agar simulator dapat membandingkan peringkat baseline dan simulasi.
          </p>
          <button
            type="button"
            onClick={onResetToTemplate}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset ke Template</span>
          </button>
        </section>
      </div>
    );
  }

  const activeCriterion = criteria[selectedCriterionIndex];
  const currentSimulatedTargetWeight =
    simulatedWeights[selectedCriterionIndex] ?? baselineTargetWeight;
  const sliderPercentValue = Math.min(
    70,
    Math.max(5, Math.round(currentSimulatedTargetWeight * 100))
  );

  const baselineWinner = topsisResult.rankedResults[0];
  const simulatedWinner = simulatedTopsis.rankedResults[0];
  const changedCount = comparison.filter((row) => row.status !== 'same').length;
  const winnerChanged =
    baselineWinner.alternative.id !== simulatedWinner.alternative.id;

  const handleSelectCriterion = (index) => {
    setSelectedCriterionIndex(index);
    setCustomTargetWeight(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Control Panel */}
      <section className="bg-white rounded-3xl border border-stone-200/70 p-6 md:p-8 shadow-[0_2px_20px_rgba(28,28,27,0.03)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1C1B] flex flex-wrap items-center gap-2">
              <Activity className="w-5 h-5 text-[#4A4E3A]" />
              <span>Simulator Analisis Sensitivitas Bobot Kriteria</span>
              {activeTemplate && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F5F2] text-stone-700 border border-stone-200">
                  Baseline: {activeTemplate.badge}
                </span>
              )}
              {isCustomMatrix && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200">
                  Dimodifikasi
                </span>
              )}
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              Pilih 1 kriteria dan ubah bobotnya dari 5% hingga 70%. Kelima kriteria lain otomatis diskalakan secara proporsional agar total bobot selalu tepat sama dengan 1,00.
            </p>
          </div>

          {isSimulatingCustom && (
            <button
              type="button"
              onClick={() => setCustomTargetWeight(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#F5F5F2] text-[#1C1C1B] border border-stone-200 hover:bg-stone-200/70 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ke Bobot Baseline</span>
            </button>
          )}
        </div>

        {/* Criterion selector */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2.5">
            1. Pilih Kriteria Target Simulasi
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {criteria.map((c, idx) => {
              const isSelected = idx === selectedCriterionIndex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCriterion(idx)}
                  className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1C1C1B] text-white border-[#1C1C1B] shadow-xs'
                      : 'bg-[#FAF9F6] text-[#1C1C1B] border-stone-200/80 hover:border-stone-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{c.id}</span>
                    <span className="tabular-nums opacity-90">
                      {formatPercent(baselineWeights[idx], 1)}
                    </span>
                  </div>
                  <div className="text-xs font-medium truncate mt-1">
                    {c.singkatan}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weight Slider */}
        <div className="rounded-2xl bg-[#FAF9F6] border border-stone-200/80 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                2. Atur Bobot Simulasi untuk {activeCriterion.id} —{' '}
                {activeCriterion.nama}
              </span>
              <div className="text-xs text-stone-600 mt-0.5 tabular-nums">
                Bobot Baseline AHP:{' '}
                <strong className="text-[#1C1C1B]">
                  {formatPercent(baselineTargetWeight, 2)}
                </strong>{' '}
                ({formatDecimal(baselineTargetWeight, 4)})
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500">Bobot Simulasi:</span>
              <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#4A4E3A] text-white text-sm font-bold tabular-nums">
                {formatPercent(currentSimulatedTargetWeight, 2)}
              </span>
            </div>
          </div>

          <div>
            <input
              type="range"
              min={5}
              max={70}
              step={1}
              value={sliderPercentValue}
              aria-label={`Slider bobot simulasi ${activeCriterion.nama}`}
              onChange={(e) =>
                setCustomTargetWeight(Number(e.target.value) / 100)
              }
              className="w-full saaty-slider bg-[#E5E6DF]"
            />
            <div className="flex justify-between text-[11px] font-medium text-stone-500 mt-1.5 tabular-nums">
              <span>5%</span>
              <span>20%</span>
              <span>35%</span>
              <span>50%</span>
              <span>70%</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-stone-500 mr-1">Uji cepat:</span>
            {[10, 25, 40, 55, 70].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setCustomTargetWeight(pct / 100)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border tabular-nums cursor-pointer transition-colors ${
                  isSimulatingCustom && sliderPercentValue === pct
                    ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Rebalanced Weights Visualization */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Distribusi Bobot Baseline vs Simulasi (Penyesuaian Proporsional)
            </span>
            <span className="text-xs font-semibold text-[#4A4E3A] bg-[#EEF0E8] border border-[#D5D9C8] px-3 py-0.5 rounded-full tabular-nums">
              Total Bobot ={' '}
              {formatDecimal(
                simulatedWeights.reduce((a, b) => a + b, 0),
                4
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {criteria.map((c, idx) => {
              const baseW = baselineWeights[idx];
              const simW = simulatedWeights[idx];
              const delta = simW - baseW;
              const isTarget = idx === selectedCriterionIndex;

              return (
                <div
                  key={c.id}
                  className={`rounded-2xl border p-3.5 ${
                    isTarget
                      ? 'bg-[#F4F5F0] border-[#6E7259]/50'
                      : 'bg-white border-stone-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#1C1C1B]">
                      {c.id} — {c.singkatan}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        Math.abs(delta) < 1e-6
                          ? 'text-stone-400'
                          : delta > 0
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {delta > 1e-6 ? '+' : ''}
                      {formatPercent(delta, 2)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between text-xs tabular-nums mb-2">
                    <span className="text-stone-500">
                      Baseline: {formatPercent(baseW, 2)}
                    </span>
                    <span className="font-bold text-[#4A4E3A]">
                      Simulasi: {formatPercent(simW, 2)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-stone-400"
                        style={{ width: `${Math.min(100, baseW * 100)}%` }}
                      />
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#6E7259] transition-all duration-200"
                        style={{ width: `${Math.min(100, simW * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl border border-stone-200/70 p-5 shadow-[0_2px_16px_rgba(28,28,27,0.03)]">
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Juara #1 Baseline
          </div>
          <div className="text-base font-bold text-[#1C1C1B] mt-1">
            {baselineWinner.alternative.nama}
          </div>
          <div className="text-xs text-stone-600 mt-1 tabular-nums">
            Skor V<sub>i</sub> = {formatDecimal(baselineWinner.preference, 4)}
          </div>
        </div>

        <div
          className={`rounded-3xl border p-5 shadow-[0_2px_16px_rgba(28,28,27,0.03)] ${
            winnerChanged
              ? 'bg-amber-50/80 border-amber-200'
              : 'bg-white border-stone-200/70'
          }`}
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Juara #1 Simulasi
          </div>
          <div className="text-base font-bold text-[#1C1C1B] mt-1">
            {simulatedWinner.alternative.nama}
          </div>
          <div className="text-xs text-stone-600 mt-1 tabular-nums">
            Skor V<sub>i</sub>&apos; ={' '}
            {formatDecimal(simulatedWinner.preference, 4)}{' '}
            {winnerChanged ? '• Puncak Berubah!' : '• Puncak Tetap'}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/70 p-5 shadow-[0_2px_16px_rgba(28,28,27,0.03)]">
          <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Stabilitas Peringkat
          </div>
          <div className="text-base font-bold text-[#1C1C1B] mt-1 tabular-nums">
            {changedCount} dari {comparison.length} Alternatif Berubah Posisi
          </div>
          <div className="text-xs text-stone-600 mt-1">
            {changedCount === 0
              ? 'Urutan peringkat sepenuhnya stabil terhadap bobot ini.'
              : 'Perubahan bobot memengaruhi urutan prioritas laptop.'}
          </div>
        </div>
      </div>

      {/* Baseline vs Simulation Comparison Table */}
      <section className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_20px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-6 border-b border-stone-100">
          <h3 className="text-lg font-bold text-[#1C1C1B]">
            Perbandingan Peringkat Baseline vs Peringkat Simulasi
          </h3>
          <p className="text-sm text-stone-500 mt-0.5">
            Diurutkan berdasarkan peringkat simulasi terbaru beserta indikator perubahan posisi dan selisih skor preferensi.
          </p>
        </div>

        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-xs font-semibold text-stone-600 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4 text-center">Peringkat Simulasi</th>
                <th className="py-3.5 px-4 text-center">Perubahan</th>
                <th className="py-3.5 px-4 text-center">Peringkat Baseline</th>
                <th className="py-3.5 px-4 min-w-[220px]">Laptop</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Segmen</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Skor Baseline (V<sub>i</sub>)
                </th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap bg-[#ECEFE7] text-[#4A4E3A]">
                  Skor Simulasi (V<sub>i</sub>&apos;)
                </th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">
                  Selisih (ΔV)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              {comparison.map((row) => (
                <tr key={row.alternative.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${
                        row.simulatedRank === 1
                          ? 'bg-[#4A4E3A] text-white'
                          : row.simulatedRank <= 3
                            ? 'bg-[#1C1C1B] text-white'
                            : 'bg-stone-100 text-stone-700 border border-stone-200'
                      }`}
                    >
                      #{row.simulatedRank}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    {row.status === 'up' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <ArrowUp className="w-3.5 h-3.5" />
                        <span>Naik {row.rankDelta}</span>
                      </span>
                    )}
                    {row.status === 'down' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
                        <ArrowDown className="w-3.5 h-3.5" />
                        <span>Turun {Math.abs(row.rankDelta)}</span>
                      </span>
                    )}
                    {row.status === 'same' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-600 border border-stone-200">
                        <Minus className="w-3.5 h-3.5" />
                        <span>Tetap</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center font-semibold text-stone-600">
                    #{row.baselineRank}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs text-stone-500 mr-2">
                      {row.alternative.id}
                    </span>
                    <span className="font-semibold text-[#1C1C1B]">
                      {row.alternative.nama}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getSegmentBadgeClasses(
                        row.alternative.segmen
                      )}`}
                    >
                      {row.alternative.segmen}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-stone-600">
                    {formatDecimal(row.baselineScore, 4)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-[#4A4E3A] bg-[#F4F5F0]">
                    {formatDecimal(row.simulatedScore, 4)}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-semibold ${
                      Math.abs(row.scoreDelta) < 1e-6
                        ? 'text-stone-400'
                        : row.scoreDelta > 0
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                    }`}
                  >
                    {row.scoreDelta > 1e-6 ? '+' : ''}
                    {formatDecimal(row.scoreDelta, 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
