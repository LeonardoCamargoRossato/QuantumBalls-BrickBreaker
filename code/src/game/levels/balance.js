/** Campaign constraints kept in one place so balance checks match gameplay. */
export const CAMPAIGN_BALANCE = Object.freeze({
  minimumDestructibleBlocks: 20,
  beginner: Object.freeze({ campaignLevels: [0, 2], targetAverageBlocks: 30, maximumResistance: 10 }),
  intermediate: Object.freeze({ campaignLevels: [3, 6], targetAverageBlocks: 50, maximumResistance: 20 }),
  advanced: Object.freeze({ campaignLevels: [7, 9], targetAverageBlocks: null, maximumResistance: 20 }),
});

export const GAMEPLAY_LIMITS = Object.freeze({
  multiplierDropsPerAttempt: 3,
  radiationBlocksPerPhase: 3,
  originalNeutrinosPerPhase: 2,
  diffractionRegionsPerPhase: 3,
  movingStonesPerColumn: 1,
  extraLifeDropsPerAttempt: 2,
  extraLivesGrantedPerAttempt: 2,
  heartEligibleRowsFraction: 1 / 3,
});

// Layout symbols are stable; their current resistance values are deliberately
// modest so legacy layouts cannot reintroduce 50/100 hit blocks.
export const RESISTANCE_SYMBOLS = Object.freeze({ A: 2, B: 3, C: 4, D: 5, E: 6, G: 1, H: 2, I: 3, J: 4, K: 7, L: 10 });

export function resistanceForSymbol(symbol) {
  return Math.max(1, RESISTANCE_SYMBOLS[symbol] ?? (Number(symbol) || 1));
}

export function isDestructibleSymbol(symbol) {
  return !['.', ' ', 'T', '#', 'M', 'P'].includes(symbol);
}

export const ENTANGLEMENT_BALANCE = Object.freeze({ damageAmplification: 2 });
