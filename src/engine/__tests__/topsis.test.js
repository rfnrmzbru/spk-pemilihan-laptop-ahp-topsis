import { describe, expect, it } from 'vitest';
import { calculateAHP } from '../ahp.js';
import { calculateTOPSIS } from '../topsis.js';
import { compareRankings } from '../sensitivity.js';
import criteria from '../../data/criteria.json';
import laptops from '../../data/laptops.json';
import templates from '../../data/templates.json';

describe('TOPSIS Engine', () => {
  it('menghitung R, Y, A+, A-, D+, D-, dan V_i akurat hingga >= 6 desimal untuk kasus uji manual (cost & benefit)', () => {
    const testCriteria = [
      { id: 'C1', nama: 'Biaya', type: 'cost' },
      { id: 'C2', nama: 'Performa', type: 'benefit' },
      { id: 'C3', nama: 'Fitur', type: 'benefit' },
    ];
    const testAlternatives = [
      { id: 'A1', nama: 'Alternatif 1', nilai: { C1: 6, C2: 8, C3: 4 } },
      { id: 'A2', nama: 'Alternatif 2', nilai: { C1: 8, C2: 6, C3: 8 } },
      { id: 'A3', nama: 'Alternatif 3', nilai: { C1: 10, C2: 10, C3: 6 } },
    ];
    const weights = [0.3, 0.5, 0.2];

    const result = calculateTOPSIS(testAlternatives, testCriteria, weights);

    // Pembagi normalisasi vektor: sqrt(6^2+8^2+10^2)=sqrt(200), sqrt(200), sqrt(116)
    const expectedDivisors = [14.1421356237, 14.1421356237, 10.7703296143];
    result.divisors.forEach((d, idx) => {
      expect(d).toBeCloseTo(expectedDivisors[idx], 6);
    });

    // Matriks Ternormalisasi (R)
    const expectedR = [
      [0.4242640687, 0.5656854249, 0.3713906764],
      [0.5656854249, 0.4242640687, 0.7427813527],
      [0.7071067812, 0.7071067812, 0.5570860145],
    ];
    expectedR.forEach((row, i) => {
      row.forEach((val, j) => {
        expect(result.normalizedMatrix[i][j]).toBeCloseTo(val, 6);
      });
    });

    // Matriks Ternormalisasi Terbobot (Y)
    const expectedY = [
      [0.1272792206, 0.2828427125, 0.0742781353],
      [0.1697056275, 0.2121320344, 0.1485562705],
      [0.2121320344, 0.3535533906, 0.1114172029],
    ];
    expectedY.forEach((row, i) => {
      row.forEach((val, j) => {
        expect(result.weightedMatrix[i][j]).toBeCloseTo(val, 6);
      });
    });

    // Solusi Ideal Positif (A+) dan Negatif (A-)
    // C1 = cost (min ideal+, max ideal-), C2 & C3 = benefit (max ideal+, min ideal-)
    const expectedAp = [0.1272792206, 0.3535533906, 0.1485562705];
    const expectedAm = [0.2121320344, 0.2121320344, 0.0742781353];
    expectedAp.forEach((val, j) => {
      expect(result.idealPositive[j]).toBeCloseTo(val, 6);
    });
    expectedAm.forEach((val, j) => {
      expect(result.idealNegative[j]).toBeCloseTo(val, 6);
    });

    // Jarak Euclidean (D+, D-) dan Nilai Preferensi (V_i)
    const expectedDPlus = [0.1025536025, 0.1476482306, 0.0926245666];
    const expectedDMinus = [0.1104536102, 0.0855408755, 0.1462166555];
    const expectedV = [0.5185439911, 0.3668304962, 0.6121918745];

    result.distances.forEach((dist, i) => {
      expect(dist.dPlus).toBeCloseTo(expectedDPlus[i], 6);
      expect(dist.dMinus).toBeCloseTo(expectedDMinus[i], 6);
      expect(dist.preference).toBeCloseTo(expectedV[i], 6);
    });

    // Peringkat: A3 (#1) -> A1 (#2) -> A2 (#3)
    expect(result.rankedResults.map((r) => r.alternative.id)).toEqual([
      'A3',
      'A1',
      'A2',
    ]);
    expect(result.rankedResults.map((r) => r.rank)).toEqual([1, 2, 3]);
  });

  it('terintegrasi mulus dengan dataset 30 laptop riil dan keempat template AHP', () => {
    expect(laptops).toHaveLength(30);

    for (const template of templates) {
      const ahp = calculateAHP(template.upperTriangle, criteria.length);
      expect(ahp.isConsistent).toBe(true);

      const topsis = calculateTOPSIS(laptops, criteria, ahp.weights);
      expect(topsis.rankedResults).toHaveLength(laptops.length);

      for (let i = 0; i < topsis.rankedResults.length; i += 1) {
        const entry = topsis.rankedResults[i];
        expect(entry.rank).toBe(i + 1);
        expect(Number.isFinite(entry.preference)).toBe(true);
        expect(entry.preference).toBeGreaterThanOrEqual(0);
        expect(entry.preference).toBeLessThanOrEqual(1);
        if (i > 0) {
          expect(topsis.rankedResults[i - 1].preference).toBeGreaterThanOrEqual(
            entry.preference
          );
        }
      }
    }
  });

  it('mendukung dataset dinamis berisi 30 alternatif tanpa hardcode', () => {
    const ahp = calculateAHP(templates[0].upperTriangle, criteria.length);
    const largeDataset = Array.from({ length: 30 }, (_, idx) => ({
      id: `REAL-${String(idx + 1).padStart(2, '0')}`,
      nama: `Laptop Riil #${idx + 1}`,
      segmen: 'Baru / Komersial Tier-1',
      spesifikasiRingkas: 'Spesifikasi dinamis',
      nilai: {
        C1: 5000000 + idx * 250000,
        C2: 10000 + ((idx * 1700) % 15000),
        C3: idx % 3 === 0 ? 32 : 16,
        C4: idx % 2 === 0 ? 1024 : 512,
        C5: (idx % 3) * 12 + 1,
        C6: (idx % 4) + 1,
      },
    }));

    const topsis = calculateTOPSIS(largeDataset, criteria, ahp.weights);
    expect(topsis.rankedResults).toHaveLength(30);
    expect(topsis.decisionMatrix).toHaveLength(30);
    expect(topsis.rankedResults[0].rank).toBe(1);
    expect(topsis.rankedResults[29].rank).toBe(30);
  });

  it('menangani alternatif identik (D+ + D- = 0) dengan aman tanpa NaN', () => {
    const identical = [
      { id: 'X1', nama: 'Identik 1', nilai: { C1: 5000000, C2: 12000 } },
      { id: 'X2', nama: 'Identik 2', nilai: { C1: 5000000, C2: 12000 } },
    ];
    const simpleCriteria = [
      { id: 'C1', type: 'cost' },
      { id: 'C2', type: 'benefit' },
    ];
    const topsis = calculateTOPSIS(identical, simpleCriteria, [0.5, 0.5]);
    expect(topsis.distances[0].preference).toBe(0);
    expect(topsis.distances[1].preference).toBe(0);
    expect(Number.isNaN(topsis.distances[0].preference)).toBe(false);
  });

  it('membandingkan peringkat baseline dan simulasi dengan delta yang tepat', () => {
    const ahp = calculateAHP(templates[0].upperTriangle, criteria.length);
    const baseline = calculateTOPSIS(laptops, criteria, ahp.weights);
    const altWeights = [0.05, 0.05, 0.05, 0.05, 0.4, 0.4];
    const simulated = calculateTOPSIS(laptops, criteria, altWeights);

    const comparison = compareRankings(
      baseline.rankedResults,
      simulated.rankedResults
    );
    expect(comparison).toHaveLength(laptops.length);
    for (const row of comparison) {
      expect(row.rankDelta).toBe(row.baselineRank - row.simulatedRank);
      if (row.rankDelta > 0) expect(row.status).toBe('up');
      else if (row.rankDelta < 0) expect(row.status).toBe('down');
      else expect(row.status).toBe('same');
    }
  });
});
