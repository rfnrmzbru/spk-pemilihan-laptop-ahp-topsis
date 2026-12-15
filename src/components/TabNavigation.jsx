import { Sliders, Calculator, Database, Activity } from 'lucide-react';

const TABS = [
  {
    id: 'ahp',
    label: 'Konfigurasi & Rekomendasi',
    shortLabel: 'AHP & Hasil',
    icon: Sliders,
  },
  {
    id: 'transparency',
    label: 'Transparansi Perhitungan',
    shortLabel: 'Transparansi',
    icon: Calculator,
  },
  {
    id: 'alternatives',
    label: 'Kelola Data Alternatif',
    shortLabel: 'Data Laptop',
    icon: Database,
  },
  {
    id: 'sensitivity',
    label: 'Analisis Sensitivitas',
    shortLabel: 'Sensitivitas',
    icon: Activity,
  },
];

export default function TabNavigation({ activeTab, onChangeTab }) {
  return (
    <nav
      aria-label="Navigasi Utama SPK"
      className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-xs"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex overflow-x-auto no-scrollbar -mb-px gap-1 sm:gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`group inline-flex items-center gap-2 px-3.5 sm:px-4 py-3.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-indigo-600'
                      : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
