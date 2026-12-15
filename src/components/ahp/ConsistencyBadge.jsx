import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { formatDecimal, formatPercent } from '../../utils/formatters.js';

export default function ConsistencyBadge({
  ahpResult,
  isCustomMatrix,
  onResetToTemplate,
}) {
  const { cr, ci, ri, lambdaMax, isConsistent, n } = ahpResult;
  // Scale bar up to 20% CR so the 10% threshold sits cleanly at 50%
  const meterPercent = Math.min(100, Math.max(0, (cr / 0.2) * 100));

  return (
    <section
      className={`rounded-3xl p-5 border transition-colors ${
        isConsistent
          ? 'bg-white border-black/[0.04] shadow-[0_2px_12px_rgba(0,0,0,0.03)]'
          : 'bg-rose-50/90 border-rose-300 shadow-[0_4px_16px_rgba(225,29,72,0.08)]'
      }`}
    >
      {/* Top Title + Status Pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              isConsistent
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-rose-100 text-rose-600'
            }`}
          >
            {isConsistent ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>
          <h3 className="text-sm font-semibold text-[#111111]">
            Validasi Konsistensi AHP
          </h3>
        </div>

        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
            isConsistent
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-100 text-rose-800 border-rose-300'
          }`}
        >
          {isConsistent ? 'Konsisten' : 'Tidak Konsisten'}
        </span>
      </div>

      {/* Hero CR Metric */}
      <div className="mt-4 flex items-baseline justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-neutral-500">
            Consistency Ratio (CR)
          </div>
          <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
            <span
              className={`text-3xl font-semibold tracking-tight leading-none ${
                isConsistent ? 'text-[#111111]' : 'text-rose-700'
              }`}
            >
              {formatPercent(cr, 2)}
            </span>
            <span className="text-xs font-medium text-neutral-400">
              ({formatDecimal(cr, 4)})
            </span>
          </div>
        </div>

        <span className="text-[11px] font-semibold text-neutral-500 bg-[#F3F4F6] px-2.5 py-1 rounded-full tabular-nums">
          Batas ≤ 10%
        </span>
      </div>

      {/* Tolerance Progress Bar */}
      <div className="mt-3.5">
        <div className="relative h-2 w-full rounded-full bg-neutral-200/80 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isConsistent ? 'bg-[#111111]' : 'bg-rose-600'
            }`}
            style={{ width: `${meterPercent}%` }}
          />
          <div
            title="Batas Konsistensi CR = 10%"
            className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-neutral-400"
          />
        </div>
        <div className="flex justify-between text-[10px] font-medium text-neutral-400 mt-1 tabular-nums">
          <span>0%</span>
          <span className="text-neutral-600 font-semibold">10% Batas</span>
          <span>≥ 20%</span>
        </div>
      </div>

      {/* Compact Metrics Strip: Lambda Max, CI, RI */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-[#F3F4F6] px-2.5 py-2">
          <div className="text-[10px] font-medium text-neutral-500">λ maks</div>
          <div className="text-xs font-bold text-[#111111] tabular-nums mt-0.5">
            {formatDecimal(lambdaMax, 4)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#F3F4F6] px-2.5 py-2">
          <div className="text-[10px] font-medium text-neutral-500">CI</div>
          <div className="text-xs font-bold text-[#111111] tabular-nums mt-0.5">
            {formatDecimal(ci, 4)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#F3F4F6] px-2.5 py-2">
          <div className="text-[10px] font-medium text-neutral-500">
            RI (n={n})
          </div>
          <div className="text-xs font-bold text-[#111111] tabular-nums mt-0.5">
            {formatDecimal(ri, 2)}
          </div>
        </div>
      </div>

      {/* Warning or Info Line */}
      <p
        className={`text-xs mt-3 leading-relaxed ${
          isConsistent ? 'text-neutral-500' : 'text-rose-800 font-medium'
        }`}
      >
        {isConsistent
          ? 'Matriks konsisten (CR ≤ 0,10). Pembobotan valid untuk pemeringkatan TOPSIS real-time.'
          : 'CR melebihi 10%. Pemeringkatan TOPSIS diblokir sementara hingga perbandingan diperbaiki atau di-reset.'}
      </p>

      {/* Reset Action */}
      {(!isConsistent || isCustomMatrix) && (
        <button
          type="button"
          onClick={onResetToTemplate}
          className={`mt-3.5 w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold transition-colors cursor-pointer ${
            isConsistent
              ? 'bg-[#F3F4F6] text-[#111111] hover:bg-neutral-200'
              : 'bg-rose-600 text-white hover:bg-rose-700 shadow-xs'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset ke Template</span>
        </button>
      )}
    </section>
  );
}
