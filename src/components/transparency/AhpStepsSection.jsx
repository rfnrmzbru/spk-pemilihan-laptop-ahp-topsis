import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyCsvToClipboard, downloadCsv, rowsToCsv } from '../../utils/csv.js';
import { formatDecimal, formatPercent } from '../../utils/formatters.js';

function TableActionButtons({ label, filename, headers, rows }) {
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

export default function AhpStepsSection({
  criteria,
  activeMatrix,
  baseTemplateMatrix,
  isCustomMatrix,
  ahpResult,
}) {
  const {
    pairwiseMatrix,
    columnSums,
    normalizedMatrix,
    rowSumsNormalized,
    weights,
    weightedSumVector,
    consistencyMeasures,
    lambdaMax,
    ci,
    ri,
    cr,
    isConsistent,
  } = ahpResult;

  const matrixToRender = activeMatrix || pairwiseMatrix;

  const pairwiseHeaders = [
    'Kriteria',
    ...criteria.map((c) => `${c.id} (${c.singkatan})`),
  ];
  const pairwiseRows = [
    ...criteria.map((c, i) => [`${c.id} - ${c.nama}`, ...matrixToRender[i]]),
    ['Jumlah Kolom', ...columnSums],
  ];

  const normHeaders = [
    'Kriteria',
    ...criteria.map((c) => `${c.id} (${c.singkatan})`),
    'Jumlah Baris',
    'Bobot Prioritas (W)',
    'Bobot (%)',
  ];
  const normRows = criteria.map((c, i) => [
    `${c.id} - ${c.nama}`,
    ...normalizedMatrix[i],
    rowSumsNormalized[i],
    weights[i],
    weights[i] * 100,
  ]);

  const consistencyHeaders = [
    'Kriteria',
    'Bobot (W)',
    'Jumlah Tertimbang (A × W)',
    'Consistency Measure ((A × W)/W)',
  ];
  const consistencyRows = [
    ...criteria.map((c, i) => [
      `${c.id} - ${c.nama}`,
      weights[i],
      weightedSumVector[i],
      consistencyMeasures[i],
    ]),
    ['Lambda Maks (λ_max)', lambdaMax, '', ''],
    ['Consistency Index (CI)', ci, '', ''],
    ['Random Index (RI)', ri, '', ''],
    [
      'Consistency Ratio (CR)',
      cr,
      isConsistent ? 'KONSISTEN (<= 0.10)' : 'TIDAK KONSISTEN (> 0.10)',
      '',
    ],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5 px-1">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#1C1C1B] text-white text-xs font-bold">
          A
        </span>
        <h3 className="text-lg font-bold text-[#1C1C1B]">
          Tahapan Perhitungan AHP (Pembobotan Kriteria)
        </h3>
      </div>

      {/* Step 1: Matriks Perbandingan Berpasangan */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              1. Matriks Perbandingan Berpasangan (A) &amp; Jumlah Kolom
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Nilai diagonal = 1 dan segitiga bawah otomatis merupakan kebalikan resiprokal (a<sub>ji</sub> = 1 / a<sub>ij</sub>).
            </p>
          </div>
          <TableActionButtons
            label="Matriks Perbandingan Berpasangan"
            filename="ahp-1-matriks-perbandingan.csv"
            headers={pairwiseHeaders}
            rows={pairwiseRows}
          />
        </div>
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full text-xs sm:text-sm border-collapse text-right">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Kriteria</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-3 whitespace-nowrap">
                    {c.id} ({c.singkatan})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              {criteria.map((c, i) => (
                <tr key={c.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 text-left font-semibold text-[#1C1C1B] whitespace-nowrap">
                    {c.id} — {c.singkatan}
                  </td>
                  {matrixToRender[i].map((val, j) => {
                    const isModifiedCell =
                      isCustomMatrix &&
                      i !== j &&
                      baseTemplateMatrix?.[i]?.[j] !== undefined &&
                      Math.abs(val - baseTemplateMatrix[i][j]) > 1e-9;

                    return (
                      <td
                        key={`${c.id}-${j}`}
                        className={`py-3 px-3 ${
                          i === j
                            ? 'bg-[#F4F5F0] font-bold text-[#4A4E3A]'
                            : isModifiedCell
                              ? 'bg-amber-50 text-amber-900 font-semibold'
                              : 'text-stone-700'
                        }`}
                        title={
                          isModifiedCell
                            ? 'Nilai sel ini (dan resiprokal simetrisnya) telah dimodifikasi manual'
                            : undefined
                        }
                      >
                        {formatDecimal(val, 4)}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-[#F5F5F2] font-bold text-[#1C1C1B]">
                <td className="py-3 px-4 text-left">Jumlah Kolom</td>
                {columnSums.map((sum, j) => (
                  <td key={`colsum-${j}`} className="py-3 px-3">
                    {formatDecimal(sum, 4)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Step 2: Matriks Normalisasi & Vektor Bobot Prioritas */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              2. Matriks Normalisasi &amp; Vektor Bobot Prioritas (W)
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Setiap sel dibagi jumlah kolomnya; bobot prioritas W<sub>i</sub> merupakan rata-rata baris pada matriks ternormalisasi.
            </p>
          </div>
          <TableActionButtons
            label="Matriks Normalisasi AHP"
            filename="ahp-2-matriks-normalisasi-bobot.csv"
            headers={normHeaders}
            rows={normRows}
          />
        </div>
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full text-xs sm:text-sm border-collapse text-right">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Kriteria</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-3 whitespace-nowrap">
                    {c.id}
                  </th>
                ))}
                <th className="py-3 px-3 whitespace-nowrap bg-stone-200/50">
                  Jumlah Baris
                </th>
                <th className="py-3 px-3 whitespace-nowrap bg-[#ECEFE7] text-[#4A4E3A]">
                  Bobot (W)
                </th>
                <th className="py-3 px-3 whitespace-nowrap bg-[#ECEFE7] text-[#4A4E3A]">
                  Persentase
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 tabular-nums">
              {criteria.map((c, i) => (
                <tr key={c.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 text-left font-semibold text-[#1C1C1B] whitespace-nowrap">
                    {c.id} — {c.singkatan}
                  </td>
                  {normalizedMatrix[i].map((val, j) => (
                    <td key={`${c.id}-norm-${j}`} className="py-3 px-3 text-stone-700">
                      {formatDecimal(val, 4)}
                    </td>
                  ))}
                  <td className="py-3 px-3 font-medium text-stone-800 bg-[#FAF9F6]">
                    {formatDecimal(rowSumsNormalized[i], 4)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#4A4E3A] bg-[#F4F5F0]">
                    {formatDecimal(weights[i], 4)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#4A4E3A] bg-[#F4F5F0]">
                    {formatPercent(weights[i], 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Step 3: Uji Konsistensi */}
      <div className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_16px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1C1C1B]">
              3. Vektor Jumlah Tertimbang (A × W) &amp; Ringkasan Uji Konsistensi
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Consistency Measure = (A × W)<sub>i</sub> / W<sub>i</sub>; nilai λ<sub>maks</sub> merupakan rata-rata Consistency Measure.
            </p>
          </div>
          <TableActionButtons
            label="Uji Konsistensi AHP"
            filename="ahp-3-uji-konsistensi.csv"
            headers={consistencyHeaders}
            rows={consistencyRows}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-stone-200/70">
          <div className="lg:col-span-8 overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse text-right">
              <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-stone-600 font-semibold">
                <tr>
                  <th className="py-3 px-4 text-left">Kriteria</th>
                  <th className="py-3 px-3">Bobot (W<sub>i</sub>)</th>
                  <th className="py-3 px-3">Vektor (A × W)<sub>i</sub></th>
                  <th className="py-3 px-4">Consistency Measure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70 tabular-nums">
                {criteria.map((c, i) => (
                  <tr key={c.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4 text-left font-semibold text-[#1C1C1B] whitespace-nowrap">
                      {c.id} — {c.singkatan}
                    </td>
                    <td className="py-3 px-3 text-stone-700">
                      {formatDecimal(weights[i], 4)}
                    </td>
                    <td className="py-3 px-3 text-stone-700">
                      {formatDecimal(weightedSumVector[i], 4)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#1C1C1B]">
                      {formatDecimal(consistencyMeasures[i], 4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-4 p-5 bg-[#FAF9F6] flex flex-col justify-center space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Parameter Konsistensi (n = {criteria.length})
            </div>
            <dl className="space-y-2.5 text-sm tabular-nums">
              <div className="flex justify-between border-b border-stone-200/70 pb-2">
                <dt className="text-stone-600">λ<sub>maks</sub> (Eigenvalue Maks)</dt>
                <dd className="font-bold text-[#1C1C1B]">{formatDecimal(lambdaMax, 4)}</dd>
              </div>
              <div className="flex justify-between border-b border-stone-200/70 pb-2">
                <dt className="text-stone-600">CI = (λ<sub>maks</sub> - n) / (n - 1)</dt>
                <dd className="font-bold text-[#1C1C1B]">{formatDecimal(ci, 4)}</dd>
              </div>
              <div className="flex justify-between border-b border-stone-200/70 pb-2">
                <dt className="text-stone-600">RI (Random Index, n={criteria.length})</dt>
                <dd className="font-bold text-[#1C1C1B]">{formatDecimal(ri, 2)}</dd>
              </div>
              <div className="flex justify-between items-center pt-1">
                <dt className="font-semibold text-[#1C1C1B]">CR = CI / RI</dt>
                <dd
                  className={`px-3 py-1 rounded-full font-bold border text-xs ${
                    isConsistent
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {formatDecimal(cr, 4)} ({formatPercent(cr, 2)})
                </dd>
              </div>
            </dl>
            <div
              className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium border ${
                isConsistent
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {isConsistent
                ? 'Status: KONSISTEN (CR ≤ 0,10). Bobot valid digunakan pada tahap TOPSIS.'
                : 'Status: TIDAK KONSISTEN (CR > 0,10). Harap perbaiki matriks perbandingan.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
