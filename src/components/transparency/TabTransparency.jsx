import { useState } from 'react';
import { Download, Info, RotateCcw } from 'lucide-react';
import { downloadCsv, rowsToCsv } from '../../utils/csv.js';
import { formatPercent } from '../../utils/formatters.js';
import AhpStepsSection from './AhpStepsSection.jsx';
import TopsisStepsSection from './TopsisStepsSection.jsx';

export default function TabTransparency({
  criteria,
  activeMatrix,
  baseTemplateMatrix,
  activeTemplate,
  isCustomMatrix,
  ahpResult,
  topsisResult,
  onResetToTemplate,
}) {
  const [subTab, setSubTab] = useState('ahp');

  const handleExportSummary = () => {
    const headers = ['Bagian', 'Item / ID', 'Keterangan / Kriteria', 'Nilai'];
    const rows = [
      [
        'Profil Aktif',
        activeTemplate?.id ?? '-',
        activeTemplate?.nama ?? '-',
        isCustomMatrix ? 'Dimodifikasi Manual' : 'Sesuai Template',
      ],
      ['AHP', 'Lambda_max', 'Eigenvalue Maksimum', ahpResult.lambdaMax],
      ['AHP', 'CI', 'Consistency Index', ahpResult.ci],
      ['AHP', 'RI', `Random Index (n=${criteria.length})`, ahpResult.ri],
      ['AHP', 'CR', 'Consistency Ratio', ahpResult.cr],
      ...criteria.map((c, idx) => [
        'AHP Bobot',
        c.id,
        c.nama,
        ahpResult.weights[idx],
      ]),
    ];

    if (topsisResult) {
      for (const entry of topsisResult.rankedResults) {
        rows.push([
          'TOPSIS Peringkat',
          `#${entry.rank} (${entry.alternative.id})`,
          entry.alternative.nama,
          entry.preference,
        ]);
      }
    }

    const csv = rowsToCsv(headers, rows);
    downloadCsv('ringkasan-lengkap-ahp-topsis.csv', csv);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200/70 p-6 md:p-8 shadow-[0_2px_20px_rgba(28,28,27,0.03)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F5F5F2] text-[#4A4E3A] border border-stone-200/80 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1C1B]">
                Transparansi Tahapan Perhitungan Matematis
              </h2>
              <p className="text-sm text-stone-500 mt-1 leading-relaxed">
                Seluruh rumus dihitung langsung dari matriks aktif 6×6 dengan presisi <em>floating-point</em> penuh tanpa pembulatan antara. Tampilan tabel dibulatkan menjadi 4 angka di belakang koma, sedangkan fitur <strong>Salin / Ekspor CSV</strong> menyimpan presisi penuh untuk verifikasi langsung di MS Excel.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#1C1C1B] text-white hover:bg-stone-800 transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Ringkasan Lengkap (CSV)</span>
          </button>
        </div>

        {/* Source Banner + Internal Sub-Tabs */}
        <div className="pt-4 border-t border-stone-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-stone-500 font-medium">Sumber Matriks:</span>
            <span className="font-semibold text-[#1C1C1B]">
              {activeTemplate?.nama ?? 'Template'}
            </span>
            {isCustomMatrix ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-900 border border-amber-200">
                Matriks Dimodifikasi Manual
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold bg-[#EEF0E8] text-[#4A4E3A] border border-[#D5D9C8]">
                Sesuai Template
              </span>
            )}
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold tabular-nums border ${
                ahpResult.isConsistent
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              CR = {formatPercent(ahpResult.cr, 2)}
            </span>

            {isCustomMatrix && (
              <button
                type="button"
                onClick={onResetToTemplate}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold bg-[#F5F5F2] text-[#1C1C1B] border border-stone-200 hover:bg-stone-200/70 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Sub-tab Pill Switcher */}
          <div
            role="tablist"
            aria-label="Sub-tab Tahapan Perhitungan"
            className="inline-flex items-center gap-1 bg-[#F5F5F2] p-1 rounded-full border border-stone-200/80 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'ahp'}
              onClick={() => setSubTab('ahp')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                subTab === 'ahp'
                  ? 'bg-[#1C1C1B] text-white shadow-xs'
                  : 'text-stone-600 hover:text-[#1C1C1B]'
              }`}
            >
              Tahap AHP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'topsis'}
              onClick={() => setSubTab('topsis')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                subTab === 'topsis'
                  ? 'bg-[#1C1C1B] text-white shadow-xs'
                  : 'text-stone-600 hover:text-[#1C1C1B]'
              }`}
            >
              Tahap TOPSIS
            </button>
          </div>
        </div>
      </div>

      {subTab === 'ahp' && (
        <AhpStepsSection
          criteria={criteria}
          activeMatrix={activeMatrix}
          baseTemplateMatrix={baseTemplateMatrix}
          isCustomMatrix={isCustomMatrix}
          ahpResult={ahpResult}
        />
      )}

      {subTab === 'topsis' && (
        <TopsisStepsSection
          ahpResult={ahpResult}
          topsisResult={topsisResult}
          onResetToTemplate={onResetToTemplate}
        />
      )}
    </div>
  );
}
