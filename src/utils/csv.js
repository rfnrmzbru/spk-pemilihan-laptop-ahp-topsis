/**
 * CSV serialization, clipboard copy, and download helpers.
 * Numeric values retain full floating-point precision so results match MS Excel formulas.
 */

/**
 * Escapes a single cell value for RFC-4180 CSV compatibility.
 * @param {string|number|boolean|null|undefined} value
 * @returns {string}
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'number' && Math.abs(value) < 1e-12 ? '0' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a CSV string from headers and 2D row values with full numeric precision.
 * @param {Array<string|number>} headers
 * @param {Array<Array<string|number|boolean|null|undefined>>} rows
 * @returns {string}
 */
export function rowsToCsv(headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}

/**
 * Copies a CSV string to the system clipboard with a safe textarea fallback.
 * @param {string} csvString
 * @returns {Promise<boolean>}
 */
export async function copyCsvToClipboard(csvString) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(csvString);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = csvString;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
      return false;
    }
  }

  return false;
}

/**
 * Triggers a browser file download with UTF-8 BOM for clean MS Excel import.
 * @param {string} filename
 * @param {string} csvString
 */
export function downloadCsv(filename, csvString) {
  const blob = new Blob([`\uFEFF${csvString}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
