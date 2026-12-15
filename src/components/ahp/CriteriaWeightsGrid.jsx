import {
  Award,
  Banknote,
  Cpu,
  HardDrive,
  MemoryStick,
  ShieldCheck,
} from 'lucide-react';
import { formatDecimal } from '../../utils/formatters.js';

const CRITERION_ICONS = {
  C1: Banknote,
  C2: Cpu,
  C3: MemoryStick,
  C4: HardDrive,
  C5: ShieldCheck,
  C6: Award,
};

const BAR_LEVELS = [0.28, 0.44, 0.62, 0.78, 0.9, 1.0];

export default function CriteriaWeightsGrid({ criteria, weights }) {
  const maxWeight = Math.max(...weights, 0.01);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
      {criteria.map((criterion, idx) => {
        const weight = weights[idx] ?? 0;
        const pctString = (Math.abs(weight * 100) < 1e-12 ? 0 : weight * 100).toFixed(2);
        const Icon = CRITERION_ICONS[criterion.id] || Award;
        const activeBars = Math.max(
          1,
          Math.min(6, Math.round((weight / maxWeight) * 6))
        );

        return (
          <div
            key={criterion.id}
            className="bg-white rounded-3xl p-4 border border-black/[0.04] shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col justify-between min-h-[126px]"
          >
            {/* Top Row: Icon left + Cost/Benefit pill right */}
            <div className="flex items-center justify-between gap-2">
              <div className="w-8 h-8 rounded-full bg-[#F3F4F6] text-[#111111] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  criterion.type === 'cost'
                    ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                }`}
              >
                {criterion.type === 'cost' ? 'Cost' : 'Benefit'}
              </span>
            </div>

            {/* Middle: Criterion Label */}
            <div className="mt-2.5">
              <div className="text-[13px] font-semibold text-[#111111] truncate">
                {criterion.id} · {criterion.singkatan}
              </div>
              <div className="text-[11px] text-neutral-400 tabular-nums mt-0.5">
                W = {formatDecimal(weight, 4)}
              </div>
            </div>

            {/* Bottom Row: Big Percentage left + Minimalist Micro Sparkline right */}
            <div className="mt-3 flex items-end justify-between gap-2">
              <div className="flex items-baseline tabular-nums">
                <span className="text-2xl font-semibold tracking-tight text-[#111111] leading-none">
                  {pctString}
                </span>
                <span className="text-xs font-medium text-neutral-400 ml-0.5">
                  %
                </span>
              </div>

              <div
                className="flex items-end gap-[3px] h-6 shrink-0"
                aria-hidden="true"
              >
                {BAR_LEVELS.map((heightRatio, barIdx) => {
                  const isFilled = barIdx < activeBars;
                  return (
                    <span
                      key={`${criterion.id}-bar-${barIdx}`}
                      className={`w-[5px] rounded-full transition-colors duration-300 ${
                        isFilled ? 'bg-[#111111]' : 'bg-neutral-200'
                      }`}
                      style={{ height: `${Math.round(heightRatio * 24)}px` }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
