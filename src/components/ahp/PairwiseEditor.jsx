import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  SAATY_SCALE_LABELS,
  formatSaatyRatio,
  getUpperTrianglePairs,
  saatySliderToValue,
  valueToSaatySlider,
} from '../../engine/ahp.js';
import { formatDecimal, formatPercent } from '../../utils/formatters.js';

const SAATY_TICKS = [9, 8, 7, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function PairwiseEditor({
  criteria,
  activeMatrix,
  ahpResult,
  isCustomMatrix,
  onUpdateMatrixPair,
  onResetToDefault,
  onClose,
}) {
  const pairs = useMemo(() => getUpperTrianglePairs(criteria), [criteria]);
  const { cr, ci, ri, lambdaMax, isConsistent, n } = ahpResult;
  const meterPercent = Math.min(100, Math.max(0, (cr / 0.2) * 100));

  return (
    <section
      aria-label="Panel Custom Skala Saaty"
      className="bg-white rounded-3xl border border-stone-200/80 shadow-[0_2px_20px_rgba(28,28,27,0.03)] overflow-hidden"
    >
      {/* Header Panel + Real-Time CR Bar */}
      <div className="p-6 md:p-8 border-b border-stone-200/70 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-[#1C1C1B] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#4A4E3A]" />
                <span>Custom Skala Saaty (15 Pasang Kriteria)</span>
              </h3>
              {isCustomMatrix && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200">
                  Dimodifikasi
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Geser ke kiri untuk mengunggulkan Kriteria A, posisi tengah (1) berarti sama penting, atau ke kanan untuk mengunggulkan Kriteria B.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetToDefault}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#F5F5F2] text-[#1C1C1B] border border-stone-200 hover:bg-stone-200/70 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ke Template Default</span>
            </button>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1C1C1B] text-white hover:bg-stone-800 transition-colors cursor-pointer"
              >
                <span>Tutup Panel</span>
                <ChevronUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Bar Status Validasi CR Real-Time */}
        <div
          className={`rounded-2xl p-4 border transition-colors ${
            isConsistent
              ? 'bg-emerald-50/70 border-emerald-200/80'
              : 'bg-rose-50/90 border-rose-200'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {isConsistent ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
              )}
              <div className="text-xs sm:text-sm">
                <span
                  className={`font-bold ${
                    isConsistent ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  {isConsistent
                    ? 'Matriks Konsisten (CR ≤ 10%)'
                    : 'Matriks Tidak Konsisten (CR > 10%)'}
                </span>
                <span className="mx-2 text-stone-400">•</span>
                <span className="font-semibold tabular-nums text-[#1C1C1B]">
                  CR = {formatPercent(cr, 2)} ({formatDecimal(cr, 4)})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-white/90 border border-stone-200/80 text-stone-700 font-medium">
                λ maks: <strong className="text-[#1C1C1B]">{formatDecimal(lambdaMax, 4)}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/90 border border-stone-200/80 text-stone-700 font-medium">
                CI: <strong className="text-[#1C1C1B]">{formatDecimal(ci, 4)}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/90 border border-stone-200/80 text-stone-700 font-medium">
                RI (n={n}): <strong className="text-[#1C1C1B]">{formatDecimal(ri, 2)}</strong>
              </span>
            </div>
          </div>

          <div className="mt-3">
            <div className="relative h-2 w-full rounded-full bg-white/80 border border-stone-200/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isConsistent ? 'bg-[#6E7259]' : 'bg-rose-600'
                }`}
                style={{ width: `${meterPercent}%` }}
              />
              <div
                title="Batas Konsistensi CR = 10%"
                className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#1C1C1B]/50"
              />
            </div>
            <div className="flex justify-between text-[10px] font-medium text-stone-500 mt-1 tabular-nums">
              <span>0% (Sempurna)</span>
              <span className="font-semibold text-[#1C1C1B]">Batas Toleransi 10%</span>
              <span>≥ 20%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid 15 Pasang Slider Skala Saaty */}
      <div className="bg-[#FAF9F6] p-5 md:p-8 space-y-3">
        {pairs.map((pair) => {
          const rawValue = activeMatrix?.[pair.i]?.[pair.j] ?? 1;
          const sliderPos = valueToSaatySlider(rawValue);
          const ratio = formatSaatyRatio(rawValue);
          const clampedIntensity = Math.min(
            9,
            Math.max(1, Math.round(ratio.intensity))
          );
          const scaleText =
            ratio.dominant !== 'equal' && ratio.intensity < 1.5
              ? 'Antara sama & sedikit lebih penting'
              : SAATY_SCALE_LABELS[clampedIntensity] || 'Nilai kustom';

          return (
            <div
              key={pair.key}
              className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-[0_1px_4px_rgba(28,28,27,0.02)]"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-3">
                {/* Kriteria A (Kiri) */}
                <div
                  className={`md:col-span-3 rounded-xl px-3.5 py-2.5 border transition-colors ${
                    ratio.dominant === 'left'
                      ? 'bg-[#1C1C1B] border-[#1C1C1B] text-white'
                      : 'bg-[#F5F5F2] border-stone-200/60 text-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-bold ${
                        ratio.dominant === 'left'
                          ? 'text-[#D6DBC2]'
                          : 'text-[#1C1C1B]'
                      }`}
                    >
                      {pair.left.id}
                    </span>
                    {ratio.dominant === 'left' && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-white tabular-nums whitespace-nowrap shrink-0">
                        Unggul {ratio.intensity}×
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold truncate mt-0.5">
                    {pair.left.nama}
                  </div>
                </div>

                {/* Slider Tengah */}
                <div className="md:col-span-6 px-1 sm:px-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-medium text-stone-400">
                      ← {pair.left.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold tabular-nums border ${
                        ratio.dominant === 'equal'
                          ? 'bg-[#F5F5F2] text-[#1C1C1B] border-stone-200'
                          : ratio.dominant === 'left'
                            ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                            : 'bg-[#4A4E3A] text-white border-[#4A4E3A]'
                      }`}
                    >
                      <span>{ratio.label}</span>
                      <span className="font-normal opacity-80">• {scaleText}</span>
                    </span>
                    <span className="text-[11px] font-medium text-stone-400">
                      {pair.right.id} →
                    </span>
                  </div>

                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={1}
                    value={sliderPos}
                    aria-label={`Perbandingan ${pair.left.nama} vs ${pair.right.nama}`}
                    onChange={(e) => {
                      const nextPos = Number(e.target.value);
                      onUpdateMatrixPair(
                        pair.i,
                        pair.j,
                        saatySliderToValue(nextPos)
                      );
                    }}
                    className="w-full saaty-slider bg-gradient-to-r from-stone-300 via-stone-200 to-[#D5D9C8]"
                  />

                  <div className="grid grid-cols-17 text-center mt-1 select-none">
                    {SAATY_TICKS.map((tick, idx) => {
                      const tickPos = idx - 8;
                      const isCurrent = tickPos === sliderPos;
                      return (
                        <span
                          key={`${pair.key}-tick-${idx}`}
                          className={`text-[10px] tabular-nums ${
                            isCurrent
                              ? 'font-bold text-[#1C1C1B]'
                              : tick === 1
                                ? 'font-semibold text-stone-600'
                                : 'text-stone-400'
                          }`}
                        >
                          {tick}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Kriteria B (Kanan) */}
                <div
                  className={`md:col-span-3 rounded-xl px-3.5 py-2.5 border transition-colors ${
                    ratio.dominant === 'right'
                      ? 'bg-[#4A4E3A] border-[#4A4E3A] text-white'
                      : 'bg-[#F5F5F2] border-stone-200/60 text-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-bold ${
                        ratio.dominant === 'right'
                          ? 'text-[#E3E7D3]'
                          : 'text-[#1C1C1B]'
                      }`}
                    >
                      {pair.right.id}
                    </span>
                    {ratio.dominant === 'right' && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-white tabular-nums whitespace-nowrap shrink-0">
                        Unggul {ratio.intensity}×
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold truncate mt-0.5">
                    {pair.right.nama}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
