import { Laptop, RotateCcw } from 'lucide-react';
import { formatPercent } from '../utils/formatters.js';

const TABS = [
  { id: 'rekomendasi', label: 'Rekomendasi' },
  { id: 'peringkat', label: 'Peringkat' },
  { id: 'tahapan', label: 'Tahapan Hitung' },
  { id: 'alternatif', label: 'Data Alternatif' },
  { id: 'sensitivitas', label: 'Sensitivitas' },
];

export default function Header({
  activeTab,
  onChangeTab,
  ahpResult,
  isDefaultUntouched,
  onResetPreferences,
}) {
  const isConsistent = ahpResult.isConsistent;

  return (
    <header className="sticky top-0 z-30 bg-[#F5F5F2]/90 backdrop-blur-md border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Kiri: Logo & Nama Aplikasi */}
        <button
          type="button"
          onClick={() => onChangeTab('rekomendasi')}
          className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#1C1C1B] text-white flex items-center justify-center shadow-xs group-hover:bg-[#4A4E3A] transition-colors">
            <Laptop className="w-[18px] h-[18px]" />
          </div>
          <div className="leading-tight">
            <h1 className="text-[15px] font-bold text-[#1C1C1B] tracking-tight">
              SPK Laptop SI
            </h1>
            <p className="text-[11px] font-medium text-stone-500 hidden sm:block">
              AHP · TOPSIS
            </p>
          </div>
        </button>

        {/* Tengah: 5 Pill Tabs Horizontal */}
        <nav
          aria-label="Navigasi Utama SPK"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#1C1C1B] text-white shadow-xs'
                    : 'text-stone-500 hover:text-[#1C1C1B] hover:bg-stone-200/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Kanan: Badge CR Real-Time + Tombol Reset Preferensi */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums border ${
              isConsistent
                ? 'bg-emerald-50/90 text-emerald-800 border-emerald-200/80'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
            title={
              isConsistent
                ? 'Consistency Ratio memenuhi batas ≤ 10%'
                : 'Consistency Ratio melebihi batas 10%'
            }
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isConsistent ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            />
            <span>
              CR: {formatPercent(ahpResult.cr, 2)} •{' '}
              {isConsistent ? 'Konsisten' : 'Tidak Konsisten'}
            </span>
          </div>

          <button
            type="button"
            onClick={onResetPreferences}
            disabled={isDefaultUntouched}
            title="Kembalikan preferensi ke template Hasil Kuesioner (Default)"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              isDefaultUntouched
                ? 'bg-white/60 text-stone-400 border-stone-200/60 cursor-not-allowed'
                : 'bg-white text-[#1C1C1B] border-stone-200 hover:bg-stone-100 cursor-pointer shadow-2xs'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
}
