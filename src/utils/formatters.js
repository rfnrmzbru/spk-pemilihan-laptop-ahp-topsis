/**
 * Formatting helpers for UI display only.
 * Engine calculations always stay in full floating-point precision.
 */

const idNumberFormatter = new Intl.NumberFormat('id-ID');

/**
 * Formats a number to fixed decimal places while normalizing -0 to 0.
 * @param {number} value
 * @param {number} [digits=4]
 * @returns {string}
 */
export function formatDecimal(value, digits = 4) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  const normalized = Math.abs(value) < 1e-12 ? 0 : value;
  return normalized.toFixed(digits);
}

/**
 * Formats a 0..1 ratio as a percentage string (e.g. 0.2572 -> "25.72%").
 * @param {number} value
 * @param {number} [digits=2]
 * @returns {string}
 */
export function formatPercent(value, digits = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  const pct = Math.abs(value * 100) < 1e-12 ? 0 : value * 100;
  return `${pct.toFixed(digits)}%`;
}

/**
 * Formats an integer amount into Indonesian Rupiah.
 * @param {number} value
 * @returns {string}
 */
export function formatRupiah(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  return `Rp ${idNumberFormatter.format(Math.round(value))}`;
}

/**
 * Formats a criterion's raw value neatly according to its ID/unit.
 * @param {{ id: string, satuan?: string }} criterion
 * @param {number} value
 * @returns {string}
 */
export function formatCriterionValue(criterion, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  switch (criterion?.id) {
    case 'C1':
      return formatRupiah(value);
    case 'C2':
      return `${idNumberFormatter.format(Math.round(value))} pts`;
    case 'C3':
    case 'C4':
      return `${idNumberFormatter.format(value)} GB`;
    case 'C5':
      return `${idNumberFormatter.format(value)} Bln`;
    case 'C6':
      return `${value} / 4`;
    default:
      return `${idNumberFormatter.format(value)}${criterion?.satuan ? ` ${criterion.satuan}` : ''}`;
  }
}

/**
 * Returns Tailwind badge classes for each laptop market segment.
 * @param {string} segmen
 * @returns {string}
 */
export function getSegmentBadgeClasses(segmen) {
  switch (segmen) {
    case 'Bekas / Ex-Enterprise':
      return 'bg-amber-50/90 text-amber-900 border-amber-200/80';
    case 'Baru / Lokal Tier-2':
      return 'bg-stone-100 text-stone-700 border-stone-200/80';
    case 'Baru / Komersial Tier-1':
      return 'bg-[#EEF0E8] text-[#4A4E3A] border-[#D5D9C8]';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

/**
 * Formats storage capacity compactly (e.g., 1024 -> "1 TB").
 * @param {number} gb
 * @returns {string}
 */
export function formatStorageCompact(gb) {
  if (typeof gb !== 'number' || !Number.isFinite(gb)) {
    return '-';
  }
  if (gb === 1024) return '1 TB';
  if (gb === 2048) return '2 TB';
  return `${idNumberFormatter.format(gb)} GB`;
}

/**
 * Formats laptop market segment into a concise label for compact cards.
 * @param {string} segmen
 * @returns {string}
 */
export function formatShortSegment(segmen) {
  switch (segmen) {
    case 'Bekas / Ex-Enterprise':
      return 'Ex-Enterprise';
    case 'Baru / Lokal Tier-2':
      return 'Lokal Tier-2';
    case 'Baru / Komersial Tier-1':
      return 'Komersial T1';
    default:
      return segmen || '-';
  }
}

/**
 * Returns dark-mode translucent badge classes for each laptop market segment.
 * @param {string} segmen
 * @returns {string}
 */
export function getDarkSegmentBadgeClasses(segmen) {
  switch (segmen) {
    case 'Bekas / Ex-Enterprise':
      return 'bg-amber-500/15 text-amber-300 border-amber-400/25';
    case 'Baru / Lokal Tier-2':
      return 'bg-sky-500/15 text-sky-300 border-sky-400/25';
    case 'Baru / Komersial Tier-1':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25';
    default:
      return 'bg-white/10 text-white/80 border-white/15';
  }
}
