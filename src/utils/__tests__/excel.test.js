import { describe, it, expect } from 'vitest';
import criteria from '../../data/criteria.json';
import { validateLaptopDataset } from '../storage.js';
import {
  ALLOWED_SEGMENTS,
  DATA_SHEET_NAME,
  EXCEL_COLUMNS,
  GUIDE_SHEET_NAME,
  cleanNumericValue,
  createExcelTemplateBuffer,
  createExcelTemplateWorkbook,
  parseLaptopsFromExcel,
} from '../excel.js';

async function buildCustomXlsxBuffer(headers, rows, sheetName = DATA_SHEET_NAME) {
  const mod = await import('exceljs');
  const ExcelJS = mod.default?.Workbook ? mod.default : mod;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.addRow(headers);
  for (const row of rows) {
    ws.addRow(row);
  }
  return wb.xlsx.writeBuffer();
}

const VALID_HEADERS = EXCEL_COLUMNS.map((col) => col.header);

describe('Excel Template Generator & Bulk Import Parser', () => {
  it('membangun workbook template Data_Laptop & Panduan dengan styling, freeze pane, dan data validation baris 2-200', async () => {
    const wb = await createExcelTemplateWorkbook(criteria);
    const dataSheet = wb.getWorksheet(DATA_SHEET_NAME);
    const guideSheet = wb.getWorksheet(GUIDE_SHEET_NAME);

    expect(dataSheet).toBeDefined();
    expect(guideSheet).toBeDefined();
    expect(dataSheet.views).toEqual([{ state: 'frozen', ySplit: 1 }]);

    const headerValues = VALID_HEADERS.map((_, idx) => dataSheet.getRow(1).getCell(idx + 1).value);
    expect(headerValues).toEqual(VALID_HEADERS);

    const firstHeaderCell = dataSheet.getRow(1).getCell(1);
    expect(firstHeaderCell.fill?.fgColor?.argb).toBe('FF1C1C1B');
    expect(firstHeaderCell.font?.bold).toBe(true);
    expect(firstHeaderCell.font?.color?.argb).toBe('FFFFFFFF');

    const sampleSegments = [
      dataSheet.getCell('C2').value,
      dataSheet.getCell('C3').value,
      dataSheet.getCell('C4').value,
    ];
    expect(sampleSegments).toEqual(ALLOWED_SEGMENTS);

    for (const checkRow of [2, 200]) {
      const segVal = dataSheet.getCell(checkRow, 3).dataValidation;
      expect(segVal?.type).toBe('list');
      expect(segVal?.formulae?.[0]).toContain('Bekas / Ex-Enterprise');
      expect(segVal?.showErrorMessage).toBe(true);

      const c1Cell = dataSheet.getCell(checkRow, 5);
      expect(c1Cell.numFmt).toBe('#,##0');
      expect(c1Cell.dataValidation?.type).toBe('decimal');
      expect(c1Cell.dataValidation?.operator).toBe('greaterThan');
      expect(c1Cell.dataValidation?.formulae).toEqual([0]);

      const c2Cell = dataSheet.getCell(checkRow, 6);
      expect(c2Cell.numFmt).toBe('#,##0');

      const c6Cell = dataSheet.getCell(checkRow, 10);
      expect(c6Cell.dataValidation?.type).toBe('list');
      expect(c6Cell.dataValidation?.formulae).toEqual(['"1,2,3,4"']);
    }

    const guideTexts = [];
    guideSheet.eachRow((row) => {
      row.eachCell((cell) => {
        if (cell.value != null) guideTexts.push(String(cell.value));
      });
    });
    const combinedGuide = guideTexts.join(' ');
    expect(combinedGuide).toContain('Tier-1 Global Enterprise');
    expect(combinedGuide).toContain('Tier-2 / Lokal White-Label');
    expect(combinedGuide).toContain('1 bulan');
  });

  it('berhasil round-trip template Excel -> parseLaptopsFromExcel -> lolos validateLaptopDataset', async () => {
    const buffer = await createExcelTemplateBuffer(criteria);
    const parsed = await parseLaptopsFromExcel(buffer, criteria);

    expect(parsed.valid).toBe(true);
    expect(parsed.laptops).toHaveLength(3);
    expect(parsed.laptops.map((item) => item.id)).toEqual(['L01', 'L02', 'L03']);
    expect(parsed.laptops.map((item) => item.segmen)).toEqual(ALLOWED_SEGMENTS);

    const storageCheck = validateLaptopDataset(parsed.laptops, criteria);
    expect(storageCheck.valid).toBe(true);
    expect(storageCheck.laptops).toHaveLength(3);
  });

  it('membersihkan format teks angka ("Rp", titik ribuan, spasi), melewati baris kosong, dan fallback ke sheet pertama', async () => {
    expect(cleanNumericValue('Rp 7.500.000')).toBe(7500000);
    expect(cleanNumericValue('IDR 18.650 ')).toBe(18650);
    expect(cleanNumericValue(' 16 ')).toBe(16);
    expect(cleanNumericValue('5,200,000')).toBe(5200000);

    const buffer = await buildCustomXlsxBuffer(
      VALID_HEADERS,
      [
        ['L10', 'Lenovo ThinkPad X13 Gen 2', 'Bekas / Ex-Enterprise', 'Ryzen 5 Pro 5650U', 'Rp 6.250.000', '14.500', '16 ', '512', '1', '4'],
        [null, null, null, null, null, null, null, null, null, null],
        ['L11', 'ASUS Vivobook Go 14', 'Baru / Komersial Tier-1', '', 'Rp 6.999.000', '12.100', 16, '512', 24, '3'],
      ],
      'Sheet_Alternatif_Custom'
    );

    const parsed = await parseLaptopsFromExcel(buffer, criteria);
    expect(parsed.valid).toBe(true);
    expect(parsed.laptops).toHaveLength(2);
    expect(parsed.laptops[0].nilai).toEqual({
      C1: 6250000,
      C2: 14500,
      C3: 16,
      C4: 512,
      C5: 1,
      C6: 4,
    });
    expect(parsed.laptops[1].spesifikasiRingkas).toBe('-');
  });

  it('menolak file dengan error Bahasa Indonesia jelas disertai nomor baris untuk data tidak valid', async () => {
    // 1. Missing header
    const missingHeaderBuf = await buildCustomXlsxBuffer(
      ['id', 'nama', 'segmen'],
      [['L01', 'Laptop A', 'Baru / Lokal Tier-2']]
    );
    const missingHeaderRes = await parseLaptopsFromExcel(missingHeaderBuf, criteria);
    expect(missingHeaderRes.valid).toBe(false);
    expect(missingHeaderRes.error).toContain('C1_Harga_Rp');

    // 2. Empty nama on row 3
    const emptyNameBuf = await buildCustomXlsxBuffer(VALID_HEADERS, [
      ['L01', 'Laptop A', 'Bekas / Ex-Enterprise', 'Spec A', 5000000, 12000, 16, 512, 1, 4],
      ['L02', '   ', 'Baru / Lokal Tier-2', 'Spec B', 6000000, 15000, 16, 512, 12, 1],
    ]);
    const emptyNameRes = await parseLaptopsFromExcel(emptyNameBuf, criteria);
    expect(emptyNameRes.valid).toBe(false);
    expect(emptyNameRes.error).toContain('Baris 3');
    expect(emptyNameRes.error).toContain('nama');

    // 3. Invalid segmen on row 3
    const badSegBuf = await buildCustomXlsxBuffer(VALID_HEADERS, [
      ['L01', 'Laptop A', 'Bekas / Ex-Enterprise', 'Spec A', 5000000, 12000, 16, 512, 1, 4],
      ['L02', 'Laptop B', 'Gaming Flagship', 'Spec B', 9000000, 20000, 16, 512, 24, 3],
    ]);
    const badSegRes = await parseLaptopsFromExcel(badSegBuf, criteria);
    expect(badSegRes.valid).toBe(false);
    expect(badSegRes.error).toContain('Baris 3');
    expect(badSegRes.error).toContain('Gaming Flagship');

    // 4. Non-positive or invalid numeric criterion on row 2
    const badNumBuf = await buildCustomXlsxBuffer(VALID_HEADERS, [
      ['L01', 'Laptop A', 'Bekas / Ex-Enterprise', 'Spec A', -500000, 12000, 16, 512, 1, 4],
      ['L02', 'Laptop B', 'Baru / Lokal Tier-2', 'Spec B', 6000000, 15000, 16, 512, 12, 1],
    ]);
    const badNumRes = await parseLaptopsFromExcel(badNumBuf, criteria);
    expect(badNumRes.valid).toBe(false);
    expect(badNumRes.error).toContain('Baris 2');
    expect(badNumRes.error).toContain('C1_Harga_Rp');

    // 5. Invalid C6 outside 1..4 integer
    const badC6Buf = await buildCustomXlsxBuffer(VALID_HEADERS, [
      ['L01', 'Laptop A', 'Bekas / Ex-Enterprise', 'Spec A', 5000000, 12000, 16, 512, 1, 4],
      ['L02', 'Laptop B', 'Baru / Lokal Tier-2', 'Spec B', 6000000, 15000, 16, 512, 12, 5],
    ]);
    const badC6Res = await parseLaptopsFromExcel(badC6Buf, criteria);
    expect(badC6Res.valid).toBe(false);
    expect(badC6Res.error).toContain('Baris 3');
    expect(badC6Res.error).toContain('C6_Build_1_4');

    // 6. Duplicate ID
    const dupIdBuf = await buildCustomXlsxBuffer(VALID_HEADERS, [
      ['L01', 'Laptop A', 'Bekas / Ex-Enterprise', 'Spec A', 5000000, 12000, 16, 512, 1, 4],
      ['L01', 'Laptop B', 'Baru / Lokal Tier-2', 'Spec B', 6000000, 15000, 16, 512, 12, 1],
    ]);
    const dupIdRes = await parseLaptopsFromExcel(dupIdBuf, criteria);
    expect(dupIdRes.valid).toBe(false);
    expect(dupIdRes.error).toContain('Baris 3');
    expect(dupIdRes.error).toContain('duplikat');

    // 7. Less than 2 data rows
    const oneRowBuf = await buildCustomXlsxBuffer(VALID_HEADERS, [
      ['L01', 'Laptop A', 'Bekas / Ex-Enterprise', 'Spec A', 5000000, 12000, 16, 512, 1, 4],
    ]);
    const oneRowRes = await parseLaptopsFromExcel(oneRowBuf, criteria);
    expect(oneRowRes.valid).toBe(false);
    expect(oneRowRes.error).toContain('minimal 2 baris');

    // 8. Corrupt buffer
    const corruptBuf = new Uint8Array([1, 2, 3, 4, 5]).buffer;
    const corruptRes = await parseLaptopsFromExcel(corruptBuf, criteria);
    expect(corruptRes.valid).toBe(false);
    expect(corruptRes.error).toContain('.xlsx');
  });
});
