import { useMemo } from 'react';
import { ArrowUpRight, Compass, Cpu, Shield, Wallet } from 'lucide-react';
import { calculateAHP } from '../../engine/ahp.js';
import { formatPercent } from '../../utils/formatters.js';

const TEMPLATE_ICONS = {
  seimbang: Compass,
  'budget-ketat': Wallet,
  'komputasi-berat': Cpu,
  'aman-jangka-panjang': Shield,
};

export default function TemplateSelector({
  templates,
  criteriaCount,
  activeTemplateId,
  isCustomMatrix,
  ahpResult,
  onSelectTemplate,
}) {
  const templateCrMap = useMemo(() => {
    const map = new Map();
    for (const t of templates) {
      map.set(t.id, calculateAHP(t.upperTriangle, criteriaCount).cr);
    }
    return map;
  }, [templates, criteriaCount]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      {templates.map((template) => {
        const isSelected = activeTemplateId === template.id;
        const displayedCr = isSelected
          ? ahpResult.cr
          : (templateCrMap.get(template.id) ?? 0);
        const isBadgeConsistent = isSelected ? ahpResult.isConsistent : true;
        const Icon = TEMPLATE_ICONS[template.id] || Compass;

        return (
          <button
            key={template.id}
            type="button"
            onClick={() => onSelectTemplate(template.id)}
            aria-pressed={isSelected}
            className={`group text-left rounded-3xl p-4 sm:p-5 transition-all flex flex-col justify-between min-h-[146px] cursor-pointer ${
              isSelected
                ? 'card-persona-active text-white shadow-[0_12px_28px_rgba(77,103,128,0.22)]'
                : 'bg-white text-[#111111] border border-black/[0.04] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5'
            }`}
          >
            <div>
              {/* Top Row: Frosted/Soft Icon + Badge + CR + Arrow Circle */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white backdrop-blur-md'
                        : 'bg-[#F3F4F6] text-[#111111]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold truncate ${
                      isSelected
                        ? 'bg-white/20 text-white backdrop-blur-sm'
                        : 'bg-[#F3F4F6] text-neutral-700'
                    }`}
                  >
                    {template.badge}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      isSelected
                        ? isBadgeConsistent
                          ? 'bg-white/15 text-white/95'
                          : 'bg-rose-500/85 text-white'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    CR {formatPercent(displayedCr, 2)}
                  </span>
                </div>

                {/* Circular Arrow Button (White when active, Black when inactive) */}
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                    isSelected
                      ? 'bg-white text-[#111111]'
                      : 'bg-[#111111] text-white'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>

              {/* Title & Description */}
              <h3
                className={`text-[15px] font-semibold leading-snug mt-3 ${
                  isSelected ? 'text-white' : 'text-[#111111]'
                }`}
              >
                {template.nama}
              </h3>
              <p
                className={`text-xs mt-1 leading-relaxed line-clamp-2 ${
                  isSelected ? 'text-white/80' : 'text-neutral-500'
                }`}
              >
                {template.deskripsi}
              </p>
            </div>

            {/* Focus Chips */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {template.fokusUtama.map((fokus) => (
                <span
                  key={fokus}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    isSelected
                      ? 'bg-white/15 text-white/95 backdrop-blur-xs'
                      : 'bg-[#F3F4F6] text-neutral-600'
                  }`}
                >
                  {fokus}
                </span>
              ))}
              {isSelected && isCustomMatrix && (
                <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-300/95 text-[#111111]">
                  Dimodifikasi
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
