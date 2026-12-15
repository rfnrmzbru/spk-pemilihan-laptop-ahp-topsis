/**
 * Pure Technique for Order Preference by Similarity to Ideal Solution (TOPSIS) Engine.
 * Maintains full IEEE-754 floating-point precision throughout all steps
 * with zero dependency on external datasets or UI state.
 */

/**
 * Executes all TOPSIS calculation stages and returns intermediate matrices and ranked results.
 * @param {Array<{ id: string, nama: string, segmen?: string, spesifikasiRingkas?: string, nilai: Record<string, number> }>} alternatives
 * @param {Array<{ id: string, nama?: string, type: 'cost'|'benefit' }>} criteria
 * @param {number[]} weights
 */
export function calculateTOPSIS(alternatives, criteria, weights) {
  if (!Array.isArray(alternatives) || alternatives.length === 0) {
    throw new Error('Daftar alternatif tidak boleh kosong.');
  }
  if (!Array.isArray(criteria) || criteria.length === 0) {
    throw new Error('Daftar kriteria tidak boleh kosong.');
  }
  if (!Array.isArray(weights) || weights.length !== criteria.length) {
    throw new Error(
      `Panjang vektor bobot (${weights?.length ?? 0}) harus sama dengan jumlah kriteria (${criteria.length}).`
    );
  }

  for (let j = 0; j < criteria.length; j += 1) {
    const criterion = criteria[j];
    if (criterion.type !== 'cost' && criterion.type !== 'benefit') {
      throw new Error(`Tipe kriteria "${criterion.id}" harus "cost" atau "benefit".`);
    }
    if (!Number.isFinite(weights[j]) || weights[j] < 0) {
      throw new Error(`Bobot untuk kriteria "${criterion.id}" tidak valid: ${weights[j]}`);
    }
  }

  const m = alternatives.length;
  const n = criteria.length;

  // 1. Decision matrix X (m x n)
  const decisionMatrix = alternatives.map((alt, rowIndex) =>
    criteria.map((criterion) => {
      const val = alt?.nilai?.[criterion.id];
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        throw new Error(
          `Nilai numerik tidak valid untuk alternatif "${alt?.id ?? rowIndex}" pada kriteria "${criterion.id}".`
        );
      }
      return val;
    })
  );

  // 2. Vector normalization divisors: sqrt(sum(x_ij^2))
  const divisors = Array(n).fill(0);
  for (let j = 0; j < n; j += 1) {
    let sumSquares = 0;
    for (let i = 0; i < m; i += 1) {
      const x = decisionMatrix[i][j];
      sumSquares += x * x;
    }
    divisors[j] = Math.sqrt(sumSquares);
  }

  // 3. Normalized decision matrix R (m x n)
  const normalizedMatrix = decisionMatrix.map((row) =>
    row.map((x, j) => (divisors[j] === 0 ? 0 : x / divisors[j]))
  );

  // 4. Weighted normalized matrix Y = W * R (m x n)
  const weightedMatrix = normalizedMatrix.map((row) =>
    row.map((r, j) => r * weights[j])
  );

  // 5. Positive ideal (A+) and negative ideal (A-) solutions
  const idealPositive = Array(n).fill(0);
  const idealNegative = Array(n).fill(0);
  for (let j = 0; j < n; j += 1) {
    let minVal = weightedMatrix[0][j];
    let maxVal = weightedMatrix[0][j];
    for (let i = 1; i < m; i += 1) {
      const y = weightedMatrix[i][j];
      if (y < minVal) minVal = y;
      if (y > maxVal) maxVal = y;
    }
    if (criteria[j].type === 'cost') {
      idealPositive[j] = minVal;
      idealNegative[j] = maxVal;
    } else {
      idealPositive[j] = maxVal;
      idealNegative[j] = minVal;
    }
  }

  // 6. Euclidean separation measures (D+ and D-) and preference scores (V_i)
  const distances = alternatives.map((alt, i) => {
    let sumSqPos = 0;
    let sumSqNeg = 0;
    for (let j = 0; j < n; j += 1) {
      const diffPos = weightedMatrix[i][j] - idealPositive[j];
      const diffNeg = weightedMatrix[i][j] - idealNegative[j];
      sumSqPos += diffPos * diffPos;
      sumSqNeg += diffNeg * diffNeg;
    }
    const dPlus = Math.sqrt(sumSqPos);
    const dMinus = Math.sqrt(sumSqNeg);
    const denom = dPlus + dMinus;
    const preference = denom === 0 ? 0 : dMinus / denom;

    return {
      alternativeId: alt.id,
      dPlus,
      dMinus,
      preference,
    };
  });

  // 7. Ranked results sorted descending by preference V_i
  const rankedResults = alternatives
    .map((alternative, index) => ({
      alternative,
      index,
      dPlus: distances[index].dPlus,
      dMinus: distances[index].dMinus,
      preference: distances[index].preference,
    }))
    .sort((a, b) => {
      if (b.preference !== a.preference) {
        return b.preference - a.preference;
      }
      return a.index - b.index;
    })
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));

  return {
    criteria,
    weights,
    alternatives,
    decisionMatrix,
    divisors,
    normalizedMatrix,
    weightedMatrix,
    idealPositive,
    idealNegative,
    distances,
    rankedResults,
  };
}
