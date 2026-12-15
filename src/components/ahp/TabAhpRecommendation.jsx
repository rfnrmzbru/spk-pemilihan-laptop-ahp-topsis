import { useMemo, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Cpu,
  RotateCcw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { calculateAHP } from '../../engine/ahp.js';
import {
  formatDecimal,
  formatPercent,
  formatRupiah,
  formatShortSegment,
  formatStorageCompact,
} from '../../utils/formatters.js';
import PairwiseEditor from './PairwiseEditor.jsx';

const FEATURED_TEMPLATES = [
  {
    id: 'seimbang',
    title: 'Hasil Kuesioner (Default)',
    shortDesc: 'Agregasi Geometric Mean kuesioner 3 responden mahasiswa SI.',
    icon: Scale,
    canvasBg: 'bg-gradient-to-br from-[#F0EEE8] to-[#E6E4DC]',
  },
  {
    id: 'budget-ketat',
    title: 'Komputasi & Value',
    shortDesc: 'Prioritas efisiensi harga akuisisi dan performa CPU.',
    icon: Cpu,
    canvasBg: 'bg-gradient-to-br from-[#ECEFE7] to-[#DFE5D8]',
  },
  {
    id: 'aman-jangka-panjang',
    title: 'Aman & Jangka Panjang',
    shortDesc: 'Prioritas garansi aktif, build quality, dan purna jual.',
    icon: ShieldCheck,
    canvasBg: 'bg-gradient-to-br from-[#EFECE6] to-[#E4DDD3]',
  },
];

export default function TabAhpRecommendation({
  criteria,
  templates,
  laptopCount,
  activeTemplateId,
  activeTemplate,
  activeMatrix,
  isCustomMatrix,
  isManualEditorOpen,
  ahpResult,
  topsisResult,
  onSelectTemplate,
  onOpenCustomMode,
  onCloseCustomMode,
  onUpdateMatrixPair,
  onResetToDefault,
  onNavigateToRanking,
}) {
  const editorRef = useRef(null);

  const templateCards = useMemo(() => {
    return FEATURED_TEMPLATES.map((meta) => {
      const tpl = templates.find((t) => t.id === meta.id) || templates[0];
      const ahp = calculateAHP(tpl.upperTriangle, criteria.length);
      const topCriteria = criteria
        .map((c, idx) => ({
          id: c.id,
          label: c.singkatan,
          weight: ahp.weights[idx] ?? 0,
        }))
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 3);

      return {
        ...meta,
        template: tpl,
        cr: ahp.cr,
        weights: ahp.weights,
        topCriteria,
      };
    });
  }, [templates, criteria]);

  const handleOpenCustom = () => {
    onOpenCustomMode();
    setTimeout(() => {
      editorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const isCustomCardActive = isManualEditorOpen || isCustomMatrix;
  const topThree = topsisResult ? topsisResult.rankedResults.slice(0, 3) : [];
  const rankOne = topThree[0] ?? null;
  const runnersUp = topThree.slice(1, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Kontainer Putih Utama (Centered Single-Column Bento Grid) */}
      <section className="bg-white rounded-3xl p-6 md:p-8 border border-stone-200/70 shadow-[0_2px_20px_rgba(28,28,27,0.03)]">
        {/* Header Kontainer: Judul Kiri + Strip Bobot C1..C6 Kanan */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-6 border-b border-stone-100">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1C1B]">
              Profil Preferensi &amp; Rekomendasi
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              {laptopCount} alternatif laptop dievaluasi dengan AHP–TOPSIS
            </p>
          </div>

          <div
            aria-label="Ringkasan Bobot AHP Aktif"
            className="flex flex-wrap items-center gap-1.5"
          >
            {criteria.map((c, idx) => (
              <div
                key={c.id}
                className="bg-[#F5F5F2] border border-stone-200/80 rounded-full px-2.5 py-1 text-xs tabular-nums flex items-center gap-1.5"
              >
                <span className="font-bold text-[#1C1C1B]">{c.id}</span>
                <span className="text-stone-500 hidden sm:inline">
                  {c.singkatan}
                </span>
                <span className="font-semibold text-[#4A4E3A]">
                  {formatPercent(ahpResult.weights[idx] ?? 0, 1)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bento Grid Utama (3 Kolom × 2 Baris) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          {/* Baris 1: 3 Card Template Skala AHP */}
          {templateCards.map((card) => {
            const Icon = card.icon;
            const isSelected =
              !isCustomCardActive && activeTemplateId === card.id;
            const maxW = Math.max(...card.weights, 0.01);

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectTemplate(card.id)}
                aria-pressed={isSelected}
                className={`group col-span-1 text-left rounded-2xl border p-3.5 transition-all flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-[#6E7259]/60 ring-2 ring-[#6E7259]/30 bg-[#FAF9F6] shadow-sm'
                    : 'border-stone-200/80 bg-white hover:border-stone-300 hover:shadow-sm'
                }`}
              >
                <div>
                  {/* Area Visual Atas Bernuansa Hangat */}
                  <div
                    className={`h-32 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden ${card.canvasBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-8 h-8 rounded-full bg-white/90 text-[#1C1C1B] flex items-center justify-center shadow-2xs">
                        <Icon className="w-4 h-4" />
                      </span>

                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#4A4E3A] text-white shadow-2xs">
                          <Check className="w-3 h-3" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-white/70 border border-stone-300/60 group-hover:bg-white transition-colors" />
                      )}
                    </div>

                    {/* Mini Visualisasi Profil Bobot C1..C6 */}
                    <div
                      className="flex items-end justify-between gap-2 pt-2"
                      aria-hidden="true"
                    >
                      {criteria.map((c, idx) => {
                        const w = card.weights[idx] ?? 0;
                        const barH = Math.max(8, Math.round((w / maxW) * 42));
                        return (
                          <div
                            key={`${card.id}-bar-${c.id}`}
                            className="flex-1 flex flex-col items-center gap-1"
                          >
                            <div
                              className={`w-full max-w-[20px] rounded-t-md transition-all ${
                                isSelected ? 'bg-[#4A4E3A]' : 'bg-[#6E7259]/70'
                              }`}
                              style={{ height: `${barH}px` }}
                            />
                            <span className="text-[9px] font-semibold text-stone-500">
                              {c.id}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Judul + CR + Deskripsi 1 Baris */}
                  <div className="pt-3 px-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[15px] font-bold text-[#1C1C1B] leading-snug">
                        {card.title}
                      </h3>
                      <span className="text-xs font-medium text-stone-400 tabular-nums shrink-0">
                        CR {formatPercent(card.cr, 2)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 line-clamp-1 mt-1">
                      {card.shortDesc}
                    </p>
                  </div>
                </div>

                {/* Pill Tags Kriteria Unggulan */}
                <div className="mt-3 px-1 flex flex-wrap gap-1.5">
                  {card.topCriteria.map((tc) => (
                    <span
                      key={`${card.id}-${tc.id}`}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F2EE] text-stone-700 tabular-nums"
                    >
                      {tc.label} {Math.round(tc.weight * 100)}%
                    </span>
                  ))}
                </div>
              </button>
            );
          })}

          {/* Baris 2, Kiri: Card ke-4 Custom Skala Saaty */}
          <button
            type="button"
            onClick={handleOpenCustom}
            aria-pressed={isCustomCardActive}
            className={`group col-span-1 text-left rounded-2xl border p-3.5 transition-all flex flex-col justify-between cursor-pointer ${
              isCustomCardActive
                ? 'border-[#6E7259]/60 ring-2 ring-[#6E7259]/30 bg-[#FAF9F6] shadow-sm'
                : 'border-stone-200/80 bg-white hover:border-stone-300 hover:shadow-sm'
            }`}
          >
            <div>
              <div className="h-32 rounded-xl bg-gradient-to-br from-[#EDEBE4] to-[#E3E4DB] p-4 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <span className="w-8 h-8 rounded-full bg-white/90 text-[#1C1C1B] flex items-center justify-center shadow-2xs">
                    <SlidersHorizontal className="w-4 h-4" />
                  </span>

                  {isCustomCardActive ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1C1C1B] text-white shadow-2xs">
                      <Check className="w-3 h-3" />
                      <span>Aktif</span>
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-white/70 border border-stone-300/60 group-hover:bg-white transition-colors" />
                  )}
                </div>

                {/* Motif 3 Slider Skala Saaty */}
                <div className="space-y-2 pt-2" aria-hidden="true">
                  {[
                    { pos: '28%', w: 'bg-[#4A4E3A]' },
                    { pos: '50%', w: 'bg-[#1C1C1B]' },
                    { pos: '72%', w: 'bg-[#6E7259]' },
                  ].map((item, i) => (
                    <div
                      key={`motif-${i}`}
                      className="relative h-1.5 rounded-full bg-white/80"
                    >
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-white shadow-2xs ${item.w}`}
                        style={{ left: item.pos }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 px-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[15px] font-bold text-[#1C1C1B] leading-snug">
                    Custom Skala Saaty
                  </h3>
                  <span className="text-xs font-medium text-stone-400 shrink-0">
                    15 pasang
                  </span>
                </div>
                <p className="text-xs text-stone-500 line-clamp-1 mt-1">
                  Atur sendiri tingkat kepentingan antar kriteria
                </p>
              </div>
            </div>

            <div className="mt-3 px-1 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F2EE] text-stone-700">
                Manual AHP
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F2EE] text-stone-700">
                CR ≤ 10%
              </span>
              {isCustomMatrix && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900">
                  Dimodifikasi
                </span>
              )}
            </div>
          </button>

          {/* Baris 2, Kanan: Card Terpanjang (col-span-2) Ranking 3 Laptop Terbaik */}
          <div className="md:col-span-2 rounded-2xl bg-gradient-to-br from-[#6E7259] to-[#4A4E3A] text-white p-6 flex flex-col justify-between relative overflow-hidden">
            {/* Header Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80">
                <Trophy className="w-4 h-4 text-[#E6EAC8]" />
                <span>Ranking 3 Laptop Terbaik</span>
              </div>
              <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-medium bg-white/15 backdrop-blur-xs text-white">
                {isCustomMatrix
                  ? 'Custom Skala Saaty'
                  : activeTemplate?.nama ?? 'Default'}
              </span>
            </div>

            {/* Body: Guard Konsistensi atau Podium 1–3 */}
            {!ahpResult.isConsistent || !topsisResult || !rankOne ? (
              <div className="my-5 rounded-xl bg-black/20 border border-white/15 p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-200 font-semibold text-sm">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>
                    Pemeringkatan TOPSIS Diblokir Sementara (CR &gt; 10%)
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                  Nilai Consistency Ratio saat ini{' '}
                  <strong className="tabular-nums">
                    {formatPercent(ahpResult.cr, 2)} ({formatDecimal(ahpResult.cr, 4)})
                  </strong>{' '}
                  melebihi batas toleransi 10%. Perbaiki perbandingan berpasangan pada panel Custom Skala Saaty di bawah atau kembalikan ke template konsisten.
                </p>
                <button
                  type="button"
                  onClick={onResetToDefault}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white text-[#1C1C1B] hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke Template Default</span>
                </button>
              </div>
            ) : (
              <div className="my-4 space-y-2.5">
                {/* #1 Paling Menonjol */}
                <div className="rounded-xl bg-white/12 border border-white/20 p-4 backdrop-blur-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-[#1C1C1B]">
                          Rank #1
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/15 text-white/95">
                          {rankOne.alternative.segmen}
                        </span>
                        <span className="text-xs font-mono text-white/70">
                          {rankOne.alternative.id}
                        </span>
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-2 leading-snug">
                        {rankOne.alternative.nama}
                      </h3>

                      <p className="text-xs text-white/85 mt-1 tabular-nums flex flex-wrap gap-x-3 gap-y-0.5">
                        <span>{formatRupiah(rankOne.alternative.nilai.C1)}</span>
                        <span>•</span>
                        <span>
                          CPU{' '}
                          {new Intl.NumberFormat('id-ID').format(
                            rankOne.alternative.nilai.C2
                          )}
                        </span>
                        <span>•</span>
                        <span>RAM {rankOne.alternative.nilai.C3} GB</span>
                        <span>•</span>
                        <span>
                          SSD {formatStorageCompact(rankOne.alternative.nilai.C4)}
                        </span>
                      </p>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className="text-[11px] uppercase tracking-wider text-white/70">
                        Skor V<sub>i</sub>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums leading-none mt-0.5">
                        {formatDecimal(rankOne.preference, 4)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* #2 & #3 Dua Baris Semi-Transparan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {runnersUp.map((entry) => (
                    <div
                      key={entry.alternative.id}
                      className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 min-w-0"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white shrink-0">
                            #{entry.rank}
                          </span>
                          <span className="text-sm font-semibold text-white truncate">
                            {entry.alternative.nama}
                          </span>
                        </div>
                        <div className="text-[11px] text-white/75 mt-1 truncate tabular-nums">
                          {formatShortSegment(entry.alternative.segmen)} •{' '}
                          {formatRupiah(entry.alternative.nilai.C1)}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-white/65">
                          Skor V<sub>i</sub>
                        </div>
                        <div className="text-sm font-bold text-white tabular-nums">
                          {formatDecimal(entry.preference, 4)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer CTA: Lihat Lebih Lanjut -> */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-white/75">
                Menampilkan 3 teratas dari {laptopCount} alternatif laptop
              </span>

              <button
                type="button"
                onClick={onNavigateToRanking}
                className="bg-white text-[#1C1C1B] hover:bg-stone-100 rounded-full px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <span>Lihat Lebih Lanjut</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Panel Custom Skala Saaty (Hanya muncul tepat di bawah Bento Grid saat Card ke-4 aktif) */}
      {isManualEditorOpen && (
        <div ref={editorRef}>
          <PairwiseEditor
            criteria={criteria}
            activeMatrix={activeMatrix}
            ahpResult={ahpResult}
            isCustomMatrix={isCustomMatrix}
            onUpdateMatrixPair={onUpdateMatrixPair}
            onResetToDefault={onResetToDefault}
            onClose={onCloseCustomMode}
          />
        </div>
      )}
    </div>
  );
}
