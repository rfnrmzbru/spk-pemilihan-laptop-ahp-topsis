import { useMemo, useState } from 'react';
import { Award, Filter, Lock, RotateCcw, Trophy } from 'lucide-react';
import {
  formatCriterionValue,
  formatDecimal,
  formatPercent,
  getSegmentBadgeClasses,
} from '../../utils/formatters.js';

const PODIUM_STYLES = {
  1: {
    card: 'bg-gradient-to-b from-amber-50/90 to-white border-amber-300 ring-2 ring-amber-400/30',
    badge: 'bg-amber-500 text-white',
    label: 'Peringkat #1 • Terbaik',
    bar: 'bg-amber-500',
  },
  2: {
    card: 'bg-gradient-to-b from-slate-100/80 to-white border-slate-300',
    badge: 'bg-slate-600 text-white',
    label: 'Peringkat #2',
    bar: 'bg-slate-600',
  },
  3: {
    card: 'bg-gradient-to-b from-orange-50/70 to-white border-orange-200',
    badge: 'bg-orange-600 text-white',
    label: 'Peringkat #3',
    bar: 'bg-orange-500',
  },
};

export default function RecommendationPanel({
  ahpResult,
  topsisResult,
  criteria,
  onResetToTemplate,
}) {
  const [selectedSegment, setSelectedSegment] = useState('Semua');

  const segments = useMemo(() => {
    if (!topsisResult) return [];
    const counts = new Map();
    for (const entry of topsisResult.rankedResults) {
      const seg = entry.alternative.segmen;
      counts.set(seg, (counts.get(seg) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
    }));
  }, [topsisResult]);

  const filteredRankings = useMemo(() => {
    if (!topsisResult) return [];
    if (selectedSegment === 'Semua') return topsisResult.rankedResults;
    return topsisResult.rankedResults.filter(
      (entry) => entry.alternative.segmen === selectedSegment
    );
  }, [topsisResult, selectedSegment]);

  if (!ahpResult.isConsistent || !topsisResult) {
    return (
      <section className="rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50/60 p-8 text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-rose-900">
          Pemeringkatan TOPSIS Dinonaktifkan Sementara
        </h3>
        <p className="text-sm text-rose-800 max-w-xl mx-auto mt-1.5 leading-relaxed">
          Nilai Consistency Ratio saat ini sebesar{' '}
          <strong className="tabular-nums">
            {formatPercent(ahpResult.cr, 2)} ({formatDecimal(ahpResult.cr, 4)})
          </strong>{' '}
          melebihi batas konsistensi maksimal <strong>10% (0,10)</strong>. Sesuaikan kembali slider perbandingan berpasangan atau klik tombol di bawah untuk mengembalikan matriks ke template konsisten.
        </p>
        <button
          type="button"
          onClick={onResetToTemplate}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-xs cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset ke Template Konsisten</span>
        </button>
      </section>
    );
  }

  const topThree = topsisResult.rankedResults.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Podium Top 3 */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>Podium Rekomendasi Top 3 Laptop Terbaik</span>
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Berdasarkan perhitungan jarak kedekatan relatif terhadap solusi ideal positif (skor preferensi V<sub>i</sub>).
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            Total {topsisResult.rankedResults.length} alternatif dievaluasi
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {topThree.map((entry) => {
            const style = PODIUM_STYLES[entry.rank] || PODIUM_STYLES[3];
            const { alternative, preference, rank } = entry;

            return (
              <div
                key={alternative.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between shadow-xs ${style.card}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${style.badge}`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>{style.label}</span>
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {alternative.id}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {alternative.nama}
                  </h3>

                  <div className="mt-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getSegmentBadgeClasses(
                        alternative.segmen
                      )}`}
                    >
                      {alternative.segmen}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                    {alternative.spesifikasiRingkas}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200/80 space-y-3">
                  <div>
                    <div className="flex items-baseline justify-between mb-1">
                      <span className="text-xs font-medium text-slate-600">
                        Skor Preferensi (V<sub>{rank}</sub>)
                      </span>
                      <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {formatDecimal(preference, 4)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                        style={{ width: `${Math.min(100, preference * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    {criteria.map((c) => (
                      <div
                        key={`${alternative.id}-${c.id}`}
                        className="rounded-lg bg-white/90 border border-slate-200 px-2 py-1 flex items-center justify-between gap-1"
                      >
                        <span className="text-slate-500 font-medium">
                          {c.singkatan}
                        </span>
                        <span className="font-semibold text-slate-800 tabular-nums truncate">
                          {formatCriterionValue(c, alternative.nilai[c.id])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full Ranking Table with Segment Filter */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Tabel Peringkat Lengkap Seluruh Alternatif
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Peringkat global dipertahankan saat menyaring berdasarkan segmen pasar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Segmen:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedSegment('Semua')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                selectedSegment === 'Semua'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Semua ({topsisResult.rankedResults.length})
            </button>
            {segments.map((seg) => (
              <button
                key={seg.name}
                type="button"
                onClick={() => setSelectedSegment(seg.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedSegment === seg.name
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {seg.name} ({seg.count})
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4 w-20 text-center">Peringkat</th>
                <th className="py-3 px-4 min-w-[240px]">Laptop &amp; Spesifikasi</th>
                <th className="py-3 px-4 whitespace-nowrap">Segmen Pasar</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-3 text-right whitespace-nowrap">
                    <div>{c.id} ({c.singkatan})</div>
                    <div className="text-[10px] font-normal normal-case text-slate-400">
                      {c.satuan}
                    </div>
                  </th>
                ))}
                <th className="py-3 px-4 text-right whitespace-nowrap">D+</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">D-</th>
                <th className="py-3 px-4 text-right whitespace-nowrap bg-indigo-50/70 text-indigo-900">
                  Skor V<sub>i</sub>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRankings.map((entry) => {
                const { alternative, rank, dPlus, dMinus, preference } = entry;
                return (
                  <tr
                    key={alternative.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      rank === 1 ? 'bg-amber-50/30' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold tabular-nums ${
                          rank === 1
                            ? 'bg-amber-500 text-white'
                            : rank === 2
                              ? 'bg-slate-600 text-white'
                              : rank === 3
                                ? 'bg-orange-500 text-white'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {alternative.id}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {alternative.nama}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {alternative.spesifikasiRingkas}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getSegmentBadgeClasses(
                          alternative.segmen
                        )}`}
                      >
                        {alternative.segmen}
                      </span>
                    </td>
                    {criteria.map((c) => (
                      <td
                        key={`${alternative.id}-cell-${c.id}`}
                        className="py-3.5 px-3 text-right text-slate-700 tabular-nums whitespace-nowrap"
                      >
                        {formatCriterionValue(c, alternative.nilai[c.id])}
                      </td>
                    ))}
                    <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums">
                      {formatDecimal(dPlus, 4)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums">
                      {formatDecimal(dMinus, 4)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-indigo-700 bg-indigo-50/40 tabular-nums">
                      {formatDecimal(preference, 4)}
                    </td>
                  </tr>
                );
              })}
              {filteredRankings.length === 0 && (
                <tr>
                  <td
                    colSpan={criteria.length + 6}
                    className="py-8 text-center text-sm text-slate-500"
                  >
                    Tidak ada laptop pada segmen pasar ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
