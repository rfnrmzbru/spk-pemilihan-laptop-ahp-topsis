import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  Lock,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  formatCriterionValue,
  formatDecimal,
  formatPercent,
  formatRupiah,
  formatShortSegment,
  formatStorageCompact,
  getDarkSegmentBadgeClasses,
} from '../../utils/formatters.js';

const PODIUM_THEMES = [
  {
    bg: 'bg-gradient-to-br from-[#3B5B6D]/75 via-[#1C2A33]/90 to-[#131619]',
    bar: 'bg-sky-300',
    badge: 'bg-white text-[#111111]',
  },
  {
    bg: 'bg-gradient-to-br from-[#4D6337]/75 via-[#242E1B]/90 to-[#141713]',
    bar: 'bg-lime-300',
    badge: 'bg-white/15 text-white border border-white/15',
  },
  {
    bg: 'bg-gradient-to-br from-[#754B3E]/75 via-[#33221D]/90 to-[#181312]',
    bar: 'bg-amber-300',
    badge: 'bg-white/15 text-white border border-white/15',
  },
];

function ScoreRadialGauge({ score }) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(score) ? score : 0));
  const cx = 60;
  const cy = 58;
  const r = 42;
  const startDeg = 160;
  const sweepDeg = 220;
  const endDeg = startDeg + sweepDeg;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const startX = cx + r * Math.cos(toRad(startDeg));
  const startY = cy + r * Math.sin(toRad(startDeg));
  const endX = cx + r * Math.cos(toRad(endDeg));
  const endY = cy + r * Math.sin(toRad(endDeg));

  const arcLength = 2 * Math.PI * r * (sweepDeg / 360);
  const dashOffset = arcLength * (1 - clamped);

  const indicatorDeg = startDeg + sweepDeg * clamped;
  const dotX = cx + r * Math.cos(toRad(indicatorDeg));
  const dotY = cy + r * Math.sin(toRad(indicatorDeg));

  const trackPath = `M ${startX.toFixed(2)} ${startY.toFixed(2)} A ${r} ${r} 0 1 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`;

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 120 92"
        className="w-28 h-[84px] overflow-visible"
        aria-hidden="true"
      >
        <path
          d={trackPath}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d={trackPath}
          fill="none"
          stroke="#ffffff"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
        <line
          x1={cx}
          y1={cy}
          x2={dotX}
          y2={dotY}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="2.5" fill="rgba(255,255,255,0.4)" />
        <circle cx={dotX} cy={dotY} r="4" fill="#ffffff" />
      </svg>

      <div className="-mt-7 text-center">
        <div className="text-[10px] font-medium text-white/50">
          Skor Terbaik
        </div>
        <div className="text-xl font-semibold tracking-tight text-white tabular-nums leading-tight mt-0.5">
          {formatDecimal(clamped, 4)}
        </div>
      </div>
    </div>
  );
}

export default function BottomRankingDock({
  ahpResult,
  topsisResult,
  criteria,
  activeTemplate,
  isCustomMatrix,
  onResetToTemplate,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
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
    if (effectiveSegment === 'Semua') return topsisResult.rankedResults;
    return topsisResult.rankedResults.filter(
      (entry) => entry.alternative.segmen === effectiveSegment
    );
  }, [topsisResult, effectiveSegment]);

  const handleCycleSegment = () => {
    if (segments.length === 0) return;
    const options = ['Semua', ...segments.map((s) => s.name)];
    const currentIdx = options.indexOf(effectiveSegment);
    const nextIdx = (currentIdx + 1) % options.length;
    setSelectedSegment(options[nextIdx]);
  };

  const totalAlternatives = topsisResult?.rankedResults.length ?? 0;
  const topThree = filteredRankings.slice(0, 3);
  const topScore = filteredRankings[0]?.preference ?? 0;
  const isConsistent = ahpResult.isConsistent;

  return (
    <section
      aria-label="Panel Ranking TOPSIS"
      className={`relative shrink-0 bg-[#0D0D0D] text-white rounded-t-[32px] border-t border-white/[0.08] shadow-[0_-12px_40px_rgba(0,0,0,0.22)] transition-[height] duration-300 ease-out z-30 ${
        isExpanded
          ? 'h-[78vh] flex flex-col overflow-hidden'
          : 'h-[264px] overflow-hidden'
      }`}
    >
      {/* Handle Expand/Collapse di tengah atas */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        aria-label={
          isExpanded
            ? 'Ringkas panel ranking TOPSIS'
            : 'Perluas panel ranking TOPSIS'
        }
        className="absolute top-0 left-1/2 -translate-x-1/2 z-20 px-7 py-1 rounded-b-2xl bg-[#F3F4F6] text-[#111111] hover:bg-white transition-colors flex items-center justify-center shadow-xs cursor-pointer"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4" />
        ) : (
          <ChevronUp className="w-4 h-4" />
        )}
      </button>

      {/* MODE DEFAULT: RINGKAS (Compact 3-Section Row) */}
      {!isExpanded && (
        <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 flex items-stretch gap-3.5 lg:gap-5">
          {/* Kiri (~22%): Judul + 3 Pill Ringkas */}
          <div className="hidden md:flex w-[22%] min-w-[200px] max-w-[255px] shrink-0 flex-col justify-between">
            <div>
              <h2 className="text-lg xl:text-xl font-medium tracking-tight text-white leading-tight">
                Ranking TOPSIS
              </h2>
              <p className="text-xs text-white/50 truncate mt-0.5">
                {activeTemplate.nama}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="bg-[#1A1A1A] border border-white/[0.06] rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="text-white/55 shrink-0">Profil</span>
                <span className="font-medium text-white truncate">
                  {activeTemplate.badge}
                  {isCustomMatrix ? ' · Dimodifikasi' : ''}
                </span>
              </div>

              <div className="bg-[#1A1A1A] border border-white/[0.06] rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="text-white/55 shrink-0">Status CR</span>
                <span
                  className={`font-semibold flex items-center gap-1.5 ${
                    isConsistent ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isConsistent ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                  />
                  {formatPercent(ahpResult.cr, 2)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCycleSegment}
                disabled={!isConsistent || segments.length === 0}
                title="Klik untuk mengganti filter segmen"
                className="w-full bg-[#1A1A1A] hover:bg-[#232323] disabled:opacity-50 border border-white/[0.06] rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
              >
                <span className="text-white/55 shrink-0 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" />
                  <span>Segmen</span>
                </span>
                <span className="font-medium text-white truncate">
                  {effectiveSegment === 'Semua'
                    ? `Semua (${totalAlternatives})`
                    : formatShortSegment(effectiveSegment)}
                </span>
              </button>
            </div>
          </div>

          {/* Tengah (~63%): 3 Card Podium Top 3 */}
          <div className="flex-1 min-w-0 flex items-stretch">
            {!isConsistent || !topsisResult ? (
              <div className="w-full rounded-[24px] bg-rose-950/35 border border-rose-500/30 px-6 py-4 flex flex-col items-center justify-center text-center gap-2">
                <div className="flex items-center gap-2 text-rose-300 font-semibold text-sm">
                  <Lock className="w-4 h-4" />
                  <span>Pemeringkatan TOPSIS Dibekukan (CR &gt; 10%)</span>
                </div>
                <p className="text-xs text-rose-200/80 max-w-md">
                  Rasio konsistensi saat ini {formatPercent(ahpResult.cr, 2)}. Sesuaikan slider Saaty atau kembalikan ke template konsisten.
                </p>
                <button
                  type="button"
                  onClick={onResetToTemplate}
                  className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke Template</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full">
                {topThree.map((entry, idx) => {
                  const theme = PODIUM_THEMES[idx] || PODIUM_THEMES[2];
                  const { alternative, rank, preference } = entry;
                  const cpuStr = new Intl.NumberFormat('id-ID').format(
                    Math.round(alternative.nilai.C2)
                  );

                  return (
                    <div
                      key={alternative.id}
                      className={`rounded-[24px] border border-white/[0.12] p-3.5 xl:p-4 flex flex-col justify-between min-w-0 overflow-hidden ${theme.bg}`}
                    >
                      <div className="min-w-0">
                        {/* Top row: Rank pill + short segment + ID */}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${theme.badge}`}
                          >
                            <span>#{rank}</span>
                            {rank === 1 && <span>· Terbaik</span>}
                          </span>
                          <span className="text-[11px] text-white/60 truncate">
                            {formatShortSegment(alternative.segmen)} ·{' '}
                            <span className="font-mono">{alternative.id}</span>
                          </span>
                        </div>

                        {/* Nama Laptop max 2 baris */}
                        <h3
                          title={alternative.nama}
                          className="text-[13px] xl:text-sm font-semibold text-white leading-snug line-clamp-2 mt-2 min-h-[2.35rem]"
                        >
                          {alternative.nama}
                        </h3>
                      </div>

                      {/* Middle + Bottom: Skor V_i besar + Harga + Bar + Spek Inti */}
                      <div className="space-y-2 mt-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <div className="text-[10px] text-white/55">
                              Skor V<sub>{rank}</sub>
                            </div>
                            <div className="text-2xl xl:text-[26px] font-semibold tracking-tight text-white tabular-nums leading-none">
                              {formatDecimal(preference, 4)}
                            </div>
                          </div>
                          <div className="text-right min-w-0">
                            <div className="text-[10px] text-white/50">Harga</div>
                            <div className="text-[11px] xl:text-xs font-medium text-white/95 tabular-nums whitespace-nowrap">
                              {formatRupiah(alternative.nilai.C1)}
                            </div>
                          </div>
                        </div>

                        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${theme.bar}`}
                            style={{
                              width: `${Math.min(100, preference * 100)}%`,
                            }}
                          />
                        </div>

                        <div className="pt-1.5 border-t border-white/10 text-[11px] text-white/75 truncate tabular-nums">
                          CPU {cpuStr} · {alternative.nilai.C3}GB ·{' '}
                          {formatStorageCompact(alternative.nilai.C4)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Kanan (~15%): Gauge + Tombol Lihat Semua */}
          <div className="hidden lg:flex w-[15%] min-w-[144px] max-w-[176px] shrink-0 flex-col items-center justify-between py-0.5">
            <ScoreRadialGauge score={isConsistent ? topScore : 0} />

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="w-full py-2 px-3 rounded-full bg-white text-[#111111] hover:bg-neutral-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Lihat Semua ({totalAlternatives})
            </button>
          </div>
        </div>
      )}

      {/* MODE EXPANDED: Tabel Peringkat Lengkap Dark Mode */}
      {isExpanded && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="shrink-0 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-4 border-b border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
                Tabel Peringkat Lengkap TOPSIS ({totalAlternatives} Alternatif)
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Profil aktif: <span className="text-white/85">{activeTemplate.nama}</span> · Peringkat global tetap dipertahankan saat filter segmen aktif.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs text-white/50 mr-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Segmen:</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedSegment('Semua')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  effectiveSegment === 'Semua'
                    ? 'bg-white text-[#111111]'
                    : 'bg-[#1A1A1A] text-white/75 hover:text-white border border-white/10'
                }`}
              >
                Semua ({totalAlternatives})
              </button>
              {segments.map((seg) => (
                <button
                  key={seg.name}
                  type="button"
                  onClick={() => setSelectedSegment(seg.name)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveSegment === seg.name
                      ? 'bg-white text-[#111111]'
                      : 'bg-[#1A1A1A] text-white/75 hover:text-white border border-white/10'
                  }`}
                >
                  {seg.name} ({seg.count})
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="ml-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <span>Ringkas</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto scroll-dark max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
            {!isConsistent || !topsisResult ? (
              <div className="rounded-3xl bg-rose-950/35 border border-rose-500/30 p-8 text-center">
                <Lock className="w-8 h-8 text-rose-400 mx-auto mb-2" />
                <h3 className="text-base font-bold text-white">
                  Pemeringkatan TOPSIS Dinonaktifkan Sementara
                </h3>
                <p className="text-xs text-rose-200/80 max-w-md mx-auto mt-1">
                  Nilai Consistency Ratio ({formatPercent(ahpResult.cr, 2)}) melebihi 10%. Kembalikan ke template konsisten atau perbaiki perbandingan di panel atas.
                </p>
                <button
                  type="button"
                  onClick={onResetToTemplate}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset ke Template Konsisten</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#141414]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#1A1A1A] border-b border-white/10 text-[10px] font-semibold text-white/60 uppercase tracking-wider">
                      <th className="py-3 px-3 w-16 text-center">Rank</th>
                      <th className="py-3 px-3 min-w-[185px]">
                        Laptop &amp; Spesifikasi
                      </th>
                      <th className="py-3 px-3 whitespace-nowrap">Segmen</th>
                      {criteria.map((c) => (
                        <th
                          key={c.id}
                          className="py-3 px-2.5 text-right whitespace-nowrap"
                        >
                          <div>
                            {c.id} ({c.singkatan})
                          </div>
                          <div className="text-[9px] font-normal normal-case text-white/35">
                            {c.satuan}
                          </div>
                        </th>
                      ))}
                      <th className="py-3 px-2.5 text-right whitespace-nowrap">
                        D+
                      </th>
                      <th className="py-3 px-2.5 text-right whitespace-nowrap">
                        D-
                      </th>
                      <th className="py-3 px-3 text-right whitespace-nowrap bg-white/[0.06] text-white">
                        Skor V<sub>i</sub>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {filteredRankings.map((entry) => {
                      const { alternative, rank, dPlus, dMinus, preference } =
                        entry;
                      return (
                        <tr
                          key={alternative.id}
                          className={`hover:bg-white/[0.04] transition-colors ${
                            rank === 1 ? 'bg-amber-500/[0.06]' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-bold tabular-nums ${
                                rank === 1
                                  ? 'bg-white text-[#111111]'
                                  : rank === 2
                                    ? 'bg-white/25 text-white'
                                    : rank === 3
                                      ? 'bg-amber-400/25 text-amber-200'
                                      : 'bg-white/[0.07] text-white/75'
                              }`}
                            >
                              #{rank}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 max-w-[240px]">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono font-semibold text-white/60 bg-white/10 px-1.5 py-0.5 rounded shrink-0">
                                {alternative.id}
                              </span>
                              <span className="font-semibold text-white truncate">
                                {alternative.nama}
                              </span>
                            </div>
                            <p className="text-[11px] text-white/45 mt-0.5 truncate">
                              {alternative.spesifikasiRingkas}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${getDarkSegmentBadgeClasses(
                                alternative.segmen
                              )}`}
                            >
                              {formatShortSegment(alternative.segmen)}
                            </span>
                          </td>
                          {criteria.map((c) => (
                            <td
                              key={`${alternative.id}-dark-${c.id}`}
                              className="py-2.5 px-2.5 text-right text-white/80 tabular-nums whitespace-nowrap"
                            >
                              {formatCriterionValue(c, alternative.nilai[c.id])}
                            </td>
                          ))}
                          <td className="py-2.5 px-2.5 text-right text-white/55 tabular-nums">
                            {formatDecimal(dPlus, 4)}
                          </td>
                          <td className="py-2.5 px-2.5 text-right text-white/55 tabular-nums">
                            {formatDecimal(dMinus, 4)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-white bg-white/[0.05] tabular-nums">
                            {formatDecimal(preference, 4)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
