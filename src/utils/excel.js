import defaultCriteria from '../data/criteria.json';
import defaultLaptops from '../data/laptops.json';
import { validateLaptopDataset } from './storage.js';

export const TEMPLATE_FILENAME = 'template-alternatif-spk.xlsx';
export const DATA_SHEET_NAME = 'Data_Laptop';
export const GUIDE_SHEET_NAME = 'Panduan';

export const ALLOWED_SEGMENTS = [
  'Bekas / Ex-Enterprise',
  'Baru / Lokal Tier-2',
  'Baru / Komersial Tier-1',
];

export const EXCEL_COLUMNS = [
  { key: 'id', header: 'id', width: 10 },
  { key: 'nama', header: 'nama', width: 42 },
  { key: 'segmen', header: 'segmen', width: 26 },
  { key: 'spesifikasiRingkas', header: 'spesifikasiRingkas', width: 52 },
  { key: 'C1', header: 'C1_Harga_Rp', width: 18 },
  { key: 'C2', header: 'C2_CPU_PassMark', width: 18 },
  { key: 'C3', header: 'C3_RAM_GB', width: 14 },
  { key: 'C4', header: 'C4_SSD_GB', width: 14 },
  { key: 'C5', header: 'C5_Garansi_Bulan', width: 18 },
  { key: 'C6', header: 'C6_Build_1_4', width: 16 },
];

export const VALIDATION_START_ROW = 2;
export const VALIDATION_END_ROW = 200;

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFE7E5E4' } },
  left: { style: 'thin', color: { argb: 'FFE7E5E4' } },
  bottom: { style: 'thin', color: { argb: 'FFE7E5E4' } },
  right: { style: 'thin', color: { argb: 'FFE7E5E4' } },
};

const HEADER_FILL = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1C1C1B' },
};

const HEADER_FONT = {
  name: 'Calibri',
  size: 11,
  bold: true,
  color: { argb: 'FFFFFFFF' },
};

const HEADER_ALIASES = {
  id: 'id',
  kode: 'id',
  nama: 'nama',
  namalaptop: 'nama',
  segmen: 'segmen',
  segmenpasar: 'segmen',
  spesifikasiringkas: 'spesifikasiRingkas',
  spesifikasi: 'spesifikasiRingkas',
  c1_harga_rp: 'C1',
  c1: 'C1',
  c2_cpu_passmark: 'C2',
  c2: 'C2',
  c3_ram_gb: 'C3',
  c3: 'C3',
  c4_ssd_gb: 'C4',
  c4: 'C4',
  c5_garansi_bulan: 'C5',
  c5: 'C5',
  c6_build_1_4: 'C6',
  c6: 'C6',
};

/**
 * Loads ExcelJS dynamically so the spreadsheet library stays outside the initial bundle.
 * @returns {Promise<any>}
 */
async function loadExcelJS() {
  const mod = await import('exceljs');
  const candidates = [mod, mod?.default, mod?.default?.default];
  for (const candidate of candidates) {
    if (candidate && typeof candidate.Workbook === 'function') {
      return candidate;
    }
  }
  throw new Error('Gagal memuat pustaka exceljs.');
}

/**
 * Selects 1 realistic sample laptop per segment to serve as template examples.
 * @param {Array} laptops
 * @returns {Array}
 */
export function buildSampleRows(laptops = defaultLaptops) {
  const usedIds = new Set();
  const samples = [];

  for (const segment of ALLOWED_SEGMENTS) {
    const match = laptops.find(
      (item) => item.segmen === segment && !usedIds.has(item.id)
    );
    if (match) {
      usedIds.add(match.id);
      samples.push(match);
    }
  }

  for (const item of laptops) {
    if (samples.length >= 3) break;
    if (!usedIds.has(item.id)) {
      usedIds.add(item.id);
      samples.push(item);
    }
  }

  return samples.map((item, idx) => ({
    id: `L${String(idx + 1).padStart(2, '0')}`,
    nama: item.nama,
    segmen: item.segmen,
    spesifikasiRingkas: item.spesifikasiRingkas || '-',
    C1: Number(item.nilai?.C1 ?? 0),
    C2: Number(item.nilai?.C2 ?? 0),
    C3: Number(item.nilai?.C3 ?? 0),
    C4: Number(item.nilai?.C4 ?? 0),
    C5: Number(item.nilai?.C5 ?? 0),
    C6: Number(item.nilai?.C6 ?? 0),
  }));
}

function applyDataValidationRules(sheet) {
  const segmentFormula = `"${ALLOWED_SEGMENTS.join(',')}"`;
  const c6Formula = '"1,2,3,4"';

  for (let rowIdx = VALIDATION_START_ROW; rowIdx <= VALIDATION_END_ROW; rowIdx += 1) {
    const segCell = sheet.getCell(rowIdx, 3);
    segCell.dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [segmentFormula],
      showInputMessage: true,
      promptTitle: 'Pilih Segmen Pasar',
      prompt: 'Pilih salah satu dari 3 segmen resmi.',
      showErrorMessage: true,
      errorStyle: 'error',
      errorTitle: 'Segmen Tidak Valid',
      error: `Segmen harus salah satu dari: ${ALLOWED_SEGMENTS.join(', ')}.`,
    };

    for (let colIdx = 5; colIdx <= 9; colIdx += 1) {
      const numCell = sheet.getCell(rowIdx, colIdx);
      numCell.numFmt = colIdx <= 6 ? '#,##0' : '0';
      numCell.alignment = { vertical: 'middle', horizontal: 'right' };
      numCell.dataValidation = {
        type: 'decimal',
        operator: 'greaterThan',
        formulae: [0],
        allowBlank: false,
        showErrorMessage: true,
        errorStyle: 'error',
        errorTitle: 'Nilai Harus Positif',
        error: 'Masukkan angka murni yang lebih besar dari 0 (> 0).',
      };
    }

    const c6Cell = sheet.getCell(rowIdx, 10);
    c6Cell.numFmt = '0';
    c6Cell.alignment = { vertical: 'middle', horizontal: 'center' };
    c6Cell.dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [c6Formula],
      showInputMessage: true,
      promptTitle: 'Skala Ordinal C6 (1–4)',
      prompt: 'Pilih nilai 1 s.d. 4 sesuai klasifikasi di sheet Panduan.',
      showErrorMessage: true,
      errorStyle: 'error',
      errorTitle: 'Skala C6 Tidak Valid',
      error: 'Nilai C6 harus dipilih dari dropdown angka 1, 2, 3, atau 4.',
    };
  }
}

function populateGuideSheet(guideSheet, criteria) {
  guideSheet.columns = [
    { key: 'col', width: 22 },
    { key: 'req', width: 20 },
    { key: 'desc', width: 72 },
  ];

  guideSheet.mergeCells('A1:C1');
  const titleCell = guideSheet.getCell('A1');
  titleCell.value = 'PANDUAN PENGISIAN TEMPLATE DATA ALTERNATIF LAPTOP (SPK AHP–TOPSIS)';
  titleCell.fill = HEADER_FILL;
  titleCell.font = { ...HEADER_FONT, size: 12 };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  guideSheet.getRow(1).height = 28;

  guideSheet.mergeCells('A2:C2');
  const subCell = guideSheet.getCell('A2');
  subCell.value =
    'Catatan Penting: Isi data pada sheet "Data_Laptop" mulai baris ke-2. Baris L01–L03 adalah contoh dan dapat ditimpa atau dilanjutkan hingga 30+ alternatif. Untuk segmen "Bekas / Ex-Enterprise", asumsi durasi garansi aktif (C5) = 1 bulan (garansi toko).';
  subCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF5F5F2' },
  };
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF44403C' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true, indent: 1 };
  guideSheet.getRow(2).height = 36;

  guideSheet.addRow([]);

  const section1Header = guideSheet.addRow(['Nama Kolom', 'Wajib / Format', 'Aturan Pengisian']);
  section1Header.height = 24;
  section1Header.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    cell.border = THIN_BORDER;
  });

  const criteriaById = Object.fromEntries((criteria || defaultCriteria).map((c) => [c.id, c]));

  const columnDocs = [
    ['id', 'Wajib, Unik', 'Kode unik unit laptop, misalnya L01 s.d. L30. Tidak boleh duplikat.'],
    ['nama', 'Wajib, Teks', 'Nama merek, seri, dan prosesor utama unit laptop.'],
    [
      'segmen',
      'Wajib, Dropdown',
      `Pilih melalui dropdown Excel: ${ALLOWED_SEGMENTS.join(' | ')}.`,
    ],
    [
      'spesifikasiRingkas',
      'Opsional, Teks',
      'Ringkasan CPU, RAM, SSD, layar, dan jenis garansi (default "-" jika dikosongkan).',
    ],
    [
      'C1_Harga_Rp',
      'Wajib, Angka > 0 (Cost)',
      `${criteriaById.C1?.nama || 'Harga Akuisisi Unit'} (${criteriaById.C1?.satuan || 'Rp'}). ${criteriaById.C1?.deskripsi || ''} Masukkan angka murni (> 0).`,
    ],
    [
      'C2_CPU_PassMark',
      'Wajib, Angka > 0 (Benefit)',
      `${criteriaById.C2?.nama || 'Performa Multi-Core CPU'} (${criteriaById.C2?.satuan || 'Skor PassMark'}). ${criteriaById.C2?.deskripsi || ''}`,
    ],
    [
      'C3_RAM_GB',
      'Wajib, Angka > 0 (Benefit)',
      `${criteriaById.C3?.nama || 'Kapasitas RAM'} (${criteriaById.C3?.satuan || 'GB'}). ${criteriaById.C3?.deskripsi || ''}`,
    ],
    [
      'C4_SSD_GB',
      'Wajib, Angka > 0 (Benefit)',
      `${criteriaById.C4?.nama || 'Kapasitas Penyimpanan SSD'} (${criteriaById.C4?.satuan || 'GB'}). Contoh: 512 atau 1024.`,
    ],
    [
      'C5_Garansi_Bulan',
      'Wajib, Angka > 0 (Benefit)',
      `${criteriaById.C5?.nama || 'Durasi Perlindungan Garansi Aktif'} (${criteriaById.C5?.satuan || 'Bulan'}). Asumsi wajib unit Bekas / Ex-Enterprise = 1 bulan (garansi toko).`,
    ],
    [
      'C6_Build_1_4',
      'Wajib, Dropdown 1–4 (Benefit)',
      `${criteriaById.C6?.nama || 'Indeks Kualitas Rancang Bangun & Ekosistem Purna Jual'}. Pilih angka 1 s.d. 4 sesuai tabel skala di bawah.`,
    ],
  ];

  for (const rowValues of columnDocs) {
    const row = guideSheet.addRow(rowValues);
    row.eachCell((cell, colNum) => {
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: colNum === 1,
        color: { argb: 'FF1C1C1B' },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true, indent: 1 };
      cell.border = THIN_BORDER;
    });
    row.height = 24;
  }

  guideSheet.addRow([]);

  const section2Header = guideSheet.addRow([
    'Skor C6',
    'Klasifikasi',
    'Keterangan Skala Ordinal (Sumber: src/data/criteria.json)',
  ]);
  section2Header.height = 24;
  section2Header.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4A4E3A' },
    };
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    cell.border = THIN_BORDER;
  });

  const c6Scale = criteriaById.C6?.skalaKeterangan || defaultCriteria[5].skalaKeterangan;
  const sortedScaleEntries = Object.entries(c6Scale).sort(
    ([a], [b]) => Number(b) - Number(a)
  );

  for (const [score, label] of sortedScaleEntries) {
    const row = guideSheet.addRow([
      Number(score),
      `Skala ${score}`,
      label,
    ]);
    row.height = 22;
    row.eachCell((cell, colNum) => {
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: colNum === 1,
        color: { argb: 'FF1C1C1B' },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum === 1 ? 'center' : 'left',
        wrapText: true,
        indent: colNum === 1 ? 0 : 1,
      };
      cell.border = THIN_BORDER;
    });
  }
}

/**
 * Builds the formatted Excel template workbook (`Data_Laptop` + `Panduan`).
 * @param {Array} criteria
 * @returns {Promise<any>}
 */
export async function createExcelTemplateWorkbook(criteria = defaultCriteria) {
  const ExcelJS = await loadExcelJS();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SPK Laptop SI (AHP-TOPSIS)';
  workbook.created = new Date();

  const dataSheet = workbook.addWorksheet(DATA_SHEET_NAME, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  dataSheet.columns = EXCEL_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  const headerRow = dataSheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  });

  const sampleRows = buildSampleRows(defaultLaptops);
  for (const sample of sampleRows) {
    const row = dataSheet.addRow(sample);
    row.height = 22;
    row.eachCell((cell, colIdx) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1C1C1B' } };
      cell.border = THIN_BORDER;
      if (colIdx === 1) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1C1C1B' } };
      } else if (colIdx >= 5 && colIdx <= 9) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (colIdx === 10) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
  }

  applyDataValidationRules(dataSheet);

  const guideSheet = workbook.addWorksheet(GUIDE_SHEET_NAME);
  populateGuideSheet(guideSheet, criteria);

  return workbook;
}

/**
 * Generates the `.xlsx` template as an ArrayBuffer/Uint8Array buffer.
 * @param {Array} criteria
 * @returns {Promise<ArrayBuffer | Uint8Array>}
 */
export async function createExcelTemplateBuffer(criteria = defaultCriteria) {
  const workbook = await createExcelTemplateWorkbook(criteria);
  return workbook.xlsx.writeBuffer();
}

/**
 * Generates and triggers browser download of `template-alternatif-spk.xlsx`.
 * @param {Array} criteria
 * @returns {Promise<void>}
 */
export async function downloadExcelTemplate(criteria = defaultCriteria) {
  const buffer = await createExcelTemplateBuffer(criteria);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = TEMPLATE_FILENAME;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Extracts a plain primitive/text value from an ExcelJS cell.
 * @param {any} cell
 * @returns {unknown}
 */
export function extractCellValue(cell) {
  const val = cell?.value;
  if (val === null || val === undefined) return null;
  if (typeof val === 'object') {
    if (val instanceof Date) return val.toISOString();
    if (Array.isArray(val.richText)) {
      return val.richText.map((part) => part.text || '').join('');
    }
    if ('result' in val) {
      return val.result ?? null;
    }
    if ('text' in val) {
      return val.text ?? null;
    }
    if ('hyperlink' in val) {
      return val.text || val.hyperlink || null;
    }
  }
  return val;
}

function isEmptyRawValue(val) {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') return val.trim() === '';
  return false;
}

/**
 * Cleans formatted numeric inputs (e.g., `"Rp 5.200.000"`, `"18.650"`, `" 16 "`) into a finite Number.
 * @param {unknown} rawValue
 * @returns {number}
 */
export function cleanNumericValue(rawValue) {
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? rawValue : NaN;
  }
  if (typeof rawValue !== 'string') {
    return NaN;
  }

  let s = rawValue.trim();
  if (!s) return NaN;

  // Remove currency prefixes and whitespace (spaces & non-breaking spaces)
  s = s.replace(/^(rp\.?|idr)\s*/i, '').replace(/[\s\u00A0]+/g, '');
  if (!s) return NaN;

  const hasDot = s.includes('.');
  const hasComma = s.includes(',');

  if (hasDot && hasComma) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      // Indonesian style: 5.200.000,50
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      // US style: 5,200,000.50
      s = s.replace(/,/g, '');
    }
  } else if (hasDot) {
    // Dot-separated thousands: 5.200.000 or 18.650 or 1.024
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
  } else if (hasComma) {
    // Comma-separated thousands vs comma decimal
    if (/^-?\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
  }

  if (!/^-?\d+(\.\d+)?$/.test(s)) {
    return NaN;
  }

  const parsed = Number(s);
  return Number.isFinite(parsed) ? parsed : NaN;
}

async function normalizeExcelInput(fileOrBuffer) {
  if (!fileOrBuffer) {
    throw new Error('Tidak ada file Excel yang dipilih.');
  }
  if (typeof fileOrBuffer.arrayBuffer === 'function') {
    return fileOrBuffer.arrayBuffer();
  }
  if (fileOrBuffer instanceof ArrayBuffer) {
    return fileOrBuffer;
  }
  if (ArrayBuffer.isView(fileOrBuffer)) {
    return fileOrBuffer.buffer.slice(
      fileOrBuffer.byteOffset,
      fileOrBuffer.byteOffset + fileOrBuffer.byteLength
    );
  }
  throw new Error('Format masukan file Excel tidak dikenali.');
}

/**
 * Parses an uploaded `.xlsx` file into validated laptop alternative objects.
 * Uses `Data_Laptop` worksheet or falls back to the first worksheet.
 * @param {File | ArrayBuffer | Uint8Array} fileOrBuffer
 * @param {Array} criteria
 * @returns {Promise<{ valid: boolean, error?: string, laptops?: Array }>}
 */
export async function parseLaptopsFromExcel(fileOrBuffer, criteria = defaultCriteria) {
  let workbook;
  try {
    const ExcelJS = await loadExcelJS();
    const arrayBuffer = await normalizeExcelInput(fileOrBuffer);
    workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);
  } catch {
    return {
      valid: false,
      error:
        'File Excel (.xlsx) tidak dapat dibaca atau rusak. Pastikan Anda mengunggah berkas .xlsx yang valid.',
    };
  }

  const worksheet = workbook.getWorksheet(DATA_SHEET_NAME) || workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 1) {
    return {
      valid: false,
      error: `Worksheet "${DATA_SHEET_NAME}" tidak ditemukan atau kosong.`,
    };
  }

  const headerRow = worksheet.getRow(1);
  const colIndexByKey = {};
  headerRow.eachCell((cell, colNumber) => {
    const rawHeader = extractCellValue(cell);
    if (typeof rawHeader !== 'string' && typeof rawHeader !== 'number') return;
    const normalizedKey = String(rawHeader).trim().toLowerCase().replace(/\s+/g, '');
    const mappedKey = HEADER_ALIASES[normalizedKey];
    if (mappedKey && !colIndexByKey[mappedKey]) {
      colIndexByKey[mappedKey] = colNumber;
    }
  });

  const requiredKeys = ['id', 'nama', 'segmen', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
  const missingHeaders = requiredKeys
    .filter((key) => !colIndexByKey[key])
    .map((key) => EXCEL_COLUMNS.find((c) => c.key === key)?.header || key);

  if (missingHeaders.length > 0) {
    return {
      valid: false,
      error: `Header kolom wajib tidak ditemukan pada baris 1: ${missingHeaders.join(', ')}. Gunakan template resmi "${TEMPLATE_FILENAME}".`,
    };
  }

  const criteriaList = Array.isArray(criteria) && criteria.length > 0 ? criteria : defaultCriteria;
  const criterionMap = Object.fromEntries(criteriaList.map((c) => [c.id, c]));
  const seenIds = new Map();
  const parsedRows = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);

    const rawByKey = {};
    for (const col of EXCEL_COLUMNS) {
      const colIdx = colIndexByKey[col.key];
      rawByKey[col.key] = colIdx ? extractCellValue(row.getCell(colIdx)) : null;
    }

    const allEmpty = Object.values(rawByKey).every(isEmptyRawValue);
    if (allEmpty) {
      continue;
    }

    const id = isEmptyRawValue(rawByKey.id) ? '' : String(rawByKey.id).trim();
    const nama = isEmptyRawValue(rawByKey.nama) ? '' : String(rawByKey.nama).trim();
    const segmen = isEmptyRawValue(rawByKey.segmen) ? '' : String(rawByKey.segmen).trim();
    const spesifikasiRingkas = isEmptyRawValue(rawByKey.spesifikasiRingkas)
      ? '-'
      : String(rawByKey.spesifikasiRingkas).trim();

    if (!id) {
      return {
        valid: false,
        error: `Baris ${rowNumber}: Kolom "id" tidak boleh kosong.`,
      };
    }

    if (seenIds.has(id)) {
      return {
        valid: false,
        error: `Baris ${rowNumber}: Ditemukan ID duplikat "${id}" (sudah digunakan pada baris ${seenIds.get(id)}).`,
      };
    }
    seenIds.set(id, rowNumber);

    if (!nama) {
      return {
        valid: false,
        error: `Baris ${rowNumber} (${id}): Kolom "nama" tidak boleh kosong.`,
      };
    }

    if (!segmen) {
      return {
        valid: false,
        error: `Baris ${rowNumber} (${id}): Kolom "segmen" tidak boleh kosong.`,
      };
    }

    if (!ALLOWED_SEGMENTS.includes(segmen)) {
      return {
        valid: false,
        error: `Baris ${rowNumber} (${id}): Nilai segmen "${segmen}" tidak valid. Pilih salah satu dari: ${ALLOWED_SEGMENTS.join(', ')}.`,
      };
    }

    const nilai = {};
    for (const critId of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']) {
      const colHeader = EXCEL_COLUMNS.find((c) => c.key === critId)?.header || critId;
      const critName = criterionMap[critId]?.nama || critId;
      const rawCrit = rawByKey[critId];

      if (isEmptyRawValue(rawCrit)) {
        return {
          valid: false,
          error: `Baris ${rowNumber} (${id}): Kolom ${colHeader} (${critName}) tidak boleh kosong.`,
        };
      }

      const numericVal = cleanNumericValue(rawCrit);
      if (!Number.isFinite(numericVal) || numericVal <= 0) {
        return {
          valid: false,
          error: `Baris ${rowNumber} (${id}): Nilai ${colHeader} (${critName}) harus berupa angka positif (> 0), ditemukan "${String(rawCrit)}".`,
        };
      }

      if (critId === 'C6' && (!Number.isInteger(numericVal) || numericVal < 1 || numericVal > 4)) {
        return {
          valid: false,
          error: `Baris ${rowNumber} (${id}): Nilai C6_Build_1_4 harus bilangan bulat skala 1–4, ditemukan "${String(rawCrit)}".`,
        };
      }

      nilai[critId] = numericVal;
    }

    parsedRows.push({
      id,
      nama,
      segmen,
      spesifikasiRingkas,
      nilai,
    });
  }

  if (parsedRows.length < 2) {
    return {
      valid: false,
      error: `File Excel harus berisi minimal 2 baris data laptop yang valid pada sheet "${worksheet.name}".`,
    };
  }

  const finalValidation = validateLaptopDataset(parsedRows, criteriaList);
  if (!finalValidation.valid) {
    return {
      valid: false,
      error: finalValidation.error,
    };
  }

  return {
    valid: true,
    laptops: finalValidation.laptops,
  };
}
