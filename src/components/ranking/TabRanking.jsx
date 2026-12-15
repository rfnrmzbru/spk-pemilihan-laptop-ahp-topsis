import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Filter,
  RotateCcw,
  Search,
  Trophy,
} from 'lucide-react';
import {
  formatCriterionValue,
  formatDecimal,
  formatPercent,
  getSegmentBadgeClasses,
} from '../../utils/formatters.js';

export default function TabRanking({
  criteria,
  activeTemplate,
  isCustomMatrix,
  ahpResult,
  topsisResult,
  onBackToRecommendation,
  onGoToTransparency,
  onResetToDefault,
}) {
  const [searchQuery, setSearchQuery] = useState('');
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

  const effectiveSegment =
    selectedSegment === 'Semua' ||
    segments.some((seg) => seg.name === selectedSegment)
      ? selectedSegment
      : 'Semua';

  const filteredRankings = useMemo(() => {
    if (!topsisResult) return [];
    const q = searchQuery.trim().toLowerCase();
    return topsisResult.rankedResults.filter((entry) => {
      const matchesSegment =
        effectiveSegment === 'Semua' ||
        entry.alternative.segmen === effectiveSegment;
      if (!matchesSegment) return false;
      if (!q) return true;
      return (
        entry.alternative.id.toLowerCase().includes(q) ||
        entry.alternative.nama.toLowerCase().includes(q) ||
        entry.alternative.segmen.toLowerCase().includes(q) ||
        (entry.alternative.spesifikasiRingkas || '').toLowerCase().includes(q)
      );
    });
  }, [topsisResult, effectiveSegment, searchQuery]);

  const totalCount = topsisResult?.rankedResults.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <section className="bg-white rounded-3xl p-6 md:p-8 border border-stone-200/70 shadow-[0_2px_20px_rgba(28,28,27,0.03)] space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-100">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBackToRecommendation}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F5F2] text-[#1C1C1B] border border-stone-200 hover:bg-stone-200/70 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Rekomendasi</span>
              </button>

              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#EEF0E8] text-[#4A4E3A] border border-[#D5D9C8]">
                Profil: {activeTemplate?.nama ?? 'Default'}
                {isCustomMatrix ? ' • Custom Saaty' : ''}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1C1B] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#6E7259]" />
              <span>Peringkat Lengkap {totalCount} Alternatif Laptop</span>
            </h2>
            <p className="text-sm text-stone-500">
              Peringkat global dan skor preferensi TOPSIS (V<sub>i</sub>) dipertahankan saat menyaring berdasarkan segmen atau pencarian.
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToTransparency}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#1C1C1B] text-white hover:bg-stone-800 transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            <span>Lihat Tahapan Hitung</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Guard jika CR > 10% */}
        {!ahpResult.isConsistent || !topsisResult ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-8 text-center space-y-3">
            <AlertTriangle className="w-9 h-9 text-rose-600 mx-auto" />
            <h3 className="text-lg font-bold text-rose-900">
              Pemeringkatan TOPSIS Dinonaktifkan Sementara
            </h3>
            <p className="text-sm text-rose-800 max-w-xl mx-auto">
              Nilai Consistency Ratio saat ini sebesar{' '}
              <strong className="tabular-nums">
                {formatPercent(ahpResult.cr, 2)} ({formatDecimal(ahpResult.cr, 4)})
              </strong>{' '}
              melebihi batas maksimal 10%. Kembalikan ke template default atau perbaiki slider di tab Rekomendasi.
            </p>
            <button
              type="button"
              onClick={onResetToDefault}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset ke Template Default</span>
            </button>
          </div>
        ) : (
          <>
            {/* Search & Segment Filter Pills */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode, nama laptop, atau spesifikasi..."
                  className="w-full rounded-full border border-stone-200 bg-[#F5F5F2]/70 pl-10 pr-4 py-2 text-sm text-[#1C1C1B] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 mr-1">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Segmen:</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSegment('Semua')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    effectiveSegment === 'Semua'
                      ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                      : 'bg-[#F5F5F2] text-stone-700 border-stone-200 hover:bg-stone-200/70'
                  }`}
                >
                  Semua ({totalCount})
                </button>
                {segments.map((seg) => (
                  <button
                    key={seg.name}
                    type="button"
                    onClick={() => setSelectedSegment(seg.name)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      effectiveSegment === seg.name
                        ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                        : 'bg-[#F5F5F2] text-stone-700 border-stone-200 hover:bg-stone-200/70'
                    }`}
                  >
                    {seg.name} ({seg.count})
                  </button>
                ))}
              </div>
            </div>

            {/* Tabel Lengkap dengan Sticky Header */}
            <div className="rounded-2xl border border-stone-200/80 overflow-hidden">
              <div className="max-h-[68vh] overflow-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-[11px] font-semibold text-stone-600 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-2.5 text-center w-14">Rank</th>
                      <th className="py-3 px-2 whitespace-nowrap">Kode</th>
                      <th className="py-3 px-2.5 min-w-[165px] max-w-[205px]">Nama Laptop</th>
                      <th className="py-3 px-2.5 whitespace-nowrap">Segmen</th>
                      {criteria.map((c) => (
                        <th
                          key={c.id}
                          className="py-3 px-2 text-right whitespace-nowrap"
                        >
                          <div>
                            {c.id} ({c.singkatan})
                          </div>
                          <div className="text-[10px] font-normal normal-case text-stone-400">
                            {c.satuan}
                          </div>
                        </th>
                      ))}
                      <th className="py-3 px-3 text-right whitespace-nowrap bg-[#ECEFE7] text-[#4A4E3A]">
                        Skor V<sub>i</sub>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/70 tabular-nums">
                    {filteredRankings.map((entry) => {
                      const { alternative, rank, preference } = entry;
                      const isTop3 = rank <= 3;

                      return (
                        <tr
                          key={alternative.id}
                          className={`transition-colors ${
                            isTop3
                              ? 'bg-[#F4F5F0]/75 hover:bg-[#ECEFE7]/80'
                              : 'bg-white hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <td className="py-3 px-2.5 text-center">
                            <span
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-bold ${
                                rank === 1
                                  ? 'bg-[#4A4E3A] text-white'
                                  : rank === 2
                                    ? 'bg-[#1C1C1B] text-white'
                                    : rank === 3
                                      ? 'bg-stone-600 text-white'
                                      : 'bg-stone-100 text-stone-700 border border-stone-200'
                              }`}
                            >
                              #{rank}
                            </span>
                          </td>
                          <td className="py-3 px-2 font-mono text-[11px] font-semibold text-stone-500 whitespace-nowrap">
                            {alternative.id}
                          </td>
                          <td className="py-3 px-2.5 max-w-[205px]">
                            <div
                              title={alternative.nama}
                              className="font-semibold text-[#1C1C1B] truncate"
                            >
                              {alternative.nama}
                            </div>
                            <p
                              title={alternative.spesifikasiRingkas}
                              className="text-[11px] text-stone-500 mt-0.5 truncate"
                            >
                              {alternative.spesifikasiRingkas}
                            </p>
                          </td>
                          <td className="py-3 px-2.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${getSegmentBadgeClasses(
                                alternative.segmen
                              )}`}
                            >
                              {alternative.segmen}
                            </span>
                          </td>
                          {criteria.map((c) => (
                            <td
                              key={`${alternative.id}-rank-${c.id}`}
                              className="py-3 px-2 text-right text-stone-700 whitespace-nowrap"
                            >
                              {formatCriterionValue(c, alternative.nilai[c.id])}
                            </td>
                          ))}
                          <td className="py-3 px-3 text-right font-bold text-[#4A4E3A] bg-[#EEF0E8]/60 whitespace-nowrap">
                            {formatDecimal(preference, 4)}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredRankings.length === 0 && (
                      <tr>
                        <td
                          colSpan={criteria.length + 5}
                          className="py-10 text-center text-sm text-stone-500"
                        >
                          Tidak ada alternatif laptop yang sesuai dengan pencarian atau filter segmen.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
