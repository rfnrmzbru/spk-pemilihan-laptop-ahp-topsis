import { describe, expect, it } from 'vitest';
import {
  CR_THRESHOLD,
  RANDOM_INDEX,
  buildPairwiseMatrix,
  calculateAHP,
  calculateAHPFromMatrix,
  formatSaatyRatio,
  getUpperTrianglePairs,
  parsePairwiseValue,
  saatySliderToValue,
  updateMatrixPair,
  valueToSaatySlider,
} from '../ahp.js';
import { rebalanceWeights } from '../sensitivity.js';
import { formatPercent } from '../../utils/formatters.js';
import criteria from '../../data/criteria.json';
import templates from '../../data/templates.json';

describe('AHP Engine', () => {
  it('menyimpan Random Index dinamis n=1..10 dengan RI_6 = 1.24', () => {
    expect(RANDOM_INDEX[1]).toBe(0);
    expect(RANDOM_INDEX[2]).toBe(0);
    expect(RANDOM_INDEX[3]).toBe(0.58);
    expect(RANDOM_INDEX[4]).toBe(0.9);
    expect(RANDOM_INDEX[5]).toBe(1.12);
    expect(RANDOM_INDEX[6]).toBe(1.24);
    expect(RANDOM_INDEX[10]).toBe(1.49);
    expect(CR_THRESHOLD).toBe(0.1);
  });

  it('memvalidasi keempat template matriks di templates.json memiliki total bobot = 1 dan CR <= 0.10', () => {
    expect(templates).toHaveLength(4);
    expect(criteria).toHaveLength(6);

    for (const template of templates) {
      expect(template.upperTriangle).toHaveLength(15);

      const result = calculateAHP(template.upperTriangle, criteria.length);
      expect(result.n).toBe(6);
      expect(result.ri).toBe(1.24);
      expect(result.weights).toHaveLength(6);

      const totalWeight = result.weights.reduce((sum, w) => sum + w, 0);
      expect(totalWeight).toBeCloseTo(1, 9);

      expect(result.cr).toBeLessThanOrEqual(0.1);
      expect(result.isConsistent).toBe(true);

      // Verifikasi simetri resiprokal dan diagonal = 1
      for (let i = 0; i < result.n; i += 1) {
        expect(result.pairwiseMatrix[i][i]).toBe(1);
        for (let j = i + 1; j < result.n; j += 1) {
          expect(
            result.pairwiseMatrix[i][j] * result.pairwiseMatrix[j][i]
          ).toBeCloseTo(1, 12);
        }
      }
    }
  });

  it('menghasilkan isConsistent === false pada matriks 6x6 yang sengaja tidak konsisten', () => {
    // Siklus intransitif kuat: C1 >> C2, C2 >> C3, namun C1 << C3 (1/9)
    const inconsistentUpper6 = [
      9, '1/9', 1, 1, 1,
      9, 1, 1, 1,
      1, 1, 1,
      1, 1,
      1,
    ];
    const result = calculateAHP(inconsistentUpper6, 6);
    expect(result.cr).toBeGreaterThan(0.1);
    expect(result.isConsistent).toBe(false);
  });

  it('menghasilkan isConsistent === false pada matriks 3x3 yang sengaja tidak konsisten', () => {
    // Siklus batu-gunting-kertas ekstrem: A=9*B, B=9*C, A=(1/9)*C
    const inconsistentUpper3 = [9, '1/9', 9];
    const result = calculateAHP(inconsistentUpper3, 3);
    expect(result.n).toBe(3);
    expect(result.ri).toBe(0.58);
    expect(result.cr).toBeGreaterThan(0.1);
    expect(result.isConsistent).toBe(false);
  });

  it('menghasilkan CR ~ 0 untuk matriks konsisten sempurna', () => {
    const equalUpper6 = Array(15).fill(1);
    const equalResult = calculateAHP(equalUpper6, 6);
    expect(equalResult.cr).toBeCloseTo(0, 9);
    expect(equalResult.isConsistent).toBe(true);
    for (const w of equalResult.weights) {
      expect(w).toBeCloseTo(1 / 6, 9);
    }

    // Matriks rasio konsisten sempurna: w = [6, 3, 2, 1]/12 -> A_ij = w_i / w_j
    const exactConsistent4 = [2, 3, 6, 1.5, 3, 2];
    const exactResult = calculateAHP(exactConsistent4, 4);
    expect(exactResult.lambdaMax).toBeCloseTo(4, 9);
    expect(exactResult.ci).toBeCloseTo(0, 9);
    expect(exactResult.cr).toBeCloseTo(0, 9);
    expect(exactResult.isConsistent).toBe(true);
  });

  it('melakukan round-trip konversi slider Saaty dua arah (-8..8) dengan akurat', () => {
    for (let pos = -8; pos <= 8; pos += 1) {
      const value = saatySliderToValue(pos);
      const back = valueToSaatySlider(value);
      expect(back).toBe(pos);
      expect(Object.is(back, -0)).toBe(false);
    }
    expect(saatySliderToValue(-8)).toBe(9);
    expect(saatySliderToValue(0)).toBe(1);
    expect(saatySliderToValue(8)).toBeCloseTo(1 / 9, 12);
    expect(formatSaatyRatio(3).label).toBe('3 : 1');
    expect(formatSaatyRatio(1).label).toBe('1 : 1');
    expect(formatSaatyRatio('1/4').label).toBe('1 : 4');
  });

  it('membentuk 15 pasangan segitiga atas dengan urutan i < j yang benar', () => {
    const pairs = getUpperTrianglePairs(criteria);
    expect(pairs).toHaveLength(15);
    expect(pairs[0].key).toBe('C1-C2');
    expect(pairs[14].key).toBe('C5-C6');

    expect(() => buildPairwiseMatrix(6, [1, 2])).toThrow();
    expect(() => parsePairwiseValue(-2)).toThrow();
    expect(() => parsePairwiseValue('1/0')).toThrow();
  });

  it('menjaga total bobot = 1.0 dan rasio antar kriteria lain saat rebalance sensitivitas', () => {
    const base = [0.4, 0.25, 0.15, 0.1, 0.06, 0.04];
    const rebalanced = rebalanceWeights(base, 0, 0.6);
    const total = rebalanced.reduce((acc, w) => acc + w, 0);
    expect(rebalanced[0]).toBeCloseTo(0.6, 12);
    expect(total).toBeCloseTo(1, 12);

    // Rasio antara kriteria non-target (indeks 1 dan 2) harus tetap sama
    expect(rebalanced[1] / rebalanced[2]).toBeCloseTo(base[1] / base[2], 12);
  });

  it('menghitung AHP identik lewat calculateAHPFromMatrix dan melakukan deep-copy simetris lewat updateMatrixPair', () => {
    const baseMatrix = buildPairwiseMatrix(criteria.length, templates[0].upperTriangle);
    const fromUpper = calculateAHP(templates[0].upperTriangle, criteria.length);
    const fromMatrix = calculateAHPFromMatrix(baseMatrix);

    expect(fromMatrix.cr).toBeCloseTo(fromUpper.cr, 12);
    expect(fromMatrix.lambdaMax).toBeCloseTo(fromUpper.lambdaMax, 12);
    fromMatrix.weights.forEach((w, idx) => {
      expect(w).toBeCloseTo(fromUpper.weights[idx], 12);
    });

    // Pastikan template default (kuesioner riil) menghasilkan CR ~ 0.0787 (7.87%) dan bobot C1..C6 akurat
    expect(fromUpper.isConsistent).toBe(true);
    expect(fromUpper.cr).toBeCloseTo(0.0787, 4);
    expect(formatPercent(fromUpper.cr, 2)).toBe('7.87%');
    const expectedWeights = [0.2790, 0.2508, 0.1563, 0.1902, 0.0327, 0.0911];
    expectedWeights.forEach((w, idx) => {
      expect(fromUpper.weights[idx]).toBeCloseTo(w, 4);
    });

    // Deep-copy simetris tanpa memutasi baseMatrix (C1 vs C2 awal = 3)
    const modifiedBase = updateMatrixPair(baseMatrix, 0, 1, 7);
    expect(baseMatrix[0][1]).toBe(3);
    expect(baseMatrix[1][0]).toBeCloseTo(1 / 3, 12);
    expect(modifiedBase[0][1]).toBe(7);
    expect(modifiedBase[1][0]).toBeCloseTo(1 / 7, 12);

    // Regresi pada matriks referensi: C1 vs C2 menjadi 7 (CR ~ 0.0898) dan 9 (CR ~ 0.1160)
    const refMatrix = buildPairwiseMatrix(criteria.length, [
      1, 2, 2, 3, 2,
      2, 2, 3, 2,
      2, 2, 1,
      1, '1/2',
      '1/2',
    ]);
    const modified7 = updateMatrixPair(refMatrix, 0, 1, 7);
    const res7 = calculateAHPFromMatrix(modified7);
    expect(res7.isConsistent).toBe(true);
    expect(res7.cr).toBeCloseTo(0.0898, 4);
    expect(res7.weights[0]).toBeCloseTo(0.3449, 4);

    const modified9 = updateMatrixPair(refMatrix, 0, 1, 9);
    expect(modified9[0][1]).toBe(9);
    expect(modified9[1][0]).toBeCloseTo(1 / 9, 12);
    const res9 = calculateAHPFromMatrix(modified9);
    expect(res9.isConsistent).toBe(false);
    expect(res9.cr).toBeCloseTo(0.116, 4);
  });

  it('mengonversi seluruh 15 nilai desimal Geometric Mean pada template default dengan aman untuk slider & formatSaatyRatio', () => {
    expect(templates[0].upperTriangle).toHaveLength(15);
    for (const rawValue of templates[0].upperTriangle) {
      const sliderPos = valueToSaatySlider(rawValue);
      expect(Number.isInteger(sliderPos)).toBe(true);
      expect(Number.isNaN(sliderPos)).toBe(false);
      expect(Object.is(sliderPos, -0)).toBe(false);
      expect(sliderPos).toBeGreaterThanOrEqual(-8);
      expect(sliderPos).toBeLessThanOrEqual(8);

      const ratio = formatSaatyRatio(rawValue);
      expect(['left', 'right', 'equal']).toContain(ratio.dominant);
      expect(Number.isFinite(ratio.intensity)).toBe(true);
      expect(ratio.intensity).toBeGreaterThanOrEqual(1);
      expect(ratio.intensity).toBeLessThanOrEqual(9);
      expect(ratio.label.trim().length).toBeGreaterThan(0);
    }
  });
});
