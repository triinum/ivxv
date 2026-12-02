import {
  calculateApartmentFlip,
  calculateMaxAllowableOfferEur,
  estimateRehabEur,
} from './maoCalculator';

function assertClose(actual: number, expected: number, label: string): void {
  const delta = Math.abs(actual - expected);
  if (delta > 0.01) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const sample = calculateApartmentFlip({
  askingPriceEur: 95_000,
  areaSqm: 45,
  renovatedSqmPriceEur: 3_200,
  rehabLevel: 'medium',
  targetProfitEur: 15_000,
  holdingMonths: 4,
});

// ARV = 45 * 3200 = 144_000
assertClose(sample.arvEur, 144_000, 'arvEur');

// Rehab = 45 * 520 * 1.1 = 25_740
assertClose(sample.totalRehabEur, 25_740, 'totalRehabEur');

// Holding+closing = 4*250 + 0.015*(95000+144000) = 1000 + 3585 = 4585
assertClose(sample.holdingAndClosingCostsEur, 4_585, 'holdingAndClosingCostsEur');

// MAO = (144000*0.985 - 25740 - 1000 - 15000) / 1.015
const expectedMao = (144_000 * 0.985 - 25_740 - 1_000 - 15_000) / 1.015;
assertClose(sample.maxAllowableOfferEur, expectedMao, 'maxAllowableOfferEur');

// Profit at asking = ARV - asking - rehab - holding/closing
assertClose(
  sample.potentialProfitEur,
  144_000 - 95_000 - 25_740 - 4_585,
  'potentialProfitEur',
);

const invested = 95_000 + 25_740 + 4_585;
assertClose(sample.roiPercent, (sample.potentialProfitEur / invested) * 100, 'roiPercent');

assert(estimateRehabEur(10, 'light') === 10 * 250 * 1.1, 'light rehab');
assert(estimateRehabEur(10, 'full') === 10 * 800 * 1.1, 'full rehab');

const maoCheck = calculateMaxAllowableOfferEur(144_000, 25_740, 4, 15_000);
assertClose(maoCheck, expectedMao, 'standalone MAO');

console.log('maoCalculator.test.ts: all assertions passed');
console.log(
  JSON.stringify(
    {
      arvEur: sample.arvEur,
      totalRehabEur: sample.totalRehabEur,
      holdingAndClosingCostsEur: sample.holdingAndClosingCostsEur,
      maxAllowableOfferEur: Math.round(sample.maxAllowableOfferEur),
      potentialProfitEur: Math.round(sample.potentialProfitEur),
      roiPercent: Math.round(sample.roiPercent * 10) / 10,
    },
    null,
    2,
  ),
);
