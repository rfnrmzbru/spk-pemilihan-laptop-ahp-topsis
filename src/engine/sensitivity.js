/**
 * Pure Sensitivity Analysis Helper Engine.
 * Rebalances weights proportionally so total weight always equals 1.0,
 * and compares baseline vs simulated rankings.
 */

/**
 * Rebalances criterion weights when one target criterion weight is changed,
 * scaling all other weights proportionally so total weight remains strictly 1.0.
 * @param {number[]} baseWeights
 * @param {number} targetIndex
 * @param {number} newTargetWeight
 * @returns {number[]}
 */
export function rebalanceWeights(baseWeights, targetIndex, newTargetWeight) {
  if (!Array.isArray(baseWeights) || baseWeights.length < 2) {
    throw new Error('Minimal diperlukan 2 bobot kriteria untuk analisis sensitivitas.');
  }
  if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= baseWeights.length) {
    throw new Error(`Indeks kriteria target tidak valid: ${targetIndex}`);
  }
  if (!Number.isFinite(newTargetWeight) || newTargetWeight <= 0 || newTargetWeight >= 1) {
    throw new Error(`Bobot target baru harus berada di antara 0 dan 1 (eksklusif). Diterima: ${newTargetWeight}`);
  }

  const remainingBudget = 1 - newTargetWeight;
  let sumOther = 0;
  for (let i = 0; i < baseWeights.length; i += 1) {
    if (i !== targetIndex) {
      sumOther += baseWeights[i];
    }
  }

  if (sumOther <= 0) {
    const equalShare = remainingBudget / (baseWeights.length - 1);
    return baseWeights.map((_, idx) => (idx === targetIndex ? newTargetWeight : equalShare));
  }

  const scaleFactor = remainingBudget / sumOther;
  return baseWeights.map((weight, idx) =>
    idx === targetIndex ? newTargetWeight : weight * scaleFactor
  );
}

/**
 * Compares baseline TOPSIS rankings against simulated TOPSIS rankings.
 * @param {Array<{ alternative: { id: string, nama: string, segmen?: string }, rank: number, preference: number }>} baselineRanked
 * @param {Array<{ alternative: { id: string, nama: string, segmen?: string }, rank: number, preference: number }>} simulatedRanked
 * @returns {Array<{
 *   alternative: object,
 *   baselineRank: number,
 *   baselineScore: number,
 *   simulatedRank: number,
 *   simulatedScore: number,
 *   rankDelta: number,
 *   scoreDelta: number,
 *   status: 'up'|'down'|'same'
 * }>}
 */
export function compareRankings(baselineRanked, simulatedRanked) {
  const baselineMap = new Map(
    baselineRanked.map((entry) => [entry.alternative.id, entry])
  );

  return simulatedRanked.map((simEntry) => {
    const baseEntry = baselineMap.get(simEntry.alternative.id);
    const baselineRank = baseEntry ? baseEntry.rank : simEntry.rank;
    const baselineScore = baseEntry ? baseEntry.preference : simEntry.preference;
    const rankDelta = baselineRank - simEntry.rank;
    const scoreDelta = simEntry.preference - baselineScore;

    let status = 'same';
    if (rankDelta > 0) status = 'up';
    else if (rankDelta < 0) status = 'down';

    return {
      alternative: simEntry.alternative,
      baselineRank,
      baselineScore,
      simulatedRank: simEntry.rank,
      simulatedScore: simEntry.preference,
      rankDelta,
      scoreDelta,
      status,
    };
  });
}
