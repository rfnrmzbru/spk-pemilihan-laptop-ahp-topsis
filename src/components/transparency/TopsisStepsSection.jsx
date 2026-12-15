import { useState } from 'react';
import { Check, Copy, Download, Lock, RotateCcw } from 'lucide-react';
import { copyCsvToClipboard, downloadCsv, rowsToCsv } from '../../utils/csv.js';
import { formatCriterionValue, formatDecimal } from '../../utils/formatters.js';

function TopsisTableActions({ label, filename, headers, rows }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const csv = rowsToCsv(headers, rows);
    const ok = await copyCsvToClipboard(csv);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const csv = rowsToCsv(headers, rows);
    downloadCsv(filename, csv);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F5F5F2] text-[#1C1C1B] border border-stone-200 hover:bg-stone-200/70 transition-colors cursor-pointer"
        title={`Salin ${label} ke clipboard dalam format CSV`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-700" />
            <span className="text-emerald-800">Tersalin</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            <span>Salin CSV</span>
          </>
        )}
      </button>
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1C1C1B] text-white hover:bg-stone-800 transition-colors cursor-pointer"
        title={`Unduh ${label} sebagai file CSV`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Ekspor CSV</span>
      </button>
    </div>
  );
}

export default function TopsisStepsSection({
  ahpResult,
  topsisResult,
  onResetToTemplate,
}) {
  if (!ahpResult.isConsistent || !topsisResult) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50/70 p-8 text-center">
        <div className="mx-auto w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mb-3">
          <Lock className="w-5 h-5" />
        </div>
        <h3 className="text-base font-bold text-rose-900">
          Tahapan TOPSIS Menunggu Konsistensi Matriks AHP
        </h3>
        <p className="text-sm text-rose-800 max-w-lg mx-auto mt-1">
          Matriks AHP saat ini tidak konsisten (CR &gt; 10%). Kembalikan ke template konsisten atau sesuaikan slider pada halaman Rekomendasi untuk melihat tahapan TOPSIS.
        </p>
        <button
          type="button"
          onClick={onResetToTemplate}
          className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset ke Template</span>
        </button>
      </div>
    );
  }

  const {
    criteria,
    weights,
    alternatives,
    decisionMatrix,
    divisors,
    normalizedMatrix,
    weightedMatrix,
    idealPositive,
    idealNegative,
    rankedResults,
  } = topsisResult;

  const xHeaders = [
    'ID',
    'Alternatif',
    ...criteria.map((c) => `${c.id} (${c.singkatan})`),
  ];
  const xRows = [
    ...alternatives.map((alt, i) => [alt.id, alt.nama, ...decisionMatrix[i]]),
    ['Pembagi Vektor', 'sqrt(sum(x^2))', ...divisors],
  ];

  const rHeaders = [
    'ID',
    'Alternatif',
    ...criteria.map((c) => `${c.id} (${c.singkatan})`),
  ];
  const rRows = alternatives.map((alt, i) => [
    alt.id,
    alt.nama,
    ...normalizedMatrix[i],
  ]);

  const yHeaders = [
    'ID',
    'Alternatif',
    ...criteria.map((c) => `${c.id} (${c.singkatan})`),
  ];
  const yRows = [
    ['Bobot (W)', 'Tipe Kriteria', ...weights],
    ...alternatives.map((alt, i) => [alt.id, alt.nama, ...weightedMatrix[i]]),
    ['A+', 'Solusi Ideal Positif', ...idealPositive],
    ['A-', 'Solusi Ideal Negatif', ...idealNegative],
  ];

  const finalHeaders = [
    'Peringkat',
    'ID',
    'Alternatif',
    'Segmen',
    'Jarak Ideal Positif (D+)',
    'Jarak Ideal Negatif (D-)',
    'Nilai Preferensi (V_i)',
  ];
  const finalRows = rankedResults.map((entry) => [
    entry.rank,
    entry.alternative.id,
    entry.alternative.nama,
    entry.alternative.segmen,
    entry.dPlus,
    entry.dMinus,
    entry.preference,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5 px-1">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#4A4E3A] text-white text-xs font-bold">
          B
        </span>
        <h3 className="text-lg font-bold text-[#1C1C1B]">
          Tahapan Perhitungan TOPSIS (Pemeringkatan Alternatif)
        </h3>
      </div>

      {/* Step 1: Matriks Keputusan X & Pembagi Vektor */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              1. Matriks Keputusan (X) &amp; Pembagi Normalisasi Vektor
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Pembagi setiap kolom dihitung menggunakan akar kuadrat jumlah kuadrat: √(Σ x<sub>ij</sub>²).
            </p>
          </div>
          <TopsisTableActions
            label="Matriks Keputusan X"
            filename="topsis-1-matriks-keputusan.csv"
            headers={xHeaders}
            rows={xRows}
          />
        </div>
        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full text-xs sm:text-sm border-collapse text-right">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Alternatif</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-3 whitespace-nowrap">
                    <div>
                      {c.id} ({c.singkatan})
                    </div>
                    <div className="text-[10px] font-normal text-stone-400">
                      {c.type === 'cost' ? 'Cost' : 'Benefit'} • {c.satuan}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              {alternatives.map((alt, i) => (
                <tr key={alt.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 text-left whitespace-nowrap">
                    <span className="font-mono text-xs text-stone-500 mr-2">
                      {alt.id}
                    </span>
                    <span className="font-semibold text-[#1C1C1B]">
                      {alt.nama}
                    </span>
                  </td>
                  {criteria.map((c, j) => (
                    <td
                      key={`${alt.id}-${c.id}`}
                      className="py-3 px-3 text-stone-700 whitespace-nowrap"
                    >
                      {formatCriterionValue(c, decisionMatrix[i][j])}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-[#F5F5F2] font-bold text-[#1C1C1B]">
                <td className="py-3 px-4 text-left whitespace-nowrap">
                  Pembagi Vektor √(Σ x<sub>ij</sub>²)
                </td>
                {divisors.map((div, j) => (
                  <td key={`div-${j}`} className="py-3 px-3">
                    {formatDecimal(div, 4)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Step 2: Matriks Ternormalisasi R */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              2. Matriks Ternormalisasi (R)
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Setiap nilai keputusan dibagi pembagi vektor kolom masing-masing: r<sub>ij</sub> = x<sub>ij</sub> / √(Σ x<sub>ij</sub>²).
            </p>
          </div>
          <TopsisTableActions
            label="Matriks Ternormalisasi R"
            filename="topsis-2-matriks-ternormalisasi-R.csv"
            headers={rHeaders}
            rows={rRows}
          />
        </div>
        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full text-xs sm:text-sm border-collapse text-right">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Alternatif</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-3 whitespace-nowrap">
                    {c.id} ({c.singkatan})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              {alternatives.map((alt, i) => (
                <tr key={alt.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 text-left whitespace-nowrap">
                    <span className="font-mono text-xs text-stone-500 mr-2">
                      {alt.id}
                    </span>
                    <span className="font-semibold text-[#1C1C1B]">
                      {alt.nama}
                    </span>
                  </td>
                  {normalizedMatrix[i].map((val, j) => (
                    <td key={`${alt.id}-r-${j}`} className="py-3 px-3 text-stone-700">
                      {formatDecimal(val, 4)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Step 3: Matriks Ternormalisasi Terbobot Y & Solusi Ideal A+ / A- */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              3. Matriks Ternormalisasi Terbobot (Y = W × R) &amp; Solusi Ideal (A<sup>+</sup>, A<sup>-</sup>)
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Untuk kriteria <em>Benefit</em>: A<sup>+</sup> = maks, A<sup>-</sup> = min. Untuk kriteria <em>Cost</em> (C1): A<sup>+</sup> = min, A<sup>-</sup> = maks.
            </p>
          </div>
          <TopsisTableActions
            label="Matriks Terbobot Y dan Solusi Ideal"
            filename="topsis-3-matriks-terbobot-Y-ideal.csv"
            headers={yHeaders}
            rows={yRows}
          />
        </div>
        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full text-xs sm:text-sm border-collapse text-right">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Alternatif / Referensi</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-3 whitespace-nowrap">
                    <div>
                      {c.id} ({c.singkatan})
                    </div>
                    <div className="text-[10px] font-medium text-[#4A4E3A]">
                      {c.type === 'cost' ? 'Cost (Min ideal)' : 'Benefit (Max ideal)'}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              <tr className="bg-[#F4F5F0] text-[#4A4E3A] font-semibold">
                <td className="py-2.5 px-4 text-left">Bobot Prioritas AHP (W)</td>
                {weights.map((w, j) => (
                  <td key={`w-${j}`} className="py-2.5 px-3">
                    {formatDecimal(w, 4)}
                  </td>
                ))}
              </tr>
              {alternatives.map((alt, i) => (
                <tr key={alt.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 text-left whitespace-nowrap">
                    <span className="font-mono text-xs text-stone-500 mr-2">
                      {alt.id}
                    </span>
                    <span className="font-semibold text-[#1C1C1B]">
                      {alt.nama}
                    </span>
                  </td>
                  {weightedMatrix[i].map((val, j) => (
                    <td key={`${alt.id}-y-${j}`} className="py-3 px-3 text-stone-700">
                      {formatDecimal(val, 4)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-emerald-50/80 font-bold text-emerald-900">
                <td className="py-3 px-4 text-left whitespace-nowrap">
                  Solusi Ideal Positif (A<sup>+</sup>)
                </td>
                {idealPositive.map((val, j) => (
                  <td key={`ap-${j}`} className="py-3 px-3">
                    {formatDecimal(val, 4)}
                  </td>
                ))}
              </tr>
              <tr className="bg-rose-50/80 font-bold text-rose-900">
                <td className="py-3 px-4 text-left whitespace-nowrap">
                  Solusi Ideal Negatif (A<sup>-</sup>)
                </td>
                {idealNegative.map((val, j) => (
                  <td key={`am-${j}`} className="py-3 px-3">
                    {formatDecimal(val, 4)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Step 4: Jarak Solusi Ideal & Nilai Preferensi Akhir */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              4. Jarak Euclidean (D<sup>+</sup>, D<sup>-</sup>), Nilai Preferensi (V<sub>i</sub>), &amp; Peringkat Akhir
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              V<sub>i</sub> = D<sub>i</sub><sup>-</sup> / (D<sub>i</sub><sup>+</sup> + D<sub>i</sub><sup>-</sup>), diurutkan dari nilai tertinggi ke terendah.
            </p>
          </div>
          <TopsisTableActions
            label="Skor Akhir TOPSIS"
            filename="topsis-4-jarak-dan-skor-akhir.csv"
            headers={finalHeaders}
            rows={finalRows}
          />
        </div>
        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full text-xs sm:text-sm border-collapse text-right">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4 text-center w-20">Peringkat</th>
                <th className="py-3 px-4 text-left">Alternatif</th>
                <th className="py-3 px-4 text-left">Segmen</th>
                <th className="py-3 px-4">Jarak Positif (D<sub>i</sub><sup>+</sup>)</th>
                <th className="py-3 px-4">Jarak Negatif (D<sub>i</sub><sup>-</sup>)</th>
                <th className="py-3 px-4 bg-[#ECEFE7] text-[#4A4E3A]">
                  Nilai Preferensi (V<sub>i</sub>)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              {rankedResults.map((entry) => (
                <tr key={entry.alternative.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 text-center font-bold text-[#1C1C1B]">
                    #{entry.rank}
                  </td>
                  <td className="py-3 px-4 text-left whitespace-nowrap">
                    <span className="font-mono text-xs text-stone-500 mr-2">
                      {entry.alternative.id}
                    </span>
                    <span className="font-semibold text-[#1C1C1B]">
                      {entry.alternative.nama}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-left text-stone-600 whitespace-nowrap">
                    {entry.alternative.segmen}
                  </td>
                  <td className="py-3 px-4 text-stone-700">
                    {formatDecimal(entry.dPlus, 4)}
                  </td>
                  <td className="py-3 px-4 text-stone-700">
                    {formatDecimal(entry.dMinus, 4)}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#4A4E3A] bg-[#F4F5F0]">
                    {formatDecimal(entry.preference, 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
