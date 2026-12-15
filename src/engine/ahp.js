/**
 * Pure Analytical Hierarchy Process (AHP) Engine.
 * Maintains full IEEE-754 floating-point precision throughout all steps
 * with zero dependency on external datasets or UI state.
 */

export const RANDOM_INDEX = {
  1: 0.0,
  2: 0.0,
  3: 0.58,
  4: 0.90,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49,
};

export const CR_THRESHOLD = 0.10;

export const SAATY_SCALE_LABELS = {
  1: 'Sama penting',
  2: 'Mendekati sedikit lebih penting',
  3: 'Sedikit lebih penting',
  4: 'Mendekati lebih penting',
  5: 'Lebih penting',
  6: 'Mendekati sangat penting',
  7: 'Sangat penting',
  8: 'Mendekati mutlak lebih penting',
  9: 'Mutlak lebih penting',
};

/**
 * Parses a positive number or fraction string (e.g., "1/3") into a full-precision float.
 * @param {number|string} raw
 * @returns {number}
 */
export function parsePairwiseValue(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) {
      throw new Error(`Nilai perbandingan berpasangan tidak valid: ${raw}`);
    }
    return raw;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.includes('/')) {
      const parts = trimmed.split('/');
      if (parts.length !== 2) {
        throw new Error(`Format pecahan tidak valid: "${raw}"`);
      }
      const numerator = Number(parts[0].trim());
      const denominator = Number(parts[1].trim());
      if (
        !Number.isFinite(numerator) ||
        !Number.isFinite(denominator) ||
        numerator <= 0 ||
        denominator <= 0
      ) {
        throw new Error(`Nilai pecahan harus positif: "${raw}"`);
      }
      return numerator / denominator;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error(`Nilai perbandingan berpasangan tidak valid: "${raw}"`);
    }
    return parsed;
  }

  throw new Error(`Tipe nilai perbandingan tidak didukung: ${typeof raw}`);
}

/**
 * Converts bidirectional slider position (-8..8) to a Saaty ratio value.
 * Negative positions favor left criterion (e.g., -8 => 9, -1 => 2).
 * Zero represents equal importance (1).
 * Positive positions favor right criterion (e.g., +1 => 1/2, +8 => 1/9).
 * @param {number} position
 * @returns {number}
 */
export function saatySliderToValue(position) {
  if (!Number.isFinite(position)) {
    throw new Error(`Posisi slider Saaty tidak valid: ${position}`);
  }
  const clamped = Math.max(-8, Math.min(8, Math.round(position)));
  if (clamped < 0) {
    return Math.abs(clamped) + 1;
  }
  if (clamped > 0) {
    return 1 / (clamped + 1);
  }
  return 1;
}

/**
 * Converts a Saaty ratio value back to the nearest integer slider position (-8..8).
 * @param {number|string} value
 * @returns {number}
 */
export function valueToSaatySlider(value) {
  const num = parsePairwiseValue(value);
  if (Math.abs(num - 1) < 1e-9) {
    return 0;
  }
  if (num > 1) {
    const pos = -(Math.round(num) - 1);
    const clamped = Math.max(-8, Math.min(-1, pos));
    return clamped === 0 ? 0 : clamped;
  }
  const pos = Math.round(1 / num) - 1;
  const clamped = Math.max(1, Math.min(8, pos));
  return clamped === 0 ? 0 : clamped;
}

/**
 * Formats a Saaty comparison ratio into structured display fields.
 * @param {number|string} value
 * @returns {{ left: number, right: number, label: string, dominant: 'left'|'right'|'equal', intensity: number }}
 */
export function formatSaatyRatio(value) {
  const num = parsePairwiseValue(value);
  if (Math.abs(num - 1) < 1e-6) {
    return {
      left: 1,
      right: 1,
      label: '1 : 1',
      dominant: 'equal',
      intensity: 1,
    };
  }

  if (num > 1) {
    const rounded = Math.round(num);
    const intensity = Math.abs(num - rounded) < 1e-4 ? rounded : Number(num.toFixed(2));
    return {
      left: intensity,
      right: 1,
      label: `${intensity} : 1`,
      dominant: 'left',
      intensity,
    };
  }

  const inverse = 1 / num;
  const roundedInv = Math.round(inverse);
  const intensity = Math.abs(inverse - roundedInv) < 1e-4 ? roundedInv : Number(inverse.toFixed(2));
  return {
    left: 1,
    right: intensity,
    label: `1 : ${intensity}`,
    dominant: 'right',
    intensity,
  };
}

/**
 * Generates ordered upper-triangle pairs (i < j) for a list of criteria.
 * @template T
 * @param {T[]} criteria
 * @returns {Array<{ index: number, i: number, j: number, left: T, right: T, key: string }>}
 */
export function getUpperTrianglePairs(criteria) {
  if (!Array.isArray(criteria)) {
    throw new Error('Daftar kriteria harus berupa array.');
  }
  const pairs = [];
  let index = 0;
  for (let i = 0; i < criteria.length; i += 1) {
    for (let j = i + 1; j < criteria.length; j += 1) {
      const leftId = criteria[i]?.id ?? `C${i + 1}`;
      const rightId = criteria[j]?.id ?? `C${j + 1}`;
      pairs.push({
        index,
        i,
        j,
        left: criteria[i],
        right: criteria[j],
        key: `${leftId}-${rightId}`,
      });
      index += 1;
    }
  }
  return pairs;
}

/**
 * Builds an n x n reciprocal pairwise comparison matrix from n*(n-1)/2 upper-triangle values.
 * @param {number} n
 * @param {Array<number|string>} upperTriangleValues
 * @returns {number[][]}
 */
export function buildPairwiseMatrix(n, upperTriangleValues) {
  if (!Number.isInteger(n) || n < 1 || n > 10) {
    throw new Error(`Jumlah kriteria (n) harus bilangan bulat antara 1 hingga 10. Diterima: ${n}`);
  }
  const expectedLength = (n * (n - 1)) / 2;
  if (!Array.isArray(upperTriangleValues) || upperTriangleValues.length !== expectedLength) {
    throw new Error(
      `Jumlah nilai segitiga atas harus ${expectedLength} untuk n=${n}, diterima ${upperTriangleValues?.length ?? 0}.`
    );
  }

  const matrix = Array.from({ length: n }, () => Array(n).fill(1));
  let idx = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const val = parsePairwiseValue(upperTriangleValues[idx]);
      matrix[i][j] = val;
      matrix[j][i] = 1 / val;
      idx += 1;
    }
  }
  return matrix;
}

/**
 * Returns a deep copy of an n x n pairwise comparison matrix.
 * @param {number[][]} matrix
 * @returns {number[][]}
 */
export function cloneMatrix(matrix) {
  if (!Array.isArray(matrix)) {
    throw new Error('Matriks AHP harus berupa array 2 dimensi.');
  }
  return matrix.map((row) => {
    if (!Array.isArray(row)) {
      throw new Error('Setiap baris matriks AHP harus berupa array.');
    }
    return [...row];
  });
}

/**
 * Returns a deep copy of the pairwise matrix with entry (i, j) set to newValue
 * and its symmetric reciprocal (j, i) set to 1 / newValue.
 * @param {number[][]} matrix
 * @param {number} i
 * @param {number} j
 * @param {number|string} newValue
 * @returns {number[][]}
 */
export function updateMatrixPair(matrix, i, j, newValue) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    throw new Error('Matriks AHP tidak valid.');
  }
  const n = matrix.length;
  if (
    !Number.isInteger(i) ||
    !Number.isInteger(j) ||
    i < 0 ||
    i >= n ||
    j < 0 ||
    j >= n ||
    i === j
  ) {
    throw new Error(`Indeks pasangan matriks tidak valid: (${i}, ${j}) untuk n=${n}.`);
  }

  const val = parsePairwiseValue(newValue);
  const next = cloneMatrix(matrix);
  next[i][j] = val;
  next[j][i] = 1 / val;
  next[i][i] = 1;
  next[j][j] = 1;
  return next;
}

/**
 * Computes full AHP priority weights and consistency diagnostics directly
 * from an n x n pairwise comparison matrix in full IEEE-754 precision.
 * @param {number[][]} pairwiseMatrix
 */
export function calculateAHPFromMatrix(pairwiseMatrix) {
  if (!Array.isArray(pairwiseMatrix) || pairwiseMatrix.length < 1 || pairwiseMatrix.length > 10) {
    throw new Error(
      `Ukuran matriks AHP harus antara 1x1 hingga 10x10. Diterima: ${pairwiseMatrix?.length ?? 0}.`
    );
  }

  const dimension = pairwiseMatrix.length;
  const matrix = pairwiseMatrix.map((row, rowIdx) => {
    if (!Array.isArray(row) || row.length !== dimension) {
      throw new Error(
        `Baris ke-${rowIdx} matriks AHP harus memiliki panjang ${dimension}.`
      );
    }
    return row.map((cell) => parsePairwiseValue(cell));
  });

  // 1. Column sums
  const columnSums = Array(dimension).fill(0);
  for (let j = 0; j < dimension; j += 1) {
    let sum = 0;
    for (let i = 0; i < dimension; i += 1) {
      sum += matrix[i][j];
    }
    columnSums[j] = sum;
  }

  // 2. Normalized matrix
  const normalizedMatrix = matrix.map((row) =>
    row.map((val, j) => val / columnSums[j])
  );

  // 3. Row sums of normalized matrix & priority vector W
  const rowSumsNormalized = normalizedMatrix.map((row) =>
    row.reduce((acc, val) => acc + val, 0)
  );
  const weights = rowSumsNormalized.map((sum) => sum / dimension);

  // 4. Weighted sum vector (A * W)
  const weightedSumVector = matrix.map((row) =>
    row.reduce((acc, val, j) => acc + val * weights[j], 0)
  );

  // 5. Consistency measures ((A * W)_i / W_i)
  const consistencyMeasures = weightedSumVector.map((aw, i) =>
    weights[i] === 0 ? 0 : aw / weights[i]
  );

  // 6. Eigenvalue max, CI, RI, CR
  const lambdaMax =
    consistencyMeasures.reduce((acc, val) => acc + val, 0) / dimension;
  const ci = dimension <= 1 ? 0 : (lambdaMax - dimension) / (dimension - 1);
  const ri = RANDOM_INDEX[dimension];
  const cr = ri === 0 ? 0 : ci / ri;
  const isConsistent = cr <= CR_THRESHOLD;

  return {
    n: dimension,
    pairwiseMatrix: matrix,
    columnSums,
    normalizedMatrix,
    rowSumsNormalized,
    weights,
    weightedSumVector,
    consistencyMeasures,
    lambdaMax,
    ci,
    ri,
    cr,
    threshold: CR_THRESHOLD,
    isConsistent,
  };
}

/**
 * Computes full AHP priority weights and consistency diagnostics in full precision
 * from n*(n-1)/2 upper-triangle values.
 * @param {Array<number|string>} upperTriangleValues
 * @param {number} [n]
 */
export function calculateAHP(upperTriangleValues, n) {
  if (!Array.isArray(upperTriangleValues)) {
    throw new Error('Input nilai segitiga atas AHP harus berupa array.');
  }

  let dimension = n;
  if (dimension === undefined || dimension === null) {
    const inferred = (1 + Math.sqrt(1 + 8 * upperTriangleValues.length)) / 2;
    if (!Number.isInteger(inferred)) {
      throw new Error(
        `Tidak dapat menentukan ukuran matriks dari ${upperTriangleValues.length} pasangan.`
      );
    }
    dimension = inferred;
  }

  const pairwiseMatrix = buildPairwiseMatrix(dimension, upperTriangleValues);
  return calculateAHPFromMatrix(pairwiseMatrix);
}
